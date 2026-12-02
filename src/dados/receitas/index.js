import { pratosPrincipais } from './pratosPrincipais';
import { salgados } from './salgados';
import { doces } from './doces';
import { acompanhamentos } from './acompanhamentos';
import { massas } from './massas';
import { regionais } from './regionais';

export const todasReceitas = [
  ...pratosPrincipais,
  ...salgados,
  ...doces,
  ...acompanhamentos,
  ...massas,
  ...regionais,
];

export { pratosPrincipais, salgados, doces, acompanhamentos, massas, regionais };
export default todasReceitas;
