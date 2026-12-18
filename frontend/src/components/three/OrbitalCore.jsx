import { useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, MeshDistortMaterial, Sparkles } from '@react-three/drei';

function CoreMesh({ status = 'idle' }) {
  const meshRef = useRef();
  const ringRef = useRef();

  const colorMap = {
    idle: '#8b5cf6',
    active: '#38bdf8',
    error: '#fb7185',
  };

  const activeColor = colorMap[status] || colorMap.idle;
  const speed = status === 'active' ? 1.6 : status === 'error' ? 2.2 : 0.45;

  useFrame((_, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * speed * 0.6;
      meshRef.current.rotation.x += delta * speed * 0.25;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z -= delta * speed * 0.5;
    }
  });

  return (
    <group>
      <Float speed={speed} rotationIntensity={0.4} floatIntensity={0.5}>
        <mesh ref={meshRef}>
          <icosahedronGeometry args={[1.15, 2]} />
          <MeshDistortMaterial
            color={activeColor}
            emissive={activeColor}
            emissiveIntensity={status === 'active' ? 0.55 : 0.25}
            roughness={0.2}
            metalness={0.8}
            distort={status === 'active' ? 0.32 : 0.16}
            speed={speed * 1.5}
          />
        </mesh>
      </Float>

      <mesh ref={ringRef} rotation={[Math.PI / 2.4, 0.2, 0]}>
        <torusGeometry args={[1.85, 0.025, 16, 64]} />
        <meshStandardMaterial color={activeColor} emissive={activeColor} emissiveIntensity={0.5} />
      </mesh>

      <Sparkles
        count={28}
        scale={4.5}
        size={1.6}
        speed={speed * 0.4}
        color={activeColor}
      />
    </group>
  );
}

export default function OrbitalCore({ status = 'idle', className = '' }) {
  const [webglSupported] = useState(() => {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      return Boolean(gl);
    } catch { return false; }
  });

  if (!webglSupported) {
    return (
      <div className={`flex items-center justify-center rounded-xl border border-line bg-elevated/40 ${className}`}>
        <div className="h-24 w-24 rounded-full bg-brand/20 ring-2 ring-brand/50 animate-pulse" />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden rounded-xl ${className}`}>
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 4.6], fov: 45 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      >
        <ambientLight intensity={0.45} />
        <pointLight position={[5, 5, 5]} intensity={1.4} color="#8b5cf6" />
        <pointLight position={[-5, -5, 3]} intensity={0.8} color="#38bdf8" />
        <CoreMesh status={status} />
      </Canvas>
    </div>
  );
}
