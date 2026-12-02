import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
  useWindowDimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { TextoResponsivo as Text } from '../../componentes/comuns/TextoResponsivo';
import TelaSegura from '../../componentes/layout/TelaSegura';
import BotaoInterativo from '../../componentes/comuns/BotaoInterativo';
import BotaoPrincipal from '../../componentes/comuns/BotaoPrincipal';
import { acaoManual, configurarCalor, exigeAquecimento, zonaDoPonto } from '../../dados/minicozinha';
import { RECEITAS } from '../../dados/receitas';
import { CORES, RAIO } from '../../uteis/constantes';
import { NATIVO, useJogoMinicozinha, vibrar } from './minicozinha/useJogoMinicozinha';
import { BalaoMentor, BadgeCombo, MedidorDePonto } from './minicozinha/Hud';
import Cronometro from './minicozinha/Cronometro';
import VitoriaExtras from './minicozinha/VitoriaExtras';
import { escolherFotoPrato } from '../../servicos/fotoPrato';
import Cena3D from './minicozinha3d/Cena3D';
import Erro3D from './minicozinha3d/Erro3D';
import { perfilInicial, perfilRebaixado } from './minicozinha3d/capacidade';

const META_CORTES = 4;
const META_VOLTAS = 6;

export default function MiniCozinha3D({ aoFallback, aoPedir2D, receitaInicial = null }) {
  const { width, height } = useWindowDimensions();
  const jogo = useJogoMinicozinha(receitaInicial);
  const {
    mentor,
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
    etapas,
    totalCertos,
    bancadaPronta,
    escolherReceita,
    processarIngrediente,
    irParaFogao,
    avancarEtapa,
    aoAcertarCorte,
    aoAcertarGiroMexer,
    aoPararDeMexer,
    resultadoPonto
  } = jogo;

  const [qualidade, setQualidade] = useState(() => perfilInicial({ width, height }));
  const [cortes, setCortes] = useState(0);
  const [voltas, setVoltas] = useState(0);
  const interacaoRef = useRef({ faca: 0, angulo: 0 });
  const fpsRuins = useRef(0);
  const prontoRef = useRef(false);
  const apiRef = useRef(null);
  const fogoRef = useRef(0);
  const ultimoGiro = useRef(Date.now());

  const instrucao = fase === 'preparo' ? etapas[etapaAtual] || '' : '';
  const calor = instrucao && exigeAquecimento(instrucao) ? configurarCalor(instrucao) : null;
  const acao = instrucao ? acaoManual(instrucao) : null;
  const modoCena =
    fase === 'bancada'
      ? 'bancada'
      : fase === 'vitoria'
        ? 'prato'
        : acao?.verbo === 'Cortar'
          ? 'corte'
          : acao?.verbo === 'Mexer'
            ? 'mexer'
            : 'fogo';

  const estados = useMemo(() => {
    const mapa = {};
    certosEscolhidos.forEach((id) => {
      mapa[id] = 'certo';
    });
    errados.forEach((id) => {
      mapa[id] = 'errado';
    });
    return mapa;
  }, [certosEscolhidos, errados]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!prontoRef.current && aoFallback) aoFallback('contexto');
    }, 8000);
    return () => clearTimeout(timer);
  }, [aoFallback]);

  // Zera os contadores de gesto a cada etapa nova
  useEffect(() => {
    setCortes(0);
    setVoltas(0);
    interacaoRef.current.faca = 0;
    interacaoRef.current.angulo = 0;
  }, [etapaAtual, fase]);

  // Aviso de "parou de mexer" igual ao 2D
  useEffect(() => {
    if (modoCena !== 'mexer') return undefined;
    const timer = setInterval(() => {
      if (Date.now() - ultimoGiro.current > 1600) aoPararDeMexer();
    }, 1000);
    return () => clearInterval(timer);
  }, [modoCena, aoPararDeMexer]);

  const medirDesempenho = useCallback((fps) => {
    if (fps >= 28) {
      fpsRuins.current = 0;
      return;
    }
    fpsRuins.current += 1;
    if (qualidade.nome !== 'baixa') {
      setQualidade((atual) => perfilRebaixado(atual));
      return;
    }
    if (fpsRuins.current >= 2 && fps < 22 && aoFallback) {
      aoFallback('desempenho');
    }
  }, [aoFallback, qualidade.nome]);

  const registrarCorte = useCallback(() => {
    setCortes((atual) => {
      const novo = atual + 1;
      vibrar(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium));
      aoAcertarCorte(novo);
      if (novo >= META_CORTES) setTimeout(avancarEtapa, 280);
      return novo;
    });
  }, [aoAcertarCorte, avancarEtapa]);

  const registrarVolta = useCallback(() => {
    setVoltas((atual) => {
      const novo = atual + 1;
      vibrar(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
      aoAcertarGiroMexer(novo);
      if (novo >= META_VOLTAS) setTimeout(avancarEtapa, 320);
      return novo;
    });
  }, [aoAcertarGiroMexer, avancarEtapa]);

  // Um unico PanResponder cobre a cena; o modo decide o gesto.
  const acoes = useRef({});
  acoes.current = {
    modoCena,
    processarIngrediente,
    registrarCorte,
    registrarVolta
  };

  const gesto = useRef({
    inicio: null,
    moveu: false,
    acumulado: 0,
    ultimoAngulo: null,
    acumuloGraus: 0
  }).current;

  const panResponder = useMemo(() => {
    const iniciar = (x, y) => {
      gesto.inicio = { x, y };
      gesto.moveu = false;
      gesto.acumulado = 0;
      gesto.ultimoAngulo = null;
      gesto.acumuloGraus = 0;
      if (acoes.current.modoCena === 'bancada') {
        apiRef.current?.pegar?.(x, y);
      }
    };

    const mover = (x, y) => {
      if (!gesto.inicio) return;
      const dx = x - gesto.inicio.x;
      const dy = y - gesto.inicio.y;
      if (!gesto.moveu && Math.hypot(dx, dy) > 6) gesto.moveu = true;

      if (acoes.current.modoCena === 'bancada') {
        apiRef.current?.mover?.(x, y);
        return;
      }

      if (acoes.current.modoCena === 'corte') {
        interacaoRef.current.faca = Math.max(-0.5, Math.min(0.5, dx / (width * 0.55)));
        gesto.acumulado += Math.abs(dx - (gesto.ultimoX ?? 0));
        gesto.ultimoX = dx;
        if (gesto.acumulado > 62) {
          gesto.acumulado = 0;
          acoes.current.registrarCorte();
        }
        return;
      }

      if (acoes.current.modoCena === 'mexer') {
        const centro = apiRef.current?.projetarPanela?.() || { x: width / 2, y: height / 2 };
        const angulo = (Math.atan2(y - centro.y, x - centro.x) * 180) / Math.PI;
        if (gesto.ultimoAngulo != null) {
          let delta = angulo - gesto.ultimoAngulo;
          if (delta > 180) delta -= 360;
          if (delta < -180) delta += 360;
          if (Math.abs(delta) > 4) {
            gesto.acumuloGraus += Math.abs(delta);
            ultimoGiro.current = Date.now();
            interacaoRef.current.angulo += (delta * Math.PI) / 180;
            if (gesto.acumuloGraus >= 360) {
              gesto.acumuloGraus -= 360;
              acoes.current.registrarVolta();
            }
          }
        }
        gesto.ultimoAngulo = angulo;
      }
    };

    const soltar = (x, y) => {
      if (acoes.current.modoCena === 'bancada') {
        if (!gesto.moveu) {
          const alvo = apiRef.current?.tocar?.(x, y);
          if (alvo?.item) acoes.current.processarIngrediente(alvo.item);
        } else {
          const resultado = apiRef.current?.soltar?.();
          if (resultado?.pertoDaPanela) acoes.current.processarIngrediente(resultado.item);
        }
      }
      gesto.inicio = null;
      gesto.moveu = false;
      gesto.ultimoX = 0;
    };

    return Platform.OS === 'web'
      ? {}
      : PanResponder.create({
          onStartShouldSetPanResponder: () => true,
          onMoveShouldSetPanResponder: () => true,
          onPanResponderTerminationRequest: () => false,
          onPanResponderGrant: (evt) => iniciar(evt.nativeEvent.locationX, evt.nativeEvent.locationY),
          onPanResponderMove: (evt) => mover(evt.nativeEvent.locationX, evt.nativeEvent.locationY),
          onPanResponderRelease: (evt) => soltar(evt.nativeEvent.locationX, evt.nativeEvent.locationY),
          onPanResponderTerminate: () => {
            apiRef.current?.cancelar?.();
            gesto.inicio = null;
            gesto.moveu = false;
          }
        });
  }, [gesto, height, width]);

  const cenaAtiva = modoCena === 'corte' || modoCena === 'mexer' || modoCena === 'bancada';

  const conteudoCena = (
    <View style={estilos.areaCena}>
      <Erro3D aoFalhar={() => aoFallback && aoFallback('erro')}>
        <Cena3D
          modo={modoCena}
          ingredientes={bancada}
          estados={estados}
          aoSoltar={(item, pertoDaPanela) => {
            if (pertoDaPanela) processarIngrediente(item);
          }}
          cortes={cortes}
          interacaoRef={interacaoRef}
          fogoRef={fogoRef}
          forno={calor?.equipamento === 'forno'}
          premio={fase === 'vitoria' ? premioFinal : null}
          qualidade={qualidade}
          decoracao={cozinha?.decoracao || {}}
          aoMedirFps={medirDesempenho}
          aoPronto={() => {
            prontoRef.current = true;
          }}
          apiRef={apiRef}
        />
      </Erro3D>
      {cenaAtiva ? <View style={StyleSheet.absoluteFill} {...panResponder.panHandlers} /> : null}
      <View pointerEvents="none" style={estilos.seloModo}>
        <Text style={estilos.textoSelo}>2.5D</Text>
      </View>
    </View>
  );

  if (fase === 'inicio') {
    return (
      <TelaSegura>
        <ScrollView contentContainerStyle={estilos.conteudo}>
          <View style={estilos.cabecalhoInicio}>
            <Text style={estilos.titulo}>Minicozinha Farofa</Text>
            <TouchableOpacity onPress={aoPedir2D} accessibilityRole="button" accessibilityLabel="Usar modo 2D">
              <Text style={estilos.linkModo}>Modo 2D</Text>
            </TouchableOpacity>
          </View>
          <Text style={estilos.texto}>
            Cozinhe numa cozinha em 2.5D, com visão isométrica: arraste os ingredientes até a panela, deslize o dedo para fatiar e gire em círculos para mexer!
          </Text>
          <Text style={estilos.dica}>Mantenha o ritmo para acumular combos e multiplicar suas Brasas e EXP!</Text>

          <Text style={estilos.subtitulo}>Escolha uma receita para começar</Text>
          {RECEITAS.map((item) => {
            const detalhe = [item.regiao, item.tempo, item.dificuldade].filter(Boolean).join(' · ');
            return (
              <BotaoInterativo
                key={item.id}
                style={estilos.cartaoReceita}
                onPress={() => escolherReceita(item)}
                accessibilityRole="button"
                accessibilityLabel={`Preparar ${item.nome}`}
              >
                <Text style={estilos.nomeReceita}>{item.nome}</Text>
                {detalhe ? <Text style={estilos.detalheReceita}>{detalhe}</Text> : null}
              </BotaoInterativo>
            );
          })}
        </ScrollView>
      </TelaSegura>
    );
  }

  if (fase === 'bancada') {
    return (
      <TelaSegura>
        <View style={estilos.telaCheia}>
          <View style={estilos.cabecalhoJogo}>
            <Text style={estilos.progresso} numberOfLines={1}>
              {certosEscolhidos.length} de {totalCertos} no caldeirão
            </Text>
            <View style={estilos.cabecalhoDireita}>
              <Cronometro segundos={segundos} />
              <BadgeCombo combo={combo} />
            </View>
          </View>

          {conteudoCena}

          <View style={estilos.rodape}>
            <Text style={estilos.instrucaoCurta} numberOfLines={1}>
              {bancadaPronta ? 'Tudo certo! Siga para o fogão.' : 'Arraste um ingrediente até a panela ou toque nele.'}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={estilos.listaChips}>
              {bancada.map((item) => {
                const estado = estados[item.id];
                return (
                  <TouchableOpacity
                    key={item.id}
                    onPress={() => processarIngrediente(item)}
                    disabled={Boolean(estado)}
                    accessibilityRole="button"
                    accessibilityLabel={`Ingrediente: ${item.nome}`}
                    accessibilityState={{ disabled: Boolean(estado) }}
                    style={[
                      estilos.chip,
                      estado === 'certo' && estilos.chipCerto,
                      estado === 'errado' && estilos.chipErrado
                    ]}
                  >
                    <Text style={estilos.textoChip} numberOfLines={1}>
                      {estado === 'certo' ? '✅ ' : estado === 'errado' ? '❌ ' : ''}{item.nome}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <BalaoMentor mentor={mentor} humor={humorMentor} fala={fala} combo={combo} />
            {bancadaPronta ? (
              <BotaoPrincipal titulo="Tudo separado! Ir para o fogão 🔥" onPress={irParaFogao} estilo={estilos.botaoLargo} />
            ) : (
              <TouchableOpacity style={estilos.botaoVoltar} onPress={() => setFase('inicio')} accessibilityRole="button">
                <Text style={estilos.textoBotaoVoltar}>← Escolher outra receita</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </TelaSegura>
    );
  }

  if (fase === 'preparo') {
    const progresso = `${((etapaAtual + 1) / etapas.length) * 100}%`;
    return (
      <TelaSegura>
        <View style={estilos.telaCheia}>
          <View style={estilos.cabecalhoJogo}>
            <Text style={estilos.progresso} numberOfLines={1}>Etapa {etapaAtual + 1} de {etapas.length} · {precisao}%</Text>
            <View style={estilos.cabecalhoDireita}>
              <Cronometro segundos={segundos} />
              <BadgeCombo combo={combo} />
            </View>
          </View>
          <View style={estilos.trilhoReceita}>
            <View style={[estilos.barraReceita, { width: progresso }]} />
          </View>

          {conteudoCena}

          <View style={estilos.rodapePreparo}>
            <View style={estilos.instrucaoCard}>
              <Text style={estilos.instrucaoLabel}>Etapa da Receita</Text>
              <Text style={estilos.textoInstrucao} numberOfLines={3}>{instrucao}</Text>
            </View>

            {modoCena === 'corte' ? (
              <View style={estilos.gestoInfo}>
                <Text style={estilos.rotuloGesto}>🔪 DESLIZE O DEDO NA TÁBUA</Text>
                <Barra valor={cortes / META_CORTES} texto={`Cortes: ${cortes} de ${META_CORTES}`} />
              </View>
            ) : null}

            {modoCena === 'mexer' ? (
              <View style={estilos.gestoInfo}>
                <Text style={estilos.rotuloGesto}>🥄 GIRE O DEDO NA PANELA</Text>
                <Barra valor={voltas / META_VOLTAS} texto={`Giro: ${voltas} de ${META_VOLTAS} voltas`} />
              </View>
            ) : null}

            {calor ? (
              <View style={estilos.cartaoCalor}>
                <Text style={estilos.rotuloControle}>
                  {calor.equipamento === 'forno' ? `Forno a ${calor.alvo}°C` : `Fogo ${calor.alvo}`}
                </Text>
                <MedidorDePonto zona={zonaDoPonto(calor)} aoParar={resultadoPonto} valorRef={fogoRef} />
              </View>
            ) : null}

            {!acao && !calor ? (
              <BotaoPrincipal
                titulo={etapaAtual === etapas.length - 1 ? 'Servir o prato 🥘' : 'Feito! Próxima etapa →'}
                onPress={avancarEtapa}
                estilo={estilos.botaoLargo}
              />
            ) : null}

            {feedback ? (
              <Text style={[estilos.feedback, feedbackErro && estilos.feedbackErro]}>{feedback}</Text>
            ) : null}

            {calor && feedback && !feedbackErro ? (
              <BotaoPrincipal
                titulo={etapaAtual === etapas.length - 1 ? 'Servir o prato 🥘' : 'Continuar preparo →'}
                onPress={avancarEtapa}
                estilo={estilos.botaoLargo}
              />
            ) : null}
          </View>
        </View>
      </TelaSegura>
    );
  }

  return (
    <TelaSegura>
      <View style={estilos.telaCheia}>
        {conteudoCena}
        <View style={estilos.rodapeVitoria}>
          <Text style={estilos.titulo}>{receita.nome} pronto!</Text>
          <View style={estilos.linhaEstrelas}>
            {[0, 1, 2].map((indice) => (
              <Ionicons
                key={indice}
                name={indice < premioFinal.estrelas ? 'star' : 'star-outline'}
                size={34}
                color={indice < premioFinal.estrelas ? CORES.destaque : CORES.textoSecundario}
                style={estilos.estrela}
              />
            ))}
          </View>
          <BalaoMentor mentor={mentor} humor={humorMentor} fala={fala} combo={maxCombo} />
          <View style={estilos.cartaoResultado}>
            <Text style={estilos.recompensa}>🔥 +{premioFinal.brasas} Brasas</Text>
            <Text style={estilos.recompensa}>⭐ +{premioFinal.exp} EXP</Text>
            {maxCombo > 0 ? (
              <Text style={estilos.destaqueComboFinal}>
                💥 Bônus de combo: +{Math.floor(maxCombo * 2)} Brasas e +{Math.floor(maxCombo * 4)} EXP (x{maxCombo})
              </Text>
            ) : null}
            <Text style={estilos.precisaoFinal}>Precisão no preparo: {precisao}%</Text>
            {tempoEsgotado ? (
              <Text style={estilos.dica}>O tempo acabou — o prato foi servido sem o bônus de tempo.</Text>
            ) : null}
          </View>
          <VitoriaExtras
            premioFinal={premioFinal}
            curiosidade={curiosidade}
            fotoReal={fotoReal}
            onFoto={async () => {
              const uri = await escolherFotoPrato();
              if (uri) enviarFotoReal(uri);
            }}
          />
          <BotaoPrincipal titulo="Cozinhar novamente" onPress={() => escolherReceita(receita)} estilo={estilos.botaoLargo} />
          <TouchableOpacity style={estilos.botaoVoltar} onPress={() => setFase('inicio')} accessibilityRole="button">
            <Text style={estilos.textoBotaoVoltar}>Escolher outra receita</Text>
          </TouchableOpacity>
        </View>
      </View>
    </TelaSegura>
  );
}

function Barra({ valor, texto }) {
  return (
    <View style={estilos.barraContainer}>
      <Text style={estilos.textoBarra}>{texto}</Text>
      <View style={estilos.trilho}>
        <View style={[estilos.preenchimento, { width: `${Math.min(100, Math.max(0, valor * 100))}%` }]} />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  telaCheia: { flex: 1 },
  areaCena: { flex: 1, minHeight: 180, borderRadius: RAIO, overflow: 'hidden', backgroundColor: '#140f0b' },
  seloModo: { position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(0,0,0,0.45)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  textoSelo: { color: '#fbbf24', fontSize: 11, fontWeight: 'bold' },

  conteudo: { paddingTop: 20, paddingBottom: 40, paddingHorizontal: 16, flexGrow: 1 },
  cabecalhoInicio: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  titulo: { color: CORES.texto, fontSize: 22, lineHeight: 28, fontWeight: 'bold', flexShrink: 1 },
  linkModo: { color: CORES.destaque, fontSize: 13, fontWeight: 'bold' },
  texto: { color: CORES.textoSecundario, fontSize: 14, lineHeight: 20, marginBottom: 8 },
  dica: { color: CORES.textoSecundario, fontSize: 12, lineHeight: 18 },
  subtitulo: { color: CORES.texto, fontSize: 16, lineHeight: 22, fontWeight: 'bold', marginTop: 16, marginBottom: 10 },
  cartaoReceita: { backgroundColor: CORES.superficie, borderRadius: RAIO, borderWidth: 1, borderColor: CORES.borda, padding: 14, marginBottom: 10 },
  nomeReceita: { color: CORES.texto, fontSize: 16, lineHeight: 22, fontWeight: 'bold' },
  detalheReceita: { color: CORES.textoSecundario, fontSize: 12, lineHeight: 18, marginTop: 4 },

  cabecalhoJogo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, paddingHorizontal: 2 },
  cabecalhoDireita: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  progresso: { color: CORES.destaque, fontSize: 13, lineHeight: 18, fontWeight: 'bold', flexShrink: 1, marginRight: 8 },
  trilhoReceita: { height: 5, backgroundColor: CORES.superficie, borderRadius: 3, overflow: 'hidden', marginBottom: 8 },

  rodape: { paddingTop: 8 },
  rodapePreparo: { paddingTop: 8 },
  rodapeVitoria: { paddingTop: 10 },
  instrucaoCurta: { color: CORES.textoSecundario, fontSize: 12, lineHeight: 17, marginBottom: 6 },
  listaChips: { paddingVertical: 4, paddingRight: 8 },
  chip: { backgroundColor: CORES.superficie, borderWidth: 1, borderColor: CORES.borda, borderRadius: 14, paddingHorizontal: 9, paddingVertical: 5, marginRight: 6, maxWidth: 170 },
  chipCerto: { borderColor: CORES.sucesso, backgroundColor: 'rgba(16,185,129,0.16)' },
  chipErrado: { borderColor: CORES.erro, backgroundColor: 'rgba(239,68,68,0.16)' },
  textoChip: { color: CORES.texto, fontSize: 11, lineHeight: 15 },

  instrucaoCard: { backgroundColor: CORES.superficie, borderLeftWidth: 4, borderLeftColor: CORES.destaque, borderRadius: RAIO, padding: 10, marginBottom: 8 },
  instrucaoLabel: { color: CORES.destaque, fontSize: 10, lineHeight: 14, fontWeight: 'bold', textTransform: 'uppercase', marginBottom: 2 },
  textoInstrucao: { color: CORES.texto, fontSize: 13, lineHeight: 19 },

  gestoInfo: { marginBottom: 8 },
  rotuloGesto: { color: CORES.destaque, fontSize: 11, lineHeight: 15, fontWeight: 'bold', textTransform: 'uppercase', marginBottom: 4 },
  barraContainer: { marginBottom: 4 },
  textoBarra: { color: CORES.texto, fontSize: 12, lineHeight: 16, fontWeight: 'bold', marginBottom: 3 },
  trilho: { height: 6, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 3, overflow: 'hidden' },
  preenchimento: { height: '100%', backgroundColor: CORES.destaque },

  cartaoCalor: { backgroundColor: CORES.superficie, borderRadius: RAIO, borderWidth: 1, borderColor: CORES.borda, padding: 10, marginBottom: 6 },
  rotuloControle: { color: CORES.texto, fontSize: 13, lineHeight: 18, fontWeight: 'bold', textAlign: 'center', marginBottom: 8 },

  botaoLargo: { alignSelf: 'stretch', marginTop: 4, marginBottom: 6 },
  botaoVoltar: { alignSelf: 'center', paddingVertical: 6 },
  textoBotaoVoltar: { color: CORES.destaque, fontSize: 13, lineHeight: 18, fontWeight: 'bold' },

  feedback: { color: CORES.sucesso, fontSize: 13, lineHeight: 19, textAlign: 'center', marginVertical: 6, fontWeight: 'bold' },
  feedbackErro: { color: CORES.erro },

  linhaEstrelas: { flexDirection: 'row', justifyContent: 'center', marginVertical: 6 },
  estrela: { marginHorizontal: 4 },
  cartaoResultado: { backgroundColor: CORES.superficie, borderRadius: RAIO, borderWidth: 1, borderColor: CORES.borda, padding: 12, alignItems: 'center', marginVertical: 6 },
  recompensa: { color: CORES.texto, fontSize: 16, lineHeight: 23, fontWeight: 'bold' },
  destaqueComboFinal: { color: CORES.destaque, fontSize: 12, lineHeight: 18, fontWeight: 'bold', marginTop: 4, textAlign: 'center' },
  precisaoFinal: { color: CORES.destaque, fontSize: 12, lineHeight: 18, fontWeight: 'bold', marginTop: 6 }
});
