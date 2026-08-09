# Validation — Agent Admin actions BotoSchool

Date : 2026-08-09  
Décision globale : **GO conditionnel** (lectures + écritures risk 2 activables ; paiements / admissions / delete = **NO-GO** jusqu’aux E2E)

---

## 1. Fichiers analysés (audit)

- `ai/assistant/admin-action-tools.ts` — 20 actions métier Prisma
- `ai/assistant/admin-ai-tools.ts` — guides + dispatch
- `lib/agent/**` — orchestrateur, persistence, confirm, registry Phase 1
- `app/api/agent/{chat,confirm,cancel}/route.ts`
- `app/api/admin/chat/route.ts`
- `frontend/components/ai-companion/AICompanion.tsx`
- `frontend/components/admin-v2/AdminChatAssistant.tsx`
- `frontend/components/admin-v2/AdminShell.tsx`
- `prisma/schema.prisma` (Student sans schoolId → `single_deployment`)
- Auth `requireAdmin` / `resolveSchoolFromAdminId`

**Constat audit :** deux stacks (OpenAI write vs agent read-only) ; FAB admin branché OpenAI ; pas de verify ; pas de registre unique Zod.

---

## 2. Fichiers modifiés / créés

| Fichier | Rôle |
|---------|------|
| `lib/agent/tools/admin-tool-schemas.ts` | Schémas Zod `.strict()` |
| `lib/agent/tools/admin-tool-registry.ts` | Registre unique 23 outils + verify |
| `lib/agent/entity-resolution/admin-entity-resolver.ts` | Résolution élève + normalisations |
| `lib/agent/tools/index.ts` | Enregistrement registre |
| `lib/agent/config.ts` | Flags outils + `LEGACY_OPENAI_CHAT_ENABLED=false` |
| `lib/agent/permission-engine.ts` | Permissions écriture + flags |
| `lib/agent/risk-engine.ts` | Label risk 4 = irréversible |
| `lib/agent/prompts/admin-system.ts` | Prompt action-first |
| `lib/agent/orchestrator.ts` | Heuristiques + format résultats |
| `app/api/agent/confirm/route.ts` | Injecte `confirm=true` pour delete |
| `app/api/admin/chat/route.ts` | Bridge agent si legacy off |
| `frontend/.../AICompanion.tsx` | Admin → `/api/agent/*` |
| `frontend/.../AdminChatAssistant.tsx` | Même moteur + boutons confirm |
| `.env.example` | Flags recommandés |
| `__tests__/lib/agent/admin-tool-registry.test.ts` | Tests unitaires |
| `ai/assistant/admin-action-tools.ts` | `createdStudentId` sur approve |

---

## 3. Liste des 23 outils (registre unique)

| Outil | Type | Risk | Flag défaut | Confirmation | GO/NO-GO |
|-------|------|------|-------------|--------------|----------|
| `listStudents` | READ | 1 | — | non | **GO** (schéma + registry) |
| `getStudent` | READ | 1 | — | non | **GO** |
| `listUnpaidStudents` | READ | 1 | — | non | **GO** |
| `listPendingEnrollments` | READ | 1 | — | non | **GO** |
| `listClasses` | READ | 1 | — | non | **GO** |
| `listAbsences` | READ | 1 | — | non | **GO** |
| `listAttestations` | READ | 1 | — | non | **GO** |
| `listCalendarEvents` | READ | 1 | — | non | **GO** |
| `listPersonnel` | READ | 1 | — | non | **GO** (bloqué SCOLARITE) |
| `getAdminStatsSummary` | READ | 1 | — | non | **GO** |
| `explainAdminFeature` | READ | 0 | — | non | **GO** |
| `getAdminPortalOverview` | READ | 0 | — | non | **GO** |
| `listAdminSections` | READ | 0 | — | non | **GO** |
| `createClass` | WRITE | 2 | `createClass=true` | oui | **GO conditionnel** |
| `justifyAbsence` | WRITE | 2 | `justifyAbsence=true` | oui | **GO conditionnel** |
| `updateAttestationStatus` | WRITE | 2 | `updateAttestation=true` | oui | **GO conditionnel** |
| `createCalendarEvent` | WRITE | 2 | `createCalendarEvent=true` | oui | **GO conditionnel** |
| `createStudent` | WRITE | 3 | `createStudent=true` | oui | **GO conditionnel** |
| `updateStudent` | WRITE | 3 | `updateStudent=true` | oui | **GO conditionnel** |
| `recordPayment` | WRITE | 3 | `recordPayment=false` | oui | **NO-GO** (flag off) |
| `approveEnrollment` | WRITE | 3 | `approveEnrollment=false` | oui | **NO-GO** |
| `rejectEnrollment` | WRITE | 3 | `rejectEnrollment=false` | oui | **NO-GO** |
| `deleteStudent` | WRITE | 4 | `deleteStudent=false` | oui (+ inject serveur) | **NO-GO** |

