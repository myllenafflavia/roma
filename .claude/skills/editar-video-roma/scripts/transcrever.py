# Uso: python3 -I transcrever.py <video> <saida.json>
# Transcreve com faster-whisper e grava [[inicio, fim, palavra], ...].
# O audio e decodificado pelo ffmpeg e passado como array: transcribe(caminho) falha com o pacote av 19.
import json, subprocess, sys
import numpy as np
from faster_whisper import WhisperModel
video, saida = sys.argv[1], sys.argv[2]
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', video, '-vn', '-ac', '1', '-ar', '16000',
                      '-af', 'highpass=f=80,loudnorm=I=-16', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
audio = np.frombuffer(raw, dtype=np.float32)
seg, _ = WhisperModel('small', compute_type='int8').transcribe(audio, language='pt', word_timestamps=True)
palavras = []
for s in seg:
    print(f'{s.start:6.1f}-{s.end:6.1f} {s.text}')
    palavras += [[round(w.start, 3), round(w.end, 3), w.word.strip()] for w in s.words]
json.dump(palavras, open(saida, 'w'), ensure_ascii=False)
print(len(palavras), 'palavras')
