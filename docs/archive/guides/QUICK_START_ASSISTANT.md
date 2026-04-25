# 🚀 Guide de Démarrage Rapide - Assistant Premium

## ✅ Vérifications Préalables

1. **Dépendances installées** :
   ```bash
   npm install
   ```

2. **Base de données** :
   ```bash
   npx prisma generate
   npx prisma migrate dev
   npm run prisma:seed
   ```

3. **Variables d'environnement** :
   - Vérifier que `.env` existe avec `DATABASE_URL`
   - Optionnel : `OPENAI_API_KEY` pour l'IA

## 🎯 Démarrage du Serveur

```bash
npm run dev
```

Le serveur démarre sur : **http://localhost:3000**

## 📍 Accès à l'Assistant Premium

### Option 1 : Route Directe
```
http://localhost:3000/assistant
```

### Option 2 : Via Navigation
- Cliquer sur le bouton **"Assistant IA"** dans la navbar (icône Sparkles)

## 🧪 Tests Rapides

### 1. Test Chat Textuel
1. Aller sur `/assistant`
2. Taper une question dans le champ
3. Appuyer sur **Enter** ou cliquer sur **Envoyer**
4. Vérifier le streaming de la réponse

### 2. Test Voice (Push-to-Talk)
1. Cliquer sur le bouton **"Parler"** (à côté de l'orb)
2. Autoriser l'accès au microphone
3. Parler une question
4. Vérifier la transcription
5. Vérifier l'envoi automatique

### 3. Test TTS (Text-to-Speech)
1. Cliquer sur l'icône **Volume** dans le header
2. Envoyer un message
3. Vérifier que la réponse est lue automatiquement
4. L'orb doit passer en état "speaking"

### 4. Test Suggestions
1. Sur la page vide, vérifier les 4 suggestions affichées
2. Cliquer sur une suggestion
3. Vérifier l'envoi automatique

### 5. Test Historique
1. Envoyer quelques messages
2. Rafraîchir la page
3. Vérifier que l'historique se charge automatiquement

## 🐛 Dépannage

### Erreur Prisma
Si vous voyez une erreur Prisma :
```bash
# Fermer tous les processus Node.js
# Puis :
npx prisma generate
npm run dev
```

### Microphone non détecté
1. Vérifier les permissions du navigateur
2. Utiliser Chrome ou Edge (meilleur support)
3. Vérifier qu'aucune autre app n'utilise le microphone

### Erreur de connexion API
1. Vérifier que le serveur tourne sur `localhost:3000`
2. Vérifier les logs du serveur
3. Vérifier la console du navigateur (F12)

## 📊 Vérification du Fonctionnement

### Checklist Visuelle
- [ ] Page `/assistant` s'affiche correctement
- [ ] Orb visible et animé (état idle)
- [ ] Suggestions affichées si page vide
- [ ] Champ de saisie fonctionnel
- [ ] Bouton "Parler" visible
- [ ] Badge de statut (En ligne/Hors ligne) visible
- [ ] Bouton Volume visible
- [ ] Bouton Effacer visible (désactivé si pas de messages)

### Checklist Fonctionnelle
- [ ] Envoi de message texte fonctionne
- [ ] Streaming de réponse fonctionne
- [ ] Voice recognition fonctionne (si autorisé)
- [ ] TTS fonctionne (si activé)
- [ ] Suggestions cliquables
- [ ] Historique se charge
- [ ] Effacer conversation fonctionne
- [ ] Navigation depuis navbar fonctionne

## 🎉 C'est Prêt !

Si tout fonctionne, vous avez maintenant :
- ✅ Assistant premium avec interface luxueuse
- ✅ Chat textuel avec streaming
- ✅ Assistant vocal complet
- ✅ Suggestions intelligentes
- ✅ Historique automatique
- ✅ Navigation facile

**Bon test ! 🚀**

