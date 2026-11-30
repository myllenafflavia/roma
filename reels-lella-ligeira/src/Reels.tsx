import React from 'react';
import {
  AbsoluteFill, Audio, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing,
} from 'remotion';
import {cor, fonte} from './marca';
import {CENAS, EFEITOS, LEGENDAS, rel, s} from './roteiro';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = Easing.bezier(0.33, 0, 0.2, 1);
type Cena = keyof typeof CENAS;

const useMola = (inicio: number, damping = 13) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: f - inicio, fps, config: {damping, mass: 0.7}});
};
const faixa = (f: number, a: number, b: number, e = ease) => interpolate(f, [a, b], [0, 1], {...clamp, easing: e});
// tremida de câmera curta a partir de um frame
const tremida = (f: number, inicio: number, forca = 18) => {
  const t = f - inicio;
  if (t < 0 || t > 12) return 'none';
  const k = forca * (1 - t / 12);
  return `translate(${Math.sin(t * 2.7) * k}px, ${Math.cos(t * 3.1) * k}px)`;
};

const Pilula: React.FC<{bg: string; fg: string; size?: number; style?: React.CSSProperties; children: React.ReactNode}> = ({
  bg, fg, size = 40, style, children,
}) => (
  <div style={{display: 'inline-flex', alignItems: 'center', gap: size * 0.35, background: bg, color: fg, borderRadius: 999,
    padding: `${size * 0.35}px ${size * 0.8}px`, fontSize: size, fontWeight: 700, lineHeight: 1.1, ...style}}>
    {children}
  </div>
);

/* ---------- ícones simples, traço arredondado ---------- */
const IconePessoa: React.FC<{c: string; size?: number}> = ({c, size = 80}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={2.2} strokeLinecap="round">
    <circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4.5 4.5-6 8-6s6.5 1.5 8 6" />
  </svg>
);
const IconePredio: React.FC<{c: string; size?: number}> = ({c, size = 80}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 21V5l9-2v18M13 9h7v12M2 21h20M7 8h2M7 12h2M7 16h2M16 13h1M16 17h1" />
  </svg>
);
const IconeCheck: React.FC<{p: number; c: string; size?: number}> = ({p, c, size = 52}) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="11" fill={c} opacity={Math.min(1, p * 2)} />
    <path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round"
      strokeDasharray={16} strokeDashoffset={16 * (1 - p)} />
  </svg>
);

/* ---------- Sementes que explodem a partir de um ponto ---------- */
const Explosao: React.FC<{x: number; y: number; inicio: number; c?: string; n?: number}> = ({x, y, inicio, c = cor.branco, n = 14}) => {
  const f = useCurrentFrame();
  const t = (f - inicio) / 30;
  if (t < 0 || t > 1.2) return null;
  return (
    <>
      {Array.from({length: n}).map((_, i) => {
        const ang = (i / n) * Math.PI * 2 + i;
        const d = 120 + (i % 4) * 60;
        const p = Easing.out(Easing.cubic)(Math.min(1, t / 0.8));
        return (
          <div key={i} style={{position: 'absolute', left: x + Math.cos(ang) * d * p, top: y + Math.sin(ang) * d * p,
            width: 22, height: 32, borderRadius: '50%', background: c, opacity: 1 - t / 1.2,
            transform: `rotate(${ang}rad) scale(${1 - t * 0.5})`}} />
        );
      })}
    </>
  );
};

/* ================= 1. ABERTURA ================= */
const Cortina: React.FC<{abre: number}> = ({abre}) => {
  const lado = (esq: boolean) => (
    <div style={{position: 'absolute', top: 0, bottom: 0, width: 560, [esq ? 'left' : 'right']: 0,
      transform: `translateX(${(esq ? -1 : 1) * abre * 600}px)`,
      background: `repeating-linear-gradient(90deg, ${cor.rosa} 0 70px, #a52d5f 70px 92px, ${cor.rosa} 92px 140px)`}} />
  );
  return <>{lado(true)}{lado(false)}</>;
};

const Moeda: React.FC<{giro: number; size?: number; texto?: string}> = ({giro, size = 380, texto = 'R$1'}) => (
  <div style={{width: size, height: size, borderRadius: 999, background: cor.rosa, border: `${size * 0.05}px solid ${cor.branco}`,
    boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', color: cor.branco,
    fontFamily: fonte, fontWeight: 900, fontSize: size * 0.3, transform: `rotateY(${giro}deg)`,
    boxShadow: 'inset 0 -14px 0 rgba(88,31,51,.25)'}}>{texto}</div>
);

