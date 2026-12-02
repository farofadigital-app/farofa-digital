import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  acaoManual,
  calcularRecompensaMinicozinha,
  configurarCalor,
  criarBancada,
  exigeAquecimento,
  extrairEtapas,
  zonaDoPonto
} from '../../../dados/minicozinha';
import {
  BRASAS_FOTO_REAL,
  curiosidadeDaReceita,
  explicarPonto,
  receitaDoIngrediente,
  segundosRestantesBonus,
  TEMPO_PARTIDA
} from '../../../dados/cozinha';
import { RECEITAS } from '../../../dados/receitas';
import { useApp } from '../../../estados/ContextoApp';
import { MENTORES, sorteio } from './mentores';
import { prepararSom, tocarSom } from '../../../servicos/sons';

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
export function useJogoMinicozinha(receitaInicial = null) {
  const {
    mentorEscolhido, adicionarBrasas, adicionarExp, dadosPerfil,
    cozinha, registrarPrato, registrarPratoReal
  } = useApp();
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
  const [premioFinal, setPremioFinal] = useState({ estrelas: 1, brasas: 0, exp: 0, bonusTempo: 0 });
  const [segundos, setSegundos] = useState(TEMPO_PARTIDA);
  const [tempoEsgotado, setTempoEsgotado] = useState(false);
  const [curiosidade, setCuriosidade] = useState('');
  const [fotoReal, setFotoReal] = useState(false);
  const finalizadoRef = useRef(false);

  const estrelasAnim = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;

  useEffect(() => {
    prepararSom();
  }, []);
  const panelaEscala = useRef(new Animated.Value(1)).current;

  const etapas = useMemo(
    () => (receita && typeof receita.modoPreparo === 'string' ? extrairEtapas(receita) : []),
    [receita]
  );

  const instrucaoAtual = fase === 'preparo' ? etapas[etapaAtual] || '' : '';
  const calorAtual = instrucaoAtual && exigeAquecimento(instrucaoAtual)
    ? configurarCalor(instrucaoAtual)
    : null;
  const zonaAtual = calorAtual ? zonaDoPonto(calorAtual) : null;
  const acaoAtual = instrucaoAtual ? acaoManual(instrucaoAtual) : null;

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
      setSegundos(TEMPO_PARTIDA);
      setTempoEsgotado(false);
      setCuriosidade('');
      setFotoReal(false);
      finalizadoRef.current = false;
    },
    [mentor]
  );

  // Cronometro da partida: 90 segundos do preparo ate o prato. Zerou, o
  // prato sai com o que ja foi feito (sem bonus de tempo).
  useEffect(() => {
    if (!receita || !['bancada', 'preparo'].includes(fase)) return undefined;
    if (finalizadoRef.current) return undefined;
    if (process.env.JEST_WORKER_ID) return undefined; // sem timer nos testes
    const timer = setInterval(() => {
      setSegundos((atual) => (atual > 0 ? atual - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [fase, receita]);

  useEffect(() => {
    if (segundos === 0 && receita && !finalizadoRef.current && ['bancada', 'preparo'].includes(fase)) {
      setTempoEsgotado(true);
      finalizarReceita({ porTempo: true });
    }
  }, [segundos, fase, receita]);

  // Aberto pelo mapa do Brasil: já entra na receita escolhida.
  useEffect(() => {
    if (receitaInicial && !receita) escolherReceita(receitaInicial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [receitaInicial?.id]);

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
        tocarSom('acerto');
        vibrar(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));

        Animated.sequence([
          Animated.timing(panelaEscala, { toValue: 1.15, duration: 90, useNativeDriver: NATIVO }),
          Animated.spring(panelaEscala, { toValue: 1, friction: 5, useNativeDriver: NATIVO })
        ]).start();
      } else {
        setErrados((lista) => [...lista, item.id]);
        penalizar(8);
        setHumorMentor('alerta');
        const outroPrato = receitaDoIngrediente(item.nome, RECEITAS, receita.id);
        setFala(outroPrato
          ? `“${item.nome}” é ingrediente de ${outroPrato.nome}, não de ${receita.nome}. Aqui ele desequilibra o prato — confira a lista com calma.`
          : `“${item.nome}” não entra em ${receita.nome}. Leia a lista antes de arrastar: o intruso sempre tem a ver com outro prato.`);
        tocarSom('erro');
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

  const finalizarReceita = useCallback((opcoes = {}) => {
    if (finalizadoRef.current || !receita) return;
    finalizadoRef.current = true;

    const base = calcularRecompensaMinicozinha(precisao);
    const bonusTempo = opcoes.porTempo ? 0 : segundosRestantesBonus(segundos);
    const final = {
      estrelas: base.estrelas,
      brasas: base.brasas + Math.floor(maxCombo * 2) + bonusTempo,
      exp: base.exp + Math.floor(maxCombo * 4),
      bonusTempo
    };

    adicionarBrasas(final.brasas, `Minicozinha: ${receita.nome}`);
    adicionarExp(final.exp);
    registrarPrato(receita.id, base.estrelas);
    setCuriosidade(curiosidadeDaReceita(receita.id));
    setPremioFinal(final);
    setFase('vitoria');
    tocarSom('estrela');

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
  }, [precisao, maxCombo, segundos, receita, adicionarBrasas, adicionarExp, registrarPrato, mentor]);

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
    (noPonto, pontoDeOuro, valorMarcador = 0.5) => {
      if (pontoDeOuro) {
        pontuarCombo();
        setHumorMentor('orgulhosa');
        setFala(sorteio(mentor.falas.pontoOuro));
        tocarSom('acerto');
      setFeedback('🔥 PONTO DE OURO! Temperatura perfeita!');
        setFeedbackErro(false);
        vibrar(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
      } else if (noPonto) {
        pontuarCombo();
        setHumorMentor('animada');
        setFala(sorteio(mentor.falas.pontoBom));
        tocarSom('acerto');
      setFeedback('✅ Na temperatura certa! Próxima etapa liberada.');
        setFeedbackErro(false);
        vibrar(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
      } else {
        penalizar(10);
        setHumorMentor('alerta');
        setFala(calorAtual && zonaAtual
          ? explicarPonto(calorAtual, valorMarcador, zonaAtual)
          : sorteio(mentor.falas.pontoErro));
        tocarSom('erro');
      setFeedback('⚠️ Fora do ponto! Tente parar dentro da zona verde.');
        setFeedbackErro(true);
        vibrar(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
      }
    },
    [mentor, penalizar, pontuarCombo, calorAtual, zonaAtual]
  );

  const enviarFotoReal = useCallback((uri) => {
    if (!receita || !uri) return { ok: false, motivo: 'sem foto' };
    const jaRegistrou = (cozinha?.fotos || []).some((foto) => foto.receitaId === receita.id);
    if (jaRegistrou) return { ok: false, motivo: 'ja-registrado' };
    registrarPratoReal(receita.id, uri);
    adicionarBrasas(BRASAS_FOTO_REAL, `Cozinhou de verdade: ${receita.nome}`);
    setFotoReal(true);
    setFala('Isso é o que importa: você levou a receita para a cozinha de verdade. Anota o que mudou no sabor!');
    return { ok: true };
  }, [receita, cozinha, registrarPratoReal, adicionarBrasas]);

  return {
    mentor,
    nomeJogador,
    cozinha,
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
    segundos,
    tempoEsgotado,
    curiosidade,
    fotoReal,
    enviarFotoReal,
    instrucaoAtual,
    calorAtual,
    zonaAtual,
    acaoAtual,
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
