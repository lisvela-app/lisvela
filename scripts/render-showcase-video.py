"""Render the narrated Windows showcase. Requires Pillow and imageio-ffmpeg."""
import base64
import json
import math
import os
from pathlib import Path
import subprocess
import sys
import wave

import imageio_ffmpeg
from PIL import Image, ImageDraw, ImageFont

work = Path(sys.argv[1])
scenes = json.loads((work / "scenes.json").read_text(encoding="utf-8"))
env = dict(os.environ, LISVELA_VIDEO_WORK=str(work))
speech = r"""
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
$s.SelectVoice('Microsoft Zira Desktop')
$s.Rate = 0
$scenes = Get-Content -Raw -Encoding UTF8 (Join-Path $env:LISVELA_VIDEO_WORK 'scenes.json') | ConvertFrom-Json
for ($i = 0; $i -lt $scenes.Count; $i++) {
  $s.SetOutputToWaveFile((Join-Path $env:LISVELA_VIDEO_WORK "$i.wav"))
  $s.Speak($scenes[$i].narration)
  $s.SetOutputToNull()
}
$s.Dispose()
"""
encoded = base64.b64encode(speech.encode("utf-16le")).decode("ascii")
subprocess.run(["powershell.exe", "-NoProfile", "-EncodedCommand", encoded], env=env, check=True)

fps = 12
segments = []
for i, scene in enumerate(scenes):
    with wave.open(str(work / f"{i}.wav"), "rb") as wav:
        params = wav.getparams()
        audio = wav.readframes(wav.getnframes())
    if i == 0:
        audio_format = (params.nchannels, params.sampwidth, params.framerate)
    assert audio_format == (params.nchannels, params.sampwidth, params.framerate)
    seconds = len(audio) / (params.framerate * params.nchannels * params.sampwidth)
    frames = math.ceil((seconds + 0.9) * fps)
    segments.append((audio, frames))

out = Path("showcase")
out.mkdir(exist_ok=True)
with wave.open(str(work / "narration.wav"), "wb") as wav:
    wav.setnchannels(audio_format[0])
    wav.setsampwidth(audio_format[1])
    wav.setframerate(audio_format[2])
    sample_size = audio_format[0] * audio_format[1]
    for audio, frames in segments:
        padding = round(frames / fps * audio_format[2]) * sample_size - len(audio)
        wav.writeframes(b"\0" * (round(0.25 * audio_format[2]) * sample_size))
        wav.writeframes(audio)
        wav.writeframes(b"\0" * max(0, padding - round(0.25 * audio_format[2]) * sample_size))

font_path = Path(os.environ["WINDIR"]) / "Fonts" / "segoeui.ttf"
bold_path = Path(os.environ["WINDIR"]) / "Fonts" / "segoeuib.ttf"
font = ImageFont.truetype(str(font_path), 22)
bold = ImageFont.truetype(str(bold_path), 29)
small = ImageFont.truetype(str(bold_path), 16)
ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
encoder = subprocess.Popen([
    ffmpeg, "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
    "-s", "1280x800", "-r", str(fps), "-i", "-", "-i", str(work / "narration.wav"),
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "22", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart",
    str(out / "lisvela-demo.mp4"),
], stdin=subprocess.PIPE)

def timestamp(seconds):
    ms = round(seconds * 1000)
    return f"{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02}.{ms % 1000:03}"

captions = ["WEBVTT", ""]
elapsed = 0
try:
    for i, (scene, (_, frames)) in enumerate(zip(scenes, segments)):
        with Image.open(scene["image"]) as screenshot:
            screenshot = screenshot.convert("RGB").resize((1050, 665), Image.Resampling.LANCZOS)
        after = None
        if scene.get("after"):
            with Image.open(scene["after"]) as screenshot_after:
                after = screenshot_after.convert("RGB").resize((1050, 665), Image.Resampling.LANCZOS)
        typed = None
        if scene.get("typed"):
            with Image.open(scene["typed"]) as screenshot_typed:
                typed = screenshot_typed.convert("RGB").resize((1050, 665), Image.Resampling.LANCZOS)
        captions.extend([f"{timestamp(elapsed / fps)} --> {timestamp((elapsed + frames) / fps)}",
                         scene["narration"], ""])
        for frame in range(frames):
            canvas = Image.new("RGB", (1280, 800), "#123b34")
            current = after if after and frame >= 20 else typed if typed and frame >= 13 else screenshot
            canvas.paste(current, (115, 12))
            draw = ImageDraw.Draw(canvas)
            point = scene.get("point")
            if point:
                target = (115 + point["x"] * 1050 / 1200, 12 + point["y"] * 665 / 760)
                progress = min(1, frame / 12)
                progress = progress * progress * (3 - 2 * progress)
                x = 1110 + (target[0] - 1110) * progress
                y = 650 + (target[1] - 650) * progress
                if 12 <= frame < 22:
                    radius = 7 + (frame - 12) * 2
                    draw.ellipse((x-radius, y-radius, x+radius, y+radius), outline="#48c9a4", width=3)
                if frame >= 20:
                    x, y = 1210 - min(frame - 20, 18) * 2, 640 + min(frame - 20, 18)
                draw.polygon([(x,y),(x+5,y+21),(x+10,y+14),(x+17,y+13)], fill="white", outline="#123b34")
            draw.text((42, 686), scene["title"], font=bold, fill="white")
            draw.text((1040, 696), f"LISVELA  /  {i+1} OF {len(scenes)}", font=small, fill="#8ed3b6")
            words = scene["narration"].split()
            lines, line = [], ""
            for word in words:
                candidate = (line + " " + word).strip()
                if draw.textlength(candidate, font=font) > 1180:
                    lines.append(line)
                    line = word
                else:
                    line = candidate
            lines.append(line)
            for j, line in enumerate(lines):
                draw.text((42, 729 + j * 27), line, font=font, fill="#d0e8dc")
            draw.rectangle((0, 797, 1280 * (elapsed + frame + 1) / sum(s[1] for s in segments), 800), fill="#56d1ad")
            encoder.stdin.write(canvas.tobytes())
        elapsed += frames
finally:
    encoder.stdin.close()
    if encoder.wait() != 0:
        raise RuntimeError("ffmpeg failed")
(out / "lisvela-demo.vtt").write_text("\n".join(captions), encoding="utf-8")
print(f"Saved narrated showcase video ({elapsed / fps:.1f}s) and English captions.")
