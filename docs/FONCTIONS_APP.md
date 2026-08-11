# BotoSchool — fonctions de l’application

Catalogue des fonctions par portail.  
L’**Agent IA** (admin) peut **ajouter, modifier et supprimer** en base sur les services listés en fin de document.

---

## Portails

| Portail | Connexion | Rôle |
|---------|-----------|------|
| Administration | `/admin/login` | Super admin, admin, secrétariat (`SCOLARITE`) |
| Élève | `/login` | Compte élève |
| Parent | `/parent/login` | Compte parent |
| Professeur | `/prof/login` | Compte `PROFESSEUR` |
| Chauffeur | `/driver/login` | Compte `DRIVER` |
| Inscription publique | `/inscription` | Demande d’inscription (sans compte) |

---

## 1. Administration

Tableau de bord : `/admin/dashboard` — KPI + **Agent IA**.

### Scolarité

| Rubrique | Chemin | Fonctions |
|----------|--------|-----------|
| Étudiants | `/admin/students` | Créer, modifier, supprimer, photo, classe, export, blocage connexion |
| Demandes d’inscription | `/admin/inscriptions` | Lister, approuver (crée le compte), refuser |
| Classes | `/admin/classes` | Créer / modifier / supprimer, capacité, emploi du temps, messages classe |
| Archives effectifs | `/admin/archives` | Effectifs archivés (PDF / Excel) |
| Absences | `/admin/absences` | Saisir, justifier, filtrer (classe, date, élève) |
| Base de données | `/admin/base-donnees` | Import / extraction (PDF, Excel, OCR bulletin) |
| Bulletin | `/admin/bulletin` | Notes par classe, validation, publication |
| Modules par année | `/admin/modules-par-annee` | Matières par niveau / année |
| Décisions | `/admin/decisions` | Passage / redoublement / fin d’année |
| Attestations | `/admin/attestations` | Traiter les demandes, PDF, statuts |
| MASSAR | `/admin/massar` | Sync notes / absences |
| Calendrier | `/admin/calendar` | Événements, examens, vacances, excursions |

### Trésorerie & communication

| Rubrique | Chemin | Fonctions |
|----------|--------|-----------|
| Trésorerie | `/admin/payments` | Paiements mensuels, impayés, historique |
| Communication parents | `/admin/parent-messages` | Messages parents + rapports prof → parents |
| Association parents | `/admin/association-parents` | Membres, réunions, événements |

### Vie scolaire & services

| Rubrique | Chemin | Fonctions |
|----------|--------|-----------|
| Orientation & concours | `/admin/orientation` | Publications, réunions, questions |
| Cantine | `/admin/canteen` | Menus, tarifs, réservations |
| Garde déjeuner | `/admin/garde-dejeuner` | Inscriptions et paiements garde |
| Transport | `/admin/transport` | Lignes, bus, groupes, demandes |
| Transport live | `/admin/transport-live` | Suivi GPS des trajets |
| Objets perdus | `/admin/objets-perdus` | Signalements et objets trouvés |
| Galerie | `/admin/gallery` | Albums photos |

### Organisation

| Rubrique | Chemin | Fonctions |
|----------|--------|-----------|
| Personnel | `/admin/personnel` | Profs, secrétaires, chauffeurs |
| Knowledge Base | `/admin/kb` | Documents pour l’IA élève (RAG) |
| Audit logs | `/admin/audit-logs` | Journal des actions sensibles |
| Paramètres | `/admin/settings` | Année scolaire, archivage, profil |

Le secrétariat (`SCOLARITE`) n’accède pas à Personnel, Paramètres ni Audit logs.

---

## 2. Portail élève (`/dashboard`)

| Fonction | Description |
|----------|-------------|
| Tableau de bord | KPI, actions rapides |
| Attestations | Demander et télécharger un PDF |
| Absences | Consulter (justifiée / non justifiée) |
| Notes / bulletin | Consulter les notes publiées |
| Documents | Fichiers scolaires |
| Inscriptions | Suivi / réinscription |
| Calendrier | Événements de l’école |
| Messages de classe | Messages admin / prof |
| Orientation | Concours, réunions, questions |
| Cantine | Menus / réservations |
| Transport | Choix de ligne |
| Objets perdus | Signaler / consulter |
| Galerie | Photos |
| Assistant scolarité | Questions sur le portail (guide, pas d’écriture admin) |
| Paramètres | Apparence / profil |

---

## 3. Portail parent (`/parent`)

| Fonction | Description |
|----------|-------------|
| Tableau de bord | Vue enfants rattachés |
| Absences | Absences de l’élève |
| Communication | Messages à l’école |
| Réclamation | Contacter la scolarité |
| Association | Espace association parents |
| Orientation | Concours / réunions |
| Transport | Suivi / infos transport |
| Objets perdus | Signalements |
| Galerie | Photos |

