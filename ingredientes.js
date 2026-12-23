// Cada ingrediente se modela con código: no hay archivos 3D que descargar.
import * as THREE from 'three';

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// --- Ruido y azar repetible, para que cada ingrediente salga siempre igual ---
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const f = (v) => v * v * (3 - 2 * v), l = (a, b, t) => a + (b - a) * t;
  const u = f(x - ix), v = f(y - iy), w = f(z - iz);
  const h = (a, b, c) => hash(ix + a, iy + b, iz + c);
  return l(
    l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v),
    l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w) * 2 - 1;
}
const fbm = (x, y, z) => noise(x, y, z) * 0.55 + noise(x * 2.1, y * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.15;
const azar = (semilla) => () => { semilla = (semilla * 16807) % 2147483647; return (semilla - 1) / 2147483646; };

// --- Constructores de geometría ---
// Gira un perfil [radio, alto] y permite deformar cada punto. La unión queda sin costura.
function girar(perfil, seg, deformar) {
  const pos = [], uv = [], idx = [], n = perfil.length, R = Math.max(...perfil.map((p) => p[0]));
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) {
    const a = (j / seg) * TAU, [r, y] = perfil[i];
    const p = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    uv.push(p.x / R / 2 + 0.5, p.z / R / 2 + 0.5);
    deformar?.(p, a, r / R, i / (n - 1));
    pos.push(p.x, p.y, p.z);
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * seg + j, b = i * seg + ((j + 1) % seg), c = a + seg, d = b + seg;
    idx.push(a, c, b, b, c, d);
  }
  return armar(pos, uv, idx);
}
// Disco con canto redondeado: base de carnes, rodajas y huevo.
function disco(R, h, canto, anillos = 14, bordes = 12) {
  const p = [];
  for (let i = 0; i < anillos; i++) p.push([(R - canto) * (i / anillos), 0]);
  for (let i = 0; i <= bordes; i++) { const a = -Math.PI / 2 + Math.PI * (i / bordes); p.push([R - canto + canto * Math.cos(a), h / 2 + (h / 2) * Math.sin(a)]); }
  for (let i = anillos - 1; i >= 0; i--) p.push([(R - canto) * (i / anillos), h]);
  return p;
}
// Lámina con grosor: queso y tocino.
function lamina(nu, nv, grosor, forma) {
  const pos = [], uv = [], idx = [], fila = nv + 1, cara = (nu + 1) * fila;
  for (const lado of [1, 0]) for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const p = forma(i / nu, j / nv, lado ? 0 : -grosor);
    pos.push(p.x, p.y, p.z); uv.push(i / nu, j / nv);
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = i * fila + j, b = a + 1, c = a + fila, d = c + 1;
    idx.push(a, b, c, b, d, c, a + cara, c + cara, b + cara, b + cara, c + cara, d + cara);
  }
  const canto = (a, b) => idx.push(a, a + cara, b, b, a + cara, b + cara);
  for (let i = 0; i < nu; i++) { canto(i * fila, (i + 1) * fila); canto((i + 1) * fila + nv, i * fila + nv); }
  for (let j = 0; j < nv; j++) { canto(j + 1, j); canto(nu * fila + j, nu * fila + j + 1); }
  return armar(pos, uv, idx);
}
function armar(pos, uv, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function pintar(g, color) {
  const p = g.attributes.position, n = g.attributes.normal, out = [], v = new THREE.Vector3(), m = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); m.fromBufferAttribute(n, i); const c = color(v, m); out.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(out, 3));
  return g;
}
const C = (hex) => new THREE.Color(hex);
const mezcla = (a, b, t) => a.clone().lerp(b, clamp(t));
const material = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.6, envMapIntensity: 0.9, ...o });

function malla(geo, mat) { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; return m; }
function grupo(...hijos) { const g = new THREE.Group(); g.add(...hijos); return g; }

