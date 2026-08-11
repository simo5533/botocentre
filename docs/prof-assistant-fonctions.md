# Agent IA professeur BotoSchool — fonctions

L’**Agent IA** du portail `/prof` (bouton flottant) exécute des **tâches réelles** sur **vos classes uniquement**.

## Lecture

| Outil | Exemple |
|-------|---------|
| `professor_list_own_classes` | « mes classes » |
| `professor_get_today_schedule` | « emploi du temps » |
| `professor_get_own_class_students` | « mes élèves » |
| `professor_list_own_class_absences` | « liste absences » |

## Écriture

| Outil | Exemple | Paramètres |
|-------|---------|------------|
| `professor_create_absence` | « ajoute absence Omar Laasri » | Nom ou e-mail. Date optionnelle (défaut aujourd’hui). |
| `professor_record_grade` | « note Omar 15 » | Nom + note /20. Matière = votre créneau dans sa classe. |
| `professor_fill_random_grades` | « ajoute notes aléatoires » | Remplit toutes vos classes (S1/S2, 3 notes / matière). |

L’élève doit être **dans une de vos classes**. Pas d’accès aux paiements, inscriptions ou autres classes.
