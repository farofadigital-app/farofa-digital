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

// Cena 2.5D da Minicozinha: um diorama 3D visto por uma camera isometrica
// fixa (ortografica), sem rotacao livre. Da o volume sem a distorcao da
// perspectiva num celular e mantem o custo baixo: geometria simples, sem
// texturas e sem sombras.
//
// A interacao nao depende do sistema de eventos do R3F: o componente pai
// manda coordenadas de toque e a cena devolve o objeto atingido por raycast,
// o que e previsivel tanto no Android quanto no teste no navegador.

export const CAMERA_ISO = {
  position: [7.6, 7.6, 7.6],
  zoom: 54,
  near: -80,
  far: 260
};

const ALVO_CAMERA = [0.1, 0.88, 0.3];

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
      <group scale={1.55}>
        <FormaIngrediente tipo={forma.tipo} cor={cor} />
      </group>
      {estado === 'errado' ? (
        <mesh position={[0, 0.42, 0]} rotation={[0, 0, Math.PI / 4]}>
          <boxGeometry args={[0.3, 0.05, 0.05]} />
          <meshStandardMaterial color="#ef4444" emissive="#7f1d1d" emissiveIntensity={0.6} />
        </mesh>
      ) : null}
      {/* Sombra de contato: assenta o objeto na bandeja */}
      <mesh position={[0, -0.205, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.26, 16]} />
        <meshBasicMaterial color="#2a1a10" transparent opacity={0.55} depthWrite={false} />
      </mesh>
      {/* Alvo invisivel maior: facilita acertar o ingrediente com o dedo */}
      <mesh ref={alvo} position={[0, 0.14, 0]} visible={false}>
        <sphereGeometry args={[0.36, 6, 6]} />
      </mesh>
    </group>
  );
}

