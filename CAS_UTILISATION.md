# Cas d’utilisation – Portail étudiant

Document synthétique des cas d’utilisation par acteur et par fonctionnalité.

---

## Acteurs

| Acteur | Description |
|--------|-------------|
| **Étudiant** | Utilisateur connecté avec un compte étudiant (email / mot de passe). |
| **Parent** | Compte parent (créé par l’admin), lié à un ou plusieurs étudiants. |
| **Professeur** | Personnel avec rôle PROFESSEUR (connexion via `/prof/login`). |
| **Admin** | Personnel administration (ADMIN, SUPER_ADMIN, SCOLARITE, STAFF). |

---

## 1. Étudiant

| Cas d’utilisation | Description | Pages / API |
|-------------------|-------------|-------------|
| Se connecter | Connexion avec email et mot de passe (option 2FA). | `/login`, `POST /api/auth/login` |
| Consulter le tableau de bord | Voir résumé : inscriptions, attestations, documents, calendrier, support. | `/dashboard` |
| Consulter l’emploi du temps | Voir les créneaux de sa classe. | Dashboard (section EDT) |
| Consulter ses absences | Voir les absences enregistrées (par créneau / date). | Dashboard (section absences) |
| Demander une attestation | Demander une attestation de scolarité (statut EN_COURS / TERMINEE / ANNULEE). | Dashboard (attestations), `POST /api/attestations/generate` |
| Télécharger une attestation | Télécharger le PDF une fois la demande terminée. | `GET /api/attestations/[id]/download` |
| Consulter les messages de sa classe | Lire les messages envoyés par l’admin à sa classe. | Dashboard (messages classe) |
| Consulter ses notes | Voir les notes validées par l’admin (modules, DS, examen). | Dashboard (notes) |
| Utiliser l’assistant IA (chat) | Poser des questions et recevoir des réponses (RAG sur la base de connaissances). | `/assistant`, `POST /api/chat` |
| Utiliser l’assistant vocal | Parler à l’assistant (STT/TTS). | `/assistant` (mode vocal) |
| Gérer le transport | Choisir un plan de transport, indiquer adresse et souhaits (transport / hébergement). | `/dashboard/transport` |
| Consulter les notifications | Voir les notifications (bulletin, absence, message, etc.) et les marquer comme lues. | Dashboard (notifications) |
| Modifier ses préférences | Thème, effets, accessibilité. | `/settings/appearance` |

---

## 2. Parent

| Cas d’utilisation | Description | Pages / API |
|-------------------|-------------|-------------|
| Se connecter | Connexion avec le compte parent (créé par l’admin). | `/parent/login`, `POST /api/parent/auth/login` |
| Consulter le tableau de bord | Vue synthèse des enfants (classes, EDT, messages, notes, absences). | `/parent/dashboard` |
| Consulter l’emploi du temps des enfants | Voir l’EDT des étudiants liés. | Parent dashboard |
| Consulter les absences des enfants | Voir les absences enregistrées (avec notifications). | `/parent/absences`, `GET /api/parent/absences` |
| Consulter les notes des enfants | Voir les notes validées. | Parent dashboard, `GET /api/parent/grades` |
| Consulter les messages de la classe | Lire les messages envoyés par l’admin aux classes des enfants. | `GET /api/parent/class-messages` |
| Télécharger le bulletin (PDF) | Télécharger le bulletin si disponible. | `GET /api/parent/bulletin/pdf` |
| Consulter les notifications | Voir les notifications (ex. absence enregistrée/annulée). | `GET /api/parent/notifications` |

---

## 3. Professeur

