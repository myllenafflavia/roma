import React from 'react';
import {Composition, Still, continueRender, delayRender, staticFile} from 'remotion';
import {Reels} from './Reels';
import {Capa} from './Capa';
import {Edicao, DURACAO_EDICAO} from './Edicao';
import {Edicao2, DURACAO_EDICAO2} from './Edicao2';
import {Edicao3, DURACAO_EDICAO3} from './Edicao3';
import {Edicao4, DURACAO_EDICAO4} from './Edicao4';
import {Edicao5, DURACAO_EDICAO5} from './Edicao5';
import {Edicao6, DURACAO_EDICAO6} from './Edicao6';
import {FPS, TOTAL} from './roteiro';
import {Card1, Card2, Card3, Card4, Card5, Card6} from './Carrossel';

const pesos: [string, string][] = [
  ['Regular', '400'],
  ['SemiBold', '600'],
  ['Bold', '700'],
  ['ExtraBold', '800'],
  ['Black', '900'],
];

const handle = delayRender('fontes Montserrat');
Promise.all(
  pesos.map(([nome, peso]) => {
    const f = new FontFace('Montserrat', `url(${staticFile(`fonts/Montserrat-${nome}.ttf`)})`, {weight: peso});
    return f.load().then((l) => document.fonts.add(l));
  })
).then(() => new FontFace('Caveat', `url(${staticFile('fonts/Caveat-500.woff2')})`, {weight: '400 700'}).load())
 .then((l) => { document.fonts.add(l); continueRender(handle); });

export const Root: React.FC = () => (
  <>
    <Composition id="Reels" component={Reels} durationInFrames={TOTAL} fps={FPS} width={1080} height={1920} />
    {[Card1, Card2, Card3, Card4, Card5, Card6].map((C, i) => <Still key={i} id={`Natal${i + 1}`} component={C} width={1080} height={1350} />)}
    <Still id="Capa" component={Capa} width={1080} height={1920} />
    <Composition id="Edicao6" component={Edicao6} durationInFrames={DURACAO_EDICAO6} fps={30} width={1080} height={1920} />
    <Composition id="Edicao5" component={Edicao5} durationInFrames={DURACAO_EDICAO5} fps={30} width={1080} height={1920} />
    <Composition id="Edicao4" component={Edicao4} durationInFrames={DURACAO_EDICAO4} fps={30} width={1080} height={1920} />
    <Composition id="Edicao3" component={Edicao3} durationInFrames={DURACAO_EDICAO3} fps={30} width={1080} height={1920} />
    <Composition id="Edicao2" component={Edicao2} durationInFrames={DURACAO_EDICAO2} fps={30} width={1080} height={1920} />
    <Composition id="Edicao" component={Edicao} durationInFrames={DURACAO_EDICAO} fps={30} width={1080} height={1920} />
  </>
);
