import * as THREE from "three";
import { RGBELoader } from "three-stdlib";
import { gsap } from "gsap";

const setLighting = (scene: THREE.Scene, renderer: THREE.WebGLRenderer) => {
  const directionalLight = new THREE.DirectionalLight(0x5eead4, 0);
  directionalLight.intensity = 0;
  directionalLight.position.set(-0.47, -0.32, -1);
  directionalLight.castShadow = false;
  scene.add(directionalLight);

  const pointLight = new THREE.PointLight(0x22d3ee, 0, 100, 3);
  pointLight.position.set(3, 12, 4);
  pointLight.castShadow = false;
  scene.add(pointLight);

  scene.environmentIntensity = 0;
  scene.environmentRotation.set(5.76, 85.85, 1);

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();

  let envRT: THREE.WebGLRenderTarget | null = null;
  let disposed = false;

  new RGBELoader()
    .setPath("/models/")
    .load("char_enviorment.hdr?v=2", function (texture) {
      if (disposed) {
        texture.dispose();
        return;
      }
      envRT = pmremGenerator.fromEquirectangular(texture);
      texture.dispose();
      pmremGenerator.dispose();
      scene.environment = envRT.texture;
    });

  function setPointLight(screenLight: any) {
    if (!screenLight?.material) return;
    if (screenLight.material.opacity > 0.9) {
      pointLight.intensity = screenLight.material.emissiveIntensity * 20;
    } else {
      pointLight.intensity = 0;
    }
  }

  const duration = 2;
  const ease = "power2.inOut";
  function turnOnLights() {
    gsap.to(scene, {
      environmentIntensity: 0.64,
      duration: duration,
      ease: ease,
    });
    gsap.to(directionalLight, {
      intensity: 1,
      duration: duration,
      ease: ease,
    });
    gsap.to(".character-rim", {
      y: "55%",
      opacity: 1,
      delay: 0.2,
      duration: 2,
    });
  }

  function dispose() {
    disposed = true;
    envRT?.dispose();
    pmremGenerator.dispose();
  }

  return { setPointLight, turnOnLights, dispose };
};

export default setLighting;