function Panela({ posicao = CENTRO_PANELA, intensidade = 0, fumaca = true, intensidadeRef, ferro = false }) {
  const luz = useRef();
  const vaporRef = useRef();

  useFrame((state) => {
    const intensidadeAtual = intensidadeRef ? intensidadeRef.current || 0 : intensidade;
    if (luz.current) luz.current.intensity = intensidadeAtual * 1.4;
    if (!vaporRef.current) return;
    const t = state.clock.getElapsedTime();
    vaporRef.current.children.forEach((filho, indice) => {
      const ciclo = (t * 0.5 + indice * 0.33) % 1;
      filho.position.set(Math.sin((t + indice) * 1.3) * 0.06, 0.58 + ciclo * 0.5, 0);
      const material = filho.material;
      if (material) material.opacity = (1 - ciclo) * 0.3 * (fumaca ? 1 : 0.4);
      filho.scale.setScalar(0.7 + ciclo * 0.7);
    });
  });

  return (
    <group position={posicao}>
      <mesh position={[0, -0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.7, 20]} />
        <meshBasicMaterial color="#2a1a10" transparent opacity={0.5} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.66, 0.58, 0.58, 18, 1, true]} />
        <meshStandardMaterial color={ferro ? '#3d3d3d' : CORES_MATERIAIS.panela} roughness={ferro ? 0.55 : 0.32} metalness={ferro ? 0.35 : 0.6} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.58, 18]} />
        <meshStandardMaterial color={CORES_MATERIAIS.panelaInterna} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.47, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.55, 20]} />
        <meshStandardMaterial color="#8a3b22" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.65, 0.04, 6, 22]} />
        <meshStandardMaterial color={CORES_MATERIAIS.metal} roughness={0.28} metalness={0.75} />
      </mesh>
      {[-1, 1].map((lado) => (
        <mesh key={lado} position={[lado * 0.72, 0.38, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.12, 0.032, 5, 10, Math.PI]} />
          <meshStandardMaterial color={CORES_MATERIAIS.metalEscuro} roughness={0.5} metalness={0.5} />
        </mesh>
      ))}
      <pointLight ref={luz} position={[0, -0.3, 0]} intensity={0} distance={1.9} color="#ff8a3d" />
      <group ref={vaporRef}>
        {[0, 1, 2].map((indice) => (
          <mesh key={indice} position={[0, 0.6 + indice * 0.15, 0]}>
            <sphereGeometry args={[0.1, 6, 6]} />
            <meshStandardMaterial color="#f8fafc" transparent opacity={0.24} depthWrite={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Fogao({ posicao = [1.45, ALTURA_BANCADA, -0.55], forno = false, intensidade = 0, intensidadeRef }) {
  const grupoChamas = useRef();
  const luzChama = useRef();
  const chamasRef = useRef();
  const portaForno = useRef();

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
    if (luzChama.current) luzChama.current.intensity = intensidadeAtual * 1.1;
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
      <mesh position={[0, 0.07, 0]}>
        <boxGeometry args={[1.5, 0.14, 1.5]} />
        <meshStandardMaterial color="#1f2937" roughness={0.6} metalness={0.3} />
      </mesh>
      {[[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]].map(([x, z], indice) => (
        <mesh key={indice} position={[x, 0.15, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.16, 0.025, 5, 12]} />
          <meshStandardMaterial color={CORES_MATERIAIS.metalEscuro} roughness={0.4} metalness={0.6} />
        </mesh>
      ))}
      <pointLight ref={luzChama} position={[0, 0.5, 0]} intensity={0} distance={2} color="#ff9a4d" />
      <group ref={grupoChamas} visible={false}>
        <group ref={chamasRef} position={[0, 0.17, 0]}>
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
        <group position={[0, 0.46, 0.77]}>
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

function Forno({ posicao = [1.45, ALTURA_BANCADA, -0.5], intensidadeRef }) {
  const porta = useRef();
  const luz = useRef();
  useFrame(() => {
    const intensidade = (intensidadeRef && intensidadeRef.current) || 0;
    if (porta.current?.material) porta.current.material.emissiveIntensity = 0.1 + intensidade * 2.8;
    if (luz.current) luz.current.intensity = intensidade * 1.1;
  });
  return (
    <group position={posicao}>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[1.25, 0.9, 0.95]} />
        <meshStandardMaterial color="#2b3340" roughness={0.5} metalness={0.45} />
      </mesh>
      <mesh position={[0, 0.45, 0.5]}>
        <boxGeometry args={[1.04, 0.68, 0.06]} />
        <meshStandardMaterial color="#0f1720" roughness={0.3} metalness={0.35} />
      </mesh>
      <mesh ref={porta} position={[0, 0.43, 0.55]}>
        <planeGeometry args={[0.94, 0.58]} />
        <meshStandardMaterial color="#1a0f08" emissive="#f97316" emissiveIntensity={0.12} />
      </mesh>
      <mesh position={[0, 0.79, 0.57]}>
        <boxGeometry args={[0.7, 0.07, 0.08]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
      </mesh>
      <pointLight ref={luz} position={[0, 0.45, 0.95]} intensity={0} distance={2.2} color="#ff8a3d" />
    </group>
  );
}

function Tabua({ posicao = [-0.25, ALTURA_BANCADA, -0.1], cortes = 0, escala = 1 }) {
  return (
    <group position={posicao} scale={escala}>
      <mesh position={[0, 0.05, 0]}>
        <boxGeometry args={[1.15, 0.09, 0.78]} />
        <meshStandardMaterial color={CORES_MATERIAIS.tabua} roughness={0.85} />
      </mesh>
      {[0, 1, 2].map((indice) => (
        <mesh key={indice} position={[-0.28 + indice * 0.26, 0.098, 0]}>
          <boxGeometry args={[0.03, 0.006, 0.64]} />
          <meshStandardMaterial color={indice < cortes ? '#6b3f1d' : '#a97b45'} roughness={0.9} />
        </mesh>
      ))}
      <mesh position={[0, 0.16, 0]} visible={cortes < 4}>
        <boxGeometry args={[0.44, 0.15, 0.44]} />
        <meshStandardMaterial color="#e6d3b3" roughness={0.8} />
      </mesh>
    </group>
  );
}

function Faca({ deslocamento = 0, interacaoRef }) {
  const grupo = useRef();
  useFrame(() => {
    if (grupo.current && interacaoRef) grupo.current.position.x = -0.5 + (interacaoRef.current.faca || 0);
  });
  return (
    <group ref={grupo} position={[-0.5 + deslocamento, 0.86, 2.1]} rotation={[0, 0, 0.12]}>
      <mesh position={[0, 0.05, 0]}>
        <boxGeometry args={[0.78, 0.035, 0.15]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.18} metalness={0.9} />
      </mesh>
      <mesh position={[0.47, 0.05, 0]}>
        <boxGeometry args={[0.3, 0.08, 0.1]} />
        <meshStandardMaterial color="#5b3a20" roughness={0.75} />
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
    <group position={[CENTRO_PANELA[0], ALTURA_BANCADA + 0.46, CENTRO_PANELA[2]]} rotation={[0, 0, 0.42]}>
      <group ref={rotacao} rotation={[0, angulo, 0]}>
        <mesh position={[0.4, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.035, 0.042, 0.92, 8]} />
          <meshStandardMaterial color="#c08a4f" roughness={0.75} />
        </mesh>
        <mesh position={[0.84, -0.03, 0]}>
          <boxGeometry args={[0.22, 0.04, 0.17]} />
          <meshStandardMaterial color="#c08a4f" roughness={0.75} />
        </mesh>
      </group>
    </group>
  );
}

function Decoracao({ itens = {} }) {
  return (
    <group>
      {itens.planta ? (
        <group position={[-2.3, ALTURA_BANCADA, 0.15]} scale={1.25}>
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.16, 0.12, 0.28, 10]} />
            <meshStandardMaterial color="#b5654a" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.34, 0]}>
            <sphereGeometry args={[0.15, 8, 8]} />
            <meshStandardMaterial color="#4f8a4a" roughness={0.85} />
          </mesh>
          <mesh position={[0.1, 0.44, 0.03]} rotation={[0, 0, -0.5]}>
            <coneGeometry args={[0.07, 0.2, 6]} />
            <meshStandardMaterial color="#5da356" roughness={0.85} />
          </mesh>
          <mesh position={[-0.1, 0.42, -0.04]} rotation={[0, 0, 0.6]}>
            <coneGeometry args={[0.06, 0.18, 6]} />
            <meshStandardMaterial color="#69b062" roughness={0.85} />
          </mesh>
        </group>
      ) : null}

      {itens.pano ? (
        <mesh position={[0.55, ALTURA_BANCADA + 0.015, 0.42]} rotation={[0, 0.18, 0]}>
          <boxGeometry args={[0.62, 0.02, 0.4]} />
          <meshStandardMaterial color="#d9d2c5" roughness={0.9} />
        </mesh>
      ) : null}

      {itens.luminaria ? (
        <group position={[1.35, 0.35, -0.45]}>
          <mesh position={[0, 2.3, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 1.0, 6]} />
            <meshStandardMaterial color="#2b2b2b" roughness={0.8} />
          </mesh>
          <mesh position={[0, 1.98, 0]}>
            <cylinderGeometry args={[0.06, 0.46, 0.42, 18, 1, true]} />
            <meshStandardMaterial color="#b9762f" roughness={0.55} metalness={0.3} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 1.78, 0]}>
            <sphereGeometry args={[0.07, 8, 8]} />
            <meshStandardMaterial color="#ffe6b0" emissive="#ffcf7a" emissiveIntensity={1.3} />
          </mesh>
          <pointLight position={[0, 1.7, 0]} intensity={1.3} distance={3.2} color="#ffd9a0" />
        </group>
      ) : null}
    </group>
  );
}

