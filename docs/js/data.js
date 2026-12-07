/* Constantes do domínio. A base de empresas começa vazia e é preenchida por cadastro ou importação. */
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
const USUARIOS = ['Paloma Rodrigues', 'Amara Hartmann'];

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


// sc: critérios manuais de score. Os demais pontos saem de evidências, contatos e canal.
function emp(o) {
  return Object.assign({
    id: 'c' + Math.random().toString(36).slice(2, 9), exemplo: false, situacao: 'Ativa', matriz: true, filiais: [], marcas: [], grupo: '',
    cnaeSec: [], tags: [], evidencias: [], contatos: [], entrada: { tipo: 'nenhum', link: '', prazo: '', docs: '', instrucoes: '', fonte: '' },
    sc: { setor: 5, iniciativas: 0, apoio: false, cultural: false, recente: false, publico: 0, modalidade: 0, calendario: 'nenhum' },
    incompativel: '', fonte: '', opps: {}, historico: [], faixaFat: '', faixaFunc: '', nota: '',
  }, o);
}

// Planilha da equipe (app da Web do Apps Script). Com URL e chave aqui, qualquer pessoa que abrir o site já entra sincronizada.
// Atenção: o site é público, então quem tiver o endereço do site pode ler e alterar a base.
const PLANILHA_URL = '';
const PLANILHA_CHAVE = '';

/* Banco de dados (Supabase). A chave publicável pode ficar no site: sem login ela não lê nada (regras de acesso na tabela). */
const SUPA_URL = 'https://kdcmnncktyqicxjiswur.supabase.co';
const SUPA_KEY = 'sb_publishable_PnI9olpzJKXMXYlBV7iGRw_7v9HKF0d';
