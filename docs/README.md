# Captação Romã Atômica

Plataforma de captação de patrocínios do projeto *Lella Ligeira*: inteligência de mercado, CRM de patrocínios e preparação de e-mails. Usa o design system da Romã (Montserrat, paleta rosa, malva e vinho, a romã e as sementes).

## Como usar

Abra `index.html` (ou a página publicada). Não há instalação nem servidor: tudo roda no navegador e os dados ficam salvos nele (localStorage). Use *Projetos > Exportar backup* para guardar uma cópia.

A base começa vazia. A planilha da Romã entra por *Base de prospects > Importar planilha* (CSV com colunas como CNPJ, Razão social, Nome fantasia, Setor, Cluster, E-mail, Contato, Cargo, Notas, Canal). Os responsáveis são Paloma Rodrigues e Amara Hartmann.

## O que já funciona

Minha captação, Buscar empresas (filtros combinados, sede distinta de filial), Base de prospects (tabela, filtros salvos, importação e exportação CSV, duplicidade por CNPJ, consulta de CNPJ pela BrasilAPI), Ficha da empresa (score explicado, cobertura da pesquisa, evidências com link e data, contatos, indicações), Funil de 8 etapas com saídas, E-mails e campanhas (individual e em lote, uma mensagem por destinatário, checagem antes do disparo), Projetos (briefing e informações validadas) e Relatórios (por cluster, canal e responsável, com histórico de alterações).

## Dados públicos da web

A base consulta o cadastro público da Receita Federal por CNPJ, via BrasilAPI: razão social, nome fantasia, situação cadastral, CNAE principal e secundários, porte, matriz ou filial, município e UF, natureza jurídica e capital social. Para filiais, a plataforma consulta também a matriz e registra a UF da sede, que é o que o filtro de sede usa. Pode ser feito ao cadastrar uma empresa, ao colar uma lista de CNPJs, ao importar uma planilha ou na ficha. Cada empresa guarda a fonte e a data da consulta, e o cluster é sugerido pelo CNAE para a equipe confirmar.

### Buscar empresas por critério

A aba "Na base da Receita", em Buscar empresas, pesquisa um índice gerado a partir dos dados abertos de CNPJ da Receita Federal (265 mil empresas, uma lista por estado). Filtros: UF da sede, segmento, nome, CNPJ ou atividade, município e capital social mínimo. Cada resultado pode ser adicionado à base e depois completado pela consulta por CNPJ.

O que entra no índice: matrizes ativas, com atividade principal em setores de interesse do projeto, porte "demais" e capital social de pelo menos R$ 100 mil (mais fundações privadas). Por isso a busca devolve a sede, não as filiais, e capital social não é faturamento nem capacidade de patrocinar. O e-mail e o telefone do cadastro entram (cerca de 172 mil empresas têm e-mail), com dois cuidados: e-mails que parecem de contabilidade e caixas como fiscal@, faturamento@ e juridico@ são descartados, e o que sobra pode continuar sendo de terceiro. Ao adicionar a empresa, o e-mail vira um contato "Institucional" não verificado, com a origem registrada. Não há LinkedIn nem redes sociais em fonte pública em massa: cole os links na ficha.

Para atualizar, rode todo mês `python3 tools/gerar_indice_receita.py --mes AAAA-MM --saida docs/data/receita --trabalho <pasta temporária>` (cerca de 12 minutos e 15 GB de download) e publique a pasta `docs/data/receita`.

O que nenhuma fonte pública entrega, e continua sendo pesquisa manual com fonte registrada: histórico de patrocínio, iniciativas culturais, contatos de marketing e patrocínios, política de apoio e calendário de seleção.

## Planilha do Google (base compartilhada)

Sem planilha, os dados ficam só no navegador de quem usa. Com ela ligada, cada alteração vai para uma planilha do Google, e quem abre o site carrega a versão mais recente.

