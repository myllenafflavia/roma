/* Constantes do domínio e dados de demonstração.
   Todas as empresas, pessoas, CNPJs e e-mails abaixo são FICTÍCIOS e servem só para demonstrar o fluxo. */
const TODAY = new Date(); TODAY.setHours(12, 0, 0, 0);
const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (n) => { const d = new Date(TODAY); d.setDate(d.getDate() + n); return iso(d); };
const HOJE = iso(TODAY);

const ETAPAS = [
  { n: 1, nome: 'Selecionada para captação', prox: 'Confirmar argumento, canal e responsável' },
  { n: 2, nome: 'Pronta para abordagem', prox: 'Revisar e-mail, pedir introdução ou preparar inscrição' },
  { n: 3, nome: 'Abordagem realizada', prox: 'Registrar protocolo ou agendar follow-up' },
  { n: 4, nome: 'Em conversa', prox: 'Entender processo, prazo, interesse e material solicitado' },
  { n: 5, nome: 'Proposta em avaliação', prox: 'Registrar valor solicitado, data de decisão e interlocutor' },
  { n: 6, nome: 'Em negociação', prox: 'Ajustar proposta e registrar pendências' },
  { n: 7, nome: 'Patrocínio confirmado', prox: 'Acompanhar documentação e recebimento' },
  { n: 8, nome: 'Recurso recebido', prox: 'Registrar valor e data e encaminhar as entregas acordadas' },
];
const SAIDAS = { retomar: 'Retomar futuramente', encerrada: 'Encerrada sem patrocínio', descadastrada: 'Descadastrada de comunicações' };

const CLUSTERS = [
  { id: 'montadoras', nome: 'Montadoras e mobilidade', quem: 'Montadoras, importadoras, locadoras e empresas de mobilidade', gancho: 'a chance de levar uma história do automobilismo a públicos que vão conhecê-la no teatro e na escola', area: 'Marca, marketing e patrocínios' },
  { id: 'cadeia', nome: 'Cadeia automotiva', quem: 'Pneus, autopeças, lubrificantes, baterias, ferramentas, combustíveis e distribuidores', gancho: 'a trajetória de uma piloto contada a partir de sua técnica, ambição e escolhas', area: 'Marketing, comunicação e relações institucionais' },
  { id: 'esporte', nome: 'Automobilismo e esporte', quem: 'Marcas com atuação em competições, equipamentos, mídia esportiva e marketing esportivo', gancho: 'a ampliação do repertório de histórias do automobilismo que chegam ao público', area: 'Patrocínios, marca e parcerias' },
  { id: 'engenharia', nome: 'Engenharia, indústria e tecnologia', quem: 'Fabricantes industriais, automação, software e empresas de engenharia', gancho: 'o diálogo com mulheres em carreiras técnicas, a partir da história de uma mulher no automobilismo', area: 'Institucional, marca e investimento social' },
  { id: 'educacao', nome: 'Educação e formação', quem: 'Grupos educacionais, editoras, sistemas de ensino e empresas com institutos de educação', gancho: 'as sessões gratuitas em escolas e o acesso dos estudantes ao teatro', area: 'Instituto, parcerias e projetos educacionais' },
  { id: 'financas', nome: 'Finanças e seguros', quem: 'Bancos, seguradoras, meios de pagamento e grupos com investimento cultural', gancho: 'o acesso gratuito à cultura e a possibilidade de inscrição em programas de patrocínio', area: 'Marketing institucional, cultura e patrocínios' },
  { id: 'consumo', nome: 'Consumo e varejo', quem: 'Redes varejistas e marcas de beleza, vestuário, alimentos, bebidas e bens de consumo', gancho: 'a afinidade com os públicos e territórios da marca, nas cidades em que ela atua culturalmente', area: 'Marca, comunicação e marketing regional' },
  { id: 'energia', nome: 'Energia, infraestrutura e logística', quem: 'Energia, concessões, transportes, logística e grandes operadores regionais', gancho: 'a circulação cultural em municípios de interesse da empresa, conforme a rota prevista do projeto', area: 'Relações institucionais, sustentabilidade e investimento social' },
  { id: 'comunicacao', nome: 'Comunicação e entretenimento', quem: 'Grupos de mídia, produtoras de conteúdo, plataformas e empresas de entretenimento', gancho: 'a divulgação, o conteúdo ou a associação editorial à história de Lella', area: 'Parcerias, conteúdo e projetos especiais' },
  { id: 'institutos', nome: 'Institutos, fundações e editais', quem: 'Braços sociais de empresas, fundações empresariais e programas estruturados de seleção', gancho: 'a inscrição conforme tema, público, território e janela de cada programa', area: 'Gestor do programa ou portal oficial' },
];
const TAGS = ['mulheres_no_esporte', 'mulheres_em_carreiras_tecnicas', 'acesso_a_cultura', 'educacao', 'automobilismo', 'atuacao_no_territorio', 'historico_de_patrocinio_cultural', 'edital_aberto'];
const MODALIDADES = { financeiro: 'Patrocínio financeiro', servicos: 'Apoio em serviços', divulgacao: 'Parceria de divulgação' };
const ENTRADAS = { email: 'E-mail direto', indicacao: 'Indicação', formulario: 'Formulário', portal: 'Portal de patrocínios', edital: 'Edital', institucional: 'Contato institucional', nenhum: 'Ainda sem canal' };
const OBJETIVOS = {
  decisor: 'Descobrir quem decide',
  apresentar: 'Apresentar o projeto',
  proposta: 'Enviar proposta solicitada',
  followup: 'Fazer follow-up',
  retomar: 'Retomar no próximo ciclo',
};
const USUARIOS = ['Paloma Rodrigues', 'Equipe Romã'];

