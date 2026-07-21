# Commande FFmpeg — Export Final Social

## Export standard 1080×1920 @ 30fps
```bash
ffmpeg -y -i visual.webm -i voiceover.mp3 -i music-bed.mp3 -i sfx-layer.mp3 \
  -filter_complex "[1:a]volume=1.0[vo];[2:a]volume=0.14[mu];[3:a]volume=0.55[sfx];[vo][mu][sfx]amix=inputs=3:duration=first,loudnorm=I=-15:TP=-1.0:LRA=11[aout]" \
  -map 0:v -map "[aout]" -ss 0 -t 30 -r 30 \
  -c:v libx264 -pix_fmt yuv420p -preset slow -crf 15 -b:v 8M -maxrate 10M -bufsize 16M \
  -c:a aac -b:a 192k -movflags +faststart \
  final-video.mp4
```

## Export 4K vertical (2160×3840)
```bash
ffmpeg -y -i final-video.mp4 -vf "scale=1080:1920:flags=lanczos,scale=2160:3840:flags=lanczos" \
  -c:v libx264 -crf 16 -preset slow -c:a copy final-video-4k.mp4
```

## Burn-in sous-titres (optionnel)
```bash
ffmpeg -y -i final-video.mp4 -vf "subtitles=subtitles.srt:force_style='FontName=Arial Bold,FontSize=22,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=1,Outline=2,Shadow=1'" \
  -c:a copy final-video-subbed.mp4
```

## Validation loudness
```bash
ffmpeg -i final-video.mp4 -af loudnorm=print_format=json -f null -
```
