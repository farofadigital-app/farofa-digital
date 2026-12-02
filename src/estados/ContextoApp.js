import { createContext, useContext, useState, useEffect, useRef } from 'react';
import { CHAVES, salvar, carregar, limparTudo } from '../servicos/armazenamento';
import { salvarPerfil, carregarPerfil } from '../servicos/perfilService';
import { NIVEIS } from '../dados/niveis';
import { formatarDataHoje } from '../uteis/formatacao';
import { semanaISO } from '../uteis/datas';
import { BRASAS_DIARIAS, BRASAS_BOAS_VINDAS } from '../uteis/constantes';

const Contexto = createContext();
const LIMITE_HISTORICO = 30;
const LIMITE_FOTOS = 60;
const cozinhaVazia = { pratos: {}, fotos: [], decoracao: {}, congelamento: null };

const novoId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const registro = (quantidade, motivo) => ({
  data: new Date().toISOString(),
  quantidade,
  motivo
});

export function ProvedorApp({ children }) {
  const [carregando, setCarregando] = useState(true);
  const [onboardingConcluido, setOnboardingConcluido] = useState(false);
  const [perfilCompleto, setPerfilCompleto] = useState(false);
  const onboardingConcluidoRef = useRef(false);
  const [mentorEscolhido, setMentorEscolhido] = useState(null);
  const [brasas, setBrasas] = useState(0);
  const [exp, setExp] = useState(0);
  const [nivel, setNivel] = useState(1);
  const [historico, setHistorico] = useState([]);
  const [favoritos, setFavoritos] = useState([]);
  const [itensCompra, setItensCompra] = useState([]);
  const [ultimoAcesso, setUltimoAcesso] = useState(null);
  const ultimoAcessoRef = useRef(null);
  const [streak, setStreak] = useState(0);
  const [dadosPerfil, setDadosPerfil] = useState({ nome: '', avatarUri: null });
  const [cozinha, setCozinha] = useState(cozinhaVazia);

  useEffect(() => {
    const carregarDados = async () => {
      try {
        const onboardingSalvo = (await carregar(CHAVES.ONBOARDING_CONCLUIDO)) || false;
        onboardingConcluidoRef.current = onboardingSalvo;
        setOnboardingConcluido(onboardingSalvo);
        setMentorEscolhido((await carregar(CHAVES.MENTOR_ESCOLHIDO)) || null);
        setBrasas((await carregar(CHAVES.BRASAS)) || 0);
        const progresso = await carregar(CHAVES.PROGRESSO);
        setExp(progresso?.exp || 0);
        setStreak(progresso?.streak || 0);
        setHistorico((await carregar(CHAVES.HISTORICO)) || []);
        setFavoritos((await carregar(CHAVES.FAVORITOS)) || []);
        setItensCompra((await carregar(CHAVES.COMPRAS)) || []);
        const cozinhaSalva = await carregar(CHAVES.COZINHA);
        setCozinha({ ...cozinhaVazia, ...(cozinhaSalva || {}) });
        const acessoSalvo = (await carregar(CHAVES.ULTIMO_ACESSO)) || null;
        ultimoAcessoRef.current = acessoSalvo;
        setUltimoAcesso(acessoSalvo);

        const perfil = await carregarPerfil();
        setPerfilCompleto(perfil.perfilCompleto);
        setDadosPerfil({ nome: perfil.nome, avatarUri: perfil.avatarUri });
      } catch (erro) {
        console.warn('Erro ao carregar os dados salvos:', erro);
      } finally {
        setCarregando(false);
      }
    };
    carregarDados();
  }, []);

  useEffect(() => {
    if (carregando) return;
    salvar(CHAVES.BRASAS, brasas);
    salvar(CHAVES.PROGRESSO, { exp, nivel, streak });
    salvar(CHAVES.HISTORICO, historico);
    salvar(CHAVES.FAVORITOS, favoritos);
    salvar(CHAVES.COMPRAS, itensCompra);
    salvar(CHAVES.ULTIMO_ACESSO, ultimoAcesso);
    salvar(CHAVES.MENTOR_ESCOLHIDO, mentorEscolhido);
    salvar(CHAVES.ONBOARDING_CONCLUIDO, onboardingConcluido);
    salvar(CHAVES.COZINHA, cozinha);
  }, [
    brasas, exp, nivel, streak, historico, favoritos, itensCompra,
    ultimoAcesso, mentorEscolhido, onboardingConcluido, carregando, cozinha
  ]);

  useEffect(() => {
    let novoNivel = 1;
    for (const info of NIVEIS) {
      if (exp >= info.expNecessaria) novoNivel = info.nivel;
    }
    setNivel(novoNivel);
  }, [exp]);

  const adicionarRegistro = (quantidade, motivo) => {
    setHistorico(h => [registro(quantidade, motivo), ...h].slice(0, LIMITE_HISTORICO));
  };

  const registrarAcessoDiario = () => {
    if (carregando) return false;
    const hoje = formatarDataHoje();
    if (ultimoAcessoRef.current === hoje || ultimoAcesso === hoje) return false;

    const ontem = new Date();
    ontem.setDate(ontem.getDate() - 1);
    const anteontem = new Date();
    anteontem.setDate(anteontem.getDate() - 2);
    const semana = semanaISO();
    const congelamentoLivre = cozinha.congelamento?.semana !== semana;
    let novoStreak = 1;

    if (ultimoAcesso === formatarDataHoje(ontem)) {
      novoStreak = streak + 1;
    } else if (ultimoAcesso === formatarDataHoje(anteontem) && congelamentoLivre) {
      // Falhou um dia, mas o congelamento semanal segura a sequencia
      novoStreak = streak + 1;
      setCozinha(c => ({ ...c, congelamento: { semana, usadoEm: new Date().toISOString() } }));
    }
    const bonus = BRASAS_DIARIAS + Math.min(novoStreak * 2, 20);

    ultimoAcessoRef.current = hoje;
    setStreak(novoStreak);
    setUltimoAcesso(hoje);
    setBrasas(b => b + bonus);
    adicionarRegistro(bonus, 'Acesso diário');
    return true;
  };

  const escolherMentor = id => {
    if (carregando || onboardingConcluidoRef.current || !['ana', 'jose'].includes(id)) {
      return false;
    }
    onboardingConcluidoRef.current = true;
    setMentorEscolhido(id);
    setBrasas(b => b + BRASAS_BOAS_VINDAS);
    adicionarRegistro(BRASAS_BOAS_VINDAS, 'Bônus de boas-vindas');
    setOnboardingConcluido(true);
    return true;
  };

  const salvarPerfilCompleto = async (nome, avatarUri) => {
    const res = await salvarPerfil(nome, avatarUri);
    if (res.sucesso) {
      setPerfilCompleto(true);
      setDadosPerfil({ nome, avatarUri });
    }
    return res;
  };

  const adicionarBrasas = (quantidade, motivo) => {
    setBrasas(b => b + quantidade);
    adicionarRegistro(quantidade, motivo);
  };

  const adicionarExp = (quantidade) => setExp(e => e + quantidade);

  const alternarFavorito = (id) => {
    setFavoritos(lista =>
      lista.includes(id) ? lista.filter(f => f !== id) : [...lista, id]
    );
  };

  const adicionarItensCompra = (nomes) => {
    setItensCompra(lista => {
      const existentes = new Set(lista.map(i => i.nome.toLowerCase()));
      const novos = [];
      for (const bruto of nomes) {
        const nome = String(bruto).trim();
        if (!nome || existentes.has(nome.toLowerCase())) continue;
        existentes.add(nome.toLowerCase());
        novos.push({ id: novoId(), nome, comprado: false });
      }
      return novos.length ? [...lista, ...novos] : lista;
    });
  };

  const adicionarItemCompra = (nome) => adicionarItensCompra([nome]);

  const alternarItemCompra = (id) => {
    setItensCompra(lista =>
      lista.map(i => (i.id === id ? { ...i, comprado: !i.comprado } : i))
    );
  };

  const removerItemCompra = (id) => {
    setItensCompra(lista => lista.filter(i => i.id !== id));
  };

  const limparComprados = () => {
    setItensCompra(lista => lista.filter(i => !i.comprado));
  };

  const gastarBrasas = (quantidade, motivo) => {
    if (quantidade <= 0) return true;
    if (brasas < quantidade) return false;
    setBrasas(b => b - quantidade);
    adicionarRegistro(-quantidade, motivo);
    return true;
  };

  const registrarPrato = (receitaId, estrelas) => {
    if (!receitaId) return;
    setCozinha(c => {
      const anterior = c.pratos[receitaId] || { vezes: 0, estrelas: 0 };
      return {
        ...c,
        pratos: {
          ...c.pratos,
          [receitaId]: {
            vezes: anterior.vezes + 1,
            estrelas: Math.max(anterior.estrelas || 0, estrelas || 0),
            ultima: new Date().toISOString()
          }
        }
      };
    });
  };

  const registrarPratoReal = (receitaId, uri) => {
    if (!receitaId || !uri) return;
    setCozinha(c => ({
      ...c,
      fotos: [{ id: novoId(), receitaId, uri, data: new Date().toISOString() }, ...c.fotos].slice(0, LIMITE_FOTOS),
      pratos: {
        ...c.pratos,
        [receitaId]: {
          vezes: c.pratos[receitaId]?.vezes || 1,
          estrelas: c.pratos[receitaId]?.estrelas || 0,
          ultima: new Date().toISOString()
        }
      }
    }));
  };

  const comprarDecoracao = (item) => {
    if (!item?.id || cozinha.decoracao?.[item.id]) return false;
    if (!gastarBrasas(item.preco, `Decoração: ${item.nome}`)) return false;
    setCozinha(c => ({ ...c, decoracao: { ...c.decoracao, [item.id]: true } }));
    return true;
  };

  const resetarApp = async () => {
    await limparTudo();
    onboardingConcluidoRef.current = false;
    setOnboardingConcluido(false);
    setPerfilCompleto(false);
    setDadosPerfil({ nome: '', avatarUri: null });
    setMentorEscolhido(null);
    setBrasas(0);
    setExp(0);
    setNivel(1);
    setHistorico([]);
    setFavoritos([]);
    setItensCompra([]);
    ultimoAcessoRef.current = null;
    setUltimoAcesso(null);
    setStreak(0);
    setCozinha(cozinhaVazia);
  };

  return (
    <Contexto.Provider value={{
      carregando, onboardingConcluido, perfilCompleto,
      dadosPerfil,
      setOnboardingConcluido,
      mentorEscolhido, setMentorEscolhido, escolherMentor,
      salvarPerfilCompleto,
      brasas, exp, nivel, historico, favoritos, itensCompra, streak, ultimoAcesso, cozinha,
      registrarAcessoDiario, adicionarBrasas, adicionarExp, gastarBrasas,
      registrarPrato, registrarPratoReal, comprarDecoracao,
      alternarFavorito,
      adicionarItemCompra, adicionarItensCompra, alternarItemCompra,
      removerItemCompra, limparComprados,
      resetarApp
    }}>
      {children}
    </Contexto.Provider>
  );
}

export const useApp = () => useContext(Contexto);
