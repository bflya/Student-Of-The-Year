"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * Real-time WebGL butterfly.
 *  - procedurally painted wing scales / veins / margin spots (canvas → texture)
 *  - wings are flexed in the vertex shader with an independent phase per wing, tip lag and
 *    hind-wing lag, so they genuinely flap (no sprite translation)
 *  - fragment shader adds micro-facet glitter, a travelling highlight and fresnel sheen
 *  - snake-like organic flight path ending at the exact centre, hover, golden-white flash
 */

const T_FLY = 4.9;
const T_FLASH = 6.1;

function wingPath(ctx: CanvasRenderingContext2D | Path2D) {
  ctx.moveTo(0.0, 0.27);
  ctx.bezierCurveTo(0.25, 0.17, 0.55, 0.07, 0.97, 0.07);
  ctx.bezierCurveTo(1.0, 0.2, 0.93, 0.36, 0.8, 0.49);
  ctx.bezierCurveTo(0.92, 0.56, 0.9, 0.7, 0.76, 0.8);
  ctx.bezierCurveTo(0.7, 0.86, 0.64, 0.93, 0.58, 0.98);
  ctx.bezierCurveTo(0.5, 0.96, 0.46, 0.84, 0.4, 0.76);
  ctx.bezierCurveTo(0.28, 0.7, 0.12, 0.66, 0.0, 0.6);
  ctx.closePath();
}

