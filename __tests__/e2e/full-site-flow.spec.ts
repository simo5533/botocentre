/**
 * Grand test E2E – Déroulement complet du site
 *
 * Enchaîne les parcours : accueil, étudiant, admin, professeur, parent.
 * Utilise les comptes du seed (voir prisma/seed.ts).
 *
 * Lancer : npm run test:e2e -- __tests__/e2e/full-site-flow.spec.ts
 * Avec UI : npm run test:e2e:ui -- __tests__/e2e/full-site-flow.spec.ts
 */

import { test, expect } from "@playwright/test"

test.describe("Déroulement complet du site", () => {
  test.describe.configure({ mode: "serial" })

  test("1. Page d'accueil et redirection vers login", async ({ page }) => {
    await page.goto("/")
    await page.waitForLoadState("networkidle")
    await expect(page).toHaveURL(/\/(login|dashboard)/)
  })

  test("2. Parcours étudiant : login → dashboard", async ({ page }) => {
    await page.goto("/login")
    await page.fill('input[type="email"]', "adam@ecole.ma")
    await page.fill('input[type="password"]', "adam1234")
    await page.click('button[type="submit"]')
    await page.waitForURL(/\/dashboard/, { timeout: 15000 })
    await expect(page.locator("text=Tableau de bord").first()).toBeVisible({ timeout: 8000 })
  })

  test("3. Parcours admin : login → dashboard → pages clés", async ({ page }) => {
    await page.goto("/admin/login")
    await page.fill('input[type="email"]', "admin@ecole.ma")
    await page.fill('input[type="password"]', "admin123")
    await page.click('button[type="submit"]')
    await page.waitForURL(/\/admin\/dashboard/, { timeout: 15000 })
    await expect(page.locator("text=Dashboard").first()).toBeVisible({ timeout: 8000 })

    await page.goto("/admin/students")
    await page.waitForLoadState("networkidle")
    await expect(
      page.locator("text=Étudiants").or(page.locator("text=Aucun étudiant")).first()
    ).toBeVisible({ timeout: 8000 })

    await page.goto("/admin/classes")
    await page.waitForLoadState("networkidle")
    await expect(
      page.locator("text=Groupes de cours").or(page.locator("text=Emploi")).first()
    ).toBeVisible({ timeout: 8000 })

    await page.goto("/admin/bulletin")
    await page.waitForLoadState("networkidle")
    await expect(
      page.locator("text=Bulletin").or(page.locator("text=Notes par groupe")).first()
    ).toBeVisible({ timeout: 8000 })

    await page.goto("/admin/settings")
    await page.waitForLoadState("networkidle")
    await expect(
      page.locator("text=Paramètres").or(page.locator("text=Settings")).first()
    ).toBeVisible({ timeout: 8000 })
  })

  test("4. Parcours professeur : login → dashboard", async ({ page }) => {
    await page.goto("/prof/login")
    await page.fill('input[type="email"]', "prof@ecole.ma")
    await page.fill('input[type="password"]', "prof123")
    await page.click('button[type="submit"]')
    await page.waitForURL(/\/prof\/dashboard/, { timeout: 15000 })
    await expect(
      page.locator("text=Notes des étudiants").or(page.locator("text=Tableau de bord")).first()
    ).toBeVisible({ timeout: 8000 })
  })

  test("5. Parcours parent : login → dashboard", async ({ page }) => {
    await page.goto("/parent/login")
    await page.fill('input[type="email"]', "parent.alami@ecole.ma")
    await page.fill('input[type="password"]', "parent123")
    await page.click('button[type="submit"]')
    await page.waitForURL(/\/parent\/dashboard/, { timeout: 15000 })
    await expect(
      page.locator("text=Tableau de bord").or(page.locator("text=Enfants")).first()
    ).toBeVisible({ timeout: 8000 })
  })

  test("6. Erreur de connexion (identifiants invalides)", async ({ page }) => {
    await page.goto("/login")
    await page.fill('input[type="email"]', "invalide@test.com")
    await page.fill('input[type="password"]', "mauvais")
    await page.click('button[type="submit"]')
    await expect(
      page.locator("text=Identifiants invalides").or(page.locator("text=invalide")).or(page.locator("text=Erreur"))
    ).toBeVisible({ timeout: 8000 })
    await expect(page).toHaveURL(/\/login/)
  })

  test("7. API health répond", async ({ request }) => {
    const res = await request.get("/api/health")
    expect(res.ok()).toBeTruthy()
    const body = await res.json()
    expect(body?.success === true && body?.data?.status === "ok").toBeTruthy()
  })
})
