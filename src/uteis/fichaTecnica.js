// Dinheiro em centavos: evita erro de ponto flutuante ao somar muitos itens
// (0.1 + 0.2 não é 0.3) e preserva os centavos dos preços.
function paraCentavos(valor) {
  const absoluto = Math.abs(valor);
  return Math.sign(valor) * Math.round((absoluto + Number.EPSILON * Math.max(1, absoluto)) * 100);
}

// Parâmetros da simulação, não estimativas de preços reais de mercado.
export const PROGRESSAO_PRECIFICACAO = Object.freeze([
  [70, 60, 20], [80, 57, 18], [90, 54, 16], [100, 51, 14], [110, 48, 12],
  [120, 45, 10], [130, 42, 8], [140, 39, 6], [150, 36, 4], [160, 33, 2]
].map(([fatorCustoPercentual, margemAlvo, toleranciaPreco], indice) => Object.freeze({
  nivel: indice + 1, fatorCustoPercentual, margemAlvo, toleranciaPreco
})));

export function interpretarPrecoSimulado(texto = '') {
  const valor = texto.trim();
  if (!/^\d{1,7}(?:[.,]\d{1,2})?$/.test(valor)) return null;
  return Number(valor.replace(',', '.'));
}

export function calcularCustoPrato(insumos = []) {
  if (!Array.isArray(insumos) || insumos.length === 0) return 0;
  const total = insumos.reduce((acc, item) => {
    const qtd = Number(item.quantidade ?? item.qtd ?? 1);
    const custo = Number(item.custoUnitario ?? item.custoUnit ?? 0);
    return acc + paraCentavos(qtd * custo);
  }, 0);
  return total / 100;
}

export function calcularLucro(precoVenda = 0, custoPrato = 0) {
  const v = Number(precoVenda) || 0;
  const c = Number(custoPrato) || 0;
  return (paraCentavos(v) - paraCentavos(c)) / 100;
}

export function calcularMargem(lucro = 0, precoVenda = 0) {
  const v = Number(precoVenda) || 0;
  if (v <= 0) return 0;
  const l = Number(lucro) || 0;
  const margem = (l / v) * 100;
  return Math.round(margem * 10) / 10;
}

export function classificarMargem(margemPercentual = 0, lucro = 0) {
  if (lucro < 0) {
    return {
      status: 'prejuizo',
      rotulo: 'Prejuízo',
      cor: '#EF4444',
      dica: 'O preço de venda não cobre os insumos! Aumente o valor ou reduza o desperdício.'
    };
  }
  if (margemPercentual >= 50) {
    return {
      status: 'alta',
      rotulo: 'Alta Rentabilidade',
      cor: '#10B981',
      dica: 'Excelente margem! Prato com alta lucratividade para financiar o seu restaurante.'
    };
  }
  if (margemPercentual >= 25) {
    return {
      status: 'equilibrada',
      rotulo: 'Margem Equilibrada',
      cor: '#F5A623',
      dica: 'Padrão profissional da gastronomia. CMV saudável entre 30% e 40%.'
    };
  }
  return {
    status: 'apertada',
    rotulo: 'Margem Apertada',
    cor: '#EAB308',
    dica: 'Margem baixa. Pequenas variações no preço do insumo podem zerar seu lucro.'
  };
}

