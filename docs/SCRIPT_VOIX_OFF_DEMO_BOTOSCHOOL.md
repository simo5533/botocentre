# Script voix off — Démo BotoSchool (5 min 27 s)

**Vidéo :** `WhatsApp Video 2026-08-13 at 19.28.22.mp4`  
**Durée :** ≈ 5:27 (326,9 s)  
**Rôle du locuteur :** créateur / démonstrateur du logiciel  
**Base factuelle :** `docs/FONCTIONS_APP.md`, registres Agent IA, pages admin/élève/parent/prof/chauffeur, APIs Prisma

---

## Script à lire au micro

**00:00 – Accueil / inscription compte élève (admin)**  
Bonjour. Ici, on est dans l’espace administration de BotoSchool. Cette page sert à créer directement le compte d’un élève déjà admis : niveau, classe, prénom, nom, e-mail, mot de passe initial, et éventuellement code Massar ou coordonnées du père. Attention : ce formulaire crée tout de suite l’accès au portail. Ce n’est pas une demande d’inscription publique en attente.

**00:08 – Trésorerie / Bot comptable**  
Dans Trésorerie, on pilote les paiements du mois. En haut, on choisit le mois à traiter. Les indicateurs montrent combien d’élèves sont payés, non payés, le taux d’encaissement et le montant net. Le bloc « Analyse du bot » résume automatiquement ces chiffres : taux, modes de règlement, classes à surveiller. C’est une lecture assistée des données déjà saisies, pas une écriture en base.

**00:16 – Trésorerie — liste et saisie**  
Plus bas, chaque élève a une fiche du mois. L’administration peut définir le montant mensuel, les frais d’inscription ou de transport, puis enregistrer. On peut aussi télécharger un récapitulatif PDF par élève. Quand un paiement est validé ici, le statut financier de l’élève est mis à jour pour le suivi comptable.

**00:24 – Élèves — gestion des comptes**  
Dans Élèves, on gère les comptes déjà créés. On peut rechercher, filtrer par niveau ou classe, remplir des classes à partir d’élèves inscrits, ou générer des lots de test. C’est le dossier administratif central de chaque élève.

**00:32 – Création manuelle « Nouvel élève »**  
Le bouton « Nouvel élève » ouvre le formulaire complet. On choisit le cycle — Primaire, Collège ou Lycée — puis la classe, éventuellement un groupe, et on peut créer en même temps un compte parent avec e-mail et mot de passe. Une fois enregistré, l’élève se connecte sur son portail, et le parent, s’il est lié, voit les informations de son enfant.

**00:40 – Fiche élève**  
En ouvrant une fiche, on retrouve identité, niveau, groupe, statut de paiement, absences, et le compte parent associé. On peut télécharger un PDF, modifier la fiche, ou bloquer la connexion si besoin. Ce blocage empêche l’élève de se connecter tant que l’administration ne le lève pas.

**00:48 – Demandes d’inscription**  
Ici, ce sont les demandes venues du formulaire public. L’administration vérifie les informations, définit un mot de passe initial, peut laisser l’attribution de classe automatique, puis approuve ou refuse. À l’approbation, le compte élève est créé. Si un e-mail parent a été fourni, un accès parent peut être associé.

**00:56 – Classes**  
Dans Classes, on sélectionne un niveau pour voir les groupes. Chaque classe affiche son effectif et sa capacité. On peut importer un emploi du temps, charger des données de test, et plus bas gérer les salles utilisées par la génération automatique d’EDT.

**01:04 – Emploi du temps — ajout de créneau**  
En ouvrant une classe, on construit l’emploi du temps créneau par créneau : jour, horaires, matière, professeur optionnel, salle. Le système peut griser les salles trop petites pour l’effectif. Ces créneaux servent ensuite aux absences du professeur et à l’affichage de l’EDT côté élève et parent.

**01:12 – Gestion des absences (admin)**  
Dans Gestion des absences, on filtre par niveau, année et section. L’administration consulte les absences saisies et peut les marquer justifiées ou non justifiées. Une absence justifiée ici est ensuite visible avec ce statut pour le parent et l’élève.

