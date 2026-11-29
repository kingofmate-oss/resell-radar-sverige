"""Skapar röst (Kokoro) och tidslinje för ett avsnitt.

Användning:
    python tts.py avsnitt/ep01-french.json ut/ep01 kokoro.onnx voices.bin
Skriver ut/ep01/audio.wav och ut/ep01/timeline.json
"""
import json
import os
import sys

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

SR = 24000
LINE_GAP = 0.28      # paus mellan repliker (s)
SCENE_GAP = 0.7      # svart övergång mellan scener (s)
LEAD_IN = 0.3
END_CARD = 5.0


def trim(x, thresh=0.01):
    idx = np.where(np.abs(x) > thresh)[0]
    if len(idx) == 0:
        return x
    a = max(idx[0] - int(0.03 * SR), 0)
    b = min(idx[-1] + int(0.08 * SR), len(x))
    return x[a:b]


def main():
    ep_path, out_dir, model, voices = sys.argv[1:5]
    os.makedirs(out_dir, exist_ok=True)
    ep = json.load(open(ep_path, encoding="utf-8"))
    fps = ep.get("fps", 24)
    k = Kokoro(model, voices)

    chunks = [np.zeros(int(LEAD_IN * SR), np.float32)]
    t = LEAD_IN
    lines, scenes = [], []
    for si, scene in enumerate(ep["scenes"]):
        s_start = t
        for li, line in enumerate(scene["lines"]):
            ch = ep["characters"][line["who"]]
            samples, sr = k.create(
                line["text"],
                voice=line.get("voice", ch["voice"]),
                speed=line.get("speed", ch.get("speed", 1.0)),
                lang=line.get("lang", ch.get("lang", "en-us")),
            )
            assert sr == SR
            samples = trim(samples.astype(np.float32))
            if line.get("whisper"):
                samples = samples * 0.55
            dur = len(samples) / SR
            lines.append({**line, "scene": si, "start": round(t, 3), "end": round(t + dur, 3)})
            chunks.append(samples)
            t += dur
            if li < len(scene["lines"]) - 1:
                chunks.append(np.zeros(int(LINE_GAP * SR), np.float32))
                t += LINE_GAP
            print(f"  [{si}] {line['who']:8s} {dur:5.2f}s  {line['text'][:60]}")
        scenes.append({k2: v for k2, v in scene.items() if k2 != "lines"} | {"start": round(s_start, 3), "end": round(t, 3)})
        chunks.append(np.zeros(int(SCENE_GAP * SR), np.float32))
        t += SCENE_GAP

    end_start = t
    chunks.append(np.zeros(int(END_CARD * SR), np.float32))
    t += END_CARD

    audio = np.concatenate(chunks)
    peak = np.max(np.abs(audio)) or 1.0
    audio = audio / peak * 0.89
    sf.write(os.path.join(out_dir, "audio.wav"), audio, SR)

    # Munrörelser: RMS per bildruta, normaliserad 0..1
    hop = SR // fps
    n = int(np.ceil(len(audio) / hop))
    rms = np.array([np.sqrt(np.mean(audio[i * hop:(i + 1) * hop] ** 2) + 1e-12) for i in range(n)])
    ref = np.percentile(rms[rms > 0.01], 90) if np.any(rms > 0.01) else 1.0
    amp = np.clip(rms / ref, 0, 1)

    timeline = {
        "title": ep["title"],
        "fps": fps,
        "duration": round(t, 3),
        "endCard": round(end_start, 3),
        "characters": ep["characters"],
        "scenes": scenes,
        "lines": lines,
        "amp": [round(float(a), 3) for a in amp],
    }
    json.dump(timeline, open(os.path.join(out_dir, "timeline.json"), "w", encoding="utf-8"), ensure_ascii=False)
    print(f"Klar: {t:.1f} s, {len(lines)} repliker")


if __name__ == "__main__":
    main()