const SEED_PROJECT = {
  id: 'lella', nome: 'Lella Ligeira', meta: 0,
  sinopse: 'Espetáculo sobre a trajetória de Lella Lombardi na Fórmula 1.',
  formato: 'Apresentações gratuitas em teatros e escolas.',
  publico: 'Estudantes, famílias e público de teatro, inclusive quem nunca acompanhou uma corrida.',
  territorio: 'A definir pela rota de circulação.',
  assinatura: 'Paloma Rodrigues | Romã Atômica',
  aprovacoes: [],   // só o que estiver aqui pode ser citado nos e-mails (aprovações, incentivos, valores, contrapartidas)
  materiais: [],    // materiais aprovados, ex.: { nome, link }
};

function contato(nome, cargo, area, email, tel, origem, verificado) { return { nome, cargo, area, email, tel: tel || '', origem, verificado: verificado || null }; }
function ev(texto, link, data, tipo) { return { texto, link: link || '', data, tipo: tipo || 'patrocinio' }; }

// sc: critérios manuais de score. Os demais pontos saem de evidências, contatos e canal.
function emp(o) {
  return Object.assign({
    id: 'c' + Math.random().toString(36).slice(2, 9), exemplo: true, situacao: 'Ativa', matriz: true, filiais: [], marcas: [], grupo: '',
    cnaeSec: [], tags: [], evidencias: [], contatos: [], entrada: { tipo: 'nenhum', link: '', prazo: '', docs: '', instrucoes: '', fonte: '' },
    sc: { setor: 5, iniciativas: 0, apoio: false, cultural: false, recente: false, publico: 0, modalidade: 0, calendario: 'nenhum' },
    incompativel: '', fonte: 'Exemplo de demonstração', opps: {}, historico: [], faixaFat: '', faixaFunc: '', nota: '',
  }, o);
}

