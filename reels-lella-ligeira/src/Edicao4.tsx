import React from 'react';
import {
  AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, Easing,
} from 'remotion';
import {cor, fonte} from './marca';
import E from './edicao4.json';

const FPS = 30;
const FIM_FALA = E.duracao;
export const DURACAO_EDICAO4 = Math.round((FIM_FALA + 2.4) * FPS);
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
type Palavra = [number, number, string];
const PAL = E.palavras as Palavra[];

// instante (s) da n-ésima ocorrência de uma palavra
const quando = (txt: string, n = 0) => {
  const hits = PAL.filter((p) => p[2].toLowerCase().replace(/[^\p{L}\d-]/gu, '') === txt.toLowerCase());
  return hits[Math.min(n, hits.length - 1)]?.[0] ?? 0;
};
const useT = () => useCurrentFrame() / FPS;
const janela = (t: number, a: number, b: number, fade = 0.25) => interpolate(t, [a - fade, a, b, b + fade], [0, 1, 1, 0], clamp);
const mola = (t: number, a: number, damping = 12) => spring({frame: Math.round((t - a) * FPS), fps: FPS, config: {damping, mass: 0.6}});
const DESTAQUES = new Set(['dinheiro', 'projeto', 'cultural', 'documentário', 'exposição', 'festival', 'oficina', 'bairro', 'livro', 'guardado', 'ideias', 'oportunidade', 'comentários', 'ideia']);
const limpa = (s: string) => s.toLowerCase().replace(/[^\p{L}\d]/gu, '');

/* ---------- vídeo: zoom diferente a cada corte, punch-in na entrada e pulso nas palavras-chave ---------- */
const NIVEIS = [1.0, 1.08, 1.03, 1.12, 1.02, 1.07];
const Base: React.FC = () => {
  const t = useT();
  const i = Math.max(0, E.cortes.findIndex((c, k) => t >= c.ini && (k === E.cortes.length - 1 || t < E.cortes[k + 1].ini)));
  const c = E.cortes[i];
  const dt = t - c.ini;
  const p = Math.min(1, dt / c.dur);
  const entrada = i === 0 ? 0 : interpolate(dt, [0, 0.2], [0.1, 0], {...clamp, easing: Easing.out(Easing.cubic)});
  const kw = PAL.filter((w) => DESTAQUES.has(limpa(w[2])) && w[0] <= t && t - w[0] < 0.35).pop();
  const pulso = kw ? Math.sin(((t - kw[0]) / 0.35) * Math.PI) * 0.03 : 0;
  const escala = NIVEIS[i % NIVEIS.length] + entrada + pulso + p * 0.035;
  const flash = i % 4 === 3 ? interpolate(dt, [0, 0.08], [0.28, 0], clamp) : 0;
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: cor.vinho}}>
      <OffthreadVideo src={staticFile('edicao4/base.mp4')} muted style={{width: 1080, height: 1920, transform: `scale(${escala})`, transformOrigin: '50% 25%'}} />
      <AbsoluteFill style={{background: cor.branco, opacity: flash}} />
    </AbsoluteFill>
  );
};

/* ---------- grão de filme ---------- */
const Grao: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{mixBlendMode: 'overlay', opacity: 0.22, pointerEvents: 'none'}}>
      <svg width={1080} height={1920}>
        <filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={f % 12} /><feColorMatrix type="saturate" values="0" /></filter>
        <rect width="100%" height="100%" filter="url(#g)" />
      </svg>
    </AbsoluteFill>
  );
};


const Pilula: React.FC<{bg: string; fg: string; size?: number; style?: React.CSSProperties; children: React.ReactNode}> = ({bg, fg, size = 40, style, children}) => (
  <div style={{display: 'inline-flex', alignItems: 'center', gap: size * 0.35, background: bg, color: fg, borderRadius: 999,
    padding: `${size * 0.32}px ${size * 0.75}px`, fontSize: size, fontWeight: 800, lineHeight: 1.1, fontFamily: fonte, ...style}}>{children}</div>
);


