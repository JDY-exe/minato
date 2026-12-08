import { expect, test } from '@playwright/test';

test('homepage About link opens the Markdown page', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const about = page.getByRole('link', { name: 'About', exact: true });
  await expect(about).toHaveAttribute('href', '/about-me');
  await about.click();
  await expect(page).toHaveURL(/\/about-me$/);
  const article = page.getByRole('article');
  await expect(article.getByRole('heading', { name: 'About me', exact: true })).toBeVisible();
  await expect(article).toContainText("I'm a Purdue computer science new grad.");
  await expect(article.getByRole('link', { name: 'Anki Widget' })).toHaveAttribute(
    'href',
    'https://github.com/JDY-exe/AnkiWidget',
  );
  await expect(
    page.getByRole('banner').getByRole('link', { name: 'yuan.tokyo home' }),
  ).toHaveAttribute('href', '/');
  await expect(page.getByRole('banner').locator('svg')).toHaveCount(1);
  await expect(page.getByRole('navigation')).toHaveCount(0);
  await page.reload();
  await expect(article.getByRole('heading', { name: 'Experience', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'yuan.tokyo home' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('navigation', { name: 'Explore yuan.tokyo' })).toBeVisible();
});

test('removed design-system route shows the missing page', async ({ page }) => {
  await page.goto('/design-system');
  await expect(page.getByRole('heading', { name: 'Page not found.' })).toBeVisible();
  await expect(page.getByRole('banner').getByRole('link')).toHaveCount(1);
});