const Abertura: React.FC = () => {
  const f = useCurrentFrame();
  const abre = faixa(f, 0, 26);
  const entra = useMola(4, 11);
  const corte = faixa(f, 30, 38, Easing.out(Easing.cubic));
  const pulso = useMola(33, 8);
  return (
    <AbsoluteFill style={{background: cor.vinho, transform: tremida(f, 33, 22)}}>
      <Img src={staticFile('img/sementes-branco.png')} style={{position: 'absolute', width: 1100, left: -10, top: 1000, opacity: 0.12,
        transform: `rotate(${f * 0.4}deg) scale(${1 + f * 0.004})`}} />
      <Cortina abre={abre} />
      <div style={{position: 'absolute', left: 80, right: 140, top: 300, color: cor.branco, fontFamily: fonte}}>
        <div style={{fontSize: 96, fontWeight: 900, lineHeight: 1.02, letterSpacing: '-0.02em'}}>Como apoiar a cultura brasileira</div>
        <div style={{marginTop: 34, transform: `scale(${1 + pulso * 0.08 - (f > 33 ? 0 : 0)})`, transformOrigin: 'left center'}}>
          <Pilula bg={cor.branco} fg={cor.rosa} size={76} style={{fontWeight: 900, whiteSpace: 'nowrap'}}>sem gastar R$1?</Pilula>
        </div>
      </div>
      <div style={{position: 'absolute', left: 350, top: 900, perspective: 900,
        transform: `translateY(${(1 - entra) * 700}px) scale(${0.6 + entra * 0.4})`}}>
        <Moeda giro={interpolate(f, [4, 30], [540, 0], clamp)} />
        <svg width={380} height={380} style={{position: 'absolute', inset: 0}}>
          <line x1={30} y1={350} x2={30 + 320 * corte} y2={350 - 320 * corte} stroke={cor.branco} strokeWidth={34} strokeLinecap="round" />
          <line x1={30} y1={350} x2={30 + 320 * corte} y2={350 - 320 * corte} stroke={cor.vinho} strokeWidth={14} strokeLinecap="round" />
        </svg>
      </div>
      <Explosao x={540} y={1090} inicio={33} />
    </AbsoluteFill>
  );
};

/* ================= 2. DOCUMENTO → RECORTE → PROJETO ================= */
const Recorte: React.FC<{style?: React.CSSProperties; brilho?: number}> = ({style, brilho = 0}) => (
  <div style={{position: 'relative', width: 640, height: 190, background: cor.rosa, borderRadius: 12, color: cor.branco, overflow: 'hidden',
    fontFamily: fonte, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 44px', boxSizing: 'border-box', ...style}}>
    <div style={{fontSize: 26, fontWeight: 700, letterSpacing: '0.08em', opacity: 0.9}}>PARTE DO IR DEVIDO</div>
    <div style={{fontSize: 56, fontWeight: 900, marginTop: 6}}>para a cultura</div>
    <div style={{position: 'absolute', top: 0, bottom: 0, width: 160, left: -200 + brilho * 1100,
      background: 'linear-gradient(90deg, transparent, rgba(255,255,255,.45), transparent)', transform: 'skewX(-20deg)'}} />
  </div>
);

const Documento: React.FC<{marca: number}> = ({marca}) => (
  <div style={{position: 'relative', width: 640, height: 560, background: cor.branco, borderRadius: '12px 12px 0 0',
    boxShadow: '0 30px 60px rgba(88,31,51,.18)', overflow: 'hidden', fontFamily: fonte}}>
    <div style={{background: cor.vinho, color: cor.branco, padding: '32px 44px', fontSize: 34, fontWeight: 800, letterSpacing: '0.08em'}}>
      IMPOSTO DE RENDA
    </div>
    <div style={{padding: '40px 44px'}}>
      {[0.9, 0.6, 0.75, 0.5, 0.82].map((w, i) => (
        <div key={i} style={{height: 22, width: `${w * 100 * Math.min(1, marca * 1.5 - i * 0.1 + 0.5)}%`,
          background: i % 3 === 0 ? cor.malva : '#e6d5dc', borderRadius: 999, marginBottom: 30}} />
      ))}
    </div>
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, borderTop: `6px dashed ${cor.malva}`}} />
  </div>
);

const Fonte: React.FC<{icone: React.ReactNode; texto: string; p: number}> = ({icone, texto, p}) => (
  <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, opacity: p,
    transform: `translateY(${(1 - p) * -80}px) scale(${0.7 + p * 0.3})`}}>
    <div style={{width: 170, height: 170, borderRadius: 999, background: cor.branco, border: `5px solid ${cor.malva}`,
      display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{icone}</div>
    <div style={{fontFamily: fonte, fontSize: 40, fontWeight: 800, color: cor.vinho}}>{texto}</div>
  </div>
);

const Palco: React.FC<{abre: number; largura?: number; altura?: number}> = ({abre, largura = 520, altura = 300}) => (
  <div style={{position: 'relative', width: largura, height: altura}}>
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: altura * 0.17, background: cor.vinho, borderRadius: 12}} />
    <div style={{position: 'absolute', left: largura * 0.04, right: largura * 0.04, top: 0, bottom: altura * 0.17, background: '#7a3a52', overflow: 'hidden', borderRadius: '12px 12px 0 0'}}>
      {[-1, 1].map((d) => (
        <div key={d} style={{position: 'absolute', top: 0, bottom: 0, width: '50%', [d < 0 ? 'left' : 'right']: 0,
          transform: `translateX(${d * abre * 75}%)`,
          background: `repeating-linear-gradient(90deg, ${cor.vinho} 0 40px, #4a1a2b 40px 54px)`}} />
      ))}
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: altura * 0.15, background: cor.vinho,
        borderRadius: '0 0 50% 50% / 0 0 30px 30px'}} />
    </div>
  </div>
);

