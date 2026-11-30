// Tempos medidos na locução (lella-ligeira-kore.wav, 54,4 s), em segundos.
export const FPS = 30;
export const DURACAO = 56.5;
export const TOTAL = Math.round(DURACAO * FPS);

export const CENAS = {
  abertura: [0, 2.85],
  documento: [2.85, 10.65],
  pf: [10.65, 17.1],
  pj: [17.1, 23.4],
  cem: [23.4, 35.6],
  lella: [35.6, 45.4],
  compartilhe: [45.4, 49.3],
  marca: [49.3, DURACAO],
} as const;

export const s = (seg: number) => Math.round(seg * FPS);
// tempo absoluto -> frame relativo ao início da cena
export const rel = (cena: keyof typeof CENAS, seg: number) => s(seg - CENAS[cena][0]);

// Legendas sincronizadas com a locução: [início, fim, texto]
export const LEGENDAS: [number, number, string][] = [
  [0.0, 2.57, 'Como apoiar a cultura brasileira sem gastar um real?'],
  [2.88, 5.15, 'Pela Lei Rouanet, parte do Imposto de Renda'],
  [5.29, 10.51, 'que você ou sua empresa já deve pode financiar um projeto cultural.'],
  [10.77, 13.9, 'Se você tem imposto devido e faz a declaração completa,'],
  [13.9, 16.78, 'pode destinar até 6% desse imposto.'],
  [17.32, 19.9, 'Pra empresas tributadas pelo Lucro Real,'],
  [19.9, 22.93, 'o limite é de até 4% do Imposto de Renda da empresa.'],
  [23.52, 24.17, 'Funciona assim.'],
  [24.35, 27.61, 'Você destina R$100 a um projeto com dedução integral.'],
  [27.99, 29.4, 'Se estiver dentro do seu limite,'],
  [29.84, 32.08, 'abate esses mesmos R$100 do imposto.'],
  [32.5, 33.57, 'O repasse vem primeiro.'],
  [33.9, 35.27, 'O abatimento vem depois.'],
  [35.81, 38.22, 'Na Romã Atômica, a gente quer levar Lella Ligeira,'],
  [38.29, 42.58, 'espetáculo sobre a piloto Lella Lombardi,'],
  [42.77, 45.0, 'a teatros e escolas com sessões gratuitas.'],
  [45.59, 49.07, 'Manda este vídeo pra quem cuida do Imposto de Renda na sua casa ou na empresa.'],
  [49.38, 54.12, 'E pra saber como apoiar Lella Ligeira, o formulário tá na bio.'],
];

// Efeitos sonoros: [segundo, arquivo, volume]
export const EFEITOS: [number, string, number][] = [
  [0.0, 'cortina', 0.5],
  [1.1, 'impacto', 0.55],
  [3.0, 'pop', 0.4],
  [5.6, 'papel', 0.7],
  [9.3, 'whoosh', 0.4],
  [14.6, 'clique', 0.6],
  [20.6, 'clique', 0.6],
  [24.9, 'whoosh', 0.35],
  [26.2, 'moeda', 0.5],
  [31.0, 'moeda', 0.5],
  [31.3, 'confirma', 0.45],
  [36.9, 'bip', 0.3],
  [37.2, 'bip', 0.3],
  [37.5, 'bip', 0.3],
  [37.8, 'bip', 0.3],
  [38.1, 'bip', 0.3],
  [38.6, 'largada', 0.35],
  [38.65, 'motor', 0.4],
  [41.9, 'pop', 0.4],
  [46.6, 'clique', 0.5],
  [47.2, 'clique', 0.5],
  [47.8, 'clique', 0.5],
  [52.6, 'clique', 0.5],
  [45.5, 'whoosh', 0.35],
  [49.4, 'fecho', 0.5],
];
