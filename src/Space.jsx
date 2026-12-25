import React, { useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { MeshDistortMaterial } from '@react-three/drei';
import * as T from 'three';
import { nodes, edges, path, random } from './topology';
function Signal({ progress }) {
  const ref = useRef(),
    mouse = useRef([0, 0]);
  const stars = useMemo(() => {
    const r = random(),
      n = 820,
      p = new Float32Array(n * 3),
      c = new Float32Array(n * 3);
    const samples = Array.from({ length: n }, (_, i) => {
      const j = i % 7,
        angle = r() * 6.28,
        h = r() ** 2 * 0.125;
      const a = [r() - 0.5, r() - 0.5, (r() - 0.5) * 0.3];
      const b = [
        path[j][0] / 100 - 0.5 + h * Math.cos(angle),
        0.5 - path[j][1] / 100 + h * Math.sin(angle),
        a[2] * 0.34,
      ];
      const d = [...b],
        s = r(),
        k = (j + 1) % 7;
      d[0] += ((path[k][0] - path[j][0]) / 100) * s;
      d[1] -= ((path[k][1] - path[j][1]) / 100) * s;
      return { a, b, d, j };
    });
    return { samples, p, c };
  }, []);
  useEffect(() => {
    function move(e) {
      mouse.current = [
        e.clientX / innerWidth - 0.5,
        e.clientY / innerHeight - 0.5,
      ];
    }
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, []);
  useFrame(({ clock, viewport }, dt) => {
    const t = clock.elapsedTime,
      v = progress.current,
      p = stars.p,
      c = stars.c;
    const group = ref.current;
    group.scale.setScalar(viewport.width);
    group.rotation.y = T.MathUtils.damp(
      group.rotation.y,
      mouse.current[0] * 0.32,
      4,
      dt,
    );
    group.rotation.x = T.MathUtils.damp(
      group.rotation.x,
      mouse.current[1] * 0.28,
      4,
      dt,
    );
    const gather = Math.min(1, 0.16 + v * 0.65),
      trace = Math.max(0, 1 - Math.abs(v - 3));
    stars.samples.forEach(({ a, b, d, j }, i) => {
      const o = i * 3;
      for (let m = 0; m < 3; m++)
        p[o + m] =
          a[m] +
          gather * (b[m] - a[m]) +
          trace * (d[m] - b[m]) +
          0.005 * Math.sin(i + m + t * 0.4);
      const red = !j && v < 3.55,
        l =
          j && v > 1.5 && v < 2.5 && j > 4
            ? 0.06
            : 0.64 + 0.3 * Math.sin(t * 2 + i);
      c[o] = red ? 1 : j ? l * 0.64 : 0.15;
      c[o + 1] = red ? 0.06 : j ? l * 0.56 : 1;
      c[o + 2] = red ? 0.04 : j ? l : 0.45;
    });
    group.geometry.attributes.position.needsUpdate =
      group.geometry.attributes.color.needsUpdate = true;
  });
  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[stars.p, 3]} />
        <bufferAttribute attach="attributes-color" args={[stars.c, 3]} />
      </bufferGeometry>
      <pointsMaterial
        vertexColors
        size={2}
        sizeAttenuation={false}
        transparent
        opacity={0.84}
        depthWrite={false}
        blending={T.AdditiveBlending}
      />
    </points>
  );
}
function Orb() {
  const ref = useRef();
  useFrame(({ pointer, clock }) => {
    ref.current.rotation.set(
      pointer.y * 0.8,
      clock.elapsedTime * 0.24 + pointer.x,
      0,
    );
  });
  return (
    <mesh ref={ref}>
      <icosahedronGeometry args={[1.28, 24]} />
      <MeshDistortMaterial
        color="#6651ea"
        speed={1.6}
        distort={0.34}
        metalness={0.64}
        roughness={0.24}
      />
    </mesh>
  );
}
function Services({ time, incident, playing }) {
  const ref = useRef(),
    elapsed = useRef(time),
    fixed = incident.status === 'resolved';
  useFrame(({ viewport }, dt) => {
    elapsed.current += playing ? dt : 0;
    if (!playing || Math.abs(elapsed.current - time) > 0.22)
      elapsed.current = time;
    const frame = elapsed.current;
    ref.current.scale.setScalar(viewport.width / 100);
    ref.current.children[2].scale.setScalar(1 + 0.13 * Math.sin(frame * 4));
    edges.forEach(([a, b], i) => {
      const [, x, y] = nodes[a],
        [, xx, yy] = nodes[b];
      for (let j = 0; j < 3; j++) {
        const t = (frame / 3 + j / 3) % 1,
          f = b === 2 && !fixed ? 1 - Math.abs(2 * t - 1) : t;
        ref.current.children[5 + i * 3 + j].position.set(
          x + (xx - x) * f - 50,
          (50 - y - (yy - y) * f) / 2,
          0,
        );
      }
    });
  });
  return (
    <group ref={ref}>
      {nodes.map(([name, x, y], i) => (
        <mesh key={name} position={[x - 50, (50 - y) / 2, 0]}>
          <icosahedronGeometry args={[3.45, 1]} />
          <meshStandardMaterial
            color={i === 2 ? (fixed ? '#39ec98' : '#ff2828') : '#8467fa'}
            flatShading
          />
        </mesh>
      ))}
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.58, 8, 8]} />
          <meshBasicMaterial
            color={i >= 3 && i < 6 && !fixed ? '#ff665f' : '#d5c4ff'}
          />
        </mesh>
      ))}
    </group>
  );
}
export default function Space({ mode, playing, ...props }) {
  return (
    <Canvas
      resize={{ offsetSize: true, scroll: false }}
      dpr={mode === 'signal' ? 1 : [1, 1.5]}
      frameloop={mode === 'services' && !playing ? 'demand' : 'always'}
      gl={{ alpha: true, antialias: mode !== 'signal' }}
      camera={{ position: [0, 0, 5], fov: 46 }}
    >
      <ambientLight intensity={1.4} />
      <directionalLight position={[-4, 4, 4]} intensity={3} />
      <pointLight position={[2, -1, 2]} intensity={27} color="#ff93cc" />
      {mode === 'signal' ? (
        <Signal {...props} />
      ) : mode === 'orb' ? (
        <Orb />
      ) : (
        <Services playing={playing} {...props} />
      )}
    </Canvas>
  );
}
