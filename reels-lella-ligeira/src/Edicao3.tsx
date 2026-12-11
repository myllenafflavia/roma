import React from 'react';
import {
  AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig, Easing,
} from 'remotion';
import {cor, fonte} from './marca';
import E from './edicao3.json';

// Preencha com o e-mail que deve aparecer na tela. Vazio = aparece um aviso de "e-mail pendente".
const EMAIL = 'romaatomica@gmail.com';

const FPS = 30;
const FIM_FALA = E.duracao;
export const DURACAO_EDICAO3 = Math.round((FIM_FALA + 2.4) * FPS);
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = Easing.bezier(0.33, 0, 0.2, 1);
type Palavra = [number, number, string];
const PAL = E.palavras as Palavra[];

// instante (s) da n-ésima ocorrência de uma palavra
const quando = (txt: string, n = 0) => {
  const hits = PAL.filter((p) => p[2].toLowerCase().replace(/[^\p{L}\d-]/gu, '') === txt.toLowerCase());
  return hits[Math.min(n, hits.length - 1)]?.[0] ?? 0;
};

const useT = () => useCurrentFrame() / FPS;
const janela = (t: number, a: number, b: number, fade = 0.25) =>
  interpolate(t, [a - fade, a, b, b + fade], [0, 1, 1, 0], clamp);
const mola = (t: number, a: number, damping = 12) => spring({frame: Math.round((t - a) * FPS), fps: FPS, config: {damping, mass: 0.6}});

const DESTAQUES = new Set(['primeira', 'escola', 'família', 'crianças', 'paulo', 'diadema', 'franco', 'rocha', 'professora', 'mulher', 'esporte', 'sonhos', 'encontro', 'equipe', 'atrizes', 'dramaturgia', 'técnicos', 'luz', 'som', 'gratuito', 'ponte', 'maravilhoso', 'e-mail', 'teatro', 'grid', 'pista', 'protótipos', 'reaproveitados', 'viajar', 'estrada', 'popular', 'gratuita', 'largada', 'pilota', 'real', 'bolso', 'patrocínio', 'formulário', 'bio', 'proposta', 'incentivo', 'fiscal', 'bora', 'brasileira', 'paloma', 'fórmula', '1', 'lella', 'ligeira', 'lombardi', 'romã', 'atômica', 'palco', 'bicicleta', 'plateia', 'gratuitas', 'escolas',
  'teatros', 'cultura', 'apresenta', 'parceria', 'apoiar', 'corrida', 'pilotos', 'prêmio', 'história']);
const limpa = (s: string) => s.toLowerCase().replace(/[^\p{L}\d]/gu, '');

/* ---------- vídeo: zoom diferente a cada corte, punch-in na entrada e pulso nas palavras-chave ---------- */
const NIVEIS = [1.0, 1.09, 1.04, 1.13, 1.02, 1.07];
const Base: React.FC = () => {
  const t = useT();
  const i = Math.max(0, E.cortes.findIndex((c, k) => t >= c.ini && (k === E.cortes.length - 1 || t < E.cortes[k + 1].ini)));
  const c = E.cortes[i];
  const dt = t - c.ini;
  const p = Math.min(1, dt / c.dur);
  const alvo = NIVEIS[i % NIVEIS.length];
  const entrada = i === 0 ? 0 : interpolate(dt, [0, 0.2], [0.12, 0], {...clamp, easing: Easing.out(Easing.cubic)});
  // pulso curto quando entra uma palavra de destaque
  const kw = PAL.filter((w) => DESTAQUES.has(limpa(w[2])) && w[0] <= t && t - w[0] < 0.35).pop();
  const pulso = kw ? Math.sin(((t - kw[0]) / 0.35) * Math.PI) * 0.035 : 0;
  const escala = alvo + entrada + pulso + p * 0.04;
  const dx = (i % 2 ? 1 : -1) * 18 * p;
  const rot = i === 0 ? 0 : interpolate(dt, [0, 0.2], [(i % 2 ? 1.2 : -1.2), 0], clamp);
  const flash = i % 4 === 3 ? interpolate(dt, [0, 0.08], [0.3, 0], clamp) : 0;
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: cor.vinho}}>
      <OffthreadVideo src={staticFile('edicao3/base.mp4')} muted
        style={{width: 1080, height: 1920, transform: `scale(${escala}) translateX(${dx}px) rotate(${rot}deg)`, transformOrigin: '50% 22%'}} />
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

