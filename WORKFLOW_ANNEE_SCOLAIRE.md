# Workflow année scolaire

Ordre recommandé des opérations pour gérer une année scolaire dans le portail.

---

## Schéma du flux

```
Création année scolaire
        ↓
Création niveaux
        ↓
Création classes
        ↓
Inscription étudiants
        ↓
Affectation matières et professeurs
        ↓
Saisie notes
        ↓
Calcul moyennes
        ↓
Décision (passage / redoublement)
        ↓
Orientation
```

---

## 1. Création année scolaire

**Objectif** : Définir l’année scolaire en cours (ex. 2024-2025) pour toute l’établissement.

| Dans l’app | Où |
|------------|-----|
| Réglages admin → **Année scolaire en cours** | Admin → Paramètres |
| Stockage | `AppConfig` (clé `currentSchoolYear`) |
| Utilisation | Transport, bulletins, éventuellement filtres par année |

---

## 2. Création niveaux

**Objectif** : Les niveaux sont fixes (Primaire, Collège, Lycée) dans le système marocain.

| Dans l’app | Où |
|------------|-----|
| Niveaux | Définis dans `lib/school-levels.ts` (NIVEAUX, ANNEE_PAR_NIVEAU) |
| Aucune création manuelle | Les niveaux et classes associées (1ère année primaire, 2ème année collège, etc.) sont prédéfinis |

---

## 3. Création classes

**Objectif** : Créer les groupes (divisions) par niveau et par classe.

| Dans l’app | Où |
|------------|-----|
| Création d’une classe | Admin → **Classes** → « Créer une classe » |
| Champs | Niveau (Primaire / Collège / Lycée), Classe (ex. 2ème année collège), Nom (ex. 2ème collège A), Capacité |
| Filtre | Niveau puis Classe (cascade) |

---

## 4. Inscription étudiants

**Objectif** : Enregistrer les élèves et les rattacher à une classe.

| Dans l’app | Où |
|------------|-----|
| Création / édition d’étudiants | Admin → **Étudiants** → « Ajouter » ou « Modifier » |
| Champs | Nom, prénom, email, mot de passe, Niveau, Classe, éventuellement classe (groupe) pour l’EDT |
| Assignation à une classe | Depuis la fiche étudiant ou depuis la page Classes (ajouter à un groupe) |
| Auto-assignation | API « auto-assign » : rapprochement Niveau + Classe pour proposer un groupe |

---

## 5. Affectation matières et professeurs

**Objectif** : Définir les modules par niveau, les créneaux EDT et les professeurs.

| Dans l’app | Où |
|------------|-----|
| Modules par niveau | Admin → **Modules par année** (matières, coefficients, heures par classe) |
| Personnel (professeurs) | Admin → **Personnel** (rôle PROFESSEUR, modules enseignés) |
| Emploi du temps | Admin → **Classes** → sélection d’une classe → onglet EDT : ajout de créneaux (jour, heure, matière, salle, professeur) |
| Salles | Admin → **Classes** → section Salles |
| Génération automatique | « Générer l’EDT » (à partir des modules par année et des dispos professeurs) |

---

## 6. Saisie notes

**Objectif** : Saisir les notes par module et par élève.

| Dans l’app | Où |
|------------|-----|
| Côté professeur | Espace **Professeur** → Notes : choix Classe + Module, définition du nombre de notes (DS1, DS2, Examen), saisie des notes |
| Côté admin | Admin → **Bulletin** : consultation et validation des notes (rendues visibles pour l’étudiant et le parent) |
| Données | `ModuleGradeConfig`, `StudentGrade` (validatedAt = validation admin) |

---

## 7. Calcul moyennes

**Objectif** : Moyennes par module et moyenne générale (pondérée par les coefficients).

| Dans l’app | Où |
|------------|-----|
| Calcul | Utilisé pour le **bulletin** (moyenne par module, moyenne générale si coefficients renseignés) |
| Génération PDF | Admin → Bulletin → téléchargement PDF par classe |
| Côté étudiant / parent | Consultation des notes validées et du bulletin (si mis à disposition) |

---

## 8. Décision (passage / redoublement)

**Objectif** : Enregistrer la décision (moyenne &lt; 10 → redoublement, ≥ 10 → passage ; si passage vers un niveau à choix, l’élève choisit son orientation).

| Dans l’app | Où |
|------------|-----|
| Règle | Moyenne &lt; 10 → **REDOUBLEMENT** (reste dans la même classe). Moyenne ≥ 10 → **PASSAGE** (classe suivante ; si plusieurs options, l’élève choisit). |
| Modèle | `StudentYearDecision` (studentId, schoolYear, decision, average, targetAnnee, pendingOrientationChoice). |
| Calcul des décisions | Admin → **Décisions** (ou API) : `POST /api/admin/decisions/compute` avec `schoolYear` → calcule moyennes et enregistre les décisions. |
| Liste des décisions | `GET /api/admin/decisions?schoolYear=`. |
| Choix d’orientation | Élève en attente : `GET /api/decisions/me`, `POST /api/decisions/choice` (body `targetAnnee`). Admin peut enregistrer à sa place : `POST /api/admin/decisions/choice`. |
| Détail du raisonnement et exemples | Voir `docs/RAISONNEMENT_PASSAGE_REDOUBLEMENT.md`. |

---

## 9. Orientation

**Objectif** : Choisir la filière / série quand le passage mène à plusieurs options (ex. après 3ème collège → Tronc commun Sciences / Lettres / Techno / Pro).

| Dans l’app | Où |
|------------|-----|
| Cas à choix | Après 3ème année collège (4 Tronc commun), après chaque Tronc commun (7 options 1ère Bac), après chaque 1ère Bac (8 options 2ème Bac). |
| Enregistrement | Décision **PASSAGE** avec `pendingOrientationChoice = true` → l’élève ou l’admin enregistre `targetAnnee` via `POST .../decisions/choice`. |
| Après choix | `targetAnnee` est renseigné, `pendingOrientationChoice = false`. En début d’année suivante, on peut mettre à jour `Student.annee` (et classe) à partir des décisions. |

---

## Récapitulatif des pages admin

| Étape | Page / section |
|-------|-----------------|
| 1. Année scolaire | **Paramètres** → Année scolaire en cours |
| 2. Niveaux | Prédéfinis (school-levels) |
| 3. Classes | **Classes** → Créer une classe |
| 4. Inscription | **Étudiants** → Ajouter / modifier ; **Classes** → Ajouter des élèves au groupe |
| 5. Matières / profs | **Modules par année**, **Personnel**, **Classes** → EDT + Salles |
| 6. Notes | **Espace Professeur** (saisie), **Bulletin** (validation) |
| 7. Moyennes | **Bulletin** (calcul et PDF) |
| 8. Décision | À formaliser (champ ou écran dédié) |
| 9. Orientation | Reflétée par la classe (année) ; éventuel champ dédié plus tard |

---

*Document de référence pour le déploiement et la formation des administrateurs.*
