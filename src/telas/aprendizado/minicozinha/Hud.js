import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { TextoResponsivo as Text } from '../../../componentes/comuns/TextoResponsivo';
import BotaoInterativo from '../../../componentes/comuns/BotaoInterativo';
import { CORES, RAIO } from '../../../uteis/constantes';
import { NATIVO } from './useJogoMinicozinha';

// Elementos de interface comuns as versoes 2D e 3D da Minicozinha.
// Manter em um so lugar evita que as duas telas divirjam no visual ou no
// comportamento do medidor de ponto.

export function BalaoMentor({ mentor, humor = 'padrao', fala, combo = 0 }) {
  const escala = useRef(new Animated.Value(1)).current;
  const emojiExibido = mentor.humores[humor] || mentor.emoji;

  useEffect(() => {
    Animated.sequence([
      Animated.timing(escala, { toValue: 1.15, duration: 90, useNativeDriver: NATIVO }),
      Animated.spring(escala, { toValue: 1, friction: 5, useNativeDriver: NATIVO })
    ]).start();
  }, [fala, humor, escala]);

  return (
    <View style={[estilos.balao, combo >= 3 && estilos.balaoCombo]}>
      <Animated.Text style={[estilos.emojiMentor, { transform: [{ scale: escala }] }]}>
        {emojiExibido}
      </Animated.Text>
      <View style={estilos.balaoTexto}>
        <Text style={estilos.nomeMentor}>{mentor.nome}</Text>
        <Text style={estilos.falaMentor}>{fala}</Text>
      </View>
    </View>
  );
}

export function BadgeCombo({ combo }) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (combo > 1) {
      anim.setValue(1.35);
      Animated.spring(anim, { toValue: 1, friction: 4, useNativeDriver: NATIVO }).start();
    }
  }, [combo, anim]);

  if (combo <= 1) return null;

  return (
    <Animated.View style={[estilos.badgeCombo, { transform: [{ scale: anim }] }]}>
      <Text style={estilos.textoBadgeCombo}>
        🔥 COMBO x{combo} {combo >= 4 ? 'BRASA VIVA!' : ''}
      </Text>
    </Animated.View>
  );
}

export function MedidorDePonto({ zona, duracao = 1800, aoParar, valorRef }) {
  const posicao = useRef(new Animated.Value(0)).current;
  const loopAnim = useRef(null);

  useEffect(() => {
    loopAnim.current = Animated.loop(
      Animated.sequence([
        Animated.timing(posicao, { toValue: 1, duration: duracao, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
        Animated.timing(posicao, { toValue: 0, duration: duracao, easing: Easing.inOut(Easing.quad), useNativeDriver: false })
      ])
    );
    loopAnim.current.start();
    return () => loopAnim.current && loopAnim.current.stop();
  }, [duracao, posicao]);

  // Permite que a cena 3D (chamas do fogao/forno) acompanhe o mesmo valor
  useEffect(() => {
    if (!valorRef) return undefined;
    const id = posicao.addListener(({ value }) => {
      valorRef.current = value;
    });
    return () => posicao.removeListener(id);
  }, [posicao, valorRef]);

  const parar = () => {
    if (loopAnim.current) loopAnim.current.stop();
    posicao.stopAnimation((valor) => {
      const noPonto = valor >= zona.inicio && valor <= zona.fim;
      const meioZona = (zona.inicio + zona.fim) / 2;
      const ouro = noPonto && Math.abs(valor - meioZona) < 0.08;
      aoParar(noPonto, ouro, valor);
    });
  };

  const deslocamento = posicao.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '94%']
  });

  return (
    <View style={estilos.areaMedidor}>
      <View style={estilos.trilhoMedidor}>
        <View
          style={[
            estilos.zonaMedidor,
            { left: `${zona.inicio * 100}%`, width: `${(zona.fim - zona.inicio) * 100}%` }
          ]}
        />
        <Animated.View style={[estilos.marcadorMedidor, { left: deslocamento }]} />
      </View>
      <View style={estilos.rotulosMedidor}>
        {zona.rotulos.map((rotulo) => (
          <Text key={rotulo} style={estilos.rotuloMedidor}>{rotulo}</Text>
        ))}
      </View>
      <BotaoInterativo style={estilos.botaoParar} onPress={parar}>
        <Text style={estilos.textoBotaoParar}>PARAR NO PONTO!</Text>
      </BotaoInterativo>
    </View>
  );
}

const estilos = {
  balao: { flexDirection: 'row', alignItems: 'center', backgroundColor: CORES.superficie, borderRadius: RAIO, borderWidth: 1, borderColor: CORES.borda, padding: 12, marginBottom: 12 },
  balaoCombo: { borderColor: CORES.destaque, backgroundColor: 'rgba(245, 158, 11, 0.08)' },
  emojiMentor: { fontSize: 32, lineHeight: 40, marginRight: 10 },
  balaoTexto: { flex: 1 },
  nomeMentor: { color: CORES.destaque, fontSize: 12, lineHeight: 16, fontWeight: 'bold', textTransform: 'uppercase' },
  falaMentor: { color: CORES.texto, fontSize: 13, lineHeight: 19, fontStyle: 'italic', marginTop: 2 },
  badgeCombo: { backgroundColor: CORES.destaque, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  textoBadgeCombo: { color: '#000', fontSize: 12, lineHeight: 16, fontWeight: 'bold' },
  areaMedidor: { alignItems: 'center' },
  trilhoMedidor: { width: '100%', height: 32, backgroundColor: CORES.fundo, borderRadius: 16, borderWidth: 1, borderColor: CORES.borda, overflow: 'hidden', position: 'relative' },
  zonaMedidor: { position: 'absolute', top: 0, bottom: 0, backgroundColor: 'rgba(16,185,129,0.35)', borderLeftWidth: 2, borderRightWidth: 2, borderColor: CORES.sucesso },
  marcadorMedidor: { position: 'absolute', top: 3, width: 14, height: 24, borderRadius: 4, backgroundColor: CORES.destaque },
  rotulosMedidor: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginTop: 6, marginBottom: 12 },
  rotuloMedidor: { color: CORES.textoSecundario, fontSize: 12 },
  botaoParar: { backgroundColor: CORES.destaque, borderRadius: RAIO, paddingVertical: 12, paddingHorizontal: 28, alignItems: 'center' },
  textoBotaoParar: { color: '#000', fontSize: 15, lineHeight: 20, fontWeight: 'bold' }
};
