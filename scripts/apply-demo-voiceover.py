"""
Build timed French voiceover for BotoSchool demo — textes courts pour débit naturel.
"""
from __future__ import annotations

import asyncio
import json
import subprocess
import sys
from pathlib import Path

import edge_tts

ROOT = Path(r"c:\Users\simo\Desktop\student-portal-app")
OUT = ROOT / ".video-vo"
VIDEO_IN = Path(r"C:\Users\simo\Downloads\WhatsApp Video 2026-08-13 at 19.28.22.mp4")
VIDEO_OUT = Path(r"C:\Users\simo\Desktop\BotoSchool-demo-voix-off.mp4")
VOICE = "fr-FR-HenriNeural"
RATE = "-5%"  # un peu plus lent = plus naturel

# Textes raccourcis pour tenir ~7–8 s sans accélération forte
SEGMENTS: list[tuple[float, str]] = [
    (0.0, "Bonjour. Ici, l’administration BotoSchool. On crée directement le compte d’un élève déjà admis : identité, e-mail, mot de passe. L’accès portail est immédiat."),
    (8.0, "Dans Trésorerie, on suit les paiements du mois : payés, non payés, taux et montant net. Le bot comptable résume ces chiffres déjà saisis."),
    (16.0, "Chaque élève a sa fiche du mois. On définit le montant, les frais, on enregistre, et on peut télécharger un PDF."),
    (24.0, "Dans Élèves, on gère les comptes : recherche, filtres, classes. C’est le dossier administratif central."),
    (32.0, "Nouvel élève : cycle, classe, et éventuellement un compte parent. L’élève et le parent se connectent ensuite chacun de leur côté."),
    (40.0, "La fiche montre identité, groupe, paiement, absences et parent lié. On peut modifier, télécharger un PDF, ou bloquer la connexion."),
    (48.0, "Ici, les demandes du formulaire public. L’admin vérifie, approuve ou refuse. À l’approbation, le compte élève est créé."),
    (56.0, "Dans Classes : niveau, effectifs, capacité. On importe un emploi du temps et on gère les salles."),
    (64.0, "Créneau par créneau : jour, horaires, matière, professeur, salle. Ces créneaux servent aux absences et à l’EDT élève et parent."),
    (72.0, "Gestion des absences : on filtre par niveau, on consulte, on marque justifiée ou non. Le parent et l’élève voient ce statut."),
    (80.0, "Sur une ligne précise, Justifiée ou Non justifiée. Le professeur peut aussi saisir depuis son créneau."),
    (88.0, "Modules par année : matières, coefficients, séances. Base du bulletin et de l’EDT automatique."),
    (96.0, "Orientation et concours : publications, réunions, questions. Visible ensuite côté élève et parent."),
    (104.0, "Communication : message e-mail au parent lié à un élève. Le parent doit être associé dans la fiche."),
    (112.0, "Le calendrier centralise dates et événements affichés aux élèves."),
    (120.0, "Garde déjeuner : inscriptions et paiements de ce service, distinct de la cantine."),
    (128.0, "Transport live : on place un élève sur une ligne. Le parent pourra suivre le bus depuis son espace."),
    (136.0, "MASSAR : sync nationale des absences et notes. Ici la sync est désactivée, donc Ignoré."),
    (144.0, "Audit logs : qui a fait quoi, sur quelle entité. Traçabilité admin."),
    (152.0, "Paramètres : profil, année scolaire, période."),
    (160.0, "Côté professeur : ses classes, ses notes par semestre, et des rapports vers les parents liés."),
    (168.0, "Depuis l’EDT, il ouvre les absences du créneau et coche les absents. L’info rejoint admin et parent."),
    (176.0, "Son emploi du temps : les créneaux qui lui sont assignés."),
    (184.0, "Côté élève : l’assistant guide sur le portail. Il demande une attestation ; la demande arrive en admin."),
    (192.0, "Messages de la classe : annonces du groupe."),
    (200.0, "Galerie : photos d’événements de la classe."),
    (208.0, "Documents : attestations, relevés, justificatifs."),
    (216.0, "Cantine : menu, tarifs, réservation au moins vingt-quatre heures à l’avance."),
    (224.0, "Tableau de bord élève : documents, demandes, notifications."),
    (232.0, "Support : assistant, secrétariat, FAQ, signalement technique."),
    (240.0, "Espace parent : Said Alami voit Adam. Notes validées, absences, communication, transport live."),
    (248.0, "Communication parent : message vers l’école, avec accusé sur l’e-mail parent."),
    (256.0, "Seules les notes validées par l’admin apparaissent ici."),
    (264.0, "Chauffeur : bus, ligne, consentement GPS du véhicule, démarrage du trajet."),
    (272.0, "Admin : suivi live, position poussée par le chauffeur."),
    (280.0, "La carte montre bus, ligne, chauffeur, dernière position, environ toutes les quinze secondes."),
    (288.0, "Agent IA : ajouter, modifier, supprimer élèves, classes, paiements, inscriptions. Confirmation pour les suppressions. Pas de Transport live ni Massar."),
    (296.0, "Panneau flottant, contexte Administration. Micro ou texte."),
    (304.0, "On demande d’ajouter un étudiant. Prénom, nom, e-mail suffisent."),
    (312.0, "L’action s’écrit réellement en base, avec contrôles et vérification."),
    (320.0, "Élève créé : identifiant, e-mail, mot de passe temporaire. Fin de la démonstration BotoSchool."),
]