/* ---------- HUD de corrida: progresso do vídeo como uma volta ---------- */
const CarroMini: React.FC<{c?: string}> = ({c = cor.branco}) => (
  <svg width={70} height={26} viewBox="0 0 520 190">
    <rect x={18} y={22} width={92} height={18} rx={4} fill={c} />
    <path d="M40 120 L58 84 L190 78 L232 52 L284 50 L300 78 L440 98 L506 120 L506 134 L40 134 Z" fill={c} />
    <circle cx={110} cy={136} r={52} fill={cor.vinho} stroke={c} strokeWidth={14} />
    <circle cx={430} cy={146} r={40} fill={cor.vinho} stroke={c} strokeWidth={14} />
  </svg>
);
const HUD: React.FC = () => {
  const t = useT();
  const p = Math.min(1, t / FIM_FALA);
  const volta = Math.min(5, 1 + Math.floor(p * 5));
  const op = interpolate(t, [0.2, 0.6, FIM_FALA, FIM_FALA + 0.4], [0, 1, 1, 0], clamp);
  return (
    <div style={{position: 'absolute', left: 80, right: 160, top: 236, opacity: op, fontFamily: fonte, color: cor.branco}}>
      <div style={{display: 'flex', justifyContent: 'space-between', fontSize: 22, fontWeight: 800, letterSpacing: '0.12em',
        textShadow: '0 2px 10px rgba(0,0,0,.35)'}}>
        <span>LELLA LIGEIRA</span><span>VOLTA {volta}/5</span>
      </div>
      <div style={{position: 'relative', height: 6, marginTop: 12, background: 'rgba(255,255,255,.35)', borderRadius: 9}}>
        <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: `${p * 100}%`, background: cor.rosa, borderRadius: 9}} />
        <div style={{position: 'absolute', right: -6, top: -9, width: 24, height: 24,
          background: `repeating-conic-gradient(${cor.branco} 0 25%, #111 0 50%) 0 0 / 12px 12px`, borderRadius: 3}} />
        <div style={{position: 'absolute', left: `calc(${p * 100}% - 35px)`, top: -24}}><CarroMini /></div>
      </div>
    </div>
  );
};

/* ---------- elementos de cena ---------- */
const Pilula: React.FC<{bg: string; fg: string; size?: number; style?: React.CSSProperties; children: React.ReactNode}> = ({bg, fg, size = 40, style, children}) => (
  <div style={{display: 'inline-flex', alignItems: 'center', gap: size * 0.35, background: bg, color: fg, borderRadius: 999,
    padding: `${size * 0.32}px ${size * 0.75}px`, fontSize: size, fontWeight: 800, lineHeight: 1.1, fontFamily: fonte, ...style}}>{children}</div>
);

const Semaforo: React.FC = () => {
  const t = useT();
  const tf = quando('fórmula', 0);
  const acesas = Math.floor(interpolate(t, [0.4, tf - 0.4], [0, 5.99], clamp));
  const apagou = t >= tf;
  const op = janela(t, 0.25, tf + 0.5, 0.3);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 1110, display: 'flex', justifyContent: 'center', opacity: op}}>
      <div style={{display: 'flex', gap: 16, padding: '18px 24px', background: 'rgba(42,13,24,.85)', borderRadius: 20, backdropFilter: 'blur(6px)'}}>
        {Array.from({length: 5}).map((_, i) => (
          <div key={i} style={{width: 74, height: 74, borderRadius: 999, background: !apagou && i < acesas ? '#ff3b4e' : '#3d1523',
            boxShadow: !apagou && i < acesas ? '0 0 30px #ff3b4e' : 'none'}} />
        ))}
      </div>
    </div>
  );
};

const AdesivoF1: React.FC<{em: number; ate: number; top: number}> = ({em, ate, top}) => {
  const t = useT();
  const m = mola(t, em, 9);
  const op = janela(t, em, ate, 0.2);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top, display: 'flex', justifyContent: 'center', opacity: op}}>
      <div style={{position: 'relative', transform: `translateX(${(1 - m) * -700}px) skewX(-10deg) rotate(-4deg)`}}>
        {[0, 1, 2].map((k) => (
          <div key={k} style={{position: 'absolute', left: -150 - k * 30, top: 30 + k * 30, width: 120, height: 8, background: cor.branco, borderRadius: 9, opacity: (1 - m) + 0.3}} />
        ))}
        <Pilula bg={cor.rosa} fg={cor.branco} size={88} style={{fontWeight: 900, fontStyle: 'italic', boxShadow: '0 16px 40px rgba(88,31,51,.45)'}}>
          FÓRMULA 1
        </Pilula>
      </div>
    </div>
  );
};

