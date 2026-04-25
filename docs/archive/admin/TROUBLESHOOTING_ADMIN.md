# 🔧 Troubleshooting Admin Login

## ❌ Problème : La connexion ne fonctionne pas

### ✅ Vérifications à faire

#### 1. Email et Mot de passe Corrects

**Email correct :** `scolarite@ecole.ma` (pas `admin@ecole.ma`)
**Mot de passe :** `admin123`

#### 2. Vérifier que l'admin existe

```bash
npm run admin:verify
```

Vous devriez voir :
```
✅ Modèle Admin trouvé! Nombre d'admins: 1
📋 Admins existants:
  - scolarite@ecole.ma (scolarite) - Actif
```

#### 3. Vérifier le Feature Flag

Ajoutez dans `.env` :
```env
NEXT_PUBLIC_ADMIN_V2=true
```

Puis **redémarrez le serveur** :
```bash
# Arrêtez le serveur (Ctrl+C)
npm run dev
```

#### 4. Vérifier les Erreurs

**Console du navigateur (F12) :**
- Ouvrez les DevTools (F12)
- Onglet "Console"
- Cherchez les erreurs en rouge

**Terminal du serveur :**
- Regardez les erreurs dans le terminal où `npm run dev` tourne
- Cherchez les erreurs Prisma ou API

#### 5. Vérifier que Prisma Client est à jour

Si vous voyez des erreurs Prisma :
```bash
# Arrêtez le serveur
npx prisma generate
npm run dev
```

### 🔍 Erreurs Courantes

#### Erreur: "Email ou mot de passe incorrect"

**Causes possibles :**
1. Mauvais email : utilisez `scolarite@ecole.ma` (pas `admin@ecole.ma`)
2. Mauvais mot de passe : utilisez `admin123`
3. Admin n'existe pas : exécutez `npm run admin:seed`

**Solution :**
```bash
npm run admin:seed
```

#### Erreur: "Cannot read properties of undefined (reading 'findUnique')"

**Cause :** Prisma Client non régénéré

**Solution :**
```bash
# Arrêtez le serveur
npx prisma generate
npm run dev
```

#### Erreur: "Modèle Admin non trouvé"

**Cause :** Migration non appliquée

**Solution :**
```bash
npx prisma migrate dev
npx prisma generate
npm run dev
```

#### AdminShell ne s'affiche pas après connexion

**Cause :** Feature flag non activé

**Solution :**
1. Ajoutez `NEXT_PUBLIC_ADMIN_V2=true` dans `.env`
2. Redémarrez le serveur

#### Erreur CORS ou Cookies

**Vérifier :**
- Les cookies sont activés dans le navigateur
- Vous êtes sur `localhost:3000` (pas une autre URL)
- Pas de bloqueur de cookies tiers

### 🧪 Test de Connexion Manuel

1. Ouvrez la console du navigateur (F12)
2. Onglet "Network"
3. Essayez de vous connecter
4. Regardez la requête vers `/api/admin/auth/login`
5. Vérifiez :
   - Status code (200 = OK, 401 = erreur auth, 500 = erreur serveur)
   - Response body (message d'erreur)

### 📝 Checklist Complète

- [ ] Admin créé : `npm run admin:verify` montre l'admin
- [ ] Email correct : `scolarite@ecole.ma`
- [ ] Mot de passe correct : `admin123`
- [ ] Feature flag activé : `NEXT_PUBLIC_ADMIN_V2=true` dans `.env`
- [ ] Serveur redémarré après modification `.env`
- [ ] Prisma Client à jour : `npx prisma generate`
- [ ] Pas d'erreurs dans la console navigateur
- [ ] Pas d'erreurs dans le terminal serveur
- [ ] Cookies activés dans le navigateur

### 🆘 Si Rien Ne Fonctionne

1. **Créer un nouvel admin :**
   ```bash
   npm run admin:seed
   ```

2. **Vérifier la base de données :**
   ```bash
   npx prisma studio
   ```
   Allez dans la table `admins` et vérifiez qu'il y a un admin avec `scolarite@ecole.ma`

3. **Tester l'API directement :**
   ```bash
   curl -X POST http://localhost:3000/api/admin/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"scolarite@ecole.ma","password":"admin123"}' \
     -c cookies.txt
   ```

4. **Vérifier les logs serveur :**
   Regardez le terminal où `npm run dev` tourne pour voir les erreurs détaillées

### 📞 Informations à Fournir si Problème Persiste

1. Message d'erreur exact (copier-coller)
2. Status code de la requête (dans Network tab)
3. Erreurs dans la console navigateur
4. Erreurs dans le terminal serveur
5. Résultat de `npm run admin:verify`

