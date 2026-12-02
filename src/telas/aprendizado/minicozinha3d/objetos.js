// Geometria e paleta da cozinha 3D. Modulo puro (sem three, sem React
// Native) para poder ser testado no jest e reutilizado pela cena.

export const ALTURA_BANCADA = 1;
export const CENTRO_PANELA = [-1.35, ALTURA_BANCADA, -0.5];

export const CORES_MATERIAIS = {
  madeira: '#8a5a33',
  madeiraEscura: '#5b3a20',
  metal: '#9aa3ad',
  metalEscuro: '#4b5563',
  panela: '#2f3542',
  panelaInterna: '#1b1f27',
  tabua: '#c89b63',
  chao: '#20160f',
  parede: '#2a2119',
  fogo: '#f97316',
  fogoQuente: '#fbbf24'
};

// Forma e cor de cada ingrediente a partir do nome. Nao precisa ser fiel ao
// alimento real: precisa ser reconhecivel em 3D e leve.
export const FORMAS = [
  { chave: /peixe|camar|sardin|atum|salmao|bacalhau|lula|polvo|fruto do mar/i, tipo: 'peixe', cor: '#e0a458' },
  { chave: /carne|frango|porco|boi|costela|linguica|bacon|file|patinho|acem/i, tipo: 'carne', cor: '#b5544a' },
  { chave: /queijo|requeijao|parmesao|mussarela|coalho/i, tipo: 'queijo', cor: '#f3d27a' },
  { chave: /ovo/i, tipo: 'ovo', cor: '#f5e9d0' },
  { chave: /leite|creme|iogurte|caldo/i, tipo: 'liquido', cor: '#eef2f5' },
  { chave: /farinha|polvilho|fuba|arroz|feijao|macarrao|trigo|aveia|flocos/i, tipo: 'grao', cor: '#d9c7a3' },
  { chave: /tomate|pimentao|pimenta|colorau|urucum/i, tipo: 'fruto', cor: '#d64545' },
  { chave: /cebola|alho/i, tipo: 'bulbo', cor: '#e8dcc8' },
  { chave: /batata|mandioca|aipim|inhame|cenoura|beterraba|abobora/i, tipo: 'raiz', cor: '#c98a4b' },
  { chave: /limao|laranja|abacaxi|manga|banana|goiaba|maracuja|fruta/i, tipo: 'fruta', cor: '#e8b33c' },
  { chave: /oleo|azeite|manteiga|gordura|dende/i, tipo: 'oleo', cor: '#e3b23c' },
  { chave: /sal|acucar|tempero|cominho|oregano|cheiro-verde|salsinha|coentro|manjeric|canela|cravo/i, tipo: 'tempero', cor: '#8fbf6a' },
  { chave: /agua|vinho|vinagre|cachaca|cerveja/i, tipo: 'garrafa', cor: '#7ab3c9' }
];

export function formaDoIngrediente(nome = '') {
  const encontrado = FORMAS.find((forma) => forma.chave.test(nome));
  return encontrado || { tipo: 'generico', cor: '#b8b8b8' };
}

// Bandeja baixa na frente da bancada: 5 colunas por 3 fileiras. Na vista
// isometrica os ingredientes ficam maiores e sem se cobrirem.
export const BANDEJA_TOPO = 0.64;

export function posicoesBancada(quantidade) {
  return Array.from({ length: quantidade }, (_, indice) => {
    const coluna = indice % 5;
    const linha = Math.floor(indice / 5);
    return [-1.72 + coluna * 0.86, BANDEJA_TOPO + 0.22, 1.42 + linha * 0.52];
  });
}