| Cas d’utilisation | Description | Pages / API |
|-------------------|-------------|-------------|
| Se connecter | Connexion espace professeur (cookie dédié, pas d’accès admin). | `/prof/login`, `POST /api/prof/auth/login` |
| Consulter ses classes | Voir les classes et listes d’étudiants des créneaux assignés. | `/prof/dashboard` |
| Consulter son emploi du temps | Voir les créneaux où il est assigné (jour, heure, matière, salle, classe). | `/prof/dashboard` (section EDT) |
| Gérer les absences | Pour un de ses créneaux et une date : marquer / retirer les absences des élèves. | Section « Gestion des absences », `GET/POST /api/prof/classes/[id]/schedule/[slotId]/absences` |
| Saisir les notes | Choisir classe et module, définir le nombre de notes (DS1, DS2, examen), saisir les notes. | `/prof/dashboard` (section Notes), `PUT /api/prof/grades`, config : `POST /api/prof/grades/config` |
| Consulter les notifications | Voir les notifications (ex. message à une classe). | `/prof/dashboard` (cloche) |

---

## 4. Admin

| Cas d’utilisation | Description | Pages / API |
|-------------------|-------------|-------------|
| Se connecter | Connexion back-office admin. | `/admin/login`, `POST /api/admin/auth/login` |
| Tableau de bord | Vue d’ensemble (stats, KPIs, raccourcis). | `/admin/dashboard` |
| Gérer les étudiants | Créer, modifier, lister, filtrer par classe/année ; assignation à une classe. | `/admin/students`, API ` /api/admin/students` |
| Gérer les classes | Créer/modifier les classes (nom, filière, année, capacité). | `/admin/classes` |
| Gérer l’emploi du temps | Par classe : ajouter/supprimer des créneaux (jour, heure, matière, salle, professeur) ; génération automatique ; conflits. | `/admin/classes` (onglet EDT), schedule APIs |
| Gérer les absences | Consulter les absences par classe/année ; marquer justifiée / non justifiée. | `/admin/absences`, `GET/PATCH /api/admin/absences` |
| Enregistrer des absences | Pour un créneau et une date : marquer ou retirer les absences des élèves. | Depuis la page Classes (dialog), `GET/POST .../schedule/[slotId]/absences` |
| Gérer le personnel | Créer/modifier les admins et professeurs (rôle, modules, téléphone, département). | `/admin/personnel` |
| Gérer les salles | Ajouter/modifier les salles (nom, zone/campus). | `/admin/classes` (section salles) |
| Envoyer un message à une classe | Rédiger et envoyer un message à une classe (notifications admin + étudiants). | `/admin/messages` ou depuis Classes, `POST /api/admin/messages` |
| Gérer les attestations | Voir les demandes, marquer TERMINEE (génération PDF) ou ANNULEE. | `/admin/attestations`, `PATCH /api/admin/attestations/[id]` |
| Gérer les bulletins | Validation des notes, génération/validation des bulletins. | `/admin/bulletin` |
| Modules par année | Définir par année les modules (coefficient, heures, durée séance) pour la génération d’EDT. | `/admin/modules-par-annee` |
| Calendrier | Événements (rentrée, examens, vacances, inscriptions). | `/admin/calendar` |
| Transport | Gérer les plans de transport et les demandes (acceptation, groupes). | `/admin/transport` |
| Base de connaissances (RAG) | Ajouter/modifier les documents pour l’assistant IA. | `/admin/kb`, ingestion RAG |
| Paramètres | Configuration globale (ex. pays par défaut pour la localisation). | `/admin/settings` |
| Journaux d’audit | Consulter les actions (connexions, modifications). | `/admin/audit-logs` |
| Notifications | Consulter les notifications (absences, messages, etc.). | Header admin |

---

## 5. Vérification publique (sans connexion)

| Cas d’utilisation | Description | Pages / API |
|-------------------|-------------|-------------|
| Vérifier une attestation | Saisir l’ID ou ouvrir le lien pour vérifier l’authenticité d’une attestation. | `/verify/attestation/[id]`, `GET /api/attestations/[id]/verify` |

---

## Récapitulatif par acteur

| Acteur    | Nombre de cas d’utilisation (principaux) |
|-----------|------------------------------------------|
| Étudiant  | 13                                       |
| Parent    | 8                                        |
| Professeur| 6                                        |
| Admin     | 18+                                      |
| Public    | 1                                        |

---

*Document généré à partir de la structure du projet (routes `app/`, APIs `app/api/`, schéma Prisma).*