function lienzo(lado, dibujar) {
  const c = document.createElement('canvas'); c.width = c.height = lado;
  dibujar(c.getContext('2d'), lado);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// --- Pan ---
export const ALTO_PAN = 0.4;
export function panAbajo() {
  const p = disco(1.3, 0.42, 0.2, 14, 14);
  const g = girar(p, 96, (v, a, r) => { v.y += r < 0.9 && v.y > 0.3 ? fbm(v.x * 7, 0, v.z * 7) * 0.018 : 0; const k = 1 + fbm(Math.cos(a) * 1.5, 3, Math.sin(a) * 1.5) * 0.02; v.x *= k; v.z *= k; });
  const miga = C('#f3d29a'), corteza = C('#c9782f'), dorado = C('#e2a04e');
  pintar(g, (v, n) => { const r = Math.hypot(v.x, v.z); return n.y > 0.7 && v.y > 0.3 ? mezcla(miga, corteza, smooth(1.02, 1.2, r) + fbm(v.x * 5, 1, v.z * 5) * 0.25) : mezcla(corteza, dorado, smooth(0.02, 0.4, v.y)); });
  return grupo(malla(g, material({ vertexColors: true, roughness: 0.55, clearcoat: 0.15, clearcoatRoughness: 0.5 })));
}
export function panArriba() {
  const p = [];
  for (let i = 0; i < 10; i++) p.push([1.2 * (i / 10), 0]);
  for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + (Math.PI / 2) * (i / 8); p.push([1.2 + 0.15 * Math.cos(a), 0.17 + 0.17 * Math.sin(a)]); }
  for (let i = 1; i <= 26; i++) { const a = (Math.PI / 2) * (i / 26); p.push([1.35 * Math.pow(Math.cos(a), 0.86), 0.17 + 0.8 * Math.pow(Math.sin(a), 1.06)]); }
  const g = girar(p, 112, (v) => { const k = 1 + fbm(v.x * 1.3, v.y * 1.3, v.z * 1.3) * 0.022; v.x *= k; v.z *= k; if (v.y > 0.2) v.y *= 1 + fbm(v.x * 1.1, 5, v.z * 1.1) * 0.035; });
  const claro = C('#eab065'), medio = C('#cf7f2e'), oscuro = C('#a4541a');
  pintar(g, (v) => { const t = v.y / 0.97 + fbm(v.x * 2, v.y * 2, v.z * 2) * 0.16; return t < 0.35 ? mezcla(claro, medio, smooth(0.04, 0.35, t)) : mezcla(medio, oscuro, smooth(0.45, 1.05, t)); });
  const cuerpo = malla(g, material({ vertexColors: true, roughness: 0.36, clearcoat: 0.55, clearcoatRoughness: 0.28 }));
  // Semillas de sésamo repartidas en espiral y apoyadas sobre la corteza.
  const semilla = new THREE.SphereGeometry(1, 12, 8); semilla.scale(0.03, 0.017, 0.049);
  const N = 118, sesamo = new THREE.InstancedMesh(semilla, material({ color: '#f8e6bd', roughness: 0.45, clearcoat: 0.3 }), N);
  const rnd = azar(77), rayo = new THREE.Raycaster(), abajo = new THREE.Vector3(0, -1, 0), o = new THREE.Object3D(), giro = new THREE.Quaternion();
  cuerpo.updateMatrixWorld();
  for (let i = 0; i < N; i++) {
    const r = 1.06 * Math.sqrt((i + 0.5) / N) + (rnd() - 0.5) * 0.07, a = i * 2.39996 + (rnd() - 0.5) * 0.4;
    rayo.set(new THREE.Vector3(Math.cos(a) * r, 3, Math.sin(a) * r), abajo);
    const toque = rayo.intersectObject(cuerpo)[0];
    if (toque) { o.position.copy(toque.point); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), toque.face.normal); giro.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * TAU); o.quaternion.multiply(giro); o.scale.setScalar(0.85 + rnd() * 0.35); }
    o.updateMatrix(); sesamo.setMatrixAt(i, o.matrix);
  }
  sesamo.castShadow = true;
  return grupo(cuerpo, sesamo);
}

