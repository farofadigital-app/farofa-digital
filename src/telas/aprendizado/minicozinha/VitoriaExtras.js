import React from 'react';
import { StyleSheet, View } from 'react-native';
import { TextoResponsivo as Text } from '../../../componentes/comuns/TextoResponsivo';
import BotaoInterativo from '../../../componentes/comuns/BotaoInterativo';
import BotaoPrincipal from '../../../componentes/comuns/BotaoPrincipal';
import { CORES, RAIO } from '../../../uteis/constantes';
import { BRASAS_FOTO_REAL } from '../../../dados/cozinha';

// Parte de baixo da tela de vitoria: bonus de tempo, a curiosidade do prato e
// a ponte com a cozinha real. Compartilhado entre 2D e 2.5D.
export default function VitoriaExtras({ premioFinal, curiosidade, fotoReal, onFoto }) {
  return (
    <View>
      {premioFinal?.bonusTempo > 0 ? (
        <Text style={estilos.bonusTempo}>⏱️ +{premioFinal.bonusTempo} Brasas por terminar no tempo</Text>
      ) : null}

      {curiosidade ? (
        <View style={estilos.curiosidade}>
          <Text style={estilos.curiosidadeTitulo}>Sabia disso?</Text>
          <Text style={estilos.curiosidadeTexto}>{curiosidade}</Text>
        </View>
      ) : null}

      <View style={estilos.cartaoReal}>
        <Text style={estilos.tituloReal}>Fiz de verdade!</Text>
        <Text style={estilos.textoReal}>
          Cozinhou esta receita na vida real? Mande uma foto e ganhe +{BRASAS_FOTO_REAL} Brasas.
        </Text>
        {fotoReal ? (
          <Text style={estilos.fotoOk}>✅ Foto registrada no seu caderno!</Text>
        ) : (
          <BotaoInterativo style={estilos.botaoFoto} onPress={onFoto} accessibilityRole="button" accessibilityLabel="Fiz de verdade, enviar foto">
            <Text style={estilos.textoBotaoFoto}>📸 Enviar foto do prato</Text>
          </BotaoInterativo>
        )}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  bonusTempo: { color: CORES.sucesso, fontSize: 13, lineHeight: 19, fontWeight: 'bold', textAlign: 'center', marginTop: 6 },
  curiosidade: {
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderRadius: RAIO,
    borderWidth: 1,
    borderColor: CORES.destaque,
    padding: 12,
    marginTop: 10
  },
  curiosidadeTitulo: { color: CORES.destaque, fontSize: 11, lineHeight: 15, fontWeight: 'bold', textTransform: 'uppercase', marginBottom: 3 },
  curiosidadeTexto: { color: CORES.texto, fontSize: 13, lineHeight: 19 },
  cartaoReal: { backgroundColor: CORES.superficie, borderRadius: RAIO, borderWidth: 1, borderColor: CORES.borda, padding: 12, marginTop: 10 },
  tituloReal: { color: CORES.texto, fontSize: 15, lineHeight: 21, fontWeight: 'bold' },
  textoReal: { color: CORES.textoSecundario, fontSize: 12, lineHeight: 18, marginTop: 3, marginBottom: 8 },
  botaoFoto: { backgroundColor: CORES.destaque, borderRadius: RAIO, paddingVertical: 10, alignItems: 'center' },
  textoBotaoFoto: { color: '#000', fontSize: 14, lineHeight: 19, fontWeight: 'bold' },
  fotoOk: { color: CORES.sucesso, fontSize: 13, lineHeight: 19, fontWeight: 'bold' }
});
