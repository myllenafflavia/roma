---
name: editar-video-roma
description: Edita vídeos da Romã Atômica (Reels, Stories, vídeos 9:16) a partir de arquivos que o usuário envia. Use quando o usuário pedir para editar, cortar, legendar ou montar um vídeo, ou precisar de uma imagem da marca, mesmo sem dizer "skill". Inclui o passo a passo, as regras da marca e o banco de imagens da Romã.
---

# Editar vídeo da Romã Atômica

Projeto Remotion: `reels-lella-ligeira/`. Entregas finais em `reels-lella-ligeira/entregas/`. Saída padrão: MP4 9:16, 1080×1920, 30 fps.

## Quem é a Romã
Companhia de teatro e produtora cultural, fundada por Amara Hartmann e Paloma Rodrigues ("Paloma" com um L só). Oferece hoje o workshop **Papel, Projeto e Ação** (30/01/2027, 13h às 17h, online, com certificado). O método é da Romã Atômica. O Mapa do Projeto é uma parte dele, criada pela Amara. A parte da Paloma é a mais técnica, de execução (cronograma e orçamento).

## Regras que o usuário já definiu (obrigatórias)
- Escreva em português do Brasil. **Nunca use travessão.** Evite "presença", "real" e "marketeira".
- **Não prometa o que não dá para cumprir.** Nada de "ideia organizada em 4 horas", "garantia de aprovação" ou "submeta em edital" no lugar de "aprenda a se inscrever". Não afirme número, prêmio ou data que o usuário não tenha dado.
- Chame de **workshop**, não de "oficina". Não diga "turma piloto".
- Não invente texto de narração ou fala. Textos próprios na tela (títulos, etiquetas, cartão final) são sugestão minha: avise o usuário depois.
- O usuário prefere que eu faça sem pedir confirmação. Decida, entregue e **liste as suposições no fim**.
- Não faça PR a menos que peçam. Desenvolva e envie só na branch indicada pela sessão.

## Passo a passo
1. **Inspecionar.** `ffprobe` (duração, rotação, resolução, áudio) e `ffmpeg -af volumedetect`. Gere uma grade de quadros (1 por 2 s) e olhe. Vídeos do usuário costumam vir em 4K HEVC com `rotation=-90`.
2. **Reduzir.** `scripts/reduzir_4k.sh in.mov meio.mp4`. Faça isso uma única vez. Cortar vários trechos direto do 4K derruba o ffmpeg por falta de memória.
3. **Transcrever (se tiver fala).** `python3 -I scripts/transcrever.py video palavras.json`. Não chame `transcribe(caminho)`: falha com o pacote `av` 19. O script já passa o áudio como array. A transcrição erra palavras (ex.: "coros" no lugar de "custos"): confira com o que a pessoa disse e corrija no JSON. Sem fala útil, siga só com efeitos sonoros.
4. **Escolher tomadas e cortar.** Quando há várias tomadas do mesmo trecho, fique com a mais limpa. Corte erros, recomeços e pausas acima de ~0,55 s (deixe até meio segundo para o tempo cômico). Modelo pronto: `reels-lella-ligeira/edicao-scripts/video6/cortes_base7.py` (detecta silêncio, remapeia as palavras e gera `base.mp4`, `voz.wav` e o JSON da edição).
5. **Montar no Remotion.** Copie a edição mais recente (`src/Edicao6.tsx` com `src/edicao6.json`) para `EdicaoN.tsx`, registre em `src/Root.tsx` e adapte: zoom diferente a cada corte, legendas palavra a palavra com destaque nas palavras fortes, barra de progresso fina no topo, grão, efeitos de `public/sfx/`, cartão final da marca.
6. **Conferir antes de renderizar.** `npx remotion still src/index.ts EdicaoN saida.png --frame=N` em 8 a 10 quadros: início, cada texto na tela, troca de texto e cartão final. Veja se há texto sobre o rosto, duas frases ao mesmo tempo, palavra errada ou legenda cortada.
7. **Renderizar.** `npx remotion render src/index.ts EdicaoN entregas/nome.mp4 --concurrency=3 --crf=21`. Leva cerca de 10 s por segundo de vídeo: rode em segundo plano e avise o usuário.
8. **Entregar.** Commit e push, envie o MP4 com SendUserFile e escreva a resposta (veja abaixo).

## Layout e marca
- Cores: rosa `#b7336a`, malva `#a77f90`, vinho `#581f33`, ameixa `#72435b`, suave `#f6eef1`, destaque `#eba6c3`, texto suave `#e8d9df`. Já em `src/marca.ts`. Fonte Montserrat (Black/ExtraBold/Bold), em `public/fonts/`.
- Área segura do Instagram em 1080×1920: topo ~240 px, base abaixo de ~1460 px, coluna da direita ~150 px livre.
- **Texto de destaque fica no alto (y ≈ 280 a 300), acima da cabeça. Nunca sobre o rosto.** Legendas ficam em y ≈ 1400. Mostre uma etiqueta por vez, nunca várias empilhadas ou sobre a pessoa.
- Duas frases nunca podem aparecer juntas: confira os fades nas trocas.
- Cartão final: fundo vinho, caixa branca com o logo (`logo-rosa.svg`), frase de fechamento e chamada ("Segue a Romã Atômica", ou "Inscrições no link da bio" para o workshop). Marca d'água de sementes brancas em opacidade ~.15.
- Para workshop, use "Workshop ao vivo · 30/01 · 13h às 17h". Não coloque preço nem desconto em vídeo.

## Leia também
- `IDENTIDADE-VISUAL.md`: cores, fontes, componentes, formatos e tom de voz da Romã.
- `APRENDIZADOS.md`: histórico das edições, receitas que funcionaram, efeitos sonoros e erros já cometidos.
- `modelo/Edicao-modelo.tsx.txt` e `modelo/marca.ts.txt`: cópia da Edição 6 e dos tokens da marca, como ponto de partida (renomeie para `.tsx` e `.ts` dentro de `src/`).

## Banco de imagens
Veja `banco-de-imagens/README.md`: logos, símbolos e fotos já organizados, com o que cada um mostra e as restrições (a foto retrato da Amara tem patrocinadores no fundo; o Lella Ligeira não foi aprovado em edital). Use esse banco antes de pedir imagem ao usuário. Se o vídeo precisar de foto que não existe, diga qual falta.

## Como responder ao usuário
Em prosa, em português, sem travessão. Diga o que foi feito, os textos que eu escrevi, **as suposições** e o que **não** conferi (em geral, o vídeo final inteiro: só vejo quadros soltos). Ofereça trocar texto, duração, música e chamada final.

## Armadilhas já ocorridas
- Balões e legendas sobre o rosto (vídeo 4): corrigido ao mover tudo para o alto.
- Frases sobrepostas na troca (vídeo 5): use `fade` curto (~0,12 s) e comece a próxima só depois que a anterior sumir.
- Foto fora de lugar: não use a foto de uma pessoa para falar de outra.
- Arquivos grandes (`public/edicaoN/`, `entregas/*.mp4`) ficam no `.gitignore`. Não commite vídeos.