/* ---------- legendas palavra por palavra ---------- */
// blocos de até 3 palavras, quebrando na pontuação
const BLOCOS: Palavra[][] = (() => {
  const out: Palavra[][] = []; let cur: Palavra[] = [];
  PAL.forEach((p, i) => {
    cur.push(p);
    const prox = PAL[i + 1];
    if (prox && prox[2].includes('@') && cur.length) { out.push(cur); cur = []; return; }
    if (cur.length >= 3 || p[2].includes('@') || /[.,!?…]$/.test(p[2]) || !prox || prox[0] - p[1] > 0.5) { out.push(cur); cur = []; }
  });
  return out;
})();

const Legendas: React.FC = () => {
  const t = useT();
  const bloco = BLOCOS.find((b, i) => t >= b[0][0] - 0.05 && t < (BLOCOS[i + 1]?.[0][0] ?? b[b.length - 1][1] + 0.4) - 0.05 && t < b[b.length - 1][1] + 0.6);
  if (!bloco || t > FIM_FALA) return null;
  return (
    <div style={{position: 'absolute', left: 70, right: 150, top: 1400, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '6px 14px'}}>
      {bloco.map(([a, b, txt], i) => {
        if (t < a - 0.03) return <span key={i} style={{visibility: 'hidden', fontSize: 70, fontWeight: 900, fontFamily: fonte}}>{txt}</span>;
        const ativo = t >= a - 0.03 && t < b + 0.05;
        const pop = spring({frame: Math.round((t - a) * FPS) + 1, fps: FPS, config: {damping: 10, mass: 0.4}});
        const forte = DESTAQUES.has(limpa(txt));
        return (
          <span key={i} style={{fontFamily: fonte, fontSize: txt.length > 14 ? Math.min(70, Math.floor(1250 / txt.length)) : forte ? 78 : 70, whiteSpace: 'nowrap', fontWeight: 900, lineHeight: 1.15, letterSpacing: '-0.01em',
            color: cor.branco, padding: '0 14px', borderRadius: 14, background: ativo ? (forte ? cor.rosa : 'rgba(88,31,51,.88)') : 'transparent',
            fontStyle: forte ? 'italic' : 'normal', transform: `scale(${0.7 + pop * 0.3}) translateY(${(1 - pop) * 16}px)`,
            textShadow: ativo ? 'none' : '0 3px 0 rgba(42,13,24,.55), 0 0 24px rgba(42,13,24,.6)', display: 'inline-block'}}>
            {txt.replace(/^-/, '')}
          </span>
        );
      })}
    </div>
  );
};


/* ---------- barra de progresso fina no topo ---------- */
const Progresso: React.FC = () => {
  const t = useT();
  return (
    <div style={{position: 'absolute', left: 80, right: 80, top: 236, height: 8, borderRadius: 99, background: 'rgba(255,255,255,.35)'}}>
      <div style={{width: `${Math.min(1, t / FIM_FALA) * 100}%`, height: '100%', borderRadius: 99, background: cor.branco}} />
    </div>
  );
};

/* ---------- ideias que vão se empilhando ---------- */
const IDEIAS: [string, string, number][] = [
  ['1', 'Documentário', quando('documentário')],
  ['2', 'Exposição', quando('exposição')],
  ['3', 'Festival', quando('festival')],
  ['4', 'Oficina no bairro', quando('oficina')],
  ['5', 'Livro guardado', quando('livro')],
];
const Ideias: React.FC = () => {
  const t = useT();
  const fimTudo = quando('comentários') - 0.9;
  return (
    <>
      {IDEIAS.map(([n, txt, a], i) => {
        const fim = i < IDEIAS.length - 1 ? IDEIAS[i + 1][2] - 0.05 : fimTudo;
        if (t < a - 0.05 || t > fim + 0.2) return null;
        const m = mola(t, a - 0.05, 10);
        const sai = interpolate(t, [fim, fim + 0.18], [1, 0], clamp);
        return (
          <div key={i} style={{position: 'absolute', left: 0, right: 0, top: 292, display: 'flex', justifyContent: 'center', opacity: sai, transform: `scale(${m}) rotate(${(i % 2 ? 1 : -1) * 2}deg)`}}>
            <Pilula bg={i % 2 ? cor.rosa : cor.branco} fg={i % 2 ? cor.branco : cor.vinho} size={52} style={{boxShadow: '0 14px 36px rgba(42,13,24,.4)', fontWeight: 900}}>
              <span style={{width: 56, height: 56, borderRadius: 99, background: i % 2 ? cor.branco : cor.rosa, color: i % 2 ? cor.rosa : cor.branco, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 34}}>{n}</span>
              {txt}
            </Pilula>
          </div>
        );
      })}
    </>
  );
};

