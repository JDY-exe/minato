import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const hero = '.cloud-hero';
const canvas = '.cloud-hero canvas';
const time = async (page: Page) => Number(await page.locator(canvas).getAttribute('data-time'));
const speed = async (page: Page) => Number(await page.locator(canvas).getAttribute('data-speed'));
async function ready(page: Page) {
  await page.goto('/');
  await expect(page.locator(hero)).toHaveAttribute('data-state', 'ready');
}
async function move(page: Page, direction: number, pointerType = 'mouse', buttons = 0) {
  await page.evaluate(
    async ({ direction, pointerType, buttons }) => {
      const start = direction > 0 ? 0.05 : 0.95;
      for (let i = 0; i <= 40; i++) {
        window.dispatchEvent(
          new PointerEvent('pointermove', {
            clientX: innerWidth * (start + (direction * 0.9 * i) / 40),
            clientY: 10,
            pointerType,
            pointerId: 1,
            isPrimary: true,
            buttons,
          }),
        );
        await new Promise((resolve) => setTimeout(resolve, 16));
      }
    },
    { direction, pointerType, buttons },
  );
}
async function hidden(page: Page, value: boolean) {
  await page.evaluate((value) => {
    if (value) Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    else delete (document as unknown as { hidden?: boolean }).hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  }, value);
}

test('pointer movement accelerates both ways, settles into idle, and reuses one texture', async ({
  page,
}) => {
  const assets: string[] = [],
    errors: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/clouds/')) assets.push(r.url());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    window.videoTextureAllocations = 0;
    const create = WebGL2RenderingContext.prototype.createTexture;
    WebGL2RenderingContext.prototype.createTexture = function () {
      window.videoTextureAllocations++;
      return create.call(this);
    };
  });
  await ready(page);
  await expect(page.locator(canvas)).toHaveAttribute('data-variant', 'video');
  await expect.poll(() => time(page)).toBeGreaterThan(1);
  await move(page, 1);
  expect(await speed(page)).toBeGreaterThan(2);
  await expect.poll(() => speed(page), { timeout: 7000 }).toBeLessThan(1.1);
  expect(await speed(page)).toBeGreaterThan(0.9);
  await move(page, -1);
  expect(await speed(page)).toBeLessThan(-1.5);
  const before = await time(page);
  await page.waitForTimeout(400);
  expect(await time(page)).toBeLessThan(before - 0.4);
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.setViewportSize({ width: 844, height: 390 });
  expect(await page.evaluate(() => window.videoTextureAllocations)).toBe(1);
  expect(assets.every((url) => /video.json|cloud-video.mp4|poster(-light)?.webp/.test(url))).toBe(
    true,
  );
  expect(errors).toEqual([]);
});

test('single viewport has no scroll scrubbing, and touch/pressed pointers preserve ambient playback', async ({
  page,
}) => {
  await ready(page);
  await expect.poll(() => speed(page)).toBeGreaterThan(0.9);
  await move(page, -1, 'touch');
  expect(await speed(page)).toBeGreaterThan(0.9);
  await move(page, -1, 'mouse', 1);
  expect(await speed(page)).toBeGreaterThan(0.9);
  await page.evaluate(() => {
    scrollTo(0, 10000);
    dispatchEvent(new WheelEvent('wheel', { deltaY: 1000 }));
  });
  expect(
    await page.evaluate(() => ({
      y: scrollY,
      range: document.documentElement.scrollHeight - innerHeight,
    })),
  ).toEqual({ y: 0, range: 0 });
  expect(await speed(page)).toBeGreaterThan(0.9);
  await page.getByRole('link', { name: 'About', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'About me', exact: true })).toBeVisible();
});

test('both endpoints ease into an inward turnaround without wrapping or freezing', async ({
  page,
}) => {
  // Exercise the actual media decoder with a shorter timeline, without changing the asset.
  await page.addInitScript(() => {
    Object.defineProperty(HTMLMediaElement.prototype, 'duration', {
      configurable: true,
      get: () => 3,
    });
    window.samples = [];
    window.addEventListener('cloud-frame', () =>
      queueMicrotask(() => {
        const element = document.querySelector<HTMLElement>('.cloud-hero canvas');
        window.samples.push({
          time: Number(element?.dataset.time),
          speed: Number(element?.dataset.speed),
        });
      }),
    );
  });
  await ready(page);
  await expect.poll(() => time(page), { timeout: 6000, intervals: [50] }).toBeGreaterThan(2.8);
  await expect.poll(() => speed(page)).toBeLessThan(-0.5);
  await expect.poll(() => time(page), { timeout: 6000, intervals: [50] }).toBeLessThan(0.1);
  await expect.poll(() => speed(page)).toBeGreaterThan(0.5);
  const samples = await page.evaluate(() => window.samples as { time: number; speed: number }[]);
  for (let i = 1; i < samples.length; i++) {
    expect(samples[i].time).toBeGreaterThanOrEqual(0);
    expect(samples[i].time).toBeLessThanOrEqual(3);
    expect(Math.abs(samples[i].time - samples[i - 1].time)).toBeLessThan(0.5);
  }
  expect(samples.some((sample) => sample.time > 2.9 && Math.abs(sample.speed) < 0.7)).toBe(true);
});

