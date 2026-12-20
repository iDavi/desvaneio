"""Run from the project root with NumPy and ffmpeg after replacing a recording."""
import json
import subprocess
from pathlib import Path

import numpy as np

# Tempo and first bass attack (seconds), measured on these specific edits.
tracks = {
    "infohazard": (148, .066),
    "csirac": (145, .002),
    "somebody-pay-nina": (135, 0),
    "when-you-sleep": (128.9, .124),
}


def analyze(name, bpm, offset):
    raw = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", f"public/audio/{name}.m4a",
        "-ac", "1", "-ar", "16000", "-f", "f32le", "-",
    ])
    audio = np.frombuffer(raw, np.float32)
    frames = np.lib.stride_tricks.sliding_window_view(audio, 1024)[::160]
    spectrum = np.abs(np.fft.rfft(frames * np.hanning(1024), axis=1))
    bass = np.linalg.norm(spectrum[:, 2:10], axis=1)
    highs = np.log1p(spectrum[:, 90:480])
    attacks = np.maximum(0, np.diff(highs, axis=0)).mean(axis=1)
    # One pair per eighth note. Take the bass just after the beat and
    # allow percussion to fall slightly early or late relative to the grid.
    samples = []
    for t in np.arange(offset, len(audio) / 16000, 30 / bpm):
        i = round((t - .032) * 100)
        low = bass[max(0, i):i + 10].max(initial=0)
        high = attacks[max(0, i - 5):i + 6].max(initial=0)
        samples.append([low, high])
    levels = np.clip(samples / np.percentile(samples, 95, axis=0), 0, 1)
    # One hexadecimal digit per band, so the browser never needs to decode audio.
    return dict(bpm=bpm, offset=offset, levels="".join(f"{n:x}" for n in np.rint(levels * 15).astype(int).flat))


result = {name: analyze(name, *timing) for name, timing in tracks.items()}
Path("src/song-beats.json").write_text(json.dumps(result, indent=2) + "\n")