1. Crie uma planilha nova no Google Sheets com a conta romaatomica@gmail.com.
2. Na planilha, abra Extensões > Apps Script, apague o código de exemplo e cole o conteúdo de `tools/planilha_apps_script.gs`. Troque `troque-esta-chave` por uma senha só de vocês e salve.
3. Clique em Implantar > Nova implantação > tipo "App da Web". Executar como: eu. Quem pode acessar: qualquer pessoa. Autorize o acesso quando o Google pedir e copie a URL que termina em `/exec`.
4. No site, em Projetos > Planilha do Google, cole a URL e a chave e clique em "Salvar e sincronizar". Faça o mesmo no navegador de cada pessoa.

A planilha ganha as abas Empresas, Contatos, Funil, Histórico, Tarefas e Alterações, reescritas a cada sincronização (edite pelo site, não pela planilha), e uma aba oculta `_estado` com a base completa. Se duas pessoas alterarem ao mesmo tempo, o site avisa e pede para escolher qual versão fica.

## O que ainda depende de um servidor

- **Envio e recebimento de e-mails.** A página prepara cada mensagem e a abre pronta no Gmail de romaatomica@gmail.com. O envio é feito por quem usa, que depois marca como enviado. Para enviar sozinha e ler respostas na mesma conversa, é preciso integrar a API do Gmail, com autorização da titular da conta.
- **Várias pessoas com permissões.** Hoje cada navegador tem seus dados. Compartilhar a base e controlar permissões por usuário exige banco de dados e login.
- **Provedores de dados empresariais.** Só a consulta cadastral por CNPJ está prevista na tela. O enriquecimento em lote depende da licença e do contrato com o provedor.
- **Redação por IA.** Os e-mails são montados por regras sobre o briefing, a ficha e o histórico. Referências a aprovações, incentivos, valores e contrapartidas só aparecem se estiverem em *Projetos > Informações validadas*.

## Publicar

No GitHub: *Settings > Pages > Build and deployment > Deploy from a branch*, escolha a branch e a pasta `/docs`.

## Login

O painel abre com login (pessoa e senha). A senha também decifra a base inicial publicada em `docs/data/base_inicial.enc.json`, criptografada com AES-GCM. Para trocar a senha, gere o arquivo de novo: `SENHA='nova-senha' node tools/cifrar_base.mjs base.json docs/data/base_inicial.enc.json` (a senha antiga deixa de funcionar). Sem servidor, o login não protege o que já está salvo num navegador além de esconder a tela, e o índice da Receita continua aberto (é dado público).

## Banco de dados (Supabase)

A base fica na tabela `estado` do projeto Supabase (uma linha, `id = principal`). O login usa os usuários de Authentication > Users; sem login as regras da tabela não entregam nada. Cada alteração vai para o banco em segundo plano e, a cada 20 segundos, o site traz o que a outra pessoa mudou. Se as duas editarem ao mesmo tempo, as versões são juntadas empresa por empresa. Sem internet, o trabalho fica salvo no aparelho e é enviado quando a conexão volta.

## Lei Rouanet (SALIC)

A aba Projetos culturais consulta a API pública do SALIC (api.salic.cultura.gov.br): projetos por nome, área, segmento, UF e ano de captação, e os patrocinadores de cada projeto com o valor aportado. Na ficha, o quadro Lei Rouanet mostra os patrocínios da empresa (somando matriz e filiais pela raiz do CNPJ); os 5 mais recentes viram evidências e contam no score.

O SALIC lista as doações da mais antiga para a mais nova e cada chamada leva segundos, então os patrocínios das empresas da base vêm de um índice pré-calculado em `docs/data/salic.json`, gerado por `tools/indice_salic.py`. Empresas novas podem ser consultadas ao vivo pela ficha ou em lote (Consultar no SALIC, na barra de selecionadas). O SALIC não publica e-mail de patrocinador.
