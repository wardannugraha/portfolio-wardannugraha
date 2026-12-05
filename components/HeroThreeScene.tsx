"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

interface HeroThreeSceneProps {
  containerRef: React.RefObject<HTMLElement | null>;
}

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uMouse;
  uniform float uHover;
  uniform float uPixelRatio;
  uniform float uRippleAge;
  uniform vec3 uRippleOrigin;
  uniform float uCamZ;

  attribute float aScale;
  attribute float aPhase;
  attribute vec3 aRandomDir;

  varying float vEnergy;
  varying float vHoverGlow;
  varying float vDepth;
  varying float vPhase;
  varying float vCenterFade;

  void main() {
    vec3 pos = position;

    // 1. Continuous organic harmonic breathing along curve phase
    float wave = sin(aPhase * 6.2831853 + uTime * 1.15) * 0.11;
    float microFloat = cos(uTime * 0.85 + aPhase * 12.566) * 0.045;
    pos += aRandomDir * (wave + microFloat);

    // 2. Subtle travelling energy pulse around the Torus-Knot loop
    float pulseWave = pow(0.5 + 0.5 * sin(aPhase * 6.2831853 - uTime * 1.6), 4.0);

    // 3. Transform local particle to world-space for perspective-accurate cursor physics
    vec4 worldPos = modelMatrix * vec4(pos, 1.0);

    float depthFactor = max((uCamZ - worldPos.z) / max(uCamZ, 0.1), 0.15);
    vec2 cursorAtDepth = uMouse.xy * depthFactor;
    float distToMouse = distance(worldPos.xy, cursorAtDepth);
    float mouseRadius = 2.35;
    float influence = (1.0 - smoothstep(0.0, mouseRadius, distToMouse)) * uHover;

    // Tactile 3D magnetic swell & tangential swirl near cursor
    vec2 toParticle = worldPos.xy - cursorAtDepth;
    float lenXY = max(length(toParticle), 0.001);
    vec2 radialDir = toParticle / lenXY;
    vec2 swirlDir = vec2(-radialDir.y, radialDir.x);

    worldPos.xy += (radialDir * 0.50 + swirlDir * 0.34) * influence;
    worldPos.z += 0.68 * influence;

    // 4. Shockwave ripple when clicking Hero backdrop
    float rippleGlow = 0.0;
    if (uRippleAge >= 0.0 && uRippleAge < 2.2) {
      vec2 rippleAtDepth = uRippleOrigin.xy * depthFactor;
      float rippleDist = distance(worldPos.xy, rippleAtDepth);
      float rippleFront = uRippleAge * 4.2;
      float ringBand = exp(-pow((rippleDist - rippleFront) * 1.65, 2.0)) * (1.0 - uRippleAge / 2.2);
      worldPos.z += ringBand * 0.65;
      worldPos.xy += radialDir * ringBand * 0.22;
      rippleGlow = ringBand;
    }

    vec4 mvPosition = viewMatrix * worldPos;
    gl_Position = projectionMatrix * mvPosition;

    // Crisp particle sizing with strong, obvious magnetic hover reaction
    float focusScale = 1.0 + influence * 1.15 + pulseWave * 0.35 + rippleGlow * 0.75;
    float pointSize = aScale * focusScale * uPixelRatio * (162.0 / max(-mvPosition.z, 1.2));
    gl_PointSize = clamp(pointSize, 1.8, 28.0);

    // Subtle Center Quiet Zone protecting the upper headline & subheading while keeping lower Bento backdrop vibrant
    vec2 centerEllipse = vec2(worldPos.x / 2.05, (worldPos.y - 0.36) / 1.15);
    vCenterFade = smoothstep(0.32, 1.30, length(centerEllipse));

    vEnergy = clamp(pulseWave * 0.8 + rippleGlow * 0.85, 0.0, 1.0);
    vHoverGlow = influence;
    vDepth = clamp((-mvPosition.z - 2.5) / 8.0, 0.0, 1.0);
    vPhase = aPhase;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform float uIsDark;
  uniform float uTime;

  varying float vEnergy;
  varying float vHoverGlow;
  varying float vDepth;
  varying float vPhase;
  varying float vCenterFade;

  void main() {
    // Crisp glowing particle bead (sharper core edge, zero washed-out haze)
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;

    float core = smoothstep(0.49, 0.20, dist);
    float crispCenter = smoothstep(0.26, 0.04, dist);

    // Rich saturated creative-tech palette (vibrant jewel tones without turning harsh white)
    vec3 darkBase = vec3(0.36, 0.26, 0.70);     // Royal indigo-violet
    vec3 darkPulse = vec3(0.16, 0.70, 0.96);    // Crisp electric cyan-blue
    vec3 darkHot = vec3(0.95, 0.30, 0.78);      // Luminous orchid-magenta

    vec3 lightBase = vec3(0.28, 0.23, 0.58);    // Deep indigo ink
    vec3 lightPulse = vec3(0.40, 0.22, 0.90);   // Vivid royal violet
    vec3 lightHot = vec3(0.88, 0.14, 0.48);     // Crisp magenta-rose

    vec3 baseCol = mix(lightBase, darkBase, uIsDark);
    vec3 pulseCol = mix(lightPulse, darkPulse, uIsDark);
    vec3 hotCol = mix(lightHot, darkHot, uIsDark);

    // Blend base -> flowing pulse -> cursor hover chroma
    float chromaWave = 0.5 + 0.5 * sin(vPhase * 6.2831853 + uTime * 0.7);
    vec3 mixedColor = mix(baseCol, pulseCol, vEnergy * 0.78 + chromaWave * 0.18);
    mixedColor = mix(mixedColor, hotCol, clamp(vHoverGlow * 1.15, 0.0, 1.0));

    // Chromatic inner-core pinch so dots pop clearly instead of looking dim/blurred
    vec3 coreAccent = mix(pulseCol, hotCol, clamp(vHoverGlow * 1.1, 0.0, 1.0));
    mixedColor = mix(mixedColor, coreAccent * 1.18, crispCenter * (0.45 * uIsDark + 0.40 * vHoverGlow));

    float depthFade = mix(1.0, 0.34, vDepth);
    float quietZone = mix(0.28, 1.0, clamp(vCenterFade + vHoverGlow * 0.85, 0.0, 1.0));
    float baseAlpha = mix(0.54, 0.42, uIsDark);
    float alpha = core * (baseAlpha + vEnergy * 0.24 + vHoverGlow * 0.46) * depthFade * quietZone;

    gl_FragColor = vec4(mixedColor, clamp(alpha, 0.0, mix(0.84, 0.76, uIsDark)));
  }
`;

/**
 * Interactive Three.js WebGL Hero Centerpiece:
 * - Sculpted 3D Torus-Knot Particle Field powered by custom GLSL vertex/fragment shaders
 * - Concentric floating 3D gyroscope wireframe rings & inner wireframe mesh
 * - Real-time mouse 3D cursor swirl/illumination, parallax inertia, & click shockwave
 * - Automatically pauses via IntersectionObserver when scrolled off-screen
 */
export default function HeroThreeScene({ containerRef }: HeroThreeSceneProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const mount = mountRef.current;
    if (!container || !mount) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      // Fail gracefully if WebGL is unavailable on device
      return;
    }

    const isMobile = window.innerWidth < 768;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);

    const bounds = container.getBoundingClientRect();
    const width = Math.max(bounds.width, 1);
    const height = Math.max(bounds.height, 1);
    renderer.setSize(width, height);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0, isMobile ? 8.8 : 6.9);

    // Master sculpture group slightly lowered so bottom loops glide cleanly behind frosted Bento cards
    const sculptureGroup = new THREE.Group();
    sculptureGroup.position.set(0, -0.04, 0);
    scene.add(sculptureGroup);

    // =========================================================================
    // 1. Sculpted 3D Torus-Knot Particle Cloud (Custom GLSL Shader)
    // =========================================================================
    const mainCount = isMobile ? 1400 : 3200;
    const dustCount = isMobile ? 180 : 420;
    const totalCount = mainCount + dustCount;

    const positions = new Float32Array(totalCount * 3);
    const scales = new Float32Array(totalCount);
    const phases = new Float32Array(totalCount);
    const randomDirs = new Float32Array(totalCount * 3);

    // Parametric Torus-Knot curve (p=2, q=3) sized to frame the Hero headline from the perimeter
    const p = 2;
    const q = 3;
    const majorR = 2.35;
    const minorR = 0.68;

    const tmpPos = new THREE.Vector3();
    const tmpNext = new THREE.Vector3();
    const tangent = new THREE.Vector3();
    const normal = new THREE.Vector3();
    const binormal = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);

    const evalKnot = (t: number, target: THREE.Vector3) => {
      const r = majorR + minorR * Math.cos(q * t);
      target.set(
        r * Math.cos(p * t),
        r * Math.sin(p * t),
        minorR * Math.sin(q * t) * 1.25
      );
    };

    for (let i = 0; i < mainCount; i++) {
      const phase = i / mainCount;
      const t = phase * Math.PI * 2;
      evalKnot(t, tmpPos);
      evalKnot(t + 0.01, tmpNext);

      tangent.subVectors(tmpNext, tmpPos).normalize();
      normal.crossVectors(tangent, up);
      if (normal.lengthSq() < 0.001) normal.set(1, 0, 0);
      normal.normalize();
      binormal.crossVectors(tangent, normal).normalize();

      // Distribute points within tubular ribbon around the knot spine
      const tubeAngle = Math.random() * Math.PI * 2;
      const tubeSpread = Math.pow(Math.random(), 0.75) * 0.44;
      const offsetX =
        normal.x * Math.cos(tubeAngle) * tubeSpread +
        binormal.x * Math.sin(tubeAngle) * tubeSpread;
      const offsetY =
        normal.y * Math.cos(tubeAngle) * tubeSpread +
        binormal.y * Math.sin(tubeAngle) * tubeSpread;
      const offsetZ =
        normal.z * Math.cos(tubeAngle) * tubeSpread +
        binormal.z * Math.sin(tubeAngle) * tubeSpread;

      const idx3 = i * 3;
      positions[idx3] = tmpPos.x + offsetX;
      positions[idx3 + 1] = tmpPos.y + offsetY;
      positions[idx3 + 2] = tmpPos.z + offsetZ;

      const dirVec = new THREE.Vector3(offsetX, offsetY, offsetZ);
      if (dirVec.lengthSq() < 0.0001) dirVec.set(0, 1, 0);
      dirVec.normalize();
      randomDirs[idx3] = dirVec.x;
      randomDirs[idx3 + 1] = dirVec.y;
      randomDirs[idx3 + 2] = dirVec.z;

      scales[i] = 0.55 + Math.random() * 1.15;
      phases[i] = phase;
    }

    // Ambient outer floating space sparks spanning behind Hero cards & parallax planes
    for (let j = 0; j < dustCount; j++) {
      const i = mainCount + j;
      const idx3 = i * 3;
      const r = 2.6 + Math.random() * 4.2;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = r * Math.sin(phi) * Math.sin(theta) * 0.88 - 0.25;
      const z = r * Math.cos(phi) - 1.0;

      positions[idx3] = x;
      positions[idx3 + 1] = y;
      positions[idx3 + 2] = z;

      randomDirs[idx3] = (Math.random() - 0.5) * 2;
      randomDirs[idx3 + 1] = (Math.random() - 0.5) * 2;
      randomDirs[idx3 + 2] = (Math.random() - 0.5) * 2;

      scales[i] = 0.55 + Math.random() * 0.95;
      phases[i] = Math.random();
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));
    particleGeo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    particleGeo.setAttribute("aRandomDir", new THREE.BufferAttribute(randomDirs, 3));

    const getIsDark = () => document.documentElement.classList.contains("dark");
    const initialDark = getIsDark();

    const uniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector3(0, 0, 0) },
      uHover: { value: 0 },
      uPixelRatio: { value: dpr },
      uIsDark: { value: initialDark ? 1.0 : 0.0 },
      uRippleAge: { value: -1.0 },
      uRippleOrigin: { value: new THREE.Vector3(0, 0, 0) },
      uCamZ: { value: camera.position.z },
    };

    const particleMat = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: initialDark ? THREE.AdditiveBlending : THREE.NormalBlending,
    });

    const particleCloud = new THREE.Points(particleGeo, particleMat);
    sculptureGroup.add(particleCloud);

    // =========================================================================
    // 2. Architectural Wireframe Torus-Knot, Precision Spline & Gyroscope Rings
    // =========================================================================
    const knotMeshGeo = new THREE.TorusKnotGeometry(2.28, 0.34, 108, 6, 2, 3);
    const knotWireGeo = new THREE.WireframeGeometry(knotMeshGeo);
    const knotWireMat = new THREE.LineBasicMaterial({
      color: initialDark ? 0x9d7cff : 0x4338ca,
      transparent: true,
      opacity: initialDark ? 0.08 : 0.08,
    });
    const knotWire = new THREE.LineSegments(knotWireGeo, knotWireMat);
    sculptureGroup.add(knotWire);

    // Smooth precision spline spine tracing the knot core
    const spineSegments = 220;
    const spinePoints: THREE.Vector3[] = [];
    for (let i = 0; i < spineSegments; i++) {
      const t = (i / spineSegments) * Math.PI * 2;
      const pt = new THREE.Vector3();
      evalKnot(t, pt);
      spinePoints.push(pt);
    }
    const knotSpineGeo = new THREE.BufferGeometry().setFromPoints(spinePoints);
    const knotSpineMat = new THREE.LineBasicMaterial({
      color: initialDark ? 0x38bdf8 : 0x3730a3,
      transparent: true,
      opacity: initialDark ? 0.20 : 0.18,
    });
    const knotSpine = new THREE.LineLoop(knotSpineGeo, knotSpineMat);
    sculptureGroup.add(knotSpine);

    const createOrbitRing = (radius: number, colorHex: number, opacity: number) => {
      const segments = 128;
      const ringPts: THREE.Vector3[] = [];
      for (let i = 0; i < segments; i++) {
        const a = (i / segments) * Math.PI * 2;
        ringPts.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(ringPts);
      const mat = new THREE.LineBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity,
      });
      return { line: new THREE.LineLoop(geo, mat), geo, mat };
    };

    const outerRingA = createOrbitRing(3.75, initialDark ? 0x38bdf8 : 0x0284c7, initialDark ? 0.21 : 0.19);
    outerRingA.line.rotation.set(0.95, 0.4, 0);
    sculptureGroup.add(outerRingA.line);

    const outerRingB = createOrbitRing(4.2, initialDark ? 0xa78bfa : 0x6d28d9, initialDark ? 0.17 : 0.16);
    outerRingB.line.rotation.set(-0.75, 0.65, 0.3);
    sculptureGroup.add(outerRingB.line);

    // Subtle calibration degree tick marks along an intermediate orbital plane
    const tickCount = 36;
    const tickPts: THREE.Vector3[] = [];
    for (let i = 0; i < tickCount; i++) {
      const a = (i / tickCount) * Math.PI * 2;
      const innerR = i % 3 === 0 ? 3.86 : 3.94;
      const outerR = 4.06;
      tickPts.push(
        new THREE.Vector3(Math.cos(a) * innerR, Math.sin(a) * innerR, 0),
        new THREE.Vector3(Math.cos(a) * outerR, Math.sin(a) * outerR, 0)
      );
    }
    const outerTicksGeo = new THREE.BufferGeometry().setFromPoints(tickPts);
    const outerTicksMat = new THREE.LineBasicMaterial({
      color: initialDark ? 0x60a5fa : 0x4f46e5,
      transparent: true,
      opacity: initialDark ? 0.15 : 0.14,
    });
    const outerTicks = new THREE.LineSegments(outerTicksGeo, outerTicksMat);
    outerTicks.rotation.set(0.95, 0.4, 0);
    sculptureGroup.add(outerTicks);

    // =========================================================================
    // 3. Theme Sync, Resize, Mouse Parallax & IntersectionObserver GPU Pause
    // =========================================================================
    const syncTheme = () => {
      const dark = getIsDark();
      uniforms.uIsDark.value = dark ? 1.0 : 0.0;
      particleMat.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
      particleMat.needsUpdate = true;

      knotWireMat.color.setHex(dark ? 0x9d7cff : 0x4338ca);
      knotSpineMat.color.setHex(dark ? 0x38bdf8 : 0x3730a3);
      outerRingA.mat.color.setHex(dark ? 0x38bdf8 : 0x0284c7);
      outerRingB.mat.color.setHex(dark ? 0xa78bfa : 0x6d28d9);
      outerTicksMat.color.setHex(dark ? 0x60a5fa : 0x4f46e5);
    };

    const themeObserver = new MutationObserver(syncTheme);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const handleResize = () => {
      const b = container.getBoundingClientRect();
      const w = Math.max(b.width, 1);
      const h = Math.max(b.height, 1);
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(w, h);
      uniforms.uPixelRatio.value = nextDpr;

      camera.aspect = w / h;
      camera.position.z = w < 768 ? 8.8 : 6.9;
      uniforms.uCamZ.value = camera.position.z;
      camera.updateProjectionMatrix();
    };
    window.addEventListener("resize", handleResize);

    // Mouse 3D projection helper
    let ndcX = 0;
    let ndcY = 0;
    let targetHover = 0;
    const targetMouse3D = new THREE.Vector3(0, 0, 0);

    const projectNdcToZ0 = (nx: number, ny: number, out: THREE.Vector3) => {
      const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov) * 0.5) * camera.position.z;
      const halfW = halfH * camera.aspect;
      out.set(nx * halfW, ny * halfH, 0);
    };

    const handleMouseMove = (e: MouseEvent) => {
      const b = container.getBoundingClientRect();
      ndcX = ((e.clientX - b.left) / Math.max(b.width, 1)) * 2 - 1;
      ndcY = -(((e.clientY - b.top) / Math.max(b.height, 1)) * 2 - 1);
      projectNdcToZ0(ndcX, ndcY, targetMouse3D);
      targetHover = 1;
    };

    const handleMouseLeave = () => {
      targetHover = 0;
      ndcX = 0;
      ndcY = 0;
    };

    const handleClick = (e: MouseEvent) => {
      // Ignore clicks on interactive buttons/links/cards so only Hero canvas clicks trigger shockwave
      const target = e.target as HTMLElement | null;
      if (target && (target.closest("a") || target.closest("button"))) return;

      const b = container.getBoundingClientRect();
      const clickNdcX = ((e.clientX - b.left) / Math.max(b.width, 1)) * 2 - 1;
      const clickNdcY = -(((e.clientY - b.top) / Math.max(b.height, 1)) * 2 - 1);
      projectNdcToZ0(clickNdcX, clickNdcY, uniforms.uRippleOrigin.value);
      uniforms.uRippleAge.value = 0.0;
    };

    container.addEventListener("mousemove", handleMouseMove);
    container.addEventListener("mouseleave", handleMouseLeave);
    container.addEventListener("click", handleClick);

    // Visibility-based loop pausing (0% GPU usage when Hero is scrolled off-screen)
    let isViewable = true;
    let animId = 0;
    const clock = new THREE.Clock();

    const observer = new IntersectionObserver(
      ([entry]) => {
        const nextVisible = entry.isIntersecting;
        if (nextVisible && !isViewable) {
          isViewable = true;
          clock.getDelta(); // Reset delta so animation doesn't jump
          animId = requestAnimationFrame(animate);
        } else {
          isViewable = nextVisible;
        }
      },
      { threshold: 0.02 }
    );
    observer.observe(container);

    const animate = () => {
      if (!isViewable) return;

      const dt = Math.min(clock.getDelta(), 0.05);
      uniforms.uTime.value += dt;

      if (uniforms.uRippleAge.value >= 0.0) {
        uniforms.uRippleAge.value += dt;
        if (uniforms.uRippleAge.value > 2.2) {
          uniforms.uRippleAge.value = -1.0;
        }
      }

      // Smooth damped cursor physics & 3D parallax
      uniforms.uHover.value += (targetHover - uniforms.uHover.value) * 0.08;
      uniforms.uMouse.value.lerp(targetMouse3D, 0.12);

      const hoverVal = uniforms.uHover.value;
      const darkNow = uniforms.uIsDark.value > 0.5;

      // Balanced architectural wireframe & orbital rings (noticeable to the eye without competing with particles)
      knotWireMat.opacity = (darkNow ? 0.08 : 0.08) + hoverVal * 0.05;
      knotSpineMat.opacity = (darkNow ? 0.20 : 0.18) + hoverVal * 0.10;
      outerRingA.mat.opacity = (darkNow ? 0.21 : 0.19) + hoverVal * 0.10;
      outerRingB.mat.opacity = (darkNow ? 0.17 : 0.16) + hoverVal * 0.09;
      outerTicksMat.opacity = (darkNow ? 0.15 : 0.14) + hoverVal * 0.08;

      // Gentle autonomous orbital rotation + interactive mouse tilt
      const t = uniforms.uTime.value;
      const targetRotX = 0.24 + Math.sin(t * 0.25) * 0.08 - ndcY * 0.24;
      const targetRotY = t * 0.14 + ndcX * 0.30;
      sculptureGroup.rotation.x += (targetRotX - sculptureGroup.rotation.x) * 0.05;
      sculptureGroup.rotation.y += (targetRotY - sculptureGroup.rotation.y) * 0.05;
      sculptureGroup.rotation.z = Math.sin(t * 0.18) * 0.08;

      const spinBoost = 1 + hoverVal * 1.4;
      outerRingA.line.rotation.z += dt * 0.14 * spinBoost;
      outerRingB.line.rotation.y -= dt * 0.11 * spinBoost;
      outerTicks.rotation.z -= dt * 0.09 * spinBoost;

      renderer.render(scene, camera);
      animId = requestAnimationFrame(animate);
    };

    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      observer.disconnect();
      themeObserver.disconnect();
      window.removeEventListener("resize", handleResize);
      container.removeEventListener("mousemove", handleMouseMove);
      container.removeEventListener("mouseleave", handleMouseLeave);
      container.removeEventListener("click", handleClick);

      particleGeo.dispose();
      particleMat.dispose();
      knotMeshGeo.dispose();
      knotWireGeo.dispose();
      knotWireMat.dispose();
      knotSpineGeo.dispose();
      knotSpineMat.dispose();
      outerRingA.geo.dispose();
      outerRingA.mat.dispose();
      outerRingB.geo.dispose();
      outerRingB.mat.dispose();
      outerTicksGeo.dispose();
      outerTicksMat.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [containerRef]);

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 pointer-events-none z-0 overflow-hidden"
      aria-hidden="true"
    />
  );
}
