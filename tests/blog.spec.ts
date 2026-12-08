import { expect, test } from '@playwright/test';
import { resolveBlogUrl } from '../src/components/Blog/resolve-url';

// Cover directory resolution without relying on the route that renders the article.
test('resolves Markdown URLs against the supplied public directory', () => {
  for (const [url, expected] of [
    ['./notes.txt?q=1#part', '/posts/tokyo/notes.txt?q=1#part'],
    ['../notes.txt', '/posts/notes.txt'],
    ['#article', '#article'],
    ['?q=1', '?q=1'],
    ['/files/a.pdf', '/files/a.pdf'],
    ['https://example.com/a', 'https://example.com/a'],
    ['//example.com/a', '//example.com/a'],
    ['mailto:hi@example.com', 'mailto:hi@example.com'],
    ['javascript:alert(1)', ''],
    ['data:text/html,test', ''],
  ])
    expect(resolveBlogUrl(url, '/posts/tokyo')).toBe(expected);
  expect(resolveBlogUrl('notes.txt', '/')).toBe('/notes.txt');
  expect(resolveBlogUrl('../notes.txt', 'https://example.com/posts/tokyo/')).toBe(
    'https://example.com/posts/notes.txt',
  );
});

test('renders semantic Markdown and working files safely', async ({ page, request }) => {
  await page.goto('/tests/fixtures/blog.html');
  const article = page.getByRole('article');
  for (let level = 1; level <= 6; level++)
    await expect(article.getByRole('heading', { level }).first()).toBeVisible();
  await expect(article.locator('strong')).toHaveText('ideas');
  await expect(article.locator('blockquote')).toContainText('Leave room');
  await expect(article.locator('pre code')).toContainText('const observation');
  await expect(article.getByRole('table')).toBeVisible();
  await expect(article.getByRole('checkbox').first()).toBeChecked();
  await expect(article.getByRole('checkbox').first()).toBeDisabled();
  await expect(article.getByRole('link', { name: 'field notes', exact: true })).toHaveAttribute(
    'href',
    '/tests/fixtures/blog-assets/notes.txt?source=blog#details',
  );
  await expect(article.getByRole('link', { name: 'Parent file' })).toHaveAttribute(
    'href',
    '/tests/fixtures/blog.md',
  );
  await expect(article.getByRole('link', { name: 'Article', exact: true })).toHaveAttribute(
    'href',
    '#article',
  );
  await expect(article.getByRole('link', { name: 'Unsafe', exact: true })).toHaveAttribute(
    'href',
    '',
  );
  await expect(article.locator('script')).toHaveCount(0);
  const image = article.getByRole('img');
  await expect(image).toHaveAttribute('src', '/tests/fixtures/blog-assets/grid.svg');
  await expect
    .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
  expect((await request.get('/tests/fixtures/blog-assets/notes.txt')).ok()).toBeTruthy();
  await article.getByRole('link', { name: 'field notes', exact: true }).click();
  await expect(page).toHaveURL(/blog-assets\/notes.txt\?source=blog#details$/);
  await expect(page.locator('body')).toContainText('Field notes from Tokyo.');
});

for (const theme of ['light', 'dark']) {
  for (const width of [390, 1440]) {
    test(`readable ${theme} layout at ${width}px`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto(`/tests/fixtures/blog.html?theme=${theme}`);
      await page.evaluate(() => document.fonts.ready);
      const article = page.getByRole('article');
      await expect(article).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      ).toBeTruthy();
      expect(
        await article.locator('pre').evaluate((el) => el.scrollWidth > el.clientWidth),
      ).toBeTruthy();
      await expect(article.getByRole('heading', { level: 1 })).toHaveCSS(
        'font-family',
        /^Newsreader, ["']?Hina Mincho["']?, serif$/,
      );
      await article.getByRole('link', { name: 'field notes', exact: true }).focus();
      await expect(article.getByRole('link', { name: 'field notes', exact: true })).toHaveCSS(
        'outline-style',
        'solid',
      );
      await page.screenshot({
        path: testInfo.outputPath(`blog-${theme}-${width}.png`),
        fullPage: true,
      });
      await page.goto(`/tests/fixtures/blog.html?theme=${theme}&lang=ja`);
      await expect(page.getByRole('heading', { level: 1 })).toHaveCSS(
        'font-family',
        /^["']?Hina Mincho["']?, Newsreader, serif$/,
      );
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      ).toBeTruthy();
    });
  }
}
