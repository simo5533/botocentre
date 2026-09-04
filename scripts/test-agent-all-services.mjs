/**
 * Test live Agent IA — tous les services admin (mots-clés, sans LLM).
 * Usage: node scripts/test-agent-all-services.mjs [baseUrl]
 */
const BASE = process.argv[2] || "http://localhost:3000"

const PROMPTS = [
  { label: "Liste élèves", message: "liste eleves" },
  { label: "Impayés", message: "impayes" },
  { label: "Stats dashboard", message: "stats" },
  { label: "Liste absences", message: "liste absences" },
  { label: "Liste classes", message: "liste classes" },
  { label: "Inscriptions en attente", message: "liste inscriptions en attente" },
  { label: "Calendrier", message: "liste calendrier" },
  { label: "Personnel", message: "liste personnel" },
  { label: "Attestations (PDF)", message: "télécharger attestation" },
  { label: "Liens EDT collège", message: "donne emploi temps 2eme annee college" },
  { label: "Génère EDT #25", message: "génère emploi du temps classe #25" },
]

async function loginAdmin() {
  const res = await fetch(`${BASE}/api/admin/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "admin@ecole.ma", password: "admin123" }),
  })
  const raw = await res.text()
  let data
  try {
    data = JSON.parse(raw)
  } catch {
    throw new Error(`Login admin: réponse non-JSON (${res.status}): ${raw.slice(0, 120)}`)
  }
  const setCookie = res.headers.get("set-cookie") || ""
  const cookies = setCookie.split(/,(?=\s*\w+=)/).map((c) => c.split(";")[0].trim()).filter(Boolean)
  const cookie = cookies.join("; ")
  if (!res.ok || !data?.success) {
    throw new Error(`Login admin échoué: ${data?.error || res.status}`)
  }
  if (!cookie) {
    throw new Error("Login admin: aucun cookie reçu")
  }
  return cookie
}

async function chat(cookie, message) {
  const res = await fetch(`${BASE}/api/agent/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookie,
    },
    body: JSON.stringify({
      message,
      portal: "admin",
      pathname: "/admin/agent",
    }),
  })
  const data = await res.json()
  return { ok: res.ok, status: res.status, data }
}

async function main() {
  console.log(`=== Test Agent IA (${PROMPTS.length} services) — ${BASE} ===\n`)
  const cookie = await loginAdmin()
  console.log("✓ Admin connecté\n")

  let passed = 0
  let failed = 0

  for (const { label, message } of PROMPTS) {
    try {
      const { ok, status, data } = await chat(cookie, message)
      const state = data?.data?.state ?? data?.state
      const agentMsg = data?.data?.message ?? data?.message ?? ""
      const success = ok && state !== "FAILED" && agentMsg.length > 0
      if (success) {
        passed++
        const preview = agentMsg.replace(/\s+/g, " ").slice(0, 120)
        console.log(`✓ ${label}`)
        console.log(`  → ${preview}${agentMsg.length > 120 ? "…" : ""}\n`)
      } else {
        failed++
        console.log(`✗ ${label} (HTTP ${status}, state=${state})`)
        console.log(`  → ${JSON.stringify(data?.error || agentMsg).slice(0, 200)}\n`)
      }
    } catch (e) {
      failed++
      console.log(`✗ ${label}`)
      console.log(`  → ${e instanceof Error ? e.message : e}\n`)
    }
  }

  console.log(`--- Résultat: ${passed}/${PROMPTS.length} OK, ${failed} échec(s) ---`)
  process.exit(failed > 0 ? 1 : 0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
