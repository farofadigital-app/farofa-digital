import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { Canvas, useFrame, useThree } from '@react-three/fiber/native';
import * as THREE from 'three';
import {
  ALTURA_BANCADA,
  CENTRO_PANELA,
  CORES_MATERIAIS,
  formaDoIngrediente,
  posicoesBancada
} from './objetos';

// Cena 3D da cozinha. Tudo e geometria simples (caixas, cilindros, esferas e
// toros) com materiais sem textura: o pacote viaja dentro do bundle, funciona
// offline e desenha bem em aparelho modesto. A interacao nao depende do
// sistema de eventos do R3F: o componente pai manda coordenadas de toque e a
// cena devolve o objeto atingido por raycast, o que e previsivel no Android.


function FormaIngrediente({ tipo, cor }) {
  switch (tipo) {
    case 'peixe':
      return (
        <group rotation={[0, 0, 0.2]}>
          <mesh>
            <coneGeometry args={[0.16, 0.42, 7]} />
            <meshStandardMaterial color={cor} roughness={0.6} />
          </mesh>
        </group>
      );
    case 'carne':
      return (
        <mesh>
          <boxGeometry args={[0.3, 0.16, 0.24]} />
          <meshStandardMaterial color={cor} roughness={0.75} />
        </mesh>
      );
    case 'queijo':
      return (
        <mesh rotation={[0, 0.4, 0]}>
          <boxGeometry args={[0.28, 0.14, 0.2]} />
          <meshStandardMaterial color={cor} roughness={0.5} />
        </mesh>
      );
    case 'ovo':
      return (
        <mesh scale={[1, 1.25, 1]}>
          <sphereGeometry args={[0.15, 10, 10]} />
          <meshStandardMaterial color={cor} roughness={0.35} />
        </mesh>
      );
    case 'liquido':
    case 'garrafa':
      return (
        <group>
          <mesh>
            <cylinderGeometry args={[0.11, 0.11, 0.34, 8]} />
            <meshStandardMaterial color={cor} roughness={0.25} metalness={0.1} />
          </mesh>
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.05, 0.06, 0.08, 8]} />
            <meshStandardMaterial color="#d7dee5" roughness={0.3} />
          </mesh>
        </group>
      );
    case 'grao':
      return (
        <mesh>
          <cylinderGeometry args={[0.16, 0.13, 0.2, 9]} />
          <meshStandardMaterial color={cor} roughness={0.9} />
        </mesh>
      );
    case 'fruto':
      return (
        <mesh scale={[1, 0.85, 1]}>
          <sphereGeometry args={[0.16, 10, 9]} />
          <meshStandardMaterial color={cor} roughness={0.45} />
        </mesh>
      );
    case 'bulbo':
      return (
        <group>
          <mesh scale={[1, 1.15, 1]}>
            <sphereGeometry args={[0.14, 9, 9]} />
            <meshStandardMaterial color={cor} roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.2, 0]}>
            <coneGeometry args={[0.05, 0.1, 5]} />
            <meshStandardMaterial color="#7fa35a" roughness={0.8} />
          </mesh>
        </group>
      );
    case 'raiz':
      return (
        <mesh rotation={[0, 0, 1.2]}>
          <coneGeometry args={[0.1, 0.4, 7]} />
          <meshStandardMaterial color={cor} roughness={0.8} />
        </mesh>
      );
    case 'fruta':
      return (
        <mesh>
          <sphereGeometry args={[0.17, 10, 9]} />
          <meshStandardMaterial color={cor} roughness={0.4} />
        </mesh>
      );
    case 'oleo':
      return (
        <mesh>
          <cylinderGeometry args={[0.09, 0.09, 0.3, 9]} />
          <meshStandardMaterial color={cor} roughness={0.3} metalness={0.15} />
        </mesh>
      );
    case 'tempero':
      return (
        <group>
          <mesh>
            <cylinderGeometry args={[0.09, 0.1, 0.18, 8]} />
            <meshStandardMaterial color="#e8e8e8" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.06, 0.06, 0.06, 8]} />
            <meshStandardMaterial color={cor} roughness={0.6} />
          </mesh>
        </group>
      );
    default:
      return (
        <mesh>
          <dodecahedronGeometry args={[0.16, 0]} />
          <meshStandardMaterial color={cor} roughness={0.6} />
        </mesh>
      );
  }
}

