import todasReceitas, {
  pratosPrincipais,
  salgados,
  doces,
  acompanhamentos,
  massas,
  regionais,
} from './receitas/index';

export { pratosPrincipais, salgados, doces, acompanhamentos, massas, regionais };
export const receitas = todasReceitas;
export const RECEITAS = todasReceitas;
export default todasReceitas;