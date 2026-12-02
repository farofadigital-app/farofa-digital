import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  calcularRecompensaMinicozinha,
  criarBancada,
  extrairEtapas
} from '../../../dados/minicozinha';
import { RECEITAS } from '../../../dados/receitas';
import { useApp } from '../../../estados/ContextoApp';
import { MENTORES, sorteio } from './mentores';

export const NATIVO = Platform.OS !== 'web';

export function vibrar(acao) {
  if (!NATIVO) return;
  Promise.resolve().then(acao).catch(() => {});
}

/**
 * Toda a logica da Minicozinha (bancada, etapas, precisao, combo, estrelas)
 * fica aqui, separada da apresentacao. A tela 2D e a cena 3D consomem o
 * mesmo estado e disparam os mesmos handlers, entao a regra de acerto, as
 * estrelas e as Brasas continuam identicas nas duas versoes.
 */
export function useJogoMinicozinha() {
  const { mentorEscolhido, adicionarBrasas, adicionarExp, dadosPerfil } = useApp();
  const mentor = MENTORES[mentorEscolhido] || MENTORES.ana;
  const nomeJogador = dadosPerfil?.nome ? dadosPerfil.nome.trim() : '';

  const [receita, setReceita] = useState(null);
  const [fase, setFase] = useState('inicio');
  const [bancada, setBancada] = useState([]);
  const [certosEscolhidos, setCertosEscolhidos] = useState([]);
  const [errados, setErrados] = useState([]);
  const [etapaAtual, setEtapaAtual] = useState(0);
  const [precisao, setPrecisao] = useState(100);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [humorMentor, setHumorMentor] = useState('padrao');
  const [fala, setFala] = useState('');
  const [feedback, setFeedback] = useState('');
  const [feedbackErro, setFeedbackErro] = useState(false);
  const [premioFinal, setPremioFinal] = useState({ estrelas: 1, brasas: 0, exp: 0 });

  const estrelasAnim = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  const panelaEscala = useRef(new Animated.Value(1)).current;

  const etapas = useMemo(
    () => (receita && typeof receita.modoPreparo === 'string' ? extrairEtapas(receita) : []),
    [receita]
  );

  const penalizar = useCallback((pontos) => {
    setPrecisao((atual) => Math.max(0, atual - pontos));
    setCombo(0);
    setHumorMentor('alerta');
  }, []);

  const pontuarCombo = useCallback(() => {
    setCombo((c) => {
      const novo = c + 1;
      setMaxCombo((m) => Math.max(m, novo));
      if (novo >= 3) setHumorMentor('animada');
      return novo;
    });
  }, []);

  useEffect(() => {
    if (fase === 'vitoria') {
      estrelasAnim.forEach((e) => e.setValue(0));
      Animated.stagger(
        150,
        estrelasAnim.map((e) => Animated.spring(e, { toValue: 1, friction: 4, useNativeDriver: NATIVO }))
      ).start();
    }
  }, [fase, estrelasAnim]);

  const escolherReceita = useCallback(
    (item) => {
      setReceita(item);
      setBancada(criarBancada(item, RECEITAS));
      setCertosEscolhidos([]);
      setErrados([]);
      setEtapaAtual(0);
      setPrecisao(100);
      setCombo(0);
      setMaxCombo(0);
      setFase('bancada');
      setHumorMentor('padrao');
      setFeedback('');
      setFala(sorteio(mentor.falas.inicio));
    },
    [mentor]
  );

  const totalCertos = useMemo(() => bancada.filter((item) => item.certo).length, [bancada]);
  const bancadaPronta = totalCertos > 0 && certosEscolhidos.length === totalCertos;

  const processarIngrediente = useCallback(
    (item) => {
      if (!item) return;
      if (certosEscolhidos.includes(item.id) || errados.includes(item.id)) return;

      if (item.certo) {
        setCertosEscolhidos((lista) => [...lista, item.id]);
        pontuarCombo();
        setHumorMentor('animada');
        setFala(sorteio(mentor.falas.arrasteCerto));
        vibrar(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));

        Animated.sequence([
          Animated.timing(panelaEscala, { toValue: 1.15, duration: 90, useNativeDriver: NATIVO }),
          Animated.spring(panelaEscala, { toValue: 1, friction: 5, useNativeDriver: NATIVO })
        ]).start();
      } else {
        setErrados((lista) => [...lista, item.id]);
        penalizar(8);
        setHumorMentor('alerta');
        setFala(sorteio(mentor.falas.arrasteErro));
        vibrar(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
      }
    },
    [certosEscolhidos, errados, mentor, penalizar, pontuarCombo, panelaEscala]
  );

  const irParaFogao = useCallback(() => {
    setFase('preparo');
    setEtapaAtual(0);
    setFeedback('');
    setHumorMentor('foco');
    setFala(`${nomeJogador ? `${nomeJogador}, ` : ''}tudo na bancada! Vamos começar o preparo no fogão.`);
  }, [nomeJogador]);

  const finalizarReceita = useCallback(() => {
    const base = calcularRecompensaMinicozinha(precisao);
    const final = {
      estrelas: base.estrelas,
      brasas: base.brasas + Math.floor(maxCombo * 2),
      exp: base.exp + Math.floor(maxCombo * 4)
    };

    adicionarBrasas(final.brasas, `Minicozinha: ${receita.nome}`);
    adicionarExp(final.exp);
    setPremioFinal(final);
    setFase('vitoria');

    if (final.estrelas === 3) {
      setHumorMentor('orgulhosa');
      setFala(mentor.falas.fim3Estrelas);
    } else if (final.estrelas === 2) {
      setHumorMentor('animada');
      setFala(mentor.falas.fim2Estrelas);
    } else {
      setHumorMentor('padrao');
      setFala(mentor.falas.fim1Estrela);
    }
    vibrar(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
  }, [precisao, maxCombo, receita, adicionarBrasas, adicionarExp, mentor]);

  const avancarEtapa = useCallback(() => {
    if (etapaAtual >= etapas.length - 1) {
      finalizarReceita();
    } else {
      setEtapaAtual((i) => i + 1);
      setFeedback('');
      setHumorMentor('foco');
    }
  }, [etapaAtual, etapas.length, finalizarReceita]);

  const aoAcertarCorte = useCallback(
    (numero) => {
      pontuarCombo();
      if (numero % 2 === 0) {
        setHumorMentor('animada');
        setFala(sorteio(mentor.falas.corteCerto));
      }
    },
    [mentor, pontuarCombo]
  );

  const aoAcertarGiroMexer = useCallback(
    (voltas) => {
      pontuarCombo();
      if (voltas % 2 === 0) {
        setHumorMentor('animada');
        setFala(sorteio(mentor.falas.mexerCerto));
      }
    },
    [mentor, pontuarCombo]
  );

  const aoPararDeMexer = useCallback(() => {
    setHumorMentor('alerta');
    setFala(sorteio(mentor.falas.mexerParou));
  }, [mentor]);

  const resultadoPonto = useCallback(
    (noPonto, pontoDeOuro) => {
      if (pontoDeOuro) {
        pontuarCombo();
        setHumorMentor('orgulhosa');
        setFala(sorteio(mentor.falas.pontoOuro));
        setFeedback('🔥 PONTO DE OURO! Temperatura perfeita!');
        setFeedbackErro(false);
        vibrar(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
      } else if (noPonto) {
        pontuarCombo();
        setHumorMentor('animada');
        setFala(sorteio(mentor.falas.pontoBom));
        setFeedback('✅ Na temperatura certa! Próxima etapa liberada.');
        setFeedbackErro(false);
        vibrar(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
      } else {
        penalizar(10);
        setHumorMentor('alerta');
        setFala(sorteio(mentor.falas.pontoErro));
        setFeedback('⚠️ Fora do ponto! Tente parar dentro da zona verde.');
        setFeedbackErro(true);
        vibrar(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
      }
    },
    [mentor, penalizar, pontuarCombo]
  );

  return {
    mentor,
    nomeJogador,
    receita,
    fase,
    setFase,
    bancada,
    certosEscolhidos,
    errados,
    etapaAtual,
    precisao,
    combo,
    maxCombo,
    humorMentor,
    fala,
    feedback,
    feedbackErro,
    premioFinal,
    estrelasAnim,
    panelaEscala,
    etapas,
    totalCertos,
    bancadaPronta,
    escolherReceita,
    processarIngrediente,
    irParaFogao,
    finalizarReceita,
    avancarEtapa,
    aoAcertarCorte,
    aoAcertarGiroMexer,
    aoPararDeMexer,
    resultadoPonto
  };
}
