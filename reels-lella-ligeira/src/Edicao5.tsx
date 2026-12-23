import React from 'react';
import {AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, Easing} from 'remotion';
import {cor, fonte} from './marca';
import E from './edicao5.json';

const FPS = 30;
const FIM = E.duracao;
export const DURACAO_EDICAO5 = Math.round((FIM + 3.2) * FPS);
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const useT = () => useCurrentFrame() / FPS;
const janela = (t: number, a: number, b: number, fade = 0.12) => interpolate(t, [a - fade, a, b, b + fade], [0, 1, 1, 0], clamp);
const mola = (t: number, a: number, damping = 12) => spring({frame: Math.round((t - a) * FPS), fps: FPS, config: {damping, mass: 0.6}});

const NIVEIS = [1.0, 1.1, 1.03, 1.12];
const Base: React.FC = () => {
  const t = useT();
  const i = Math.max(0, E.cortes.findIndex((c, k) => t >= c.ini && (k === E.cortes.length - 1 || t < E.cortes[k + 1].ini)));
  const c = E.cortes[i];
  const dt = t - c.ini;
  const entrada = i === 0 ? 0 : interpolate(dt, [0, 0.2], [0.1, 0], {...clamp, easing: Easing.out(Easing.cubic)});
  const escala = NIVEIS[i % NIVEIS.length] + entrada + Math.min(1, dt / c.dur) * 0.04;
  const flash = i === 2 ? interpolate(dt, [0, 0.08], [0.28, 0], clamp) : 0;
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: cor.vinho}}>
      <OffthreadVideo src={staticFile('edicao5/base.mp4')} muted style={{width: 1080, height: 1920, transform: `scale(${escala})`, transformOrigin: '50% 25%'}} />
      <AbsoluteFill style={{background: cor.branco, opacity: flash}} />
    </AbsoluteFill>
  );
};

const Grao: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{mixBlendMode: 'overlay', opacity: 0.2, pointerEvents: 'none'}}>
      <svg width={1080} height={1920}>
        <filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={f % 12} /><feColorMatrix type="saturate" values="0" /></filter>
        <rect width="100%" height="100%" filter="url(#g)" />
      </svg>
    </AbsoluteFill>
  );
};

const Progresso: React.FC = () => {
  const t = useT();
  return (
    <div style={{position: 'absolute', left: 80, right: 80, top: 236, height: 8, borderRadius: 99, background: 'rgba(88,31,51,.25)'}}>
      <div style={{width: `${Math.min(1, t / FIM) * 100}%`, height: '100%', borderRadius: 99, background: cor.rosa}} />
    </div>
  );
};

// frases grandes no alto (acima da cabeça), com a palavra-chave destacada
const Frase: React.FC<{a: number; b: number; linhas: string[]; forte: string; rot?: number}> = ({a, b, linhas, forte, rot = -1.5}) => {
  const t = useT();
  const m = mola(t, a, 11);
  return (
    <div style={{position: 'absolute', left: 70, right: 70, top: 284, textAlign: 'center', opacity: janela(t, a, b), transform: `scale(${0.8 + m * 0.2}) rotate(${rot}deg)`, fontFamily: fonte}}>
      {linhas.map((l, i) => (
        <div key={i} style={{display: 'block', marginTop: i ? 8 : 0}}>
          <span style={{display: 'inline-block', background: l.includes(forte) ? cor.rosa : cor.vinho, color: cor.branco, fontSize: 66, fontWeight: 900, lineHeight: 1.12, letterSpacing: '-0.01em',
            padding: '6px 26px', borderRadius: 16, boxShadow: '0 14px 34px rgba(42,13,24,.35)', fontStyle: l.includes(forte) ? 'italic' : 'normal'}}>{l}</span>
        </div>
      ))}
    </div>
  );
};

const Data: React.FC = () => {
  const t = useT();
  const a = 8.9;
  const m = mola(t, a, 11);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 292, display: 'flex', justifyContent: 'center', opacity: janela(t, a, FIM + 0.05), transform: `scale(${m})`, fontFamily: fonte}}>
      <div style={{background: cor.branco, color: cor.vinho, borderRadius: 999, padding: '22px 44px', fontSize: 46, fontWeight: 900, boxShadow: '0 16px 40px rgba(42,13,24,.4)', display: 'flex', alignItems: 'center', gap: 18}}>
        <span style={{width: 18, height: 18, borderRadius: 99, background: cor.rosa}} />
        Workshop ao vivo · 30/01 · 13h às 17h
      </div>
    </div>
  );
};

const Final: React.FC = () => {
  const t = useT();
  const a = FIM + 0.05;
  const m = mola(t, a + 0.15, 13);
  const op = interpolate(t, [a, a + 0.35], [0, 1], clamp);
  if (t < a) return null;
  return (
    <AbsoluteFill style={{background: cor.vinho, opacity: op, fontFamily: fonte}}>
      <Img src={staticFile('img/sementes-branco.png')} style={{position: 'absolute', width: 900, right: -300, top: 1050, opacity: 0.15, transform: `rotate(${t * 6}deg)`}} />
      <div style={{position: 'absolute', left: 120, right: 120, top: 470, background: cor.branco, borderRadius: 12, padding: '56px 46px', transform: `scale(${0.85 + m * 0.15})`, textAlign: 'center'}}>
        <Img src={staticFile('img/logo-rosa.svg')} style={{width: 420}} />
        <div style={{marginTop: 34, fontSize: 58, fontWeight: 900, color: cor.rosa, lineHeight: 1.08, letterSpacing: '-0.02em'}}>Workshop de projetos culturais para editais</div>
        <div style={{marginTop: 26, fontSize: 40, fontWeight: 700, color: cor.vinho}}>Ao vivo · online</div>
        <div style={{marginTop: 8, fontSize: 40, fontWeight: 800, color: cor.vinho}}>30/01 · 13h às 17h</div>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1250, textAlign: 'center', opacity: m}}>
        <span style={{display: 'inline-block', background: cor.rosa, color: cor.branco, fontSize: 48, fontWeight: 900, padding: '20px 52px', borderRadius: 999}}>Inscrições no link da bio</span>
      </div>
    </AbsoluteFill>
  );
};

const SFX: [number, string, number][] = (() => {
  const l: [number, string, number][] = [];
  E.cortes.slice(1).forEach((c, k) => l.push([c.ini - 0.04, k % 2 ? 'clique' : 'swoosh', 0.3]));
  l.push([0.3, 'pop', 0.4], [3.9, 'pop', 0.4], [6.9, 'pop', 0.4], [8.9, 'bolha', 0.4], [FIM + 0.05, 'fecho', 0.45], [FIM + 0.5, 'pop', 0.35]);
  return l;
})();

export const Edicao5: React.FC = () => (
  <AbsoluteFill style={{background: cor.vinho}}>
    <Base />
    <Grao />
    <Progresso />
    <Frase a={0.3} b={3.6} linhas={['Sua ideia está só', 'na cabeça?']} forte="cabeça" />
    <Frase a={3.9} b={6.5} linhas={['Escrever é o', 'primeiro passo']} forte="primeiro" rot={1.5} />
    <Frase a={6.9} b={8.5} linhas={['Põe ela', 'no papel']} forte="papel" />
    <Data />
    <Final />
    {SFX.map(([tt, nome, vol], k) => (
      <Sequence key={k} from={Math.max(0, Math.round(tt * FPS))} durationInFrames={60}>
        <Audio src={staticFile(`sfx/${nome}.wav`)} volume={vol} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
