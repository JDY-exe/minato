import { expect, test } from '@playwright/test';

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`page navigation fades real content with motion preference ${reducedMotion}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await page.addInitScript(() => {
      addEventListener('pagereveal', (event) => {
        const transition = (event as Event & { viewTransition: { ready: Promise<void> } | null })
          .viewTransition;
        const record = () =>
          sessionStorage.setItem(
            'page-reveal',
            JSON.stringify({
              path: location.pathname,
              transition: Boolean(transition),
              hasContent: Boolean(document.querySelector('#main')?.textContent?.trim()),
              fades: document
                .getAnimations()
                .filter((animation) =>
                  (animation as CSSAnimation).animationName?.startsWith('page-fade-'),
                )
                .map((animation) => animation.effect?.getTiming().duration),
            }),
          );
        if (transition) void transition.ready.then(record).catch(() => {});
        else record();
      });
    });
    await page.goto('/');
    await page.getByRole('link', { name: 'About', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'About me', exact: true })).toBeVisible();
    const reveal = () =>
      page.evaluate(() => JSON.parse(sessionStorage.getItem('page-reveal') ?? '{}'));
    await expect
      .poll(reveal)
      .toMatchObject({ path: '/about-me', transition: reducedMotion === 'no-preference' });
    if (reducedMotion === 'no-preference') {
      await expect.poll(reveal).toMatchObject({ hasContent: true, fades: [180, 180] });
    }
    await page.getByRole('link', { name: 'yuan.tokyo home' }).click();
    await expect(page.getByRole('navigation', { name: 'Explore yuan.tokyo' })).toBeVisible();
    await expect
      .poll(reveal)
      .toMatchObject({ path: '/', transition: reducedMotion === 'no-preference' });
    await page.goBack();
    await expect(page.getByRole('heading', { name: 'About me', exact: true })).toBeVisible();
  });
}
