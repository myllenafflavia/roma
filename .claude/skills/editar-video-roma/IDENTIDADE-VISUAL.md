# Identidade visual da Romã Atômica

Fonte de verdade no código: `reels-lella-ligeira/src/marca.ts` (vídeos) e as variáveis CSS de `lp-oficina/index.html` (páginas). Os valores abaixo são os mesmos nos dois.

## Marca
- Nome: **Romã Atômica**, com acento em "Romã" e "Atômica". Companhia de teatro e produtora cultural, criada em 2020.
- Símbolo: uma romã. Aparece cheia, cortada ao meio, com sementes vazadas, e as sementes sozinhas. Arquivos em `banco-de-imagens/logos/`.
- Logo completo: `logo-rosa.svg`, letra manuscrita em rosa. Para usar sobre fundo escuro, aplique `filter: brightness(0) invert(1)` (vira branco). Em fundo rosa ou vinho prefira a romã branca.
- Nunca distorça, gire ou recolora o logo fora das variações que já existem.

## Cores
| Nome | Hex | Uso |
|---|---|---|
| rosa | `#b7336a` | cor principal: botões, destaques, fundo de seções, etiquetas |
| vinho | `#581f33` | fundo escuro, texto sobre claro, cartão final |
| ameixa | `#72435b` | texto secundário sobre claro |
| malva | `#a77f90` | bordas, detalhes discretos, sementes suaves |
| suave | `#f6eef1` | fundo claro de seções e cartões |
| destaque (rosa claro) | `#eba6c3` | marca-texto, sublinhado e palavra de destaque sobre rosa ou vinho |
| texto suave | `#e8d9df` | texto secundário sobre vinho |
| branco | `#ffffff` | texto sobre rosa/vinho, caixas e cartões |

Combinações que funcionam: branco sobre rosa, branco sobre vinho, vinho sobre suave ou branco, rosa claro (`#eba6c3`) sobre vinho. Evite rosa sobre vinho para texto pequeno (contraste baixo) e malva para texto.

## Tipografia
- **Montserrat** em tudo. Pesos: Regular (texto), SemiBold/Bold (apoio), ExtraBold/Black (títulos, etiquetas e legendas de vídeo). Arquivos em `reels-lella-ligeira/public/fonts/`.
- **Caveat** (manuscrita) só para anotações à mão em peças ilustradas, como o carrossel de Natal. Nunca para título ou texto da marca.
- Títulos: ExtraBold, entrelinha apertada (~1.1), espaçamento levemente negativo (`-0.02em`). Rótulos pequenos: ExtraBold, caixa alta, `letter-spacing: .1em`, 12 px.
- Ênfase em vídeo: palavra forte em **itálico** com fundo rosa; palavra comum em fundo vinho translúcido.

## Formas e componentes
- Raio de borda: cartões 14 px; botões e etiquetas em pílula (999 px); legendas de vídeo 14 px.
- Escala de espaço (páginas): 4, 8, 16, 24, 32, 48 px.
- Botão principal: pílula larga, texto em caixa alta ExtraBold, branco sobre rosa (ou branco com texto vinho sobre fundo rosa). Sombra suave em vinho.
- Etiqueta de vídeo ("Pilula"): pílula branca com texto vinho, ou rosa com texto branco, número em círculo, sombra `0 14px 36px rgba(42,13,24,.4)`, leve rotação alternada (±2°).
- Destaque de título (páginas): palavra em rosa claro, trecho num "marca-texto" (`mark` com fundo `#eba6c3` e texto vinho) e outro sublinhado em rosa claro.
- Cartões com ícones de linha (traço 2 px, cantos arredondados), listas com ✓ (rosa) e ✕ (vinho), "antes e depois" em dois blocos.
- Textura leve: grão de filme em vídeo (opacidade ~.22, blend overlay). Sementes brancas ou malva como marca d'água em ~.15–.18 de opacidade.

## Fotografia
- Fundadoras: Amara (cabelo escuro, franja) e Paloma (cabelo ondulado). A foto das duas (`fundadoras.jpg`) é a imagem institucional principal.
- Use fotos reais, com luz natural. Hero de página: foto no topo dissolvendo no rosa.
- Atenção aos fundos com logos de patrocinadores (retrato da Amara) e a quem aparece em cada foto. Veja `banco-de-imagens/README.md`.

## Formatos
- Reels, Stories e vídeos: 1080×1920 (9:16), 30 fps. Área segura: topo ~240 px, base acima de ~1460 px, coluna direita ~150 px.
- Carrossel: 1080×1350. Capa: `src/Capa.tsx`.
- Páginas (LP): mobile first (base 390 px), uma coluna, botão principal visível na primeira tela.

## Tom de voz
Conversado, acolhedor e direto, sem jargão de marketing. Frases curtas. Promessa clara e honesta: o que a pessoa vai entender ou conseguir fazer, sem garantir resultado. Exemplos aprovados: "Quase nunca o problema é a sua ideia. É tirar ela da cabeça e colocar no papel." / "Nenhum workshop garante aprovação em edital, e a gente não vai te prometer isso."