function Cozinha({ mostrarBandeja = true }) {
  const largura = 5.0;
  const pernas = mostrarBandeja
    ? [[-largura / 2 + 0.3, -1.55], [largura / 2 - 0.3, -1.55], [-largura / 2 + 0.3, 2.55], [largura / 2 - 0.3, 2.55]]
    : [[-largura / 2 + 0.3, -1.55], [largura / 2 - 0.3, -1.55], [-largura / 2 + 0.3, 0.5], [largura / 2 - 0.3, 0.5]];
  return (
    <group>
      {/* Tampo principal: panela, fogao e tabua */}
      <mesh position={[0, ALTURA_BANCADA - 0.15, -0.55]}>
        <boxGeometry args={[largura, 0.3, 2.3]} />
        <meshStandardMaterial color={CORES_MATERIAIS.madeira} roughness={0.85} />
      </mesh>
      <mesh position={[0, ALTURA_BANCADA - 0.32, -0.55]}>
        <boxGeometry args={[largura - 0.12, 0.06, 2.18]} />
        <meshStandardMaterial color={CORES_MATERIAIS.madeiraEscura} roughness={0.9} />
      </mesh>
      {/* Bandeja baixa na frente: os ingredientes ficam aqui, maiores na tela */}
      {mostrarBandeja ? (
        <>
          <mesh position={[0, 0.56, 1.95]}>
            <boxGeometry args={[largura, 0.16, 1.75]} />
            <meshStandardMaterial color="#7a4d2b" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.47, 1.95]}>
            <boxGeometry args={[largura - 0.14, 0.06, 1.6]} />
            <meshStandardMaterial color={CORES_MATERIAIS.madeiraEscura} roughness={0.95} />
          </mesh>
        </>
      ) : null}
      {pernas.map(([x, z], indice) => (
        <mesh key={indice} position={[x, 0.42, z]}>
          <boxGeometry args={[0.18, 0.84, 0.18]} />
          <meshStandardMaterial color={CORES_MATERIAIS.madeiraEscura} roughness={0.9} />
        </mesh>
      ))}
      {/* Chao escuro: leitura de palco, sem parede atras */}
      <mesh position={[0, 0.0, 0.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[7, 40]} />
        <meshStandardMaterial color={CORES_MATERIAIS.chao} roughness={1} />
      </mesh>
      <mesh position={[0, 0.01, 0.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[5.2, 5.3, 56]} />
        <meshBasicMaterial color="#332317" />
      </mesh>
    </group>
  );
}

