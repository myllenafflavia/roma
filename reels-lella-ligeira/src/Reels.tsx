import React from 'react';
import {
  AbsoluteFill, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing,
} from 'remotion';
import {cor, fonte} from './marca';
import {CENAS, LEGENDAS, s} from './roteiro';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = Easing.bezier(0.33, 0, 0.2, 1);

const useEntrada = (inicio: number, damping = 14) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: f - inicio, fps, config: {damping, mass: 0.7}});
};

const Pilula: React.FC<{bg: string; fg: string; size?: number; style?: React.CSSProperties; children: React.ReactNode}> = ({
  bg, fg, size = 40, style, children,
}) => (
  <div style={{display: 'inline-block', background: bg, color: fg, borderRadius: 999, padding: `${size * 0.35}px ${size * 0.8}px`,
    fontSize: size, fontWeight: 700, lineHeight: 1.1, ...style}}>
    {children}
  </div>
);

/* ---------- Cena 1: pergunta + cortina ---------- */
const Cortina: React.FC<{abre: number}> = ({abre}) => {
  const lado = (esq: boolean) => (
    <div style={{position: 'absolute', top: 0, bottom: 0, width: 560, [esq ? 'left' : 'right']: 0,
      transform: `translateX(${(esq ? -1 : 1) * abre * 560}px)`,
      background: `repeating-linear-gradient(90deg, ${cor.rosa} 0 70px, #a52d5f 70px 92px, ${cor.rosa} 92px 140px)`}} />
  );
  return (<>{lado(true)}{lado(false)}
    <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: 150, background: cor.rosa,
      borderBottom: `16px solid #a52d5f`, borderRadius: '0 0 50% 50% / 0 0 60px 60px'}} /></>);
};

const Abertura: React.FC = () => {
  const f = useCurrentFrame();
  const abre = interpolate(f, [18, 80], [0, 1], {...clamp, easing: ease});
  const destaque = useEntrada(12, 10);
  return (
    <AbsoluteFill style={{background: cor.vinho}}>
      <Img src={staticFile('img/roma-sementes-branco.png')} style={{position: 'absolute', width: 900, right: -260, bottom: 380,
        opacity: interpolate(f, [40, 90], [0, 0.9], clamp), transform: `rotate(-12deg) scale(${interpolate(f, [40, 120], [0.9, 1], clamp)})`}} />
      <Cortina abre={abre} />
      <div style={{position: 'absolute', left: 80, right: 160, top: 430, color: cor.branco, fontFamily: fonte}}>
        <div style={{fontSize: 92, fontWeight: 800, lineHeight: 1.05, letterSpacing: '-0.01em',
          textShadow: '0 4px 30px rgba(88,31,51,.35)'}}>Como apoiar a cultura brasileira</div>
        <div style={{marginTop: 34, transform: `scale(${0.9 + destaque * 0.1})`, transformOrigin: 'left center'}}>
          <Pilula bg={cor.branco} fg={cor.rosa} size={84} style={{fontWeight: 900}}>sem gastar R$1</Pilula>
        </div>
        <div style={{marginTop: 24, fontSize: 64, fontWeight: 800}}>a mais?</div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- Documento de IR com recorte ---------- */
const Documento: React.FC<{solta: number}> = ({solta}) => (
  <div style={{position: 'relative', width: 640, height: 760, fontFamily: fonte}}>
    <div style={{position: 'absolute', inset: 0, background: cor.branco, borderRadius: 12,
      boxShadow: '0 30px 60px rgba(88,31,51,.18)', overflow: 'hidden'}}>
      <div style={{background: cor.vinho, color: cor.branco, padding: '34px 44px', fontSize: 34, fontWeight: 800, letterSpacing: '0.08em'}}>
        IMPOSTO DE RENDA
      </div>
      <div style={{padding: '40px 44px'}}>
        {[0.9, 0.6, 0.75, 0.5, 0.82, 0.4].map((w, i) => (
          <div key={i} style={{height: 22, width: `${w * 100}%`, background: i % 3 === 0 ? cor.malva : '#e6d5dc', borderRadius: 999, marginBottom: 30}} />
        ))}
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 552, borderTop: `6px dashed ${cor.malva}`}} />
    </div>
    <Recorte style={{position: 'absolute', left: 0, top: 560,
      transform: `translate(${solta * 260}px, ${solta * -40}px) rotate(${solta * -9}deg)`,
      boxShadow: `0 ${10 + solta * 30}px ${20 + solta * 40}px rgba(88,31,51,.25)`}} />
  </div>
);

