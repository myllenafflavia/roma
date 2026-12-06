import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {cor, fonte} from './marca';

// Carrossel de Natal 1080 x 1350: cartinha montada numa mesa de produção.
const mao = '"Caveat", cursive'; // só para anotações à mão, nunca para a marca
const papel = '#fbf8f3';
const fita = 'rgba(232, 220, 196, 0.92)';
const marca = 'rgba(235, 166, 195, 0.65)'; // marca-texto no rosa clareado do tema Vinho

const xadrez = (tam: number, a = 0.55) =>
  `linear-gradient(90deg, rgba(183,51,106,${a}) 50%, transparent 50%) 0 0 / ${tam}px ${tam}px, ` +
  `linear-gradient(rgba(183,51,106,${a}) 50%, transparent 50%) 0 0 / ${tam}px ${tam}px, ${cor.branco}`;

const Textura: React.FC<{op?: number; seed?: number}> = ({op = 0.35, seed = 3}) => (
  <svg width="100%" height="100%" style={{position: 'absolute', inset: 0, mixBlendMode: 'multiply', opacity: op, pointerEvents: 'none'}}>
    <filter id={`p${seed}`}>
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={3} seed={seed} />
      <feColorMatrix values="0 0 0 0 0.55  0 0 0 0 0.47  0 0 0 0 0.42  0 0 0 0.22 0" />
    </filter>
    <rect width="100%" height="100%" filter={`url(#p${seed})`} />
  </svg>
);

const Mesa: React.FC<{children: React.ReactNode}> = ({children}) => (
  <AbsoluteFill style={{background: '#e9dde2', overflow: 'hidden'}}>
    <Textura op={0.6} seed={9} />
    <Img src={staticFile('img/sementes-malva.png')} style={{position: 'absolute', width: 420, right: -150, top: -120, opacity: 0.18, transform: 'rotate(20deg)'}} />
    {children}
  </AbsoluteFill>
);

const Fita: React.FC<{w?: number; h?: number; style?: React.CSSProperties}> = ({w = 150, h = 46, style}) => (
  <div style={{position: 'absolute', width: w, height: h, background: fita, boxShadow: '0 1px 2px rgba(0,0,0,.08)',
    clipPath: 'polygon(0 8%, 4% 0, 8% 10%, 12% 0, 88% 0, 92% 12%, 96% 0, 100% 10%, 100% 90%, 96% 100%, 92% 88%, 88% 100%, 12% 100%, 8% 90%, 4% 100%, 0 92%)', ...style}} />
);

const Folha: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <div style={{position: 'absolute', left: 70, right: 70, top: 70, bottom: 70, background: papel, borderRadius: 6,
    boxShadow: '0 2px 4px rgba(88,31,51,.08), 0 24px 50px rgba(88,31,51,.16)', overflow: 'hidden', ...style}}>
    <Textura op={0.3} />
    {children}
  </div>
);

// aba de papel xadrez presa na folha (volta da capa)
const Aba: React.FC = () => (
  <div style={{position: 'absolute', right: 120, top: 46, transform: 'rotate(4deg)', zIndex: 3}}>
    <div style={{width: 120, height: 84, background: xadrez(28, 0.6), borderRadius: 3, boxShadow: '0 4px 10px rgba(88,31,51,.18)'}} />
    <Fita w={90} h={30} style={{left: 15, top: -12, transform: 'rotate(-6deg)'}} />
  </div>
);

const Cabecalho: React.FC = () => (
  <div style={{fontFamily: fonte, fontSize: 31, fontWeight: 600, color: cor.ameixa, lineHeight: 1.35}}>
    Neste Natal, eu não quero panetone, eu quero…
  </div>
);

const Rodape: React.FC = () => (
  <div style={{position: 'absolute', left: 80, bottom: 56, display: 'flex', alignItems: 'center', gap: 16}}>
    <Img src={staticFile('img/logo-rosa.svg')} style={{width: 130}} />
  </div>
);