/* ---------- chamada pros comentários (no alto, longe do rosto) ---------- */
const Comentarios: React.FC = () => {
  const t = useT();
  const a = quando('comentários') - 0.6;
  const m = mola(t, a, 11);
  const toque = interpolate(t, [quando('comentários') + 0.1, quando('comentários') + 0.45], [0, 1], clamp);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 292, display: 'flex', justifyContent: 'center', opacity: janela(t, a, FIM_FALA + 0.1, 0.2), transform: `scale(${m})`}}>
      <div style={{position: 'relative', display: 'inline-flex'}}>
        <Pilula bg={cor.rosa} fg={cor.branco} size={46} style={{fontWeight: 900, boxShadow: '0 16px 40px rgba(42,13,24,.4)'}}>
          <svg width={46} height={46} viewBox="0 0 24 24" fill="none" stroke={cor.branco} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
          </svg>
          Conta nos comentários
        </Pilula>
        <div style={{position: 'absolute', right: 50, top: 12, width: 70, height: 70, borderRadius: 999, background: cor.vinho,
          opacity: toque > 0 && toque < 1 ? 0.35 : 0, transform: `scale(${0.4 + toque * 1.3})`}} />
      </div>
    </div>
  );
};

const Final: React.FC = () => {
  const t = useT();
  const a = FIM_FALA + 0.05;
  const m = mola(t, a + 0.15, 13);
  const op = interpolate(t, [a, a + 0.35], [0, 1], clamp);
  if (t < a) return null;
  return (
    <AbsoluteFill style={{background: cor.vinho, opacity: op, fontFamily: fonte}}>
      <Img src={staticFile('img/sementes-branco.png')} style={{position: 'absolute', width: 900, right: -300, top: 1050, opacity: 0.15, transform: `rotate(${t * 6}deg)`}} />
      <div style={{position: 'absolute', left: 140, right: 140, top: 560, background: cor.branco, borderRadius: 12, padding: '60px 50px', transform: `scale(${0.85 + m * 0.15})`, textAlign: 'center'}}>
        <Img src={staticFile('img/logo-rosa.svg')} style={{width: 460}} />
        <div style={{marginTop: 34, fontSize: 64, fontWeight: 900, color: cor.rosa, lineHeight: 1.08, letterSpacing: '-0.02em'}}>Qual projeto você realizaria?</div>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1300, textAlign: 'center', color: cor.branco, fontSize: 40, fontWeight: 800, opacity: m}}>
        Conta sua ideia nos comentários
      </div>
    </AbsoluteFill>
  );
};

const SFX: [number, string, number][] = (() => {
  const l: [number, string, number][] = [];
  E.cortes.slice(1).forEach((c, k) => l.push([c.ini - 0.04, k % 3 === 2 ? 'clique' : 'swoosh', k % 3 === 2 ? 0.35 : 0.22]));
  l.push([0.15, 'pop', 0.35]);
  IDEIAS.forEach(([, , a]) => l.push([a - 0.05, 'pop', 0.4]));
  l.push([quando('ideias') , 'sino', 0.3]);
  l.push([quando('comentários') - 0.7, 'bolha', 0.4], [quando('comentários') + 0.1, 'clique', 0.45]);
  l.push([FIM_FALA + 0.05, 'fecho', 0.45]);
  return l;
})();

export const Edicao4: React.FC = () => (
  <AbsoluteFill style={{background: cor.vinho}}>
    <Base />
    <Grao />
    <Progresso />
    <Ideias />
    <Comentarios />
    <Legendas />
    <Final />
    <Audio src={staticFile('edicao4/voz.wav')} />
    {SFX.map(([tt, nome, vol], k) => (
      <Sequence key={k} from={Math.max(0, Math.round(tt * FPS))} durationInFrames={60}>
        <Audio src={staticFile(`sfx/${nome}.wav`)} volume={vol} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
