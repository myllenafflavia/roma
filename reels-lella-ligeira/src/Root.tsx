import React from 'react';
import {Composition, Still, continueRender, delayRender, staticFile} from 'remotion';
import {Reels} from './Reels';
import {Capa} from './Capa';
import {Edicao, DURACAO_EDICAO} from './Edicao';
import {Edicao2, DURACAO_EDICAO2} from './Edicao2';
import {FPS, TOTAL} from './roteiro';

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
).then(() => continueRender(handle));

export const Root: React.FC = () => (
  <>
    <Composition id="Reels" component={Reels} durationInFrames={TOTAL} fps={FPS} width={1080} height={1920} />
    <Still id="Capa" component={Capa} width={1080} height={1920} />
    <Composition id="Edicao2" component={Edicao2} durationInFrames={DURACAO_EDICAO2} fps={30} width={1080} height={1920} />
    <Composition id="Edicao" component={Edicao} durationInFrames={DURACAO_EDICAO} fps={30} width={1080} height={1920} />
  </>
);
