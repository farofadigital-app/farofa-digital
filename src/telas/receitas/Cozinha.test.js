import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import Cozinha from './Cozinha';

jest.mock('../../estados/ContextoApp', () => ({
  useApp: () => ({
    nivel: 10,
    favoritos: [],
    alternarFavorito: jest.fn(),
    adicionarItensCompra: jest.fn(),
    itensCompra: [],
    adicionarItemCompra: jest.fn(),
    alternarItemCompra: jest.fn(),
    removerItemCompra: jest.fn(),
    limparComprados: jest.fn()
  })
}));

describe('Tela Cozinha - Ficha de Custo & Margem', () => {
  test('abre receita e alterna entre Modo de Preparo e Ficha de Custo & Margem', () => {
    let renderer;
    act(() => {
      renderer = TestRenderer.create(<Cozinha route={{ params: { abaInicial: 'receitas' } }} />);
    });

    const encontrarTexto = txt => renderer.root.findAll(node => node.props?.children === txt);

    const botoesAbrir = renderer.root.findAll(node =>
      node.props?.accessibilityLabel && node.props.accessibilityLabel.includes('Ver receita')
    );
    expect(botoesAbrir.length).toBeGreaterThan(0);

    act(() => {
      botoesAbrir[0].props.onPress();
    });

    expect(encontrarTexto('Modo de Preparo').length).toBeGreaterThan(0);
    expect(encontrarTexto('Ficha de Custo & Margem').length).toBeGreaterThan(0);

    act(() => {
      renderer.root.findAllByProps({ accessibilityLabel: 'Ficha de Custo & Margem' })[0].props.onPress();
    });
    expect(encontrarTexto('Simulação do nível 10 · meta de margem: 33%').length).toBeGreaterThan(0);
    act(() => {
      renderer.root.findAllByProps({ accessibilityLabel: 'Simular preço da receita inteira' })[0].props.onChangeText('0,01');
    });
    expect(encontrarTexto('O preço ficou abaixo da margem-alvo.').length).toBeGreaterThan(0);
  });
});
