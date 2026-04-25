# Semestres 1 & 2 et bulletins – Comment ça marche

## 1. Les deux semestres

- **Semestre 1 (S1)** : première moitié de l’année scolaire (ex. sept. → janv.).
- **Semestre 2 (S2)** : deuxième moitié (ex. fév. → juin).

Chaque **note** en base est rattachée à un semestre : le champ `semester` de `StudentGrade` vaut **1** ou **2**. Les professeurs saisissent les notes par semestre (DS1, DS2, examen, etc. pour S1 ; idem pour S2).

---

## 2. Paramètre admin : période courante

Dans **Admin → Paramètres**, section **Année scolaire**, l’admin choisit la **Période courante** :

| Valeur | Effet |
|--------|--------|
| **Semestre 1** | Partout (bulletins, validation), on travaille sur le S1. |
| **Semestre 2** | Partout, on travaille sur le S2. |
| **Fin d’année** | On affiche la **note globale** (S1 + S2) ; pas de validation par semestre. |

**Quand s'affiche la note globale ?**  
Dès que l'admin choisit **« Fin d'année (note globale) »** dans **Admin → Paramètres** (section Année scolaire, champ Période courante) et enregistre, la page **Bulletin** affiche les moyennes annuelles par module (S1 + S2) et la moyenne générale. Aucun autre réglage n'est nécessaire.

Cette période est stockée dans la config (`currentPeriod` : `"1"`, `"2"` ou `"fin_annee"`). **Elle pilote tout** : ce que voit l’admin dans le bulletin et ce qu’il peut valider.

---

## 3. Page Bulletin (admin)

- **Admin → Bulletin** : affichage des notes **par classe**.
- La **période affichée** vient **uniquement** des paramètres (Semestre 1, Semestre 2 ou Fin d’année). Il n’y a **pas** de choix de semestre sur la page bulletin : c’est la période globale qui s’applique.
- Un bouton **Actualiser** permet de recharger la période depuis les paramètres (si on l’a changée dans un autre onglet).

Comportement selon la période :

- **Semestre 1** : on affiche les notes du S1 (par module, moyenne du module, badge Validé / Non validé).
- **Semestre 2** : idem pour le S2.
- **Fin d’année** : on affiche la **moyenne annuelle** par module (toutes les notes S1 + S2) et la moyenne générale ; pas de bouton « Valider le bulletin » (on valide par semestre, S1 ou S2).

---

## 4. Validation des notes (bulletin S1 ou S2)

- L’admin **valide** les notes pour qu’elles soient visibles par l’étudiant et le parent.
- **Valider le bulletin semestre 1** : met `validatedAt = now()` pour toutes les notes **du semestre 1** concernées (classe ou année).
- **Valider le bulletin semestre 2** : idem pour le **semestre 2**.
- En **Fin d’année**, il n’y a pas de validation globale : les notes déjà validées (S1 et S2) restent visibles ; la « note globale » est uniquement un affichage calculé (S1 + S2).

Quand une note est validée, l’étudiant la voit dans **Mes notes** et peut télécharger le bulletin PDF (si le bulletin de ce semestre est généré).

---

## 5. Côté étudiant / parent

- **Mes notes** : affichage des notes par module, avec **semestre 1** et **semestre 2** (et moyenne annuelle si les deux sont présents).
- Les notes **n’apparaissent** qu’une fois **validées** par l’admin pour le semestre concerné.
- Le **bulletin PDF** est généré pour un semestre donné (S1 ou S2), en fonction de ce que l’admin a validé et de la période configurée.

---

## 6. En résumé

| Élément | Rôle |
|--------|------|
| **Paramètre « Période courante »** (Admin → Paramètres) | Définit si on travaille en S1, S2 ou Fin d’année. |
| **Page Bulletin** | Affiche toujours la période choisie (pas de choix de semestre sur la page). |
| **Notes en base** | Chaque note a `semester = 1` ou `2`. |
| **Validation** | Par semestre (S1 ou S2) ; en Fin d’année, affichage seule de la note globale. |
| **Étudiant / parent** | Voit les notes une fois le bulletin du semestre validé par l’admin. |

En pratique : l’admin règle la **période** (S1, S2 ou Fin d’année) dans les paramètres ; le bulletin et les validations suivent automatiquement cette période.

---

## 7. Après fin d'année : passage au niveau suivant et filière

La décision ne peut être prise qu’**après les deux semestres** (S1 et S2). L'admin doit d'abord mettre la **Période courante** sur **« Fin d'année »** dans Paramètres ; ensuite il peut lancer le calcul. À la **fin d'année**, l'admin lance le **calcul des décisions** (Admin → Décisions → « Calculer les décisions »). Le système fait alors :

1. **Passage ou redoublement**  
   - Seuls les étudiants avec des **notes validées pour S1 et S2** sont pris en compte.  
   - Moyenne annuelle = (moyenne S1 + moyenne S2) / 2.  
   - Moyenne annuelle &lt; 10 → **Redoublement** (l'étudiant reste au même niveau).  
   - Moyenne annuelle ≥ 10 → **Passage** au niveau suivant.

2. **Niveau suivant et filière**  
   - En cas de **passage**, l'étudiant est affecté à une **classe cible** (niveau + filière, ex. « 1ère Bac Sciences Mathématiques »).  
   - Quand plusieurs filières sont possibles (après 3ème collège, après Tronc commun, après 1ère Bac), la **filière est choisie automatiquement** par le système : on assigne celle dont la **matière responsable** donne à l'étudiant la **meilleure note**. L'étudiant **ne choisit pas** ; il voit ensuite son orientation (filière assignée) sur le dashboard.

3. **Où c'est fait**  
   - **Admin → Décisions** : calcul des décisions (passage/redoublement + filière cible).  
   - **Dashboard étudiant** : carte « Ma décision de fin d'année » avec passage/redoublement et **« Votre orientation : [filière assignée] »**.

**En résumé** : après fin d'année, les étudiants **passent au niveau suivant** (ou redoublent) selon leur moyenne ; la **filière est toujours attribuée automatiquement** (meilleure note dans la matière responsable), pas de choix manuel par l'étudiant.
