# Assistant agentique BotoSchool (auto-hébergé)

Voir aussi l’audit mesuré : [`docs/agent-phase-a-audit.md`](./agent-phase-a-audit.md).

Phase 1 : **lecture seule**. Aucune clé OpenAI / Anthropic requise pour `/api/agent/*`.

## État mesuré (2026-08-08, session locale)

| Contrôle | Résultat |
|----------|----------|
| TypeScript | OK (`npm run typecheck`) |
| ESLint (fichiers agent) | OK (0 erreurs sur le périmètre agent) |
| Ollama `127.0.0.1:11434` | **OK** — modèles `qwen3:0.6b` + `qwen3:1.7b` |
| `npm run agent:health` | **exit 0** (`reachable`, `modelAvailable`, `structuredOutputsSupported`) avec `LOCAL_LLM_MODEL=qwen3:1.7b` |
| `npm run agent:eval` (heuristique) | passRate **1.0** (9/9) |
| `npm run agent:eval:llm` (`qwen3:1.7b`) | `fallbackRate=0` ; passRate **0.44** (4/9) ; intentAcc≈0.44 ; toolAcc≈0.56 ; `permissionViolationCount=0` ; `secretLeakCount=0` |
| `qwen3:0.6b` (essai) | trop petit : `fallbackRate≈0.8–1.0` — ne pas utiliser pour la prod |
| Fuite inter-écoles | **null / non mesurable** (Student sans `schoolId`) |
| PostgreSQL / migrate | **Bloqué** — pas de Docker, pas de Postgres local, `.env` encore `file:./dev.db` |
| Build production | Non validé (DB manquante) |
| Écritures | Toujours désactivées (`AGENT_WRITES_ENABLED=false`) |

Seuils LLM 95 % **non atteints** avec 1.7b. Ne pas activer les écritures. Remonter vers `qwen3:8b` (ou vLLM) quand le réseau le permet.

## Architecture

```text
UI AICompanion → /api/agent/chat
  → session (admin/prof cookie)
  → schoolId depuis Admin.schoolId / School défaut (pas AGENT_SCHOOL_ID métier)
  → AgentDecisionSchema (Zod) si LLM prêt
  → sinon heuristique haute confiance (≥ 0.85) lecture seule
  → outils Prisma
  → AuditLog + AgentConversation / PendingAgentAction (PostgreSQL)
```

## Commandes

```bash
npm run typecheck
npx eslint lib/agent app/api/agent --max-warnings 50
npm run agent:health
npm run agent:eval
npm run agent:eval:llm
npm run prisma:migrate:deploy
```

## Legacy OpenAI

`LEGACY_OPENAI_CHAT_ENABLED=true` (défaut) → `/api/admin/chat` = **ancien assistant OpenAI** (carte dashboard).  
Le bouton flottant `AICompanion` utilise `/api/agent/*` (Ollama), indépendamment.

## Multi-école

Fondation : `schools`, `Admin.schoolId`, tables agent.  
Isolation élèves/paiements/absences : **pas encore** dans le schéma métier.

## Ollama / vLLM

Variables dans `.env.example`. Ne déclarer le modèle prêt que si `npm run agent:health` sort 0.