function Ingrediente({ item, posicao, estado, registro }) {
  const grupo = useRef();
  const alvo = useRef();
  const forma = useMemo(() => formaDoIngrediente(item.nome), [item.nome]);

  useEffect(() => {
    const no = grupo.current;
    const area = alvo.current;
    if (!no || !area) return undefined;
    no.userData.ingredienteId = item.id;
    no.userData.item = item;
    area.userData.ingredienteId = item.id;
    area.userData.item = item;
    registro.current.set(item.id, { grupo, alvo, item, casa: posicao });
    return () => {
      registro.current.delete(item.id);
    };
  }, [item, posicao, registro]);

  const cor = estado === 'certo' ? '#10b981' : estado === 'errado' ? '#ef4444' : forma.cor;

  return (
    <group ref={grupo} position={posicao} visible={estado !== 'certo'} name={`ingrediente-${item.id}`}>
      <FormaIngrediente tipo={forma.tipo} cor={cor} />
      {estado === 'errado' ? (
        <mesh position={[0, 0.34, 0]} rotation={[0, 0, Math.PI / 4]}>
          <boxGeometry args={[0.3, 0.05, 0.05]} />
          <meshStandardMaterial color="#ef4444" emissive="#7f1d1d" emissiveIntensity={0.6} />
        </mesh>
      ) : null}
      {/* Alvo invisivel maior: facilita acertar o ingrediente com o dedo */}
      <mesh ref={alvo} position={[0, 0.1, 0]} visible={false}>
        <sphereGeometry args={[0.3, 6, 6]} />
      </mesh>
    </group>
  );
}

