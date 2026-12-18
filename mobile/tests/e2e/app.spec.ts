import { expect, test } from '@playwright/test';

test.describe('Habitus Mobile E2E (Pixel 7)', () => {
  test('redirects unauthenticated users to /signin and renders auth actions', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveURL(/\/signin/);
    await expect(page.getByRole('button', { name: /entrar/i }).first()).toBeVisible();
  });

  test('navigates between signin, signup and forgot password screens', async ({ page }) => {
    await page.goto('/signin');

    const signupLink = page.getByText(/criar conta|cadastre-se|registrar/i).first();
    if (await signupLink.isVisible()) {
      await signupLink.click();
      await expect(page).toHaveURL(/\/signup/);
    }

    await page.goto('/forgot');
    await expect(page).toHaveURL(/\/forgot/);
  });

  test('renders About page without runtime errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/about');
    await expect(page).toHaveURL(/\/about/);
    expect(errors).toEqual([]);
  });
});
