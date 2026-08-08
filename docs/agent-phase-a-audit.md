# Audit interne — Assistant agentique BotoSchool (Phase A)

Date : 2026-08-08  
Méthode : lecture du dépôt + sondage Ollama local. **Aucun résultat inventé.**

## 1. Composants réellement présents

| Élément | Chemin | État |
|---------|--------|------|
| Orchestrateur | `lib/agent/orchestrator.ts` | Présent |
| Client LLM | `lib/agent/model-client.ts` | Présent |
| Registre outils | `lib/agent/tool-registry.ts` | Présent |
| Permissions | `lib/agent/permission-engine.ts` | Présent |
| Confirmations | `lib/agent/confirmation-store.ts` | Map mémoire process |
| UI | `frontend/components/ai-companion/AICompanion.tsx` | Monté AdminShell + ProfShell |
| API | `app/api/agent/{chat,confirm,cancel}` | Présent |
| Dataset eval | `lib/agent/eval/phase1-cases.json` | Présent, **sans runner** |
| Doc | `docs/agent-self-hosted.md` | Présent |

**Absents :** modèles Prisma Agent*, Redis confirmations, runner eval, health Ollama, pgvector agent, outils d’écriture.

## 2. Outils réellement enregistrés

Admin : `admin_get_dashboard_summary`, `admin_list_students`, `admin_list_registration_requests`, `admin_get_unpaid_students`, `admin_list_absences`, `admin_get_calendar_events`, `admin_get_massar_queue_summary`.

Prof : `professor_get_today_schedule`, `professor_list_own_classes`, `professor_get_own_class_students`, `professor_list_own_class_absences`.

## 3. Outils déclarés mais non reliés

Tous les outils d’écriture du brief produit (paiements, admissions, notes, messages, etc.) — **non enregistrés**, flags `false`.

## 4. Contrôles de permission réels

- Session cookie `requireAdmin` / `requireProfessor` (pas de userId client).
- `allowedRoles` + `canUseTool` avant exécution.
- Prof : filtre `professorId` / classe enseignée.
- Kill switches `AGENT_ENABLED`, `AGENT_*_ENABLED`, `AGENT_READ_ONLY`.

## 5. Contrôles uniquement déclaratifs

- `AGENT_SCHOOL_ID` : stamp audit uniquement, **jamais** dans `where` Prisma.
- `adminRole` (SCOLARITE vs ADMIN) : ignoré (`void adminRole`) — mêmes lectures agent.
- Prompts anti-injection : texte système seulement.

## 6. Fuite entre écoles

**Schéma mono-tenant.** Seul `TransportRoute.schoolId` existe. `Student`, `Admin`, `ClassAbsence`, paiements : **pas de schoolId**.  
Les tests « école A vs école B » sont **impossibles** tant que le schéma n’est pas multi-tenant. Le risque actuel = **déploiement unique** (toute donnée de l’instance).

## 7. Fuite entre rôles

Prof → outils admin : **bloqué** (rôles + permissions).  
Heuristique ne propose pas `admin_get_unpaid_students` au prof.  
Admin → toutes les données de l’instance : **par design** mono-école.

## 8. Typage

`tsc --noEmit` était vert après Phase 1. À revalider après changements.

## 9. Dépendances manquantes

- `eslint` / `eslint-config-next` **absents** de `package.json` → `npm run lint` échoue.
- Lockfile : **npm** (`package-lock.json`).

## 10. Non testable sans infra

- Ollama : sondage du 2026-08-08 → **OLLAMA_UNREACHABLE** sur `127.0.0.1:11434`.
- Multi-école E2E : bloqué par schéma.
- Langues : aucun benchmark exécuté.

## 11. Écarts doc ↔ code

| Doc | Réalité |
|-----|---------|
| Validation schoolId serveur | Stamp décoratif |
| Fallback heuristique sûr | Exécute encore des outils lecture + renvoie données métier |
| Confirmations persistées | Non (Map) |
| RAG branché agent | Non |

## Verdict Phase 1 (mesuré, pas estimé)

Architecture réelle présente ; **fonctionnement LLM non validé** ; isolation multi-école **absente au schéma** ; lint **cassé** ; eval **non exécutable**.  
Ne pas présenter un % de précision modèle tant que le runner et Ollama n’ont pas produit de chiffres.