const CenaDocumento: React.FC = () => {
  const f = useCurrentFrame();
  const r = (x: number) => rel('documento', x);
  const selo = useMola(r(2.95), 9);
  const doc = useMola(r(3.5), 15);
  const brilho = faixa(f, r(5.0), r(5.6));
  const solta = faixa(f, r(5.6), r(6.4));
  const docSai = faixa(f, r(6.2), r(7.0));
  const voce = useMola(r(7.0), 12);
  const empresa = useMola(r(7.6), 12);
  const voa = faixa(f, r(9.2), r(10.0), Easing.inOut(Easing.cubic));
  const palco = useMola(r(8.9), 13);
  const abre = faixa(f, r(9.8), r(10.6));
  // recorte: começa colado ao documento e sobe para o centro, depois voa até o palco
  const ry = interpolate(solta, [0, 1], [960, 760]) + voa * 330;
  const rx = 220 + solta * -20;
  const fluxo = Math.min(voce, empresa);
  return (
    <AbsoluteFill style={{background: cor.fundoSuave, transform: tremida(f, r(5.6), 8)}}>
      <div style={{position: 'absolute', left: 80, top: 260, fontFamily: fonte,
        transform: `scale(${interpolate(selo, [0, 1], [2.4, 1])}) rotate(${(1 - selo) * -12}deg)`, transformOrigin: 'left center', opacity: Math.min(1, selo * 3)}}>
        <Pilula bg={cor.vinho} fg={cor.branco} size={60} style={{fontWeight: 900}}>Lei Rouanet</Pilula>
      </div>
      {/* documento */}
      <div style={{position: 'absolute', left: 220, top: 400, transform: `translateY(${(1 - doc) * 1200}px) translateX(${docSai * -1100}px) rotate(${docSai * -10}deg)`}}>
        <Documento marca={doc} />
      </div>
      {/* fontes do imposto */}
      <div style={{position: 'absolute', left: 120, right: 160, top: 400, display: 'flex', justifyContent: 'space-between'}}>
        <Fonte icone={<IconePessoa c={cor.vinho} size={96} />} texto="Você" p={voce} />
        <Fonte icone={<IconePredio c={cor.vinho} size={96} />} texto="Sua empresa" p={empresa} />
      </div>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        {[[205, 640], [735, 640]].map(([x, y], i) => (
          <path key={i} d={`M${x} ${y} Q ${x} 720 ${540} 750`} fill="none" stroke={cor.malva} strokeWidth={8} strokeLinecap="round"
            strokeDasharray="14 16" strokeDashoffset={-f * 2} opacity={fluxo * (1 - voa)} />
        ))}
      </svg>
      {/* projeto cultural */}
      <div style={{position: 'absolute', left: 280, top: 940, opacity: palco, transform: `scale(${0.6 + palco * 0.4})`, transformOrigin: 'center bottom'}}>
        <Palco abre={abre} />
        <div style={{position: 'absolute', left: 0, right: 0, top: 120, textAlign: 'center', fontFamily: fonte, fontSize: 42, fontWeight: 900,
          color: cor.branco, opacity: abre}}>Projeto cultural</div>
      </div>
      {/* recorte */}
      <div style={{position: 'absolute', left: rx, top: ry,
        transform: `rotate(${solta * -6 + voa * 6}deg) scale(${1 - voa * 0.75})`, opacity: 1 - faixa(f, r(9.9), r(10.1)),
        transformOrigin: 'center center'}}>
        <Recorte brilho={brilho} style={{boxShadow: `0 ${10 + solta * 30}px ${20 + solta * 40}px rgba(88,31,51,.25)`, opacity: doc}} />
      </div>
    </AbsoluteFill>
  );
};