export const FICHAS_TECNICAS_PADRAO = {
  'brigadeiro-tradicional': {
    porcoes: 20,
    insumos: [
      { nome: 'Leite condensado (395g)', quantidade: 1, unidade: 'lata', custoUnitario: 8 },
      { nome: 'Cacau em pó 50%', quantidade: 3, unidade: 'colheres', custoUnitario: 1.5 },
      { nome: 'Manteiga sem sal', quantidade: 1, unidade: 'colher', custoUnitario: 2 },
      { nome: 'Granulado de chocolate', quantidade: 1, unidade: 'pacote', custoUnitario: 4 },
      { nome: 'Sal refinado', quantidade: 1, unidade: 'pitada', custoUnitario: 0.5 }
    ]
  },
  'quindim': {
    porcoes: 12,
    insumos: [
      { nome: 'Gemas de ovos caipiras', quantidade: 10, unidade: 'unidades', custoUnitario: 1.5 },
      { nome: 'Açúcar refinado', quantidade: 2, unidade: 'xícaras (200g)', custoUnitario: 1 },
      { nome: 'Coco ralado fresco', quantidade: 1, unidade: 'pacote (100g)', custoUnitario: 4 },
      { nome: 'Manteiga em ponto pomada', quantidade: 1, unidade: 'colher', custoUnitario: 2 },
      { nome: 'Manteiga e açúcar para untar', quantidade: 1, unidade: 'porção', custoUnitario: 1 }
    ]
  },
  'pudim-de-leite': {
    porcoes: 10,
    insumos: [
      { nome: 'Leite condensado (395g)', quantidade: 1, unidade: 'lata', custoUnitario: 8 },
      { nome: 'Leite integral fresco', quantidade: 1, unidade: 'medida da lata', custoUnitario: 3.5 },
      { nome: 'Ovos inteiros', quantidade: 3, unidade: 'unidades', custoUnitario: 1.5 },
      { nome: 'Açúcar refinado para calda', quantidade: 1, unidade: 'xícara', custoUnitario: 2 }
    ]
  },
  'feijoada-completa': {
    porcoes: 8,
    insumos: [
      { nome: 'Feijão preto selecionado', quantidade: 1, unidade: 'kg', custoUnitario: 7 },
      { nome: 'Carne-seca dessalgada', quantidade: 2, unidade: 'porções (400g)', custoUnitario: 7 },
      { nome: 'Lombo e costelinha de porco', quantidade: 2, unidade: 'porções (600g)', custoUnitario: 11 },
      { nome: 'Linguiça paio e calabresa', quantidade: 2, unidade: 'gomos (400g)', custoUnitario: 5 },
      { nome: 'Bacon defumado em cubos', quantidade: 1, unidade: 'porção (200g)', custoUnitario: 6 },
      { nome: 'Alho, cebola, louro e laranjas', quantidade: 1, unidade: 'kit temperos', custoUnitario: 5 }
    ]
  },
  'moqueca-baiana': {
    porcoes: 4,
    insumos: [
      { nome: 'Postas de peixe firme', quantidade: 1, unidade: 'kg', custoUnitario: 28 },
      { nome: 'Leite de coco artesanal', quantidade: 1, unidade: 'vidro (200ml)', custoUnitario: 5 },
      { nome: 'Azeite de dendê puro', quantidade: 3, unidade: 'colheres', custoUnitario: 1.3 },
      { nome: 'Tomates, pimentões e cebola', quantidade: 1, unidade: 'kit legumes', custoUnitario: 4 },
      { nome: 'Coentro fresco e limão', quantidade: 1, unidade: 'porção', custoUnitario: 3 }
    ]
  },
  'vatapa': {
    porcoes: 6,
    insumos: [
      { nome: 'Camarão seco defumado', quantidade: 1, unidade: 'porção (250g)', custoUnitario: 16 },
      { nome: 'Pão francês amanhecido', quantidade: 4, unidade: 'unidades', custoUnitario: 0.75 },
      { nome: 'Castanha de caju e amendoim', quantidade: 1, unidade: 'porção (150g)', custoUnitario: 8 },
      { nome: 'Leite de coco e azeite de dendê', quantidade: 1, unidade: 'kit base', custoUnitario: 6 },
      { nome: 'Gengibre, cebola e pimenta', quantidade: 1, unidade: 'temperos', custoUnitario: 3 }
    ]
  },
  'bobo-de-camarao': {
    porcoes: 6,
    insumos: [
      { nome: 'Camarão limpo fresco', quantidade: 1, unidade: 'kg', custoUnitario: 30 },
      { nome: 'Mandioca descascada macia', quantidade: 1, unidade: 'kg', custoUnitario: 6 },
      { nome: 'Leite de coco e azeite de dendê', quantidade: 1, unidade: 'kit base', custoUnitario: 6 },
      { nome: 'Tomate, cebola e coentro', quantidade: 1, unidade: 'kit temperos', custoUnitario: 4 }
    ]
  },
  'barreado': {
    porcoes: 6,
    insumos: [
      { nome: 'Carne bovina (músculo/paleta)', quantidade: 1.5, unidade: 'kg', custoUnitario: 17.3 },
      { nome: 'Bacon e toucinho em cubos', quantidade: 1, unidade: 'porção (150g)', custoUnitario: 5 },
      { nome: 'Cebola, alho, louro e cominho', quantidade: 1, unidade: 'temperos', custoUnitario: 3 },
      { nome: 'Farinha de mandioca e banana', quantidade: 1, unidade: 'acompanhamentos', custoUnitario: 4 }
    ]
  },
  'coxinha-de-frango': {
    porcoes: 20,
    insumos: [
      { nome: 'Peito de frango desfiado', quantidade: 1, unidade: 'porção (500g)', custoUnitario: 9 },
      { nome: 'Catupiry cremoso', quantidade: 1, unidade: 'porção (200g)', custoUnitario: 6 },
      { nome: 'Farinha de trigo e caldo de frango', quantidade: 1, unidade: 'base da massa', custoUnitario: 3 },
      { nome: 'Manteiga e leite', quantidade: 1, unidade: 'porção', custoUnitario: 3 },
      { nome: 'Farinha de rosca e óleo para fritura', quantidade: 1, unidade: 'kit empanar', custoUnitario: 4 }
    ]
  },
  'pastel-de-feira': {
    porcoes: 10,
    insumos: [
      { nome: 'Massa fresca de pastel com cachaça', quantidade: 1, unidade: 'rolo (500g)', custoUnitario: 5 },
      { nome: 'Carne moída refogada com azeitonas', quantidade: 1, unidade: 'recheio (400g)', custoUnitario: 10 },
      { nome: 'Queijo mussarela ralado', quantidade: 1, unidade: 'porção (250g)', custoUnitario: 6 },
      { nome: 'Óleo vegetal para imersão', quantidade: 1, unidade: 'porção (500ml)', custoUnitario: 4 }
    ]
  },
  'pao-de-queijo': {
    porcoes: 30,
    insumos: [
      { nome: 'Polvilho doce e azedo', quantidade: 1, unidade: 'porção (500g)', custoUnitario: 5 },
      { nome: 'Queijo meia-cura artesanal', quantidade: 1, unidade: 'porção (300g)', custoUnitario: 12 },
      { nome: 'Ovos caipiras frescos', quantidade: 3, unidade: 'unidades', custoUnitario: 1.5 },
      { nome: 'Leite integral, óleo e sal', quantidade: 1, unidade: 'líquidos', custoUnitario: 3.5 }
    ]
  },
  'acaraje': {
    porcoes: 10,
    insumos: [
      { nome: 'Feijão-fradinho quebrado', quantidade: 1, unidade: 'kg', custoUnitario: 8 },
      { nome: 'Cebola e sal para bater a massa', quantidade: 1, unidade: 'kit', custoUnitario: 2 },
      { nome: 'Azeite de dendê para fritura', quantidade: 1, unidade: 'garrafa (500ml)', custoUnitario: 10 },
      { nome: 'Vatapá, caruru e camarão seco', quantidade: 1, unidade: 'kit recheios', custoUnitario: 18 }
    ]
  },
  'farofa-especial-de-bacon': {
    porcoes: 6,
    insumos: [
      { nome: 'Farinha de mandioca biju torrada', quantidade: 1, unidade: 'pacote (400g)', custoUnitario: 4 },
      { nome: 'Bacon em cubos crocante', quantidade: 1, unidade: 'porção (200g)', custoUnitario: 6 },
      { nome: 'Manteiga aromatizada', quantidade: 2, unidade: 'colheres', custoUnitario: 1.5 },
      { nome: 'Cebola fatiada fininha e alho', quantidade: 1, unidade: 'refogado', custoUnitario: 2 },
      { nome: 'Cheiro-verde e temperos', quantidade: 1, unidade: 'ervas', custoUnitario: 1 }
    ]
  },
  'torta-de-liquidificador': {
    porcoes: 8,
    insumos: [
      { nome: 'Ovos, óleo e leite da massa', quantidade: 1, unidade: 'líquidos da massa', custoUnitario: 6 },
      { nome: 'Farinha de trigo e fermento em pó', quantidade: 1, unidade: 'secos da massa', custoUnitario: 3 },
      { nome: 'Frango desfiado com palmito e milho', quantidade: 1, unidade: 'recheio farto', custoUnitario: 14 },
      { nome: 'Queijo parmesão para dourar', quantidade: 1, unidade: 'cobertura', custoUnitario: 3 }
    ]
  },
  'tacaca': {
    porcoes: 4,
    insumos: [
      { nome: 'Tucupi', quantidade: 1, unidade: 'litro', custoUnitario: 12 },
      { nome: 'Goma de mandioca fresca', quantidade: 1, unidade: 'porção (200g)', custoUnitario: 6 },
      { nome: 'Camarão seco descascado', quantidade: 1, unidade: 'porção (200g)', custoUnitario: 18 },
      { nome: 'Jambu fresco', quantidade: 1, unidade: 'maço', custoUnitario: 5 },
      { nome: 'Alho, sal e pimenta de cheiro', quantidade: 1, unidade: 'temperos', custoUnitario: 3 }
    ]
  },
  'galinhada-goiana': {
    porcoes: 6,
    insumos: [
      { nome: 'Frango caipira em pedaços', quantidade: 1, unidade: 'unidade', custoUnitario: 28 },
      { nome: 'Arroz branco', quantidade: 2, unidade: 'xícaras', custoUnitario: 2.5 },
      { nome: 'Cebola e alho', quantidade: 1, unidade: 'porção', custoUnitario: 3 },
      { nome: 'Açafrão-da-terra e óleo', quantidade: 1, unidade: 'temperos', custoUnitario: 4 },
      { nome: 'Cheiro-verde', quantidade: 1, unidade: 'maço', custoUnitario: 2 }
    ]
  }
};

