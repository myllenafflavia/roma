# Uso: python3 -I montar_rapido.py <base_cortada.mp4> <edicao.json> <voz.wav> <saida.mp4> [--cartao "Frase final"]
# Caminho RAPIDO, so com ffmpeg (sem Remotion): zoom por corte, legendas palavra a palavra,
# efeitos sonoros nas trocas e cartao final. Um video de 40 s sai em cerca de 1 minuto.
# base_cortada.mp4: 1080x1920, 30 fps, ja com os cortes. edicao.json: {"cortes":[{ini,dur}], "palavras":[[ini,fim,txt]], "duracao":s}
import json, os, subprocess, sys
RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
PUB = os.path.join(RAIZ, 'reels-lella-ligeira', 'public')
base, ed, voz, saida = sys.argv[1:5]
frase = sys.argv[sys.argv.index('--cartao') + 1] if '--cartao' in sys.argv else 'Segue a Romã Atômica'
E = json.load(open(ed, encoding='utf-8')); C, P, D = E['cortes'], E['palavras'], E['duracao']
FIM_CARTAO = 3.0; TOT = D + FIM_CARTAO
NIVEIS = [1.0, 1.08, 1.03, 1.12, 1.02, 1.07]
FORTES = set(w.lower().strip('.,!?') for w in (sys.argv[sys.argv.index('--fortes') + 1].split(',') if '--fortes' in sys.argv else []))
work = os.path.join(os.path.dirname(os.path.abspath(saida)), '_rapido'); os.makedirs(work, exist_ok=True)

# 1) legendas ASS: blocos de ate 3 palavras, palavra ativa em rosa claro
def t(x): h = int(x // 3600); m = int(x % 3600 // 60); s = x % 60; return f'{h}:{m:02}:{s:05.2f}'
blocos, cur = [], []
for i, p in enumerate(P):
    cur.append(p); prox = P[i + 1] if i + 1 < len(P) else None
    if len(cur) >= 3 or p[2][-1:] in '.,!?…' or prox is None or prox[0] - p[1] > 0.5: blocos.append(cur); cur = []
ass = ['[Script Info]', 'ScriptType: v4.00+', 'PlayResX: 1080', 'PlayResY: 1920', 'WrapStyle: 2', '',
       '[V4+ Styles]', 'Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding',
       'Style: L,Montserrat Black,74,&H00FFFFFF,&H00FFFFFF,&H00331F58,&H80000000,0,0,0,0,100,100,0,0,1,7,3,8,60,150,0,1', '',
       '[Events]', 'Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text']
for b in blocos:
    for k, w in enumerate(b):
        ini = w[0]; fim = b[k + 1][0] if k + 1 < len(b) else min(w[1] + 0.35, D)
        txt = ''.join((r'{\c&HC3A6EB&}' + x[2] + r'{\c&HFFFFFF&}' if j == k else x[2]) + ' ' for j, x in enumerate(b)).strip()
        forte = w[2].lower().strip('.,!?') in FORTES
        ass.append(f'Dialogue: 0,{t(ini)},{t(fim)},L,,0,0,0,,{{\\an8\\pos(540,1400)}}{{\\fscx{110 if forte else 100}\\fscy{110 if forte else 100}}}{txt}')
open(f'{work}/leg.ass', 'w', encoding='utf-8').write('\n'.join(ass))

# 2) cartao final (imagem) com PIL
from PIL import Image, ImageDraw, ImageFont
card = Image.new('RGB', (1080, 1920), '#581f33'); d = ImageDraw.Draw(card)
d.rounded_rectangle((130, 560, 950, 1180), 14, fill='white')
romã = Image.open(f'{PUB}/img/roma-solida-rosa.png').convert('RGBA'); romã.thumbnail((300, 300)); card.paste(romã, (390, 620), romã)
f1 = ImageFont.truetype(f'{PUB}/fonts/Montserrat-Black.ttf', 64); f2 = ImageFont.truetype(f'{PUB}/fonts/Montserrat-ExtraBold.ttf', 40)
d.text((540, 1010), 'Romã Atômica', font=f1, fill='#b7336a', anchor='mm'); d.text((540, 1330), frase, font=f2, fill='white', anchor='mm')
card.save(f'{work}/cartao.png')

# 3) video: zoom por corte -> concat -> legendas -> barra -> cartao no fim
fc, ns = [], len(C)
for i, c in enumerate(C):
    z = NIVEIS[i % len(NIVEIS)]; W_ = round(1080 * z / 2) * 2; H_ = round(1920 * z / 2) * 2
    fc.append(f"[0:v]trim=start={c['ini']}:duration={c['dur']},setpts=PTS-STARTPTS,scale={W_}:{H_},crop=1080:1920:(iw-1080)/2:(ih-1920)*0.2[v{i}]")
fc.append(''.join(f'[v{i}]' for i in range(ns)) + f'concat=n={ns}:v=1:a=0[cut]')
fc.append(f"[cut]ass={work}/leg.ass:fontsdir={PUB}/fonts[fala]")
fc.append(f"[1:v]scale=1080:1920,format=yuv420p,fade=t=in:st=0:d=0.3[cartao]")
fc.append(f"[fala][cartao]concat=n=2:v=1:a=0[v]")
# audio: voz + swoosh/clique nas trocas + fecho no cartao
sfx = [(c['ini'] - 0.04, 'clique' if k % 3 == 2 else 'swoosh', 0.3 if k % 3 == 2 else 0.2) for k, c in enumerate(C[1:])] + [(D + 0.05, 'fecho', 0.45)]
ins = ['-i', base, '-loop', '1', '-t', f'{FIM_CARTAO}', '-framerate', '30', '-i', f'{work}/cartao.png', '-i', voz]
for k, (tt, nome, vol) in enumerate(sfx): ins += ['-i', f'{PUB}/sfx/{nome}.wav']
am = ['[2:a]apad=pad_dur=5[voz]']
for k, (tt, nome, vol) in enumerate(sfx): am.append(f'[{k + 3}:a]volume={vol},adelay={int(max(0, tt) * 1000)}|{int(max(0, tt) * 1000)}[s{k}]')
am.append('[voz]' + ''.join(f'[s{k}]' for k in range(len(sfx))) + f'amix=inputs={len(sfx) + 1}:normalize=0,atrim=0:{TOT},alimiter=limit=0.95[a]')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-stats', *ins, '-filter_complex', ';'.join(fc + am), '-map', '[v]', '-map', '[a]',
                '-t', f'{TOT}', '-r', '30', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', saida], check=True)
print('pronto:', saida, f'({TOT:.1f} s)')
