import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { TextoResponsivo as Text } from '../../componentes/comuns/TextoResponsivo';
import { CORES, RAIO } from '../../uteis/constantes';
import MiniGame2D from './MiniGame2D';
import { RECEITAS } from '../../dados/receitas';
import { decidirModo, detectarSuporte3D, lerModoPreferido, salvarModoPreferido, MODOS } from './minicozinha3d/capacidade';

// Porta de entrada da Minicozinha. A cena 3D e o padrao quando o aparelho
// tem nativo GL; se a deteccao falhar, se a cena estourar ou se o
// desempenho cair, o jogo continua na versao 2D. A troca acontece entre
// partidas: cada versao comeca uma receita do zero, como antes.
//
// O 2D e montado no primeiro quadro e o 3D entra depois da checagem: assim a
// tela abre instantaneamente e nunca depende de rede (tudo vai no bundle).

export default function MiniGame({ route }) {
  const receitaInicial = route?.params?.receitaId
    ? RECEITAS.find((item) => item.id === route.params.receitaId) || null
    : null;
  const [estado, setEstado] = useState({
    preferido: MODOS.auto,
    suporte: false,
    Cena3D: null,
    motivo: null
  });

  useEffect(() => {
    let vivo = true;

    async function preparar() {
      const preferido = await lerModoPreferido();
      const suporte = detectarSuporte3D();
      if (!vivo) return;

      if (decidirModo({ suporte, preferido }) !== '3d') {
        // Mantem o mesmo objeto quando nada mudou: evita re-render (e o aviso
        // de update fora de act nos testes) em aparelho sem 3D.
        setEstado((atual) => (
          atual.suporte === suporte && atual.preferido === preferido && !atual.Cena3D
            ? atual
            : { preferido, suporte, Cena3D: null, motivo: null }
        ));
        return;
      }

      try {
        // eslint-disable-next-line global-require
        const modulo = require('./MiniCozinha3D').default;
        if (vivo) setEstado({ preferido, suporte, Cena3D: () => modulo, motivo: null });
      } catch (erro) {
        if (vivo) setEstado((atual) => ({ ...atual, suporte, preferido, Cena3D: null, motivo: 'erro' }));
      }
    }

    preparar();
    return () => {
      vivo = false;
    };
  }, []);

  const aoFallback = (motivo) => {
    setEstado((atual) => ({ ...atual, Cena3D: null, motivo }));
  };

  const aoPedir2D = () => {
    salvarModoPreferido(MODOS.bidimensional);
    setEstado((atual) => ({ ...atual, Cena3D: null, preferido: MODOS.bidimensional, motivo: 'escolha' }));
  };

  if (estado.Cena3D) {
    const Cena = estado.Cena3D;
    return <Cena aoFallback={aoFallback} aoPedir2D={aoPedir2D} receitaInicial={receitaInicial} />;
  }

  return (
    <View style={estilos.container}>
      {estado.motivo ? (
        <View style={estilos.faixa}>
          <Text style={estilos.textoFaixa}>
            {estado.motivo === 'escolha'
              ? 'Modo 3D desligado. Para voltar, toque em "Ativar 3D".'
              : 'A visão isométrica não abriu neste aparelho. Seguimos no 2D, com a mesma receita e as mesmas estrelas.'}
          </Text>
          {estado.motivo !== 'escolha' && estado.suporte ? null : null}
        </View>
      ) : null}
      <View style={estilos.conteudo}>
        <MiniGame2D receitaInicial={receitaInicial} />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  container: { flex: 1 },
  conteudo: { flex: 1 },
  faixa: { backgroundColor: 'rgba(245, 158, 11, 0.14)', borderBottomWidth: 1, borderBottomColor: CORES.destaque, paddingHorizontal: 14, paddingVertical: 8 },
  textoFaixa: { color: CORES.texto, fontSize: 12, lineHeight: 17 }
});
