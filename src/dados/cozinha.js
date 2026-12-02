import { RECEITAS } from './receitas';

// Regras do ciclo da Minicozinha: partida curta, mapa do Brasil, caderno de
// receitas, receita do dia e o mentor que explica o erro. Tudo puro, para
// poder ser testado sem tela.

export const TEMPO_PARTIDA = 90; // segundos por partida
export const TEMPO_APERTO = 25; // abaixo disso o cronometro fica em alerta
export const META_POR_REGIAO = 1; // pratos cozinhados para abrir a proxima regiao
export const BRASAS_POR_TEMPO = 12; // bonus maximo por terminar rapido
export const BRASAS_FOTO_REAL = 25; // bonus por provar que cozinhou de verdade

export const REGIOES = [
  { id: 'norte', nome: 'Norte', emoji: '🌳', cor: '#2f855a', descricao: 'Tucupi, jambu e mandioca.' },
  { id: 'nordeste', nome: 'Nordeste', emoji: '🌵', cor: '#c05621', descricao: 'Dendê, coco e tempero forte.' },
  { id: 'centro-oeste', nome: 'Centro-Oeste', emoji: '🐆', cor: '#b7791f', descricao: 'Frango, arroz e fogão de fazenda.' },
  { id: 'sudeste', nome: 'Sudeste', emoji: '🏙️', cor: '#4a5568', descricao: 'Feijoada, feira e padaria.' },
  { id: 'sul', nome: 'Sul', emoji: '🍇', cor: '#553c9a', descricao: 'Panela de barro e cozimento lento.' },
  { id: 'todo-o-brasil', nome: 'Todo o Brasil', emoji: '🇧🇷', cor: '#2b6cb0', descricao: 'Clássicos que atravessam o país.' }
];

export function normalizarRegiao(regiao) {
  return String(regiao || '').trim().toLowerCase();
}

export function idDaRegiao(regiao) {
  return normalizarRegiao(regiao)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '-');
}

export function pratosDaRegiao(regiaoId, receitas = RECEITAS) {
  return receitas.filter((receita) => idDaRegiao(receita.regiao) === regiaoId);
}

export function receitasPorRegiao(receitas = RECEITAS) {
  return REGIOES.map((regiao) => ({
    ...regiao,
    pratos: pratosDaRegiao(regiao.id, receitas)
  }));
}

/**
 * Uma regiao abre quando a anterior ja rendeu META_POR_REGIAO pratos
 * cozinhados. "Todo o Brasil" fica sempre aberto: sao os classicos que
 * apresentam o jogo.
 */
export function regiaoDesbloqueada(regiaoId, pratos = {}) {
  if (regiaoId === 'todo-o-brasil') return true;
  const indice = REGIOES.findIndex((r) => r.id === regiaoId);
  if (indice <= 0) return true;
  const anterior = REGIOES[indice - 1];
  const feitosNaAnterior = pratosDaRegiao(anterior.id).filter((receita) => pratos[receita.id]?.vezes > 0).length;
  return feitosNaAnterior >= META_POR_REGIAO;
}

export function mapaDoBrasil(pratos = {}) {
  return receitasPorRegiao().map((regiao) => {
    const abertos = regiaoDesbloqueada(regiao.id, pratos);
    const feitos = regiao.pratos.filter((receita) => pratos[receita.id]?.vezes > 0).length;
    return {
      ...regiao,
      aberta: abertos,
      feitos,
      total: regiao.pratos.length
    };
  });
}

export function cadernoDeReceitas(pratos = {}, receitas = RECEITAS) {
  const total = receitas.length;
  const feitas = receitas.filter((receita) => pratos[receita.id]?.vezes > 0);
  const estrelas = receitas.reduce((soma, receita) => soma + (pratos[receita.id]?.estrelas || 0), 0);
  return {
    total,
    feitas: feitas.length,
    estrelas,
    completo: feitas.length === total,
    percentual: total ? Math.round((feitas.length / total) * 100) : 0
  };
}

export function receitaDoDia(data = new Date(), receitas = RECEITAS) {
  if (!receitas.length) return null;
  const dia = `${data.getFullYear()}-${data.getMonth() + 1}-${data.getDate()}`;
  let hash = 0;
  for (let i = 0; i < dia.length; i += 1) {
    hash = (hash * 31 + dia.charCodeAt(i)) % 100000;
  }
  return receitas[hash % receitas.length];
}

