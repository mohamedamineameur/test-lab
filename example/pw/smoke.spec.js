import { expect, test } from '@playwright/test';

test('[e2e] arithmetic sanity', async () => {
    expect(1 + 1).toBe(2);
});

test('[frontend] about:blank has empty title', async ({ page }) => {
    await page.goto('about:blank');
    expect(await page.title()).toBe('');
});
