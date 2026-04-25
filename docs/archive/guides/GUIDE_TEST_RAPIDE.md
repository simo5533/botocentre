# 🧪 GUIDE DE TEST RAPIDE

**Date** : 2024  
**Statut** : Serveur démarré et prêt pour les tests

---

## ✅ PRÉREQUIS

- ✅ Serveur lancé : `npm run dev`
- ✅ Serveur accessible sur : `http://localhost:3000`
- ✅ JWT_SECRET configuré dans `.env`

---

## 🔐 TEST 1 : CONNEXION AVEC JWT

### Objectif : Vérifier que l'authentification JWT fonctionne

### Étapes :

1. **Ouvrir le navigateur**
   ```
   http://localhost:3000
   ```

2. **Se connecter**
   - Email : `basma@ecole.ma`
   - Mot de passe : `password123`
   - Cliquer sur "Se connecter"

3. **Vérifications** :
   - ✅ Redirection vers `/dashboard`
   - ✅ Cookie `auth-token` créé (vérifier dans DevTools > Application > Cookies)
   - ✅ Cookie est `httpOnly` (visible dans DevTools)
   - ✅ Informations utilisateur affichées (nom, email, filière)

4. **Vérifier le JWT** :
   - Ouvrir DevTools (F12) > Console
   - Exécuter :
   ```javascript
   document.cookie
   ```
   - Le cookie `auth-token` ne devrait PAS être visible (httpOnly)
   - Vérifier dans DevTools > Application > Cookies que `auth-token` existe

### ✅ Résultat attendu :
- Connexion réussie
- Cookie JWT créé et sécurisé
- Redirection vers le dashboard

---

## 💬 TEST 2 : CHAT AVEC PAGINATION

### Objectif : Vérifier que le chat fonctionne et que la pagination est implémentée

### Étapes :

#### A. Test du chat normal

1. **Envoyer des messages dans le chat**
   - Aller sur le dashboard
   - Dans la section "Assistant Scolarité"
   - Envoyer : "Bonjour, comment générer une attestation ?"
   - Attendre la réponse

2. **Vérifications** :
   - ✅ Message utilisateur affiché immédiatement
   - ✅ Réponse de l'assistant reçue
   - ✅ Messages sauvegardés en base de données

#### B. Test de la pagination

1. **Envoyer plusieurs messages** (plus de 30)
   - Envoyer au moins 35 messages différents
   - Varier les questions (attestation, inscription, notes, etc.)

2. **Tester l'API de pagination** :
   
   Ouvrir un nouvel onglet et tester :
   ```
   http://localhost:3000/api/chat/history?studentId=1&page=1&pageSize=10
   ```
   
   **Vérifications** :
   - ✅ Réponse au format :
     ```json
     {
       "success": true,
       "data": {
         "messages": [...],
         "pagination": {
           "page": 1,
           "pageSize": 10,
           "total": 35,
           "totalPages": 4,
           "hasMore": true
         }
       },
       "timestamp": "..."
     }
     ```
   - ✅ Seulement 10 messages retournés (pageSize=10)
   - ✅ `total` = nombre total de messages
   - ✅ `totalPages` = 4 (35 messages / 10 par page)
   - ✅ `hasMore` = true (page 1 < totalPages)

3. **Tester la page 2** :
   ```
   http://localhost:3000/api/chat/history?studentId=1&page=2&pageSize=10
   ```
   - ✅ Messages différents de la page 1
   - ✅ `page` = 2
   - ✅ `hasMore` = true

4. **Tester la dernière page** :
   ```
   http://localhost:3000/api/chat/history?studentId=1&page=4&pageSize=10
   ```
   - ✅ `hasMore` = false (dernière page)

### ✅ Résultat attendu :
- Chat fonctionne normalement
- Pagination implémentée et fonctionnelle
- Structure de réponse correcte

---

## 📄 TEST 3 : ATTESTATIONS AVEC PAGINATION

### Objectif : Vérifier que les attestations fonctionnent avec pagination

### Étapes :

#### A. Générer plusieurs attestations

1. **Générer des attestations**
   - Aller sur le dashboard
   - Section "Attestations" (ou cliquer sur "Attestations" dans la sidebar)
   - Cliquer plusieurs fois sur "Générer une attestation"
   - Générer au moins 25 attestations

2. **Vérifications** :
   - ✅ Chaque attestation créée avec statut "Terminée"
   - ✅ Liste mise à jour
   - ✅ Date de création affichée

#### B. Test de la pagination

1. **Tester l'API avec pagination** :
   ```
   http://localhost:3000/api/attestations?studentId=1&page=1&pageSize=10
   ```
   
   **Vérifications** :
   - ✅ Réponse au format standardisé :
     ```json
     {
       "success": true,
       "data": {
         "attestations": [...],
         "pagination": {
           "page": 1,
           "pageSize": 10,
           "total": 25,
           "totalPages": 3,
           "hasMore": true
         }
       },
       "timestamp": "..."
     }
     ```
   - ✅ Seulement 10 attestations retournées
   - ✅ Tri par date décroissante (plus récentes en premier)
   - ✅ Pagination fonctionnelle

2. **Tester différentes pages** :
   - Page 1 : `?page=1&pageSize=10`
   - Page 2 : `?page=2&pageSize=10`
   - Page 3 (dernière) : `?page=3&pageSize=10`
   - ✅ `hasMore` = false sur la dernière page

#### C. Test du téléchargement

