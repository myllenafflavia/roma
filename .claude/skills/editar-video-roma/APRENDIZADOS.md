# O que aprendi editando os vídeos da Romã

Registro de decisões, receitas e erros das edições 1 a 6. Leia antes de começar um vídeo novo.

## Histórico das edições (todas em `reels-lella-ligeira/`)
| Edição | O que é | Código |
|---|---|---|
| Reels Lei Rouanet | Reels com motion e locução | `src/Reels.tsx`, `src/roteiro.ts` |
| Vídeos 1, 2 e 3 | Edições com legenda, gráficos e efeitos | `src/Edicao.tsx`, `Edicao2.tsx`, `Edicao3.tsx` e `edicao-scripts/` |
| Vídeo 4 | Amara pergunta "se você tivesse o dinheiro, o que faria?", com 5 ideias numeradas | `Edicao4.tsx`, `edicao-scripts/video4/` |
| Vídeo 5 | B-roll mudo de uma mulher escrevendo, teaser do workshop | `Edicao5.tsx`, `edicao-scripts/video5/` |
| Vídeo 6 | Esquete "5 coisas que só quem trabalha com cultura entende", 43 s | `Edicao6.tsx`, `edicao-scripts/video6/` |
| Carrossel de Natal | 6 cards 1080×1350 | `src/Carrossel.tsx` |

A **melhor base para copiar é a Edição 6** (cópia em `modelo/Edicao-modelo.tsx.txt`): corte por silêncio, legendas, etiquetas no alto, progresso, grão, SFX e cartão final.

## Receitas que funcionaram
- **Corte por palavras.** O script de cortes detecta silêncio (`silencedetect=noise=-33dB:d=0.3`), junta só os trechos escolhidos (lista `RANGES` no script) e remapeia os tempos das palavras para a linha do tempo nova. Cada corte tem número de quadros inteiro (`round(dur*30)`) para não dessincronizar.
- **Várias tomadas.** O usuário costuma gravar o mesmo item 2 ou 3 vezes. Marque os trechos limpos de cada item e descarte o resto. Confira no texto transcrito qual tomada saiu sem tropeço.
- **Zoom por corte.** Lista `NIVEIS` (1.0, 1.08, 1.03, 1.12…): cada corte entra num nível diferente, com um punch-in de 0,2 s na entrada e um pulso de 3% quando uma palavra forte é dita. Dá ritmo sem trocar de plano. Origem do zoom no alto (`50% 25–30%`) para não cortar a cabeça.
- **Legendas.** Blocos de até 3 palavras, quebrando em pontuação ou pausa maior que 0,5 s. A palavra ativa ganha fundo (rosa e itálico se for palavra forte, vinho translúcido se for comum). Conjunto `DESTAQUES` define as palavras fortes: escolha por vídeo, 10 a 16 palavras.
- **Etiquetas e frases no alto.** Uma por vez, em y ≈ 285–292, entrada com mola e fade. A janela é calculada pelo tempo das palavras (`quando('palavra')`), não escrita à mão.
- **Cartão final.** Fundo vinho, caixa branca com logo, frase e chamada, sementes girando devagar ao fundo. Entra logo depois da última fala (`FIM_FALA + 0.05`) e dura ~3 s.
- **Duração.** `DURACAO_EDICAOn = round((FIM_FALA + 3.0) * 30)`.

## Efeitos sonoros (`public/sfx/`)
Volumes que usei: 0.2 a 0.45, sempre abaixo da voz.
- `swoosh` e `clique`: nas trocas de corte (alterne, um clique a cada 3).
- `pop`: quando uma etiqueta ou frase entra.
- `sino`: na palavra de virada ou de identificação.
- `fecho`: no início do cartão final.
- `bolha`: balão ou item que surge. Outros disponíveis: `bip`, `boom`, `confirma`, `cortina`, `impacto`, `largada`, `moeda`, `motor`, `papel`, `whoosh`.
- Não há música da marca. Não coloque música sem o usuário fornecer.

