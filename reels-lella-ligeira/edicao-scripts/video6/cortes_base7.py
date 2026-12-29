# Uso: python3 cortes_base7.py <video.MOV>
# Monta a esquete escolhendo a melhor tomada de cada item, corta as pausas longas e gera
# ../../src/edicao6.json, ../../public/edicao6/base.mp4 (1080x1920, 30 fps) e voz.wav.
import json, os, re, subprocess, sys
F = sys.argv[1]
W = json.load(open('palavras.json'))
# trechos escolhidos (s no original): abertura+1+2 | 3 (2a tomada) | 4 | 5 (3a tomada) | fecho
RANGES = [(2.9, 24.3), (39.0, 45.4), (49.4, 54.7), (82.4, 89.3), (98.6, 103.4)]
PAUSA_MAX, PAD = 0.55, 0.18
# trechos a jogar fora (ex.: primeiro 'um' repetido, que o Whisper nao transcreveu)
DESCARTAR = [(7.9, 8.75)]
IN_PAD, OUT_PAD = 0.10, 0.18   # folga antes da primeira palavra e depois da ultima
out = subprocess.run(['ffmpeg', '-hide_banner', '-i', F, '-vn', '-af', 'silencedetect=noise=-33dB:d=0.3', '-f', 'null', '-'], capture_output=True, text=True).stderr
v = [float(x) for x in re.findall(r'silence_(?:start|end): ([\d.]+)', out)]
sil = list(zip(v[0::2], v[1::2]))
pieces = []
for ri, (a, b) in enumerate(RANGES):
    cur = max(0, a - 0.12)
    fim = b + (0.5 if ri == len(RANGES) - 1 else 0.18)
    for s, e in sil:
        if s > cur + 0.3 and e < fim and e - s > PAUSA_MAX:
            pieces.append((cur, s + PAD)); cur = e - PAD
    pieces.append((cur, fim))
pieces = [(x, y) for x, y in pieces if y - x > 0.2 and not any(x >= a - 0.05 and y <= b + 0.05 for a, b in DESCARTAR)]
# aperta as bordas pelo som real: tira o respiro/silencio no comeco e no fim de cada pedaco
import numpy as np
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', F, '-vn', '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
A = np.frombuffer(raw, dtype=np.float32); H = 160   # janelas de 10 ms
RMS = np.array([float(np.sqrt((A[i:i + H] ** 2).mean())) for i in range(0, len(A) - H, H)])
def aperta(x, y, lim=0.02):
    i, j = int(x * 100), int(y * 100)
    while i < j and RMS[i] < lim: i += 1
    while j > i and RMS[j - 1] < lim: j -= 1
    return max(x, i / 100 - IN_PAD), min(y, j / 100 + OUT_PAD)
pieces = [aperta(x, y) for x, y in pieces]
FR = 30
cortes, t = [], 0.0
for k, (x, y) in enumerate(pieces):
    n = round((y - x) * FR); d = n / FR
    cortes.append({'src': round(x, 3), 'dur': round(d, 3), 'ini': round(t, 3), 'n': n}); t += d
def mapa(xx):
    for a, b in DESCARTAR:
        if a - 0.05 <= xx <= b + 0.05:
            nxt = [c for c in cortes if c['src'] >= b - 0.05]
            if nxt: return nxt[0]['ini']
    best = None
    for c in cortes:
        if c['src'] <= xx <= c['src'] + c['dur']: return c['ini'] + xx - c['src']
        d = abs(xx - c['src']) if xx < c['src'] else xx - c['src'] - c['dur']
        vv = c['ini'] if xx < c['src'] else c['ini'] + c['dur'] - 0.05
        if best is None or d < best[0]: best = (d, vv)
    return best[1]
pal = []
for s, e, w in W:
    if any(a - 0.05 <= s <= b + 0.05 for a, b in RANGES):
        ns = mapa(s); pal.append([round(ns, 3), round(max(ns + 0.12, mapa(e)), 3), w])
pal.sort()
for i in range(len(pal) - 1): pal[i + 1][0] = max(pal[i + 1][0], pal[i][0] + 0.05)
json.dump({'cortes': cortes, 'palavras': pal, 'duracao': round(t, 3)}, open('../../src/edicao6.json', 'w'), ensure_ascii=False, indent=0)
os.makedirs('parts', exist_ok=True)
for k, c in enumerate(cortes):
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-ss', str(c['src']), '-i', F, '-frames:v', str(c['n']),
                    '-vf', 'fps=30,scale=1080:1920:flags=lanczos,eq=contrast=1.04:saturation=1.06,unsharp=5:5:0.5:5:5:0.0',
                    '-af', f"aresample=48000,afade=t=in:d=0.01,afade=t=out:st={c['dur']-0.02:.3f}:d=0.02,atrim=0:{c['dur']}",
                    '-c:v', 'libx264', '-preset', 'fast', '-crf', '17', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', f'parts/{k:02}.mp4'], check=True)
    print(k, end=' ', flush=True)
open('parts/lista.txt', 'w').write(''.join(f"file '{k:02}.mp4'\n" for k in range(len(cortes))))
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'concat', '-i', 'parts/lista.txt', '-c', 'copy', 'junto.mp4'], check=True)
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'junto.mp4', '-an', '-c:v', 'copy', '../../public/edicao6/base.mp4'], check=True)
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'junto.mp4', '-vn', '-af', 'highpass=f=70,loudnorm=I=-15:TP=-1.5', '-ar', '48000', '../../public/edicao6/voz.wav'], check=True)
print('\n', round(t, 2), 's', len(cortes), 'cortes')
