import { NativeModules, Platform } from 'react-native';

// A Minicozinha 3D usa expo-gl + three pelo @react-three/fiber/native.
// Antes de montar a cena conferimos se o modulo nativo existe (Expo Go tem,
// APK gerado pelo projeto tem) e guardamos a preferencia do jogador.
// Qualquer falha cai para a versao 2D, que continua completa e offline.

const CHAVE_MODO = '@farofa_minicozinha_modo';

// O AsyncStorage e carregado sob demanda: no jest e no primeiro quadro ele
// pode nao estar pronto, e a preferencia e so uma conveniencia.
function obterArmazenamento() {
  try {
    // eslint-disable-next-line global-require
    return require('@react-native-async-storage/async-storage').default;
  } catch (erro) {
    return null;
  }
}

export const MODOS = {
  auto: 'auto',
  bidimensional: '2d'
};

// No jest e no web nao ha contexto GL nativo: a deteccao falha e a tela 2D
// assume, o que tambem mantem os testes de layout existentes validos.
export function detectarSuporte3D(plataforma = Platform) {
  if (!plataforma || plataforma.__esModule) plataforma = Platform;
  if (plataforma.OS === 'web') return false;
  try {
    const modulos = NativeModules || {};
    const temNativo = Boolean(modulos.ExpoGL || modulos.ExponentGLObjectManager || modulos.ExponentGLView);
    if (!temNativo) return false;
    // eslint-disable-next-line global-require, import/no-unresolved
    const gl = require('expo-gl');
    return Boolean(gl && gl.GLView);
  } catch (erro) {
    return false;
  }
}

// Perfil inicial conservador: dpr limitado e poucas luzes. A cena mede o
// tempo de quadro e pode descer para 'baixa' ou cair para o 2D sozinha.
export function perfilInicial(dimensoes) {
  const largura = dimensoes?.width || 360;
  const altura = dimensoes?.height || 640;
  const pixels = largura * altura;
  if (pixels > 900000) {
    return { nome: 'media', dpr: 1.25, sombras: false, fumaca: true, propsExtras: true };
  }
  return { nome: 'media', dpr: 1.1, sombras: false, fumaca: true, propsExtras: true };
}

export function perfilRebaixado(perfil) {
  if (!perfil) return { nome: 'baixa', dpr: 1, sombras: false, fumaca: false, propsExtras: false };
  if (perfil.nome === 'baixa') return perfil;
  return { ...perfil, nome: 'baixa', dpr: 1, fumaca: false, propsExtras: false };
}

export async function lerModoPreferido() {
  try {
    const armazenamento = obterArmazenamento();
    if (!armazenamento) return MODOS.auto;
    const valor = await armazenamento.getItem(CHAVE_MODO);
    return valor === MODOS.bidimensional ? MODOS.bidimensional : MODOS.auto;
  } catch (erro) {
    return MODOS.auto;
  }
}

export async function salvarModoPreferido(modo) {
  try {
    const armazenamento = obterArmazenamento();
    if (!armazenamento) return;
    await armazenamento.setItem(CHAVE_MODO, modo === MODOS.bidimensional ? MODOS.bidimensional : MODOS.auto);
  } catch (erro) {
    // Preferencia e conveniencia: falhar aqui nao quebra o jogo
  }
}

// Decide o que renderizar agora, sem side effects (testavel isoladamente).
export function decidirModo({ suporte, preferido, falhou3D, desempenhoRuim }) {
  if (preferido === MODOS.bidimensional) return '2d';
  if (!suporte) return '2d';
  if (falhou3D || desempenhoRuim) return '2d';
  return '3d';
}
