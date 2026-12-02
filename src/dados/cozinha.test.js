import { RECEITAS } from './receitas';
import {
  BRASAS_POR_TEMPO,
  cadernoDeReceitas,
  curiosidadeDaReceita,
  explicarPonto,
  formatarCronometro,
  mapaDoBrasil,
  pratosDaRegiao,
  receitaDoDia,
  receitaDoIngrediente,
  regiaoDesbloqueada,
  segundosRestantesBonus
} from './cozinha';

describe('ciclo da Minicozinha: mapa, caderno e receita do dia', () => {
  test('cada região tem pratos e a primeira já abre', () => {
    const mapa = mapaDoBrasil({});
    expect(mapa).toHaveLength(6);
    expect(mapa[0].id).toBe('norte');
    expect(mapa[0].aberta).toBe(true);
    expect(mapa[0].pratos.length).toBeGreaterThan(0);
    expect(pratosDaRegiao('nordeste').every((r) => r.regiao === 'Nordeste')).toBe(true);
  });

  test('a região seguinte abre quando a anterior rende um prato', () => {
    expect(regiaoDesbloqueada('nordeste', {})).toBe(false);
    const pratoDoNorte = pratosDaRegiao('norte')[0];
    const pratos = { [pratoDoNorte.id]: { vezes: 1, estrelas: 2 } };
    expect(regiaoDesbloqueada('nordeste', pratos)).toBe(true);
    expect(regiaoDesbloqueada('centro-oeste', pratos)).toBe(false);
    expect(regiaoDesbloqueada('todo-o-brasil', {})).toBe(true);
    expect(pratosDaRegiao('todo-o-brasil').length).toBeGreaterThan(0);
  });

  test('o caderno conta pratos feitos e estrelas', () => {
    const vazio = cadernoDeReceitas({});
    expect(vazio.feitas).toBe(0);
    expect(vazio.total).toBe(RECEITAS.length);

    const primeiro = RECEITAS[0].id;
    const comUm = cadernoDeReceitas({ [primeiro]: { vezes: 2, estrelas: 3 } });
    expect(comUm.feitas).toBe(1);
    expect(comUm.estrelas).toBe(3);
    expect(comUm.percentual).toBe(Math.round((1 / RECEITAS.length) * 100));
    expect(comUm.completo).toBe(false);
  });

  test('a receita do dia é estável no mesmo dia e muda de um dia para o outro', () => {
    const a = receitaDoDia(new Date(2026, 11, 2));
    const b = receitaDoDia(new Date(2026, 11, 2, 23, 50));
    const c = receitaDoDia(new Date(2026, 11, 3));
    expect(a.id).toBe(b.id);
    expect(a.id).not.toBe(c.id);
  });

  test('o mentor reconhece de qual prato vem o intruso', () => {
    const outroPrato = receitaDoIngrediente('1 lata de leite condensado (395g)', RECEITAS, 'brigadeiro-tradicional');
    expect(outroPrato).not.toBeNull();
    expect(outroPrato.id).not.toBe('brigadeiro-tradicional');
    expect(receitaDoIngrediente('ingrediente inexistente xyz', RECEITAS)).toBeNull();
  });

  test('a explicação do ponto distingue forno e fogão, acima e abaixo', () => {
    const zona = { inicio: 0.33, fim: 0.66 };
    expect(explicarPonto({ equipamento: 'forno', alvo: 180 }, 0.9, zona)).toMatch(/forno acima de 180/);
    expect(explicarPonto({ equipamento: 'forno', alvo: 180 }, 0.1, zona)).toMatch(/forno frio/);
    expect(explicarPonto({ equipamento: 'fogao', alvo: 'alto' }, 0.9, zona)).toMatch(/Fogo alto/);
    expect(explicarPonto({ equipamento: 'fogao', alvo: 'alto' }, 0.1, zona)).toMatch(/Fogo baixo/);
  });

  test('o bônus de tempo cresce com o tempo que sobrou', () => {
    expect(segundosRestantesBonus(90)).toBe(BRASAS_POR_TEMPO);
    expect(segundosRestantesBonus(45)).toBe(Math.round(BRASAS_POR_TEMPO / 2));
    expect(segundosRestantesBonus(0)).toBe(0);
    expect(formatarCronometro(90)).toBe('1:30');
    expect(formatarCronometro(9)).toBe('0:09');
  });

  test('todo prato tem uma curiosidade própria', () => {
    RECEITAS.forEach((receita) => {
      expect(curiosidadeDaReceita(receita.id).length).toBeGreaterThan(40);
    });
    expect(curiosidadeDaReceita('tacaca')).toMatch(/tucupi/);
  });
});