// --- Rellenos ---
function carne() {
  const g = girar(disco(1.2, 0.33, 0.13, 26, 16), 150, (v, a, r) => {
    const k = 1 + fbm(Math.cos(a) * 2.4, 9, Math.sin(a) * 2.4) * 0.06; v.x *= k; v.z *= k;
    const f = fbm(v.x * 6.5, v.y * 6.5, v.z * 6.5) * 0.055 + noise(v.x * 17, v.y * 17, v.z * 17) * 0.017;
    v.y += (v.y > 0.16 ? 1 : -0.4) * f; if (r > 0.88) { v.x *= 1 + f * 0.8; v.z *= 1 + f * 0.8; }
  });
  const a = C('#33180d'), b = C('#6d3a1e'), c = C('#8d4f2a');
  pintar(g, (v) => { const t = fbm(v.x * 5, v.y * 5, v.z * 5) * 0.9 + 0.48 + noise(v.x * 15, v.y * 15, v.z * 15) * 0.22; return t < 0.5 ? mezcla(a, b, t * 2) : mezcla(b, c, t * 2 - 1); });
  return grupo(malla(g, material({ vertexColors: true, roughness: 0.55, clearcoat: 0.4, clearcoatRoughness: 0.42 })));
}
function pollo() {
  const g = girar(disco(1.2, 0.33, 0.15, 30, 18), 170, (v, a, r) => {
    const k = 1 + fbm(Math.cos(a) * 1.7, 21, Math.sin(a) * 1.7) * 0.13; v.x *= k; v.z *= k;
    const f = Math.abs(fbm(v.x * 7, v.y * 7 + 4, v.z * 7)) * 0.12 + Math.max(0, noise(v.x * 19, v.y * 19, v.z * 19)) * 0.04;
    v.y += (v.y > 0.16 ? 1 : -0.3) * f; if (r > 0.86) { v.x *= 1 + f; v.z *= 1 + f; }
  });
  const a = C('#a8551a'), b = C('#dc8f34'), c = C('#f4bf66');
  pintar(g, (v) => { const t = Math.abs(fbm(v.x * 7, v.y * 7 + 4, v.z * 7)) * 1.9 + noise(v.x * 9, v.y * 9, v.z * 9) * 0.16 + 0.16; return t < 0.5 ? mezcla(a, b, t * 2) : mezcla(b, c, t * 2 - 1); });
  return grupo(malla(g, material({ vertexColors: true, roughness: 0.68, clearcoat: 0.12 })));
}
function queso() {
  const L = 1.25, borde = 1.23, curva = 0.12;
  const g = lamina(56, 56, 0.05, (u, v, dy) => {
    let x = (u * 2 - 1) * L, z = (v * 2 - 1) * L;
    const r = Math.hypot(x, z) || 1e-6, s = r - borde;
    let y = 0.07 + fbm(x * 1.5, 2, z * 1.5) * 0.012;
    if (s > 0) { // pasado el borde, la lámina se dobla y cae
      const ang = Math.min(s / curva, 1.22), resto = Math.max(0, s - 1.22 * curva);
      const nr = borde + (curva + dy) * Math.sin(ang) + resto * Math.cos(ang);
      y -= curva - (curva + dy) * Math.cos(ang) + resto * Math.sin(ang);
      x *= nr / r; z *= nr / r; return new THREE.Vector3(x, y, z);
    }
    return new THREE.Vector3(x, y + dy, z);
  });
  return grupo(malla(g, material({ color: '#ff9200', roughness: 0.42, clearcoat: 0.2, clearcoatRoughness: 0.35, side: THREE.DoubleSide })));
}
let texTocino;
function tocino() {
  texTocino ??= lienzo(512, (c, L) => {
    const im = c.createImageData(L, L), a = C('#8a2417'), b = C('#c4492c'), d = C('#f3c99c');
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
      const u = x / L, v = y / L + fbm(u * 5, 1, y / L * 2) * 0.09;
      const grasa = smooth(0.1, 0.5, Math.sin(v * 17 + fbm(u * 3, 7, v * 3) * 3.2)) * 0.95;
      const k = mezcla(mezcla(a, b, noise(u * 34, v * 12, 3) * 0.5 + 0.5), d, grasa).convertLinearToSRGB(), i = (y * L + x) * 4;
      im.data[i] = k.r * 255; im.data[i + 1] = k.g * 255; im.data[i + 2] = k.b * 255; im.data[i + 3] = 255;
    }
    c.putImageData(im, 0, 0);
  });
  const mat = material({ map: texTocino, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.3, side: THREE.DoubleSide });
  const tiras = [[-0.62, 0.1, 0], [0.02, -0.07, 1.9], [0.64, 0.05, 3.7]].map(([z0, giro, fase]) => {
    const g = lamina(110, 12, 0.035, (u, v, dy) => {
      const x = (u * 2 - 1) * 1.52, onda = Math.sin(x * 6.4 + fase) * 0.052 + Math.sin(x * 11 + fase * 2) * 0.014;
      const z = (v - 0.5) * 0.5 + Math.sin(x * 2.2 + fase) * 0.035 + Math.sin(x * 9 + v * 2) * 0.012;
      return new THREE.Vector3(x, 0.095 + onda + (v - 0.5) * Math.sin(x * 4 + fase) * 0.05 - smooth(1.2, 1.55, Math.abs(x)) * 0.13 + dy, z);
    });
    const m = malla(g, mat); m.position.z = z0; m.rotation.y = giro; return m;
  });
  return grupo(...tiras);
}
function lechuga() {
  const p = []; for (let i = 0; i <= 34; i++) p.push([1.52 * (i / 34), 0.05]);
  const hoja = (fase, tam, alto) => {
    const g = girar(p, 260, (v, a, r) => {
      const e = Math.pow(r, 3.2);
      const o = Math.sin(a * 9 + fase + Math.sin(a * 2) * 1.4) * 0.1 + Math.sin(a * 21 + fase * 2 + r * 3) * 0.052 + Math.sin(a * 43 + fase) * 0.018;
      const k = tam * (1 + (Math.sin(a * 5 + fase) * 0.035 + Math.sin(a * 13 + fase) * 0.02) * r);
      v.x *= k; v.z *= k; v.y = alto + o * e + fbm(v.x * 3, fase, v.z * 3) * 0.03 - Math.pow(r, 5) * 0.06;
    });
    const a = C('#d9e88f'), b = C('#74b52c'), c = C('#3b8a1c');
    pintar(g, (v) => { const r = Math.hypot(v.x, v.z) / 1.5, vena = Math.pow(Math.abs(Math.sin(Math.atan2(v.z, v.x) * 7 + r * 2)), 10) * 0.35; return r < 0.6 ? mezcla(a, b, smooth(0.05, 0.75, r) - vena) : mezcla(b, c, smooth(0.65, 1.05, r) + v.y * 1.2 - vena * 0.5); });
    return malla(g, material({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4 }));
  };
  return grupo(hoja(0, 1, 0.035), hoja(2.1, 0.94, 0.085));
}
let texTomate, texPepino;
function rodaja(R, h, tex, onda = 0) {
  const g = girar(disco(R, h, 0.045, 8, 8), 72, (v, a, r) => { const k = 1 + Math.sin(a * 22) * onda * r; v.x *= k; v.z *= k; });
  return malla(g, material({ map: tex, roughness: 0.42, clearcoat: 0.2, clearcoatRoughness: 0.3, specularIntensity: 0.55 }));
}
function tomate() {
  texTomate ??= lienzo(512, (c, L) => {
    const m = L / 2, rnd = azar(5);
    c.fillStyle = '#c91f12'; c.fillRect(0, 0, L, L);
    c.fillStyle = '#ea4a30'; c.beginPath(); c.arc(m, m, m * 0.92, 0, TAU); c.fill();
    for (let i = 0; i < 6; i++) {
      c.save(); c.translate(m, m); c.rotate((i / 6) * TAU + 0.2);
      const gr = c.createRadialGradient(m * 0.52, 0, 4, m * 0.52, 0, m * 0.34); gr.addColorStop(0, '#f79a3c'); gr.addColorStop(1, '#d9331c');
      c.fillStyle = gr; c.beginPath(); c.ellipse(m * 0.53, 0, m * 0.29, m * 0.2, 0, 0, TAU); c.fill();
      c.fillStyle = '#fbe2a0'; for (let s = 0; s < 8; s++) { c.beginPath(); c.ellipse(m * (0.32 + rnd() * 0.4), m * (rnd() - 0.5) * 0.26, 8, 5, rnd() * 3, 0, TAU); c.fill(); }
      c.restore();
    }
    c.fillStyle = '#f4826a'; c.beginPath(); c.arc(m, m, m * 0.13, 0, TAU); c.fill();
  });
  return grupo(...[[0.58, 0.02, 0], [-0.32, 0.5, 2], [-0.3, -0.52, 4]].map(([x, z, r], i) => { const s = rodaja(0.72, 0.1, texTomate); s.position.set(x, 0.01 + i * 0.022, z); s.rotation.set(0.03 * (i - 1), r, 0.035 * (1 - i)); return s; }));
}
function pepinillos() {
  texPepino ??= lienzo(256, (c, L) => {
    const m = L / 2, rnd = azar(9);
    c.fillStyle = '#3f6414'; c.fillRect(0, 0, L, L);
    const gr = c.createRadialGradient(m, m, 6, m, m, m * 0.9); gr.addColorStop(0, '#d3d97a'); gr.addColorStop(0.65, '#a9bd45'); gr.addColorStop(1, '#7f9c2a');
    c.fillStyle = gr; c.beginPath(); c.arc(m, m, m * 0.88, 0, TAU); c.fill();
    c.fillStyle = '#eef0b6'; for (let i = 0; i < 26; i++) { const a = rnd() * TAU, r = m * (0.22 + rnd() * 0.32); c.beginPath(); c.ellipse(m + Math.cos(a) * r, m + Math.sin(a) * r, 8, 4, a, 0, TAU); c.fill(); }
  });
  const rnd = azar(31);
  return grupo(...Array.from({ length: 6 }, (_, i) => { const s = rodaja(0.44, 0.075, texPepino, 0.028), a = (i / 5) * TAU, r = i === 5 ? 0 : 0.8; s.position.set(Math.cos(a) * r, i === 5 ? 0.03 : 0.005 + (i % 2) * 0.022, Math.sin(a) * r); s.rotation.set((rnd() - 0.5) * 0.09, rnd() * TAU, (rnd() - 0.5) * 0.09); return s; }));
}
function cebolla() {
  const piel = C('#8e2a6b'), pulpa = C('#fbeef5');
  const mat = material({ vertexColors: true, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const aro = (R, x, z, y, gx, gz) => {
    const p = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * TAU; p.push([R + Math.cos(a) * 0.055, 0.05 + Math.sin(a) * 0.05]); }
    const g = girar(p, 80, (v, a) => { const k = 1 + Math.sin(a * 2 + R * 9) * 0.045; v.x *= k; v.z /= k; });
    pintar(g, (v) => mezcla(pulpa, piel, smooth(R + 0.005, R + 0.05, Math.hypot(v.x, v.z))));
    const m = malla(g, mat); m.position.set(x, y, z); m.rotation.set(gx, 0, gz); return m;
  };
  return grupo(aro(0.98, 0, 0, 0, 0.01, 0.02), aro(0.7, 0.34, 0.1, 0.028, -0.03, 0.03), aro(0.62, -0.42, 0.3, 0.032, 0.04, -0.02), aro(0.48, -0.1, -0.55, 0.03, 0.03, 0.04), aro(0.36, 0.36, 0.08, 0.025, 0, 0), aro(0.3, -0.42, 0.32, 0.03, 0.02, 0.02));
}
function huevo() {
  const g = girar(disco(1.3, 0.075, 0.035, 26, 8), 150, (v, a, r) => {
    const k = 1 + (Math.sin(a * 3 + 1) * 0.07 + Math.sin(a * 5) * 0.05 + noise(Math.cos(a) * 4, 2, Math.sin(a) * 4) * 0.08) * r;
    v.x *= k; v.z *= k; v.y += fbm(v.x * 3, 8, v.z * 3) * 0.035 * r - Math.pow(r, 6) * 0.05 + 0.045 * (1 - smooth(0.3, 0.62, r));
  });
  const blanco = C('#fffdf6'), tostado = C('#d89a4c');
  pintar(g, (v) => { const a = Math.atan2(v.z, v.x), R = 1.3 * (1 + Math.sin(a * 3 + 1) * 0.07 + Math.sin(a * 5) * 0.05); return mezcla(blanco, tostado, smooth(0.9, 1.05, Math.hypot(v.x, v.z) / R) * (0.55 + noise(v.x * 8, 1, v.z * 8) * 0.45)); });
  const yema = malla(new THREE.SphereGeometry(0.42, 40, 24, 0, TAU, 0, Math.PI / 2), material({ color: '#ff9d0a', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08 }));
  yema.scale.y = 0.5; yema.position.set(0.1, 0.09, 0.06);
  return grupo(malla(g, material({ vertexColors: true, roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.25 })), yema);
}
function palta() {
  const f = new THREE.Shape(); f.absarc(0, 0, 0.78, -1.05, 1.05, false); f.absarc(-0.2, 0, 0.62, 0.86, -0.86, true); f.closePath();
  const g = new THREE.ExtrudeGeometry(f, { depth: 0.07, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.025, bevelSegments: 4, curveSegments: 30 });
  g.rotateX(-Math.PI / 2); g.translate(-0.6, 0.025, 0);
  const piel = C('#4f8420'), medio = C('#a9c94a'), centro = C('#eee79a');
  pintar(g, (v) => { const r = Math.hypot(v.x + 0.6, v.z); return r > 0.68 ? mezcla(medio, piel, smooth(0.68, 0.8, r)) : mezcla(centro, medio, smooth(0.44, 0.68, r)); });
  const mat = material({ vertexColors: true, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3 });
  return grupo(...Array.from({ length: 8 }, (_, i) => { const m = malla(g, mat), a = (i / 8) * TAU; m.position.set(Math.cos(a) * 0.72, 0.012 + (i % 2) * 0.012, Math.sin(a) * 0.72); m.rotation.set(0.05, -a + 0.55, 0.07); return m; }));
}

function champinones() {
  const f = new THREE.Shape();
  f.moveTo(-0.1, -0.34); f.bezierCurveTo(-0.13, -0.15, -0.1, -0.08, -0.12, -0.03);
  f.bezierCurveTo(-0.3, -0.13, -0.42, -0.05, -0.36, 0.1); f.bezierCurveTo(-0.28, 0.32, 0.28, 0.32, 0.36, 0.1);
  f.bezierCurveTo(0.42, -0.05, 0.3, -0.13, 0.12, -0.03); f.bezierCurveTo(0.1, -0.08, 0.13, -0.15, 0.1, -0.34); f.closePath();
  const g = new THREE.ExtrudeGeometry(f, { depth: 0.04, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.018, bevelSegments: 3, curveSegments: 18 });
  g.scale(1.3, 1.3, 1); g.rotateX(-Math.PI / 2); g.translate(0, 0.02, 0);
  const crema = C('#e3bd82'), tostado = C('#8a4f22'), oscuro = C('#472410');
  pintar(g, (v, n) => { const cara = Math.abs(n.y) > 0.8, lam = smooth(0.0, 0.1, 0.09 - Math.abs(-v.z - 0.0)) * (Math.abs(v.x) > 0.11 ? 1 : 0); return cara ? mezcla(mezcla(crema, tostado, 0.38 + fbm(v.x * 6, 1, v.z * 6) * 0.8), oscuro, lam * 0.75) : mezcla(tostado, oscuro, 0.35); });
  const mat = material({ vertexColors: true, roughness: 0.7, clearcoat: 0.05, specularIntensity: 0.4 }), rnd = azar(12);
  return grupo(...Array.from({ length: 8 }, (_, i) => { const m = malla(g, mat), r = i < 6 ? 0.83 : 0.25, b = (i / (i < 6 ? 6 : 2)) * TAU; m.position.set(Math.cos(b) * r, 0.01 + (i % 3) * 0.014, Math.sin(b) * r); m.rotation.set((rnd() - 0.5) * 0.12, rnd() * TAU, (rnd() - 0.5) * 0.12); return m; }));
}
function salsa() {
  // Capa brillante que rebalsa y chorrea por el borde.
  const B = 1.2, c = 0.07, h = 0.055, gotas = [[0.5, 0.42, 0.13], [1.5, 0.24, 0.1], [2.25, 0.5, 0.12], [3.3, 0.3, 0.15], [4.15, 0.46, 0.11], [5.1, 0.26, 0.12], [5.8, 0.36, 0.1]];
  const g = girar(disco(1, h, 0.03, 60, 10), 260, (v, a, r) => {
    let largo = 1.17 + Math.sin(a * 3 + 1) * 0.045 + Math.sin(a * 7) * 0.02;
    for (const [en, cae, ancho] of gotas) { const d = Math.atan2(Math.sin(a - en), Math.cos(a - en)); largo += cae * Math.exp(-(d * d) / (ancho * ancho)); }
    const rho = r * largo, t = v.y * (1 + smooth(0.86, 0.97, r) * (largo > 1.3 ? 0.9 : 0.2));
    let R = rho, y = t + fbm(v.x * 3, 3, v.z * 3) * 0.012;
    if (rho > B) { const ang = Math.min((rho - B) / c, 1.5), resto = Math.max(0, rho - B - 1.5 * c); R = B + (c + t) * Math.sin(ang) + resto * Math.cos(ang); y = -c + (c + t) * Math.cos(ang) - resto * Math.sin(ang); }
    v.set(Math.cos(a) * R, y, Math.sin(a) * R);
  });
  return grupo(malla(g, material({ color: '#e2500c', roughness: 0.3, clearcoat: 0.35, clearcoatRoughness: 0.15, specularIntensity: 0.4, envMapIntensity: 0.6 })));
}

// --- Tabla de madera y papel a cuadros ---
export function tabla() {
  const veta = lienzo(1024, (c, L) => {
    const im = c.createImageData(L, L), a = C('#7a4523'), b = C('#b87b45'), d = C('#4d2812');
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
      const u = x / L, liston = Math.floor((y / L) * 5), w = (y / L) * 5 - liston;
      const f = fbm(u * 3 + liston * 9, w * 5 + liston * 3, 1), v = Math.sin((w * 7 + f * 3.4 + liston) * 5) * 0.5 + 0.5;
      const junta = smooth(0.012, 0.03, Math.min(w, 1 - w)), k = mezcla(d, mezcla(a, b, v * 0.6 + noise(u * 90, w * 260, liston) * 0.12 + (liston % 2) * 0.16), junta).convertLinearToSRGB(), i = (y * L + x) * 4;
      im.data[i] = k.r * 255; im.data[i + 1] = k.g * 255; im.data[i + 2] = k.b * 255; im.data[i + 3] = 255;
    }
    c.putImageData(im, 0, 0);
  });
  return malla(girar(disco(2.12, 0.17, 0.05, 6, 10), 128), material({ map: veta, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4 }));
}
export function papel() {
  const g = lamina(60, 60, 0.012, (u, v, dy) => {
    const x = (u * 2 - 1) * 1.5, z = (v * 2 - 1) * 1.5, r = Math.hypot(x, z), e = smooth(1.15, 2.1, r);
    return new THREE.Vector3(x, 0.012 + e * (0.2 + Math.sin(x * 3 + z * 2) * 0.05 + fbm(x * 1.4, 3, z * 1.4) * 0.12) + dy, z);
  });
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = malla(g, material({ map: t, roughness: 0.75, side: THREE.DoubleSide }));
  m.userData.tenir = (color) => { const p = c.getContext('2d'), n = 12, l = 512 / n; p.fillStyle = '#fbf3e4'; p.fillRect(0, 0, 512, 512); p.fillStyle = color; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if ((i + j) % 2) p.fillRect(i * l, j * l, l + 0.5, l + 0.5); t.needsUpdate = true; };
  return m;
}

const FABRICA = { carne, pollo, queso, tocino, huevo, palta, lechuga, tomate, cebolla, pepinillos, champinones, salsa };
const moldes = {};
// Cada tipo se modela una sola vez; las copias comparten geometría y solo clonan el material.
export function crear(id) {
  moldes[id] ??= FABRICA[id]();
  const copia = moldes[id].clone();
  copia.traverse((o) => { if (o.isMesh) o.material = o.material.clone(); });
  return copia;
}
