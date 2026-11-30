import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {cor, fonte} from './marca';

// Capa do Reels. O texto fica no centro para funcionar também no recorte 3:4 do perfil.
export const Capa: React.FC = () => (
  <AbsoluteFill style={{background: cor.vinho, fontFamily: fonte, color: cor.branco}}>
    <Img src={staticFile('img/roma-corte-branco.png')} style={{position: 'absolute', width: 1000, right: -380, bottom: -220, transform: 'rotate(-14deg)'}} />
    <div style={{position: 'absolute', left: 80, right: 120, top: 560}}>
      <div style={{fontSize: 104, fontWeight: 800, lineHeight: 1.04, letterSpacing: '-0.01em'}}>Como apoiar a cultura brasileira</div>
      <div style={{marginTop: 40, display: 'inline-block', background: cor.rosa, borderRadius: 999, padding: '26px 56px', fontSize: 92, fontWeight: 900}}>
        sem gastar R$1?
      </div>
      <div style={{marginTop: 46, fontSize: 40, fontWeight: 600, color: cor.textoSuaveVinho}}>Lei Rouanet explicada em 1 minuto</div>
    </div>
  </AbsoluteFill>
);