export function obterFichaTecnica(receita = {}, precoVendaCustom = null, nivel = 1) {
  const padrao = FICHAS_TECNICAS_PADRAO[receita.id];
  const indiceNivel = Number.isInteger(nivel) ? Math.max(0, Math.min(nivel - 1, PROGRESSAO_PRECIFICACAO.length - 1)) : 0;
  const progressao = PROGRESSAO_PRECIFICACAO[indiceNivel];
  const porcoes = padrao?.porcoes ?? Math.max(1, parseInt(receita.porcoes, 10) || 4);
  const lista = Array.isArray(receita.ingredientes) ? receita.ingredientes : [];
  const base = padrao?.insumos ?? lista.map((ing, idx) => ({
      nome: ing,
      quantidade: 1,
      unidade: 'un/medida',
      custoUnitario: 3 + (idx % 4)
  }));
  const insumos = base.map(item => {
    const custoUnitario = paraCentavos(item.custoUnitario * progressao.fatorCustoPercentual / 100) / 100;
    return { ...item, custoUnitario, subtotal: paraCentavos(item.quantidade * custoUnitario) / 100 };
  });
  const custoTotal = calcularCustoPrato(insumos);
  // Arredonda o preço mínimo para cima para não ficar abaixo da margem-alvo.
  const precoSugeridoCentavos = Math.ceil(paraCentavos(custoTotal) * 100 / (100 - progressao.margemAlvo));
  const precoSugerido = precoSugeridoCentavos / 100;
  const temPrecoCustom = typeof precoVendaCustom === 'number' && Number.isFinite(precoVendaCustom);
  const precoVenda = temPrecoCustom
    ? paraCentavos(Math.max(0, precoVendaCustom)) / 100
    : precoSugerido;
  const limiteDesafio = Math.floor(precoSugeridoCentavos * (100 + progressao.toleranciaPreco) / 100) / 100;

  const lucro = calcularLucro(precoVenda, custoTotal);
  const margem = calcularMargem(lucro, precoVenda);
  const custoPorPorcao = porcoes > 0 ? paraCentavos(custoTotal / porcoes) / 100 : custoTotal;
  const lucroPorPorcao = porcoes > 0 ? paraCentavos(lucro / porcoes) / 100 : lucro;
  const classificacao = classificarMargem(margem, lucro);

  return {
    receitaId: receita.id,
    receitaNome: receita.nome,
    ...progressao,
    porcoes,
    insumos,
    custoTotal,
    custoPorPorcao,
    precoVenda,
    precoVendaSugerido: precoSugerido,
    limiteDesafio,
    atingiuDesafio: temPrecoCustom && custoTotal > 0
      ? precoVenda >= precoSugerido && precoVenda <= limiteDesafio
      : null,
    lucro,
    lucroPorPorcao,
    margem,
    classificacao
  };
}
