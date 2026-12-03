"use client";

import { useEffect, useRef } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector2,
  WebGLRenderer,
} from "three";

// Escena de la landing: un "horizonte" de partículas que ondula como un gráfico vivo,
// con un sol en el cénit que sube al hacer scroll. Todo con shaders propios (sin postprocesado)
// para que sea ligero. Respeta prefers-reduced-motion y se pausa fuera de pantalla.

const TERRAIN_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform vec2 uPointer;
  attribute float aSeed;
  varying float vHeight;
  varying float vDepth;
  varying float vSeed;

  void main() {
    vec3 p = position;
    float t = uTime * 0.35;
    // Ondas superpuestas: suaves, tipo "curva de datos".
    float h = sin(p.x * 0.35 + t * 1.3) * 0.55
            + sin(p.z * 0.45 - t * 1.1) * 0.45
            + sin((p.x + p.z) * 0.22 + t * 0.7) * 0.8
            + sin(length(p.xz) * 0.6 - t * 2.0) * 0.25;
    // El puntero levanta una "colina" suave donde apunta.
    float d = distance(p.xz, uPointer * vec2(12.0, 8.0) + vec2(0.0, -4.0));
    h += exp(-d * d * 0.05) * 1.4;
    p.y += h;
    vHeight = h;
    vSeed = aSeed;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (2.2 + aSeed * 1.6) * uPixelRatio * (14.0 / vDepth);
  }
`;

const TERRAIN_FRAGMENT = /* glsl */ `
  uniform vec3 uLow;
  uniform vec3 uMid;
  uniform vec3 uHigh;
  uniform float uTime;
  varying float vHeight;
  varying float vDepth;
  varying float vSeed;

  void main() {
    float r = length(gl_PointCoord - 0.5);
    if (r > 0.5) discard;
    float soft = smoothstep(0.5, 0.0, r);
    float k = clamp((vHeight + 1.6) / 3.6, 0.0, 1.0);
    vec3 color = mix(uLow, uMid, smoothstep(0.0, 0.6, k));
    color = mix(color, uHigh, smoothstep(0.6, 1.0, k));
    float twinkle = 0.75 + 0.25 * sin(uTime * 2.0 + vSeed * 40.0);
    float fog = smoothstep(42.0, 6.0, vDepth);
    gl_FragColor = vec4(color * twinkle, soft * fog * 0.95);
  }
`;

const SUN_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vPos;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vView = normalize(-mv.xyz);
    vPos = position;
    gl_Position = projectionMatrix * mv;
  }
`;

const SUN_FRAGMENT = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vPos;
  void main() {
    float fres = pow(1.0 - max(dot(vNormal, vView), 0.0), 2.0);
    // Granulado suave tipo plasma: varias ondas de baja amplitud en direcciones distintas.
    vec3 q = vPos * 3.0;
    float n = sin(q.x * 2.1 + uTime * 0.7) * sin(q.y * 2.7 - uTime * 0.5)
            + sin(q.z * 3.3 + q.x * 1.3 + uTime * 0.9) * 0.5
            + sin((q.x - q.y) * 4.7 + uTime * 1.3) * 0.25;
    float g = n * 0.12 + 0.5;
    vec3 core = mix(vec3(1.0, 0.72, 0.32), vec3(1.0, 0.97, 0.86), smoothstep(0.2, 0.9, g + (1.0 - fres) * 0.35));
    vec3 color = mix(core, vec3(1.0, 0.5, 0.18), fres * 0.85);
    gl_FragColor = vec4(color, 1.0);
  }
`;

const GLOW_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const GLOW_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uIntensity;
  varying vec2 vUv;
  void main() {
    vec2 c = vUv - 0.5;
    float d = length(c);
    float a = atan(c.y, c.x);
    float rays = 0.85 + 0.15 * sin(a * 12.0 + uTime * 0.6) * sin(a * 7.0 - uTime * 0.4);
    float glow = pow(smoothstep(0.5, 0.0, d), 2.6) * rays;
    gl_FragColor = vec4(uColor * glow * uIntensity, glow);
  }
`;

const STARS_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aSeed;
  varying float vAlpha;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    vAlpha = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * (0.6 + aSeed) + aSeed * 30.0));
    gl_PointSize = (1.0 + aSeed * 1.8) * uPixelRatio;
  }
`;

const STARS_FRAGMENT = /* glsl */ `
  varying float vAlpha;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    if (r > 0.5) discard;
    gl_FragColor = vec4(vec3(0.85, 0.9, 1.0), smoothstep(0.5, 0.0, r) * vAlpha);
  }
