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
  await expect(article.getByRole('link', { name: 'Anki Widget' })).toHaveAttribute('href', 'https://github.com/JDY-exe/AnkiWidget');
  await page.reload();
  await expect(article.getByRole('heading', { name: 'Experience', exact: true })).toBeVisible();
});