---

## 4. Portail professeur (`/prof`)

| Fonction | Description |
|----------|-------------|
| Tableau de bord | Classes affectées |
| Emploi du temps | Cours du jour / semaine |
| Élèves de la classe | Liste |
| Absences | Consulter et **saisir** via l’Agent IA |
| Notes | Saisir via l’Agent IA (`note Omar 15`) |
| Orientation | Consulter les publications |

L’**Agent IA professeur** agit sur ses classes : emploi du temps, élèves, absences, notes.  
Détail : `docs/prof-assistant-fonctions.md`.

---

## 5. Portail chauffeur (`/driver`)

| Fonction | Description |
|----------|-------------|
| Transport | Trajets, élèves de la ligne, suivi live |

---

## 6. Agent IA (administration)

Icône dashboard **et** bouton flottant.  
Les **suppressions** demandent le bouton **Confirmer**.

### Élèves

| Action | Exemple de tâche |
|--------|------------------|
| Créer | « Ajoute Sara Benali, email sara@test.com » *(prénom + nom + email suffisent)* |
| Modifier | « Bloque la connexion de l’élève #12 » |
| Supprimer | « Supprime l’élève #99 » |
| Lister / détail | « Liste les Dupont » / « Détail élève #42 » |

### Paiements

| Action | Exemple |
|--------|---------|
| Impayés | « Affiche les impayés » |
| Enregistrer | « Enregistre 500 MAD pour l’élève 45 en espèces » |
| Supprimer | « Supprime le paiement #18 » |

### Inscriptions

| Action | Exemple |
|--------|---------|
| Lister | « Demandes d’inscription en attente » |
| Approuver | « Approuve l’inscription #8 avec mot de passe Temp1234 » |
| Refuser | « Refuse l’inscription #3 : dossier incomplet » |

### Classes

| Action | Exemple |
|--------|---------|
| Lister | « Liste les classes du collège » |
| Créer | « Crée classe 2ème année collège » / « Crée une classe lycée tronc commun » |
| Modifier | « Passe la capacité de la classe #4 à 30 » |
| Supprimer | « Supprime la classe #3 » |

### Absences

| Action | Exemple |
|--------|---------|
| Lister | « Liste les absences » |
| Ajouter | « Ajoute absence Omar Laasri » / « Ajoute une absence pour Sara Benali aujourd’hui » |
| Justifier | « Marque l’absence #15 comme justifiée » |
| Supprimer | « Supprime l’absence #15 » |

### Attestations

| Action | Exemple |
|--------|---------|
| Lister | « Attestations en cours » |
| Statut | « Passe l’attestation #7 en TERMINEE » |

### Calendrier

| Action | Exemple |
|--------|---------|
| Lister | « Liste le calendrier » |
| Créer | « Crée un examen Maths le 20 septembre 2026, catégorie Examens » |
| Modifier | « Change le titre de l’événement #5 » |
| Supprimer | « Supprime l’événement #5 » |

### Personnel

| Action | Exemple |
|--------|---------|
| Lister | « Liste les professeurs » |
| Créer | « Ajoute le prof Karim Ali, email karim@test.com » *(prénom + nom + email)* |
| Modifier | « Désactive le personnel #6 » |
| Désactiver | « Supprime le personnel #6 » *(désactivation, pas suppression physique des admins)* |

### Stats

« Résume le dashboard » / « Donne les stats »

### Outils techniques (33)

`createStudent`, `updateStudent`, `deleteStudent`, `listStudents`, `getStudent`,  
`listUnpaidStudents`, `recordPayment`, `deletePayment`,  
`listPendingEnrollments`, `approveEnrollment`, `rejectEnrollment`,  
`listClasses`, `createClass`, `updateClass`, `deleteClass`,  
`createAbsence`, `listAbsences`, `justifyAbsence`, `deleteAbsence`,  
`listAttestations`, `updateAttestationStatus`,  
`listCalendarEvents`, `createCalendarEvent`, `updateCalendarEvent`, `deleteCalendarEvent`,  
`listPersonnel`, `createPersonnel`, `updatePersonnel`, `deletePersonnel`,  
`getAdminStatsSummary`,  
`explainAdminFeature`, `getAdminPortalOverview`, `listAdminSections`

Détail des paramètres : `docs/admin-assistant-fonctions.md`.

---

## Règles Agent IA

1. Une tâche claire → action réelle en base (pas de « c’est fait » sans succès).
2. Création élève / personnel : **prénom, nom, e-mail** suffisent.
3. Suppressions : confirmation UI obligatoire.
4. Le formulaire admin (pages) garde ses champs obligatoires habituels (ex. classe à la création élève).

---

*Mise à jour : août 2026 — aligné sur le panneau admin et le registre Agent IA.*