// destaques feitos à mão
const Marca: React.FC<{children: React.ReactNode}> = ({children}) => (
  <span style={{background: `linear-gradient(transparent 52%, ${marca} 52%, ${marca} 90%, transparent 90%)`, color: cor.rosa,
    boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone'}}>{children}</span>
);
const Sublinha: React.FC<{children: React.ReactNode}> = ({children}) => (
  <span style={{position: 'relative', color: cor.rosa, display: 'inline-block'}}>
    {children}
    <svg viewBox="0 0 300 20" preserveAspectRatio="none" style={{position: 'absolute', left: -4, right: -4, bottom: -14, width: 'calc(100% + 8px)', height: 22}}>
      <path d="M3 12 C 60 4, 120 16, 180 8 S 270 6, 297 11" fill="none" stroke={cor.rosa} strokeWidth={5} strokeLinecap="round" />
      <path d="M20 17 C 90 11, 170 18, 280 13" fill="none" stroke={cor.rosa} strokeWidth={3} strokeLinecap="round" opacity={0.7} />
    </svg>
  </span>
);

const Pedido: React.FC<{children: React.ReactNode; size?: number; top?: number}> = ({children, size = 72, top = 250}) => (
  <div style={{position: 'absolute', left: 80, right: 90, top, display: 'flex', gap: 30, alignItems: 'flex-start'}}>
    <div style={{flex: '0 0 auto', width: 58, height: 58, marginTop: size * 0.18, border: `6px solid ${cor.vinho}`, borderRadius: 8, boxSizing: 'border-box'}} />
    <div style={{fontFamily: fonte, fontSize: size, fontWeight: 800, color: cor.vinho, lineHeight: 1.12, letterSpacing: '-0.015em'}}>{children}</div>
  </div>
);

const CardBase: React.FC<{children: React.ReactNode; pedido: React.ReactNode; size?: number}> = ({children, pedido, size}) => (
  <Mesa>
    <Folha>
      <div style={{position: 'absolute', left: 80, right: 230, top: 84}}><Cabecalho /></div>
      <Pedido size={size}>{pedido}</Pedido>
      <Rodape />
    </Folha>
    <Aba />
    {children}
  </Mesa>
);

/* ---------------- Card 1: a carta no envelope ---------------- */
const SeloPanetone: React.FC = () => (
  <div style={{position: 'absolute', right: 110, bottom: 130, transform: 'rotate(7deg)', zIndex: 6}}>
    <div style={{width: 230, height: 270, background: cor.branco, padding: 14, boxSizing: 'border-box',
      border: '9px dotted #f4ece6', outline: `3px solid ${cor.branco}`, outlineOffset: -9, filter: 'drop-shadow(0 4px 6px rgba(88,31,51,.25))'}}>
      <div style={{width: '100%', height: '100%', background: cor.fundoSuave, border: `3px solid ${cor.malva}`, boxSizing: 'border-box', position: 'relative'}}>
        <svg viewBox="0 0 100 110" style={{position: 'absolute', inset: 8}}>
          {/* panetone: cúpula + forma de papel */}
          <path d="M20 46 C 20 10, 80 10, 80 46 Z" fill="#c8894a" />
          <circle cx="38" cy="32" r="3" fill={cor.vinho} /><circle cx="55" cy="24" r="3" fill={cor.rosa} /><circle cx="66" cy="36" r="3" fill={cor.vinho} />
          <path d="M27 44 L73 44 L73 94 L27 94 Z" fill={cor.rosa} />
          {[35, 43, 51, 59, 67].map((x) => <line key={x} x1={x} y1={46} x2={x} y2={92} stroke="#fff" strokeWidth={1.5} opacity={0.6} />)}
          <text x="50" y="106" textAnchor="middle" fontFamily="Montserrat" fontWeight={800} fontSize="9" fill={cor.vinho}>NATAL</text>
        </svg>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{position: 'absolute', inset: -6, width: 'calc(100% + 12px)', height: 'calc(100% + 12px)'}}>
          <path d="M8 10 L92 92" stroke={cor.vinho} strokeWidth={7} strokeLinecap="round" />
          <path d="M92 8 L10 90" stroke={cor.vinho} strokeWidth={7} strokeLinecap="round" />
        </svg>
      </div>
    </div>
  </div>
);

export const Card1: React.FC = () => (
  <AbsoluteFill style={{background: xadrez(90, 0.5), overflow: 'hidden'}}>
    <Textura op={0.4} seed={5} />
    {/* fundo do envelope (atrás da carta) */}
    <div style={{position: 'absolute', left: 90, right: 90, top: 720, height: 560, background: cor.vinho, borderRadius: 10,
      boxShadow: '0 30px 60px rgba(88,31,51,.3)'}} />
    {/* carta */}
    <div style={{position: 'absolute', left: 140, right: 140, top: 110, height: 1000, background: papel, borderRadius: 6,
      boxShadow: '0 20px 40px rgba(88,31,51,.18)', overflow: 'hidden'}}>
      <Textura op={0.3} seed={7} />
      {Array.from({length: 18}).map((_, i) => (
        <div key={i} style={{position: 'absolute', left: 60, right: 60, top: 150 + i * 52, borderBottom: '2px solid rgba(167,127,144,.18)'}} />
      ))}
      <div style={{position: 'absolute', left: 64, top: 70, fontFamily: mao, fontSize: 52, fontWeight: 600, color: cor.ameixa, transform: 'rotate(-2deg)'}}>
        Querido Papai Noel,
      </div>
      <div style={{position: 'absolute', left: 64, right: 50, top: 190, fontFamily: fonte, fontWeight: 900, color: cor.vinho, fontSize: 84,
        lineHeight: 1.04, letterSpacing: '-0.025em'}}>
        Neste Natal,<br />
        eu não quero <span style={{color: cor.rosa}}>panetone,</span><br />
        eu quero…
      </div>
    </div>
    {/* frente do envelope com aba em V */}
    <svg width={1080} height={1350} style={{position: 'absolute', inset: 0}}>
      <defs>
        <filter id="sombraEnv" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="-6" stdDeviation="10" floodColor="#581f33" floodOpacity="0.18" /></filter>
      </defs>
      <path d="M90 800 L540 1060 L990 800 L990 1270 Q990 1280 980 1280 L100 1280 Q90 1280 90 1270 Z" fill="#f4ece6" filter="url(#sombraEnv)" />
      <path d="M90 1280 L470 1020 M990 1280 L610 1020" stroke="rgba(88,31,51,.12)" strokeWidth={3} />
    </svg>
    <div style={{position: 'absolute', left: 140, bottom: 120, fontFamily: mao, fontSize: 40, color: cor.ameixa, transform: 'rotate(-3deg)'}}>
      Para: Polo Norte
    </div>
    <SeloPanetone />
    <Img src={staticFile('img/logo-rosa.svg')} style={{position: 'absolute', left: 440, bottom: 70, width: 200}} />
  </AbsoluteFill>
);

/* ---------------- Card 2: a chave ---------------- */
export const Card2: React.FC = () => (
  <CardBase pedido={<>Um espaço que já tenha som, cadeiras e alguém que saiba <Marca>onde fica a chave.</Marca></>}>
    <div style={{position: 'absolute', right: 110, bottom: 140, transform: 'rotate(-24deg)'}}>
      <svg width={340} height={150} viewBox="0 0 340 150" style={{filter: 'drop-shadow(0 8px 10px rgba(88,31,51,.28))'}}>
        <defs><linearGradient id="metal" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#e3cfa0" /><stop offset="1" stopColor="#b8945a" /></linearGradient></defs>
        <circle cx="70" cy="75" r="56" fill="url(#metal)" />
        <circle cx="70" cy="75" r="20" fill="#e9dde2" />
        <path d="M120 64 H310 V86 H290 V104 H272 V86 H254 V100 H236 V86 H120 Z" fill="url(#metal)" />
      </svg>
      <div style={{position: 'absolute', left: -150, top: 40, width: 170, height: 60, background: fita, transform: 'rotate(18deg)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: mao, fontSize: 40, fontWeight: 700, color: cor.vinho,
        boxShadow: '0 3px 6px rgba(0,0,0,.12)'}}>ESPAÇO</div>
    </div>
  </CardBase>
);

/* ---------------- Card 3: a planilha ---------------- */
export const Card3: React.FC = () => (
  <CardBase pedido={<>Um orçamento que dê pra pagar todo mundo, <Marca>inclusive quem fez o orçamento.</Marca></>}>
    <div style={{position: 'absolute', right: 100, bottom: 120, width: 470, transform: 'rotate(5deg)', background: cor.branco,
      boxShadow: '0 10px 24px rgba(88,31,51,.22)', fontFamily: fonte, overflow: 'hidden', borderRadius: 2}}>
      <div style={{display: 'grid', gridTemplateColumns: '60px 1fr 140px', fontSize: 24, color: '#4b4146'}}>
        {[['', 'A', 'B'], ['1', 'Item', 'Valor'], ['2', 'Elenco', 'R$'], ['3', 'Técnica', 'R$'], ['4', 'Espaço', 'R$'], ['5', 'Produção', 'R$ ?']].map((r, i) =>
          r.map((c, j) => (
            <div key={`${i}-${j}`} style={{padding: '9px 12px', borderRight: '1px solid #ddd', borderBottom: '1px solid #ddd',
              background: i === 0 || j === 0 ? '#f1ecee' : 'transparent', fontWeight: i === 1 ? 700 : 500, textAlign: j === 0 || i === 0 ? 'center' : 'left',
              color: i === 0 || j === 0 ? '#9a8f94' : '#4b4146'}}>{c}</div>
          ))
        )}
      </div>
      <svg width={470} height={290} viewBox="0 0 470 290" style={{position: 'absolute', left: 0, top: 0}}>
        <path d="M70 252 C 60 222, 200 214, 330 220 C 450 226, 470 262, 380 278 C 270 296, 90 290, 66 262 C 56 250, 80 236, 110 232"
          fill="none" stroke={cor.rosa} strokeWidth={5} strokeLinecap="round" />
      </svg>
      <Fita w={110} h={34} style={{left: 180, top: -10, transform: 'rotate(-3deg)'}} />
    </div>
  </CardBase>
);

/* ---------------- Card 4: o edital ---------------- */
export const Card4: React.FC = () => (
  <CardBase pedido={<>Um edital que eu consiga <Sublinha>ler uma vez</Sublinha> e entender se posso me inscrever.</>}>
    <div style={{position: 'absolute', right: 70, bottom: 110, width: 480, height: 330, transform: 'rotate(-6deg)', background: cor.branco,
      boxShadow: '0 10px 24px rgba(88,31,51,.22)', fontFamily: fonte, padding: '28px 32px', boxSizing: 'border-box', color: '#4b4146'}}>
      <div style={{fontSize: 22, fontWeight: 800, letterSpacing: '0.1em'}}>EDITAL DE SELEÇÃO</div>
      <div style={{fontSize: 16, marginTop: 14, lineHeight: 1.5, color: '#8a7f84'}}>
        Art. 4º Para fins do disposto no item 3.2.1, observado o anexo II, consideram-se aptos os proponentes que...
      </div>
      <div style={{marginTop: 18, fontSize: 24, fontWeight: 700, display: 'inline-block', position: 'relative'}}>
        <span style={{position: 'absolute', left: -8, right: -8, top: 2, bottom: -2, background: marca, transform: 'rotate(-1.5deg)', borderRadius: 4}} />
        <span style={{position: 'relative'}}>Quem pode se inscrever?</span>
      </div>
      <div style={{fontSize: 16, marginTop: 12, lineHeight: 1.5, color: '#8a7f84'}}>...ressalvadas as hipóteses do item 7, salvo disposição em contrário...</div>
      <div style={{position: 'absolute', right: 30, bottom: 26, fontFamily: mao, fontSize: 40, fontWeight: 700, color: cor.rosa, transform: 'rotate(-8deg)'}}>???</div>
    </div>
  </CardBase>
);

/* ---------------- Card 5: a agenda ---------------- */
export const Card5: React.FC = () => (
  <CardBase size={68} pedido={<>Um “vamos fazer juntos” que já venha com <span style={{color: cor.rosa}}>“terça às 15h funciona pra você?”.</span></>}>
    <div style={{position: 'absolute', left: 300, right: 110, bottom: 170, transform: 'rotate(-3deg)', background: cor.branco,
      boxShadow: '0 10px 24px rgba(88,31,51,.22)', fontFamily: fonte, display: 'grid', gridTemplateColumns: '90px repeat(4, 1fr)'}}>
      {['', 'SEG', 'TER', 'QUA', 'QUI'].map((d, i) => (
        <div key={d + i} style={{padding: '12px 0', textAlign: 'center', fontSize: 22, fontWeight: 800, letterSpacing: '0.08em',
          color: i === 2 ? cor.rosa : '#8a7f84', borderBottom: '2px solid #eee'}}>{d}</div>
      ))}
      {['14h', '15h', '16h'].map((h) => (
        <React.Fragment key={h}>
          <div style={{padding: '16px 0', textAlign: 'center', fontSize: 20, color: '#8a7f84', fontWeight: 600}}>{h}</div>
          {[0, 1, 2, 3].map((d) => (
            <div key={d} style={{borderLeft: '1px solid #f0ebed', borderBottom: '1px solid #f0ebed', position: 'relative'}}>
              {h === '15h' && d === 1 && (
                <svg viewBox="0 0 120 70" style={{position: 'absolute', inset: -10, width: 'calc(100% + 20px)', height: 'calc(100% + 20px)'}}>
                  <path d="M60 6 C 110 4, 118 50, 70 62 C 20 72, 2 40, 18 20 C 30 6, 60 2, 84 8" fill="none" stroke={cor.rosa} strokeWidth={4.5} strokeLinecap="round" />
                </svg>
              )}
            </div>
          ))}
        </React.Fragment>
      ))}
      <Fita w={100} h={32} style={{left: -30, top: -14, transform: 'rotate(-28deg)'}} />
    </div>
  </CardBase>
);

/* ---------------- Card 6: do celular para a rua ---------------- */
export const Card6: React.FC = () => (
  <CardBase size={70} pedido={<>Ver uma ideia que eu anotei no celular <Marca>virar um cartaz na rua.</Marca></>}>
    {/* nota de celular */}
    <div style={{position: 'absolute', left: 310, bottom: 170, width: 230, height: 310, transform: 'rotate(-7deg)', background: '#2a1a20',
      borderRadius: 32, padding: 12, boxSizing: 'border-box', boxShadow: '0 12px 24px rgba(88,31,51,.3)'}}>
      <div style={{width: '100%', height: '100%', background: '#fffdf6', borderRadius: 22, padding: '26px 20px', boxSizing: 'border-box'}}>
        <div style={{fontFamily: fonte, fontSize: 16, fontWeight: 800, color: '#c79a2a'}}>Notas</div>
        <div style={{fontFamily: fonte, fontSize: 22, fontWeight: 700, color: '#2a1a20', marginTop: 10, lineHeight: 1.3}}>ideia</div>
        <div style={{fontFamily: fonte, fontSize: 18, color: '#5b4f54', marginTop: 8, lineHeight: 1.4}}>e se a peça virasse um cartaz?</div>
      </div>
    </div>
    {/* seta à mão */}
    <svg width={200} height={120} viewBox="0 0 200 120" style={{position: 'absolute', left: 520, bottom: 380, width: 150}}>
      <path d="M10 90 C 60 20, 130 20, 180 60" fill="none" stroke={cor.rosa} strokeWidth={5} strokeLinecap="round" />
      <path d="M160 40 L182 62 L152 70" fill="none" stroke={cor.rosa} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
    {/* cartaz no muro */}
    <div style={{position: 'absolute', right: 110, bottom: 150, width: 300, height: 340, transform: 'rotate(5deg)', borderRadius: 4,
      background: '#cfc4c0', boxShadow: '0 12px 24px rgba(88,31,51,.3)', overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, background: 'repeating-linear-gradient(0deg, transparent 0 58px, rgba(0,0,0,.08) 58px 61px), repeating-linear-gradient(90deg, transparent 0 118px, rgba(0,0,0,.06) 118px 121px)'}} />
      <div style={{position: 'absolute', left: 50, top: 46, right: 50, bottom: 46, background: cor.rosa, transform: 'rotate(-3deg)',
        boxShadow: '0 4px 8px rgba(0,0,0,.2)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10}}>
        <Img src={staticFile('img/roma-solida-branco.png')} style={{width: 110}} />
        <div style={{fontFamily: fonte, fontWeight: 900, fontSize: 30, color: cor.branco, textAlign: 'center', lineHeight: 1}}>EM<br />BREVE</div>
      </div>
      <Fita w={80} h={28} style={{left: 34, top: 36, transform: 'rotate(-30deg)'}} />
      <Fita w={80} h={28} style={{right: 34, top: 36, transform: 'rotate(28deg)'}} />
    </div>
  </CardBase>
);
