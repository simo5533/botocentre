# Livrables — BotoSchool Reel Premium v4

## Fichiers générés

| Livrable | Chemin |
|----------|--------|
| Storyboard scène par scène | `video/botoschool-motion-30s/storyboard-premium.md` |
| Script voix off | `video/botoschool-motion-30s/script-voiceover.txt` |
| Sous-titres SRT | `video/botoschool-motion-30s/subtitles.srt` |
| SRT mot par mot | `video/botoschool-motion-30s/subtitles-word-by-word.srt` (build) |
| Plan montage | `video/botoschool-motion-30s/montage-structure.md` |
| Sound design | `video/botoschool-motion-30s/sound-design-plan.md` |
| Prompts Runway/Kling | `video/botoschool-motion-30s/prompts-runway-kling.md` |
| Export FFmpeg | `video/botoschool-motion-30s/ffmpeg-export.md` |
| Vidéo finale | `video/botoschool-motion-30s/final-video.mp4` |

## Code motion (React + Framer Motion)

| Fichier | Rôle |
|---------|------|
| `frontend/components/reel-botoschool/ReelPremiumScenes.tsx` | 6 scènes · micro-actions synchronisées |
| `frontend/components/reel-botoschool/ReelPremiumUi.tsx` | Plume · lettre · Boto · cards · dashboard |
| `lib/reel-botoschool/timeline.ts` | Découpage 30s |
| `lib/reel-botoschool/voiceover.ts` | VO + sous-titres + shot list |
| `lib/reel-botoschool/assets.ts` | Chemins assets brand/ui |

## Assets à remplacer

```
public/assets/video-botoschool/brand/
  plume-transition.png   ← votre plume signature
  lettre-background.png  ← forme graphique fond
  boto-head-icon.png     ← tête assistant Boto

public/assets/video-botoschool/ui/
  dashboard-admin.png, espace-parent.png, … (captures réelles)
```

## Régénérer la vidéo

```bash
node scripts/setup-video-assets.mjs
npm run dev
# autre terminal :
npm run video:reel
```

Prérequis voix off ElevenLabs : `ELEVENLABS_API_KEY` dans `.env.local`

## Preview navigateur

http://localhost:3000/reels-botoschool