function makeWingTexture(size: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.scale(size, size);
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  ctx.save();
  ctx.beginPath();
  wingPath(ctx);
  ctx.clip();

  // base membrane colour — gold/amber with a deep root
  const g = ctx.createRadialGradient(0.04, 0.4, 0.01, 0.04, 0.4, 1.0);
  g.addColorStop(0, "#3d280d");
  g.addColorStop(0.1, "#a8741f");
  g.addColorStop(0.35, "#ecc064");
  g.addColorStop(0.7, "#e3ac45");
  g.addColorStop(1, "#b9761f");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1, 1);

  // paler discal cells for depth
  const g2 = ctx.createRadialGradient(0.55, 0.3, 0.02, 0.55, 0.3, 0.4);
  g2.addColorStop(0, "rgba(255,240,190,0.55)");
  g2.addColorStop(1, "rgba(255,240,190,0)");
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, 1, 1);
  const g3 = ctx.createRadialGradient(0.5, 0.7, 0.02, 0.5, 0.7, 0.3);
  g3.addColorStop(0, "rgba(255,235,170,0.4)");
  g3.addColorStop(1, "rgba(255,235,170,0)");
  ctx.fillStyle = g3;
  ctx.fillRect(0, 0, 1, 1);

  // individual scales
  for (let i = 0; i < 26000; i++) {
    const x = rnd();
    const y = rnd();
    const ang = Math.atan2(y - 0.4, x + 0.02) + (rnd() - 0.5) * 0.6;
    const len = 0.006 + rnd() * 0.01;
    const light = rnd() > 0.45;
    ctx.fillStyle = light
      ? `rgba(255,238,185,${0.03 + rnd() * 0.1})`
      : `rgba(70,35,5,${0.03 + rnd() * 0.1})`;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.ellipse(0, 0, len, len * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // veins
  const roots: [number, number][] = [
    [0.02, 0.36],
    [0.02, 0.4],
    [0.02, 0.44],
    [0.02, 0.54],
  ];
  const tips: [number, number, number][] = [
    [0.97, 0.09, 0],
    [0.98, 0.2, 0],
    [0.9, 0.34, 1],
    [0.82, 0.46, 1],
    [0.88, 0.62, 3],
    [0.76, 0.76, 3],
    [0.6, 0.94, 3],
    [0.42, 0.76, 3],
    [0.3, 0.7, 3],
  ];
  ctx.lineCap = "round";
  for (const [tx, ty, ri] of tips) {
    const [rx, ry] = roots[ri];
    const mx = (rx + tx) / 2;
    const my = (ry + ty) / 2 - 0.045;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.quadraticCurveTo(mx, my, tx, ty);
    ctx.strokeStyle = "rgba(255,240,200,0.22)";
    ctx.lineWidth = 0.0095;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.quadraticCurveTo(mx, my, tx, ty);
    ctx.strokeStyle = "rgba(24,12,3,0.9)";
    ctx.lineWidth = 0.0048;
    ctx.stroke();
  }
  // fore/hind wing boundary
  ctx.beginPath();
  ctx.moveTo(0.0, 0.5);
  ctx.quadraticCurveTo(0.45, 0.46, 0.8, 0.49);
  ctx.strokeStyle = "rgba(24,12,3,0.7)";
  ctx.lineWidth = 0.004;
  ctx.stroke();

  // dark margin
  ctx.beginPath();
  wingPath(ctx);
  ctx.strokeStyle = "#0e0905";
  ctx.lineWidth = 0.075;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.strokeStyle = "rgba(14,9,5,0.55)";
  ctx.lineWidth = 0.11;
  ctx.stroke();

  // margin spots
  ctx.save();
  ctx.translate(0.12 * (1 - 0.955), 0.5 * (1 - 0.955));
  ctx.scale(0.955, 0.955);
  ctx.beginPath();
  wingPath(ctx);
  ctx.setLineDash([0.002, 0.034]);
  ctx.strokeStyle = "rgba(255,246,222,0.95)";
  ctx.lineWidth = 0.014;
  ctx.stroke();
  ctx.restore();

  // root darkening
  const rg = ctx.createLinearGradient(0, 0, 0.2, 0);
  rg.addColorStop(0, "rgba(14,9,5,0.7)");
  rg.addColorStop(1, "rgba(14,9,5,0)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 0.2, 1);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

function makeGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(255,252,240,1)");
  g.addColorStop(0.18, "rgba(255,230,160,0.55)");
  g.addColorStop(0.5, "rgba(214,170,90,0.14)");
  g.addColorStop(1, "rgba(214,170,90,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const WING_VERT = /* glsl */ `
uniform float uPhi;
uniform float uAmp;
uniform float uBias;
varying vec2 vUv;
varying vec3 vW;
varying vec3 vN;
void main() {
  vUv = uv;
  vec3 p = position;
  float r = clamp(p.x, 0.0, 1.0);
  float ph = uPhi - (1.0 - uv.y) * 0.55 - r * 0.9;
  float ang = uBias + uAmp * (sin(ph) + 0.22 * sin(2.0 * ph + 0.7));
  float curl = 0.18 * sin(ph - 0.5) * r * r;
  float a = ang + curl;
  float ca = cos(a);
  float sa = sin(a);
  vec3 q = vec3(p.x * ca, p.y, p.x * sa);
  q.z += 0.03 * sin(p.y * 7.0 + uPhi) * r * r * ca;
  vec3 n = vec3(-sa, 0.0, ca);
  vN = normalize(normalMatrix * n);
  vec4 wp = modelMatrix * vec4(q, 1.0);
  vW = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const WING_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uMap;
uniform float uTime;
uniform float uGlow;
uniform vec3 uLight;
varying vec2 vUv;
varying vec3 vW;
varying vec3 vN;
float h21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
void main() {
  vec4 tex = texture2D(uMap, vUv);
  if (tex.a < 0.03) discard;
  vec3 N = normalize(vN);
  vec3 V = normalize(cameraPosition - vW);
  if (dot(N, V) < 0.0) N = -N;
  vec3 L = normalize(uLight);
  vec2 cell = floor(vUv * vec2(220.0, 240.0));
  float h = h21(cell);
  float h2 = h21(cell + 7.7);
  vec3 jit = normalize(vec3((h - 0.5) * 1.5, (h2 - 0.5) * 1.5, 1.0));
  vec3 T = normalize(cross(N, vec3(0.0, 1.0, 0.0)) + vec3(1e-4));
  vec3 B = cross(N, T);
  vec3 Nm = normalize(T * jit.x + B * jit.y + N * jit.z);
  vec3 H = normalize(L + V);
  float spec = pow(max(dot(Nm, H), 0.0), 80.0);
  float tw = 0.5 + 0.5 * sin(uTime * 2.5 + h * 60.0);
  float glitter = spec * smoothstep(0.3, 0.9, h2) * (0.35 + tw) * 5.0;
  float diff = max(dot(N, L), 0.0) * 0.55 + 0.45;
  float trans = max(dot(-N, L), 0.0);
  float lum = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
  vec3 col = tex.rgb * (0.3 + 0.8 * diff + 0.5 * trans);
  col += tex.rgb * uGlow * 1.2 + vec3(1.0, 0.85, 0.55) * uGlow * 0.35 * lum;
  float fres = pow(1.0 - abs(dot(N, V)), 3.0);
  col += vec3(1.0, 0.88, 0.6) * fres * (0.25 + uGlow) * lum;
  float s = vUv.x * 0.8 + (1.0 - vUv.y) * 0.6 - uTime * 0.28;
  float band = exp(-pow((fract(s) - 0.5) * 7.0, 2.0));
  col += vec3(1.0, 0.9, 0.65) * band * 0.5 * lum * (0.5 + uGlow);
  col += vec3(1.0, 0.95, 0.8) * glitter;
  gl_FragColor = vec4(col, tex.a);
  #include <colorspace_fragment>
}
`;

const BODY_VERT = /* glsl */ `
varying vec3 vW;
varying vec3 vN;
varying vec3 vP;
void main() {
  vP = position;
  vN = normalize(normalMatrix * normal);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const BODY_FRAG = /* glsl */ `
precision highp float;
uniform float uTime;
uniform float uGlow;
uniform vec3 uLight;
varying vec3 vW;
varying vec3 vN;
varying vec3 vP;
float h31(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(cameraPosition - vW);
  vec3 L = normalize(uLight);
  float diff = max(dot(N, L), 0.0) * 0.6 + 0.4;
  vec3 base = vec3(0.1, 0.07, 0.04) * diff;
  float fur = h31(floor(vP * 150.0));
  base += vec3(0.5, 0.36, 0.14) * pow(fur, 6.0) * 0.5 * diff;
  float fres = pow(1.0 - max(dot(N, V), 0.0), 2.5);
  vec3 col = base + vec3(1.0, 0.82, 0.48) * fres * (0.55 + uGlow * 1.4);
  vec3 H = normalize(L + V);
  float sp = pow(max(dot(N, H), 0.0), 40.0) * (0.3 + 0.7 * fur);
  col += vec3(1.0, 0.92, 0.7) * sp * (0.6 + uGlow);
  col += vec3(0.8, 0.6, 0.25) * uGlow * 0.5;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;

const PT_VERT = /* glsl */ `
attribute float aAlpha;
attribute float aSize;
uniform float uPx;
varying float vA;
void main() {
  vA = aAlpha;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * uPx * (9.0 / -mv.z);
  gl_Position = projectionMatrix * mv;
}
`;
const PT_FRAG = /* glsl */ `
precision highp float;
varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  a *= a;
  gl_FragColor = vec4(vec3(1.0, 0.86, 0.56) * 1.3, a * vA);
}
`;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export default function ButterflyIntro({ onFlash, onDone }: { onFlash: () => void; onDone: () => void }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const solidRef = useRef<HTMLDivElement>(null);
  const spotRef = useRef<HTMLDivElement>(null);
  const cbs = useRef({ onFlash, onDone });
  cbs.current = { onFlash, onDone };

  useEffect(() => {
    const host = hostRef.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      cbs.current.onFlash();
      cbs.current.onDone();
      return;
    }
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.75 : 2));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
    camera.position.set(0, 0, 11);
    let hw = 6;
    let hh = 3.8;
    let spanTarget = 2.6;
    const resize = () => {
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      hh = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
      hw = hh * camera.aspect;
      spanTarget = Math.min(hw * 2 * 0.44, hh * 2 * 0.37);
      ptMat.uniforms.uPx.value = renderer.getPixelRatio() * (h / 800) * 28;
    };

    // ---------- butterfly ----------
    const tex = makeWingTexture(coarse ? 1024 : 2048);
    const light = new THREE.Vector3(0.45, 0.55, 0.75);
    const mkWing = (side: 1 | -1, phaseOffset: number) => {
      const geo = new THREE.PlaneGeometry(1, 1, 44, 44);
      geo.translate(0.5, 0, 0);
      const mat = new THREE.ShaderMaterial({
        vertexShader: WING_VERT,
        fragmentShader: WING_FRAG,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        uniforms: {
          uMap: { value: tex },
          uTime: { value: 0 },
          uGlow: { value: 0 },
          uLight: { value: light },
          uPhi: { value: 0 },
          uAmp: { value: 0.8 },
          uBias: { value: 0.4 },
        },
      });
      const m = new THREE.Mesh(geo, mat);
      m.scale.x = side;
      m.renderOrder = 2;
      return { mesh: m, mat, phaseOffset };
    };
    const wingR = mkWing(1, 0);
    const wingL = mkWing(-1, 0.07);

    const bodyMat = new THREE.ShaderMaterial({
      vertexShader: BODY_VERT,
      fragmentShader: BODY_FRAG,
      uniforms: { uTime: { value: 0 }, uGlow: { value: 0 }, uLight: { value: light } },
    });
    const rig = new THREE.Group();
    const bf = new THREE.Group();
    bf.add(rig);
    scene.add(bf);
    rig.add(wingR.mesh, wingL.mesh);

    const thorax = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), bodyMat);
    thorax.scale.set(0.062, 0.115, 0.058);
    thorax.position.set(0, 0.13, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16), bodyMat);
    head.scale.set(0.046, 0.05, 0.046);
    head.position.set(0, 0.255, 0.004);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1a120a });
    const eyes = [-1, 1].map((s) => {
      const e = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), eyeMat);
      e.scale.set(0.02, 0.024, 0.02);
      e.position.set(s * 0.032, 0.262, 0.018);
      return e;
    });
    const pts: THREE.Vector2[] = [
      [0.0, 0.0],
      [0.04, -0.02],
      [0.052, -0.08],
      [0.05, -0.2],
      [0.04, -0.34],
      [0.026, -0.47],
      [0.012, -0.56],
      [0.0, -0.6],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const abdomen = new THREE.Group();
    abdomen.position.set(0, 0.06, 0);
    const abMesh = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), bodyMat);
    abdomen.add(abMesh);
    const antMat = new THREE.MeshBasicMaterial({ color: 0x3a2a14 });
    const clubMat = new THREE.MeshBasicMaterial({ color: 0xd6bd83 });
    const antennae = [-1, 1].map((s) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.02, 0.29, 0.01),
        new THREE.Vector3(s * 0.06, 0.45, 0.04),
        new THREE.Vector3(s * 0.15, 0.6, 0.06),
        new THREE.Vector3(s * 0.2, 0.68, 0.05),
      ]);
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.0042, 5, false), antMat));
      const club = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), clubMat);
      club.scale.set(0.011, 0.02, 0.011);
      club.position.copy(curve.getPoint(1));
      club.rotation.z = s * -0.5;
      g.add(club);
      return g;
    });
    const legs = new THREE.Group();
    const legMat = new THREE.MeshBasicMaterial({ color: 0x2a1c0c });
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const y = 0.17 - i * 0.05;
        const c = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * 0.03, y, -0.02),
          new THREE.Vector3(s * 0.08, y + 0.01 - i * 0.02, -0.06),
          new THREE.Vector3(s * 0.1, y - 0.06 - i * 0.03, -0.12),
        ]);
        legs.add(new THREE.Mesh(new THREE.TubeGeometry(c, 8, 0.0028, 4, false), legMat));
      }
    }
    rig.add(thorax, head, ...eyes, abdomen, ...antennae, legs);

    const glowTex = makeGlowTexture();
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.2 }),
    );
    glow.position.set(0, 0.05, -0.15);
    glow.renderOrder = 1;
    rig.add(glow);

    // ---------- particles ----------
    const N = 170;
    const pPos = new Float32Array(N * 3);
    const pAlpha = new Float32Array(N);
    const pSize = new Float32Array(N);
    const pVel = new Float32Array(N * 3);
    const pAge = new Float32Array(N).fill(99);
    const pLife = new Float32Array(N).fill(1);
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    pGeo.setAttribute("aAlpha", new THREE.BufferAttribute(pAlpha, 1));
    pGeo.setAttribute("aSize", new THREE.BufferAttribute(pSize, 1));
    const ptMat = new THREE.ShaderMaterial({
      vertexShader: PT_VERT,
      fragmentShader: PT_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uPx: { value: 20 } },
    });
    const points = new THREE.Points(pGeo, ptMat);
    points.frustumCulled = false;
    scene.add(points);
    let pCursor = 0;
    const spawn = (x: number, y: number, z: number, spread: number, speed: number, size: number, life: number) => {
      const i = pCursor++ % N;
      pPos[i * 3] = x + (Math.random() - 0.5) * spread;
      pPos[i * 3 + 1] = y + (Math.random() - 0.5) * spread;
      pPos[i * 3 + 2] = z + (Math.random() - 0.5) * spread * 0.5;
      const a = Math.random() * Math.PI * 2;
      pVel[i * 3] = Math.cos(a) * speed * Math.random();
      pVel[i * 3 + 1] = Math.sin(a) * speed * Math.random() - 0.04;
      pVel[i * 3 + 2] = 0;
      pAge[i] = 0;
      pLife[i] = life * (0.7 + Math.random() * 0.6);
      pSize[i] = size * (0.5 + Math.random());
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    // ---------- flight ----------
    let raf = 0;
    let last = performance.now();
    let t = 0;
    let phiR = 0;
    let phiL = 0.4;
    let heading = Math.PI / 2;
    let roll = 0;
    let prevX = 0;
    let prevY = 0;
    let turn = 0;
    let flashed = false;
    let finished = false;
    let spawnAcc = 0;
    const tmp = { x: 0, y: 0, z: 0 };

    const position = (tt: number) => {
      const m = Math.min(hw, hh);
      const s = Math.min(tt / T_FLY, 1);
      const e = 1 - Math.pow(1 - s, 2.0);
      const sx = -hw * 1.25;
      const sy = -hh * 0.5;
      let x = sx * (1 - e);
      let y = sy * (1 - e);
      const dl = Math.hypot(sx, sy);
      const nx = -sy / dl;
      const ny = sx / dl;
      const damp = Math.pow(1 - s, 1.15);
      const A = m * 0.62;
      const w =
        (Math.sin(tt * 2.9 + 0.3) * A + Math.sin(tt * 1.35 + 1.7) * A * 0.45 + Math.sin(tt * 6.3) * Math.cos(tt * 4.1) * m * 0.05) * damp;
      x += nx * w;
      y += ny * w;
      y += (Math.sin(tt * 1.9 + 0.8) * 0.16 + Math.sin(tt * 3.3) * 0.05) * hh * damp;
      let z = 0.8 * Math.sin(tt * 1.1 + 0.5) * damp;
      if (tt > T_FLY) {
        const k = tt - T_FLY;
        x += 0.03 * m * Math.sin(k * 1.7);
        y += 0.035 * m * Math.sin(k * 2.3);
      }
      z += 0.5 * smooth(T_FLY - 1, T_FLASH, tt);
      tmp.x = x;
      tmp.y = y;
      tmp.z = z;
    };

    position(0);
    prevX = tmp.x;
    prevY = tmp.y;

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 1 / 20);
      last = now;
      t += dt;

      position(t);
      const x = tmp.x;
      const y = tmp.y;
      const z = tmp.z;
      const vx = (x - prevX) / Math.max(dt, 1e-4);
      const vy = (y - prevY) / Math.max(dt, 1e-4);
      prevX = x;
      prevY = y;
      const speed = Math.hypot(vx, vy);

      // heading follows velocity; faces upward as it settles
      const settle = smooth(T_FLY - 1.0, T_FLY + 0.2, t);
      const moveW = smooth(0.05, 0.6, speed) * (1 - settle);
      let target = Math.atan2(vy, vx);
      if (moveW < 0.05) target = heading;
      const tgt = THREE.MathUtils.lerp(0, 1, 1) * target;
      let diff = (settle > 0.01 ? Math.PI / 2 : tgt) - heading;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      const prevHeading = heading;
      heading += diff * (1 - Math.exp(-dt * (3.2 + settle * 2)));
      let dH = heading - prevHeading;
      dH = Math.atan2(Math.sin(dH), Math.cos(dH));
      turn += (dH / Math.max(dt, 1e-4) - turn) * (1 - Math.exp(-dt * 6));
      roll += (THREE.MathUtils.clamp(-turn * 0.16, -0.5, 0.5) - roll) * (1 - Math.exp(-dt * 5));

      // wing beat — frequency, amplitude and glides vary organically
      const hover = smooth(T_FLY - 0.4, T_FLY + 0.6, t);
      const glide = smooth(0.8, 1.0, Math.sin(t * 1.3 + 2.0)) * (1 - hover);
      const freq = (5.8 + 1.5 * Math.sin(t * 0.8) + 0.6 * Math.sin(t * 2.3)) * (1 - 0.55 * glide) * (1 - 0.3 * hover);
      phiR += Math.PI * 2 * freq * dt * (1 + 0.04 * Math.sin(t * 3.1));
      phiL += Math.PI * 2 * freq * dt * (1 + 0.04 * Math.sin(t * 2.7 + 1));
      const amp = (0.78 + 0.1 * Math.sin(t * 1.3)) * (1 - 0.55 * glide) + 0.12 * hover;
      const bias = 0.42 + 0.35 * glide + 0.05 * hover;

      let glowAmt = 0.1 + 0.08 * Math.sin(t * 2.0);
      glowAmt += smooth(T_FLY - 0.6, T_FLASH, t) * 1.2;
      if (t > T_FLASH) glowAmt += smooth(0, 0.7, t - T_FLASH) * 3.0;

      for (const [w, phi, aMul, bMul] of [
        [wingR, phiR, 1, 1],
        [wingL, phiL, 1 + 0.05 * Math.sin(t * 2.1), 1 + 0.04 * Math.sin(t * 1.7 + 1)],
      ] as const) {
        w.mat.uniforms.uPhi.value = phi;
        w.mat.uniforms.uAmp.value = amp * aMul;
        w.mat.uniforms.uBias.value = bias * bMul;
        w.mat.uniforms.uTime.value = t;
        w.mat.uniforms.uGlow.value = glowAmt;
      }
      bodyMat.uniforms.uTime.value = t;
      bodyMat.uniforms.uGlow.value = glowAmt;

      // body responds to the beat
      const beat = Math.cos(phiR);
      const bob = 0.05 * beat * (1 - 0.5 * hover);
      const pitch = 0.5 + 0.1 * Math.sin(phiR + 0.6) + 0.06 * Math.sin(t * 1.1);
      abdomen.rotation.x = 0.16 * Math.sin(phiR - 0.9) - 0.08;
      abdomen.rotation.z = 0.05 * Math.sin(t * 2.2);
      antennae.forEach((a, i) => (a.rotation.z = 0.04 * Math.sin(t * 3 + i * 2)));

      const sc = (spanTarget / 2) * (1 + 0.1 * hover);
      bf.position.set(x, y + bob, z);
      bf.scale.setScalar(sc);
      rig.rotation.order = "ZXY";
      rig.rotation.set(pitch, roll, heading - Math.PI / 2);
      glow.scale.setScalar(2.2 + glowAmt * 2.2);
      (glow.material as THREE.SpriteMaterial).opacity = Math.min(1, 0.22 + glowAmt * 0.38);

      // understated luminous trail
      spawnAcc += dt * (26 + glowAmt * 30);
      while (spawnAcc > 1 && t < T_FLASH + 0.6) {
        spawnAcc -= 1;
        const back = new THREE.Vector3(0, -0.45 * sc, 0).applyEuler(rig.rotation);
        spawn(x + back.x, y + back.y, z, 0.35 * sc, hover > 0.5 ? 0.9 : 0.25, 0.7 + glowAmt * 0.5, hover > 0.5 ? 1.6 : 1.3);
      }
      for (let i = 0; i < N; i++) {
        if (pAge[i] < pLife[i]) {
          pAge[i] += dt;
          pPos[i * 3] += pVel[i * 3] * dt;
          pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt;
          const k = 1 - pAge[i] / pLife[i];
          pAlpha[i] = Math.max(0, k * k) * 0.75;
        } else pAlpha[i] = 0;
      }
      pGeo.attributes.position.needsUpdate = true;
      (pGeo.attributes.aAlpha as THREE.BufferAttribute).needsUpdate = true;
      (pGeo.attributes.aSize as THREE.BufferAttribute).needsUpdate = true;

      // spotlight behind butterfly
      if (spotRef.current) spotRef.current.style.opacity = String(Math.min(1, 0.25 + glowAmt * 0.5));

      // flash
      const tf = t - T_FLASH;
      const flash = flashRef.current;
      const solid = solidRef.current;
      if (flash && solid) {
        if (tf < 0) {
          flash.style.opacity = "0";
          solid.style.opacity = "0";
        } else {
          const grow = 1 - Math.pow(1 - Math.min(tf / 1.0, 1), 3);
          flash.style.transform = `scale(${0.02 + grow * 1.0})`;
          const inO = smooth(0, 0.45, tf);
          const outO = 1 - smooth(0.95, 1.8, tf);
          flash.style.opacity = String(inO * outO);
          solid.style.opacity = String(smooth(0.3, 0.85, tf) * (1 - smooth(0.9, 1.7, tf)));
        }
      }
      if (tf > 0.85 && !flashed) {
        flashed = true;
        cbs.current.onFlash();
      }
      renderer.domElement.style.opacity = tf > 0.75 ? "0" : "1";
      if (tf > 0.9) {
        if (spotRef.current) spotRef.current.style.opacity = "0";
      }
      if (tf > 2.0 && !finished) {
        finished = true;
        cancelAnimationFrame(raf);
        cbs.current.onDone();
        return;
      }
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      tex.dispose();
      glowTex.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div ref={hostRef} className="absolute inset-0 overflow-hidden" aria-hidden>
      <div
        ref={spotRef}
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          background:
            "radial-gradient(38% 34% at 50% 50%, rgba(214,189,131,0.22) 0%, rgba(214,189,131,0.06) 45%, transparent 75%)",
        }}
      />
      <div
        ref={flashRef}
        className="pointer-events-none absolute opacity-0"
        style={{
          left: "50%",
          top: "50%",
          width: "130vmax",
          height: "130vmax",
          marginLeft: "-65vmax",
          marginTop: "-65vmax",
          borderRadius: "50%",
          transform: "scale(0.02)",
          background:
            "radial-gradient(circle, rgba(255,253,244,1) 0%, rgba(255,240,196,0.96) 26%, rgba(236,210,150,0.6) 48%, rgba(214,189,131,0) 70%)",
          willChange: "transform, opacity",
        }}
      />
      <div ref={solidRef} className="pointer-events-none absolute inset-0 opacity-0" style={{ background: "#fff6dc" }} />
    </div>
  );
}
