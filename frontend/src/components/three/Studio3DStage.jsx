import { useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, RoundedBox } from '@react-three/drei';

function TactileBrowser({ status = 'idle' }) {
  const groupRef = useRef();

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.getElapsedTime();
    const targetX = (state.pointer.y * 0.12);
    const targetY = (state.pointer.x * 0.18);
    groupRef.current.rotation.x += (targetX - groupRef.current.rotation.x) * 0.06;
    groupRef.current.rotation.y += (targetY - groupRef.current.rotation.y) * 0.06;
    groupRef.current.position.y = Math.sin(t * (status === 'active' ? 2.2 : 1.1)) * 0.08;
  });

  const accent = status === 'active' ? '#65BAF1' : status === 'error' ? '#FF6A45' : '#FF5487';

  return (
    <group ref={groupRef}>
      <Float speed={1.2} rotationIntensity={0.08} floatIntensity={0.15}>
        {/* Main Matte Browser Frame */}
        <RoundedBox args={[2.9, 1.9, 0.12]} radius={0.08} smoothness={4}>
          <meshStandardMaterial color="#FFFFFF" roughness={0.65} metalness={0.05} />
        </RoundedBox>

        {/* Top Bar */}
        <RoundedBox args={[2.9, 0.28, 0.13]} position={[0, 0.81, 0.01]} radius={0.04} smoothness={4}>
          <meshStandardMaterial color="#090909" roughness={0.5} />
        </RoundedBox>

        {/* Accent Status Block */}
        <RoundedBox args={[1.1, 0.52, 0.14]} position={[-0.72, 0.2, 0.03]} radius={0.05} smoothness={4}>
          <meshStandardMaterial color={accent} roughness={0.45} />
        </RoundedBox>

        {/* Yellow Schedule Block */}
        <RoundedBox args={[1.25, 0.52, 0.14]} position={[0.62, 0.2, 0.03]} radius={0.05} smoothness={4}>
          <meshStandardMaterial color="#F1F66F" roughness={0.45} />
        </RoundedBox>

        {/* Green Completed Bar */}
        <RoundedBox args={[2.58, 0.42, 0.14]} position={[0, -0.45, 0.03]} radius={0.05} smoothness={4}>
          <meshStandardMaterial color="#67DCA1" roughness={0.45} />
        </RoundedBox>
      </Float>
    </group>
  );
}

export default function Studio3DStage({ status = 'idle', className = '' }) {
  const [webgl] = useState(() => {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      return Boolean(gl);
    } catch { return false; }
  });

  if (!webgl) {
    return (
      <div className={`flex items-center justify-center rounded-lg border border-ink bg-cloud-pink p-6 ${className}`}>
        <div className="w-full max-w-[220px] rounded-md border border-ink bg-surface p-3">
          <div className="mb-2 h-3 w-full rounded-xs bg-ink" />
          <div className="grid grid-cols-2 gap-2">
            <div className="h-10 rounded-xs bg-brand" />
            <div className="h-10 rounded-xs bg-yellow" />
          </div>
          <div className="mt-2 h-8 rounded-xs bg-green" />
        </div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden rounded-lg border border-ink bg-cloud-pink ${className}`}>
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 3.8], fov: 42 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      >
        <ambientLight intensity={0.95} />
        <directionalLight position={[4, 6, 5]} intensity={1.1} />
        <directionalLight position={[-4, -2, 3]} intensity={0.4} />
        <TactileBrowser status={status} />
      </Canvas>
    </div>
  );
}
