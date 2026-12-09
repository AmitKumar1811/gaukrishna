import { test, expect } from '@playwright/test'

test.describe('Storefront critical flows (desktop & mobile)', () => {
  test('homepage renders primary navigation and hero', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle(/Gau Krishna/i)
    await expect(page.getByRole('link', { name: /All Products/i }).first()).toBeVisible()
  })

  test('unauthenticated /cart redirects to /login with redirect query', async ({ page }) => {
    await page.goto('/cart')
    await expect(page).toHaveURL(/\/login\?redirect=%2Fcart/)
  })

  test('login page renders back-to-home link and email/password form', async ({ page }) => {
    await page.goto('/login')
    await expect(page.getByRole('link', { name: /Back to Home/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /Login/i })).toBeVisible()
  })
})
