# Robot 3D Avatar - Instructions de configuration

## Dépendances

Les dépendances suivantes ont été ajoutées à `package.json` :
- `@react-three/fiber`: ^8.17.10
- `@react-three/drei`: ^9.114.3
- `three`: ^0.169.0

**Installation :**
```bash
npm install
```

## Fichier 3D requis

### Emplacement
Placez votre modèle 3D GLB dans :
```
/public/models/robot.glb
```

### Format
- Format : GLB (glTF Binary)
- Recommandé : Modèle optimisé (< 5MB pour de meilleures performances)
- Textures : Incluses dans le GLB ou référencées (limiter la résolution)

### Fallback
Si le fichier `robot.glb` n'existe pas, un robot de fallback (sphère + yeux) sera affiché automatiquement.

## Nommage des animations (optionnel)

Si votre modèle GLB contient des animations, nommez-les selon l'état :

| État | Noms d'animation possibles |
|------|---------------------------|
| `idle` | `idle`, `Idle`, `IDLE`, `breathing`, `Breathing` |
| `listening` | `listening`, `Listening`, `LISTENING`, `lean_in`, `LeanIn` |
| `thinking` | `thinking`, `Thinking`, `THINKING`, `look_around`, `LookAround` |
| `speaking` | `speaking`, `Speaking`, `SPEAKING`, `talk`, `Talk` |
| `error` | `error`, `Error`, `ERROR`, `sad`, `Sad` |

Le composant cherchera automatiquement ces noms dans l'ordre.

## Lip-sync (visemes)

### Option 1 : Morph Targets / Blendshapes (recommandé)

Si votre modèle contient des morph targets (blendshapes) pour les visemes, nommez-les avec ces préfixes :

**Visemes ARKit standard :**
- `AA`, `EE`, `IH`, `OH`, `OU`
- `M`, `P`, `B`, `F`, `V`
- `TH`, `D`, `T`, `K`, `G`
- `N`, `L`, `S`, `Z`, `SH`
- `CH`, `J`, `Y`, `W`, `R`

**Exemples de noms :**
- `viseme_AA`, `mouth_AA`, `AA`, `ARKit_AA`
- Le composant cherche automatiquement ces noms (insensible à la casse)

### Option 2 : Mesh "Mouth" (fallback)

Si votre modèle a une mesh nommée contenant "mouth" ou "jaw", elle sera utilisée pour l'animation de bouche (scale Y).

### Option 3 : Bone "Jaw" (fallback)

Si votre modèle a un bone nommé contenant "jaw", il sera utilisé pour l'animation de bouche (rotation X).

## Performance

### Optimisations incluses
- ✅ Lazy loading avec `Suspense`
- ✅ Préchargement du modèle GLB
- ✅ Limitation du pixel ratio (`dpr={[1, 2]}`)
- ✅ Pas de postprocessing lourd
- ✅ Error boundary pour éviter les crashes

### Recommandations
- Compressez les textures (max 1024x1024)
- Optimisez la géométrie (réduire les polygones si possible)
- Utilisez des matériaux simples (PBR standard)
- Limitez le nombre de bones/animations si possible

## Structure du composant

```
Robot3DAvatar (export principal)
├── Canvas (React Three Fiber)
│   ├── Suspense
│   │   ├── Lights (ambient, directional, point)
│   │   ├── Environment (preset "sunset")
│   │   └── RobotModel ou FallbackRobot
│   │       ├── useGLTF("/models/robot.glb")
│   │       ├── useAnimations (si animations présentes)
│   │       ├── useAudioAnalyzer (lip-sync)
│   │       └── useFrame (animations temps réel)
```

## Utilisation

Le composant est déjà intégré dans `VoiceAssistantPage.tsx` :

```tsx
<Robot3DAvatar 
  state={state}              // État vocal (idle/listening/thinking/speaking/error)
  audioRef={audioRef}        // Référence à l'élément <audio> pour lip-sync
  ttsStatus="speaking"       // Statut TTS pour activer lip-sync
/>
```

## Dépannage

### Le modèle ne charge pas
- Vérifiez que `/public/models/robot.glb` existe
- Vérifiez la console pour les erreurs de chargement
- Le fallback s'affichera automatiquement si le GLB est introuvable

### Les animations ne fonctionnent pas
- Vérifiez que les animations sont nommées correctement (voir tableau ci-dessus)
- Vérifiez que les animations sont exportées dans le GLB

### Le lip-sync ne fonctionne pas
- Vérifiez que `audioRef` est bien passé au composant
- Vérifiez que `ttsStatus="speaking"` quand l'audio joue
- Si pas de morph targets, le composant utilisera le fallback (mesh "mouth" ou bone "jaw")

### Performance faible
- Réduisez la résolution des textures
- Simplifiez la géométrie
- Désactivez `Environment` si nécessaire (ligne 394)
- Réduisez `dpr` à `[1, 1]` si nécessaire

