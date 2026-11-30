import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import SplineSceneEmbed from './SplineSceneEmbed';

const MODE_COLORS = {
  '1vs1': 0x6366f1,       // Electric Indigo
  team: 0x10b981,         // Studio Emerald
  freeforall: 0xf59e0b,   // Broadcast Gold
  default: 0x64748b       // Neutral Slate
};

/**
 * Interactive 3D Mechanical Puzzle Core for Match Summary (`Settings.jsx`).
 * - Center: 3D Interlocking Puzzle Core with glowing mode-colored seams & docking sockets.
 * - Selected Activities: Radial 3D energy cartridge tubes (Indigo for Basic, Gold for Premium)
 *   hovering outside their sockets.
 * - On Start Match (`isAbsorbing`): All tubes slide straight inward into the puzzle core
 *   like precision pneumatic puzzle pins, surging the core energy before launch.
 */
function ThreePuzzleCoreCanvas({ gameMode, selectedGames = [], isAbsorbing = false, onBuzzerClick }) {
  const mountRef = useRef(null);
  const stateRef = useRef({ gameMode, selectedGames, isAbsorbing });
  const triggerPulseRef = useRef(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  stateRef.current = { gameMode, selectedGames, isAbsorbing };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = container.clientWidth || 240;
    const height = container.clientHeight || 160;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 2.3, 5.4);
    camera.lookAt(0, 0, 0);

    // 3-Point Studio Lighting
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.65);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.9);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x818cf8, 2.2, 16);
    rimLight.position.set(-4, 2.5, -3);
    scene.add(rimLight);

    const coreLight = new THREE.PointLight(MODE_COLORS.default, 2.4, 12);
    coreLight.position.set(0, 0.5, 2.2);
    scene.add(coreLight);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // =========================================================================
    // 1. 3D INTERLOCKING PUZZLE CORE (Counter-Rotating Top & Bottom Halves)
    // =========================================================================
    const coreGroup = new THREE.Group();
    coreGroup.name = 'PuzzleCore';
    rootGroup.add(coreGroup);

    const darkChassisMat = new THREE.MeshStandardMaterial({
      color: 0x111520,
      metalness: 0.72,
      roughness: 0.28
    });

    const seamGlowMat = new THREE.MeshStandardMaterial({
      color: MODE_COLORS.default,
      emissive: MODE_COLORS.default,
      emissiveIntensity: 0.95,
      metalness: 0.35,
      roughness: 0.2
    });

    // Shared geometries for both counter-rotating halves
    const halfBodyGeo = new THREE.BoxGeometry(1.38, 0.62, 1.38);
    const halfSeamV1Geo = new THREE.BoxGeometry(0.12, 0.66, 1.44);
    const halfSeamV2Geo = new THREE.BoxGeometry(1.44, 0.66, 0.12);
    const neckGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.22, 20);
    const knobGeo = new THREE.SphereGeometry(0.24, 24, 18);

    // TOP HALF (rotates counter-clockwise: +Y)
    const topHalfGroup = new THREE.Group();
    const topBody = new THREE.Mesh(halfBodyGeo, darkChassisMat);
    topBody.position.y = 0.38;
    const topSeamV1 = new THREE.Mesh(halfSeamV1Geo, seamGlowMat);
    topSeamV1.position.y = 0.38;
    const topSeamV2 = new THREE.Mesh(halfSeamV2Geo, seamGlowMat);
    topSeamV2.position.y = 0.38;
    const topNeck = new THREE.Mesh(neckGeo, darkChassisMat);
    topNeck.position.y = 0.78;
    const topKnob = new THREE.Mesh(knobGeo, seamGlowMat);
    topKnob.position.y = 0.96;
    topHalfGroup.add(topBody, topSeamV1, topSeamV2, topNeck, topKnob);
    coreGroup.add(topHalfGroup);

    // BOTTOM HALF (rotates clockwise: -Y)
    const bottomHalfGroup = new THREE.Group();
    const botBody = new THREE.Mesh(halfBodyGeo, darkChassisMat);
    botBody.position.y = -0.38;
    const botSeamV1 = new THREE.Mesh(halfSeamV1Geo, seamGlowMat);
    botSeamV1.position.y = -0.38;
    const botSeamV2 = new THREE.Mesh(halfSeamV2Geo, seamGlowMat);
    botSeamV2.position.y = -0.38;
    const botNeck = new THREE.Mesh(neckGeo, darkChassisMat);
    botNeck.position.y = -0.78;
    const botKnob = new THREE.Mesh(knobGeo, darkChassisMat);
    botKnob.position.y = -0.96;
    bottomHalfGroup.add(botBody, botSeamV1, botSeamV2, botNeck, botKnob);
    coreGroup.add(bottomHalfGroup);

    // Central Equatorial Glowing Bearing Seam & Docking Collar Ring
    const seamDiskGeo = new THREE.CylinderGeometry(0.84, 0.84, 0.11, 32);
    const seamDisk = new THREE.Mesh(seamDiskGeo, seamGlowMat);
    coreGroup.add(seamDisk);

    const collarGeo = new THREE.TorusGeometry(0.98, 0.05, 14, 48);
    const collarMesh = new THREE.Mesh(collarGeo, seamGlowMat);
    collarMesh.rotation.x = Math.PI / 2;
    coreGroup.add(collarMesh);

    // Keyframe AnimationMixer + AnimationClip for tactile puzzle core lock pulse
    const mixer = new THREE.AnimationMixer(coreGroup);
    const lockScaleTrack = new THREE.VectorKeyframeTrack(
      '.scale',
      [0, 0.1, 0.24, 0.36],
      [
        1, 1, 1,
        0.9, 0.9, 0.9,
        1.08, 1.08, 1.08,
        1, 1, 1
      ]
    );
    const lockClip = new THREE.AnimationClip('puzzleLockPulse', 0.36, [lockScaleTrack]);
    const lockAction = mixer.clipAction(lockClip);
    lockAction.setLoop(THREE.LoopOnce, 1);
    lockAction.clampWhenFinished = false;

    triggerPulseRef.current = () => {
      lockAction.reset();
      lockAction.play();
    };

    // =========================================================================
    // 2. RADIAL ACTIVITY CARTRIDGE TUBES (Insert into Puzzle Core on Start)
    // =========================================================================
    const tubesGroup = new THREE.Group();
    rootGroup.add(tubesGroup);

    // Shared geometries & materials for tubes
    const tubeGlassGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.78, 18);
    // Rotate so cylinder points along +X (radial axis)
    tubeGlassGeo.rotateZ(Math.PI / 2);

    const capGeo = new THREE.CylinderGeometry(0.135, 0.135, 0.11, 18);
    capGeo.rotateZ(Math.PI / 2);

    const capMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.85,
      roughness: 0.25
    });

    const goldCapMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.9,
      roughness: 0.18
    });

    const basicTubeMat = new THREE.MeshStandardMaterial({
      color: 0x818cf8,
      emissive: 0x4f46e5,
      emissiveIntensity: 0.85,
      metalness: 0.25,
      roughness: 0.15
    });

    const premiumTubeMat = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.05,
      metalness: 0.45,
      roughness: 0.12
    });

    const HOVER_RADIUS = 1.95;
    const DOCKED_RADIUS = 0.52;

    let lastTubesKey = '';
    const syncActivityTubes = (games) => {
      const key = games.map((g) => `${g.name}:${g.plan}`).join('|');
      if (key === lastTubesKey) return;
      lastTubesKey = key;

      while (tubesGroup.children.length > 0) {
        tubesGroup.remove(tubesGroup.children[0]);
      }

      const count = games.length;
      if (count === 0) return;

      games.forEach((g, idx) => {
        const angle = (idx / count) * Math.PI * 2;
        const isPremium = g.plan === 'premium';

        // Radial pivot oriented outward along `angle`
        const pivot = new THREE.Group();
        pivot.rotation.y = angle;
        // Slight alternating vertical stagger so many tubes never crowd visually
        const yOffset = count > 5 ? (idx % 2 === 0 ? 0.2 : -0.2) : 0;
        pivot.position.y = yOffset;

        // Cartridge assembly that slides strictly along local +X -> 0
        const cartridge = new THREE.Group();
        cartridge.position.x = HOVER_RADIUS;

        const glass = new THREE.Mesh(tubeGlassGeo, isPremium ? premiumTubeMat : basicTubeMat);
        const innerCap = new THREE.Mesh(capGeo, isPremium ? goldCapMat : capMat);
        innerCap.position.x = -0.39;
        const outerCap = new THREE.Mesh(capGeo, isPremium ? goldCapMat : capMat);
        outerCap.position.x = 0.39;

        cartridge.add(glass, innerCap, outerCap);
        pivot.add(cartridge);
        pivot.userData = {
          cartridge,
          index: idx,
          phase: idx * 0.75,
          yOffset
        };
        tubesGroup.add(pivot);
      });
    };

    // Pointer parallax
    const pointer = { x: 0, y: 0 };
    const handlePointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    };
    const handlePointerLeave = () => {
      pointer.x = 0;
      pointer.y = 0;
    };
    container.addEventListener('pointermove', handlePointerMove);
    container.addEventListener('pointerleave', handlePointerLeave);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(100, entry.contentRect.width);
        const h = Math.max(100, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    const targetColor = new THREE.Color(MODE_COLORS.default);
    const currentColor = new THREE.Color(MODE_COLORS.default);
    let lastTime = performance.now();
    let elapsed = 0;
    let wasAbsorbing = false;
    let absorbStart = 0;

    syncActivityTubes(stateRef.current.selectedGames);

    const renderFrame = (now) => {
      const delta = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += delta;

      const { gameMode: activeMode, selectedGames: games, isAbsorbing: absorbing } = stateRef.current;
      targetColor.setHex(MODE_COLORS[activeMode] || MODE_COLORS.default);
      currentColor.lerp(targetColor, Math.min(1, delta * 6));

      seamGlowMat.color.copy(currentColor);
      seamGlowMat.emissive.copy(currentColor);
      coreLight.color.copy(currentColor);

      if (!absorbing) {
        syncActivityTubes(games);
      }

      if (absorbing && !wasAbsorbing) {
        wasAbsorbing = true;
        absorbStart = elapsed;
        lockAction.reset();
        lockAction.play();
      } else if (!absorbing && wasAbsorbing) {
        wasAbsorbing = false;
        seamGlowMat.emissiveIntensity = 0.95;
        coreLight.intensity = 2.4;
      }

      if (!prefersReducedMotion) {
        if (absorbing) {
          const tTotal = elapsed - absorbStart;
          const totalCount = Math.max(1, tubesGroup.children.length);

          // Accelerated counter-rotation of top (CCW) & bottom (CW) halves during lock-in
          topHalfGroup.rotation.y += delta * 2.4;
          bottomHalfGroup.rotation.y -= delta * 2.4;
          tubesGroup.rotation.y += delta * 0.9;

          tubesGroup.children.forEach((pivot) => {
            const { cartridge, index } = pivot.userData;
            // Staggered pneumatic insertion so tubes lock in sequentially
            const staggerDelay = (index / totalCount) * 0.22;
            const localP = Math.max(0, Math.min(1, (tTotal - staggerDelay) / 0.44));
            // Crisp mechanical ease-in-out cubic
            const eased = localP < 0.5
              ? 4 * localP * localP * localP
              : 1 - Math.pow(-2 * localP + 2, 3) / 2;

            cartridge.position.x = THREE.MathUtils.lerp(HOVER_RADIUS, DOCKED_RADIUS, eased);
            // Shrink subtly once fully seated inside the core
            const seatShrink = localP > 0.82 ? THREE.MathUtils.lerp(1, 0.25, (localP - 0.82) / 0.18) : 1;
            cartridge.scale.set(seatShrink, seatShrink, seatShrink);
          });

          // Core energy surge as tubes lock in
          const surgeP = Math.min(1, tTotal / 0.72);
          const surge = Math.sin(surgeP * Math.PI);
          seamGlowMat.emissiveIntensity = 0.95 + surge * 2.5;
          coreLight.intensity = 2.4 + surge * 4.5;
        } else {
          // Top half counter-clockwise (+Y), bottom half clockwise (-Y)
          topHalfGroup.rotation.y += delta * 0.65;
          bottomHalfGroup.rotation.y -= delta * 0.65;
          tubesGroup.rotation.y += delta * 0.22;
          rootGroup.rotation.x += (pointer.y * 0.18 - rootGroup.rotation.x) * Math.min(1, delta * 5);

          tubesGroup.children.forEach((pivot) => {
            const { cartridge, phase } = pivot.userData;
            const breathe = Math.sin(elapsed * 2.4 + phase) * 0.08;
            cartridge.position.x = HOVER_RADIUS + breathe;
            cartridge.scale.set(1, 1, 1);
          });
        }
      }

      mixer.update(delta);
      renderer.render(scene, camera);
    };

    if (prefersReducedMotion) {
      renderFrame(performance.now());
    } else {
      renderer.setAnimationLoop(renderFrame);
    }

    return () => {
      renderer.setAnimationLoop(null);
      resizeObserver.disconnect();
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerleave', handlePointerLeave);
      mixer.stopAllAction();
      mixer.uncacheRoot(coreGroup);
      darkChassisMat.dispose();
      seamGlowMat.dispose();
      halfBodyGeo.dispose();
      halfSeamV1Geo.dispose();
      halfSeamV2Geo.dispose();
      seamDiskGeo.dispose();
      neckGeo.dispose();
      knobGeo.dispose();
      collarGeo.dispose();
      tubeGlassGeo.dispose();
      capGeo.dispose();
      capMat.dispose();
      goldCapMat.dispose();
      basicTubeMat.dispose();
      premiumTubeMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleClick = () => {
    triggerPulseRef.current?.();
    onBuzzerClick?.();
  };

  if (webglUnavailable) {
    return (
      <div className="w-full h-full flex items-center justify-center text-xs text-gsc-text-muted">
        3D Puzzle Core Ready
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleClick();
        }
      }}
      title="Click the 3D Puzzle Core to test the lock pulse"
      aria-label="Interactive 3D Puzzle Reactor Core"
      className="w-full h-full cursor-pointer select-none outline-none"
    />
  );
}

export default function SettingsStage3D({
  gameMode,
  selectedGames = [],
  isAbsorbing = false,
  onBuzzerClick
}) {
  const splineUrl = import.meta.env.VITE_SPLINE_SETTINGS_URL || '';

  return (
    <div className="w-full h-40 rounded-xl gsc-stage-3d relative overflow-hidden">
      <SplineSceneEmbed
        sceneUrl={splineUrl}
        fallback={
          <ThreePuzzleCoreCanvas
            gameMode={gameMode}
            selectedGames={selectedGames}
            isAbsorbing={isAbsorbing}
            onBuzzerClick={onBuzzerClick}
          />
        }
      />
    </div>
  );
}