const CartaoRoma: React.FC = () => {
  const t = useT();
  const a = quando('paloma'), b = quando('elenco') + 0.6;
  const m = mola(t, a - 0.1, 13);
  return (
    <div style={{position: 'absolute', left: 80, top: 1150, opacity: janela(t, a - 0.1, b, 0.25), transform: `translateX(${(1 - m) * -500}px)`}}>
      <div style={{background: cor.branco, borderRadius: 12, padding: '22px 30px', display: 'flex', alignItems: 'center', gap: 24,
        boxShadow: '0 16px 40px rgba(42,13,24,.35)'}}>
        <Img src={staticFile('img/logo-rosa.svg')} style={{width: 190}} />
        <div style={{fontFamily: fonte, color: cor.vinho, borderLeft: `3px solid ${cor.malva}`, paddingLeft: 24}}>
          <div style={{fontSize: 22, fontWeight: 700, letterSpacing: '0.1em', color: cor.ameixa}}>ELENCO</div>
          <div style={{fontSize: 38, fontWeight: 900, fontStyle: 'italic'}}>Lella Ligeira</div>
        </div>
      </div>
    </div>
  );
};

const CartaoPiloto: React.FC = () => {
  const t = useT();
  const a = quando('pilota') - 0.1, b = quando('fórmula', 1) + 0.9;
  const m = mola(t, a, 13);
  const linhas = interpolate(t, [a + 0.3, a + 0.9], [0, 1], clamp);
  return (
    <div style={{position: 'absolute', left: 80, right: 160, top: 1110, opacity: janela(t, a, b, 0.2), transform: `translateY(${(1 - m) * -80}px)`}}>
      <div style={{display: 'flex', borderRadius: 12, overflow: 'hidden', boxShadow: '0 20px 50px rgba(42,13,24,.45)'}}>
        <div style={{width: 46, background: `repeating-conic-gradient(${cor.branco} 0 25%, #1a0a10 0 50%) 0 0 / 23px 23px`}} />
        <div style={{flex: 1, background: cor.vinho, padding: '24px 30px', fontFamily: fonte, color: cor.branco}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 14}}>
            <div style={{fontSize: 22, fontWeight: 800, letterSpacing: '0.12em', background: cor.rosa, padding: '4px 12px', borderRadius: 6}}>ITA</div>
            <div style={{fontSize: 22, fontWeight: 700, letterSpacing: '0.12em', color: cor.textoSuaveVinho}}>PILOTO · FÓRMULA 1</div>
          </div>
          <div style={{fontSize: 64, fontWeight: 900, fontStyle: 'italic', lineHeight: 1.05, marginTop: 10, letterSpacing: '-0.01em'}}>LELLA LOMBARDI</div>
          <div style={{fontSize: 28, fontWeight: 600, marginTop: 8, opacity: linhas, color: cor.destaqueVinho}}>A única mulher a pontuar na F1</div>
        </div>
      </div>
    </div>
  );
};

