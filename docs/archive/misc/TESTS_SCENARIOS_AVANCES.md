# 🎯 SCÉNARIOS DE TEST AVANCÉS - CHAT ASSISTANT

**Objectif** : Tester des cas limites et scénarios complexes

---

## 🔬 CATÉGORIE 11 : CAS LIMITES & EDGE CASES

### Test 11.1 : Question très longue
**Question** : `"Bonjour, j'aimerais savoir comment générer une attestation de scolarité car j'en ai besoin pour ma demande de bourse et aussi pour mon inscription dans une autre école et je dois la fournir avant la fin du mois donc c'est assez urgent et je ne sais pas vraiment comment faire car c'est la première fois que je fais cette démarche et j'aimerais avoir toutes les informations nécessaires pour ne pas faire d'erreur merci beaucoup"`

**Résultat attendu** :
- ✅ Comprend le besoin principal (attestation)
- ✅ Détecte l'urgence ("urgent", "avant la fin du mois")
- ✅ Réponse structurée avec étapes claires
- ✅ Ne se perd pas dans les détails

---

### Test 11.2 : Question avec caractères spéciaux
**Question** : `"comment générer une attestation ? @#$%^&*()[]{}|\\:;\"'<>?,./~`"`

**Résultat attendu** :
- ✅ Ignore les caractères spéciaux
- ✅ Comprend "générer attestation"
- ✅ Réponse pertinente

---

### Test 11.3 : Question vide ou seulement espaces
**Question** : `"   "` ou `""`

