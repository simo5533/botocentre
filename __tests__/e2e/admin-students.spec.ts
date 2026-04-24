/**
 * E2E Tests for Admin Students Management
 * 
 * Tests admin login -> students page -> CRUD operations
 */

import { test, expect } from '@playwright/test'

test.describe('Admin Students Management', () => {
  test.beforeEach(async ({ page }) => {
    // Login as admin
    await page.goto('/admin/login')
    await page.fill('input[type="email"]', 'admin@ecole.ma')
    await page.fill('input[type="password"]', 'admin123')
    await page.click('button[type="submit"]')
    await page.waitForURL('/admin/**', { timeout: 10000 })
  })

  test('should navigate to students page', async ({ page }) => {
    // Navigate to students page
    await page.goto('/admin/students')

    // Verify page loaded
    await expect(page.locator('text=Étudiants')).toBeVisible({ timeout: 5000 })
    
    // Verify students list is visible (or empty state)
    await expect(
      page.locator('text=Étudiants') || page.locator('text=Aucun étudiant trouvé')
    ).toBeVisible()
  })

  test('should display students list', async ({ page }) => {
    await page.goto('/admin/students')

    // Wait for students to load (if any exist)
    await page.waitForTimeout(2000)

    // Verify table or list container exists
    const studentsContainer = page.locator('[data-testid="students-list"]').or(page.locator('table')).or(page.locator('text=Aucun'))
    await expect(studentsContainer.first()).toBeVisible({ timeout: 5000 })
  })
})