// bandeira quadriculada atravessando a tela (transição)
const Quadriculada: React.FC<{em: number}> = ({em}) => {
  const t = useT();
  const p = interpolate(t, [em, em + 0.55], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
  if (p <= 0 || p >= 1) return null;
  return (
    <AbsoluteFill style={{overflow: 'hidden', pointerEvents: 'none'}}>
      <div style={{position: 'absolute', top: -600, left: interpolate(p, [0, 1], [-1400, 1400]), width: 700, height: 3200, transform: 'rotate(18deg)',
        background: `repeating-conic-gradient(${cor.branco} 0 25%, ${cor.vinho} 0 50%) 0 0 / 120px 120px`, boxShadow: '0 0 0 40px rgba(183,51,106,.9)'}} />
    </AbsoluteFill>
  );
};

const Bicicleta: React.FC = () => {
  const t = useT();
  const a = quando('bicicleta') - 0.6, b = quando('pista') + 0.4;
  const p = interpolate(t, [a, b], [0, 1], clamp);
  const giro = t * 600;
  const roda = (cx: number) => (
    <g transform={`translate(${cx} 70) rotate(${giro})`}>
      <circle r={52} fill="none" stroke={cor.branco} strokeWidth={8} />
      {[0, 60, 120].map((g) => <line key={g} x1={-48} x2={48} stroke={cor.branco} strokeWidth={3} transform={`rotate(${g})`} />)}
    </g>
  );
  return (
    <div style={{position: 'absolute', top: 1170, left: interpolate(p, [0, 1], [-340, 1100]), opacity: janela(t, a, b, 0.2)}}>
      <svg width={300} height={130} viewBox="0 0 300 130" style={{overflow: 'visible', filter: 'drop-shadow(0 6px 14px rgba(42,13,24,.5))'}}>
        {roda(60)}{roda(240)}
        <g fill="none" stroke={cor.branco} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round">
          <path d="M60 70 L120 10 L210 10 L240 70 M120 10 L150 70 L210 10 M150 70 L60 70 M110 -8 L140 -8 M210 10 L205 -12 L232 -16" />
        </g>
        <rect x={190} y={-40} width={70} height={40} rx={6} fill={cor.rosa} />
      </svg>
      <div style={{marginTop: 10, marginLeft: 60}}><Pilula bg={cor.rosa} fg={cor.branco} size={28}>entregas da família</Pilula></div>
    </div>
  );
};

// fileira de assentos da plateia que vai sendo ocupada
const Plateia: React.FC = () => {
  const t = useT();
  const a = quando('plateia') - 0.6, b = quando('todo') + 0.9;
  const tipos: [string, number][] = [['criança', quando('criança')], ['avô', quando('avô')], ['amiga', quando('amiga')]];
  const cheia = interpolate(t, [quando('público') - 0.2, quando('todo')], [0, 1], clamp);
  return (
    <div style={{position: 'absolute', left: 80, right: 160, top: 1150, opacity: janela(t, a, b, 0.3)}}>
      <div style={{display: 'flex', justifyContent: 'space-between'}}>
        {Array.from({length: 7}).map((_, i) => {
          const entra = mola(t, a + i * 0.08, 12);
          const pessoa = tipos.find((_, k) => [1, 3, 5][k] === i);
          const ocupada = (pessoa && t >= pessoa[1]) || cheia > i / 7;
          const pop = pessoa ? mola(t, pessoa[1], 9) : 0;
          return (
            <div key={i} style={{position: 'relative', width: 96, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `translateY(${(1 - entra) * 120}px)`}}>
              {pessoa && t >= pessoa[1] - 0.05 && (
                <div style={{position: 'absolute', bottom: 130, transform: `scale(${pop})`, transformOrigin: 'bottom center', whiteSpace: 'nowrap'}}>
                  <Pilula bg={cor.branco} fg={cor.vinho} size={26}>{pessoa[0]}</Pilula>
                </div>
              )}
              <div style={{width: 54, height: 54, borderRadius: 999, background: ocupada ? cor.rosa : 'transparent', border: `5px solid ${cor.branco}`,
                transform: `scale(${ocupada ? 1 : 0.85})`}} />
              <div style={{width: 96, height: 60, marginTop: 6, borderRadius: '18px 18px 8px 8px', background: cor.vinho, border: `4px solid ${cor.vinhoSuave}`}} />
            </div>
          );
        })}
      </div>
    </div>
  );
};

const Ingresso: React.FC = () => {
  const t = useT();
  const a = quando('ingresso') - 0.2, b = quando('gratuito') + 0.8;
  const m = mola(t, a, 10);
  return (
    <div style={{position: 'absolute', left: 80, right: 160, top: 1110, opacity: janela(t, a, b, 0.2)}}>
      <div style={{transform: `rotate(${-4 + (1 - m) * -20}deg) scale(${m})`, transformOrigin: 'left center', display: 'inline-flex', background: cor.branco,
        borderRadius: 12, boxShadow: '0 20px 50px rgba(42,13,24,.45)', fontFamily: fonte}}>
        <div style={{padding: '24px 34px', borderRight: `5px dashed ${cor.malva}`}}>
          <div style={{fontSize: 20, fontWeight: 700, letterSpacing: '0.1em', color: cor.ameixa}}>INGRESSO · LELLA LIGEIRA</div>
          <div style={{fontSize: 60, fontWeight: 900, color: cor.rosa, lineHeight: 1}}>Valor baixo ou grátis</div>
        </div>
        <div style={{width: 110, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <Img src={staticFile('img/roma-solida-rosa.png')} style={{width: 70}} />
        </div>
      </div>
    </div>
  );
};

const Apoios: React.FC = () => {
  const t = useT();
  const itens: [string, number][] = [['marketing', quando('marketing')], ['financeiro', quando('financeiro')], ['contabilidade', quando('contabilidade')]];
  const b = quando('patrocínio') + 0.5;
  return (
    <div style={{position: 'absolute', left: 80, right: 160, top: 1110, display: 'flex', flexWrap: 'wrap', gap: 18, opacity: janela(t, itens[0][1], b, 0.25)}}>
      {itens.map(([txt, a], i) => {
        const m = mola(t, a, 10);
        return (
          <div key={txt} style={{transform: `scale(${m}) rotate(${[-3, 2, -2][i]}deg)`}}>
            <Pilula bg={i === 1 ? cor.rosa : cor.branco} fg={i === 1 ? cor.branco : cor.vinho} size={44} style={{boxShadow: '0 10px 30px rgba(42,13,24,.35)'}}>{txt}</Pilula>
          </div>
        );
      })}
    </div>
  );
};

const Apresenta: React.FC = () => {
  const t = useT();
  const a = quando('bora') - 0.05;
  const fim = FIM_FALA;
  const m = mola(t, a, 8);
  if (t < a - 0.1 || t > fim + 0.2) return null;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <AbsoluteFill style={{background: cor.rosa, opacity: janela(t, a, fim, 0.12) * 0.55, mixBlendMode: 'multiply'}} />
      <div style={{position: 'absolute', left: 60, right: 120, top: 520, fontFamily: fonte, color: cor.branco, fontWeight: 900, fontStyle: 'italic',
        fontSize: 124, lineHeight: 0.95, letterSpacing: '-0.03em', textShadow: '0 10px 40px rgba(42,13,24,.5)',
        transform: `scale(${0.6 + m * 0.4}) rotate(-4deg)`, opacity: janela(t, a, fim, 0.12)}}>
        Bora apoiar a cultura brasileira?
      </div>
    </AbsoluteFill>
  );
};

const Email: React.FC = () => {
  const t = useT();
  const a = quando('contato', 1) - 0.2, b = FIM_FALA + 0.1;
  const m = mola(t, a, 12);
  const pendente = !EMAIL;
  return (
    <div style={{position: 'absolute', left: 80, right: 160, top: 1110, opacity: janela(t, a, b, 0.2), transform: `translateY(${(1 - m) * -60}px)`}}>
      <div style={{background: cor.branco, borderRadius: 12, padding: '26px 30px', display: 'flex', alignItems: 'center', gap: 22,
        border: pendente ? `5px dashed ${cor.rosa}` : 'none', boxShadow: '0 20px 50px rgba(42,13,24,.4)', fontFamily: fonte}}>
        <svg width={70} height={70} viewBox="0 0 24 24" fill="none" stroke={cor.rosa} strokeWidth={2} strokeLinejoin="round">
          <rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" />
        </svg>
        <div>
          <div style={{fontSize: 22, fontWeight: 700, letterSpacing: '0.1em', color: cor.ameixa}}>PARCERIAS</div>
          <div style={{fontSize: pendente ? 34 : 40, fontWeight: 900, color: cor.vinho}}>{pendente ? 'E-MAIL PENDENTE' : EMAIL}</div>
        </div>
      </div>
    </div>
  );
};

const CTA: React.FC = () => {
  const t = useT();
  const a = quando('bio') - 0.3;
  const m = mola(t, a, 11);
  const toque = interpolate(t, [quando('bio', 0), quando('bio', 0) + 0.35], [0, 1], clamp);
  return (
    <div style={{position: 'absolute', left: 80, right: 160, top: 1110, opacity: janela(t, a, quando('maravilhoso') + 0.5, 0.2), transform: `translateY(${(1 - m) * -60}px)`}}>
      <Pilula bg={cor.rosa} fg={cor.branco} size={56} style={{fontWeight: 900, boxShadow: '0 16px 40px rgba(42,13,24,.4)'}}>Apoie Lella Ligeira</Pilula>
      <div style={{position: 'relative', marginTop: 20, display: 'inline-flex'}}>
        <Pilula bg={cor.branco} fg={cor.vinho} size={40}>
          <svg width={38} height={38} viewBox="0 0 24 24" fill="none" stroke={cor.rosa} strokeWidth={2.6} strokeLinecap="round">
            <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
          </svg>
          Formulário no link da bio
        </Pilula>
        <div style={{position: 'absolute', right: 30, top: 10, width: 70, height: 70, borderRadius: 999, background: cor.vinho,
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
      <div style={{position: 'absolute', left: 140, right: 140, top: 560, background: cor.branco, borderRadius: 12, padding: '60px 50px',
        transform: `scale(${0.85 + m * 0.15})`, textAlign: 'center'}}>
        <Img src={staticFile('img/logo-rosa.svg')} style={{width: 460}} />
        <div style={{marginTop: 30, fontSize: 30, fontWeight: 700, letterSpacing: '0.12em', color: cor.ameixa}}>APRESENTA</div>
        <div style={{fontSize: 92, fontWeight: 900, fontStyle: 'italic', color: cor.rosa, lineHeight: 1, letterSpacing: '-0.02em'}}>Lella Ligeira</div>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1300, textAlign: 'center', color: cor.branco, fontSize: 38, fontWeight: 800, opacity: m}}>
        Formulário no link da bio
      </div>
    </AbsoluteFill>
  );
};


const Selo: React.FC<{em: number; ate: number; top?: number; rot?: number; bg?: string; fg?: string; children: React.ReactNode}> = ({em, ate, top = 1150, rot = -3, bg = cor.branco, fg = cor.vinho, children}) => {
  const t = useT();
  const m = mola(t, em, 10);
  return (
    <div style={{position: 'absolute', left: 80, right: 160, top, opacity: janela(t, em, ate, 0.2), transform: `scale(${m}) rotate(${rot}deg)`, transformOrigin: 'left center'}}>
      <Pilula bg={bg} fg={fg} size={46} style={{boxShadow: '0 14px 36px rgba(42,13,24,.4)'}}>{children}</Pilula>
    </div>
  );
};
const Reciclar = () => (
  <svg width={46} height={46} viewBox="0 0 24 24" fill="none" stroke={cor.rosa} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
    <path d="M7 19H4.5a2 2 0 0 1-1.7-3l2.6-4.5M11 5.5l1.3-2.2a2 2 0 0 1 3.4 0L18 7.5M17 19h2.5a2 2 0 0 0 1.7-3L20 14M8 15l-3.6-3.5L3 16M14 8l4 .5 1-4.5M13 21l-3-2 3-2" />
  </svg>
);
const Estrada: React.FC = () => {
  const t = useT();
  const a = quando('estrada') - 0.9, b = quando('estrada') + 0.9;
  const p = interpolate(t, [a, b], [0, 1], clamp);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 1120, height: 120, opacity: janela(t, a, b, 0.2)}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: 70, height: 40, background: cor.vinho}} />
      <div style={{position: 'absolute', left: -200 + ((t * 900) % 120), right: 0, top: 86, height: 8,
        background: `repeating-linear-gradient(90deg, ${cor.branco} 0 60px, transparent 60px 120px)`}} />
      <div style={{position: 'absolute', left: interpolate(p, [0, 1], [-200, 1100]), top: 20}}><CarroMini /></div>
    </div>
  );
};
const MoedaRiscada: React.FC = () => {
  const t = useT();
  const a = quando('real') - 0.3, b = quando('bolso') + 0.7;
  const m = mola(t, a, 9);
  const corte = interpolate(t, [quando('bolso') - 0.2, quando('bolso') + 0.05], [0, 1], clamp);
  return (
    <div style={{position: 'absolute', left: 390, top: 1040, opacity: janela(t, a, b, 0.2), transform: `scale(${m}) rotate(${(1 - m) * 180}deg)`}}>
      <div style={{width: 300, height: 300, borderRadius: 999, background: cor.rosa, border: `14px solid ${cor.branco}`, boxSizing: 'border-box',
        display: 'flex', alignItems: 'center', justifyContent: 'center', color: cor.branco, fontFamily: fonte, fontWeight: 900, fontSize: 96}}>R$1</div>
      <svg width={300} height={300} style={{position: 'absolute', inset: 0}}>
        <line x1={30} y1={270} x2={30 + 240 * corte} y2={270 - 240 * corte} stroke={cor.branco} strokeWidth={30} strokeLinecap="round" />
        <line x1={30} y1={270} x2={30 + 240 * corte} y2={270 - 240 * corte} stroke={cor.vinho} strokeWidth={12} strokeLinecap="round" />
      </svg>
    </div>
  );
};
const Incentivo: React.FC = () => {
  const t = useT();
  const a = quando('lei') - 0.2, b = quando('fiscal') + 0.9;
  const m = mola(t, a, 12);
  return (
    <div style={{position: 'absolute', left: 80, right: 160, top: 1110, opacity: janela(t, a, b, 0.2), transform: `translateY(${(1 - m) * -60}px)`}}>
      <div style={{display: 'flex', borderRadius: 12, overflow: 'hidden', boxShadow: '0 20px 50px rgba(42,13,24,.45)'}}>
        <div style={{width: 40, background: `repeating-conic-gradient(${cor.branco} 0 25%, #1a0a10 0 50%) 0 0 / 20px 20px`}} />
        <div style={{flex: 1, background: cor.vinho, padding: '22px 28px', fontFamily: fonte, color: cor.branco}}>
          <div style={{fontSize: 22, fontWeight: 800, letterSpacing: '0.12em', color: cor.textoSuaveVinho}}>PATROCÍNIO VIA</div>
          <div style={{fontSize: 54, fontWeight: 900, fontStyle: 'italic', lineHeight: 1.05}}>Lei de incentivo fiscal</div>
        </div>
      </div>
    </div>
  );
};
const Largada: React.FC = () => {
  const t = useT();
  const tl = quando('largada');
  const a = tl - 1.4;
  const acesas = Math.floor(interpolate(t, [a, tl - 0.15], [0, 5.99], clamp));
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 1110, display: 'flex', justifyContent: 'center', opacity: janela(t, a, tl + 0.6, 0.2)}}>
      <div style={{display: 'flex', gap: 16, padding: '18px 24px', background: 'rgba(42,13,24,.85)', borderRadius: 20}}>
        {Array.from({length: 5}).map((_, i) => (
          <div key={i} style={{width: 74, height: 74, borderRadius: 999, background: t < tl && i < acesas ? '#ff3b4e' : '#3d1523',
            boxShadow: t < tl && i < acesas ? '0 0 30px #ff3b4e' : 'none'}} />
        ))}
      </div>
    </div>
  );
};