const CURIOSIDADES = {
  'feijoada-completa':
    'A feijoada não nasceu pronta: juntou o cozido português, o feijão africano e a farinha indígena. Cada região guarda a sua versão.',
  'moqueca-baiana':
    'O dendê e o leite de coco vieram da cozinha africana. A moqueca capixaba dispensa os dois e usa urucum para dar cor.',
  vatapa:
    'No Pará o vatapá leva camarão seco e castanha; na Bahia ele fica mais cremoso, com pão amolecido no leite de coco.',
  'bobo-de-camarao':
    'O creme do bobó é feito de mandioca, herança indígena. O camarão só entra no fim, para não endurecer.',
  barreado:
    'No litoral do Paraná a carne cozinha por horas numa panela lacrada com massa de farinha. O caldo vira pirão na hora de servir.',
  'coxinha-de-frango':
    'A coxinha nasceu como jeito de aproveitar o frango desfiado das vendas paulistanas, no fim do século 19.',
  'pastel-de-feira':
    'O pastel de feira tem parentesco com os rolinhos chineses trazidos por imigrantes. Virou símbolo das feiras de São Paulo.',
  'pao-de-queijo':
    'Pão de queijo não leva trigo: é polvilho de mandioca com queijo curado, receita mineira de origem nas fazendas.',
  acaraje:
    'Acarajé vem do iorubá "akará". O bolinho de feijão-fradinho frito no dendê é vendido pelas baianas até hoje.',
  quindim:
    'O quindim descende dos doces conventuais portugueses, feitos só de gemas, açúcar e coco.',
  'brigadeiro-tradicional':
    'O brigadeiro foi criado nos anos 1940, em campanhas políticas, e virou o doce de festa mais brasileiro.',
  'pudim-de-leite':
    'O pudim é parente do flan europeu; no Brasil ganhou o leite condensado e virou sobremesa de domingo.',
  'torta-de-liquidificador':
    'A torta de liquidificador virou febre nos anos 1970, quando o eletrodoméstico chegou às cozinhas.',
  'farofa-especial-de-bacon':
    'Farofa vem do tupi e a farinha de mandioca é indígena. O bacon é a contribuição mais recente dessa história.',
  tacaca:
    'O tucupi é o caldo da mandioca brava, cozido por horas para perder o veneno. O jambu deixa a boca dormente.',
  'galinhada-goiana':
    'A galinhada é prato de festa no interior de Goiás: arroz, frango caipira e açafrão na mesma panela.'
};

export function curiosidadeDaReceita(receitaId) {
  return CURIOSIDADES[receitaId] || 'Cada prato brasileiro carrega pelo menos três cozinhas: a indígena, a africana e a europeia.';
}

// Qual receita usa este ingrediente? Serve para o mentor explicar o intruso.
export function receitaDoIngrediente(nome, receitas = RECEITAS, excetoId = null) {
  const alvo = String(nome || '').toLowerCase();
  if (!alvo) return null;
  const achada = receitas.find((receita) => receita.id !== excetoId
    && (receita.ingredientes || []).some((item) => String(item).toLowerCase() === alvo));
  return achada || null;
}

/**
 * Explicacao do erro de temperatura. Recebe o valor onde o marcador parou e a
 * faixa ideal, e devolve o motivo — nao so "errou".
 */
export function explicarPonto(calor, valor, zona) {
  const forno = calor?.equipamento === 'forno';
  const acima = valor > zona.fim;
  if (acima) {
    return forno
      ? `Passou do ponto: forno acima de ${Math.round(calor.alvo)}°C queima a borda antes de assar por dentro.`
      : 'Fogo alto demais: a parte de fora queima e o meio fica cru. Da próxima, pare na faixa verde.';
  }
  return forno
    ? `Ficou abaixo do ponto: forno frio não doura nem firma a massa. Espere chegar perto de ${Math.round(calor.alvo)}°C.`
    : 'Fogo baixo demais: o alimento cozinha no próprio vapor e não doura. Suba um pouco e tente de novo.';
}

export function segundosRestantesBonus(segundos) {
  const restante = Math.max(0, Math.min(TEMPO_PARTIDA, Math.round(segundos)));
  return Math.max(0, Math.round((restante / TEMPO_PARTIDA) * BRASAS_POR_TEMPO));
}

export function formatarCronometro(segundos) {
  const total = Math.max(0, Math.ceil(segundos));
  const minutos = Math.floor(total / 60);
  const resto = total % 60;
  return `${minutos}:${String(resto).padStart(2, '0')}`;
}
