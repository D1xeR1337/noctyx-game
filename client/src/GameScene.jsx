import { useMemo, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { PointerLockControls } from "@react-three/drei";
import { ArrowLeft, Flashlight, Users } from "lucide-react";
import * as THREE from "three";

function Corridor() {
  const walls = useMemo(() => Array.from({ length: 12 }, (_, i) => -i * 5), []);
  return (
    <>
      <color attach="background" args={["#050607"]} />
      <fog attach="fog" args={["#050607", 8, 48]} />
      <ambientLight intensity={0.16} />
      <pointLight position={[0, 3, -10]} intensity={1.2} distance={17} color="#b8c7d8" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1, -27]}>
        <planeGeometry args={[8, 65]} /><meshStandardMaterial color="#25282a" roughness={0.95} />
      </mesh>
      {walls.map((z, i) => (
        <group key={i} position={[0, 0, z]}>
          <mesh position={[-4, 1.5, -2.5]}><boxGeometry args={[0.25, 5, 5]} /><meshStandardMaterial color="#303335" /></mesh>
          <mesh position={[4, 1.5, -2.5]}><boxGeometry args={[0.25, 5, 5]} /><meshStandardMaterial color="#303335" /></mesh>
          <mesh position={[0, 4, -2.5]}><boxGeometry args={[8, 0.25, 5]} /><meshStandardMaterial color="#1b1e20" /></mesh>
          <mesh position={[0, 0.03, -2.5]}><boxGeometry args={[7.8, 0.08, 5]} /><meshStandardMaterial color={i % 2 ? "#292b2b" : "#343331"} /></mesh>
        </group>
      ))}
      <mesh position={[0, 1.5, -42]}><boxGeometry args={[3, 3, 0.4]} /><meshStandardMaterial color="#111719" /></mesh>
    </>
  );
}

function PlayerControls() {
  const [keys, setKeys] = useState({});
  useFrame(({ camera }, delta) => {
    const speed = 4 * Math.min(delta, 0.05);
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();
    if (keys.KeyW) camera.position.addScaledVector(forward, speed);
    if (keys.KeyS) camera.position.addScaledVector(forward, -speed);
    if (keys.KeyA) camera.position.addScaledVector(right, speed);
    if (keys.KeyD) camera.position.addScaledVector(right, -speed);
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -3.2, 3.2);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -57, 1);
    camera.position.y = 1.6;
  });
  useMemo(() => {
    const down = (e) => setKeys((k) => ({ ...k, [e.code]: true }));
    const up = (e) => setKeys((k) => ({ ...k, [e.code]: false }));
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);
  return null;
}

export default function GameScene({ room, onLeave }) {
  const [showHelp, setShowHelp] = useState(true);
  return (
    <div className="game-screen">
      <Canvas camera={{ position: [0, 1.6, 0], fov: 75 }} dpr={[1, 1.5]}>
        <Corridor />
        <PlayerControls />
        <PointerLockControls />
      </Canvas>
      <div className="game-hud">
        <div className="hud-top"><span><Users size={16}/> {room?.players?.length || 1}/6</span><span>ЗАБРОШЕННАЯ СТАНЦИЯ</span></div>
        <div className="crosshair">+</div>
        <div className="hud-bottom">
          <span><Flashlight size={17}/> ФОНАРИК</span>
          <button onClick={onLeave}><ArrowLeft size={16}/> ВЫЙТИ</button>
        </div>
      </div>
      {showHelp && <div className="help-overlay">
        <div className="help-card">
          <div className="eyebrow">ПЕРВАЯ ГЛАВА · ПРОТОТИП</div>
          <h2>ЗАБРОШЕННАЯ СТАНЦИЯ</h2>
          <p>Осмотритесь. Здесь слишком тихо.</p>
          <p><b>W A S D</b> — движение · <b>Мышь</b> — обзор</p>
          <button className="primary" onClick={() => setShowHelp(false)}>ВОЙТИ В ТЕМНОТУ</button>
        </div>
      </div>}
    </div>
  );
}
