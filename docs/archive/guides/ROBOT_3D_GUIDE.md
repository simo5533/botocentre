# Guide d'installation du Robot 3D

## 📍 Emplacement du fichier

Placez votre modèle 3D dans :
```
/public/models/robot.glb
```

## 🎨 Format du modèle

### Format recommandé
- **GLB** (binaire, recommandé) - plus compact et rapide à charger
- **GLTF** (JSON + fichiers externes) - également supporté

### Sources de modèles

#### Option 1 : Sketchfab (gratuit)
1. Aller sur [sketchfab.com](https://sketchfab.com)
2. Rechercher "robot" ou "AI assistant" ou "character"
3. Filtrer par "Downloadable" et "Free"
4. Télécharger en format GLB
5. Renommer en `robot.glb` et placer dans `/public/models/`

#### Option 2 : Blender (créer votre propre)
1. Modéliser votre robot dans Blender
2. Exporter : `File > Export > glTF 2.0`
3. Choisir format "glTF Binary (.glb)"
4. Placer dans `/public/models/robot.glb`

#### Option 3 : Ready Player Me / VRoid
- Créer un avatar personnalisé
- Exporter en GLB
- Placer dans `/public/models/robot.glb`

## 🎭 Animations (optionnel mais recommandé)

Si votre modèle contient des animations, nommez-les ainsi :
- `idle` ou `Idle` - Animation de repos (respiration)
- `listening` ou `Listening` - Animation d'écoute (penché en avant)
- `thinking` ou `Thinking` - Animation de réflexion (regard autour)
- `speaking` ou `Speaking` - Animation de parole (gestes)
- `error` ou `Error` - Animation d'erreur (triste)

**Note** : Si aucune animation n'est présente, le robot utilisera des animations procédurales (respiration, balancement, etc.)

## 👄 Lip-Sync (optionnel)

### Option A : Morph Targets (visemes)
Si votre modèle a des morph targets pour les visemes, nommez-les :
- `AA`, `EE`, `IH`, `OH`, `OU` (voyelles)
- `M`, `P`, `B`, `F`, `V`, `TH`, `D`, `T`, `K`, `G`, `N`, `L`, `S`, `Z`, `SH`, `CH`, `J`, `Y`, `W`, `R` (consonnes)

### Option B : Bone/Jaw
Si votre modèle a un bone de mâchoire :
- Nommez-le `jaw` ou `Jaw`
- Le lip-sync utilisera la rotation de ce bone

### Option C : Mesh Mouth
Si votre modèle a un mesh pour la bouche :
- Nommez-le `mouth` ou `Mouth`
- Le lip-sync utilisera le scale de ce mesh

**Note** : Si aucun viseme/bone/mesh n'est trouvé, le lip-sync utilisera une animation procédurale basée sur l'amplitude audio.

## ✅ Vérification

1. **Redémarrer le serveur** : `npm run dev`
2. **Ouvrir** : `http://localhost:3000/assistant`
3. **Vérifier** :
   - Si le modèle se charge : robot 3D visible avec animations
   - Si le modèle est absent : fallback 3D (sphère + yeux) s'affiche automatiquement
   - Aucune erreur dans la console

## 🐛 Dépannage

### Le modèle ne se charge pas
- Vérifier que le fichier est bien dans `/public/models/robot.glb`
- Vérifier que le fichier n'est pas corrompu
- Vérifier la console pour les erreurs de chargement

### Le robot ne bouge pas
- Vérifier que les animations sont nommées correctement (voir section Animations)
- Si pas d'animations, les animations procédurales devraient fonctionner

### Le lip-sync ne fonctionne pas
- Vérifier que l'audio joue (bouton "Test son")
- Vérifier que les morph targets/bones/meshes sont nommés correctement
- Le lip-sync fonctionne uniquement pendant `ttsStatus === "speaking"`

## 📝 Notes techniques

- **Performance** : Le modèle est chargé en lazy (Suspense)
- **Fallback** : Si le modèle est absent, un robot 3D simple (sphère + yeux) s'affiche automatiquement
- **Optimisation** : Le rendu est limité à 60fps avec DPR max 2
- **Lumières** : Directional + ambient + spot lights pour un rendu professionnel
- **Sol** : Plan avec ombres douces pour effet de profondeur

