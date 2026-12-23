# Uso: python3 cortes_base5.py <video.mov>
# Corta os silêncios (a partir da transcrição em palavras.json), gera ../../src/edicao4.json,
# ../../public/edicao4/base.mp4 (1080x1920, 30 fps, leve correção de cor) e voz.wav.
import json, re, subprocess, sys
F = sys.argv[1]
W = json.load(open('palavras.json'))
PRE, POS = 0.06, 0.10
out = subprocess.run(['ffmpeg', '-hide_banner', '-i', F, '-vn', '-af', 'silencedetect=noise=-34dB:d=0.28', '-f', 'null', '-'], capture_output=True, text=True).stderr
v = [float(x) for x in re.findall(r'silence_(?:start|end): ([\d.]+)', out)]
sil = list(zip(v[0::2], v[1::2]))
a, b = W[0][0], W[-1][1]
tre, cur = [], a
for s, e in sil:
    if s > cur + 0.05 and e < b: tre.append((cur, s)); cur = e
tre.append((cur, b))
tre = [(x, y) for x, y in tre if y - x > 0.15]
cortes, t = [], 0.0
for k, (x, y) in enumerate(tre):
    x0, y0 = max(0, x - PRE), y + (0.45 if k == len(tre) - 1 else POS)
    cortes.append({'src': round(x0, 3), 'dur': round(y0 - x0, 3), 'ini': round(t, 3)}); t += y0 - x0
def mapa(xx):
    best = None
    for c in cortes:
        if c['src'] <= xx <= c['src'] + c['dur']: return c['ini'] + xx - c['src']
        d = abs(xx - c['src']) if xx < c['src'] else xx - c['src'] - c['dur']
        vv = c['ini'] if xx < c['src'] else c['ini'] + c['dur'] - 0.05
        if best is None or d < best[0]: best = (d, vv)
    return best[1]
pal = []
for s, e, w in W:
    ns = mapa(s); pal.append([round(ns, 3), round(max(ns + 0.12, mapa(e)), 3), w])
pal.sort()
for i in range(len(pal) - 1): pal[i + 1][0] = max(pal[i + 1][0], pal[i][0] + 0.05)
json.dump({'cortes': cortes, 'palavras': pal, 'duracao': round(t, 3)}, open('../../src/edicao4.json', 'w'), ensure_ascii=False, indent=0)
# 1) o original é 4K HEVC: baixa uma vez pra 1080x1920 (evita estourar a memória), 2) corta e junta
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', F, '-vf', 'fps=30,scale=1080:1920:flags=lanczos', '-c:v', 'libx264', '-preset', 'fast', '-crf', '14', '-pix_fmt', 'yuv420p', '-c:a', 'pcm_s16le', '-ar', '48000', 'meio.mov'], check=True)
n = len(cortes)
fc = ''.join(f"[0:v]trim={c['src']}:{c['src']+c['dur']},setpts=PTS-STARTPTS[v{i}];[0:a]atrim={c['src']}:{c['src']+c['dur']},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st={c['dur']-0.02:.3f}:d=0.02[a{i}];" for i, c in enumerate(cortes))
fc += ''.join(f'[v{i}][a{i}]' for i in range(n)) + f'concat=n={n}:v=1:a=1[vv][aa];[vv]eq=contrast=1.05:saturation=1.06:gamma=0.98,unsharp=5:5:0.5:5:5:0.0[vf]'
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'meio.mov', '-filter_complex', fc, '-map', '[vf]', '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '../../public/edicao4/base.mp4', '-map', '[aa]', '-ar', '48000', '../../public/edicao4/voz.wav'], check=True)
print(round(t, 2), 's', n, 'cortes')