Les anciens outils `admin_list_*` restent enregistrés pour compat eval Phase 1 ; le prompt admin pointe vers les noms canoniques.

---

## 4. Architecture

```
Dashboard AdminChatAssistant ─┐
                              ├─ /api/agent/chat|confirm|cancel
FAB AICompanion (admin) ──────┘         │
                                        ▼
                              lib/agent/orchestrator
                                        │
                              admin-tool-registry (Zod)
                                        │
                              executeActionTool (métier unique)
                                        │
                                      Prisma
```

OpenAI : uniquement si `LEGACY_OPENAI_CHAT_ENABLED=true`.

---

## 5. Sécurité

| Contrôle | Statut |
|----------|--------|
| `schoolId` / rôle depuis session | Oui |
| Args interdits strippés | Oui |
| Confirm UI → serveur (pas args client libres) | Oui |
| `confirm=true` delete injecté serveur | Oui |
| Idempotence PendingAgentAction | Oui (existant) |
| Verify après écriture | Oui (hooks registry) |
| Heuristique sans écriture | Oui (risk≥2 interdit) |
| Fallback LLM down = pas d’écriture | Oui (`isWriteToolAllowed`) |
| Mot de passe hors audit | Partiel (réponse admin seulement ; pending JSON peut encore contenir password approve — à durcir) |
| Filtrage schoolId sur Student | **Non** (schéma mono-école) |

---

## 6. Tests exécutés

| Suite | Résultat |
|-------|----------|
| Jest `__tests__/lib/agent/admin-tool-registry.test.ts` | **PASS** (schémas, normalisations, catalog, risk) |
| TypeScript `tsc --noEmit` | **PASS** (après correctifs) |
| ESLint full | Non exécuté dans cette passe |
| Build production | Non exécuté |
| E2E paiements / delete / double clic | **Non exécutés** → flags sensibles OFF |

### Couverture tests unitaires (fait)

- schéma valide / invalide / strict (schoolId refusé)
- delete sans confirm LLM
- montant paiement invalide
- normalise mois / mode paiement
- confirmation risk≥2

### Manquant pour GO complet (E2E)

- succès + erreur + permission + double exécution **par outil d’écriture**
- homonymes UI
- expiration pending
- injection prompt / SQL

---

## 7. Critères d’acceptation (checklist)

| # | Critère | Statut |
|---|---------|--------|
| 1 | Ordre → bon outil | Partiel (LLM local + heuristiques lectures) |
| 2 | Extraction champs | Partiel |
| 3 | Champs manquants | Oui (Zod / missingFields) |
| 4 | Homonymes | Service prêt ; wiring orchestrator partiel |
| 5 | Permission écriture | Oui |
| 6 | Confirm écritures | Oui risk≥2 |
| 7 | Delete confirm renforcée | Flag off + inject serveur |
| 8 | Pas d’écriture fallback | Oui |
| 9 | Idempotence | Oui confirm path |
| 10 | Verify | Oui outils write registry |
| 11 | Pas de faux succès | Oui si verify fail |
| 12 | Ids réels | Oui formatters |
| 13 | Password logs | Partiel |
| 14 | Isolation école | Foundation only |
| 15 | 23 outils registre | Oui |
| 16 | Dashboard = FAB | Oui `/api/agent` |
| 17 | OpenAI off | Défaut `false` |
| 18 | tsc | Oui |
| 19 | ESLint | Non vérifié ici |
| 20 | Tests | Unitaires OK ; E2E non |
| 21 | Build | Non vérifié ici |

---

## 8. Prochaines activations recommandées

1. `AGENT_WRITES_ENABLED=true` + `AGENT_READ_ONLY=false` (déjà dans `.env.example`)
2. E2E `createStudent` / `createClass` / `justifyAbsence`
3. Puis `AGENT_TOOL_RECORD_PAYMENT=true` + E2E paiement
4. Puis enrollments
5. Enfin `AGENT_TOOL_DELETE_STUDENT=true`

---

## 9. Décision

**GO pour lectures + écritures risk 2–3 flaguées on (hors paiement/admission/delete).**  
**NO-GO production** pour `recordPayment`, `approveEnrollment`, `rejectEnrollment`, `deleteStudent` jusqu’aux E2E demandés.
