# HyperFrames Project — BotoSchool Reel 30s

Structure HTML/CSS motion équivalente HyperFrames (HeyGen).

## Preview live
- Vidéo : `http://localhost:3000/reels-botoschool?record=1`
- Cover : `http://localhost:3000/reels-botoschool/cover`

## Composants source
- `frontend/components/reel-botoschool/ReelBotoSchoolVideo.tsx`
- `frontend/components/reel-botoschool/ReelSceneRenderer.tsx`
- `lib/reel-botoschool/timeline.ts`

## Export
```bash
npm run video:reel
```

Génère tous les livrables dans `video/botoschool-motion-30s/`.

## ElevenLabs
Définir `ELEVENLABS_API_KEY` et optionnellement `ELEVENLABS_VOICE_ID` dans `.env.local`.
Sans clé : fallback voix `fr-FR-VivienneMultilingualNeural` via edge-tts.
