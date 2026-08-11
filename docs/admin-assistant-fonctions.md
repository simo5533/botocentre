# Agent IA admin BotoSchool — fonctions disponibles

L’**Agent IA** (icône dashboard **et** bouton flottant) appelle ces outils pour **lire et écrire** en base.  
Source code : `ai/assistant/admin-action-tools.ts` + guides dans `ai/assistant/admin-ai-tools.ts`.

---

## Élèves

| Outil | Type | Description | Paramètres |
|-------|------|-------------|------------|
| `createStudent` | Écriture | Crée un élève | **Requis :** `firstName`, `lastName`, `email`, `annee`. Optionnel : `password`, `phone`, `classId`, `fatherName`, `motherName`, `codeMassar` |
| `updateStudent` | Écriture | Modifie un élève | **Requis :** `studentId`. Optionnel : `firstName`, `lastName`, `email`, `phone`, `annee`, `classId` (0 = retirer), `password`, `isLoginBlocked`, `financialStatus` (`PAID` \| `UNPAID`) |
| `deleteStudent` | Écriture | Supprime un élève (irréversible) | **Requis :** `studentId`, `confirm` = `true` |
| `listStudents` | Lecture | Liste / recherche | Optionnel : `q` (nom/email), `take` (défaut 20) |
| `getStudent` | Lecture | Détail d’un élève | `studentId` **ou** `email` |

**Exemples de prompts**
- « Crée un élève Sara Benali, email sara@test.com, année 5ème A »
- « Liste les élèves qui s’appellent Dupont »
- « Affiche le détail de l’élève #42 »
- « Bloque la connexion de l’élève #12 »
- « Supprime l’élève #99 » *(l’assistant demandera confirmation)*

---

## Paiements

| Outil | Type | Description | Paramètres |
|-------|------|-------------|------------|
| `listUnpaidStudents` | Lecture | Élèves sans paiement du mois | Optionnel : `yearMonth` (`AAAA-MM`), `take` |
| `recordPayment` | Écriture | Enregistre un paiement mensuel | **Requis :** `studentId`, `amount`. Optionnel : `yearMonth`, `note`, `paymentMethod` (`CASH` \| `CHEQUE` \| `TRANSFER` \| `OTHER`) |

**Exemples**
- « Affiche les impayés »
- « Enregistre 500 MAD pour l’élève 45 en espèces »

---

## Inscriptions

| Outil | Type | Description | Paramètres |
|-------|------|-------------|------------|
| `listPendingEnrollments` | Lecture | Demandes en attente | Optionnel : `take` |
| `approveEnrollment` | Écriture | Approuve + crée le compte élève | **Requis :** `enrollmentId`, `password` (≥6). Optionnel : `classId` |
| `rejectEnrollment` | Écriture | Refuse une demande | **Requis :** `enrollmentId`, `rejectionReason` |

**Exemples**
- « Montre les demandes d’inscription en attente »
- « Approuve l’inscription #8 avec mot de passe Temp1234 »
- « Refuse l’inscription #3 : dossier incomplet »

---

## Classes

| Outil | Type | Description | Paramètres |
|-------|------|-------------|------------|
| `listClasses` | Lecture | Liste classes + effectifs | Optionnel : `annee`, `filiere` (`Primaire` \| `Collège` \| `Lycée`) |
| `createClass` | Écriture | Crée une classe | Optionnel : `annee`, `filiere`, `capacity` (défaut 30) |

**Exemples**
- « Liste les classes du collège »
- « Crée une classe Primaire capacité 25 »

---

## Absences

| Outil | Type | Description | Paramètres |
|-------|------|-------------|------------|
| `listAbsences` | Lecture | Absences récentes | Optionnel : `studentId`, `take` |
| `justifyAbsence` | Écriture | Justifiée / non justifiée | **Requis :** `absenceId`, `justified` (`true` \| `false`) |

**Exemples**
- « Liste les absences »
- « Marque l’absence #15 comme justifiée »

---

## Attestations