/* ================= 3 e 4. CARTELAS PF / PJ ================= */
const Cartela: React.FC<{
  cena: Cena; quem: string; icone: React.ReactNode; checks: [string, number][]; pct: number; tPct: number; base: string; extra?: string;
}> = ({cena, quem, icone, checks, pct, tPct, base, extra}) => {
  const f = useCurrentFrame();
  const r = (x: number) => rel(cena, x);
  const a = useMola(2, 14);
  const conta = faixa(f, r(tPct - 0.6), r(tPct), Easing.out(Easing.quad));
  const num = Math.round(conta * pct);
  const salto = useMola(r(tPct), 7);
  const barra = faixa(f, r(tPct - 0.9), r(tPct - 0.4));
  const fatia = faixa(f, r(tPct), r(tPct + 0.5));
  return (
    <AbsoluteFill style={{background: cor.branco, fontFamily: fonte, color: cor.vinho}}>
      <Img src={staticFile('img/sementes-rosa.png')} style={{position: 'absolute', width: 640, right: -260, top: 160, opacity: 0.15,
        transform: `rotate(${f * 0.15}deg)`}} />
      <div style={{position: 'absolute', left: 80, top: 270, opacity: a, transform: `translateX(${(1 - a) * -200}px)`}}>
        <Pilula bg={cor.vinho} fg={cor.branco} size={50}>
          <span style={{display: 'inline-flex'}}>{React.cloneElement(icone as React.ReactElement, {c: cor.branco, size: 56})}</span>{quem}
        </Pilula>
      </div>
      <div style={{position: 'absolute', left: 80, top: 400, display: 'flex', flexDirection: 'column', gap: 22}}>
        {checks.map(([txt, t]) => {
          const p = faixa(f, r(t), r(t + 0.45));
          return (
            <div key={txt} style={{display: 'flex', alignItems: 'center', gap: 20, opacity: Math.min(1, p * 3), transform: `translateX(${(1 - p) * -40}px)`}}>
              <IconeCheck p={p} c={cor.rosa} />
              <span style={{fontSize: 46, fontWeight: 700}}>{txt}</span>
            </div>
          );
        })}
      </div>
      <div style={{position: 'absolute', left: 80, top: 600, opacity: barra}}>
        <div style={{display: 'flex', alignItems: 'flex-end', gap: 20}}>
          <span style={{fontSize: 64, fontWeight: 800, marginBottom: 60}}>até</span>
          <span style={{fontSize: 380, fontWeight: 900, color: cor.rosa, lineHeight: 0.85, letterSpacing: '-0.04em',
            display: 'inline-block', transform: `scale(${0.85 + salto * 0.15})`, transformOrigin: 'left bottom'}}>{num}%</span>
        </div>
        <div style={{fontSize: 60, fontWeight: 800, marginTop: 14}}>{base}</div>
      </div>
      {/* barra do imposto com a fatia */}
      <div style={{position: 'absolute', left: 80, top: 1070, width: 840, opacity: barra}}>
        <div style={{position: 'relative', height: 96, borderRadius: 12, background: cor.vinho, overflow: 'visible'}}>
          <div style={{position: 'absolute', left: 30, top: 0, bottom: 0, display: 'flex', alignItems: 'center', color: cor.branco, fontSize: 34, fontWeight: 700}}>
            Imposto devido
          </div>
          <div style={{position: 'absolute', right: 0, top: 0, bottom: 0, width: 840 * pct / 100, background: cor.rosa, borderRadius: '0 12px 12px 0',
            transform: `translate(${fatia * 40}px, ${fatia * -40}px)`, boxShadow: fatia > 0 ? '0 10px 20px rgba(88,31,51,.3)' : 'none'}} />
        </div>
        <div style={{position: 'absolute', right: 0, top: -120, opacity: fatia, fontSize: 32, fontWeight: 800, color: cor.rosa, textAlign: 'right'}}>
          vai pra<br />cultura
        </div>
      </div>
      {extra && (
        <div style={{position: 'absolute', left: 80, top: 1196, opacity: faixa(f, r(tPct + 0.6), r(tPct + 1.1))}}>
          <Pilula bg={cor.fundoSuave} fg={cor.vinho} size={32} style={{border: `3px solid ${cor.malva}`}}>{extra}</Pilula>
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ================= 5. EXEMPLO DOS R$100 ================= */
const Bloco100: React.FC<{style?: React.CSSProperties; size?: number}> = ({style, size = 200}) => (
  <div style={{...style}}><Moeda giro={0} size={size} texto="R$100" /></div>
);

const CenaCem: React.FC = () => {
  const f = useCurrentFrame();
  const r = (x: number) => rel('cem', x);
  const titulo = useMola(r(23.5), 12);
  const cards = useMola(r(24.3), 14);
  const viagem = faixa(f, r(24.9), r(26.2), Easing.inOut(Easing.cubic));
  const ok1 = useMola(r(26.2), 10);
  const limite = faixa(f, r(28.0), r(28.6));
  const queda = faixa(f, r(30.0), r(31.0), Easing.in(Easing.quad));
  const ok2 = useMola(r(31.1), 10);
  const passo1 = useMola(r(32.5), 11);
  const passo2 = useMola(r(33.9), 11);
  const nota = faixa(f, r(34.2), r(34.8));
  const arco = Math.sin(viagem * Math.PI) * -150;
  return (
    <AbsoluteFill style={{background: cor.branco, fontFamily: fonte, color: cor.vinho}}>
      <div style={{position: 'absolute', left: 80, top: 250, fontSize: 70, fontWeight: 900, opacity: titulo,
        transform: `translateY(${(1 - titulo) * 40}px)`}}>Funciona assim</div>

      {/* passo 1: repasse */}
      <div style={{position: 'absolute', left: 80, top: 380, width: 240, height: 230, borderRadius: 12, background: cor.fundoSuave,
        border: `4px solid ${cor.malva}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8,
        transform: `scale(${cards})`}}>
        <IconePessoa c={cor.vinho} size={90} /><div style={{fontSize: 40, fontWeight: 800}}>Você</div>
      </div>
      <div style={{position: 'absolute', left: 640, top: 380, width: 280, height: 230, borderRadius: 12, background: cor.vinho, color: cor.branco,
        display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontSize: 40, fontWeight: 800, lineHeight: 1.15,
        transform: `scale(${cards * (1 + ok1 * 0.06 - Math.max(0, ok1 - 1) * 0.06)})`}}>
        Projeto<br />cultural
      </div>
      <svg width={1080} height={700} style={{position: 'absolute', left: 0, top: 0}}>
        <path d="M330 495 Q 480 330 630 495" fill="none" stroke={cor.malva} strokeWidth={6} strokeDasharray="12 14" opacity={cards * (1 - ok1)} />
      </svg>
      <Bloco100 size={170} style={{position: 'absolute', left: interpolate(viagem, [0, 1], [115, 695]), top: 410 + arco,
        opacity: viagem > 0.02 && viagem < 0.98 ? 1 : 0, transform: `rotate(${viagem * 360}deg)`}} />
      <div style={{position: 'absolute', left: 80, top: 640, fontSize: 42, fontWeight: 700, opacity: ok1,
        transform: `translateY(${(1 - ok1) * 20}px)`}}>
        <span style={{color: cor.rosa, fontWeight: 900}}>R$100</span> destinados ao projeto
      </div>

      {/* passo 2: abatimento dentro do limite */}
      <div style={{position: 'absolute', left: 80, top: 790, width: 840, height: 110, opacity: limite}}>
        <div style={{position: 'absolute', inset: 0, borderRadius: 12, background: cor.fundoSuave, border: `4px solid ${cor.malva}`, overflow: 'hidden'}}>
          <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: interpolate(ok2, [0, 1], [840, 600], clamp), background: cor.vinho}} />
        </div>
        <div style={{position: 'absolute', left: 30, top: 0, bottom: 0, display: 'flex', alignItems: 'center', color: cor.branco, fontSize: 36, fontWeight: 800}}>
          Seu imposto devido
        </div>
        {/* marcador do limite */}
        <div style={{position: 'absolute', left: 560, top: -40, bottom: -10, borderLeft: `5px dashed ${cor.rosa}`}} />
        <div style={{position: 'absolute', left: 575, top: -54, fontSize: 28, fontWeight: 800, color: cor.rosa}}>seu limite</div>
      </div>
      <div style={{position: 'absolute', left: 660, top: interpolate(queda, [0, 1], [640, 755]), opacity: limite * (1 - ok2 * 0.999)}}>
        <Moeda giro={0} size={180} texto="R$100" />
      </div>
      <div style={{position: 'absolute', left: 80, top: 930, fontSize: 42, fontWeight: 700, opacity: ok2,
        display: 'flex', alignItems: 'center', gap: 16}}>
        <IconeCheck p={ok2} c={cor.rosa} size={50} />
        <span><span style={{color: cor.rosa, fontWeight: 900}}>R$100</span> abatidos do imposto</span>
      </div>

      {/* linha do tempo */}
      <div style={{position: 'absolute', left: 80, top: 1040, width: 840, display: 'flex', alignItems: 'center', gap: 0}}>
        {[['1', 'Repasse', 'primeiro', passo1], ['2', 'Abatimento', 'depois, na declaração', passo2]].map(([n, a, b, p], i) => (
          <React.Fragment key={n as string}>
            {i === 1 && <div style={{flex: 1, height: 6, background: cor.malva, margin: '0 18px', transform: `scaleX(${passo2})`, transformOrigin: 'left'}} />}
            <div style={{display: 'flex', alignItems: 'center', gap: 14, opacity: 0.25 + 0.75 * (p as number)}}>
              <div style={{width: 70, height: 70, borderRadius: 999, background: cor.rosa, color: cor.branco, fontSize: 38, fontWeight: 900,
                display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${0.8 + (p as number) * 0.2})`}}>{n}</div>
              <div style={{lineHeight: 1.15}}>
                <div style={{fontSize: 34, fontWeight: 900}}>{a}</div>
                <div style={{fontSize: 24, fontWeight: 600, color: cor.ameixa}}>{b}</div>
              </div>
            </div>
          </React.Fragment>
        ))}
      </div>
      <div style={{position: 'absolute', left: 80, right: 160, top: 1170, fontSize: 28, fontWeight: 600, color: cor.ameixa, opacity: Math.max(nota, ok2 * 0.999)}}>
        Projetos do artigo 18 da Lei Rouanet, dentro do limite aplicável.
      </div>
    </AbsoluteFill>
  );
};

/* ================= 6. LELLA LIGEIRA: ingresso, largada, F1, pista, palco ================= */
const Ingresso: React.FC = () => (
  <div style={{position: 'relative', width: 700, height: 300, background: cor.branco, borderRadius: 12, fontFamily: fonte, color: cor.vinho, display: 'flex'}}>
    <div style={{flex: 1, padding: '44px 50px', borderRight: `6px dashed ${cor.malva}`}}>
      <div style={{fontSize: 26, fontWeight: 700, letterSpacing: '0.08em', color: cor.ameixa}}>INGRESSO · LELLA LIGEIRA</div>
      <div style={{fontSize: 70, fontWeight: 900, color: cor.rosa, lineHeight: 1.02, marginTop: 10}}>Sessão<br />gratuita</div>
    </div>
    <div style={{width: 170, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <Img src={staticFile('img/roma-solida-rosa.png')} style={{width: 120}} />
    </div>
    {[-1, 1].map((d) => (
      <div key={d} style={{position: 'absolute', left: 512, [d < 0 ? 'top' : 'bottom']: -24, width: 48, height: 48, borderRadius: 999, background: cor.rosa}} />
    ))}
  </div>
);

const Roda: React.FC<{cx: number; cy: number; r: number; giro: number}> = ({cx, cy, r, giro}) => (
  <g transform={`translate(${cx} ${cy}) rotate(${giro})`}>
    <circle r={r} fill={cor.vinho} />
    <circle r={r * 0.55} fill="none" stroke={cor.branco} strokeWidth={5} />
    {[0, 60, 120].map((a) => <line key={a} x1={-r * 0.5} x2={r * 0.5} y1={0} y2={0} stroke={cor.branco} strokeWidth={5} transform={`rotate(${a})`} />)}
  </g>
);

// Carro de Fórmula 1 dos anos 1970, visto de lado: bico longo, asa traseira alta, pneus traseiros largos.
const CarroF1: React.FC<{giro: number; largura?: number}> = ({giro, largura = 520}) => (
  <svg width={largura} height={largura * 0.36} viewBox="0 0 520 190" style={{overflow: 'visible'}}>
    <rect x={18} y={22} width={92} height={18} rx={4} fill={cor.vinho} />
    <rect x={58} y={38} width={10} height={50} fill={cor.vinho} />
    <path d="M40 120 L58 84 L190 78 L232 52 L284 50 L300 78 L440 98 L506 120 L506 134 L40 134 Z" fill={cor.branco} />
    <path d="M300 82 L440 100 L470 112 L300 112 Z" fill={cor.rosa} />
    <rect x={470} y={128} width={50} height={10} rx={3} fill={cor.vinho} />
    <circle cx={258} cy={52} r={20} fill={cor.rosa} />
    <path d="M262 42 h16 a6 6 0 0 1 0 12 h-16 Z" fill={cor.vinho} />
    <circle cx={190} cy={106} r={20} fill={cor.rosa} />
    <Roda cx={110} cy={136} r={52} giro={giro} />
    <Roda cx={430} cy={146} r={40} giro={giro} />
  </svg>
);

const Semaforo: React.FC<{acesas: number; apagou: boolean}> = ({acesas, apagou}) => (
  <div style={{display: 'flex', gap: 22, padding: '26px 34px', background: cor.vinho, borderRadius: 24}}>
    {Array.from({length: 5}).map((_, i) => (
      <div key={i} style={{width: 120, height: 120, borderRadius: 999, background: !apagou && i < acesas ? '#ff3b4e' : '#3d1523',
        boxShadow: !apagou && i < acesas ? '0 0 40px #ff3b4e' : 'none', border: `6px solid #2a0d18`}} />
    ))}
  </div>
);

// Pista: duas cúbicas que terminam no chão do palco
const P = [[-200, 860], [260, 860], [380, 640], [660, 700], [940, 760], [900, 1010], [540, 1050]];
const bez = (a: number[], b: number[], c: number[], d: number[], t: number) =>
  [0, 1].map((k) => (1 - t) ** 3 * a[k] + 3 * (1 - t) ** 2 * t * b[k] + 3 * (1 - t) * t ** 2 * c[k] + t ** 3 * d[k]);
const naPista = (t: number) => (t < 0.5 ? bez(P[0], P[1], P[2], P[3], t * 2) : bez(P[3], P[4], P[5], P[6], (t - 0.5) * 2));
const PISTA = `M${P[0]} C${P[1]} ${P[2]} ${P[3]} C${P[4]} ${P[5]} ${P[6]}`;

const CenaLella: React.FC = () => {
  const f = useCurrentFrame();
  const r = (x: number) => rel('lella', x);
  const ing = useMola(r(35.8), 11);
  const ingSai = faixa(f, r(36.5), r(36.9));
  const semIn = useMola(r(36.7), 13);
  const acesas = Math.floor(interpolate(f, [r(36.9), r(38.1) + 1], [1, 5.99], clamp));
  const apagou = f >= r(38.6);
  const semSai = faixa(f, r(38.8), r(39.2));
  const corrida = faixa(f, r(38.65), r(42.0), Easing.inOut(Easing.sin));
  const tit = useMola(r(39.0), 11);
  const palco = useMola(r(41.6), 13);
  const abre = faixa(f, r(42.6), r(43.6));
  const sess = useMola(r(43.2), 11);
  const [cx, cy] = naPista(corrida);
  const [nx, ny] = naPista(Math.min(1, corrida + 0.01));
  const ang = (Math.atan2(ny - cy, nx - cx) * 180) / Math.PI;
  const vira = nx < cx ? -1 : 1;
  const comp = 1900;
  const vel = corrida > 0 && corrida < 1 ? 1 : 0;
  return (
    <AbsoluteFill style={{background: cor.rosa, fontFamily: fonte, color: cor.branco, transform: tremida(f, r(38.6), 10)}}>
      <Img src={staticFile('img/sementes-branco.png')} style={{position: 'absolute', width: 640, left: -240, top: 1080, opacity: 0.18}} />
      {/* bandeira quadriculada de fundo */}
      <div style={{position: 'absolute', right: -60, top: 160, width: 340, height: 220, opacity: 0.14 * palco,
        background: `repeating-conic-gradient(${cor.branco} 0 25%, transparent 0 50%) 0 0 / 68px 68px`, transform: 'rotate(-8deg)'}} />
      {/* ingresso */}
      <div style={{position: 'absolute', left: 190, top: 560, opacity: 1 - ingSai,
        transform: `scale(${ing * (1 - ingSai * 0.5)}) translateY(${ingSai * -500}px) rotate(${(1 - ing) * -10}deg)`}}>
        <Ingresso />
      </div>
      {/* semáforo de largada */}
      <div style={{position: 'absolute', left: 120, top: 560, opacity: semIn * (1 - semSai), transform: `translateY(${(1 - semIn) * -300 - semSai * 300}px)`}}>
        <Semaforo acesas={acesas} apagou={apagou} />
        <div style={{textAlign: 'center', fontSize: 40, fontWeight: 900, marginTop: 24, letterSpacing: '0.08em', opacity: apagou ? 1 : 0}}>LARGADA!</div>
      </div>
      {/* pista zebrada */}
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <path d={PISTA} fill="none" stroke={cor.vinho} strokeWidth={70} strokeLinecap="round" strokeDasharray={comp}
          strokeDashoffset={comp * (1 - corrida)} opacity={1 - palco * 0.5} />
        <path d={PISTA} fill="none" stroke={cor.branco} strokeWidth={6} strokeDasharray="30 26" opacity={(corrida > 0 ? 1 : 0) * (1 - palco * 0.5)}
          style={{clipPath: 'none'}} strokeDashoffset={0} />
      </svg>
      {/* palco no fim da pista */}
      <div style={{position: 'absolute', left: 140, top: 830, opacity: palco, transform: `scale(${0.7 + palco * 0.3})`, transformOrigin: 'center bottom'}}>
        <Palco abre={abre} largura={800} altura={360} />
      </div>
      {/* carro */}
      {corrida > 0 && (
        <div style={{position: 'absolute', left: cx - 170, top: cy - 105, transform: `rotate(${ang * 0.6}deg) scaleX(${vira})`, transformOrigin: '170px 105px'}}>
          {vel ? [0, 1, 2].map((i) => (
            <div key={i} style={{position: 'absolute', left: -120 - i * 40, top: 30 + i * 28, width: 110, height: 8, borderRadius: 9, background: cor.branco, opacity: 0.7 - i * 0.2}} />
          )) : null}
          <CarroF1 giro={f * 30 * vel} largura={340} />
        </div>
      )}
      {/* título */}
      <div style={{position: 'absolute', left: 80, right: 140, top: 250, opacity: tit, transform: `translateX(${(1 - tit) * -300}px)`}}>
        <div style={{fontSize: 30, fontWeight: 700, letterSpacing: '0.08em'}}>ROMÃ ATÔMICA APRESENTA</div>
        <div style={{fontSize: 130, fontWeight: 900, lineHeight: 0.92, marginTop: 12, letterSpacing: '-0.03em', fontStyle: 'italic'}}>Lella<br />Ligeira</div>
        <div style={{fontSize: 36, fontWeight: 600, marginTop: 20, lineHeight: 1.3}}>Espetáculo sobre a piloto Lella Lombardi</div>
      </div>
      <div style={{position: 'absolute', left: 80, top: 1220, opacity: sess, transform: `translateY(${(1 - sess) * 40}px)`}}>
        <Pilula bg={cor.branco} fg={cor.vinho} size={36} style={{fontWeight: 800}}>Sessões gratuitas em teatros e escolas</Pilula>
      </div>
    </AbsoluteFill>
  );
};

/* ================= 7. COMPARTILHE ================= */
const CenaCompartilhe: React.FC = () => {
  const f = useCurrentFrame();
  const r = (x: number) => rel('compartilhe', x);
  const tit = useMola(r(45.5), 12);
  const cel = useMola(r(45.7), 14);
  const folha = faixa(f, r(46.0), r(46.4));
  const contatos: [string, React.ReactNode, number][] = [
    ['Família', <IconePessoa c={cor.vinho} size={64} />, 46.6],
    ['Contabilidade', <IconePredio c={cor.vinho} size={64} />, 47.2],
    ['Financeiro', <IconePredio c={cor.vinho} size={64} />, 47.8],
  ];
  return (
    <AbsoluteFill style={{background: cor.vinho, fontFamily: fonte, color: cor.branco}}>
      <div style={{position: 'absolute', left: 80, right: 140, top: 250, opacity: tit, transform: `translateY(${(1 - tit) * 40}px)`}}>
        <div style={{fontSize: 80, fontWeight: 900, lineHeight: 1.02}}>Compartilhe com quem cuida do IR</div>
      </div>
      {/* celular */}
      <div style={{position: 'absolute', left: 230, top: 520, width: 560, height: 740, borderRadius: 60, background: '#2c0f1a',
        border: `10px solid ${cor.vinhoSuave}`, overflow: 'hidden', transform: `translateY(${(1 - cel) * 900}px)`}}>
        <div style={{position: 'absolute', inset: 0, background: cor.rosa, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <Img src={staticFile('img/roma-corte-branco.png')} style={{width: 340, opacity: 0.9}} />
        </div>
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 440, background: cor.branco, borderRadius: '36px 36px 0 0',
          transform: `translateY(${(1 - folha) * 460}px)`, padding: '30px 36px', boxSizing: 'border-box', color: cor.vinho}}>
          <div style={{width: 90, height: 8, borderRadius: 9, background: '#e6d5dc', margin: '0 auto 26px'}} />
          <div style={{fontSize: 30, fontWeight: 800, marginBottom: 20}}>Enviar para</div>
          {contatos.map(([nome, ic, t]) => {
            const toque = faixa(f, r(t), r(t + 0.3));
            return (
              <div key={nome} style={{display: 'flex', alignItems: 'center', gap: 18, padding: '12px 0', borderBottom: '2px solid #f0e4e9'}}>
                <div style={{width: 76, height: 76, borderRadius: 999, background: cor.fundoSuave, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{ic}</div>
                <div style={{flex: 1, fontSize: 32, fontWeight: 700}}>{nome}</div>
                <div style={{padding: '10px 22px', borderRadius: 999, fontSize: 24, fontWeight: 800,
                  background: toque > 0.5 ? cor.rosa : cor.fundoSuave, color: toque > 0.5 ? cor.branco : cor.vinho,
                  transform: `scale(${1 + Math.sin(toque * Math.PI) * 0.15})`}}>{toque > 0.5 ? 'Enviado' : 'Enviar'}</div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ================= 8. MARCA + CTA ================= */
const CenaMarca: React.FC = () => {
  const f = useCurrentFrame();
  const r = (x: number) => rel('marca', x);
  const logo = useMola(r(49.4), 13);
  const cta = useMola(r(50.3), 11);
  const bio = useMola(r(51.6), 13);
  const toque = faixa(f, r(52.5), r(52.8));
  const pulso = 1 + Math.sin(Math.max(0, f - r(52.8)) / 5) * 0.03 * (f > r(52.8) ? 1 : 0);
  return (
    <AbsoluteFill style={{background: cor.branco, fontFamily: fonte, color: cor.vinho}}>
      <Img src={staticFile('img/roma-solida-rosa.png')} style={{position: 'absolute', width: 720, right: -320, top: 980,
        transform: `rotate(${-14 + f * 0.05}deg) scale(${logo})`}} />
      <Img src={staticFile('img/logo-rosa.svg')} style={{position: 'absolute', left: 80, top: 260, width: 520,
        opacity: logo, transform: `scale(${0.85 + logo * 0.15})`, transformOrigin: 'left top'}} />
      <div style={{position: 'absolute', left: 80, top: 670, opacity: cta, transform: `translateX(${(1 - cta) * -200}px)`}}>
        <Pilula bg={cor.rosa} fg={cor.branco} size={62} style={{fontWeight: 900}}>Apoie Lella Ligeira</Pilula>
      </div>
      {/* bio simulada */}
      <div style={{position: 'absolute', left: 80, top: 820, width: 700, padding: '30px 36px', boxSizing: 'border-box', borderRadius: 12,
        background: cor.fundoSuave, border: `4px solid ${cor.malva}`, opacity: bio, transform: `translateY(${(1 - bio) * 60}px)`}}>
        <div style={{fontSize: 28, fontWeight: 700, color: cor.ameixa}}>Formulário no link da bio</div>
        <div style={{marginTop: 16, display: 'inline-flex', alignItems: 'center', gap: 14, fontSize: 44, fontWeight: 900, color: cor.rosa,
          transform: `scale(${pulso})`, transformOrigin: 'left center'}}>
          <svg width={46} height={46} viewBox="0 0 24 24" fill="none" stroke={cor.rosa} strokeWidth={2.6} strokeLinecap="round">
            <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
          </svg>
          Quero apoiar
        </div>
        {/* toque do dedo */}
        <div style={{position: 'absolute', left: 230, top: 110, width: 90, height: 90, borderRadius: 999, background: cor.vinho,
          opacity: toque > 0 && toque < 1 ? 0.35 : 0, transform: `scale(${0.5 + toque * 1.2})`}} />
      </div>
    </AbsoluteFill>
  );
};

/* ================= LEGENDAS ================= */
const Legendas: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / 30;
  const atual = LEGENDAS.find(([a, b]) => t >= a && t < b + 0.15);
  if (!atual || atual[0] < 2.8) return null; // na abertura a pergunta já está inteira na tela
  const e = interpolate(t - atual[0], [0, 0.12], [0, 1], clamp);
  return (
    <div style={{position: 'absolute', left: 80, right: 150, top: 1300, display: 'flex', justifyContent: 'center', opacity: e,
      transform: `translateY(${(1 - e) * 12}px)`}}>
      <div style={{background: 'rgba(88,31,51,.95)', color: cor.branco, fontFamily: fonte, fontSize: 40, fontWeight: 700,
        lineHeight: 1.3, padding: '18px 30px', borderRadius: 12, textAlign: 'center', border: `3px solid ${cor.malva}`}}>
        {atual[2]}
      </div>
    </div>
  );
};

export const Reels: React.FC = () => {
  const seq = (k: Cena) => ({from: s(CENAS[k][0]), durationInFrames: s(CENAS[k][1] - CENAS[k][0])});
  return (
    <AbsoluteFill style={{background: cor.vinho}}>
      <Sequence {...seq('abertura')}><Abertura /></Sequence>
      <Sequence {...seq('documento')}><CenaDocumento /></Sequence>
      <Sequence {...seq('pf')}>
        <Cartela cena="pf" quem="Pessoa física" icone={<IconePessoa c={cor.branco} />} pct={6} tPct={14.6} base="do IR devido"
          checks={[['Tem imposto devido', 11.2], ['Faz a declaração completa', 12.4]]} extra="Doação até 31 de dezembro" />
      </Sequence>
      <Sequence {...seq('pj')}>
        <Cartela cena="pj" quem="Empresa" icone={<IconePredio c={cor.branco} />} pct={4} tPct={20.6} base="do IRPJ devido"
          checks={[['Tributada pelo Lucro Real', 18.2]]} />
      </Sequence>
      <Sequence {...seq('cem')}><CenaCem /></Sequence>
      <Sequence {...seq('lella')}><CenaLella /></Sequence>
      <Sequence {...seq('compartilhe')}><CenaCompartilhe /></Sequence>
      <Sequence {...seq('marca')}><CenaMarca /></Sequence>
      <Legendas />
      <Audio src={staticFile('audio/locucao.wav')} />
      {EFEITOS.map(([t, nome, vol], i) => (
        <Sequence key={i} from={s(t)} durationInFrames={s(3.5)}>
          <Audio src={staticFile(`sfx/${nome}.wav`)} volume={vol} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