function seedCompanies() {
  const P = 'Paloma Rodrigues', E = 'Equipe Romã';
  const list = [
    emp({ cnpj: '11.111.111/0001-01', razao: 'Pneus Tupinambá S.A.', fantasia: 'Pneus Tupinambá', site: 'pneustupinamba.exemplo', cidade: 'Campinas', uf: 'SP', cnae: '2211-1/00', cnaeDesc: 'Fabricação de pneumáticos e de câmaras de ar', setor: 'Pneus', cluster: 'cadeia', porte: 'Grande', grupo: 'Grupo Tupinambá', marcas: ['Tupinambá', 'Tupi Racing'], faixaFat: 'R$ 500 mi a 1 bi (estimativa)', faixaFunc: '1.000 a 5.000 (estimativa)',
      resumo: 'Fabrica pneus para carros de passeio, utilitários e competição.', tags: ['automobilismo', 'historico_de_patrocinio_cultural'],
      evidencias: [ev('apoiou uma temporada de corridas de kart juvenil (exemplo)', 'https://exemplo.invalid/kart', addDays(-200)), ev('patrocinou um festival de teatro regional (exemplo)', 'https://exemplo.invalid/festival', addDays(-420), 'cultura')],
      contatos: [contato('Marina Duarte', 'Gerente de marca', 'Marketing', 'marina.duarte@pneustupinamba.exemplo', '', 'LinkedIn (exemplo)', addDays(-30)), contato('Atendimento institucional', 'Caixa geral', 'Institucional', 'contato@pneustupinamba.exemplo', '', 'Site da empresa', null)],
      entrada: { tipo: 'email', link: '', prazo: '', docs: '', instrucoes: 'Propostas por e-mail para a área de marca.', fonte: 'Site, página de imprensa (exemplo)' },
      sc: { setor: 9, iniciativas: 13, apoio: true, cultural: true, recente: true, publico: 8, modalidade: 8, calendario: 'nenhum' },
      opps: { lella: { etapa: 4, resp: P, valor: 120000, previsao: addDays(25), proxAcao: 'Enviar a apresentação pedida pela gerente de marca', retorno: HOJE, ultimoContato: addDays(-3) } },
      historico: [
        { id: 'h1', pid: 'lella', t: 'envio', at: addDays(-9), by: P, assunto: 'Uma história da Fórmula 1 para levar aos teatros e às escolas', texto: 'Primeiro contato enviado à área de marca.' },
        { id: 'h2', pid: 'lella', t: 'resposta', at: addDays(-3), by: 'Marina Duarte', texto: 'Obrigada pelo contato. Pode me mandar a apresentação com a proposta de circulação?', tratado: false },
      ] }),
    emp({ cnpj: '11.111.111/0002-82', razao: 'Tupi Premium Marcas Ltda', fantasia: 'Tupi Premium', site: 'tupipremium.exemplo', cidade: 'Campinas', uf: 'SP', cnae: '4530-7/03', cnaeDesc: 'Comércio a varejo de peças e acessórios novos para veículos', setor: 'Pneus', cluster: 'cadeia', porte: 'Médio', grupo: 'Grupo Tupinambá', marcas: ['Tupi Premium'],
      resumo: 'Marca de pneus premium do mesmo grupo da Pneus Tupinambá.', tags: ['automobilismo'],
      evidencias: [], contatos: [contato('Atendimento Tupi Premium', 'Caixa geral', 'Institucional', 'contato@tupipremium.exemplo', '', 'Site da empresa', null)],
      entrada: { tipo: 'institucional', link: '', prazo: '', docs: '', instrucoes: '', fonte: 'Site (exemplo)' },
      sc: { setor: 8, iniciativas: 4, apoio: false, cultural: false, recente: false, publico: 6, modalidade: 5, calendario: 'nenhum' },
      opps: { lella: { etapa: 1, resp: E, valor: 0, previsao: '', proxAcao: 'Confirmar argumento, canal e responsável', retorno: '', ultimoContato: '' } } }),
    emp({ cnpj: '22.222.222/0001-03', razao: 'Autopeças Vale do Paraíba Ltda', fantasia: 'AutoVale', site: 'autovale.exemplo', cidade: 'São José dos Campos', uf: 'SP', cnae: '2945-0/00', cnaeDesc: 'Fabricação de peças e acessórios para o sistema motor', setor: 'Autopeças', cluster: 'cadeia', porte: 'Médio',
      resumo: 'Fabrica componentes de motor para montadoras e reposição.', tags: ['atuacao_no_territorio', 'mulheres_em_carreiras_tecnicas'],
      evidencias: [ev('mantém um programa de estágio técnico voltado a mulheres (exemplo)', 'https://exemplo.invalid/estagio', addDays(-120), 'mulheres')],
      contatos: [contato('Renata Lopes', 'Analista de comunicação', 'Comunicação', 'renata.lopes@autovale.exemplo', '', 'Indicação de evento (exemplo)', addDays(-60))],
      entrada: { tipo: 'email', link: '', prazo: '', docs: '', instrucoes: '', fonte: 'Contato de evento (exemplo)' },
      sc: { setor: 8, iniciativas: 8, apoio: false, cultural: false, recente: false, publico: 6, modalidade: 6, calendario: 'nenhum' } }),
    emp({ cnpj: '33.333.333/0001-04', razao: 'Lubrificantes Aurora S.A.', fantasia: 'Aurora Lubrificantes', site: 'aurora-lub.exemplo', cidade: 'Rio de Janeiro', uf: 'RJ', matriz: true, filiais: [{ cidade: 'Guarulhos', uf: 'SP' }], cnae: '1921-7/00', cnaeDesc: 'Fabricação de produtos do refino de petróleo', setor: 'Lubrificantes', cluster: 'cadeia', porte: 'Grande',
      resumo: 'Produz lubrificantes automotivos e industriais. A sede fica no Rio de Janeiro; em SP há apenas uma filial.', tags: ['automobilismo', 'historico_de_patrocinio_cultural'],
      evidencias: [ev('patrocina uma equipe de automobilismo de turismo (exemplo)', 'https://exemplo.invalid/equipe', addDays(-80), 'automobilismo')],
      contatos: [], entrada: { tipo: 'institucional', link: '', prazo: '', docs: '', instrucoes: '', fonte: 'Site (exemplo)' },
      sc: { setor: 9, iniciativas: 9, apoio: true, cultural: false, recente: true, publico: 5, modalidade: 6, calendario: 'nenhum' } }),
    emp({ cnpj: '44.444.444/0001-05', razao: 'Montadora Itapema do Brasil Ltda', fantasia: 'Itapema Motors', site: 'itapemamotors.exemplo', cidade: 'São Bernardo do Campo', uf: 'SP', cnae: '2910-7/01', cnaeDesc: 'Fabricação de automóveis, camionetas e utilitários', setor: 'Montadora', cluster: 'montadoras', porte: 'Grande', grupo: 'Itapema Global', marcas: ['Itapema'],
      resumo: 'Monta automóveis de passeio para o mercado nacional.', tags: ['automobilismo', 'acesso_a_cultura'],
      evidencias: [ev('apoia um instituto que leva teatro a escolas públicas (exemplo)', 'https://exemplo.invalid/instituto', addDays(-300), 'cultura')],
      contatos: [contato('Camila Prado', 'Coordenadora de patrocínios', 'Patrocínios', 'camila.prado@itapemamotors.exemplo', '', 'Site de patrocínios (exemplo)', addDays(-15))],
      entrada: { tipo: 'email', link: '', prazo: '', docs: '', instrucoes: '', fonte: 'Página de patrocínios (exemplo)' },
      sc: { setor: 10, iniciativas: 11, apoio: true, cultural: true, recente: false, publico: 8, modalidade: 8, calendario: 'conhecido' },
      opps: { lella: { etapa: 3, resp: P, valor: 0, previsao: '', proxAcao: 'Fazer follow-up do primeiro e-mail', retorno: addDays(-1), ultimoContato: addDays(-10) } },
      historico: [{ id: 'h3', pid: 'lella', t: 'envio', at: addDays(-10), by: P, assunto: 'Uma história da Fórmula 1 para levar aos teatros e às escolas', texto: 'Enviado para a coordenação de patrocínios.' }] }),
    emp({ cnpj: '55.555.555/0001-06', razao: 'Instituto Sol Nascente', fantasia: 'Instituto Sol Nascente', site: 'solnascente.exemplo', cidade: 'São Paulo', uf: 'SP', cnae: '9430-8/00', cnaeDesc: 'Atividades de associações de defesa de direitos sociais', setor: 'Instituto', cluster: 'institutos', porte: 'Médio', grupo: 'Grupo Sol Nascente',
      resumo: 'Braço social de um grupo empresarial. Seleciona projetos culturais e educacionais por edital anual.', tags: ['acesso_a_cultura', 'educacao', 'edital_aberto'],
      evidencias: [ev('seleciona projetos culturais por edital anual (exemplo)', 'https://exemplo.invalid/edital', addDays(-40), 'edital')],
      contatos: [], entrada: { tipo: 'formulario', link: 'https://exemplo.invalid/solnascente/inscricao', prazo: addDays(18), docs: 'Plano do projeto; Orçamento; Currículo da equipe; CNPJ e certidões', instrucoes: 'Inscrição pelo formulário online, um projeto por proponente.', fonte: 'Regulamento do edital (exemplo)' },
      sc: { setor: 9, iniciativas: 12, apoio: true, cultural: true, recente: true, publico: 9, modalidade: 8, calendario: 'aberta' } }),
    emp({ cnpj: '66.666.666/0001-07', razao: 'Banco Mirante S.A.', fantasia: 'Banco Mirante', site: 'bancomirante.exemplo', cidade: 'São Paulo', uf: 'SP', cnae: '6422-1/00', cnaeDesc: 'Bancos múltiplos, com carteira comercial', setor: 'Banco', cluster: 'financas', porte: 'Grande', grupo: 'Mirante Financeiro',
      resumo: 'Banco com programa de patrocínio cultural e portal de submissão de projetos.', tags: ['historico_de_patrocinio_cultural', 'acesso_a_cultura'],
      evidencias: [ev('mantém um programa anual de patrocínio cultural (exemplo)', 'https://exemplo.invalid/mirante', addDays(-90), 'cultura')],
      contatos: [], entrada: { tipo: 'portal', link: 'https://exemplo.invalid/mirante/projetos', prazo: addDays(70), docs: 'Plano cultural; Cronograma; Planilha orçamentária', instrucoes: 'Recebe projetos exclusivamente pelo portal.', fonte: 'Portal do banco (exemplo)' },
      sc: { setor: 7, iniciativas: 8, apoio: true, cultural: true, recente: true, publico: 7, modalidade: 8, calendario: 'conhecido' } }),
    emp({ cnpj: '77.777.777/0001-08', razao: 'Seguradora Campo Largo S.A.', fantasia: 'Campo Largo Seguros', site: 'campolargo.exemplo', cidade: 'Curitiba', uf: 'PR', filiais: [{ cidade: 'São Paulo', uf: 'SP' }], cnae: '6512-0/00', cnaeDesc: 'Seguros não vida', setor: 'Seguradora', cluster: 'financas', porte: 'Grande',
      resumo: 'Seguradora de veículos com sede em Curitiba e escritório em SP.', tags: ['automobilismo'], evidencias: [], contatos: [], entrada: { tipo: 'nenhum', link: '', prazo: '', docs: '', instrucoes: '', fonte: '' },
      sc: { setor: 7, iniciativas: 3, apoio: false, cultural: false, recente: false, publico: 5, modalidade: 4, calendario: 'nenhum' } }),
    emp({ cnpj: '88.888.888/0001-09', razao: 'Grupo Educacional Girassol Ltda', fantasia: 'Girassol Educação', site: 'girassol.exemplo', cidade: 'São Paulo', uf: 'SP', cnae: '8513-9/00', cnaeDesc: 'Ensino fundamental', setor: 'Educação', cluster: 'educacao', porte: 'Grande', grupo: 'Grupo Girassol', marcas: ['Colégio Girassol', 'Sistema Girassol de Ensino'],
      resumo: 'Rede de escolas e sistema de ensino com instituto próprio.', tags: ['educacao', 'acesso_a_cultura'],
      evidencias: [ev('promove um circuito cultural nas escolas da rede (exemplo)', 'https://exemplo.invalid/circuito', addDays(-150), 'cultura')],
      contatos: [contato('Beatriz Nogueira', 'Gerente do instituto', 'Instituto', 'beatriz.nogueira@girassol.exemplo', '', 'Indicação (exemplo)', addDays(-20))],
      entrada: { tipo: 'indicacao', link: '', prazo: '', docs: '', instrucoes: 'Indicada por contato do setor cultural.', fonte: 'Indicação (exemplo)' },
      sc: { setor: 8, iniciativas: 12, apoio: true, cultural: true, recente: true, publico: 10, modalidade: 8, calendario: 'conhecido' } }),
    emp({ cnpj: '99.999.999/0001-10', razao: 'Cosméticos Lume Ltda', fantasia: 'Lume Beleza', site: 'lume.exemplo', cidade: 'Osasco', uf: 'SP', cnae: '2063-1/00', cnaeDesc: 'Fabricação de cosméticos, produtos de perfumaria e de higiene pessoal', setor: 'Beleza', cluster: 'consumo', porte: 'Médio',
      resumo: 'Marca de cosméticos com comunicação voltada ao público feminino.', tags: ['mulheres_no_esporte'],
      evidencias: [ev('patrocinou uma corrida de rua feminina (exemplo)', 'https://exemplo.invalid/corrida', addDays(-500), 'esporte')],
      contatos: [contato('Atendimento Lume', 'Caixa geral', 'Institucional', 'contato@lume.exemplo', '', 'Site', null)], entrada: { tipo: 'institucional', link: '', prazo: '', docs: '', instrucoes: '', fonte: 'Site (exemplo)' },
      sc: { setor: 4, iniciativas: 9, apoio: true, cultural: false, recente: false, publico: 6, modalidade: 5, calendario: 'nenhum' } }),
    emp({ cnpj: '12.121.212/0001-11', razao: 'Energia Serra Azul S.A.', fantasia: 'Serra Azul Energia', site: 'serraazul.exemplo', cidade: 'Belo Horizonte', uf: 'MG', filiais: [{ cidade: 'Campinas', uf: 'SP' }], cnae: '3514-0/00', cnaeDesc: 'Distribuição de energia elétrica', setor: 'Energia', cluster: 'energia', porte: 'Grande',
      resumo: 'Distribuidora de energia com atuação em Minas Gerais e filial em SP.', tags: ['atuacao_no_territorio'], evidencias: [], contatos: [], entrada: { tipo: 'nenhum', link: '', prazo: '', docs: '', instrucoes: '', fonte: '' },
      sc: { setor: 4, iniciativas: 2, apoio: false, cultural: false, recente: false, publico: 3, modalidade: 3, calendario: 'nenhum' } }),
    emp({ cnpj: '13.131.313/0001-12', razao: 'Logística Rota Sul Ltda', fantasia: 'Rota Sul', site: 'rotasul.exemplo', cidade: 'Santos', uf: 'SP', cnae: '4930-2/02', cnaeDesc: 'Transporte rodoviário de carga, intermunicipal', setor: 'Logística', cluster: 'energia', porte: 'Médio',
      resumo: 'Transportadora com operação na Baixada Santista e interior de SP.', tags: ['atuacao_no_territorio'],
      evidencias: [ev('apoia um projeto cultural na Baixada Santista (exemplo)', 'https://exemplo.invalid/baixada', addDays(-230), 'cultura')], contatos: [contato('Fábio Seixas', 'Analista de relações institucionais', 'Relações institucionais', 'fabio.seixas@rotasul.exemplo', '', 'Site', null)],
      entrada: { tipo: 'email', link: '', prazo: '', docs: '', instrucoes: '', fonte: 'Site (exemplo)' }, sc: { setor: 4, iniciativas: 6, apoio: true, cultural: true, recente: false, publico: 5, modalidade: 5, calendario: 'nenhum' },
      opps: { lella: { etapa: 0, saida: 'retomar', retomarEm: addDays(86), resp: E, valor: 0, previsao: '', proxAcao: 'Retomar conversa', retorno: addDays(86), ultimoContato: addDays(-14) } },
      historico: [{ id: 'h4', pid: 'lella', t: 'resposta', at: addDays(-14), by: 'Fábio Seixas', texto: 'Interessante, mas só avaliamos projetos em março. Voltem a falar conosco lá.', tratado: true }] }),
    emp({ cnpj: '14.141.414/0001-13', razao: 'Metalúrgica Fênix S.A.', fantasia: 'Fênix Indústria', site: 'fenix.exemplo', cidade: 'Sorocaba', uf: 'SP', cnae: '2592-6/01', cnaeDesc: 'Fabricação de produtos de trefilados de metal', setor: 'Indústria', cluster: 'engenharia', porte: 'Grande',
      resumo: 'Indústria metalúrgica com programa de formação técnica para mulheres.', tags: ['mulheres_em_carreiras_tecnicas'],
      evidencias: [ev('mantém um programa de formação técnica para mulheres (exemplo)', 'https://exemplo.invalid/fenix', addDays(-100), 'mulheres')], contatos: [], entrada: { tipo: 'nenhum', link: '', prazo: '', docs: '', instrucoes: '', fonte: '' },
      sc: { setor: 6, iniciativas: 9, apoio: false, cultural: false, recente: false, publico: 5, modalidade: 4, calendario: 'nenhum' } }),
    emp({ cnpj: '15.151.515/0001-14', razao: 'Mídia Esportiva Pole Ltda', fantasia: 'Pole Mídia', site: 'polemidia.exemplo', cidade: 'São Paulo', uf: 'SP', cnae: '5912-0/99', cnaeDesc: 'Atividades de pós-produção cinematográfica, de vídeos e de programas de televisão', setor: 'Mídia esportiva', cluster: 'esporte', porte: 'Pequeno',
      resumo: 'Produtora de conteúdo sobre automobilismo.', tags: ['automobilismo'],
      evidencias: [ev('produz um podcast sobre história do automobilismo (exemplo)', 'https://exemplo.invalid/pole', addDays(-60), 'automobilismo')],
      contatos: [contato('Diego Marins', 'Sócio e diretor de conteúdo', 'Conteúdo', 'diego@polemidia.exemplo', '', 'Contato direto (exemplo)', addDays(-10))], entrada: { tipo: 'email', link: '', prazo: '', docs: '', instrucoes: '', fonte: 'Contato direto (exemplo)' },
      sc: { setor: 9, iniciativas: 12, apoio: false, cultural: false, recente: false, publico: 6, modalidade: 8, calendario: 'nenhum' } }),
    emp({ cnpj: '16.161.616/0001-15', razao: 'Locadora Ponto Quente Ltda', fantasia: 'Ponto Quente Locadora', site: 'pontoquente.exemplo', cidade: 'São Paulo', uf: 'SP', cnae: '7711-0/00', cnaeDesc: 'Locação de automóveis sem condutor', setor: 'Locadora', cluster: 'montadoras', porte: 'Médio',
      resumo: 'Locadora de veículos com unidades em aeroportos.', tags: [], evidencias: [], contatos: [contato('Atendimento Ponto Quente', 'Caixa geral', 'Institucional', 'contato@pontoquente.exemplo', '', 'Site', null)], entrada: { tipo: 'institucional', link: '', prazo: '', docs: '', instrucoes: '', fonte: 'Site (exemplo)' },
      sc: { setor: 5, iniciativas: 0, apoio: false, cultural: false, recente: false, publico: 3, modalidade: 3, calendario: 'nenhum' }, descadastrado: true,
      historico: [{ id: 'h5', pid: 'lella', t: 'nota', at: addDays(-30), by: E, texto: 'Pediu remoção da lista de contatos. Bloqueado para novos disparos.' }] }),
    emp({ cnpj: '17.171.717/0001-16', razao: 'Editora Fio de Prumo Ltda', fantasia: 'Fio de Prumo', site: 'fiodeprumo.exemplo', cidade: 'São Paulo', uf: 'SP', cnae: '5811-5/00', cnaeDesc: 'Edição de livros', setor: 'Editora', cluster: 'educacao', porte: 'Médio',
      resumo: 'Editora de livros didáticos e paradidáticos.', tags: ['educacao'], evidencias: [ev('publica uma coleção de biografias para jovens leitores (exemplo)', 'https://exemplo.invalid/colecao', addDays(-70), 'educacao')],
      contatos: [contato('Luísa Ferraz', 'Coordenadora de projetos especiais', 'Projetos especiais', 'luisa.ferraz@fiodeprumo.exemplo', '', 'Site', addDays(-5))], entrada: { tipo: 'email', link: '', prazo: '', docs: '', instrucoes: '', fonte: 'Site (exemplo)' },
      sc: { setor: 8, iniciativas: 8, apoio: false, cultural: false, recente: false, publico: 9, modalidade: 6, calendario: 'nenhum' } }),
  ];
  // Distribui ids estáveis para a demonstração
  list.forEach((c, i) => { c.id = 'demo' + (i + 1); });
  return list;
}
