/** Browser-only instrumentation; no counters or profiling wrappers ship in the application. */
export function installCloudProfiler() {
  const samples = {};
  window.cloudProfile = { samples, measuring: false };
  const record = (key, value) => {
    if (window.cloudProfile.measuring) (samples[key] ??= []).push(value);
  };
  function wrap(owner, name) {
    const original = owner[name];
    owner[name] = function (...args) {
      const start = performance.now();
      try {
        return original.apply(this, args);
      } finally {
        record(name, performance.now() - start);
      }
    };
  }
  wrap(CanvasRenderingContext2D.prototype, 'drawImage');
  wrap(HTMLCanvasElement.prototype, 'toDataURL');
  wrap(Element.prototype, 'getBoundingClientRect');
  wrap(window, 'getComputedStyle');
  wrap(WebGL2RenderingContext.prototype, 'texSubImage2D');
  for (const name of ['width', 'height']) {
    const descriptor = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, name);
    Object.defineProperty(HTMLCanvasElement.prototype, name, {
      ...descriptor,
      set(value) {
        record('canvasSizeAssignments', 0);
        descriptor.set.call(this, value);
      },
    });
  }
  const dispatch = window.dispatchEvent;
  window.dispatchEvent = function (event) {
    if (event.type !== 'cloud-frame') return dispatch.call(this, event);
    const start = performance.now();
    try {
      return dispatch.call(this, event);
    } finally {
      record('overlay', performance.now() - start);
      record('frameAt', start);
    }
  };
  const current = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'currentTime');
  let seekingAt = 0;
  Object.defineProperty(HTMLMediaElement.prototype, 'currentTime', {
    ...current,
    set(value) {
      seekingAt = performance.now();
      record('seek', 0);
      current.set.call(this, value);
    },
  });
  window.addEventListener(
    'seeked',
    () => record('seekLatency', performance.now() - seekingAt),
    true,
  );
  if (PerformanceObserver.supportedEntryTypes?.includes('longtask')) {
    new PerformanceObserver((list) =>
      list.getEntries().forEach((entry) => record('longTask', entry.duration)),
    ).observe({ type: 'longtask' });
  }
}

const percentile = (values, fraction) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.length
    ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * fraction))]
    : 0;
};

export async function benchmarkCloudRuntime(browser, url, engine) {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    for (const scenario of ['idle', 'active-label', 'flicks', 'exposure']) {
      const runs = [];
      for (let run = 0; run < 3; run++) {
        const page = await browser.newPage({
          viewport,
          colorScheme: 'light',
          hasTouch: viewport.width === 390,
        });
        try {
          await page.addInitScript(installCloudProfiler);
          await page.goto(url, { waitUntil: 'domcontentloaded' });
          await page.locator('.cloud-hero[data-state="ready"]').waitFor();
          if (scenario === 'active-label' || scenario === 'flicks') {
            await page.getByRole('link', { name: 'About', exact: true }).hover();
          }
          await page.waitForTimeout(2000);
          await page.evaluate(() => {
            window.cloudProfile.measuring = true;
            window.cloudProfile.start = performance.now();
          });
          if (scenario === 'flicks') {
            await page.evaluate(async () => {
              for (let gesture = 0; gesture < 4; gesture++) {
                const direction = gesture % 2 ? -1 : 1;
                for (let i = 0; i <= 8; i++) {
                  dispatchEvent(
                    new PointerEvent('pointermove', {
                      clientX: innerWidth * (direction > 0 ? 0.2 + i * 0.05 : 0.8 - i * 0.05),
                      clientY: 10,
                      pointerType: 'mouse',
                      pointerId: 1,
                      isPrimary: true,
                    }),
                  );
                  await new Promise((resolve) => setTimeout(resolve, 16));
                }
                await new Promise((resolve) => setTimeout(resolve, 850));
              }
            });
          } else if (scenario === 'exposure') {
            for (let i = 0; i < 4; i++) {
              await page.getByRole('link', { name: 'About', exact: true }).hover();
              await page.waitForTimeout(500);
              await page.mouse.move(1, 1);
              await page.waitForTimeout(500);
            }
          } else await page.waitForTimeout(4000);
          const { samples, elapsed, graphics } = await page.evaluate(() => {
            window.cloudProfile.measuring = false;
            const gl = document.querySelector('.cloud-hero canvas').getContext('webgl2');
            const debug = gl.getExtension('WEBGL_debug_renderer_info');
            return {
              samples: window.cloudProfile.samples,
              elapsed: performance.now() - window.cloudProfile.start,
              graphics: debug
                ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)
                : gl.getParameter(gl.RENDERER),
            };
          });
          const frames = samples.frameAt ?? [];
          const gaps = frames.slice(1).map((at, i) => at - frames[i]);
          runs.push({
            graphics,
            frames: frames.length,
            fps: +((frames.length / elapsed) * 1000).toFixed(2),
            frameGapP95Ms: +percentile(gaps, 0.95).toFixed(2),
            overlayP95Ms: +percentile(samples.overlay ?? [], 0.95).toFixed(2),
            encodeP95Ms: +percentile(samples.toDataURL ?? [], 0.95).toFixed(2),
            seekP95Ms: +percentile(samples.seekLatency ?? [], 0.95).toFixed(2),
            canvasSizeAssignments: samples.canvasSizeAssignments?.length ?? 0,
            imageCopies: samples.drawImage?.length ?? 0,
            encodes: samples.toDataURL?.length ?? 0,
            longTasks: samples.longTask?.length ?? 0,
          });
        } finally {
          await page.close();
        }
      }
      const median = (key) =>
        percentile(
          runs.map((run) => run[key]),
          0.5,
        );
      console.log(
        JSON.stringify({
          kind: 'runtime',
          engine,
          viewport,
          scenario,
          median: {
            fps: median('fps'),
            frameGapP95Ms: median('frameGapP95Ms'),
            overlayP95Ms: median('overlayP95Ms'),
            encodeP95Ms: median('encodeP95Ms'),
          },
          runs,
        }),
      );
    }
  }
}