function Panela({ posicao = CENTRO_PANELA, intensidade = 0, fumaca = true, intensidadeRef }) {
  const luz = useRef();
  const vaporRef = useRef();
  useFrame((state) => {
    const intensidadeAtual = intensidadeRef ? intensidadeRef.current || 0 : intensidade;
    if (luz.current) luz.current.intensity = intensidadeAtual * 1.4;
    if (!vaporRef.current) return;
    const t = state.clock.getElapsedTime();
    vaporRef.current.children.forEach((filho, indice) => {
      const ciclo = (t * 0.5 + indice * 0.33) % 1;
      filho.position.set(Math.sin((t + indice) * 1.3) * 0.06, 0.55 + ciclo * 0.5, 0);
      const material = filho.material;
      if (material) material.opacity = (1 - ciclo) * 0.3 * (fumaca ? 1 : 0.4);
      filho.scale.setScalar(0.7 + ciclo * 0.7);
    });
  });

  return (
    <group position={posicao}>
      <mesh position={[0, 0.26, 0]}>
        <cylinderGeometry args={[0.56, 0.5, 0.5, 18, 1, true]} />
        <meshStandardMaterial color={CORES_MATERIAIS.panela} roughness={0.35} metalness={0.55} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.5, 18]} />
        <meshStandardMaterial color={CORES_MATERIAIS.panelaInterna} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.52, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.55, 0.035, 6, 22]} />
        <meshStandardMaterial color={CORES_MATERIAIS.metal} roughness={0.3} metalness={0.7} />
      </mesh>
      {[-1, 1].map((lado) => (
        <mesh key={lado} position={[lado * 0.62, 0.34, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.11, 0.03, 5, 10, Math.PI]} />
          <meshStandardMaterial color={CORES_MATERIAIS.metalEscuro} roughness={0.5} metalness={0.5} />
        </mesh>
      ))}
      <pointLight ref={luz} position={[0, -0.3, 0]} intensity={0} distance={1.9} color="#ff8a3d" />
      <group ref={vaporRef}>
        {[0, 1, 2].map((indice) => (
          <mesh key={indice} position={[0, 0.6 + indice * 0.15, 0]}>
            <sphereGeometry args={[0.1, 6, 6]} />
            <meshStandardMaterial color="#f8fafc" transparent opacity={0.25} depthWrite={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Fogao({ posicao = [1.4, ALTURA_BANCADA, -0.35], forno = false, intensidade = 0, intensidadeRef }) {
  const grupoChamas = useRef();
  const portaForno = useRef();
  const chamasRef = useRef();
  useFrame((state) => {
    const intensidadeAtual = intensidadeRef ? intensidadeRef.current || 0 : intensidade;
    if (grupoChamas.current) {
      grupoChamas.current.visible = intensidadeAtual > 0.02;
      const base = Math.max(0.05, intensidadeAtual);
      grupoChamas.current.scale.set(1, base * 2.2, 1);
    }
    if (portaForno.current) {
      const material = portaForno.current.material;
      if (material) {
        material.emissiveIntensity = intensidadeAtual * 1.5;
        material.color.set(intensidadeAtual > 0.02 ? '#f59e0b' : '#111827');
      }
    }
    if (!chamasRef.current) return;
    const t = state.clock.getElapsedTime();
    chamasRef.current.children.forEach((chama, indice) => {
      const pulso = 0.8 + Math.sin(t * 8 + indice * 2.1) * 0.2;
      chama.scale.set(1, pulso, 1);
    });
  });

  const alturaChama = 0.42;

  return (
    <group position={posicao}>
      <mesh position={[0, 0.06, 0]}>
        <boxGeometry args={[1.5, 0.12, 1.5]} />
        <meshStandardMaterial color="#1f2937" roughness={0.6} metalness={0.3} />
      </mesh>
      {[[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]].map(([x, z], indice) => (
        <mesh key={indice} position={[x, 0.125, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.16, 0.025, 5, 12]} />
          <meshStandardMaterial color={CORES_MATERIAIS.metalEscuro} roughness={0.4} metalness={0.6} />
        </mesh>
      ))}
      <group ref={grupoChamas} visible={false}>
        <group ref={chamasRef} position={[0, 0.14, 0]}>
          {[0, 1, 2, 3, 4, 5].map((indice) => {
            const angulo = (indice / 6) * Math.PI * 2;
            return (
              <mesh key={indice} position={[Math.cos(angulo) * 0.36, alturaChama / 2, Math.sin(angulo) * 0.36]}>
                <coneGeometry args={[0.07, alturaChama, 6]} />
                <meshBasicMaterial color={indice % 2 ? CORES_MATERIAIS.fogo : CORES_MATERIAIS.fogoQuente} transparent opacity={0.8} depthWrite={false} />
              </mesh>
            );
          })}
        </group>
      </group>
      {forno ? (
        <group position={[0, 0.45, 0.76]}>
          <mesh>
            <boxGeometry args={[1.1, 0.62, 0.06]} />
            <meshStandardMaterial color="#374151" roughness={0.5} metalness={0.4} />
          </mesh>
          <mesh ref={portaForno} position={[0, 0, 0.04]}>
            <boxGeometry args={[0.9, 0.44, 0.02]} />
            <meshStandardMaterial color="#111827" emissive="#f97316" emissiveIntensity={0} />
          </mesh>
        </group>
      ) : null}
    </group>
  );
}

function Tabua({ posicao = [0.12, ALTURA_BANCADA, 0.05], cortes = 0 }) {
  return (
    <group position={posicao}>
      <mesh position={[0, 0.05, 0]}>
        <boxGeometry args={[1.0, 0.08, 0.72]} />
        <meshStandardMaterial color={CORES_MATERIAIS.tabua} roughness={0.85} />
      </mesh>
      {[0, 1, 2].map((indice) => (
        <mesh key={indice} position={[-0.28 + indice * 0.26, 0.096, 0]}>
          <boxGeometry args={[0.03, 0.006, 0.62]} />
          <meshStandardMaterial color={indice < cortes ? '#6b3f1d' : '#a97b45'} roughness={0.9} />
        </mesh>
      ))}
      <mesh position={[0, 0.15, 0]} visible={cortes < 4}>
        <boxGeometry args={[0.42, 0.14, 0.42]} />
        <meshStandardMaterial color="#e6d3b3" roughness={0.8} />
      </mesh>
    </group>
  );
}

function Faca({ deslocamento = 0, interacaoRef }) {
  const grupo = useRef();
  useFrame(() => {
    if (grupo.current && interacaoRef) grupo.current.position.x = 0.12 + (interacaoRef.current.faca || 0);
  });
  return (
    <group ref={grupo} position={[0.12 + deslocamento, ALTURA_BANCADA + 0.2, 0.05]} rotation={[0, 0, 0.15]}>
      <mesh position={[0, 0.05, 0]}>
        <boxGeometry args={[0.62, 0.02, 0.1]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.25} metalness={0.85} />
      </mesh>
      <mesh position={[0.4, 0.05, 0]}>
        <boxGeometry args={[0.22, 0.05, 0.07]} />
        <meshStandardMaterial color="#3f2a17" roughness={0.8} />
      </mesh>
    </group>
  );
}

function Colher({ angulo = 0, interacaoRef }) {
  const rotacao = useRef();
  useFrame(() => {
    if (rotacao.current && interacaoRef) rotacao.current.rotation.y = interacaoRef.current.angulo || 0;
  });
  return (
    <group position={[CENTRO_PANELA[0], ALTURA_BANCADA + 0.58, CENTRO_PANELA[2]]} rotation={[0, 0, 0.55]}>
      <group ref={rotacao} rotation={[0, angulo, 0]}>
        <mesh position={[0.34, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.025, 0.03, 0.72, 7]} />
          <meshStandardMaterial color="#b07a45" roughness={0.8} />
        </mesh>
        <mesh position={[0.7, -0.02, 0]}>
          <boxGeometry args={[0.16, 0.03, 0.12]} />
          <meshStandardMaterial color="#b07a45" roughness={0.8} />
        </mesh>
      </group>
    </group>
  );
}

function Cozinha() {
  const largura = 4.9;
  const profundidade = 3.6;
  return (
    <group>
      <mesh position={[0, ALTURA_BANCADA - 0.09, 0]}>
        <boxGeometry args={[largura, 0.18, profundidade]} />
        <meshStandardMaterial color={CORES_MATERIAIS.madeira} roughness={0.85} />
      </mesh>
      <mesh position={[0, ALTURA_BANCADA - 0.2, 0]}>
        <boxGeometry args={[largura - 0.2, 0.06, profundidade - 0.2]} />
        <meshStandardMaterial color={CORES_MATERIAIS.madeiraEscura} roughness={0.9} />
      </mesh>
      {[[-largura / 2 + 0.25, -profundidade / 2 + 0.25], [largura / 2 - 0.25, -profundidade / 2 + 0.25], [-largura / 2 + 0.25, profundidade / 2 - 0.25], [largura / 2 - 0.25, profundidade / 2 - 0.25]].map(([x, z], indice) => (
        <mesh key={indice} position={[x, ALTURA_BANCADA / 2 - 0.1, z]}>
          <boxGeometry args={[0.16, ALTURA_BANCADA - 0.2, 0.16]} />
          <meshStandardMaterial color={CORES_MATERIAIS.madeiraEscura} roughness={0.9} />
        </mesh>
      ))}
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial color={CORES_MATERIAIS.chao} roughness={1} />
      </mesh>
      <mesh position={[0, 3, -3.4]}>
        <planeGeometry args={[16, 7]} />
        <meshStandardMaterial color={CORES_MATERIAIS.parede} roughness={1} />
      </mesh>
    </group>
  );
}

function Estrela3D({ posicao, ativa, escala }) {
  return (
    <group position={posicao} scale={escala}>
      <mesh>
        <octahedronGeometry args={[0.16, 0]} />
        <meshStandardMaterial
          color={ativa ? '#fbbf24' : '#475569'}
          emissive={ativa ? '#f59e0b' : '#000000'}
          emissiveIntensity={ativa ? 0.9 : 0}
          metalness={0.4}
          roughness={0.3}
        />
      </mesh>
    </group>
  );
}

function GeradorDeFps({ ativo, aoMedir }) {
  const inicio = useRef(null);
  const quadros = useRef(0);

  useFrame((state) => {
    if (!ativo) return;
    if (inicio.current == null) inicio.current = state.clock.getElapsedTime();
    quadros.current += 1;
    const decorrido = state.clock.getElapsedTime() - inicio.current;
    if (decorrido >= 3) {
      const fps = quadros.current / decorrido;
      quadros.current = 0;
      inicio.current = state.clock.getElapsedTime();
      aoMedir(fps);
    }
  });
  return null;
}

// API imperativa: converte toque em raio, devolve o ingrediente atingido,
// move o item arrastado no plano da bancada, decide a soltura sobre a panela
// e projeta o centro da panela para a tela (usado pelos gestos de mexer).
const ApiToque = forwardRef(function ApiToque({ registro, aoSoltar }, ref) {
  const { camera, size } = useThree();
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const ndc = useMemo(() => new THREE.Vector2(), []);
  const plano = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), -(ALTURA_BANCADA + 0.18)), []);
  const ponto = useMemo(() => new THREE.Vector3(), []);
  const arrastando = useRef(null);
  const casaOriginal = useRef(null);

  const paraNdc = useCallback((x, y) => {
    const largura = size.width || 1;
    const altura = size.height || 1;
    ndc.set((x / largura) * 2 - 1, -(y / altura) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
  }, [camera, ndc, raycaster, size.height, size.width]);

  const alvos = useCallback(() => {
    const lista = [];
    registro.current.forEach((entrada) => {
      if (entrada.alvo?.current) lista.push(entrada.alvo.current);
    });
    return lista;
  }, [registro]);

  useImperativeHandle(ref, () => ({
    pegar(x, y) {
      paraNdc(x, y);
      const acertos = raycaster.intersectObjects(alvos(), false);
      if (!acertos.length) return null;
      let grupo = acertos[0].object;
      while (grupo && !grupo.userData?.ingredienteId) grupo = grupo.parent;
      if (!grupo) return null;
      arrastando.current = grupo.userData.ingredienteId;
      casaOriginal.current = grupo.position.clone();
      return { id: grupo.userData.ingredienteId, item: grupo.userData.item };
    },
    mover(x, y) {
      if (!arrastando.current) return null;
      paraNdc(x, y);
      if (!raycaster.ray.intersectPlane(plano, ponto)) return null;
      const entrada = registro.current.get(arrastando.current);
      if (!entrada?.grupo?.current) return null;
      const grupo = entrada.grupo.current;
      const xFinal = Math.max(-2.35, Math.min(2.35, ponto.x));
      const zFinal = Math.max(-1.2, Math.min(1.75, ponto.z));
      grupo.position.set(xFinal, ALTURA_BANCADA + 0.22, zFinal);
      return { x: xFinal, z: zFinal, sobrePanela: Math.hypot(xFinal - CENTRO_PANELA[0], zFinal - CENTRO_PANELA[2]) < 0.8 };
    },
    soltar() {
      const id = arrastando.current;
      arrastando.current = null;
      if (!id) return null;
      const entrada = registro.current.get(id);
      if (!entrada?.grupo?.current) return null;
      const grupo = entrada.grupo.current;
      const pertoDaPanela = Math.hypot(grupo.position.x - CENTRO_PANELA[0], grupo.position.z - CENTRO_PANELA[2]) < 0.8;
      if (!pertoDaPanela && casaOriginal.current) {
        grupo.position.copy(casaOriginal.current);
      }
      casaOriginal.current = null;
      if (aoSoltar) aoSoltar(entrada.item, pertoDaPanela);
      return { item: entrada.item, pertoDaPanela };
    },
    cancelar() {
      const id = arrastando.current;
      arrastando.current = null;
      if (!id) return;
      const entrada = registro.current.get(id);
      if (entrada?.grupo?.current && casaOriginal.current) {
        entrada.grupo.current.position.copy(casaOriginal.current);
      }
      casaOriginal.current = null;
    },
    tocar(x, y) {
      paraNdc(x, y);
      const acertos = raycaster.intersectObjects(alvos(), false);
      if (!acertos.length) return null;
      let grupo = acertos[0].object;
      while (grupo && !grupo.userData?.ingredienteId) grupo = grupo.parent;
      return grupo ? { id: grupo.userData.ingredienteId, item: grupo.userData.item } : null;
    },
    projetarPanela() {
      const vetor = new THREE.Vector3(CENTRO_PANELA[0], ALTURA_BANCADA + 0.5, CENTRO_PANELA[2]).project(camera);
      const largura = size.width || 1;
      const altura = size.height || 1;
      return { x: ((vetor.x + 1) / 2) * largura, y: ((1 - vetor.y) / 2) * altura };
    }
  }), [alvos, aoSoltar, camera, paraNdc, plano, ponto, raycaster, registro, size.height, size.width]);

  return null;
});

export default function Cena3D({
  modo = 'bancada',
  ingredientes = [],
  estados = {},
  aoSoltar,
  cortes = 0,
  deslocamentoFaca = 0,
  anguloColher = 0,
  interacaoRef = null,
  intensidadeFogo = 0,
  fogoRef = null,
  forno = false,
  premio = null,
  qualidade,
  aoMedirFps,
  aoPronto,
  apiRef
}) {
  const registro = useRef(new Map());
  const api = useRef(null);

  useEffect(() => {
    if (apiRef) apiRef.current = api.current;
  });

  const posicoes = useMemo(() => posicoesBancada(ingredientes.length), [ingredientes.length]);

  return (
    <Canvas
      style={styles.canvas}
      dpr={qualidade?.dpr || 1.1}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      camera={{ position: [0, 2.5, 4.4], fov: 42, near: 0.1, far: 40 }}
      onCreated={({ gl, camera }) => {
        try {
          gl.setClearColor('#140f0b', 1);
          camera.lookAt(0, 0.85, 0.2);
          camera.updateProjectionMatrix();
        } catch (erro) {
          // Alguns drivers recusam; o fundo da cena ja cobre a tela
        }
        if (onPronto) onPronto();
      }}
    >
      <color attach="background" args={['#140f0b']} />
      <fog attach="fog" args={['#140f0b', 6.5, 12]} />
      <ambientLight intensity={0.7} color="#ffe9cf" />
      <directionalLight position={[3, 5, 4]} intensity={1.05} color="#fff3e0" />
      <directionalLight position={[-4, 3, -2]} intensity={0.35} color="#cfe0ff" />

      <Cozinha />
      <Panela intensidade={intensidadeFogo} intensidadeRef={fogoRef} fumaca={qualidade?.fumaca !== false} />
      <Fogao forno={forno} intensidade={intensidadeFogo} intensidadeRef={fogoRef} />

      {modo === 'bancada'
        ? ingredientes.map((item, indice) => (
            <Ingrediente
              key={item.id}
              item={item}
              posicao={posicoes[indice] || [0, ALTURA_BANCADA, 1]}
              estado={estados[item.id]}
              registro={registro}
            />
          ))
        : null}

      {modo === 'corte' ? (
        <>
          <Tabua cortes={cortes} />
          <Faca deslocamento={deslocamentoFaca} interacaoRef={interacaoRef} />
        </>
      ) : null}

      {modo === 'mexer' ? <Colher angulo={anguloColher} interacaoRef={interacaoRef} /> : null}

      {premio ? (
        <group position={[0, ALTURA_BANCADA + 0.95, 0.15]}>
          {[0, 1, 2].map((indice) => (
            <Estrela3D
              key={indice}
              posicao={[(indice - 1) * 0.55, indice === 1 ? 0.2 : 0, 0]}
              ativa={indice < premio.estrelas}
              escala={indice === 1 ? 1.35 : 1}
            />
          ))}
        </group>
      ) : null}

      <GeradorDeFps ativo={Boolean(aoMedirFps)} aoMedir={aoMedirFps} />
      <ApiToque ref={api} registro={registro} aoSoltar={aoSoltar} />
    </Canvas>
  );
}

const styles = StyleSheet.create({
  canvas: { flex: 1 }
});