`;

const ORBIT_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    if (r > 0.5) discard;
    gl_FragColor = vec4(uColor, smoothstep(0.5, 0.0, r) * vAlpha);
  }
`;

const ORBIT_VERTEX = /* glsl */ `
  uniform float uPixelRatio;
  attribute float aSeed;
  varying float vAlpha;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    // Cola: cada partícula se desvanece según su posición en el anillo.
    vAlpha = pow(aSeed, 3.0);
    gl_PointSize = (1.5 + aSeed * 2.5) * uPixelRatio;
  }
`;

function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export default function ZenitScene({ className }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !supportsWebGL()) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pixelRatio = Math.min(window.devicePixelRatio, 2);
    const isSmall = window.innerWidth < 768;

    const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(pixelRatio);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute("aria-hidden", "true");
    renderer.domElement.style.display = "block";

    const scene = new Scene();
    const camera = new PerspectiveCamera(55, 1, 0.1, 200);
    const cameraBase = { x: 0, y: 2.4, z: 10 };
    // Posición del sol según el formato: a la derecha en pantallas anchas (el texto va a la izquierda),
    // arriba y centrado en pantallas angostas (encima del titular).
    const sunBase = { x: 0, y: 3.2 };
    camera.position.set(cameraBase.x, cameraBase.y, cameraBase.z);

    // ---------- Terreno de partículas ----------
    const cols = isSmall ? 110 : 180;
    const rows = isSmall ? 80 : 120;
    const terrainGeometry = new PlaneGeometry(44, 30, cols - 1, rows - 1);
    terrainGeometry.rotateX(-Math.PI / 2);
    const terrainSeeds = new Float32Array(cols * rows);
    for (let i = 0; i < terrainSeeds.length; i++) terrainSeeds[i] = Math.random();
    const terrainPoints = new BufferGeometry();
    terrainPoints.setAttribute("position", terrainGeometry.getAttribute("position"));
    terrainPoints.setAttribute("aSeed", new BufferAttribute(terrainSeeds, 1));
    terrainGeometry.dispose();

    const pointer = new Vector2(0, 0);
    const pointerTarget = new Vector2(0, 0);

    const terrainMaterial = new ShaderMaterial({
      vertexShader: TERRAIN_VERTEX,
      fragmentShader: TERRAIN_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio },
        uPointer: { value: pointer },
        uLow: { value: new Color("#3730a3") },
        uMid: { value: new Color("#22d3ee") },
        uHigh: { value: new Color("#fbbf24") },
      },
    });
    const terrain = new Points(terrainPoints, terrainMaterial);
    terrain.position.set(0, -1.6, -4);
    scene.add(terrain);

    // ---------- Sol en el cénit ----------
    const sunGroup = new Group();
    sunGroup.position.set(0, 3.2, -9);
    scene.add(sunGroup);

    const sunMaterial = new ShaderMaterial({
      vertexShader: SUN_VERTEX,
      fragmentShader: SUN_FRAGMENT,
      uniforms: { uTime: { value: 0 } },
    });
    const sunGeometry = new SphereGeometry(1.25, 64, 64);
    const sun = new Mesh(sunGeometry, sunMaterial);
    sunGroup.add(sun);

    const glowGeometry = new PlaneGeometry(1, 1);
    const makeGlow = (size: number, color: string, intensity: number) => {
      const material = new ShaderMaterial({
        vertexShader: GLOW_VERTEX,
        fragmentShader: GLOW_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new Color(color) },
          uIntensity: { value: intensity },
        },
      });
      const mesh = new Mesh(glowGeometry, material);
      mesh.scale.setScalar(size);
      sunGroup.add(mesh);
      return material;
    };
    const glowMaterials = [
      makeGlow(4.2, "#fde68a", 1.0),
      makeGlow(9, "#fb923c", 1.1),
      makeGlow(20, "#6366f1", 0.55),
    ];

    // Anillos orbitales de partículas alrededor del sol.
    const orbitMaterials: ShaderMaterial[] = [];
    const orbits: Points[] = [];
    const orbitGeometries: BufferGeometry[] = [];
    [
      { radius: 2.3, tilt: 1.2, color: "#fde68a", count: 220, speed: 0.35 },
      { radius: 3.1, tilt: -0.9, color: "#67e8f9", count: 260, speed: -0.22 },
      { radius: 4.0, tilt: 0.5, color: "#a5b4fc", count: 300, speed: 0.15 },
    ].forEach(({ radius, tilt, color, count, speed }) => {
      const positions = new Float32Array(count * 3);
      const seeds = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        positions[i * 3] = Math.cos(a) * radius;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 0.08;
        positions[i * 3 + 2] = Math.sin(a) * radius;
        seeds[i] = i / count;
      }
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new BufferAttribute(positions, 3));
      geometry.setAttribute("aSeed", new BufferAttribute(seeds, 1));
      const material = new ShaderMaterial({
        vertexShader: ORBIT_VERTEX,
        fragmentShader: ORBIT_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { uPixelRatio: { value: pixelRatio }, uColor: { value: new Color(color) } },
      });
      const orbit = new Points(geometry, material);
      orbit.rotation.x = tilt;
      orbit.userData.speed = speed;
      sunGroup.add(orbit);
      orbits.push(orbit);
      orbitMaterials.push(material);
      orbitGeometries.push(geometry);
    });

    // ---------- Estrellas ----------
    const starCount = isSmall ? 700 : 1400;
    const starPositions = new Float32Array(starCount * 3);
    const starSeeds = new Float32Array(starCount);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 0.9); // solo el hemisferio superior
      const r = 40 + Math.random() * 30;
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi) - 6;
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 20;
      starSeeds[i] = Math.random();
    }
    const starGeometry = new BufferGeometry();
    starGeometry.setAttribute("position", new BufferAttribute(starPositions, 3));
    starGeometry.setAttribute("aSeed", new BufferAttribute(starSeeds, 1));
    const starMaterial = new ShaderMaterial({
      vertexShader: STARS_VERTEX,
      fragmentShader: STARS_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPixelRatio: { value: pixelRatio } },
    });
    const stars = new Points(starGeometry, starMaterial);
    scene.add(stars);

    // ---------- Interacción ----------
    let scroll = 0;
    const onPointerMove = (event: PointerEvent) => {
      pointerTarget.set(
        (event.clientX / window.innerWidth) * 2 - 1,
        -((event.clientY / window.innerHeight) * 2 - 1),
      );
    };
    const onScroll = () => {
      scroll = Math.min(window.scrollY / Math.max(container.clientHeight, 1), 1);
    };
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = container;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = w / Math.max(h, 1);
      // En pantallas angostas se aleja la cámara para que el sol y el horizonte quepan.
      camera.position.z = cameraBase.z + (camera.aspect < 1 ? 4 : 0);
      if (camera.aspect >= 1.15) {
        sunBase.x = Math.min(2.2 + (camera.aspect - 1.15) * 3.2, 4.6);
        sunBase.y = 3.4;
      } else {
        sunBase.x = 0;
        sunBase.y = 7.4;
      }
      camera.updateProjectionMatrix();
    };
    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });

    // ---------- Bucle ----------
    let frame = 0;
    let running = false;
    let elapsed = 0;
    let last = performance.now();

    const render = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      elapsed += dt;

      pointer.lerp(pointerTarget, 0.04);
      const time = elapsed;
      terrainMaterial.uniforms.uTime.value = time;
      sunMaterial.uniforms.uTime.value = time;
      starMaterial.uniforms.uTime.value = time;
      for (const m of glowMaterials) m.uniforms.uTime.value = time;
      for (const o of orbits) o.rotation.y += (o.userData.speed as number) * dt;
      stars.rotation.y = time * 0.006;

      // El sol "sube al cénit" con el scroll; la cámara sigue al puntero con suavidad.
      sunGroup.position.x = sunBase.x;
      sunGroup.position.y = sunBase.y + scroll * 2.6;
      sunGroup.scale.setScalar(1 + Math.sin(time * 0.8) * 0.02);
      camera.position.x += (pointer.x * 1.2 - camera.position.x) * 0.04;
      camera.position.y += (cameraBase.y + pointer.y * 0.6 - scroll * 1.2 - camera.position.y) * 0.04;
      camera.lookAt(0, 1.6 + scroll * 1.5, -6);

      renderer.render(scene, camera);
      if (running) frame = requestAnimationFrame(render);
    };

    const start = () => {
      if (running || reducedMotion) return;
      running = true;
      last = performance.now();
      frame = requestAnimationFrame(render);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(frame);
    };

    // Movimiento reducido: un solo cuadro estático, sin bucle.
    if (reducedMotion) {
      elapsed = 4;
      render(performance.now());
    }

    const visibility = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()));
    visibility.observe(container);
    const onVisibilityChange = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      stop();
      visibility.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
      terrainPoints.dispose();
      terrainMaterial.dispose();
      sunGeometry.dispose();
      sunMaterial.dispose();
      glowGeometry.dispose();
      for (const m of glowMaterials) m.dispose();
      for (const g of orbitGeometries) g.dispose();
      for (const m of orbitMaterials) m.dispose();
      starGeometry.dispose();
      starMaterial.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={containerRef} className={className} />;
}
