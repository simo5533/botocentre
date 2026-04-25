gitlab
# Raisonnement : passage, redoublement et choix d’orientation

## Règles métier

1. **Moyenne &lt; 10** → **Redoublement**  
   L’élève reste dans le **même niveau** (même classe annuelle, ex. reste en « 2ème année collège »).

2. **Moyenne ≥ 10** → **Passage**  
   L’élève passe à la **classe suivante** dans le parcours (ex. 2ème année collège → 3ème année collège).

3. **Passage vers un niveau à choix**  
   Si la classe suivante n’est pas unique (plusieurs orientations possibles), on **ne décide pas à sa place** :  
   l’élève doit **choisir son orientation** (ex. après la 3ème : Tronc commun Sciences, Lettres, Techno ou Pro).

---

## Où y a-t-il des choix ?

- **Primaire** : 1ère → 2ème → … → 6ème année primaire. Pas de choix, une seule classe suivante à chaque fois.
- **Fin du primaire** : 6ème année primaire → **1ère année collège** (une seule possibilité).
- **Collège** : 1ère → 2ème → 3ème année collège. Pas de choix en interne.
- **Fin du collège** : 3ème année collège → **4 orientations** :  
  Tronc commun Sciences, Lettres et SH, Technologique, Professionnel. → **L’élève choisit.**
- **Tronc commun** : chaque Tronc commun → **1ère Bac** avec plusieurs filières (Sciences Maths, Physiques, SVT, etc.). → **L’élève choisit.**
- **1ère Bac** : chaque 1ère Bac → **2ème Bac** avec plusieurs options (Math A, Math B, etc.). → **L’élève choisit.**
- **2ème Bac** : fin du lycée, plus de classe suivante.

---

## Flux appliqué dans l’app

1. **Calcul des moyennes** (par élève, pour l’année en cours)  
   À partir des notes validées (bulletins), on calcule la moyenne générale (pondérée par les coefficients des modules).

2. **Décision automatique**  
   - Moyenne &lt; 10 → **REDOUBLEMENT** : on enregistre que l’élève reste dans la même classe (même `annee`).  
   - Moyenne ≥ 10 → **PASSAGE** :  
     - S’il n’y a **qu’une seule** classe suivante → on enregistre directement cette classe comme cible.  
     - S’il y a **plusieurs** classes possibles (orientation) → on enregistre **« en attente de choix d’orientation »** ; aucune classe cible n’est fixée tant que l’élève n’a pas choisi.

3. **Choix d’orientation** (quand la décision est « passage » avec choix)  
   L’élève (ou l’admin) choisit une des classes proposées (ex. « Tronc commun Sciences »).  
   On enregistre ce choix comme classe cible pour l’année suivante.

4. **Application en début d’année suivante**  
   À la rentrée, on peut mettre à jour `Student.annee` (et éventuellement `Student.classId`) à partir des décisions et des choix enregistrés.

---

## Exemple concret

**Contexte :** Année scolaire 2024-2025, 3 élèves en « 3ème année collège ».

| Élève | Moyenne générale | Décision   | Suite |
|-------|------------------|------------|--------|
| Ahmed | 8,5              | Redoublement | Reste en « 3ème année collège » pour 2025-2026. |
| Basma | 12               | Passage   | La classe suivante a **4 choix** (Tronc commun). → Statut **« En attente de choix »**. Basma se connecte et choisit « Tronc commun Sciences ». → Classe cible enregistrée : « Tronc commun Sciences ». |
| Karim | 10               | Passage   | Idem : on lui propose les 4 Tronc commun. Il choisit « Tronc commun Lettres et Sciences Humaines ». → Classe cible : « Tronc commun Lettres et Sciences Humaines ». |

**Autre cas (pas de choix) :**  
Élève en « 2ème année collège » avec moyenne 11.  
→ Une seule classe suivante : « 3ème année collège ».  
→ On enregistre directement la décision **Passage** avec classe cible « 3ème année collège », sans étape de choix.

---

## Résumé

- **&lt; 10** → redoublement (reste dans la même classe).  
- **≥ 10** → passage :  
  - **Une seule** classe suivante → décision enregistrée directement.  
  - **Plusieurs** classes (orientation) → « en attente de choix » puis enregistrement du choix de l’élève.

Ce raisonnement est implémenté dans `lib/school-levels.ts` (getNextClasses, hasOrientationChoice), `lib/student-average.ts` (calcul moyenne pondérée), le modèle `StudentYearDecision` et les APIs :

- **Admin** : `POST /api/admin/decisions/compute` (calcul des décisions), `GET /api/admin/decisions?schoolYear=`, `POST /api/admin/decisions/choice` (enregistrer le choix pour un élève).
- **Étudiant** : `GET /api/decisions/me` (ma décision), `POST /api/decisions/choice` (mon choix d’orientation si en attente).