const Chips: React.FC<{itens: [string, number][]; ate: number; top?: number}> = ({itens, ate, top = 1110}) => {
  const t = useT();
  return (
    <div style={{position: 'absolute', left: 80, right: 160, top, display: 'flex', flexWrap: 'wrap', gap: 16, opacity: janela(t, itens[0][1] - 0.1, ate, 0.25)}}>
      {itens.map(([txt, a], i) => {
        const m = mola(t, a, 10);
        return (
          <div key={txt} style={{transform: `scale(${m}) rotate(${[-3, 2, -2, 3, -1, 2][i % 6]}deg)`}}>
            <Pilula bg={i % 2 ? cor.rosa : cor.branco} fg={i % 2 ? cor.branco : cor.vinho} size={40} style={{boxShadow: '0 10px 30px rgba(42,13,24,.35)'}}>{txt}</Pilula>
          </div>
        );
      })}
    </div>
  );
};
const Cidades: React.FC = () => {
  const t = useT();
  const itens: [string, string, number][] = [['São Paulo', 'temporada', quando('paulo')], ['Diadema', '3 apresentações', quando('diadema')], ['Franco da Rocha', '3 apresentações', quando('franco')]];
  const a = quando('três') - 0.2, b = quando('rocha') + 1.0;
  return (
    <div style={{position: 'absolute', left: 80, right: 160, top: 1010, opacity: janela(t, a, b, 0.25), display: 'flex', flexDirection: 'column', gap: 14}}>
      {itens.map(([c, d, em], i) => {
        const m = mola(t, em - 0.1, 11);
        return (
          <div key={c} style={{display: 'flex', alignItems: 'center', gap: 16, opacity: Math.min(1, m * 2), transform: `translateX(${(1 - m) * -300}px)`}}>
            <svg width={44} height={56} viewBox="0 0 24 30"><path d="M12 29s10-10.5 10-17A10 10 0 0 0 2 12c0 6.5 10 17 10 17z" fill={cor.rosa} /><circle cx="12" cy="12" r="4" fill={cor.branco} /></svg>
            <Pilula bg={cor.branco} fg={cor.vinho} size={38} style={{boxShadow: '0 10px 26px rgba(42,13,24,.3)'}}>{c}<span style={{color: cor.rosa, fontWeight: 700, fontSize: 28}}>{d}</span></Pilula>
          </div>
        );
      })}
    </div>
  );
};
const PrimeiraPeca: React.FC = () => {
  const t = useT();
  const a = 0.15, b = quando('assistiu') + 0.5;
  const m = mola(t, a, 9);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 1110, display: 'flex', justifyContent: 'center', opacity: janela(t, a, b, 0.2)}}>
      <div style={{display: 'inline-flex', background: cor.branco, borderRadius: 12, boxShadow: '0 20px 50px rgba(42,13,24,.45)', fontFamily: fonte,
        transform: `scale(${m}) rotate(${-5 + (1 - m) * -20}deg)`}}>
        <div style={{padding: '22px 32px', borderRight: `5px dashed ${cor.malva}`}}>
          <div style={{fontSize: 20, fontWeight: 700, letterSpacing: '0.1em', color: cor.ameixa}}>INGRESSO</div>
          <div style={{fontSize: 58, fontWeight: 900, color: cor.rosa, lineHeight: 1, fontStyle: 'italic'}}>Minha 1ª peça</div>
        </div>
        <div style={{width: 100, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <Img src={staticFile('img/roma-solida-rosa.png')} style={{width: 64}} />
        </div>
      </div>
    </div>
  );
};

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
    <div style={{position: 'absolute', left: 70, right: 150, top: 1370, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '6px 14px'}}>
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

