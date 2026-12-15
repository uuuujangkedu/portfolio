import * as THREE from "three";
import { useRef, useMemo, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment } from "@react-three/drei";
import {
  BallCollider,
  Physics,
  RigidBody,
  RapierRigidBody,
} from "@react-three/rapier";

const textureLoader = new THREE.TextureLoader();

const sphereGeometry = new THREE.SphereGeometry(1, 20, 20);

const SCALE_PRESETS = [0.7, 1, 0.8, 1, 1];

type SphereConfig = {
  scale: number;
  position: [number, number, number];
  materialIndex: number;
};

type SphereProps = {
  scale: number;
  position: [number, number, number];
  material: THREE.MeshStandardMaterial;
  isActive: boolean;
};

function SphereGeo({ scale, position, material, isActive }: SphereProps) {
  const api = useRef<RapierRigidBody | null>(null);
  const vecRef = useRef(new THREE.Vector3());
  const impulseRef = useRef(new THREE.Vector3());

  useFrame((_state, delta) => {
    const current = api.current;
    if (!isActive || !current) return;
    const clampedDelta = Math.min(0.05, delta);
    const t = current.translation();
    const vec = vecRef.current.set(t.x, t.y, t.z).normalize();
    impulseRef.current.set(
      vec.x * -50 * clampedDelta * scale,
      vec.y * -150 * clampedDelta * scale,
      vec.z * -50 * clampedDelta * scale
    );
    current.applyImpulse(impulseRef.current, true);
  });

  return (
    <RigidBody
      linearDamping={0.75}
      angularDamping={0.15}
      friction={0.2}
      position={position}
      ref={api}
      colliders={false}
    >
      <BallCollider args={[scale]} />
      <mesh
        scale={scale}
        geometry={sphereGeometry}
        material={material}
        rotation={[0.3, 1, 1]}
      />
    </RigidBody>
  );
}

type PointerProps = {
  isActive: boolean;
};

function Pointer({ isActive }: PointerProps) {
  const ref = useRef<RapierRigidBody>(null);
  const vecRef = useRef(new THREE.Vector3());
  const targetRef = useRef(new THREE.Vector3());

  useFrame(({ pointer, viewport }) => {
    if (!isActive || !ref.current) return;
    targetRef.current.set(
      (pointer.x * viewport.width) / 2,
      (pointer.y * viewport.height) / 2,
      0
    );
    vecRef.current.lerp(targetRef.current, 0.2);
    ref.current.setNextKinematicTranslation(vecRef.current);
  });

  return (
    <RigidBody
      position={[100, 100, 100]}
      type="kinematicPosition"
      colliders={false}
      ref={ref}
    >
      <BallCollider args={[2]} />
    </RigidBody>
  );
}

type TechStackCanvasProps = {
  images: string[];
  isActive: boolean;
};

const TechStackCanvas = ({ images, isActive }: TechStackCanvasProps) => {
  const isCompact = useMemo(() => {
    if (typeof window === "undefined") return false;
    const lowCores =
      typeof navigator !== "undefined" &&
      navigator.hardwareConcurrency > 0 &&
      navigator.hardwareConcurrency <= 4;
    return window.innerWidth <= 1024 || lowCores;
  }, []);

  const textures = useMemo(
    () =>
      images.map((url) => {
        const tex = textureLoader.load(url);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
      }),
    [images]
  );

  const materials = useMemo(
    () =>
      textures.map(
        (texture) =>
          new THREE.MeshStandardMaterial({
            map: texture,
            emissive: "#ffffff",
            emissiveMap: texture,
            emissiveIntensity: 0.28,
            metalness: 0.35,
            roughness: 0.55,
          })
      ),
    [textures]
  );

  useEffect(() => {
    return () => {
      materials.forEach((mat) => mat.dispose());
      textures.forEach((tex) => tex.dispose());
    };
  }, [materials, textures]);

  const spheres = useMemo<SphereConfig[]>(() => {
    const count = isCompact ? 12 : 18;
    const r = THREE.MathUtils.randFloatSpread;
    const matCount = Math.max(1, images.length);
    return Array.from({ length: count }, (_, i) => ({
      scale: SCALE_PRESETS[i % SCALE_PRESETS.length],
      position: [r(20), r(20) - 25, r(20) - 10] as [number, number, number],
      materialIndex: i % matCount,
    }));
  }, [isCompact, images.length]);

  return (
    <Canvas
      dpr={isCompact ? [1, 1.25] : [1, 1.5]}
      frameloop={isActive ? "always" : "never"}
      gl={{
        alpha: true,
        stencil: false,
        depth: true,
        antialias: !isCompact,
        powerPreference: "high-performance",
      }}
      camera={{ position: [0, 0, 20], fov: 32.5, near: 1, far: 100 }}
      onCreated={(state) => {
        state.gl.toneMappingExposure = 1.35;
      }}
      className="tech-canvas"
    >
      <ambientLight intensity={1.15} />
      <directionalLight position={[10, 12, 16]} intensity={1.4} color="#ffffff" />
      <directionalLight position={[0, 5, -4]} intensity={1.6} color="#5eead4" />
      <Physics gravity={[0, 0, 0]} paused={!isActive}>
        <Pointer isActive={isActive} />
        {materials.length > 0 &&
          spheres.map((sphere, i) => (
            <SphereGeo
              key={i}
              scale={sphere.scale}
              position={sphere.position}
              material={materials[sphere.materialIndex % materials.length]}
              isActive={isActive}
            />
          ))}
      </Physics>
      <Environment
        files="/models/char_enviorment.hdr"
        environmentIntensity={0.45}
        environmentRotation={[0, 4, 2]}
      />
    </Canvas>
  );
};

export default TechStackCanvas;
