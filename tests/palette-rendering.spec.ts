import { expect, test } from '@playwright/test';

for (const theme of ['light', 'dark']) {
  test(`retained ${theme} palettes preserve the cloud mask without canvas resets or image encoding`, async ({
    page,
  }) => {
    await page.goto(`/tests/fixtures/palette.html?theme=${theme}`);
    await expect(page.locator('.home-palette-background')).toHaveAttribute(
      'data-source',
      'animation',
    );
    await page.waitForTimeout(500);
    const result = await page.evaluate(() => {
      const fixture = window.paletteFixture;
      fixture.resetMetrics();
      fixture.draw(false);
      const canvas = document.querySelector<HTMLCanvasElement>('.home-palette-background')!;
      const context = canvas.getContext('2d')!;
      const before = Array.from(context.getImageData(4, 4, 2, 1).data);
      fixture.draw(true);
      const after = Array.from(context.getImageData(4, 4, 2, 1).data);
      for (let i = 0; i < 30; i++) fixture.draw(i % 2 === 0);
      return { before, after, metrics: fixture.metrics() };
    });
    expect(result.before.slice(0, 4)).toEqual(result.after.slice(4, 8));
    expect(result.before.slice(4, 8)).toEqual(result.after.slice(0, 4));
    expect(
      [result.before.slice(0, 4).join(','), result.before.slice(4, 8).join(',')].sort(),
    ).toEqual(
      theme === 'light'
        ? ['37,50,55,255', '92,107,115,255'].sort()
        : ['194,223,227,255', '157,180,192,255'].sort(),
    );
    expect(result.metrics).toEqual({ encodeCount: 0, resizeCount: 0 });
  });

  test(`Japanese labels stay solid and readable through typing and resize in ${theme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: theme as 'light' | 'dark' });
    await page.goto('/');
    await expect(page.locator('.cloud-hero')).toHaveAttribute('data-state', 'ready');
    await page.keyboard.press('Tab');
    await page.getByRole('link', { name: 'About', exact: true }).focus();
    const label = page.locator('.home-japanese-label');
    await expect(label).toHaveText('プロフィール');
    for (const width of [1111, 393]) {
      await page.setViewportSize({ width, height: 777 });
      const style = await label.evaluate((element) => {
        const style = getComputedStyle(element);
        return {
          color: style.color,
          fill: style.webkitTextFillColor,
          background: style.backgroundImage,
        };
      });
      expect(style.color).toBe(theme === 'light' ? 'rgb(0, 101, 109)' : 'rgb(83, 220, 228)');
      expect(style.fill).toBe(style.color);
      expect(style.background).toBe('none');
      await expect(label).not.toHaveAttribute('data-palette-ready');
    }
  });
}

test('palette caches follow the root CSS commit when switching themes', async ({ page }) => {
  await page.goto('/tests/fixtures/palette.html?theme=light');
  for (const theme of ['dark', 'light']) {
    const pixel = await page.evaluate(async (theme) => {
      const fixture = window.paletteFixture;
      fixture.switchTheme(theme);
      // Simulate the first decoded frame before the provider's root mutation is delivered.
      fixture.draw(false);
      await new Promise((resolve) => setTimeout(resolve, 0));
      fixture.draw(false);
      return Array.from(
        document
          .querySelector<HTMLCanvasElement>('.home-palette-background')!
          .getContext('2d')!
          .getImageData(4, 4, 1, 1).data,
      );
    }, theme);
    expect(pixel).toEqual(theme === 'light' ? [37, 50, 55, 255] : [194, 223, 227, 255]);
  }
});
