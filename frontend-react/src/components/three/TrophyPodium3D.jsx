import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import SplineSceneEmbed from './SplineSceneEmbed';

/**
 * Interactive 3D Golden Championship Trophy & 3-Tier Broadcast Podium (`WinnerStage.jsx`).
 * Implements `threejs-animation` (AnimationMixer + AnimationClip + LatheGeometry trophy + studio lighting)
 * and `spline-3d-integration` (optional VITE_SPLINE_PODIUM_URL with graceful Three.js fallback).
 */
function ThreeTrophyCanvas() {
  const mountRef = useRef(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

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

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 240;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 2.2, 6.4);
    camera.lookAt(0, 0.55, 0);

    // Warm Broadcast Gala 3-Point Lighting
    const ambient = new THREE.AmbientLight(0xfffbeb, 0.55);
    scene.add(ambient);

    const keyGold = new THREE.DirectionalLight(0xfde68a, 2.4);
    keyGold.position.set(4, 7, 5);
    scene.add(keyGold);

    const rimIndigo = new THREE.PointLight(0x818cf8, 2.2, 18);
    rimIndigo.position.set(-4.5, 3, -3);
    scene.add(rimIndigo);

    const warmFill = new THREE.PointLight(0xf59e0b, 2.0, 14);
    warmFill.position.set(3, 1.5, 3.5);
    scene.add(warmFill);

    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    // 3-Tier Championship Podium (1st Gold Center, 2nd Silver Left, 3rd Bronze Right)
    const podiumMatBase = new THREE.MeshStandardMaterial({
      color: 0x131826,
      metalness: 0.6,
      roughness: 0.3
    });

    const tier1Geo = new THREE.BoxGeometry(1.5, 1.05, 1.35);
    const tier2Geo = new THREE.BoxGeometry(1.25, 0.72, 1.2);
    const tier3Geo = new THREE.BoxGeometry(1.25, 0.48, 1.2);

    const tier1 = new THREE.Mesh(tier1Geo, podiumMatBase);
    tier1.position.set(0, -0.58, 0);
    const tier2 = new THREE.Mesh(tier2Geo, podiumMatBase);
    tier2.position.set(-1.38, -0.75, 0);
    const tier3 = new THREE.Mesh(tier3Geo, podiumMatBase);
    tier3.position.set(1.38, -0.87, 0);
    stageGroup.add(tier1, tier2, tier3);

    // Metallic Top Plates (Gold, Silver, Bronze)
    const goldPlateMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0x92400e, emissiveIntensity: 0.35, metalness: 0.85, roughness: 0.2 });
    const silverPlateMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, emissive: 0x334155, emissiveIntensity: 0.2, metalness: 0.85, roughness: 0.22 });
    const bronzePlateMat = new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0x78350f, emissiveIntensity: 0.2, metalness: 0.8, roughness: 0.28 });

    const cap1Geo = new THREE.BoxGeometry(1.54, 0.08, 1.39);
    const cap2Geo = new THREE.BoxGeometry(1.29, 0.08, 1.24);
    const cap1 = new THREE.Mesh(cap1Geo, goldPlateMat);
    cap1.position.set(0, -0.02, 0);
    const cap2 = new THREE.Mesh(cap2Geo, silverPlateMat);
    cap2.position.set(-1.38, -0.35, 0);
    const cap3 = new THREE.Mesh(cap2Geo, bronzePlateMat);
    cap3.position.set(1.38, -0.59, 0);
    stageGroup.add(cap1, cap2, cap3);

    // Sculpted 3D Golden Trophy (LatheGeometry + Twin Handles + Star Finial)
    const trophyGroup = new THREE.Group();
    trophyGroup.position.set(0, 0.32, 0);
    stageGroup.add(trophyGroup);

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.28,
      metalness: 0.92,
      roughness: 0.14
    });

    const chalicePoints = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.42, 0.0),
      new THREE.Vector2(0.36, 0.14),
      new THREE.Vector2(0.14, 0.26),
      new THREE.Vector2(0.11, 0.58),
      new THREE.Vector2(0.24, 0.72),
      new THREE.Vector2(0.56, 1.05),
      new THREE.Vector2(0.62, 1.52),
      new THREE.Vector2(0.52, 1.52),
      new THREE.Vector2(0.45, 1.08),
      new THREE.Vector2(0.0, 0.88)
    ];
    const chaliceGeo = new THREE.LatheGeometry(chalicePoints, 40);
    const chaliceMesh = new THREE.Mesh(chaliceGeo, goldMat);
    trophyGroup.add(chaliceMesh);

    const handleGeo = new THREE.TorusGeometry(0.28, 0.045, 12, 32, Math.PI * 1.15);
    const leftHandle = new THREE.Mesh(handleGeo, goldMat);
    leftHandle.position.set(-0.52, 1.18, 0);
    leftHandle.rotation.z = Math.PI * 0.45;
    const rightHandle = new THREE.Mesh(handleGeo, goldMat);
    rightHandle.position.set(0.52, 1.18, 0);
    rightHandle.rotation.z = -Math.PI * 0.55;
    trophyGroup.add(leftHandle, rightHandle);

    const crownGemGeo = new THREE.OctahedronGeometry(0.22, 0);
    const crownGemMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
      metalness: 0.6,
      roughness: 0.1
    });
    const crownGem = new THREE.Mesh(crownGemGeo, crownGemMat);
    crownGem.position.set(0, 1.85, 0);
    trophyGroup.add(crownGem);

    // Floating Golden Sparkles (THREE.Points)
    const particleCount = 48;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2;
      const radius = 1.1 + (i % 5) * 0.35;
      particlePositions[i * 3] = Math.cos(angle) * radius;
      particlePositions[i * 3 + 1] = -0.2 + ((i * 0.37) % 2.6);
      particlePositions[i * 3 + 2] = Math.sin(angle) * radius;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0xfde68a,
      size: 0.08,
      transparent: true,
      opacity: 0.85
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    stageGroup.add(particles);

    // Keyframe AnimationMixer + AnimationClip for smooth Trophy Levitation
    const mixer = new THREE.AnimationMixer(trophyGroup);
    const floatTrack = new THREE.NumberKeyframeTrack(
      '.position[y]',
      [0, 1.4, 2.8],
      [0.24, 0.44, 0.24]
    );
    floatTrack.setInterpolation(THREE.InterpolateSmooth);
    const floatClip = new THREE.AnimationClip('trophyFloat', 2.8, [floatTrack]);
    mixer.clipAction(floatClip).play();

    // Interactive Drag-to-Spin
    let isDragging = false;
    let prevX = 0;
    let spinVelocity = 0;

    const onPointerDown = (e) => {
      isDragging = true;
      prevX = e.clientX;
    };
    const onPointerMove = (e) => {
      if (!isDragging) return;
      const dx = e.clientX - prevX;
      prevX = e.clientX;
      stageGroup.rotation.y += dx * 0.012;
      spinVelocity = dx * 0.004;
    };
    const onPointerUp = () => {
      isDragging = false;
    };

    container.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(120, entry.contentRect.width);
        const h = Math.max(120, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    let lastTime = performance.now();
    const renderLoop = (now) => {
      const delta = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!prefersReducedMotion) {
        mixer.update(delta);
        trophyGroup.rotation.y += delta * 0.65;
        crownGem.rotation.y -= delta * 1.4;
        particles.rotation.y += delta * 0.22;

        if (!isDragging) {
          stageGroup.rotation.y += spinVelocity;
          spinVelocity *= 0.94;
        }
      }

      renderer.render(scene, camera);
    };

    if (prefersReducedMotion) {
      renderLoop(performance.now());
    } else {
      renderer.setAnimationLoop(renderLoop);
    }

    return () => {
      renderer.setAnimationLoop(null);
      resizeObserver.disconnect();
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      mixer.stopAllAction();
      mixer.uncacheRoot(trophyGroup);
      podiumMatBase.dispose();
      tier1Geo.dispose();
      tier2Geo.dispose();
      tier3Geo.dispose();
      goldPlateMat.dispose();
      silverPlateMat.dispose();
      bronzePlateMat.dispose();
      cap1Geo.dispose();
      cap2Geo.dispose();
      goldMat.dispose();
      chaliceGeo.dispose();
      handleGeo.dispose();
      crownGemGeo.dispose();
      crownGemMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglUnavailable) {
    return null;
  }

  return (
    <div
      ref={mountRef}
      title="Drag horizontally to spin the 3D Championship Trophy"
      aria-label="Interactive 3D Championship Trophy and Podium"
      className="w-full h-full cursor-grab active:cursor-grabbing select-none"
    />
  );
}

export default function TrophyPodium3D() {
  const splineUrl = import.meta.env.VITE_SPLINE_PODIUM_URL || '';

  return (
    <div className="w-full max-w-md h-56 sm:h-64 rounded-2xl gsc-stage-3d border-amber-500/35 relative overflow-hidden mb-6">
      <SplineSceneEmbed sceneUrl={splineUrl} fallback={<ThreeTrophyCanvas />} />
      <span className="absolute bottom-2.5 right-3 text-[10px] font-mono font-bold uppercase tracking-wider text-gsc-text-muted bg-gsc-canvas/80 px-2 py-0.5 rounded border border-gsc-border-subtle pointer-events-none">
        {splineUrl ? 'Spline 3D Podium' : 'Drag to Spin 3D'}
      </span>
    </div>
  );
}