def ffprobe_duration(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe", "-v", "error",
            "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    ).strip()
    return float(out)


async def synth_segment(idx: int, text: str) -> Path:
    path = OUT / f"nseg-{idx:02d}.mp3"
    communicate = edge_tts.Communicate(text, VOICE, rate=RATE)
    await communicate.save(str(path))
    return path


async def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    if not VIDEO_IN.exists():
        print(f"Video missing: {VIDEO_IN}", file=sys.stderr)
        sys.exit(1)

    video_dur = ffprobe_duration(VIDEO_IN)
    print(f"Video duration: {video_dur:.2f}s")

    paths: list[Path] = []
    for i, (_, text) in enumerate(SEGMENTS):
        print(f"TTS {i+1}/{len(SEGMENTS)}...")
        paths.append(await synth_segment(i, text))

    fitted: list[Path] = []
    for i, (start, _) in enumerate(SEGMENTS):
        end = SEGMENTS[i + 1][0] if i + 1 < len(SEGMENTS) else video_dur
        slot = max(0.8, end - start - 0.2)
        src = paths[i]
        dur = ffprobe_duration(src)
        fitted_path = OUT / f"nfit-{i:02d}.wav"
        if dur > slot:
            factor = dur / slot
            filters = []
            remaining = factor
            while remaining > 2.0:
                filters.append("atempo=2.0")
                remaining /= 2.0
            filters.append(f"atempo={min(remaining, 2.0):.4f}")
            af = ",".join(filters)
            print(f"  seg {i}: {dur:.2f}s -> slot {slot:.2f}s (x{factor:.2f})")
            subprocess.check_call(
                ["ffmpeg", "-y", "-i", str(src), "-af", af, "-ar", "44100", "-ac", "1", str(fitted_path)],
                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            )
        else:
            print(f"  seg {i}: {dur:.2f}s -> slot {slot:.2f}s (ok)")
            subprocess.check_call(
                ["ffmpeg", "-y", "-i", str(src), "-ar", "44100", "-ac", "1", str(fitted_path)],
                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            )
        fitted.append(fitted_path)

    silence = OUT / "silence.wav"
    subprocess.check_call(
        ["ffmpeg", "-y", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono", "-t", f"{video_dur:.3f}", str(silence)],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )

    inputs = ["-i", str(silence)]
    filter_parts = []
    for i, ((start, _), path) in enumerate(zip(SEGMENTS, fitted)):
        inputs += ["-i", str(path)]
        delay_ms = int(round(start * 1000))
        filter_parts.append(f"[{i+1}:a]adelay={delay_ms}|{delay_ms},apad[a{i}]")

    mix_inputs = "".join(f"[a{i}]" for i in range(len(fitted)))
    n = len(fitted) + 1
    filter_complex = (
        ";".join(filter_parts)
        + f";[0:a]{mix_inputs}amix=inputs={n}:duration=first:dropout_transition=0:normalize=0[aout]"
    )

    voice_track = OUT / "voice-full-v2.wav"
    print("Mixing voice track...")
    subprocess.check_call(
        ["ffmpeg", "-y", *inputs, "-filter_complex", filter_complex, "-map", "[aout]", str(voice_track)],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )

    print("Muxing final video...")
    subprocess.check_call(
        [
            "ffmpeg", "-y",
            "-i", str(VIDEO_IN),
            "-i", str(voice_track),
            "-map", "0:v:0", "-map", "1:a:0",
            "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
            "-shortest",
            str(VIDEO_OUT),
        ],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    print(f"DONE: {VIDEO_OUT}")


if __name__ == "__main__":
    asyncio.run(main())
