import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { AgentActivity } from "../../types/api";

export const SPHERE_VISUAL_SCALE = 0.48;

/**
 * In Three.js right-handed coordinates (+X right, +Y up, +Z toward viewer),
 * positive rotation around +Z moves 12 o'clock (0, 1, 0) toward 9 o'clock (-1, 0, 0),
 * which is strictly ANTICLOCKWISE when looking directly at the front-facing ring.
 */
export function computeNextAnticlockwiseRotation(
  currentZ: number,
  deltaSeconds: number,
  speedRadPerSec: number,
): number {
  const safeDelta = Math.max(0, Math.min(deltaSeconds, 0.1));
  return currentZ + safeDelta * Math.abs(speedRadPerSec);
}

function createGlowSprite(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.35, "rgba(229,240,239,0.75)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(canvas);
}

function seeded(i: number): number {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function torusPoint(majorR: number, minorR: number, u: number, v: number): THREE.Vector3 {
  const ring = majorR + minorR * Math.cos(v);
  return new THREE.Vector3(ring * Math.cos(u), ring * Math.sin(u), minorR * Math.sin(v));
}

interface NeuralSphereProps {
  activity: AgentActivity;
}

const AGENT_COLORS: Record<string, THREE.Color> = {
  complaints: new THREE.Color("#E5A94D"),
  posting: new THREE.Color("#78E8E0"),
  funnel: new THREE.Color("#A78BFA"),
  audience_research: new THREE.Color("#35B8A9"),
  router: new THREE.Color("#E5F0EF"),
};

export function NeuralSphere({ activity }: NeuralSphereProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const activityRef = useRef<AgentActivity>(activity);
  const pointerTiltRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    activityRef.current = activity;
  }, [activity]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 320;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0, 2.85);

    const sphereGroup = new THREE.Group();
    sphereGroup.scale.setScalar(SPHERE_VISUAL_SCALE);
    scene.add(sphereGroup);

    // Tilted holder inside sphereGroup so the hollow torus center is clearly visible
    // while sphereGroup.rotation.z spins strictly anticlockwise in screen space.
    const torusTiltGroup = new THREE.Group();
    torusTiltGroup.rotation.set(0.24, -0.34, 0);
    sphereGroup.add(torusTiltGroup);

    const white = new THREE.Color("#E5F0EF");
    const cyan = new THREE.Color("#78E8E0");
    const teal = new THREE.Color("#35B8A9");
    const amber = new THREE.Color("#E5A94D");
    const violet = new THREE.Color("#A78BFA");
    const magenta = new THREE.Color("#E879A9");

    const MAJOR_R = 1.18;
    const MINOR_R = 0.62; // Inner hollow radius = 1.18 - 0.62 = 0.56; outer = 1.80

    // 1. Toroidal multi-layer luminous particle cloud (2,400 nodes, hollow center)
    const totalPoints = 2400;
    const positions = new Float32Array(totalPoints * 3);
    const colors = new Float32Array(totalPoints * 3);
    const baseColors = new Float32Array(totalPoints * 3);
    const pointAgentIndex = new Uint8Array(totalPoints);

    const goldenRatio = (1 + Math.sqrt(5)) / 2;

    for (let i = 0; i < totalPoints; i++) {
      const u = ((i / totalPoints) * Math.PI * 2) + seeded(i) * 0.18;
      const v = (((i * goldenRatio) % 1) * Math.PI * 2);
      const rLayer = MINOR_R * (0.72 + (i % 5) * 0.075);

      const pt = torusPoint(MAJOR_R, rLayer, u, v);
      positions[i * 3] = pt.x;
      positions[i * 3 + 1] = pt.y;
      positions[i * 3 + 2] = pt.z;

      pointAgentIndex[i] = i % 4;

      let c = white;
      if (i % 3 === 0) c = cyan;
      else if (i % 5 === 0) c = teal;
      if (pt.y < -0.95 && i % 9 === 0) c = amber;
      else if (i % 29 === 0) c = violet;
      else if (i % 71 === 0) c = magenta;

      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
      baseColors[i * 3] = c.r;
      baseColors[i * 3 + 1] = c.g;
      baseColors[i * 3 + 2] = c.b;
    }

    const spriteTex = createGlowSprite();
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const particleMat = new THREE.PointsMaterial({
      size: 0.032,
      map: spriteTex ?? undefined,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    torusTiltGroup.add(new THREE.Points(particleGeo, particleMat));

    // 2. Sweeping toroidal connectome pathways (320 curved arcs wrapping around the ring, leaving middle hollow)
    const arcPositions: number[] = [];
    const arcColors: number[] = [];
    const arcSegments = 20;
    const arcCount = 320;

    for (let i = 0; i < arcCount; i++) {
      const u1 = seeded(i * 3 + 1) * Math.PI * 2;
      const v1 = seeded(i * 3 + 2) * Math.PI * 2;
      // Sweep along the torus ring (between 35° and 135° around u) and twist around v
      const du = (0.6 + seeded(i * 5 + 3) * 1.7) * (i % 2 === 0 ? 1 : -1);
      const dv = (seeded(i * 7 + 4) - 0.5) * 3.2;
      const rBand = MINOR_R * (0.76 + seeded(i * 11) * 0.28);

      let arcColor = i % 3 === 0 ? white : cyan;
      if (i % 9 === 0) arcColor = teal;
      else if (i % 19 === 0) arcColor = amber;
      else if (i % 23 === 0) arcColor = violet;

      let prev = torusPoint(MAJOR_R, rBand, u1, v1);
      for (let s = 1; s <= arcSegments; s++) {
        const t = s / arcSegments;
        const curr = torusPoint(MAJOR_R, rBand, u1 + du * t, v1 + dv * t);
        arcPositions.push(prev.x, prev.y, prev.z, curr.x, curr.y, curr.z);
        arcColors.push(arcColor.r, arcColor.g, arcColor.b, arcColor.r, arcColor.g, arcColor.b);
        prev = curr;
      }
    }

    const arcGeo = new THREE.BufferGeometry();
    arcGeo.setAttribute("position", new THREE.Float32BufferAttribute(arcPositions, 3));
    arcGeo.setAttribute("color", new THREE.Float32BufferAttribute(arcColors, 3));
    const arcMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    torusTiltGroup.add(new THREE.LineSegments(arcGeo, arcMat));

    // 3. Outer radial synapse spikes extending outward from the outer torus rim
    const spikePositions: number[] = [];
    const spikeTipPositions: number[] = [];
    const spikeCount = 130;
    for (let i = 0; i < spikeCount; i++) {
      const u = (i / spikeCount) * Math.PI * 2 + seeded(i * 13) * 0.08;
      const v = (seeded(i * 17) - 0.5) * 1.3; // concentrated on outer rim (cos(v) > 0)
      const base = torusPoint(MAJOR_R, MINOR_R, u, v);
      const centerOnRing = new THREE.Vector3(MAJOR_R * Math.cos(u), MAJOR_R * Math.sin(u), 0);
      const outward = base.clone().sub(centerOnRing).normalize();
      const tip = base.clone().add(outward.multiplyScalar(0.18 + seeded(i * 19) * 0.16));

      spikePositions.push(base.x, base.y, base.z, tip.x, tip.y, tip.z);
      spikeTipPositions.push(tip.x, tip.y, tip.z);
    }

    const spikeGeo = new THREE.BufferGeometry();
    spikeGeo.setAttribute("position", new THREE.Float32BufferAttribute(spikePositions, 3));
    const spikeMat = new THREE.LineBasicMaterial({
      color: white,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    torusTiltGroup.add(new THREE.LineSegments(spikeGeo, spikeMat));

    const spikeTipGeo = new THREE.BufferGeometry();
    spikeTipGeo.setAttribute("position", new THREE.Float32BufferAttribute(spikeTipPositions, 3));
    const spikeTipMat = new THREE.PointsMaterial({
      size: 0.03,
      color: white,
      map: spriteTex ?? undefined,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    torusTiltGroup.add(new THREE.Points(spikeTipGeo, spikeTipMat));

    // 4. Fine outer orbital guide ring (no solid core, preserving the hollow center)
    const ringGeo = new THREE.RingGeometry(1.88, 1.896, 128);
    const ringMat = new THREE.MeshBasicMaterial({
      color: teal,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
    });
    sphereGroup.add(new THREE.Mesh(ringGeo, ringMat));

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      pointerTiltRef.current = { x: ny * 0.22, y: nx * 0.22 };
    };
    const onPointerLeave = () => {
      pointerTiltRef.current = { x: 0, y: 0 };
    };
    container.addEventListener("pointermove", onPointerMove);
    container.addEventListener("pointerleave", onPointerLeave);

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    let rafId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      const current = activityRef.current;
      const isProcessing = current.state === "processing";
      const isError = current.state === "failed";
      const baseSpeed = reducedMotion ? 0.04 : isProcessing ? 0.26 : 0.14;

      // Continuous ANTICLOCKWISE rotation around +Z
      sphereGroup.rotation.z = computeNextAnticlockwiseRotation(sphereGroup.rotation.z, dt, baseSpeed);
      const targetX = Math.sin(now * 0.00025) * 0.1 + pointerTiltRef.current.x;
      const targetY = Math.cos(now * 0.00018) * 0.1 + pointerTiltRef.current.y;
      sphereGroup.rotation.x += (targetX - sphereGroup.rotation.x) * 0.06;
      sphereGroup.rotation.y += (targetY - sphereGroup.rotation.y) * 0.06;

      arcMat.opacity = isProcessing ? 0.42 : 0.28;
      spikeMat.opacity = isProcessing ? 0.46 : 0.3;
      ringMat.opacity = isProcessing ? 0.44 : 0.24;

      if (isError) {
        ringMat.color.set("#f87171");
      } else if (current.agentId && AGENT_COLORS[current.agentId]) {
        ringMat.color.copy(AGENT_COLORS[current.agentId]);
      } else {
        ringMat.color.copy(teal);
      }

      const activeCluster =
        current.agentId === "complaints"
          ? 0
          : current.agentId === "posting"
            ? 1
            : current.agentId === "funnel"
              ? 2
              : current.agentId === "audience_research"
                ? 3
                : -1;

      const colorAttr = particleGeo.getAttribute("color") as THREE.BufferAttribute;
      const arr = colorAttr.array as Float32Array;
      const highlightColor = current.agentId ? AGENT_COLORS[current.agentId] || cyan : cyan;

      for (let i = 0; i < totalPoints; i++) {
        const idx = i * 3;
        if (isProcessing && activeCluster !== -1 && pointAgentIndex[i] === activeCluster) {
          arr[idx] = highlightColor.r;
          arr[idx + 1] = highlightColor.g;
          arr[idx + 2] = highlightColor.b;
        } else {
          arr[idx] = baseColors[idx];
          arr[idx + 1] = baseColors[idx + 1];
          arr[idx + 2] = baseColors[idx + 2];
        }
      }
      colorAttr.needsUpdate = true;

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 320;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);
    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(handleResize) : null;
    resizeObserver?.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerleave", onPointerLeave);
      resizeObserver?.disconnect();
      spriteTex?.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      arcGeo.dispose();
      arcMat.dispose();
      spikeGeo.dispose();
      spikeMat.dispose();
      spikeTipGeo.dispose();
      spikeTipMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="neural-sphere"
      data-rotation-direction="anticlockwise"
      data-sphere-scale={String(SPHERE_VISUAL_SCALE)}
      data-agent-state={activity.state}
      data-active-agent={activity.agentId || "idle"}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
    >
      {webglUnavailable && (
        <svg
          viewBox="0 0 200 200"
          aria-label="Neural Torus Fallback"
          style={{ width: "100%", height: "100%", opacity: 0.7 }}
        >
          <circle cx="100" cy="100" r="34.56" fill="none" stroke="#35B8A9" strokeWidth="0.7" strokeDasharray="3 4" />
          <circle cx="100" cy="100" r="13.4" fill="none" stroke="#78E8E0" strokeWidth="0.5" />
        </svg>
      )}
    </div>
  );
}
