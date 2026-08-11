# Agent IA admin BotoSchool — fonctions disponibles

L’**Agent IA** (icône dashboard **et** bouton flottant) appelle ces outils pour **lire et écrire** en base.  
Source code : `ai/assistant/admin-action-tools.ts` + `lib/agent/tools/admin-tool-registry.ts`.

Catalogue global de l’app : `docs/FONCTIONS_APP.md`.

---

## Élèves

| Outil | Type | Description | Paramètres |
|-------|------|-------------|------------|
| `createStudent` | Écriture | Crée un élève | **Requis :** `firstName`, `lastName`, `email`. Optionnel : `annee`, `password`, `phone`, `classId`, `fatherName`, `motherName`, `codeMassar` |
| `updateStudent` | Écriture | Modifie un élève | **Requis :** `studentId`. Optionnel : `firstName`, `lastName`, `email`, `phone`, `annee`, `classId` (0 = retirer), `password`, `isLoginBlocked`, `financialStatus` (`PAID` \| `UNPAID`) |
| `deleteStudent` | Écriture | Supprime un élève (irréversible) | **Requis :** `studentId` (+ confirmation UI) |
| `listStudents` | Lecture | Liste / recherche | Optionnel : `q` (nom/email), `take` (défaut 20) |
| `getStudent` | Lecture | Détail d’un élève | `studentId` **ou** `email` |

**Exemples**
- « Ajoute Sara Benali, email sara@test.com »
- « Liste les élèves qui s’appellent Dupont »
- « Bloque la connexion de l’élève #12 »
- « Supprime l’élève #99 » *(bouton Confirmer)*

---

## Paiements

| Outil | Type | Description | Paramètres |
|-------|------|-------------|------------|
| `listUnpaidStudents` | Lecture | Élèves sans paiement du mois | Optionnel : `yearMonth` (`AAAA-MM`), `take` |
| `recordPayment` | Écriture | Enregistre un paiement mensuel | **Requis :** `studentId`, `amount`. Optionnel : `yearMonth`, `note`, `paymentMethod` (`CASH` \| `CHEQUE` \| `TRANSFER` \| `OTHER`) |
| `deletePayment` | Écriture | Supprime un paiement | **Requis :** `paymentId` (+ confirmation UI) |

---

## Inscriptions

| Outil | Type | Description | Paramètres |
|-------|------|-------------|------------|
| `listPendingEnrollments` | Lecture | Demandes en attente | Optionnel : `take` |
| `approveEnrollment` | Écriture | Approuve + crée le compte élève | **Requis :** `enrollmentId`, `password` (≥6). Optionnel : `classId` |
| `rejectEnrollment` | Écriture | Refuse une demande | **Requis :** `enrollmentId`, `rejectionReason` |

---

## Classes

| Outil | Type | Description | Paramètres |
|-------|------|-------------|------------|
| `listClasses` | Lecture | Liste classes + effectifs | Optionnel : `annee`, `filiere` |
| `createClass` | Écriture | Crée une classe | **Requis :** `filiere` et/ou `annee` (ex. Collège / 2ème année collège). Optionnel : `capacity`, `name`. Pas de défaut Primaire. |
| `updateClass` | Écriture | Modifie une classe | **Requis :** `classId`. Optionnel : `name`, `filiere`, `annee`, `capacity` |
| `deleteClass` | Écriture | Supprime une classe (élèves détachés) | **Requis :** `classId` (+ confirmation UI) |

---

## Absences

| Outil | Type | Description | Paramètres |
|-------|------|-------------|------------|
| `createAbsence` | Écriture | Enregistre une absence | **Requis :** nom, email ou `studentId`. Optionnel : `date` (YYYY-MM-DD, défaut aujourd’hui), `slotId`, `classId`, `justified` |
| `listAbsences` | Lecture | Absences récentes | Optionnel : `studentId`, `take` |
| `justifyAbsence` | Écriture | Justifiée / non justifiée | **Requis :** `absenceId`, `justified` |
| `deleteAbsence` | Écriture | Supprime une absence | **Requis :** `absenceId` (+ confirmation UI) |

---

## Attestations

| Outil | Type | Description | Paramètres |
|-------|------|-------------|------------|
| `listAttestations` | Lecture | Demandes d’attestation | Optionnel : `status` (`EN_COURS` \| `TERMINEE` \| `ANNULEE`), `take` |
| `updateAttestationStatus` | Écriture | Change le statut | **Requis :** `attestationId`, `status` |

---

## Calendrier

| Outil | Type | Description | Paramètres |
|-------|------|-------------|------------|
| `listCalendarEvents` | Lecture | Événements | Optionnel : `take` |
| `createCalendarEvent` | Écriture | Crée un événement | **Requis :** `title`, `date`, `type`, `category`. Optionnel : `description` |
| `updateCalendarEvent` | Écriture | Modifie un événement | **Requis :** `eventId` + champs |
| `deleteCalendarEvent` | Écriture | Supprime un événement | **Requis :** `eventId` (+ confirmation UI) |

**Types** : `event` \| `exam` \| `inscription` \| `holiday` \| `semester` \| `excursion`

---

## Personnel

| Outil | Type | Description | Paramètres |
|-------|------|-------------|------------|
| `listPersonnel` | Lecture | Liste le personnel | Optionnel : `role`, `take` |
| `createPersonnel` | Écriture | Crée un compte | **Requis :** `firstName`, `lastName`, `email`. Optionnel : `role` (`PROFESSEUR` par défaut), `password`, `phone` |
| `updatePersonnel` | Écriture | Modifie | **Requis :** `personnelId` + champs |
| `deletePersonnel` | Écriture | Désactive le compte | **Requis :** `personnelId` (+ confirmation UI) |

---

## Statistiques

| Outil | Type | Description |
|-------|------|-------------|
| `getAdminStatsSummary` | Lecture | KPI dashboard |

---

## Guides UI

| Outil | Description |
|-------|-------------|
| `explainAdminFeature` | Explique une rubrique (`feature`) |
| `getAdminPortalOverview` | Vue d’ensemble |
| `listAdminSections` | Liste du menu |

---

## Récap

| Domaine | Lecture | Écriture |
|---------|---------|----------|
| Élèves | `listStudents`, `getStudent` | `createStudent`, `updateStudent`, `deleteStudent` |
| Paiements | `listUnpaidStudents` | `recordPayment`, `deletePayment` |
| Inscriptions | `listPendingEnrollments` | `approveEnrollment`, `rejectEnrollment` |
| Classes | `listClasses` | `createClass`, `updateClass`, `deleteClass` |
| Absences | `listAbsences` | `createAbsence`, `justifyAbsence`, `deleteAbsence` |
| Attestations | `listAttestations` | `updateAttestationStatus` |
| Calendrier | `listCalendarEvents` | `createCalendarEvent`, `updateCalendarEvent`, `deleteCalendarEvent` |
| Personnel | `listPersonnel` | `createPersonnel`, `updatePersonnel`, `deletePersonnel` |
| Stats | `getAdminStatsSummary` | — |
| Guides | 3 outils | — |

**Total : 33 outils** (30 actions + 3 guides).

---

*Dernière mise à jour : Agent IA CRUD (août 2026).*