test('theme and exposure changes preserve held time without media reloads', async ({ page }) => {
  const requests: string[] = [];
  await page.emulateMedia({ colorScheme: 'light' });
  page.on('request', (request) => {
    if (/video.json|cloud-video.mp4/.test(request.url())) requests.push(request.url());
  });
  await ready(page);
  await expect.poll(() => time(page)).toBeGreaterThan(0.4);
  await hidden(page, true);
  await page.waitForTimeout(100);
  const held = await time(page),
    initialRequests = [...requests];
  await page.getByRole('link', { name: 'About', exact: true }).hover();
  await expect(page.locator(hero)).toHaveAttribute('data-exposure-scale', '1.2');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator(hero)).toHaveAttribute('data-exposure-scale', '0.8');
  expect(await time(page)).toBe(held);
  expect(requests).toEqual(initialRequests);
});

test('reduced motion downloads no video and can restart when the preference changes', async ({
  page,
}) => {
  const requests: string[] = [];
  page.on('request', (request) => {
    if (/video.json|cloud-video.mp4/.test(request.url())) requests.push(request.url());
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator(hero)).toHaveAttribute('data-state', 'static');
  expect(requests).toEqual([]);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(page.locator(hero)).toHaveAttribute('data-state', 'ready');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator(hero)).toHaveAttribute('data-state', 'static');
});

test('failed media and invalid metadata retain the poster', async ({ page }) => {
  await page.route('**/cloud-video.mp4', (route) => route.fulfill({ status: 404, body: '' }));
  await page.goto('/');
  await expect(page.locator(hero)).toHaveAttribute('data-state', 'static');
  await page.unroute('**/cloud-video.mp4');
  await page.route('**/clouds/video.json', (route) =>
    route.fulfill({ json: { kind: 'video', duration: 0, fps: 30 } }),
  );
  await page.reload();
  await expect(page.locator(hero)).toHaveAttribute('data-state', 'static');
});

test('video context loss falls back and restoration rebuilds playback', async ({ page }) => {
  await ready(page);
  const supported = await page.locator(canvas).evaluate((canvas: HTMLCanvasElement) => {
    const extension = canvas.getContext('webgl2')!.getExtension('WEBGL_lose_context');
    if (!extension) return false;
    window.videoContextExtension = extension;
    extension.loseContext();
    return true;
  });
  test.skip(!supported, 'Browser does not expose context-loss testing');
  await expect(page.locator(hero)).toHaveAttribute('data-state', 'static');
  await page.evaluate(() => window.videoContextExtension.restoreContext());
  await expect(page.locator(hero)).toHaveAttribute('data-state', 'ready');
});

test('pointer movement while loading is discarded and the first decoded frame starts at zero', async ({
  page,
}) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/clouds/video.json', async (route) => {
    await gate;
    await route.continue();
  });
  await page.addInitScript(() => {
    window.firstVideoTime = null;
    window.addEventListener('cloud-frame', () =>
      queueMicrotask(() => {
        window.firstVideoTime ??= Number(
          document.querySelector<HTMLElement>('.cloud-hero canvas')?.dataset.time,
        );
      }),
    );
  });
  await page.goto('/');
  await expect(page.locator(hero)).toHaveAttribute('data-state', 'loading');
  await move(page, -1);
  release();
  await expect(page.locator(hero)).toHaveAttribute('data-state', 'ready');
  expect(await page.evaluate(() => window.firstVideoTime)).toBe(0);
  await expect.poll(() => speed(page)).toBeGreaterThan(0.5);
});

test('hidden documents hold their frame and discard momentum on resume', async ({ page }) => {
  await ready(page);
  await move(page, 1);
  await hidden(page, true);
  const held = await time(page);
  await move(page, -1);
  expect(await time(page)).toBe(held);
  await hidden(page, false);
  await expect.poll(() => time(page)).toBeGreaterThan(held + 0.3);
  expect(await speed(page)).toBeLessThanOrEqual(1.01);
});

test('seek-driven playback does not require play permission or video-frame callbacks', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(HTMLVideoElement.prototype, 'requestVideoFrameCallback', {
      configurable: true,
      value: undefined,
    });
    HTMLMediaElement.prototype.play = () =>
      Promise.reject(new DOMException('Blocked', 'NotAllowedError'));
  });
  await ready(page);
  await expect.poll(() => time(page)).toBeGreaterThan(0.3);
  await move(page, 1);
  expect(await speed(page)).toBeGreaterThan(2);
});

test('slow seek completion coalesces requests and recovers without stale jumps', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const add = HTMLVideoElement.prototype.addEventListener;
    HTMLVideoElement.prototype.addEventListener = function (
      type: string,
      callback: EventListener,
      options?: boolean | AddEventListenerOptions,
    ) {
      const listener =
        type === 'seeked'
          ? (event: Event) => setTimeout(() => callback.call(this, event), 120)
          : callback;
      return add.call(this, type, listener, options);
    } as typeof add;
  });
  await ready(page);
  await move(page, 1);
  await page.waitForTimeout(1000);
  await expect.poll(() => time(page)).toBeGreaterThan(20);
  await move(page, -1);
  await expect.poll(() => speed(page)).toBeLessThan(-1.5);
  const before = await time(page);
  await page.waitForTimeout(500);
  expect(await time(page)).toBeLessThan(before);
  await expect(page.locator(hero)).toHaveAttribute('data-state', 'ready');
});

test('unavailable WebGL retains the poster without requesting video data', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('cloud-video.mp4')) requests.push(request.url());
  });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    // @ts-expect-error instrumentation preserves all other context types
    HTMLCanvasElement.prototype.getContext = function (type: string, options: unknown) {
      return type === 'webgl2' ? null : original.call(this, type, options as never);
    };
  });
  await page.goto('/');
  await expect(page.locator(hero)).toHaveAttribute('data-state', 'static');
  expect(requests).toEqual([]);
});