**01:20 – Absences — justification**  
Sur une ligne concrète — par exemple Adam Alami en Maths — on choisit Justifiée ou Non justifiée. Cette action est manuelle côté admin. Le professeur, lui, peut aussi saisir l’absence depuis son emploi du temps, sur le créneau concerné.

**01:28 – Modules par année**  
Dans Modules par année, on définit pour chaque niveau les matières, le coefficient pour le bulletin, le nombre de séances par semaine et la durée. Ces paramètres alimentent le bulletin et la génération automatique de l’emploi du temps. Sans module enregistré, les notes et l’EDT automatique manquent de référence.

**01:36 – Orientation & concours**  
Orientation et concours permet de publier des concours, annonces ou documents, de planifier des réunions d’information, et de répondre aux questions des élèves. Ce qui est publié ici apparaît ensuite dans les espaces élève et parent, dans Orientation.

**01:44 – Communication & rapports**  
Dans Communication et rapports, l’administration envoie un message au parent lié à un élève, via l’e-mail du compte parent. Les dépôts parents et les rapports professeurs utilisent le même service d’envoi — Gmail SMTP en priorité, sinon Resend. L’élève doit donc avoir un parent associé dans sa fiche.

**01:52 – Calendrier académique**  
Le calendrier centralise dates importantes, semestres, examens, vacances ou événements. Ce qui est créé ici est affiché aux élèves dans leur calendrier. On peut ajouter, modifier ou supprimer un événement.

**02:00 – Garde déjeuner**  
Garde déjeuner suit les inscriptions et les paiements de ce service, avec un tarif par défaut. On cherche un élève, on filtre actifs ou inactifs, et on suit payé / non payé. C’est un suivi administratif distinct de la cantine repas.

**02:08 – Transport live — affectation élèves**  
Dans Transport live, on associe un élève à une ligne : recherche, arrêt optionnel, coordonnées optionnelles. Une fois sur la ligne, le parent peut suivre le trajet de ce bus depuis son espace Transport. Les demandes d’abonnement, elles, restent dans le menu Transport classique.

**02:16 – MASSAR**  
MASSAR configure la synchronisation avec le portail national. On enregistre l’URL d’API, on lie les codes Massar des élèves, et on suit la file d’attente. Chaque absence ou note enregistrée peut créer une entrée. Si la sync est désactivée, les lignes restent en « Ignoré », comme on le voit ici — rien n’est envoyé tant que la configuration n’est pas active.

**02:24 – Audit logs**  
Les logs d’audit journalisent les actions sensibles : qui a fait quoi, sur quelle entité, avec quel statut. On filtre par type d’acteur, action, statut ou période. C’est la traçabilité pour l’administration.

**02:32 – Paramètres**  
Dans Paramètres, le super admin gère son profil, l’année scolaire en cours et la période. Ces réglages conditionnent les bulletins, les paiements mensuels et l’archivage.

**02:40 – Portail professeur**  
On passe côté professeur. Il voit ses classes affectées — ici 2ème collège A avec Adam Alami. Il saisit les notes sur les modules qu’il enseigne, par semestre. Un rapport élève peut être envoyé à l’administration et aux parents liés, pour sa classe uniquement.

**02:48 – Professeur — absences sur créneau**  
Depuis l’emploi du temps, le professeur ouvre la gestion des absences sur un créneau précis — matière, classe, horaire, date. Il coche les absents de ce cours. L’information est enregistrée et rejoint ensuite la liste admin, le suivi parent, et éventuellement la file Massar si elle est activée.

**02:56 – Emploi du temps professeur**  
Son emploi du temps affiche les créneaux qui lui sont assignés. C’est la même grille construite côté admin Classes, filtrée sur ce professeur.

**03:04 – Portail élève — assistant & attestations**  
Côté élève, l’assistant scolarité explique comment utiliser le portail : notes, absences, attestations, orientation. Il guide ; il ne crée pas de comptes ni de paiements. À droite, l’élève demande une attestation de scolarité. La demande arrive dans la file admin Attestations, avec un statut traité ensuite par l’établissement.

