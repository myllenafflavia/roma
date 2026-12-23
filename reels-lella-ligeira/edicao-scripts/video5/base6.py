# Uso: python3 base6.py <video.mov>  -> ../../public/edicao5/base.mp4 (1080x1920, 30 fps) e ../../src/edicao5.json
import json, subprocess, sys
F = sys.argv[1]
# trechos do original (s): chegada, escrevendo, olhando pra cima, escrevendo de novo
CORTES = [(9.2, 12.2), (13.3, 16.3), (16.7, 19.1), (19.8, 23.2)]
t, out = 0.0, []
for a, b in CORTES: out.append({'src': a, 'dur': round(b - a, 3), 'ini': round(t, 3)}); t += b - a
json.dump({'cortes': out, 'duracao': round(t, 3)}, open('../../src/edicao5.json', 'w'), indent=0)
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', F, '-an', '-vf', 'fps=30,scale=1080:1920:flags=lanczos', '-c:v', 'libx264', '-preset', 'fast', '-crf', '14', '-pix_fmt', 'yuv420p', 'meio.mp4'], check=True)
n = len(CORTES)
fc = ''.join(f"[0:v]trim={a}:{b},setpts=PTS-STARTPTS[v{i}];" for i, (a, b) in enumerate(CORTES))
fc += ''.join(f'[v{i}]' for i in range(n)) + f'concat=n={n}:v=1:a=0[vv];[vv]eq=contrast=1.04:saturation=1.08:gamma=0.97,unsharp=5:5:0.5:5:5:0.0[vf]'
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', 'meio.mp4', '-filter_complex', fc, '-map', '[vf]', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '../../public/edicao5/base.mp4'], check=True)
print(round(t, 2), 's')
