import { createCloudTransport } from './transport';
import { observeCloudPointer } from './pointer-input';
import { createCloudRenderer } from './cloud-renderer';
import type { CloudVideoSource } from './cloud-renderer';
import type { CloudSettings } from './cloud-settings';

type Options = { settings: CloudSettings; mode: 'light' | 'dark'; exposureScale: number };
type State = 'loading' | 'ready' | 'static';

/** Own media seeking and transport; the renderer and overlays still share one cloud mask. */
export function createVideoPlayback({
  container,
  canvas,
  viewport,
  getOptions,
  onState,
  restart,
}: {
  container: HTMLElement;
  canvas: HTMLCanvasElement;
  viewport: HTMLElement;
  getOptions: () => Options;
  onState: (state: State) => void;
  restart: () => void;
}) {
  const controller = new AbortController();
  const { signal } = controller;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.setAttribute('aria-hidden', 'true');
  video.tabIndex = -1;
  // Keep the paused media in the rendering tree for WebKit's decoded-frame uploads.
  video.style.cssText = 'position:absolute;width:1px;height:1px;opacity:0;pointer-events:none';
  viewport.append(video);
  let renderer: ReturnType<typeof createCloudRenderer> | undefined;
  let transport: ReturnType<typeof createCloudTransport> | undefined;
  let disposed = false,
    failed = false,
    lost = false,
    visible = true,
    ready = false;
  let fps = 30,
    end = 0,
    displayedTime = 0;
  let animationFrame = 0,
    paintFrame = 0,
    clock = 0,
    nextSeek = 0;
  let width = viewport.clientWidth,
    height = viewport.clientHeight;
  let inkMode: string | undefined,
    ink: number[] = [];
  let announcedReady = false;
  let pendingSeek: number | null = null,
    seeking = false;
  const allowed = () => !disposed && !failed && !lost && !motion.matches;
  const canPlay = () => allowed() && ready && visible && !document.hidden;
  const tolerance = () => 0.5 / fps;
  const resetPointer = observeCloudPointer(
    {
      input: (velocity, elapsed) => transport?.input(velocity, elapsed),
    },
    signal,
    canPlay,
  );

  function stopPlayback() {
    cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    pendingSeek = null;
    transport?.pause();
    resetPointer();
  }
  function tick(now: number) {
    animationFrame = 0;
    if (!canPlay() || !transport) return;
    transport.advance((now - clock) / 1000);
    clock = now;
    if (now + 0.5 >= nextSeek) {
      const interval = 1000 / fps;
      nextSeek += Math.max(1, Math.floor((now + 0.5 - nextSeek) / interval) + 1) * interval;
      requestSeek(transport.time);
    }
    if (canPlay()) animationFrame = requestAnimationFrame(tick);
  }
  function startPlayback() {
    if (!canPlay() || animationFrame) return;
    clock = performance.now();
    nextSeek = clock + 1000 / fps;
    animationFrame = requestAnimationFrame(tick);
  }
  function releaseMedia() {
    video.pause();
    video.removeAttribute('src');
    video.load();
  }
  function fail(error: unknown) {
    if (disposed || failed || lost) return;
    failed = true;
    ready = false;
    stopPlayback();
    releaseMedia();
    renderer?.dispose();
    renderer = undefined;
    cancelAnimationFrame(paintFrame);
    paintFrame = 0;
    onState('static');
    console.warn('Cloud video is using its static poster.', error);
  }
  function paint() {
    if (!allowed() || !ready || !visible || document.hidden) return;
    try {
      const { settings, mode: theme, exposureScale } = getOptions();
      if (inkMode !== theme) {
        inkMode = theme;
        const color = settings.ink ?? getComputedStyle(viewport).color;
        ink = color.startsWith('#')
          ? [1, 3, 5].map((offset) => parseInt(color.slice(offset, offset + 2), 16) / 255)
          : color
              .match(/[\d.]+/g)!
              .slice(0, 3)
              .map(Number)
              .map((value) => value / 255);
      }
      const shadows =
        settings.shading === 'shadows' || (settings.shading === 'auto' && theme === 'light');
      if (
        renderer?.draw(
          Math.round(displayedTime * fps),
          width,
          height,
          ink,
          settings,
          shadows,
          exposureScale,
        )
      ) {
        window.dispatchEvent(new CustomEvent('cloud-frame', { detail: canvas }));
      }
      canvas.dataset.time = String(displayedTime);
      canvas.dataset.frame = String(Math.round(displayedTime * fps));
      canvas.dataset.speed = String(transport?.speed ?? 0);
      if (!announcedReady) {
        announcedReady = true;
        onState('ready');
        startPlayback();
      }
    } catch (error) {
      fail(error);
    }
  }
  function redraw() {
    if (paintFrame || !allowed()) return;
    paintFrame = requestAnimationFrame(() => {
      paintFrame = 0;
      paint();
    });
  }
  function capture(time: number) {
    if (
      !allowed() ||
      !renderer ||
      video.seeking ||
      video.readyState < 2 ||
      !visible ||
      document.hidden
    )
      return;
    try {
      if (!renderer.uploadVideo(video)) return;
      displayedTime = Math.max(0, Math.min(end, time));
      ready = true;
      redraw();
    } catch (error) {
      fail(error);
    }
  }
  function requestSeek(time: number) {
    pendingSeek = Math.max(0, Math.min(end, time));
    drainSeek();
  }
  function drainSeek() {
    if (!allowed() || seeking || video.seeking || video.readyState < 1 || pendingSeek === null)
      return;
    const target = pendingSeek;
    pendingSeek = null;
    if (Math.abs(video.currentTime - target) <= tolerance() && video.readyState >= 2) return;
    seeking = true;
    try {
      video.currentTime = target;
    } catch (error) {
      seeking = false;
      fail(error);
    }
  }
  function seeked() {
    seeking = false;
    capture(video.currentTime);
    drainSeek();
  }
  function visibilityChanged() {
    stopPlayback();
    if (allowed() && visible && !document.hidden) {
      capture(video.currentTime);
      startPlayback();
    }
  }
  const layout = new ResizeObserver(() => {
    width = viewport.clientWidth;
    height = viewport.clientHeight;
    resetPointer();
    redraw();
  });
  const intersection = new IntersectionObserver((entries) => {
    const changed = visible !== entries[0].isIntersecting;
    visible = entries[0].isIntersecting;
    if (changed) visibilityChanged();
  });
  // Context listeners survive media failure/loss so the browser can recover.
  canvas.addEventListener(
    'webglcontextlost',
    (event) => {
      event.preventDefault();
      lost = true;
      ready = false;
      stopPlayback();
      renderer?.invalidate();
      releaseMedia();
      onState('static');
    },
    { signal },
  );
  canvas.addEventListener('webglcontextrestored', restart, { signal });
  motion.addEventListener('change', restart, { signal });
  document.addEventListener('visibilitychange', visibilityChanged, { signal });
  video.addEventListener('seeked', seeked, { signal });
  video.addEventListener('error', () => fail(video.error), { signal });
  video.addEventListener(
    'loadedmetadata',
    () => {
      end = Math.max(0, video.duration - 1 / fps);
      transport = createCloudTransport(end, fps);
    },
    { signal },
  );
  video.addEventListener(
    'loadeddata',
    () => {
      if (!seeking && pendingSeek === null) capture(video.currentTime);
      else drainSeek();
    },
    { signal },
  );
  layout.observe(viewport);
  intersection.observe(container);

  async function load() {
    if (motion.matches) {
      onState('static');
      return;
    }
    onState('loading');
    const response = await fetch(`${import.meta.env.BASE_URL}clouds/video.json`, { signal });
    if (!response.ok) throw new Error('Cloud video metadata unavailable');
    const source: CloudVideoSource = await response.json();
    if (!allowed()) return;
    if (source.kind !== 'video' || !(source.fps > 0) || !(source.duration > 0))
      throw new Error('Invalid cloud video metadata');
    fps = source.fps;
    end = Math.max(0, source.duration - 1 / fps);
    renderer = createCloudRenderer(canvas, source);
    canvas.dataset.variant = 'video';
    video.src = `${import.meta.env.BASE_URL}clouds/${source.file}`;
    video.load();
  }
  void load().catch((error) => {
    if (!disposed) fail(error);
  });
  return {
    redraw,
    dispose() {
      disposed = true;
      controller.abort();
      stopPlayback();
      releaseMedia();
      video.remove();
      cancelAnimationFrame(paintFrame);
      renderer?.dispose();
      layout.disconnect();
      intersection.disconnect();
      delete canvas.dataset.time;
      delete canvas.dataset.speed;
    },
  };
}
