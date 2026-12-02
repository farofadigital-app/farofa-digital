import {
  calcularCustoPrato,
  calcularLucro,
  calcularMargem,
  classificarMargem,
  obterFichaTecnica,
  interpretarPrecoSimulado,
  FICHAS_TECNICAS_PADRAO
} from './fichaTecnica';
import todasReceitas from '../dados/receitas';

describe('Ficha Técnica e Precificação Culinária', () => {
  test('calcularCustoPrato soma corretamente (quantidade × custo unitário)', () => {
    const insumos = [
      { quantidade: 2, custoUnitario: 5 },
      { quantidade: 3, custoUnitario: 2.5 },
      { quantidade: 1, custoUnitario: 1.5 }
    ];
    expect(calcularCustoPrato(insumos)).toBe(19);
  });

  test('calcularLucro calcula exatamente Valor de Venda − Custo do Prato', () => {
    expect(calcularLucro(50, 20)).toBe(30);
    expect(calcularLucro(15, 20)).toBe(-5);
  });

  test('preserva os centavos dos insumos e o total soma os subtotais', () => {
    expect(calcularCustoPrato([
      { quantidade: 1.5, custoUnitario: 17.3 },
      { quantidade: 1, custoUnitario: 1.04 }
    ])).toBe(26.99);
    const ficha = obterFichaTecnica({ id: 'barreado' }, null, 4);
    expect(ficha.insumos[0].subtotal).toBe(25.95);
    expect(ficha.custoTotal).toBe(37.95);
  });

  test('preserva centavos no preço, no custo por porção e no lucro', () => {
    const ficha = obterFichaTecnica({ id: 'brigadeiro-tradicional' }, 44.99, 4);
    expect(ficha).toMatchObject({
      custoTotal: 19, custoPorPorcao: 0.95, precoVenda: 44.99,
      lucro: 25.99, lucroPorPorcao: 1.30, margem: 57.8
    });
    expect(calcularLucro(18.99, 19)).toBe(-0.01);
    expect(obterFichaTecnica({ id: 'brigadeiro-tradicional' }, Infinity, 4).precoVenda).toBe(38.78);
  });

  test('as 16 receitas encarecem a cada nível e a tolerância diminui', () => {
    expect(todasReceitas).toHaveLength(16);
    for (const receita of todasReceitas) {
      expect(FICHAS_TECNICAS_PADRAO[receita.id]).toBeDefined();
      let anterior;
      for (let nivel = 1; nivel <= 10; nivel++) {
        const ficha = obterFichaTecnica(receita, null, nivel);
        expect(ficha.margem).toBeGreaterThanOrEqual(ficha.margemAlvo);
        expect(ficha.custoTotal).toBeCloseTo(ficha.insumos.reduce((soma, item) => soma + item.subtotal, 0), 2);
        if (anterior) {
          expect(ficha.custoTotal).toBeGreaterThan(anterior.custoTotal);
          expect(ficha.precoVendaSugerido).toBeGreaterThan(anterior.precoVendaSugerido);
          expect(ficha.toleranciaPreco).toBeLessThan(anterior.toleranciaPreco);
        }
        anterior = ficha;
      }
    }
  });

  test('valida a faixa do desafio e preços digitados com vírgula', () => {
    const receita = { id: 'brigadeiro-tradicional' };
    const ficha = obterFichaTecnica(receita, null, 10);
    expect(obterFichaTecnica(receita, ficha.precoVendaSugerido, 10).atingiuDesafio).toBe(true);
    expect(obterFichaTecnica(receita, ficha.limiteDesafio, 10).atingiuDesafio).toBe(true);
    expect(obterFichaTecnica(receita, ficha.limiteDesafio + 0.01, 10).atingiuDesafio).toBe(false);
    expect(obterFichaTecnica(receita, ficha.precoVendaSugerido - 0.01, 10).atingiuDesafio).toBe(false);
    expect(interpretarPrecoSimulado('44,99')).toBe(44.99);
    expect(interpretarPrecoSimulado('44,999')).toBeNull();
  });

  test('calcularMargem calcula (Lucro ÷ Valor de Venda) × 100%', () => {
    expect(calcularMargem(30, 50)).toBe(60);
    expect(calcularMargem(25, 100)).toBe(25);
    expect(calcularMargem(0, 0)).toBe(0);
  });

  test('classificarMargem categoriza alta, equilibrada, apertada e prejuizo', () => {
    expect(classificarMargem(60, 30).status).toBe('alta');
    expect(classificarMargem(35, 15).status).toBe('equilibrada');
    expect(classificarMargem(15, 5).status).toBe('apertada');
    expect(classificarMargem(-10, -5).status).toBe('prejuizo');
  });

  test('obterFichaTecnica calcula ficha para todas as 14 receitas do app', () => {
    todasReceitas.forEach(receita => {
      const ficha = obterFichaTecnica(receita);
      expect(ficha.custoTotal).toBeGreaterThan(0);
      expect(ficha.precoVenda).toBeGreaterThan(0);
      expect(ficha.lucro).toBe(Math.round((ficha.precoVenda - ficha.custoTotal) * 100) / 100);
      expect(ficha.margem).toBe(Math.round(((ficha.lucro / ficha.precoVenda) * 100) * 10) / 10);
    });
  });
});