// efeitos sonoros
const SFX: [number, string, number][] = (() => {
  const l: [number, string, number][] = [];
  E.cortes.slice(1).forEach((c, k) => l.push([c.ini - 0.04, k % 3 === 2 ? 'clique' : 'swoosh', k % 3 === 2 ? 0.35 : 0.22]));
  l.push([0.15, 'moeda', 0.35]);
  l.push([quando('escola'), 'bolha', 0.4], [quando('família'), 'bolha', 0.4]);
  l.push([quando('paloma'), 'bolha', 0.4]);
  ['paulo', 'diadema', 'franco'].forEach((w) => l.push([quando(w) - 0.1, 'pop', 0.4]));
  l.push([quando('professora'), 'sino', 0.3]);
  l.push([quando('fórmula', 0), 'largada', 0.3], [quando('fórmula', 0), 'boom', 0.4]);
  l.push([quando('pilota') - 0.1, 'whoosh', 0.35]);
  ['esporte', 'sonhos'].forEach((w) => l.push([quando(w), 'clique', 0.4]));
  l.push([quando('proporcionar') + 0.3, 'whoosh', 0.45]);
  ['atrizes', 'dramaturgia', 'trilha', 'luz', 'som'].forEach((w) => l.push([quando(w), 'clique', 0.38]));
  l.push([quando('ingresso') - 0.2, 'moeda', 0.35]);
  l.push([quando('ponte'), 'pop', 0.4]);
  ['marketing', 'financeiro', 'contabilidade'].forEach((w) => l.push([quando(w), 'clique', 0.4]));
  l.push([quando('bio') - 0.3, 'pop', 0.4], [quando('bio', 0), 'clique', 0.45]);
  l.push([quando('contato', 1) - 0.2, 'bolha', 0.4]);
  l.push([FIM_FALA + 0.05, 'fecho', 0.45]);
  return l;
})();

