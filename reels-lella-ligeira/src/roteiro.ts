// Tempos provisórios, em segundos. Quando a locução estiver gravada,
// ajuste CENAS e LEGENDAS aos tempos do áudio e o resto acompanha.
export const FPS = 30;
export const TOTAL = 60 * FPS;

export const CENAS = {
  abertura: [0, 4],
  documento: [4, 11],
  pf: [11, 19],
  pj: [19, 27],
  cem: [27, 41],
  lella: [41, 51],
  final: [51, 60],
} as const;

export const s = (seg: number) => Math.round(seg * FPS);

// Legendas sincronizadas: [início, fim, texto]
export const LEGENDAS: [number, number, string][] = [
  [0.2, 3.6, 'Como apoiar a cultura brasileira sem gastar R$1 a mais?'],
  [4.0, 7.4, 'Pela Lei Rouanet, parte do Imposto de Renda'],
  [7.4, 11.0, 'que você ou sua empresa já deve pode financiar um projeto cultural.'],
  [11.0, 14.6, 'Se você tem imposto devido e faz a declaração completa,'],
  [14.6, 19.0, 'pode destinar até 6% desse imposto, doando até 31 de dezembro.'],
  [19.0, 23.0, 'Pra empresas tributadas pelo Lucro Real,'],
  [23.0, 27.0, 'o limite é de até 4% do Imposto de Renda da empresa.'],
  [27.0, 30.6, 'Funciona assim. Você destina R$100 a um projeto com dedução integral.'],
  [30.6, 35.6, 'Se estiver dentro do seu limite, abate esses mesmos R$100 do imposto.'],
  [35.6, 41.0, 'O repasse vem primeiro. O abatimento vem depois, na declaração.'],
  [41.0, 44.8, 'Na Romã Atômica, a gente quer levar Lella Ligeira,'],
  [44.8, 48.0, 'espetáculo sobre a piloto Lella Lombardi,'],
  [48.0, 51.0, 'a teatros e escolas com sessões gratuitas.'],
  [51.0, 55.0, 'Manda este vídeo pra quem cuida do Imposto de Renda na sua casa ou na empresa.'],
  [55.0, 59.6, 'E pra saber como apoiar Lella Ligeira, o formulário tá na bio.'],
];