**03:12 – Messages de la classe**  
Dans Messages de la classe, l’élève lit les annonces envoyées par l’administration ou le professeur à son groupe. Ici la boîte est vide, mais dès qu’un message est publié depuis Classes, il apparaît pour tous les élèves du groupe.

**03:20 – Galerie**  
La galerie montre les photos d’événements publiées pour la classe. Si l’admin n’a rien publié, l’élève voit cet état vide.

**03:28 – Documents**  
Mes Documents regroupe attestations, relevés, certificats et justificatifs par catégorie. L’élève consulte ce qui a été généré ou déposé pour son dossier.

**03:36 – Cantine (élève)**  
En cantine, l’élève consulte le menu de la semaine s’il est renseigné, les tarifs au repas ou à l’abonnement, et réserve — en journée, au moins vingt-quatre heures à l’avance. Les réservations sont suivies aussi côté admin Cantine.

**03:44 – Tableau de bord élève**  
Le tableau de bord résume documents, demandes, notifications, et propose de discuter avec l’assistant. C’est le point d’entrée quotidien de l’élève.

**03:52 – Support**  
Support donne accès à l’assistant, au secrétariat, à la FAQ et au signalement technique. Les contacts et horaires affichés orientent l’élève vers le bon canal.

**04:00 – Portail parent**  
Espace parent : Said Alami voit son enfant Adam, en 2ème collège A. Depuis ce tableau de bord, il accède aux notes validées, aux absences justifiées ou non, à la communication, à l’orientation, au transport en direct, à l’association et aux objets perdus.

**04:08 – Communication parent**  
Dans Communication, le parent choisit l’enfant concerné, rédige l’objet et le message. Le message part par e-mail vers l’équipe scolaire ; le parent reçoit un accusé sur son adresse de connexion. Côté admin, ces échanges apparaissent dans Communication et rapports.

**04:16 – Retour tableau de bord parent**  
Les notes affichées ici sont uniquement celles validées par l’administration. Tant qu’un professeur a saisi une note non validée, le parent ne la voit pas dans le bulletin.

**04:24 – Portail chauffeur — Transport en direct**  
Côté chauffeur : il choisit son bus et sa ligne, accepte le partage GPS du véhicule — jamais des élèves — puis démarre le trajet. Pendant le trajet, la position est envoyée régulièrement. Il peut aussi mettre en pause ou terminer.

**04:32 – Transport live admin (chargement)**  
L’administration ouvre le suivi live. La page se met à jour pour afficher la position poussée par le chauffeur.

**04:40 – Carte suivi live**  
Ici, la carte montre le bus, la ligne, le chauffeur et l’horodatage de la dernière position. Le rafraîchissement est automatique, environ toutes les quinze secondes. Le parent dont l’enfant est sur cette ligne peut suivre le même trajet depuis son menu Transport.

**04:48 – Agent IA administration**  
Retour au dashboard admin. L’Agent IA reçoit des tâches en langage simple : ajouter, modifier, supprimer — élèves, classes, paiements, inscriptions, absences, calendrier, personnel, attestations. Les suppressions demandent une confirmation explicite dans l’interface. Il ne pilote pas Transport live, Massar, cantine ou garde déjeuner.

**04:56 – Agent IA — saisie**  
On ouvre le panneau flottant. Le contexte indique Administration, tableau de bord. On peut parler au micro ou écrire. Des suggestions rappellent comment ajouter un élève ou où justifier une absence.

**05:04 – Commande d’ajout élève**  
On demande d’ajouter un étudiant. L’Agent comprend une intention de création. Il utilise l’outil de création d’élève : prénom, nom et e-mail suffisent. La classe peut rester non assignée si elle n’est pas précisée.

**05:12 – Exécution**  
La commande est envoyée. Le flux authentifie, détecte l’intention, vérifie les permissions, exécute, puis vérifie le résultat. Ce n’est pas un simple texte : l’action écrit réellement en base.