1. **Télécharger une attestation**
   - Cliquer sur "Télécharger" sur une attestation
   - ✅ PDF téléchargé
   - ✅ Nom du fichier : `attestation-scolarite-{id}.pdf`

### ✅ Résultat attendu :
- Génération d'attestations fonctionnelle
- Pagination implémentée
- Téléchargement fonctionnel

---

## ⚡ TEST 4 : RATE LIMITING

### Objectif : Vérifier que le rate limiting fonctionne (10 requêtes/minute)

### Étapes :

1. **Ouvrir la console du navigateur** (F12 > Console)

2. **Exécuter ce script** pour envoyer 11 requêtes rapidement :
   ```javascript
   async function testRateLimit() {
     const requests = [];
     for (let i = 0; i < 11; i++) {
       requests.push(
         fetch('/api/chat', {
           method: 'POST',
           headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify({
             studentId: 1,
             question: `Test rate limit ${i + 1}`
           }),
           credentials: 'include'
         })
       );
     }
     
     const results = await Promise.all(requests);
     results.forEach((res, index) => {
       console.log(`Requête ${index + 1}: Status ${res.status}`);
       if (res.status === 429) {
         console.log(`✅ Rate limit détecté sur la requête ${index + 1}!`);
       }
     });
   }
   
   testRateLimit();
   ```

3. **Vérifications** :
   - ✅ Les 10 premières requêtes : Status 200
   - ✅ La 11ème requête : Status 429 (Rate Limit Exceeded)
   - ✅ Message d'erreur :
     ```json
     {
       "success": false,
       "error": "Trop de requêtes. Veuillez réessayer dans une minute.",
       "code": "RATE_LIMIT_EXCEEDED",
       "timestamp": "..."
     }
     ```

4. **Tester avec un délai** :
   - Attendre 1 minute
   - Renvoyer une requête
   - ✅ Status 200 (rate limit réinitialisé)

### ✅ Résultat attendu :
- Rate limiting actif : 10 requêtes/minute
- Erreur 429 sur la 11ème requête
- Message d'erreur clair et informatif

---

## 🔒 TEST 5 : VALIDATION ET SÉCURITÉ

### Objectif : Vérifier que la validation des entrées fonctionne

### Étapes :

#### A. Test de validation email

1. **Tentative de connexion avec email invalide** :
   - Email : `email-invalide`
   - Mot de passe : `password123`
   - ✅ Erreur : "Validation échouée"
   - ✅ Détails de l'erreur : `{ "email": ["Email invalide"] }`

#### B. Test de validation mot de passe

1. **Tentative avec mot de passe trop court** :
   - Email : `basma@ecole.ma`
   - Mot de passe : `123`
   - ✅ Erreur : "Le mot de passe doit contenir au moins 8 caractères"

#### C. Test de validation question chat

1. **Envoyer une question vide** :
   - Dans le chat, envoyer une chaîne vide
   - ✅ Bouton "Envoyer" désactivé
   - ✅ Pas de requête envoyée

2. **Envoyer une question trop longue** (> 2000 caractères) :
   - Générer une longue chaîne
   - ✅ Erreur de validation côté serveur

#### D. Test d'autorisation

1. **Tentative d'accès aux données d'un autre étudiant** :
   ```
   http://localhost:3000/api/attestations?studentId=999
   ```
   - ✅ Erreur : "Vous ne pouvez accéder qu'à vos propres attestations"
   - ✅ Status 403 ou 400

### ✅ Résultat attendu :
- Validation Zod fonctionnelle
- Messages d'erreur clairs
- Protection contre l'accès non autorisé

---

## ✅ CHECKLIST DE VALIDATION

### Authentification ✅
- [ ] Connexion réussie
- [ ] Cookie JWT créé et httpOnly
- [ ] Session persistante après rafraîchissement
- [ ] Déconnexion fonctionne

### Chat ✅
- [ ] Envoi de message fonctionne
- [ ] Réponse de l'assistant reçue
- [ ] Pagination fonctionnelle (API)
- [ ] Messages sauvegardés en DB

### Attestations ✅
- [ ] Génération d'attestation fonctionne
- [ ] Pagination fonctionnelle (API)
- [ ] Téléchargement PDF fonctionne
- [ ] Liste mise à jour

### Rate Limiting ✅
- [ ] 10 requêtes/minute max
- [ ] Erreur 429 sur la 11ème requête
- [ ] Message d'erreur clair

### Sécurité ✅
- [ ] Validation des entrées (email, password, question)
- [ ] Protection contre accès non autorisé
- [ ] Cookies httpOnly et secure (en production)

---

## 🐛 DÉPANNAGE

### Problème : "JWT_SECRET is not set"
**Solution** : Vérifier que `JWT_SECRET` est dans le fichier `.env`

### Problème : "Rate limit détecté trop tôt"
**Solution** : Attendre 1 minute entre les tests de rate limiting

### Problème : "Attestation non trouvée"
**Solution** : Vérifier que l'ID étudiant est correct (généralement 1 pour basma@ecole.ma)

### Problème : "Pagination ne fonctionne pas"
**Solution** : Vérifier que vous avez assez d'éléments (> pageSize)

---

## 📊 RÉSULTATS ATTENDUS

| Test | Statut | Notes |
|------|--------|-------|
| Connexion JWT | ⬜ | Cookie httpOnly créé |
| Chat pagination | ⬜ | API fonctionnelle |
| Attestations pagination | ⬜ | API fonctionnelle |
| Rate limiting | ⬜ | 10 req/min max |
| Validation | ⬜ | Messages clairs |

---

**🎯 Bonne chance pour vos tests !**