| Outil | Type | Description | Paramètres |
|-------|------|-------------|------------|
| `listAttestations` | Lecture | Demandes d’attestation | Optionnel : `status` (`EN_COURS` \| `TERMINEE` \| `ANNULEE`), `take` |
| `updateAttestationStatus` | Écriture | Change le statut | **Requis :** `attestationId`, `status` |

**Exemples**
- « Attestations en cours »
- « Passe l’attestation #7 en TERMINEE »

---

## Calendrier

| Outil | Type | Description | Paramètres |
|-------|------|-------------|------------|
| `listCalendarEvents` | Lecture | Événements calendrier | Optionnel : `take` |
| `createCalendarEvent` | Écriture | Crée un événement | **Requis :** `title`, `date`, `type`, `category`. Optionnel : `description` |

**Types** : `event` \| `exam` \| `inscription` \| `holiday` \| `semester` \| `excursion`  
**Date** : texte affiché (ex. `15 septembre 2026`)

**Exemples**
- « Liste le calendrier »
- « Crée un examen Maths le 20 septembre 2026, catégorie Examens »

---

## Personnel

| Outil | Type | Description | Paramètres |
|-------|------|-------------|------------|
| `listPersonnel` | Lecture | Liste admins / profs / secrétariat / chauffeurs | Optionnel : `role` (`SUPER_ADMIN` \| `SCOLARITE` \| `PROFESSEUR` \| `DRIVER`), `take` |

**Exemple**
- « Liste les professeurs »

---

## Statistiques (dashboard)

| Outil | Type | Description | Paramètres |
|-------|------|-------------|------------|
| `getAdminStatsSummary` | Lecture | KPI (élèves, attestations, etc.) | — |

**Exemple**
- « Résume le dashboard » / « Donne les stats »

---

## Guides UI (pas d’écriture en base)

Utilisés seulement si on demande **comment** / **où cliquer**.

| Outil | Description |
|-------|-------------|
| `explainAdminFeature` | Explique une rubrique du panneau (paramètre `feature`) |
| `getAdminPortalOverview` | Vue d’ensemble pour nouveaux admins |
| `listAdminSections` | Liste des sections du menu |

**Rubriques `feature` possibles** : `overview`, `dashboard`, `students`, `inscriptions`, `classes`, `archives`, `absences`, `base_donnees`, `bulletin`, `payments`, `parent_messages`, `association_parents`, `modules_par_annee`, `decisions`, `orientation`, `attestations`, `massar`, `calendar`, `canteen`, `transport`, `transport_live`, `objets_perdus`, `personnel`, `kb`, `audit_logs`, `settings`, `assistant`

---

## Récap rapide

| Domaine | Lecture | Écriture |
|---------|---------|----------|
| Élèves | `listStudents`, `getStudent` | `createStudent`, `updateStudent`, `deleteStudent` |
| Paiements | `listUnpaidStudents` | `recordPayment` |
| Inscriptions | `listPendingEnrollments` | `approveEnrollment`, `rejectEnrollment` |
| Classes | `listClasses` | `createClass`, `updateClass`, `deleteClass` |
| Absences | `listAbsences` | `justifyAbsence`, `deleteAbsence` |
| Attestations | `listAttestations` | `updateAttestationStatus` |
| Calendrier | `listCalendarEvents` | `createCalendarEvent`, `updateCalendarEvent`, `deleteCalendarEvent` |
| Personnel | `listPersonnel` | `createPersonnel`, `updatePersonnel`, `deletePersonnel` |
| Paiements | `listUnpaidStudents` | `recordPayment`, `deletePayment` |
| Stats | `getAdminStatsSummary` | — |
| Guides | `explainAdminFeature`, `getAdminPortalOverview`, `listAdminSections` | — |

**Total : 32 outils** (29 actions métier + 3 guides).

---

## Règles importantes

1. Un ordre clair → l’assistant **appelle l’outil** (il ne dit pas « c’est fait » sans succès réel).
2. Suppression élève : confirmation explicite (`confirm=true`).
3. Champs manquants : une question courte, puis exécution.
4. Après succès : résumé concret (ids, emails, montants, mots de passe générés).

---

*Dernière mise à jour : aligné sur le code assistant admin OpenAI (`/api/admin/chat`).*
