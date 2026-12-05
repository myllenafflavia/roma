# Captação Romã Atômica

Plataforma de captação de patrocínios do projeto *Lella Ligeira*: inteligência de mercado, CRM de patrocínios e preparação de e-mails. Usa o design system da Romã (Montserrat, paleta rosa, malva e vinho, a romã e as sementes).

## Como usar

Abra `index.html` (ou a página publicada). Não há instalação nem servidor: tudo roda no navegador e os dados ficam salvos nele (localStorage). Use *Projetos > Exportar backup* para guardar uma cópia.

A base começa vazia. A planilha da Romã entra por *Base de prospects > Importar planilha* (CSV com colunas como CNPJ, Razão social, Nome fantasia, Setor, Cluster, E-mail, Contato, Cargo, Notas, Canal). Os responsáveis são Paloma Rodrigues e Amara Hartmann.

## O que já funciona

Minha captação, Buscar empresas (filtros combinados, sede distinta de filial), Base de prospects (tabela, filtros salvos, importação e exportação CSV, duplicidade por CNPJ, consulta de CNPJ pela BrasilAPI), Ficha da empresa (score explicado, cobertura da pesquisa, evidências com link e data, contatos, indicações), Funil de 8 etapas com saídas, E-mails e campanhas (individual e em lote, uma mensagem por destinatário, checagem antes do disparo), Projetos (briefing e informações validadas) e Relatórios (por cluster, canal e responsável, com histórico de alterações).

## Dados públicos da web

A base consulta o cadastro público da Receita Federal por CNPJ, via BrasilAPI: razão social, nome fantasia, situação cadastral, CNAE principal e secundários, porte, matriz ou filial, município e UF, natureza jurídica e capital social. Para filiais, a plataforma consulta também a matriz e registra a UF da sede, que é o que o filtro de sede usa. Pode ser feito ao cadastrar uma empresa, ao colar uma lista de CNPJs, ao importar uma planilha ou na ficha. Cada empresa guarda a fonte e a data da consulta, e o cluster é sugerido pelo CNAE para a equipe confirmar.

O que essa fonte **não** entrega, e continua sendo pesquisa manual com fonte registrada: histórico de patrocínio, iniciativas culturais, contatos de marketing e patrocínios, política de apoio e calendário de seleção. Também não existe busca por critério (por exemplo, todas as fabricantes de autopeças de SP): a fonte responde só por CNPJ. Descobrir empresas por critério exige um provedor de inteligência empresarial licenciado ou a base completa da Receita em um servidor.

## O que ainda depende de um servidor

- **Envio e recebimento de e-mails.** A página prepara cada mensagem e a abre pronta no Gmail de romaatomica@gmail.com. O envio é feito por quem usa, que depois marca como enviado. Para enviar sozinha e ler respostas na mesma conversa, é preciso integrar a API do Gmail, com autorização da titular da conta.
- **Várias pessoas com permissões.** Hoje cada navegador tem seus dados. Compartilhar a base e controlar permissões por usuário exige banco de dados e login.
- **Provedores de dados empresariais.** Só a consulta cadastral por CNPJ está prevista na tela. O enriquecimento em lote depende da licença e do contrato com o provedor.
- **Redação por IA.** Os e-mails são montados por regras sobre o briefing, a ficha e o histórico. Referências a aprovações, incentivos, valores e contrapartidas só aparecem se estiverem em *Projetos > Informações validadas*.

## Publicar

No GitHub: *Settings > Pages > Build and deployment > Deploy from a branch*, escolha a branch e a pasta `/docs`.
