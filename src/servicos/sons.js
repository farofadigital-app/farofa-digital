import { Platform } from 'react-native';

// Sons curtos do jogo. Ficam no bundle (offline) e sao gerados em assets/sons.
// Se o modulo de audio nao estiver disponivel, o jogo fica so com o haptico:
// nenhuma funcao aqui pode quebrar a partida.

const FONTES = {
  acerto: () => require('../../assets/sons/acerto.wav'),
  erro: () => require('../../assets/sons/erro.wav'),
  estrela: () => require('../../assets/sons/estrela.wav'),
  prato: () => require('../../assets/sons/prato.wav')
};

let moduloAudio;
let tentouCarregar = false;
const tocadores = {};

function obterModulo() {
  if (tentouCarregar) return moduloAudio;
  tentouCarregar = true;
  try {
    // eslint-disable-next-line global-require
    moduloAudio = require('expo-audio');
  } catch (erro) {
    moduloAudio = null;
  }
  return moduloAudio;
}

export function prepararSom() {
  if (process.env.JEST_WORKER_ID) return;
  const audio = obterModulo();
  if (!audio?.setAudioModeAsync) return;
  try {
    audio.setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false });
  } catch (erro) {
    // Modo de audio e conveniencia: ignora se o aparelho recusar
  }
}

export function tocarSom(nome) {
  if (process.env.JEST_WORKER_ID) return;
  if (Platform.OS === 'web') return;
  const audio = obterModulo();
  const fonte = FONTES[nome];
  if (!audio?.createAudioPlayer || !fonte) return;

  try {
    if (!tocadores[nome]) {
      tocadores[nome] = audio.createAudioPlayer(fonte());
    }
    const tocador = tocadores[nome];
    if (typeof tocador.seekTo === 'function') tocador.seekTo(0);
    tocador.play();
  } catch (erro) {
    // Sem som nesta acao; o jogo segue
  }
}

export function liberarSons() {
  Object.keys(tocadores).forEach((nome) => {
    try {
      tocadores[nome]?.remove?.();
    } catch (erro) {
      // ignora
    }
    delete tocadores[nome];
  });
}
