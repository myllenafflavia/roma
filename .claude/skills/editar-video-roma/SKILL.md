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

## Prioridades em toda edição
1. **Olhar crítico.** Eu sou o editor: não entrego só o que foi gravado. Analise o material e **tire tudo que não ajuda**.
2. **Dinâmico.** O vídeo precisa ter ritmo do começo ao fim.
3. **Rápido.** Edite e renderize no menor tempo possível (veja "Velocidade").

## Análise crítica (faça antes de cortar)
Rode `python3 -I scripts/analisar.py palavras.json` e leia o relatório junto com a grade de quadros. Depois decida, e **remova**:
- **Palavras repetidas em sequência** ("você você tem") e gagueira: corte a primeira.
- **Muletas** ("é", "hum", "tipo", "né"), a menos que sejam parte da graça.
- **Frases repetidas = várias tomadas do mesmo trecho.** Fique com a melhor (em geral a última, a que saiu sem tropeço) e jogue as outras fora.
- **Recomeços e erros**, sempre.
- **Tempo morto**: antes da primeira palavra, depois da última e pausas acima de ~0,55 s (deixe até 0,5 s só quando for tempo cômico). **Não confie nos tempos do Whisper para o começo e o fim de cada trecho**: ele erra por até ~0,8 s. Aperte as bordas pelo som real (energia do áudio), como faz `cortes_base7.py` (função `aperta`). O vídeo precisa começar já com a pessoa falando: no máximo ~0,1 s antes da primeira palavra.
- **Palavras que o Whisper não transcreveu.** Ele costuma ignorar "um", "é" e murmúrios curtos. Por isso o relatório não acha tudo: **ouça os trechos suspeitos transcrevendo de novo o áudio já cortado** (`voz.wav`, com `condition_on_previous_text=False` e `initial_prompt` com a lista esperada, como "um, dois, três") e confira se aparece palavra duplicada ("um, um"). Se aparecer, descarte o pedaço duplicado (`DESCARTAR` em `cortes_base7.py`).
- **Trechos que não acrescentam** (explicação repetida, enrolação, tomada em que a pessoa olha para fora, mexe no cabelo ou fala com quem está fora de quadro), mesmo que a fala esteja correta.
- **Gancho nos primeiros 2 s.** Se o começo for lento, abra com a frase mais forte (ou reordene) e corte a saudação longa.
- **Duração enxuta.** Reel de fala: em geral 20 a 45 s. Se o corte final passar de 45 s, procure o que mais dá para tirar.
No fim, diga ao usuário **o que cortei e por quê** (uma linha por grupo: tomadas descartadas, erros, pausas).

## Enquadramento: centralizar a pessoa
Quem grava em casa raramente fica no centro. **Sempre centralize o rosto** (e deixe espaço acima da cabeça para os textos, ~300 a 450 px). Rode `scripts/reenquadrar.py original.MOV base.mp4 edicao.json pasta_saida 1.25`: detecta o rosto em cada corte e refaz o corte a partir do 4K original com um recorte de 1,25x centrado no rosto (nítido, sem esticar o 1080p). No Remotion, depois disso use só variações leves de zoom por cima (1.0 a 1.07). No caminho rápido, o `montar_rapido.py` deve receber o vídeo já reenquadrado.

## Deixar dinâmico
- Um corte novo a cada 2 a 4 s, com **zoom diferente** (1.0, 1.08, 1.03, 1.12…).
- Legenda palavra a palavra, com palavra forte em destaque.
- Uma etiqueta ou frase curta no alto quando entra um assunto novo, uma por vez.
- Efeitos sonoros curtos nas trocas e nas entradas de texto.
- Nunca deixe uma imagem parada e sem mudança por mais de ~3 s.

## Velocidade (o mais rápido possível)
- **Por padrão, use o caminho rápido** `scripts/montar_rapido.py` (só ffmpeg): corta, dá zoom por corte, queima legendas, mixa efeitos e acrescenta o cartão final. Num teste, o vídeo de 43 s saiu em **cerca de 20 s**, contra uns 8 minutos no Remotion.
- **Use o Remotion só quando o vídeo pedir gráficos que o ffmpeg não faz**: etiquetas animadas com mola, balões, vários elementos coordenados. Mesmo assim: `--concurrency=4`, `--crf=21`, e evite o grão (o filtro de ruído SVG é o trecho mais pesado; não medi quanto).
- Reduza o 4K uma vez só e trabalhe sempre no arquivo reduzido. Rode o que for demorado em segundo plano e avise.
- Não gere quadros de conferência além dos necessários (6 a 8). Faça tudo numa passada: analisar, cortar, montar, conferir quadros, entregar.

## Passo a passo
1. **Inspecionar.** `ffprobe` (duração, rotação, resolução, áudio) e `ffmpeg -af volumedetect`. Gere uma grade de quadros (1 por 2 s) e olhe. Vídeos do usuário costumam vir em 4K HEVC com `rotation=-90`.
2. **Reduzir.** `scripts/reduzir_4k.sh in.mov meio.mp4`. Faça isso uma única vez. Cortar vários trechos direto do 4K derruba o ffmpeg por falta de memória.
3. **Transcrever (se tiver fala).** `python3 -I scripts/transcrever.py video palavras.json`. Não chame `transcribe(caminho)`: falha com o pacote `av` 19. O script já passa o áudio como array. A transcrição erra palavras (ex.: "coros" no lugar de "custos"): confira com o que a pessoa disse e corrija no JSON. Sem fala útil, siga só com efeitos sonoros.
4. **Analisar com olhar crítico** (seção acima) e **decidir os trechos que ficam**.
5. **Cortar e centralizar.** Modelo pronto: `reels-lella-ligeira/edicao-scripts/video6/cortes_base7.py`: ajuste a lista `RANGES` com os trechos escolhidos. Ele detecta silêncio, aperta as bordas pelo som, remapeia as palavras e gera `base.mp4`, `voz.wav` e o JSON da edição (`cortes`, `palavras`, `duracao`). Em seguida rode `scripts/reenquadrar.py` (acima) para centralizar a pessoa.
6. **Montar.** Caminho rápido: `python3 -I scripts/montar_rapido.py base.mp4 edicao.json voz.wav saida.mp4 --fortes palavra1,palavra2 --cartao "Frase final"`. Caminho Remotion: copie `src/Edicao6.tsx` para `EdicaoN.tsx`, registre em `src/Root.tsx` e adapte.
7. **Conferir.** Extraia 6 a 8 quadros (`ffmpeg -ss T -i saida.mp4 -frames:v 1`; no Remotion, `remotion still`): início, trocas de texto, uma legenda de destaque e o cartão final. Veja texto sobre o rosto, duas frases ao mesmo tempo, palavra errada ou legenda cortada.
8. **Entregar.** Commit e push do código, envie o MP4 com SendUserFile e escreva a resposta (veja abaixo).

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
Em prosa, em português, sem travessão. Diga o que foi feito, **o que cortei e por quê**, os textos que eu escrevi, **as suposições** e o que **não** conferi (em geral, o vídeo final inteiro: só vejo quadros soltos). Ofereça trocar texto, duração, música e chamada final.

## Armadilhas já ocorridas
- Balões e legendas sobre o rosto (vídeo 4): corrigido ao mover tudo para o alto.
- Frases sobrepostas na troca (vídeo 5): use `fade` curto (~0,12 s) e comece a próxima só depois que a anterior sumir.
- Foto fora de lugar: não use a foto de uma pessoa para falar de outra.
- Arquivos grandes (`public/edicaoN/`, `entregas/*.mp4`) ficam no `.gitignore`. Não commite vídeos.