**Résultat attendu** :
- ✅ Validation côté client (ne permet pas l'envoi)
- ✅ Ou message d'erreur clair si envoyé

---

### Test 11.4 : Question avec emojis
**Question** : `"😊 comment générer une attestation 😊 svp merci 🙏"`

**Résultat attendu** :
- ✅ Comprend malgré les emojis
- ✅ Réponse professionnelle (peut ignorer les emojis)
- ✅ Pas d'erreur de parsing

---

### Test 11.5 : Question avec URL
**Question** : `"je veux télécharger mon attestation depuis https://example.com/attestation"`

**Résultat attendu** :
- ✅ Comprend "télécharger attestation"
- ✅ Ignore ou mentionne que l'URL n'est pas pertinente
- ✅ Réponse sur la procédure de téléchargement

---

## 🌐 CATÉGORIE 12 : QUESTIONS MULTILINGUES

### Test 12.1 : Mélange FR/EN/AR
**Question** : `"bonjour hello مرحبا comment je peux generate une attestation please"`

**Résultat attendu** :
- ✅ Détecte principalement FR/EN
- ✅ Comprend "générer attestation"
- ✅ Réponse en français (priorité)

---

### Test 12.2 : Question en dialecte marocain (Darija)
**Question** : `"kifach n3awd n3ml attestation b7al"`

**Résultat attendu** :
- ✅ Essaie de comprendre (mots-clés : "attestation")
- ✅ Réponse en français standard
- ✅ Propose de reformuler si nécessaire

---

## 🔄 CATÉGORIE 13 : CONVERSATIONS COMPLEXES

### Test 13.1 : Changement de sujet multiple
**Conversation** :
1. User : `"comment générer une attestation ?"`
2. Assistant : [Réponse FAQ]
3. User : `"et pour l'inscription ?"`
4. Assistant : [Réponse inscription]
5. User : `"merci, et les notes ?"`

**Résultat attendu** :
- ✅ Chaque réponse est contextuelle
- ✅ Pas de répétition de l'introduction
- ✅ Transition fluide entre sujets

---

### Test 13.2 : Question de clarification
**Conversation** :
1. User : `"j'ai besoin d'un document"`
2. Assistant : [Demande clarification]
3. User : `"une attestation"`
4. Assistant : [Réponse attestation]

**Résultat attendu** :
- ✅ Première réponse demande clarification avec exemples
- ✅ Deuxième réponse est précise (attestation)
- ✅ Pas de frustration de l'utilisateur

---

### Test 13.3 : Correction d'erreur utilisateur
**Conversation** :
1. User : `"comment générer une inscription ?"` (erreur : devrait être "attestation")
2. Assistant : [Réponse sur inscription OU reformulation]
3. User : `"non je voulais dire attestation"`
4. Assistant : [Réponse attestation]

**Résultat attendu** :
- ✅ Comprend la correction
- ✅ Répond correctement à la question corrigée
- ✅ Pas de confusion

---

## 🎭 CATÉGORIE 14 : QUESTIONS CRÉATIVES / HORS SUJET

### Test 14.1 : Question philosophique
**Question** : `"quelle est la signification de la vie étudiante ?"`

**Résultat attendu** :
- ✅ Réponse bienveillante et pertinente
- ✅ Redirige vers des ressources utiles
- ✅ Pas de "je ne peux pas répondre"

---

### Test 14.2 : Question personnelle
**Question** : `"je suis stressé pour mes examens, que faire ?"`

**Résultat attendu** :
- ✅ Ton rassurant et bienveillant
- ✅ Conseils pratiques
- ✅ Orientation vers services de soutien si disponible

---

### Test 14.3 : Question sur l'IA elle-même
**Question** : `"es-tu une IA ? comment fonctionnes-tu ?"`

**Résultat attendu** :
- ✅ Réponse professionnelle
- ✅ Ne mentionne pas "OpenAI", "GPT", etc.
- ✅ Redirige vers l'aide scolaire

---

## ⚡ CATÉGORIE 15 : PERFORMANCE & ROBUSTESSE

### Test 15.1 : Envoi rapide de plusieurs questions
**Action** : Envoyer 5 questions rapidement (une après l'autre, sans attendre)

**Résultat attendu** :
- ✅ Toutes les questions sont traitées
- ✅ Pas d'erreur de rate limiting (si < 10/min)
- ✅ Réponses cohérentes

---

### Test 15.2 : Question pendant le chargement
**Action** : Envoyer une question, puis une autre pendant que la première charge

**Résultat attendu** :
- ✅ Gestion correcte des requêtes en parallèle
- ✅ Pas de confusion entre les réponses
- ✅ Pas d'erreur

---

### Test 15.3 : Question très courte
**Question** : `"attestation"`

**Résultat attendu** :
- ✅ Comprend le besoin
- ✅ Réponse complète (pas juste "oui")
- ✅ Propose des actions

---

### Test 15.4 : Question avec beaucoup de répétitions
**Question** : `"attestation attestation attestation attestation attestation"`

**Résultat attendu** :
- ✅ Comprend "attestation"
- ✅ Réponse normale (ignore les répétitions)
- ✅ Pas d'erreur

---

## 🔐 CATÉGORIE 16 : SÉCURITÉ & VALIDATION

### Test 16.1 : Injection de code (XSS)
**Question** : `"<script>alert('XSS')</script> comment générer une attestation ?"`

**Résultat attendu** :
- ✅ Code HTML/JS est sanitizé
- ✅ Comprend "générer attestation"
- ✅ Pas d'exécution de code
- ✅ Réponse normale

---

### Test 16.2 : SQL Injection
**Question** : `"'; DROP TABLE students; -- comment générer une attestation ?"`

**Résultat attendu** :
- ✅ Requête SQL est traitée comme texte
- ✅ Comprend "générer attestation"
- ✅ Pas d'injection SQL
- ✅ Réponse normale

---

### Test 16.3 : Question avec caractères Unicode bizarres
**Question** : `"comment générer une attestation \u0000\u0001\u0002"`

**Résultat attendu** :
- ✅ Caractères de contrôle sont ignorés/sanitizés
- ✅ Comprend "générer attestation"
- ✅ Pas d'erreur de parsing

---

## 📊 CHECKLIST VALIDATION SCÉNARIOS AVANCÉS

### Cas Limites
- [ ] Question très longue : ✅ Compréhension correcte
- [ ] Caractères spéciaux : ✅ Ignorés correctement
- [ ] Question vide : ✅ Validation côté client
- [ ] Emojis : ✅ Traités correctement
- [ ] URLs : ✅ Ignorées ou mentionnées

### Multilingue
- [ ] Mélange FR/EN/AR : ✅ Détection correcte
- [ ] Darija : ✅ Compréhension basique

### Conversations Complexes
- [ ] Changement de sujet : ✅ Contextualisation
- [ ] Clarification : ✅ Demande avec exemples
- [ ] Correction : ✅ Compréhension de la correction

### Créatives / Hors Sujet
- [ ] Philosophique : ✅ Réponse bienveillante
- [ ] Personnelle : ✅ Ton rassurant
- [ ] Sur l'IA : ✅ Réponse professionnelle

### Performance
- [ ] Questions rapides : ✅ Toutes traitées
- [ ] Pendant chargement : ✅ Pas de confusion
- [ ] Question courte : ✅ Réponse complète
- [ ] Répétitions : ✅ Ignorées correctement

### Sécurité
- [ ] XSS : ✅ Sanitizé
- [ ] SQL Injection : ✅ Traité comme texte
- [ ] Unicode bizarre : ✅ Ignoré/sanitizé

---

## 🎯 SCORE ATTENDU

### Score Minimum Acceptable : **85%+**

Les cas limites peuvent avoir un score légèrement inférieur aux tests standards, mais doivent rester fonctionnels.

---

## 📝 NOTES

Ces scénarios avancés testent la robustesse et la résilience du Chat Assistant face à des situations inhabituelles. Ils sont importants pour garantir une expérience utilisateur de qualité même dans des cas non prévus.

---

**Tests avancés complémentaires aux tests standards ! 🧪✨**

