# Uso: python3 -I reenquadrar.py <original_4k.MOV> <base_cortada.mp4> <edicao.json> <saida_dir> [zoom=1.25]
# Centraliza a pessoa em cada corte. Detecta o rosto (YuNet, em face_yunet.onnx) nos quadros de cada corte e
# refaz o corte A PARTIR DO ORIGINAL 4K com um recorte centrado no rosto (nitido, sem esticar o 1080p).
# Gera <saida_dir>/base.mp4 (1080x1920, 30 fps, sem audio) e <saida_dir>/voz.wav. Os tempos do edicao.json nao mudam.
import json, os, subprocess, sys
import cv2, numpy as np
F, BASE, ED, OUT = sys.argv[1:5]; ZOOM = float(sys.argv[5]) if len(sys.argv) > 5 else 1.25
E = json.load(open(ED, encoding='utf-8'))
det = cv2.FaceDetectorYN.create(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'face_yunet.onnx'), '', (1080, 1920), 0.6)
cap = cv2.VideoCapture(BASE)
info = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height:stream_side_data=rotation', '-of', 'json', F], capture_output=True, text=True).stdout)['streams'][0]
rot = abs(float(next((d['rotation'] for d in info.get('side_data_list', []) if 'rotation' in d), 0)))
W0, H0 = (info['height'], info['width']) if rot == 90 else (info['width'], info['height'])   # tamanho depois de girar
os.makedirs(f'{OUT}/parts', exist_ok=True)
fxs = []
for k, c in enumerate(E['cortes']):
    xs = []
    for dt in np.arange(0.1, c['dur'] - 0.05, 0.2):
        cap.set(cv2.CAP_PROP_POS_FRAMES, int((c['ini'] + dt) * 30)); ok, fr = cap.read()
        if not ok: continue
        _, r = det.detect(fr)
        if r is not None and len(r):
            b = max(r, key=lambda q: q[2] * q[3]); xs.append((b[0] + b[2] / 2) / 1080)
    fx = float(np.median(xs)) if xs else 0.5; fxs.append(round(fx, 3))
    w = W0 / ZOOM; h = H0 / ZOOM
    x = min(max(fx * W0 - w / 2, 0), W0 - w); y = (H0 - h) * 0.2   # recorte mais alto: sobra espaco acima da cabeca para os textos
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-ss', str(c['src']), '-i', F, '-frames:v', str(c['n']),
                    '-vf', f'crop={w:.0f}:{h:.0f}:{x:.0f}:{y:.0f},fps=30,scale=1080:1920:flags=lanczos,eq=contrast=1.04:saturation=1.06,unsharp=5:5:0.5:5:5:0.0',
                    '-af', f"aresample=48000,afade=t=in:d=0.01,afade=t=out:st={c['dur'] - 0.02:.3f}:d=0.02,atrim=0:{c['dur']}",
                    '-c:v', 'libx264', '-preset', 'fast', '-crf', '17', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', f'{OUT}/parts/{k:02}.mp4'], check=True)
    print(k, 'rosto em', round(fx, 2), flush=True)
open(f'{OUT}/parts/lista.txt', 'w').write(''.join(f"file '{k:02}.mp4'\n" for k in range(len(E['cortes']))))
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'concat', '-i', f'{OUT}/parts/lista.txt', '-c', 'copy', f'{OUT}/junto.mp4'], check=True)
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', f'{OUT}/junto.mp4', '-an', '-c:v', 'copy', f'{OUT}/base.mp4'], check=True)
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', f'{OUT}/junto.mp4', '-vn', '-af', 'highpass=f=70,loudnorm=I=-15:TP=-1.5', '-ar', '48000', f'{OUT}/voz.wav'], check=True)
print('rostos (x, 0..1):', fxs)
