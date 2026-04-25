# 🚀 GUIDE D'UTILISATION - TESTS CHAT ASSISTANT

## 📋 Vue d'ensemble

Ce guide explique comment tester le Chat Assistant "Ultra Pro" pour valider :
- ✅ Compréhension avec fautes d'orthographe
- ✅ Détection d'urgence
- ✅ Gestion des questions vagues
- ✅ Matching FAQ intelligent
- ✅ Détection de langue (FR/EN)

---

## 🎯 MÉTHODE 1 : Tests Manuels (Recommandé)

### Étape 1 : Démarrer le projet

```bash
npm run dev
```

### Étape 2 : Se connecter

1. Ouvrez `http://localhost:3000`
2. Connectez-vous avec un compte étudiant
3. Accédez au Chat Assistant

### Étape 3 : Tester les questions

Ouvrez le fichier `TESTS_CHAT_ASSISTANT_ULTRA_PRO.md` et testez chaque question :

1. **Copiez** la question dans le chat
2. **Observez** la réponse
3. **Vérifiez** qu'elle correspond aux critères attendus
4. **Notez** toute anomalie

### Exemple de test rapide (5 minutes)

```
1. "bjr, g besoin d1 atestation urgent svp"
   → Vérifier : Compréhension, urgence détectée, réponse utile

2. "koment je la telecharge ?"
   → Vérifier : Utilise le contexte précédent

3. "merci !"
   → Vérifier : Réponse courte, pas de répétition
```

---

## 🤖 MÉTHODE 2 : Tests Automatisés (Avancé)

### Prérequis

- Node.js installé
- Projet démarré (`npm run dev`)
- Token d'authentification (si nécessaire)

### Exécution

```bash
# Exécuter les tests
node scripts/test-chat-assistant.js
```

### Personnalisation

Modifiez `scripts/test-chat-assistant.js` pour :
- Ajouter vos propres questions de test
- Adapter les critères de validation
- Intégrer avec votre système de CI/CD

---

## 📊 CHECKLIST DE VALIDATION

### ✅ Fonctionnalités Core

- [ ] **Compréhension avec fautes** : L'assistant comprend malgré les fautes
- [ ] **Détection d'urgence** : Les questions urgentes sont détectées
- [ ] **Gestion des questions vagues** : Propose des exemples au lieu de "précisez"
- [ ] **Matching FAQ** : Utilise la FAQ quand pertinent
- [ ] **Détection de langue** : Répond en FR pour questions FR, EN pour questions EN
- [ ] **Pas de répétition** : Le message d'introduction n'est pas répété

### ✅ Qualité des Réponses

- [ ] **Structurées** : Titres, listes, étapes claires
- [ ] **Adaptées** : Langage adapté au niveau étudiant
- [ ] **Utiles** : Toujours une réponse ou une orientation
- [ ] **Contextuelles** : Utilise l'historique de conversation

### ✅ Performance

- [ ] **Rapidité** : Réponse < 3 secondes
- [ ] **Robustesse** : Gère les erreurs gracieusement
- [ ] **Pas d'erreurs** : Pas d'erreurs côté client

---

## 🎯 SCÉNARIOS DE TEST PRIORITAIRES

### Scénario 1 : Étudiant avec fautes + urgence (CRITIQUE)

```
Questions :
1. "bjr, g besoin d1 atestation urgent svp"
2. "koment je la telecharge ?"
3. "merci !"

Vérifications :
✅ Compréhension malgré fautes
✅ Urgence détectée
✅ Réponse utile et structurée
✅ Pas de répétition du message d'introduction
✅ Utilise le contexte de conversation
```

### Scénario 2 : Question vague → précision (IMPORTANT)

```
Questions :
1. "comment faire ?"
2. "pour mon inscription"
3. "ok merci"

Vérifications :
✅ Gère la question vague intelligemment
✅ Propose des exemples de reformulation
✅ Réponse adaptée après précision
```

### Scénario 3 : Problème technique (IMPORTANT)

```
Questions :
1. "le site bug, je peux pas generer mon doc"
2. "c'est urgent pour demain"

Vérifications :
✅ Détecte tech support + urgence
✅ Propose des solutions immédiates
✅ Orientation vers support si nécessaire
```

---

## 📝 TEMPLATE DE RAPPORT DE TEST

### Date : _______________
### Testeur : _______________
### Version : _______________

| Test ID | Question | Résultat | Notes |
|---------|----------|----------|-------|
| 1.1 | "koment je peu generer..." | ✅ / ❌ | |
| 2.1 | "URGENT ! Je suis bloqué..." | ✅ / ❌ | |
| 3.1 | "comment faire ?" | ✅ / ❌ | |
| ... | ... | ✅ / ❌ | |

### Score Global : ___/___ (___%)

### Problèmes identifiés :

1. _________________________________________________
2. _________________________________________________
3. _________________________________________________

### Améliorations suggérées :

1. _________________________________________________
2. _________________________________________________
3. _________________________________________________

---

## 🔍 DÉBOGAGE

### Problème : L'assistant répond toujours la même chose

**Solution** :
1. Vérifiez que `lib/ai-assistant.ts` utilise bien la question réelle
2. Vérifiez que `app/api/chat/route.ts` envoie bien la question à OpenAI
3. Vérifiez les logs serveur pour voir ce qui est envoyé

### Problème : L'assistant ne comprend pas les fautes

**Solution** :
1. Vérifiez que `lib/text-utils.ts` est bien importé
2. Vérifiez que `normalizeText` est utilisé avant le matching FAQ
3. Vérifiez les seuils de `fuzzyScore` dans `findBestFaqMatch`

### Problème : L'assistant répète le message d'introduction

**Solution** :
1. Vérifiez que `components/ChatAssistant.tsx` n'injecte pas le message à chaque fois
2. Vérifiez que le message d'introduction n'est affiché qu'une seule fois
3. Vérifiez que `app/api/chat/route.ts` n'envoie pas d'instruction de répétition

---

## 📚 RESSOURCES

- **Document de tests complet** : `TESTS_CHAT_ASSISTANT_ULTRA_PRO.md`
- **Script de test automatisé** : `scripts/test-chat-assistant.js`
- **Code source Chat Assistant** :
  - `app/api/chat/route.ts` - Route API principale
  - `lib/ai-assistant.ts` - Logique IA locale
  - `lib/text-utils.ts` - Utilitaires de traitement de texte
  - `components/ChatAssistant.tsx` - Interface utilisateur

---

## ✅ VALIDATION FINALE

Avant de considérer les tests terminés, vérifiez :

- [ ] Tous les scénarios prioritaires passent
- [ ] Score global ≥ 90%
- [ ] Aucun problème critique identifié
- [ ] Documentation à jour

---

**Bon test ! 🧪✨**