**05:20 – Résultat enregistré**  
L’Agent confirme la création : identifiant, e-mail, classe non assignée, mot de passe temporaire. L’élève existe maintenant dans Élèves. On peut ensuite l’affecter à une classe, lier un parent, ou compléter sa fiche. Fin de la démonstration.

---

## Vérification technique du script

### Fonctionnalités visibles dans la vidéo
- Admin : inscription directe compte élève, Trésorerie / Bot comptable, Élèves (création, fiche), Demandes d’inscription, Classes + créneaux EDT + salles, Absences (filtre / justification), Modules par année, Orientation & concours, Communication & rapports, Calendrier, Garde déjeuner, Transport live (affectation + carte), MASSAR, Audit logs, Paramètres, Agent IA (création élève)
- Professeur : classes, notes, rapports parents, absences sur créneau, emploi du temps
- Élève : assistant scolarité, attestations, messages de classe, galerie, documents, cantine, tableau de bord, support
- Parent : tableau de bord, communication, notes/absences (cartes)
- Chauffeur : démarrage trajet GPS
- Admin Transport live : suivi carte

### Fonctionnement réel vérifié dans le code
| Sujet | Preuve |
|--------|--------|
| Agent admin outils lecture/écriture | `lib/agent/tools/admin-tool-registry.ts`, `ai/assistant/admin-action-tools.ts` |
| Mots-clés avant LLM | `lib/agent/keyword-commands.ts` |
| Suppressions avec confirmation | outils `delete*` + `/api/agent/confirm` |
| Création élève agent : prénom/nom/email | `createStudent` ; classe optionnelle / non assignée |
| Notes visibles parent/élève seulement si `validatedAt` | flux bulletin admin + lecture parent/élève |
| Transport live : GPS bus, pas élèves | UI chauffeur + APIs `transport/trips` |
| Parent suit trajet si élève sur ligne | page parent transport + affectation admin |
| MASSAR : absences + notes en file | `lib/massar`, page `/admin/massar` |
| Cantine réservation 24 h | texte UI + module cantine élève/admin |
| Communication parent ↔ admin e-mail | parent communication + admin parent-messages |
| Bot comptable = analyse UI des KPI trésorerie | page payments / `TreasuryAnalyticsBot` (lecture) |

### Incohérences / nuances vidéo ↔ code actuel
- **Assistant élève** : guide / RAG scolarité — **pas** les mêmes outils d’écriture que l’Agent admin. Ne pas dire qu’il « gère » la base comme l’admin.
- **Agent IA** : badge « Modèle local indisponible » possible ; les **mots-clés** peuvent quand même exécuter des actions sans LLM local.
- **MASSAR** dans la vidéo : file « Ignoré / sync désactivée » — la fonction existe, l’envoi réel dépend de la config API activée.
- **« Bot comptable »** : analyse et présentation des chiffres du mois ; l’enregistrement des montants reste une saisie admin (ou Agent via `recordPayment`).
- **Création via Agent** dans la vidéo : classe « Non assignée » — cohérent avec le code si aucune classe n’est fournie ; l’affectation se fait ensuite dans Élèves / Classes.
- Menus **Personnel**, **Knowledge Base**, **Base de données**, **Bulletin**, **Association parents**, **Objets perdus**, **Archives** : présents dans la navigation / code, mais **peu ou pas montrés longtemps** dans cette vidéo ; le script ne les développe pas hors survol.

### Fonctionnalités sans preuve suffisante *dans cette vidéo* (mais présentes dans le projet)
- Validation / publication complète d’un bulletin PDF en live
- Sync Massar réussie (statut autre qu’Ignoré)
- Trajet chauffeur en cours avec parent regardant la carte en parallèle (on voit chauffeur puis admin, pas le parent live au même moment)
- Agent prof en action (notes / absences via chat)
- Inscription publique `/inscription` remplie en live (on voit seulement le traitement admin)

Si une phrase marketing ou une capacité « tout automatique » apparaît hors de ces preuves : **Je ne peux pas confirmer cette fonctionnalité à partir du code actuel.**
