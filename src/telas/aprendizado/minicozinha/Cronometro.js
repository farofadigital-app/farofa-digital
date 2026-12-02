import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { TextoResponsivo as Text } from '../../../componentes/comuns/TextoResponsivo';
import { CORES, RAIO } from '../../../uteis/constantes';
import { formatarCronometro, TEMPO_APERTO } from '../../../dados/cozinha';

// Cronometro da partida. Fica no cabecalho do jogo e vira alerta no fim.
export default function Cronometro({ segundos }) {
  const pulso = useRef(new Animated.Value(1)).current;
  const apertado = segundos <= TEMPO_APERTO;

  useEffect(() => {
    if (!apertado || segundos <= 0) return undefined;
    const animacao = Animated.loop(
      Animated.sequence([
        Animated.timing(pulso, { toValue: 1.08, duration: 320, useNativeDriver: true }),
        Animated.timing(pulso, { toValue: 1, duration: 320, useNativeDriver: true })
      ])
    );
    animacao.start();
    return () => animacao.stop();
  }, [apertado, segundos, pulso]);

  return (
    <Animated.View style={[estilos.caixa, apertado && estilos.caixaApertada, { transform: [{ scale: pulso }] }]}>
      <Text style={[estilos.texto, apertado && estilos.textoApertado]}>
        ⏱ {formatarCronometro(segundos)}
      </Text>
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  caixa: {
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderRadius: RAIO / 2,
    borderWidth: 1,
    borderColor: CORES.borda,
    paddingHorizontal: 8,
    paddingVertical: 3
  },
  caixaApertada: { borderColor: CORES.erro, backgroundColor: 'rgba(239,68,68,0.18)' },
  texto: { color: CORES.texto, fontSize: 13, lineHeight: 18, fontWeight: 'bold' },
  textoApertado: { color: CORES.erro }
});
