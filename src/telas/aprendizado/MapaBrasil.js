import React, { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TextoResponsivo as Text } from '../../componentes/comuns/TextoResponsivo';
import TelaSegura from '../../componentes/layout/TelaSegura';
import BotaoInterativo from '../../componentes/comuns/BotaoInterativo';
import { CORES, RAIO } from '../../uteis/constantes';
import { useApp } from '../../estados/ContextoApp';
import { cadernoDeReceitas, mapaDoBrasil, META_POR_REGIAO } from '../../dados/cozinha';
import { itensDisponiveis } from '../../dados/decoracao';

// Mapa do Brasil + caderno de receitas + loja da cozinha: a progressão que dá
// motivo para voltar. Cada região abre com os pratos da anterior; o caderno
// mostra o que já foi cozinhado; as Brasas compram a decoração.
export default function MapaBrasil({ navigation }) {
  const { cozinha, brasas, comprarDecoracao } = useApp();
  const [aberta, setAberta] = useState(null);

  const regioes = useMemo(() => mapaDoBrasil(cozinha?.pratos || {}), [cozinha]);
  const caderno = useMemo(() => cadernoDeReceitas(cozinha?.pratos || {}), [cozinha]);
  const loja = useMemo(() => itensDisponiveis(cozinha?.decoracao || {}), [cozinha]);

  const cozinhar = (receita) => {
    navigation?.navigate?.('Minicozinha', { receitaId: receita.id });
  };

  const comprar = (item) => {
    const ok = comprarDecoracao(item);
    if (!ok) {
      Alert.alert('Brasas insuficientes', `Faltam Brasas para levar ${item.nome}. Cozinhe mais pratos para juntar.`);
    }
  };

  return (
    <TelaSegura>
      <ScrollView contentContainerStyle={estilos.conteudo} showsVerticalScrollIndicator={false}>
        <View style={estilos.resumo}>
          <Text style={estilos.titulo}>Caderno de receitas</Text>
          <Text style={estilos.resumoTexto}>
            {caderno.feitas} de {caderno.total} pratos · {caderno.estrelas} estrelas
          </Text>
          <View style={estilos.trilho}>
            <View style={[estilos.preenchimento, { width: `${caderno.percentual}%` }]} />
          </View>
          <Text style={estilos.brasas}>🔥 {brasas} Brasas</Text>
        </View>

        {regioes.map((regiao) => {
          const expandida = aberta === regiao.id;
          return (
            <View key={regiao.id} style={[estilos.regiao, !regiao.aberta && estilos.regiaoTravada]}>
              <TouchableOpacity
                style={estilos.cabecalhoRegiao}
                onPress={() => setAberta(expandida ? null : regiao.id)}
                accessibilityRole="button"
                accessibilityLabel={`${regiao.nome}, ${regiao.feitos} de ${regiao.total} pratos`}
              >
                <Text style={estilos.emojiRegiao}>{regiao.aberta ? regiao.emoji : '🔒'}</Text>
                <View style={estilos.textosRegiao}>
                  <Text style={estilos.nomeRegiao}>{regiao.nome}</Text>
                  <Text style={estilos.descricaoRegiao}>
                    {regiao.aberta
                      ? `${regiao.descricao} · ${regiao.feitos}/${regiao.total} no caderno`
                      : `Cozinhe ${META_POR_REGIAO} prato da região anterior para abrir`}
                  </Text>
                </View>
                <Ionicons
                  name={expandida ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={CORES.textoSecundario}
                />
              </TouchableOpacity>

              {expandida ? (
                <View style={estilos.pratos}>
                  {regiao.pratos.map((receita) => {
                    const feita = cozinha?.pratos?.[receita.id];
                    return (
                      <View key={receita.id} style={estilos.prato}>
                        <View style={estilos.textosPrato}>
                          <Text style={estilos.nomePrato}>{receita.nome}</Text>
                          <Text style={estilos.detalhePrato}>
                            {[receita.tempo, receita.dificuldade].filter(Boolean).join(' · ')}
                          </Text>
                          <View style={estilos.estrelas}>
                            {[1, 2, 3].map((n) => (
                              <Ionicons
                                key={n}
                                name={n <= (feita?.estrelas || 0) ? 'star' : 'star-outline'}
                                size={13}
                                color={n <= (feita?.estrelas || 0) ? CORES.destaque : CORES.textoSecundario}
                              />
                            ))}
                            {feita?.vezes > 0 ? (
                              <Text style={estilos.vezes}> · {feita.vezes}x</Text>
                            ) : null}
                          </View>
                        </View>
                        <BotaoInterativo
                          style={[estilos.botaoCozinhar, !regiao.aberta && estilos.botaoTravado]}
                          onPress={() => (regiao.aberta ? cozinhar(receita) : null)}
                          disabled={!regiao.aberta}
                          accessibilityRole="button"
                          accessibilityLabel={`Cozinhar ${receita.nome}`}
                        >
                          <Text style={estilos.textoBotao}>Cozinhar</Text>
                        </BotaoInterativo>
                      </View>
                    );
                  })}
                </View>
              ) : null}
            </View>
          );
        })}

        <Text style={estilos.subtitulo}>Minha cozinha</Text>
        <Text style={estilos.dicaLoja}>Gaste Brasas para deixar sua cozinha com a sua cara — o item aparece na bancada.</Text>
        <View style={estilos.gradeLoja}>
          {loja.map((item) => {
            const podeComprar = !item.possui && brasas >= item.preco;
            return (
              <View key={item.id} style={estilos.cartaoLoja}>
                <Text style={estilos.emojiLoja}>{item.emoji}</Text>
                <Text style={estilos.nomeLoja}>{item.nome}</Text>
                <Text style={estilos.descricaoLoja}>{item.descricao}</Text>
                {item.possui ? (
                  <Text style={estilos.comprado}>✓ Na sua cozinha</Text>
                ) : (
                  <BotaoInterativo
                    style={[estilos.botaoComprar, !podeComprar && estilos.botaoSemBrasas]}
                    onPress={() => comprar(item)}
                    accessibilityRole="button"
                    accessibilityLabel={`Comprar ${item.nome} por ${item.preco} Brasas`}
                  >
                    <Text style={estilos.textoBotao}>🔥 {item.preco}</Text>
                  </BotaoInterativo>
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </TelaSegura>
  );
}

const estilos = StyleSheet.create({
  conteudo: { paddingTop: 16, paddingBottom: 32, paddingHorizontal: 4 },
  resumo: { backgroundColor: CORES.superficie, borderRadius: RAIO, borderWidth: 1, borderColor: CORES.borda, padding: 14, marginBottom: 12 },
  titulo: { color: CORES.texto, fontSize: 18, lineHeight: 24, fontWeight: 'bold' },
  resumoTexto: { color: CORES.textoSecundario, fontSize: 13, lineHeight: 19, marginTop: 2 },
  trilho: { height: 7, backgroundColor: 'rgba(0,0,0,0.35)', borderRadius: 4, overflow: 'hidden', marginTop: 8 },
  preenchimento: { height: '100%', backgroundColor: CORES.destaque },
  brasas: { color: CORES.destaque, fontSize: 13, lineHeight: 18, fontWeight: 'bold', marginTop: 8 },

  regiao: { backgroundColor: CORES.superficie, borderRadius: RAIO, borderWidth: 1, borderColor: CORES.borda, marginBottom: 10, overflow: 'hidden' },
  regiaoTravada: { opacity: 0.72 },
  cabecalhoRegiao: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 10 },
  emojiRegiao: { fontSize: 24, lineHeight: 30 },
  textosRegiao: { flex: 1 },
  nomeRegiao: { color: CORES.texto, fontSize: 16, lineHeight: 21, fontWeight: 'bold' },
  descricaoRegiao: { color: CORES.textoSecundario, fontSize: 12, lineHeight: 17, marginTop: 2 },

  pratos: { borderTopWidth: 1, borderTopColor: CORES.borda, padding: 8 },
  prato: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 4, gap: 8 },
  textosPrato: { flex: 1 },
  nomePrato: { color: CORES.texto, fontSize: 14, lineHeight: 19, fontWeight: '600' },
  detalhePrato: { color: CORES.textoSecundario, fontSize: 11, lineHeight: 16 },
  estrelas: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  vezes: { color: CORES.textoSecundario, fontSize: 11 },
  botaoCozinhar: { backgroundColor: CORES.destaque, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7 },
  botaoTravado: { backgroundColor: CORES.borda },
  textoBotao: { color: '#000', fontSize: 12, lineHeight: 16, fontWeight: 'bold' },

  subtitulo: { color: CORES.texto, fontSize: 17, lineHeight: 23, fontWeight: 'bold', marginTop: 14 },
  dicaLoja: { color: CORES.textoSecundario, fontSize: 12, lineHeight: 17, marginTop: 3, marginBottom: 10 },
  gradeLoja: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  cartaoLoja: { width: '48.5%', backgroundColor: CORES.superficie, borderRadius: RAIO, borderWidth: 1, borderColor: CORES.borda, padding: 10, marginBottom: 10 },
  emojiLoja: { fontSize: 24, lineHeight: 30 },
  nomeLoja: { color: CORES.texto, fontSize: 13, lineHeight: 18, fontWeight: 'bold', marginTop: 4 },
  descricaoLoja: { color: CORES.textoSecundario, fontSize: 11, lineHeight: 15, marginTop: 2, marginBottom: 8 },
  botaoComprar: { backgroundColor: CORES.destaque, borderRadius: 10, paddingVertical: 6, alignItems: 'center' },
  botaoSemBrasas: { backgroundColor: CORES.borda },
  comprado: { color: CORES.sucesso, fontSize: 12, lineHeight: 16, fontWeight: 'bold' }
});