export const Edicao3: React.FC = () => (
  <AbsoluteFill style={{background: cor.vinho}}>
    <Base />
    <Grao />
    <HUD />
    <PrimeiraPeca />
    <Chips itens={[['com a escola', quando('escola')], ['com a família', quando('família')]]} ate={quando('família') + 1.2} />
    <CartaoRoma />
    <Cidades />
    <Selo em={quando('professora') - 0.1} ate={quando('professora') + 2.2} rot={-2}>a turma vai ao teatro</Selo>
    <AdesivoF1 em={quando('fórmula', 0)} ate={quando('fórmula', 0) + 1.6} top={1180} />
    <CartaoPiloto />
    <Chips itens={[['mulheres no esporte', quando('esporte')], ['Fórmula 1', quando('fórmula', 2)], ['sonhos', quando('sonhos')]]} ate={quando('sonhos') + 1} />
    <Quadriculada em={quando('proporcionar') + 0.3} />
    <Chips itens={[['atrizes', quando('atrizes')], ['dramaturgia', quando('dramaturgia')], ['trilha sonora', quando('trilha')], ['montagem', quando('montar')], ['luz', quando('luz')], ['som', quando('som')]]} ate={quando('som') + 1} />
    <Ingresso />
    <Selo em={quando('ponte') - 0.3} ate={quando('espetáculo') + 0.8} bg={cor.rosa} fg={cor.branco} rot={2}>você faz a ponte</Selo>
    <Apoios />
    <CTA />
    <Email />
    <Legendas />
    <Final />
    <Audio src={staticFile('edicao3/voz.wav')} />
    {SFX.map(([tt, nome, vol], k) => (
      <Sequence key={k} from={Math.max(0, Math.round(tt * FPS))} durationInFrames={60}>
        <Audio src={staticFile(`sfx/${nome}.wav`)} volume={vol} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
