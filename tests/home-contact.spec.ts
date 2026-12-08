import { expect, test } from '@playwright/test';

test('contact choices replace home controls and dismiss with Escape or background', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const reach = page.getByRole('button', { name: 'Reach out', exact: true });
  await reach.click();
  const linkedin = page.getByRole('link', { name: 'LinkedIn', exact: true });
  const email = page.getByRole('link', { name: 'Email', exact: true });
  await expect(linkedin).not.toBeFocused();
  await expect(page.locator('.home-contact[data-expanded]')).toHaveCount(0);
  await linkedin.focus();
  await expect(linkedin).toBeFocused();
  await expect(linkedin).toHaveAttribute('href', 'https://www.linkedin.com/in/john-dejia-yuan/');
  await expect(linkedin).toHaveAttribute('target', '_blank');
  await expect(email).toHaveAttribute('href', 'mailto:jdyuan85@gmail.com');
  await expect(reach).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Blog', exact: true })).toHaveCount(0);
  await expect(page.locator('.home-logo')).toHaveCSS('opacity', '0');
  await expect(page.locator('.cloud-hero')).toHaveAttribute('data-exposure-scale', '1.2');
  await email.hover();
  await expect(linkedin).toHaveCSS('opacity', '1');
  await expect(email).toHaveCSS('opacity', '1');
  await page.keyboard.press('Tab');
  await email.focus();
  await expect(email).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(reach).toBeFocused();
  await expect(page.locator('.home-japanese-label')).toHaveCount(0);
  await expect(page.locator('.home-logo')).toHaveCSS('opacity', '1');
  await expect(page.locator('.cloud-hero')).toHaveAttribute('data-exposure-scale', '1');
  await page.keyboard.press('Enter');
  await expect(linkedin).toBeFocused();
  await page.mouse.click(4, 4);
  await expect(linkedin).toHaveCount(0);
  await expect(page.locator('.home-section[data-expanded]')).toHaveCount(0);
  await expect(reach).toBeVisible();
});

test('contact choices fit mobile and short landscape in either theme', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    for (const viewport of [
      { width: 320, height: 700 },
      { width: 667, height: 375 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto('/');
      const reach = page.getByRole('button', { name: 'Reach out', exact: true });
      await reach.dispatchEvent('pointerenter', { pointerType: 'touch' });
      await reach.dispatchEvent('click');
      await expect(page.locator('.home-japanese-label')).toHaveText('ご連絡');
      for (const name of ['LinkedIn', 'Email']) {
        const link = page.getByRole('link', { name, exact: true });
        await expect(link).toBeVisible();
        const box = (await link.boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.y).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
        expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
      }
      await page.keyboard.press('Escape');
      await expect(page.locator('.home-logo')).toHaveCSS('opacity', '1');
    }
  }
});
