/**
 * E2E Tests for Authentication Flow
 * 
 * Tests the complete user journey: login -> dashboard -> logout
 */

import { test, expect } from '@playwright/test'

test.describe('Authentication Flow', () => {
  test('student should be able to login and access dashboard', async ({ page }) => {
    // Navigate to login page
    await page.goto('/login')

    // Fill login form
    await page.fill('input[type="email"]', 'basma@ecole.ma')
    await page.fill('input[type="password"]', 'password123')

    // Submit form
    await page.click('button[type="submit"]')

    // Wait for redirect to dashboard
    await page.waitForURL('/dashboard', { timeout: 10000 })

    // Verify dashboard elements are visible
    await expect(page.locator('text=Tableau de bord')).toBeVisible({ timeout: 5000 })
  })

  test('should show error for invalid credentials', async ({ page }) => {
    await page.goto('/login')

    await page.fill('input[type="email"]', 'invalid@test.com')
    await page.fill('input[type="password"]', 'wrongpassword')

    await page.click('button[type="submit"]')

    // Should show error message
    await expect(page.locator('text=Identifiants invalides')).toBeVisible({ timeout: 5000 })

    // Should stay on login page
    expect(page.url()).toContain('/login')
  })

  test('admin should be able to login and access admin panel', async ({ page }) => {
    await page.goto('/admin/login')

    await page.fill('input[type="email"]', 'admin@ecole.ma')
    await page.fill('input[type="password"]', 'admin123')

    await page.click('button[type="submit"]')

    // Wait for redirect to admin dashboard
    await page.waitForURL('/admin/dashboard', { timeout: 10000 })

    // Verify admin panel is visible
    await expect(page.locator('text=Dashboard')).toBeVisible({ timeout: 5000 })
  })
})

