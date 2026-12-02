// Itens que as Brasas compram para a cozinha do jogador. Cada um aparece na
// cena da Minicozinha (2.5D) e fica salvo no progresso.
export const DECORACAO = [
  {
    id: 'planta',
    nome: 'Manjericão na janela',
    emoji: '🌿',
    preco: 60,
    descricao: 'Um cheiro fresco na bancada.'
  },
  {
    id: 'pano',
    nome: 'Pano de prato xadrez',
    emoji: '🧣',
    preco: 40,
    descricao: 'Todo chef tem o seu.'
  },
  {
    id: 'luminaria',
    nome: 'Luminária pendente',
    emoji: '💡',
    preco: 90,
    descricao: 'Luz quente direto no preparo.'
  },
  {
    id: 'frigideira',
    nome: 'Panela de ferro',
    emoji: '🍳',
    preco: 120,
    descricao: 'Troca a panela preta por uma de ferro fundido.'
  }
];

export function itensDisponiveis(decoracao = {}) {
  return DECORACAO.map((item) => ({ ...item, possui: Boolean(decoracao?.[item.id]) }));
}