function Estrela3D({ posicao, ativa, escala }) {
  return (
    <group position={posicao} scale={escala}>
      <mesh>
        <octahedronGeometry args={[0.26, 0]} />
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

// Mantem o enquadramento isometrico em qualquer tela: a cena cabe na largura
// e sobra altura para o HUD.
function AjusteCamera() {
  const { camera, size } = useThree();
  useEffect(() => {
    if (!camera) return;
    const larguraTela = size.width || 360;
    const alturaTela = size.height || 400;
    const zoom = Math.min(larguraTela / 7.15, alturaTela / 3.9);
    camera.zoom = Math.max(26, Math.min(140, zoom));
    camera.lookAt(ALVO_CAMERA[0], ALVO_CAMERA[1], ALVO_CAMERA[2]);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  return null;
}

// API imperativa: converte toque em raio, devolve o ingrediente atingido,
// move o item arrastado no plano da bancada, decide a soltura sobre a panela
// e projeta o centro da panela para a tela (usado pelos gestos de mexer).
const ApiToque = forwardRef(function ApiToque({ registro, aoSoltar }, ref) {
  const { camera, size } = useThree();
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const ndc = useMemo(() => new THREE.Vector2(), []);
  const plano = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), -(ALTURA_BANCADA + 0.22)), []);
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
      const xFinal = Math.max(-2.4, Math.min(2.4, ponto.x));
      const zFinal = Math.max(-1.6, Math.min(2.6, ponto.z));
      grupo.position.set(xFinal, ALTURA_BANCADA + 0.26, zFinal);
      return {
        x: xFinal,
        z: zFinal,
        sobrePanela: Math.hypot(xFinal - CENTRO_PANELA[0], zFinal - CENTRO_PANELA[2]) < 0.85
      };
    },
    soltar() {
      const id = arrastando.current;
      arrastando.current = null;
      if (!id) return null;
      const entrada = registro.current.get(id);
      if (!entrada?.grupo?.current) return null;
      const grupo = entrada.grupo.current;
      const pertoDaPanela = Math.hypot(grupo.position.x - CENTRO_PANELA[0], grupo.position.z - CENTRO_PANELA[2]) < 0.85;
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

// Conteudo puro da cena, sem Canvas: o mesmo no app (Canvas nativo) e no
// teste visual no navegador.
export function ConteudoCena({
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
  decoracao = {},
  qualidade,
  aoMedirFps,
  apiRef
}) {
  const registro = useRef(new Map());
  const api = useRef(null);

  useEffect(() => {
    if (apiRef) apiRef.current = api.current;
  });

  const posicoes = useMemo(() => posicoesBancada(ingredientes.length), [ingredientes.length]);

  return (
    <>
      <AjusteCamera />
      <color attach="background" args={['#160f0a']} />
      <ambientLight intensity={0.78} color="#ffe9cf" />
      <directionalLight position={[5, 8, 6]} intensity={1.15} color="#fff3e0" />
      <directionalLight position={[-6, 4, -1]} intensity={0.45} color="#cfe0ff" />
      <directionalLight position={[0, 3, -6]} intensity={0.3} color="#ffd9a8" />

      <Cozinha mostrarBandeja={modo === 'bancada' || modo === 'corte'} />
      <Decoracao itens={decoracao} />
      <Panela intensidade={intensidadeFogo} intensidadeRef={fogoRef} fumaca={qualidade?.fumaca !== false} ferro={Boolean(decoracao?.frigideira)} />
      {forno ? (
        <Forno intensidadeRef={fogoRef} />
      ) : (
        <Fogao intensidade={intensidadeFogo} intensidadeRef={fogoRef} />
      )}

      {modo === 'bancada'
        ? ingredientes.map((item, indice) => (
            <Ingrediente
              key={item.id}
              item={item}
              posicao={posicoes[indice] || [0, ALTURA_BANCADA, 1.6]}
              estado={estados[item.id]}
              registro={registro}
            />
          ))
        : null}

      {modo === 'corte' ? (
        <>
          <Tabua posicao={[-0.5, 0.64, 2.1]} escala={1.7} cortes={cortes} />
          <Faca deslocamento={deslocamentoFaca} interacaoRef={interacaoRef} />
        </>
      ) : null}

      {modo === 'mexer' ? <Colher angulo={anguloColher} interacaoRef={interacaoRef} /> : null}

      {premio ? (
        <group position={[CENTRO_PANELA[0], ALTURA_BANCADA + 1.5, CENTRO_PANELA[2]]}>
          {[0, 1, 2].map((indice) => {
            const deslocamentoHorizontal = (indice - 1) * 0.6;
            return (
              <Estrela3D
                key={indice}
                posicao={[deslocamentoHorizontal, indice === 1 ? 0.22 : 0, -deslocamentoHorizontal]}
                ativa={indice < premio.estrelas}
                escala={indice === 1 ? 1.55 : 1.1}
              />
            );
          })}
        </group>
      ) : null}

      <GeradorDeFps ativo={Boolean(aoMedirFps)} aoMedir={aoMedirFps} />
      <ApiToque ref={api} registro={registro} aoSoltar={aoSoltar} />
    </>
  );
}

export default function Cena3D(props) {
  const { qualidade, aoPronto } = props;
  return (
    <Canvas
      style={styles.canvas}
      dpr={qualidade?.dpr || 1.1}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      orthographic
      camera={CAMERA_ISO}
      onCreated={({ gl, camera }) => {
        try {
          gl.setClearColor('#160f0a', 1);
          camera.lookAt(ALVO_CAMERA[0], ALVO_CAMERA[1], ALVO_CAMERA[2]);
          camera.updateProjectionMatrix();
        } catch (erro) {
          // Alguns drivers recusam; o fundo da cena ja cobre a tela
        }
        if (aoPronto) aoPronto();
      }}
    >
      <ConteudoCena {...props} />
    </Canvas>
  );
}

const styles = StyleSheet.create({
  canvas: { flex: 1 }
});
