import { useEffect, useRef } from "react";
import * as THREE from "three";
import setCharacter from "./utils/character";
import setLighting from "./utils/lighting";
import { useLoading } from "../../context/LoadingProvider";
import handleResize from "./utils/resizeUtils";
import {
  handleMouseMove,
  handleTouchEnd,
  handleHeadRotation,
  handleTouchMove,
} from "./utils/mouseUtils";
import setAnimations from "./utils/animationUtils";
import { setProgress, SPEED_FACTORS } from "../Loading";
import { useContent } from "../../context/ContentProvider";

const disposeSceneResources = (scene: THREE.Scene) => {
  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material];
      mats.forEach((mat) => {
        const std = mat as THREE.MeshStandardMaterial;
        std.map?.dispose();
        std.normalMap?.dispose();
        std.roughnessMap?.dispose();
        std.metalnessMap?.dispose();
        std.emissiveMap?.dispose();
        std.aoMap?.dispose();
        mat.dispose();
      });
    }
  });
};

const Scene = () => {
  const canvasDiv = useRef<HTMLDivElement | null>(null);
  const hoverDivRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef(new THREE.Scene());
  const { setLoading } = useLoading();
  const { loader } = useContent();

  useEffect(() => {
    const containerEl = canvasDiv.current;
    if (!containerEl) return;

    const rect = containerEl.getBoundingClientRect();
    const container = {
      width: rect.width || window.innerWidth,
      height: rect.height || window.innerHeight,
    };
    const aspect = container.width / container.height;
    const scene = sceneRef.current;

    const isLowPower =
      window.innerWidth <= 1024 ||
      (typeof navigator !== "undefined" &&
        navigator.hardwareConcurrency > 0 &&
        navigator.hardwareConcurrency <= 4);

    const maxDpr = isLowPower ? 1.25 : 1.5;

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: !isLowPower,
      powerPreference: "high-performance",
      stencil: false,
    });
    renderer.setSize(container.width, container.height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;
    containerEl.appendChild(renderer.domElement);

    const camera = new THREE.PerspectiveCamera(14.5, aspect, 0.1, 1000);
    camera.position.set(0, 13.1, 24.7);
    camera.zoom = 1.1;
    camera.updateProjectionMatrix();

    let headBone: THREE.Object3D | null = null;
    let screenLight: any | null = null;
    let mixer: THREE.AnimationMixer | null = null;
    let loadedCharacter: THREE.Object3D | null = null;
    let hoverCleanup: (() => void) | undefined;
    let introTimer: number | undefined;
    let resizeTimer: number | undefined;
    let disposed = false;

    const clock = new THREE.Clock();

    const light = setLighting(scene, renderer);
    const progress = setProgress(
      (value) => setLoading(value),
      SPEED_FACTORS[loader.speed] ?? 1
    );
    const { loadCharacter } = setCharacter(renderer, scene, camera, isLowPower);

    const onResize = () => {
      if (!loadedCharacter) return;
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (disposed || !loadedCharacter) return;
        const lowPowerNow = window.innerWidth <= 1024;
        renderer.setPixelRatio(
          Math.min(window.devicePixelRatio || 1, lowPowerNow ? 1.25 : 1.5)
        );
        handleResize(renderer, camera, canvasDiv, loadedCharacter);
      }, 150);
    };

    loadCharacter().then((gltf) => {
      if (!gltf || disposed) return;
      const animations = setAnimations(gltf);
      if (hoverDivRef.current) {
        hoverCleanup = animations.hover(gltf, hoverDivRef.current);
      }
      mixer = animations.mixer;
      const character = gltf.scene;
      loadedCharacter = character;
      scene.add(character);
      headBone = character.getObjectByName("spine006") || null;
      screenLight = character.getObjectByName("screenlight") || null;
      progress.loaded().then(() => {
        if (disposed) return;
        introTimer = window.setTimeout(() => {
          if (disposed) return;
          light.turnOnLights();
          animations.startIntro();
        }, 900);
      });
      window.addEventListener("resize", onResize);
    });

    let mouse = { x: 0, y: 0 };
    let interpolation = { x: 0.1, y: 0.2 };

    const onMouseMove = (event: MouseEvent) => {
      handleMouseMove(event, (x, y) => (mouse = { x, y }));
    };

    let debounce: number | undefined;
    let activeTouchElement: HTMLElement | null = null;
    const onTouchMove = (e: TouchEvent) => {
      handleTouchMove(e, (x, y) => (mouse = { x, y }));
    };
    const onTouchStart = (event: TouchEvent) => {
      const element = event.target as HTMLElement;
      window.clearTimeout(debounce);
      debounce = window.setTimeout(() => {
        if (activeTouchElement && activeTouchElement !== element) {
          activeTouchElement.removeEventListener("touchmove", onTouchMove);
        }
        activeTouchElement = element;
        element?.addEventListener("touchmove", onTouchMove, { passive: true });
      }, 200);
    };

    const onTouchEnd = () => {
      handleTouchEnd((x, y, interpolationX, interpolationY) => {
        mouse = { x, y };
        interpolation = { x: interpolationX, y: interpolationY };
      });
    };

    document.addEventListener("mousemove", onMouseMove, { passive: true });
    const landingDiv = document.getElementById("landingDiv");
    if (landingDiv) {
      landingDiv.addEventListener("touchstart", onTouchStart, {
        passive: true,
      });
      landingDiv.addEventListener("touchend", onTouchEnd, { passive: true });
    }

    // Pause the WebGL loop whenever the tab is hidden or the character canvas
    // has scrolled completely out of view (after the WhatIDo section).
    let isTabVisible = !document.hidden;
    let isInViewport = true;
    let rafId = 0;

    const animate = () => {
      rafId = 0;
      if (disposed || !isTabVisible || !isInViewport) return;

      rafId = requestAnimationFrame(animate);
      if (headBone) {
        handleHeadRotation(
          headBone,
          mouse.x,
          mouse.y,
          interpolation.x,
          interpolation.y,
          THREE.MathUtils.lerp
        );
        light.setPointLight(screenLight);
      }
      const delta = Math.min(clock.getDelta(), 0.05);
      if (mixer) {
        mixer.update(delta);
      }
      renderer.render(scene, camera);
    };

    const syncLoop = () => {
      if (disposed) return;
      if (isTabVisible && isInViewport) {
        if (!rafId) {
          clock.getDelta();
          rafId = requestAnimationFrame(animate);
        }
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onVisibilityChange = () => {
      isTabVisible = !document.hidden;
      syncLoop();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) {
            isInViewport = entry.isIntersecting;
            syncLoop();
          }
        },
        { threshold: 0.01 }
      );
      observer.observe(containerEl);
    }

    syncLoop();

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      window.clearTimeout(debounce);
      window.clearTimeout(introTimer);
      window.clearTimeout(resizeTimer);
      observer?.disconnect();
      hoverCleanup?.();
      mixer?.stopAllAction();
      light.dispose();
      disposeSceneResources(scene);
      scene.clear();
      renderer.dispose();
      window.removeEventListener("resize", onResize);
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (activeTouchElement) {
        activeTouchElement.removeEventListener("touchmove", onTouchMove);
      }
      if (landingDiv) {
        landingDiv.removeEventListener("touchstart", onTouchStart);
        landingDiv.removeEventListener("touchend", onTouchEnd);
      }
      if (renderer.domElement.parentNode === containerEl) {
        containerEl.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <>
      <div className="character-container">
        <div className="character-model" ref={canvasDiv}>
          <div className="character-rim"></div>
          <div className="character-hover" ref={hoverDivRef}></div>
        </div>
      </div>
    </>
  );
};

export default Scene;
