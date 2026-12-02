import { detectarSuporte3D, decidirModo, perfilInicial, perfilRebaixado, MODOS } from './capacidade';
import { formaDoIngrediente, posicoesBancada, ALTURA_BANCADA } from './objetos';

describe('capacidade e fallback da Minicozinha 3D', () => {
  test('sem modulo nativo o jogo abre em 2D', () => {
    // No ambiente de teste nao existe ExpoGL: e o mesmo caminho de um
    // aparelho sem contexto 3D.
    expect(detectarSuporte3D()).toBe(false);
    expect(decidirModo({ suporte: false, preferido: MODOS.auto })).toBe('2d');
  });

  test('com suporte e sem preferencia o padrao e 3D', () => {
    expect(decidirModo({ suporte: true, preferido: MODOS.auto })).toBe('3d');
  });

  test('preferencia 2D, falha da cena ou desempenho ruim caem para 2D', () => {
    expect(decidirModo({ suporte: true, preferido: MODOS.bidimensional })).toBe('2d');
    expect(decidirModo({ suporte: true, preferido: MODOS.auto, falhou3D: true })).toBe('2d');
    expect(decidirModo({ suporte: true, preferido: MODOS.auto, desempenhoRuim: true })).toBe('2d');
  });

  test('o perfil de qualidade comeca medio e so desce uma vez', () => {
    const inicial = perfilInicial({ width: 360, height: 640 });
    expect(inicial.nome).toBe('media');
    expect(inicial.dpr).toBeLessThanOrEqual(1.25);
    expect(inicial.sombras).toBe(false);

    const rebaixado = perfilRebaixado(inicial);
    expect(rebaixado.nome).toBe('baixa');
    expect(rebaixado.dpr).toBe(1);
    expect(rebaixado.fumaca).toBe(false);
    expect(perfilRebaixado(rebaixado)).toBe(rebaixado);
  });

  test('cada ingrediente ganha uma forma 3D por palavra-chave', () => {
    expect(formaDoIngrediente('500 g de peixe fresco').tipo).toBe('peixe');
    expect(formaDoIngrediente('2 colheres de azeite de dendê').tipo).toBe('oleo');
    expect(formaDoIngrediente('1 cebola picada').tipo).toBe('bulbo');
    expect(formaDoIngrediente('sal a gosto').tipo).toBe('tempero');
    expect(formaDoIngrediente('ingrediente misterioso').tipo).toBe('generico');
  });

  test('as posicoes da bancada ficam na bandeja, em 5 colunas por 3 fileiras', () => {
    const posicoes = posicoesBancada(14);
    expect(posicoes).toHaveLength(14);
    posicoes.forEach(([x, y, z]) => {
      expect(Math.abs(x)).toBeLessThanOrEqual(2.4);
      expect(y).toBeGreaterThan(0.5);
      expect(y).toBeLessThan(ALTURA_BANCADA);
      expect(z).toBeGreaterThan(1.2);
      expect(z).toBeLessThan(2.7);
    });
    // 6o item abre a segunda fileira, mais perto da camera
    expect(posicoes[5][2]).toBeGreaterThan(posicoes[0][2]);
    expect(posicoes[5][0]).toBe(posicoes[0][0]);
  });
});