## Vídeo sem fala
O b-roll do caderno não tinha voz aproveitável. Nesse caso: ritmo só com cortes e zoom, frases curtas no alto contando uma mini história (problema, virada, chamada), barra de progresso, SFX e cartão final. Avise que o áudio original é só ambiente.

## Erros que já aconteceram e como evitar
1. **ffmpeg morto por memória** ao cortar 10 trechos direto do 4K HEVC. Reduza para 1080×1920 uma vez e corte do arquivo reduzido.
2. **Whisper falha** (`metadata_errors`) com `transcribe(caminho)`. Passe o áudio como array float32 (`scripts/transcrever.py`).
3. **Transcrição com erro** ("coros" por "custos"). Revise o JSON de palavras antes de renderizar.
4. **Balões e legendas na cara da pessoa** (vídeo 4). O usuário reclamou. Tudo que for destaque vai no alto, acima da cabeça, uma peça por vez.
5. **Três frases ao mesmo tempo** na troca (vídeo 5). Fade de 0,12 s e início da próxima só depois do fim da anterior.
6. **Texto afirmando mais do que o evento entrega.** Dê preferência a "entender", "começar", "primeiros passos", nunca a "garantir", "resolver" ou "organizar em 4 horas".
7. **Arquivos pesados no git.** Vídeos renderizados e `public/edicaoN/` entram no `.gitignore`. Entregue o MP4 pelo envio de arquivo.
8. **Renderização longa no Remotion.** ~10 s de render por segundo de vídeo com `--concurrency=3` (o vídeo 6, de 43 s, levou uns 8 minutos). O mesmo vídeo montado só com ffmpeg (`scripts/montar_rapido.py`, zoom por corte, legendas, efeitos e cartão) saiu em ~20 s. O caminho rápido não tem etiquetas animadas nem barra de progresso. Prefira-o e use o Remotion só quando precisar desses gráficos.
9. **Análise crítica.** `scripts/analisar.py` no vídeo 6 achou 18 frases repetidas (várias tomadas dos itens 3 e 5), 2 muletas e 14 pausas longas. O usuário quer que eu corte tudo isso sem pedir.

## O que eu não consigo conferir
Só vejo quadros soltos, não o vídeo rodando nem o som. Diga isso ao usuário. Itens que merecem olhar humano: sincronia fina da legenda, volume dos efeitos, ritmo geral.

## Como o usuário trabalha
- Escreve rápido, informal, às vezes com erro de digitação. Entenda a intenção.
- Aprova por iteração: entrega, ele comenta, eu ajusto. Quando disse "faça sem me pedir nada", é para decidir sozinho e avisar as suposições depois.
- Corrige o que soa errado para a marca (ex.: "turma piloto não pega bem", "não prometa o que não pode cumprir"). Guarde essas correções como regra.
- Publica as páginas sozinho no Netlify gratuito e hospeda imagens na Hotmart. O checkout do workshop é Hotmart.

## Correções do vídeo 6 (feedback do usuário)
O usuário apontou três falhas na primeira versão do vídeo 6. Todas vieram de eu não ter analisado com olhar crítico:
1. **~1 s de respiro no começo.** Os tempos do Whisper puseram a primeira palavra 0,8 s antes da fala real. Corrigi apertando as bordas de cada trecho pela energia do áudio.
2. **"Um, um" duplicado.** Ela falou "um" duas vezes (recomeço) e o Whisper só transcreveu uma. Achei ao transcrever de novo o áudio cortado. O primeiro "um" foi descartado.
3. **Vídeo não centralizado.** O rosto ficava em x ≈ 0,35 a 0,41 (esquerda). Passei a detectar o rosto e refazer o recorte centrado a partir do 4K (`reenquadrar.py`), com mais espaço acima da cabeça para os textos.
Lição: antes de entregar, confira o **primeiro segundo**, as **juntas entre cortes** e o **enquadramento** em todos os cortes, não só os quadros do meio.