const Recorte: React.FC<{style?: React.CSSProperties}> = ({style}) => (
  <div style={{width: 640, height: 200, background: cor.rosa, borderRadius: '0 0 12px 12px', color: cor.branco,
    fontFamily: fonte, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 44px', boxSizing: 'border-box', ...style}}>
    <div style={{fontSize: 26, fontWeight: 700, letterSpacing: '0.08em', opacity: 0.9}}>PARTE DO IR DEVIDO</div>
    <div style={{fontSize: 54, fontWeight: 800, marginTop: 8}}>para a cultura</div>
  </div>
);

const CenaDocumento: React.FC = () => {
  const f = useCurrentFrame();
  const entra = useEntrada(0, 16);
  const solta = interpolate(f, [s(2.2), s(3.4)], [0, 1], {...clamp, easing: ease});
  const voa = interpolate(f, [s(5.6), s(7)], [0, 1], {...clamp, easing: Easing.in(Easing.cubic)});
  const rouanet = useEntrada(s(3.2), 12);
  return (
    <AbsoluteFill style={{background: cor.fundoSuave}}>
      <div style={{position: 'absolute', left: 80, top: 260, fontFamily: fonte, transform: `scale(${rouanet})`, transformOrigin: 'left center'}}>
        <Pilula bg={cor.vinho} fg={cor.branco} size={56} style={{fontWeight: 800}}>Lei Rouanet</Pilula>
      </div>
      <div style={{position: 'absolute', left: 120, top: 400, transform: `translateY(${(1 - entra) * 900}px) translateX(${voa * -40}px)`}}>
        <div style={{transform: `translate(${voa * 700}px, ${voa * -300}px)`}}>
          <Documento solta={solta} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- Cartelas PF / PJ ---------- */
const Cartela: React.FC<{quem: string; pct: string; base: string; chips: string[]}> = ({quem, pct, base, chips}) => {
  const f = useCurrentFrame();
  const a = useEntrada(0, 16);
  const n = useEntrada(s(1.2), 9);
  return (
    <AbsoluteFill style={{background: cor.branco, fontFamily: fonte, color: cor.vinho}}>
      <Img src={staticFile('img/sementes-rosa.png')} style={{position: 'absolute', width: 700, right: -240, top: 120, opacity: 0.18,
        transform: `rotate(${f * 0.05}deg)`}} />
      <div style={{position: 'absolute', left: 80, right: 160, top: 300, opacity: a, transform: `translateY(${(1 - a) * 40}px)`}}>
        <Pilula bg={cor.vinho} fg={cor.branco} size={48}>{quem}</Pilula>
        <div style={{marginTop: 70, fontSize: 64, fontWeight: 700}}>Até</div>
        <div style={{fontSize: 400, fontWeight: 900, color: cor.rosa, lineHeight: 0.9, letterSpacing: '-0.03em',
          transform: `scale(${n})`, transformOrigin: 'left bottom'}}>{pct}</div>
        <div style={{fontSize: 64, fontWeight: 800, marginTop: 10}}>{base}</div>
        <div style={{marginTop: 50, display: 'flex', flexDirection: 'column', gap: 22, alignItems: 'flex-start'}}>
          {chips.map((c, i) => {
            const e = interpolate(f, [s(2 + i * 0.6), s(2.5 + i * 0.6)], [0, 1], clamp);
            return (
              <div key={c} style={{opacity: e, transform: `translateX(${(1 - e) * -30}px)`}}>
                <Pilula bg={cor.fundoSuave} fg={cor.vinho} size={40} style={{border: `3px solid ${cor.malva}`}}>✓ {c}</Pilula>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- Exemplo dos R$100 ---------- */
const Bloco100: React.FC<{style?: React.CSSProperties; bg?: string}> = ({style, bg = cor.rosa}) => (
  <div style={{width: 280, height: 150, background: bg, borderRadius: 12, color: cor.branco, fontFamily: fonte,
    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 76, fontWeight: 900, ...style}}>R$100</div>
);

const CenaCem: React.FC = () => {
  const f = useCurrentFrame();
  const t1 = interpolate(f, [s(1.6), s(3.2)], [0, 1], {...clamp, easing: ease});
  const ok1 = interpolate(f, [s(3.2), s(3.6)], [0, 1], clamp);
  const p2 = interpolate(f, [s(4.6), s(5.2)], [0, 1], clamp);
  const cai = interpolate(f, [s(5.6), s(7)], [0, 1], {...clamp, easing: Easing.in(Easing.quad)});
  const ok2 = interpolate(f, [s(7), s(7.6)], [0, 1], clamp);
  const nota = interpolate(f, [s(8.5), s(9.2)], [0, 1], clamp);
  const titulo = useEntrada(0, 16);
  return (
    <AbsoluteFill style={{background: cor.branco, fontFamily: fonte, color: cor.vinho}}>
      <div style={{position: 'absolute', left: 80, top: 260, fontSize: 64, fontWeight: 800, opacity: titulo}}>Funciona assim</div>

      {/* Passo 1: repasse */}
      <div style={{position: 'absolute', left: 80, top: 390, fontSize: 36, fontWeight: 700, color: cor.rosa, letterSpacing: '0.06em'}}>1. REPASSE</div>
      <div style={{position: 'absolute', left: 80, top: 450, width: 220, height: 220, borderRadius: 999, background: cor.fundoSuave,
        border: `4px solid ${cor.malva}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 44, fontWeight: 800}}>Você</div>
      <div style={{position: 'absolute', left: 640, top: 450, width: 280, height: 220, borderRadius: 12, background: cor.vinho, color: cor.branco,
        display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontSize: 40, fontWeight: 800, lineHeight: 1.15}}>
        Projeto<br />cultural
      </div>
      <Bloco100 style={{position: 'absolute', top: 485, left: interpolate(t1, [0, 1], [180, 640]),
        opacity: interpolate(t1, [0, 0.05, 0.9, 1], [0, 1, 1, 0])}} />
      <div style={{position: 'absolute', left: 80, top: 700, fontSize: 40, fontWeight: 700, opacity: ok1}}>
        <span style={{color: cor.rosa, fontWeight: 900}}>R$100</span> destinados ao projeto
      </div>

      {/* Passo 2: abatimento */}
      <div style={{position: 'absolute', left: 80, top: 820, fontSize: 36, fontWeight: 700, color: cor.rosa, letterSpacing: '0.06em', opacity: p2}}>
        2. ABATIMENTO NA DECLARAÇÃO
      </div>
      <div style={{position: 'absolute', left: 80, top: 1000, width: 840, height: 110, borderRadius: 12, background: cor.fundoSuave,
        border: `4px solid ${cor.malva}`, overflow: 'hidden', opacity: p2}}>
        <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: interpolate(ok2, [0, 1], [840, 560]), background: cor.vinho}} />
        <div style={{position: 'absolute', left: 30, top: 0, bottom: 0, display: 'flex', alignItems: 'center', color: cor.branco, fontSize: 38, fontWeight: 800}}>
          Seu imposto devido
        </div>
      </div>
      <Bloco100 bg={cor.rosa} style={{position: 'absolute', left: 640, width: 280, height: 110, fontSize: 60,
        top: interpolate(cai, [0, 1], [880, 1000]), opacity: p2 * interpolate(ok2, [0, 1], [1, 0.9])}} />
      <div style={{position: 'absolute', left: 80, top: 1130, fontSize: 40, fontWeight: 700, opacity: ok2}}>
        <span style={{color: cor.rosa, fontWeight: 900}}>R$100</span> abatidos do imposto
      </div>

      <div style={{position: 'absolute', left: 80, right: 160, top: 1206, fontSize: 30, fontWeight: 600, color: cor.ameixa, opacity: nota}}>
        Projetos do artigo 18 da Lei Rouanet, dentro do limite aplicável.
      </div>
    </AbsoluteFill>
  );
};

/* ---------- Lella Ligeira: ingresso, bicicleta, pista, palco ---------- */
const Ingresso: React.FC<{style?: React.CSSProperties}> = ({style}) => (
  <div style={{position: 'relative', width: 700, height: 300, background: cor.branco, borderRadius: 12, fontFamily: fonte,
    color: cor.vinho, display: 'flex', ...style}}>
    <div style={{flex: 1, padding: '44px 50px', borderRight: `6px dashed ${cor.malva}`}}>
      <div style={{fontSize: 26, fontWeight: 700, letterSpacing: '0.08em', color: cor.ameixa}}>INGRESSO</div>
      <div style={{fontSize: 66, fontWeight: 900, color: cor.rosa, lineHeight: 1.05, marginTop: 10}}>Sessão<br />gratuita</div>
    </div>
    <div style={{width: 170, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <Img src={staticFile('img/roma-solida-rosa.png')} style={{width: 120}} />
    </div>
    {[-1, 1].map((d) => (
      <div key={d} style={{position: 'absolute', left: 512, [d < 0 ? 'top' : 'bottom']: -24, width: 48, height: 48, borderRadius: 999, background: cor.rosa}} />
    ))}
  </div>
);

const Roda: React.FC<{cx: number; cy: number; giro: number}> = ({cx, cy, giro}) => (
  <g transform={`translate(${cx} ${cy}) rotate(${giro})`}>
    <circle r={92} fill="none" stroke={cor.branco} strokeWidth={14} />
    {[0, 45, 90, 135].map((a) => (
      <line key={a} x1={-86} y1={0} x2={86} y2={0} stroke={cor.branco} strokeWidth={4} transform={`rotate(${a})`} />
    ))}
    <circle r={12} fill={cor.branco} />
  </g>
);

const Bicicleta: React.FC<{giro: number}> = ({giro}) => (
  <svg width={520} height={320} viewBox="0 0 520 320" style={{overflow: 'visible'}}>
    <Roda cx={110} cy={210} giro={giro} />
    <Roda cx={410} cy={210} giro={giro} />
    <g fill="none" stroke={cor.branco} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round">
      <path d="M110 210 L220 90 L360 90 L410 210" />
      <path d="M220 90 L260 210 L360 90" />
      <path d="M260 210 L110 210" />
      <path d="M200 60 L250 60" />
      <path d="M360 90 L350 40 L395 30" />
    </g>
  </svg>
);

const Palco: React.FC<{abre: number}> = ({abre}) => (
  <div style={{position: 'absolute', left: 80, width: 840, top: 820, height: 380}}>
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 70, background: cor.vinho, borderRadius: 12}} />
    <div style={{position: 'absolute', left: 30, right: 30, top: 0, bottom: 70, background: cor.vinhoSuave, overflow: 'hidden'}}>
      {[-1, 1].map((d) => (
        <div key={d} style={{position: 'absolute', top: 0, bottom: 0, width: '50%', [d < 0 ? 'left' : 'right']: 0,
          transform: `translateX(${d * abre * 72}%)`,
          background: `repeating-linear-gradient(90deg, ${cor.vinho} 0 50px, #4a1a2b 50px 66px)`}} />
      ))}
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 56, background: cor.vinho}} />
    </div>
  </div>
);

const CenaLella: React.FC = () => {
  const f = useCurrentFrame();
  const ing = useEntrada(0, 12);
  const sai = interpolate(f, [s(2.8), s(3.6)], [0, 1], {...clamp, easing: ease});
  const bx = interpolate(f, [s(3.2), s(6)], [-560, 1100], {...clamp, easing: Easing.inOut(Easing.quad)});
  const pista = interpolate(f, [s(3.6), s(6.4)], [0, 1], {...clamp, easing: ease});
  const palco = interpolate(f, [s(6), s(6.8)], [0, 1], clamp);
  const abre = interpolate(f, [s(6.6), s(8)], [0, 1], {...clamp, easing: ease});
  const tit = useEntrada(s(6.4), 11);
  const comprimento = 2200;
  return (
    <AbsoluteFill style={{background: cor.rosa, fontFamily: fonte, color: cor.branco}}>
      <Img src={staticFile('img/sementes-branco.png')} style={{position: 'absolute', width: 640, left: -220, top: 1040, opacity: 0.22}} />
      {/* ingresso */}
      <div style={{position: 'absolute', left: 190, top: 560,
        transform: `scale(${ing * (1 - sai * 0.4)}) translateY(${sai * -900}px) rotate(${(1 - ing) * -8}deg)`, opacity: 1 - sai}}>
        <Ingresso />
      </div>
      {/* pista */}
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <path d="M-40 830 C 260 830, 380 650, 640 700 S 1000 900, 820 980 S 300 1000, 500 1060"
          fill="none" stroke={cor.branco} strokeWidth={18} strokeLinecap="round" strokeDasharray={`${comprimento}`}
          strokeDashoffset={comprimento * (1 - pista)} opacity={1 - palco * 0.6} />
        <path d="M-40 830 C 260 830, 380 650, 640 700 S 1000 900, 820 980 S 300 1000, 500 1060"
          fill="none" stroke={cor.vinho} strokeWidth={4} strokeDasharray="26 22" opacity={pista * (1 - palco * 0.6)} />
      </svg>
      {/* bicicleta */}
      <div style={{position: 'absolute', left: bx, top: 560}}>
        <Bicicleta giro={f * 14} />
      </div>
      {/* palco */}
      <div style={{opacity: palco, transform: `translateY(${(1 - palco) * 60}px)`}}>
        <Palco abre={abre} />
      </div>
      <div style={{position: 'absolute', left: 80, right: 160, top: 280, opacity: tit, transform: `translateY(${(1 - tit) * 40}px)`}}>
        <div style={{fontSize: 30, fontWeight: 700, letterSpacing: '0.08em'}}>ROMÃ ATÔMICA APRESENTA</div>
        <div style={{fontSize: 128, fontWeight: 900, lineHeight: 0.95, marginTop: 14, letterSpacing: '-0.02em'}}>Lella<br />Ligeira</div>
        <div style={{fontSize: 36, fontWeight: 600, marginTop: 22, lineHeight: 1.3}}>Espetáculo sobre a piloto Lella Lombardi</div>
      </div>
      <div style={{position: 'absolute', left: 80, top: 1220, opacity: abre}}>
        <Pilula bg={cor.branco} fg={cor.vinho} size={38}>Sessões gratuitas em teatros e escolas</Pilula>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- Final ---------- */
const CenaCompartilhe: React.FC = () => {
  const a = useEntrada(0, 13);
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: cor.vinho, fontFamily: fonte, color: cor.branco}}>
      <svg width={220} height={220} viewBox="0 0 24 24" style={{position: 'absolute', left: 80, top: 330,
        transform: `translate(${a * 20 + Math.sin(f / 8) * 6}px, ${-a * 20}px)`, opacity: a}}>
        <path d="M3 11.5 21 3l-8.5 18-2.2-7.3L3 11.5Z" fill="none" stroke={cor.destaqueVinho} strokeWidth={1.6} strokeLinejoin="round" />
      </svg>
      <div style={{position: 'absolute', left: 80, right: 160, top: 620, opacity: a, transform: `translateY(${(1 - a) * 50}px)`}}>
        <div style={{fontSize: 104, fontWeight: 900, lineHeight: 1.02, letterSpacing: '-0.01em'}}>Compartilhe com quem cuida do IR</div>
        <div style={{fontSize: 44, fontWeight: 600, marginTop: 30, color: cor.textoSuaveVinho}}>na sua casa ou na empresa</div>
      </div>
    </AbsoluteFill>
  );
};

const CenaMarca: React.FC = () => {
  const logo = useEntrada(0, 14);
  const cta = useEntrada(s(0.8), 12);
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: cor.branco, fontFamily: fonte, color: cor.vinho}}>
      <Img src={staticFile('img/roma-solida-rosa.png')} style={{position: 'absolute', width: 760, right: -300, top: 860,
        transform: `rotate(${-14 + f * 0.04}deg)`, opacity: logo}} />
      <Img src={staticFile('img/logo-rosa.svg')} style={{position: 'absolute', left: 80, top: 300, width: 560,
        opacity: logo, transform: `scale(${0.92 + logo * 0.08})`, transformOrigin: 'left top'}} />
      <div style={{position: 'absolute', left: 80, right: 160, top: 760, opacity: cta, transform: `translateY(${(1 - cta) * 40}px)`}}>
        <Pilula bg={cor.rosa} fg={cor.branco} size={60} style={{fontWeight: 800}}>Apoie Lella Ligeira</Pilula>
        <div style={{fontSize: 56, fontWeight: 800, marginTop: 40, lineHeight: 1.1}}>Formulário no<br />link da bio</div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- Legendas ---------- */
const Legendas: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / 30;
  const atual = LEGENDAS.find(([a, b]) => t >= a && t < b);
  if (!atual || atual[0] < 4) return null; // na abertura a pergunta já está inteira na tela
  const [a] = atual;
  const e = interpolate(t - a, [0, 0.15], [0, 1], clamp);
  return (
    <div style={{position: 'absolute', left: 80, right: 160, top: 1300, display: 'flex', justifyContent: 'center', opacity: e}}>
      <div style={{background: 'rgba(88,31,51,.94)', color: cor.branco, fontFamily: fonte, fontSize: 40, fontWeight: 700,
        lineHeight: 1.3, padding: '18px 30px', borderRadius: 12, textAlign: 'center', border: `3px solid ${cor.malva}`}}>
        {atual[2]}
      </div>
    </div>
  );
};

export const Reels: React.FC = () => {
  const seq = (k: keyof typeof CENAS) => ({from: s(CENAS[k][0]), durationInFrames: s(CENAS[k][1] - CENAS[k][0])});
  return (
    <AbsoluteFill style={{background: cor.vinho}}>
      <Sequence {...seq('abertura')}><Abertura /></Sequence>
      <Sequence {...seq('documento')}><CenaDocumento /></Sequence>
      <Sequence {...seq('pf')}>
        <Cartela quem="Pessoa física" pct="6%" base="do IR devido" chips={['Declaração completa', 'Doação até 31 de dezembro']} />
      </Sequence>
      <Sequence {...seq('pj')}>
        <Cartela quem="Empresa no Lucro Real" pct="4%" base="do IRPJ devido" chips={['Tributação pelo Lucro Real']} />
      </Sequence>
      <Sequence {...seq('cem')}><CenaCem /></Sequence>
      <Sequence {...seq('lella')}><CenaLella /></Sequence>
      <Sequence from={s(51)} durationInFrames={s(4)}><CenaCompartilhe /></Sequence>
      <Sequence from={s(55)} durationInFrames={s(5)}><CenaMarca /></Sequence>
      <Legendas />
    </AbsoluteFill>
  );
};
