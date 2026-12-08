import type { RefObject } from 'react';
import { cloudProfiles } from '../CloudHero/cloud-settings';
import { rgb, subtractionColors } from './colors';
import { sizeCanvas } from './canvas';

type Options = {
  target: RefObject<HTMLElement | null>;
  canvases: RefObject<(HTMLCanvasElement | null)[]>;
  theme: 'light' | 'dark';
};

/** One retained palette snapshot feeds visible boxes; labels remain ordinary DOM text. */
export function createPaletteRenderer({ target, canvases, theme }: Options) {
  const controller = new AbortController();
  const { signal } = controller;
  const mapped = document.createElement('canvas');
  const paint = mapped.getContext('2d')!;
  const outputs = canvases.current.map((canvas) => canvas?.getContext('2d') ?? null);
  const boxes = Array.from(target.current?.querySelectorAll<HTMLElement>('.home-section') ?? []);
  const root = getComputedStyle(document.documentElement);
  const palette = (theme === 'light' ? [700, 900] : [200, 500]).map((shade) =>
    rgb(root.getPropertyValue(`--mn-slate-${shade}`).trim()),
  );
  let sourceSky = rgb(root.getPropertyValue('--mn-surface').trim());
  const hero = document.querySelector<HTMLElement>('.cloud-hero')!;
  const sourceInk = rgb(
    cloudProfiles[theme].ink ?? getComputedStyle(hero.querySelector('.cloud-hero__stage')!).color,
  );
  let exposure = NaN;
  let colors = subtractionColors(sourceInk, sourceSky, palette);
  let drawnVersion = -1,
    layoutVersion = 0,
    drawnLayout = -1;
  let frame = 0,
    until = 0,
    disposed = false,
    live = false,
    hasMask = false,
    cover = false;
  let dirty = true,
    viewWidth = innerWidth,
    viewHeight = innerHeight;
  let geometry: { rect: DOMRect; opacity: string }[] = [];
  let version = 0;
  const layout = new ResizeObserver(invalidate);

  function invalidate() {
    if (disposed) return;
    dirty = true;
    if (!frame) frame = requestAnimationFrame(tick);
  }
  function animate() {
    until = performance.now() + 400;
    invalidate();
  }
  function measure() {
    viewWidth = innerWidth;
    viewHeight = innerHeight;
    // Batch every layout read before applying any style or canvas writes.
    geometry = boxes.map((box) => ({
      rect: box.getBoundingClientRect(),
      opacity: getComputedStyle(box).opacity,
    }));
    dirty = false;
    layoutVersion++;
  }
  function updateColors() {
    const next = Number(hero.dataset.exposureScale ?? 1);
    if (next === exposure) return;
    exposure = next;
    const ink = sourceInk.map(
      (channel) => channel * (cover || theme === 'dark' ? exposure : 1),
    ) as typeof sourceInk;
    colors = subtractionColors(ink, sourceSky, palette);
  }
  function tint(
    context: CanvasRenderingContext2D,
    width: number,
    height: number,
    ink: string,
    sky: string,
  ) {
    context.globalCompositeOperation = 'source-in';
    context.fillStyle = ink;
    context.fillRect(0, 0, width, height);
    context.globalCompositeOperation = 'destination-over';
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);
  }
  function render() {
    if (dirty) measure();
    if (!hasMask) return;
    if (drawnVersion !== version || drawnLayout !== layoutVersion) {
      const visible = geometry.map((item) => Number(item.opacity) > 0);
      geometry.forEach(({ rect, opacity }, index) => {
        const output = canvases.current[index],
          context = outputs[index];
        if (!output || !context) return;
        if (visible[index]) {
          sizeCanvas(output, mapped.width, mapped.height);
          context.globalCompositeOperation = 'copy';
          context.drawImage(mapped, 0, 0);
          output.dataset.source = cover ? 'poster' : 'animation';
        }
        output.style.clipPath = `inset(${rect.top}px ${viewWidth - rect.right}px ${viewHeight - rect.bottom}px ${rect.left}px)`;
        output.style.opacity = opacity;
      });
      drawnVersion = version;
      drawnLayout = layoutVersion;
    }
  }
  function recolor(source: HTMLCanvasElement | HTMLImageElement, isPoster: boolean) {
    if (cover !== isPoster) exposure = NaN;
    cover = isPoster;
    const width = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
    const height = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
    if (mapped.width !== width || mapped.height !== height) dirty = true;
    sizeCanvas(mapped, width, height);
    paint.imageSmoothingEnabled = false;
    paint.globalCompositeOperation = 'copy';
    paint.drawImage(source, 0, 0); // One WebGL-to-2D copy, then tint and retain the complete palette snapshot.
    updateColors();
    tint(paint, width, height, colors.ink, colors.sky);
    hasMask = true;
    version++;
    render();
  }
  function onFrame(event: Event) {
    live = true;
    recolor((event as CustomEvent<HTMLCanvasElement>).detail, false);
  }
  function tick(now: number) {
    frame = 0;
    if (disposed) return;
    render();
    if (now < until) {
      dirty = true;
      frame = requestAnimationFrame(tick);
    }
  }
  const poster = new Image();
  const refreshPoster = () => {
    if (!live && poster.complete && poster.naturalWidth) recolor(poster, true);
    invalidate();
  };
  poster.onload = refreshPoster;
  poster.src = `${import.meta.env.BASE_URL}clouds/${theme === 'light' ? 'poster-light.webp' : 'poster.webp'}`;
  const state = new MutationObserver(() => {
    if (hero.dataset.state === 'static') {
      live = false;
      refreshPoster();
    }
  });
  state.observe(hero, { attributes: true, attributeFilter: ['data-state', 'data-exposure-scale'] });
  // The provider applies root CSS after child effects; refresh the cached sky when that commit lands.
  const themeState = new MutationObserver(() => {
    sourceSky = rgb(
      getComputedStyle(document.documentElement).getPropertyValue('--mn-surface').trim(),
    );
    exposure = NaN;
    if (!live) refreshPoster();
  });
  themeState.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  window.addEventListener('cloud-frame', onFrame, { signal });
  window.addEventListener('resize', invalidate, { signal });
  boxes.forEach((box) => layout.observe(box));
  void document.fonts.ready.then(invalidate);
  invalidate();
  return {
    animate,
    dispose() {
      disposed = true;
      controller.abort();
      cancelAnimationFrame(frame);
      state.disconnect();
      themeState.disconnect();
      layout.disconnect();
      poster.onload = null;
    },
  };
}
