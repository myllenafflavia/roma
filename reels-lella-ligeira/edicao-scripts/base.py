import json, subprocess, numpy as np, cv2, onnxruntime as ort, time
SRC = '/root/.claude/uploads/b182ccad-4a7f-583e-b1f3-57a5a5955c70/ce798a4d-Roma__2.MP4'
E = json.load(open('edicao.json'))
so = ort.SessionOptions(); so.intra_op_num_threads = 1
cv2.setNumThreads(1)
sess = ort.InferenceSession('modnet.onnx', so, providers=['CPUExecutionProvider']); inp = sess.get_inputs()[0].name
W, H = 1080, 1920
yy, xx = np.mgrid[0:H, 0:W]
VIG = np.clip(1 - 0.30 * (((xx - 540) / 680) ** 2 + ((yy - 860) / 1150) ** 2), 0.55, 1).astype(np.float32)[..., None]
TINT = np.array([0.42, 0.22, 0.70], np.float32)
TINTIMG = np.full((1920, 1080, 3), (TINT * 0.13 * 255).astype(np.uint8), np.uint8)
VIG8 = np.repeat((np.clip(1 - 0.30 * (((np.mgrid[0:1920, 0:1080][1] - 540) / 680) ** 2 + ((np.mgrid[0:1920, 0:1080][0] - 860) / 1150) ** 2), 0.55, 1) * 255).astype(np.uint8)[..., None], 3, 2)
# curva de cor (LUT por canal): contraste suave, sombras levantadas, realces rosados
x = np.arange(256) / 255.0
s = 0.5 + (x - 0.5) * 1.10; s = 0.035 + s * 0.95
lut = np.stack([np.clip(s * 0.97 + 0.02, 0, 1), np.clip(s * 0.99, 0, 1), np.clip(s * 1.03, 0, 1)], -1)
LUT = (lut * 255).astype(np.uint8)[None]  # 1x256x3
def corte(arg):
    k, c = arg; n = 0
    enc = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '30', '-i', '-',
                        '-c:v', 'libx264', '-preset', 'fast', '-crf', '16', '-threads', '1', '-pix_fmt', 'yuv420p', f'parts/{k:02}.mp4'], stdin=subprocess.PIPE)
    dec = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-ss', str(c['src']), '-t', str(c['dur']), '-i', SRC, '-vf', 'fps=30',
                            '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], stdout=subprocess.PIPE)
    prev = None; w0, h0 = 576, 1024
    while True:
        buf = dec.stdout.read(w0 * h0 * 3)
        if len(buf) < w0 * h0 * 3: break
        img = np.frombuffer(buf, np.uint8).reshape(h0, w0, 3)
        xin = cv2.resize(img, (288, 512))[:, :, ::-1].astype(np.float32) / 127.5 - 1
        m = sess.run(None, {inp: xin.transpose(2, 0, 1)[None]})[0][0, 0]
        m = m if prev is None else 0.6 * m + 0.4 * prev; prev = m
        mm = cv2.resize(np.clip((m - 0.08) / 0.8, 0, 1), (W, H)); mm = cv2.GaussianBlur(mm, (0, 0), 3).astype(np.float32)
        big = cv2.LUT(cv2.resize(img, (W, H), interpolation=cv2.INTER_LANCZOS4), LUT)
        sharp = cv2.addWeighted(big, 1.55, cv2.GaussianBlur(big, (0, 0), 2.0), -0.55, 0)
        small = cv2.resize(big, (270, 480), interpolation=cv2.INTER_AREA)
        bg = cv2.resize(cv2.GaussianBlur(small, (0, 0), 6), (W, H), interpolation=cv2.INTER_LINEAR)
        bg = cv2.addWeighted(bg, 0.80, TINTIMG, 1.0, 0)
        out = cv2.blendLinear(sharp, bg, mm, 1 - mm)
        out = cv2.multiply(out, VIG8, scale=1 / 255)
        enc.stdin.write(out.tobytes()); n += 1
    dec.wait(); enc.stdin.close(); enc.wait()
    return n
if __name__ == '__main__':
    import os
    from multiprocessing import Pool
    os.makedirs('parts', exist_ok=True); t0 = time.time()
    with Pool(os.cpu_count()) as pool:
        ns = pool.map(corte, list(enumerate(E['cortes'])), chunksize=1)
    open('parts/lista.txt', 'w').write(''.join(f"file '{k:02}.mp4'\n" for k in range(len(ns))))
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'concat', '-i', 'parts/lista.txt', '-c', 'copy', 'base.mp4'], check=True)
    print(sum(ns), 'quadros', round(time.time() - t0), 's')
