import json, subprocess, numpy as np, cv2, onnxruntime as ort, time, os
E = json.load(open('edicao.json'))
so = ort.SessionOptions(); so.intra_op_num_threads = 1; cv2.setNumThreads(1)
sess = ort.InferenceSession('modnet.onnx', so, providers=['CPUExecutionProvider']); inp = sess.get_inputs()[0].name
W, H, SW, SH = 1080, 1920, 1280, 720
CW = 405  # largura do recorte 9:16 em 720 de altura
x = np.arange(256) / 255.0
s = 0.5 + (x - 0.5) * 1.08; s = 0.03 + s * 0.95
LUT = (np.stack([np.clip(s * 0.98 + 0.01, 0, 1), np.clip(s, 0, 1), np.clip(s * 1.03, 0, 1)], -1) * 255).astype(np.uint8)[None]
yy, xx = np.mgrid[0:H, 0:W]
VIG8 = np.repeat((np.clip(1 - 0.26 * (((xx - 540) / 700) ** 2 + ((yy - 860) / 1150) ** 2), 0.6, 1) * 255).astype(np.uint8)[..., None], 3, 2)
def centro(img):
    xin = cv2.resize(img, (512, 288))[:, :, ::-1].astype(np.float32) / 127.5 - 1
    m = sess.run(None, {inp: xin.transpose(2, 0, 1)[None]})[0][0, 0]
    col = (m[:160] > 0.5).sum(0).astype(np.float32)  # metade de cima: rosto e tronco
    if col.sum() < 50: return None
    return float((col * np.arange(512)).sum() / col.sum()) * SW / 512
def corte(arg):
    k, c = arg
    alvo = round((c['ini'] + c['dur']) * 30) - round(c['ini'] * 30)
    dec = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-ss', str(c['src']), '-i', E['arquivos'][c['arq']], '-vf', 'fps=30',
                            '-frames:v', str(alvo), '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], stdout=subprocess.PIPE)
    fr = []
    while len(fr) < alvo:
        buf = dec.stdout.read(SW * SH * 3)
        if len(buf) < SW * SH * 3: break
        fr.append(np.frombuffer(buf, np.uint8).reshape(SH, SW, 3))
    dec.kill(); dec.wait()
    while len(fr) < alvo: fr.append(fr[-1])
    cs = [centro(f) if i % 3 == 0 else None for i, f in enumerate(fr)]
    idx = [i for i, v in enumerate(cs) if v is not None]
    cx = np.interp(np.arange(len(fr)), idx, [cs[i] for i in idx]) if idx else np.full(len(fr), SW / 2)
    cx = cv2.GaussianBlur(cx.reshape(-1, 1).astype(np.float32), (1, 0), 6).ravel() if len(cx) > 3 else cx
    enc = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '30', '-i', '-',
                            '-c:v', 'libx264', '-preset', 'fast', '-crf', '16', '-threads', '1', '-pix_fmt', 'yuv420p', f'parts/{k:02}.mp4'], stdin=subprocess.PIPE)
    for f, c0 in zip(fr, cx):
        x0 = int(np.clip(c0 - CW / 2, 0, SW - CW))
        big = cv2.LUT(cv2.resize(f[:, x0:x0 + CW], (W, H), interpolation=cv2.INTER_LANCZOS4), LUT)
        out = cv2.addWeighted(big, 1.5, cv2.GaussianBlur(big, (0, 0), 2.2), -0.5, 0)
        enc.stdin.write(cv2.multiply(out, VIG8, scale=1 / 255).tobytes())
    enc.stdin.close(); enc.wait()
    return alvo
if __name__ == '__main__':
    from multiprocessing import Pool
    t0 = time.time()
    with Pool(os.cpu_count()) as pool: ns = pool.map(corte, list(enumerate(E['cortes'])), chunksize=1)
    open('parts/lista.txt', 'w').write(''.join(f"file '{k:02}.mp4'\n" for k in range(len(ns))))
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'concat', '-i', 'parts/lista.txt', '-c', 'copy', 'base.mp4'], check=True)
    print(sum(ns), 'quadros; esperado', round(E['duracao'] * 30), round(time.time() - t0), 's')
