// Escena 3D: apila, suelta, separa y quita pisos con una física simple de resortes.
import * as THREE from 'three';
import { crear, panAbajo, panArriba, tabla, papel, ALTO_PAN } from './ingredientes.js';
import { PORID } from './catalogo.js';

const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
const quieto = matchMedia('(prefers-reduced-motion: reduce)');

// Color de las migas que saltan cuando cae cada ingrediente.
const MIGAS = { carne: '#6d3a1e', pollo: '#f0b04e', queso: '#ff9d1c', tocino: '#c4492c', huevo: '#fff6df', palta: '#a9c94a', lechuga: '#74b52c', tomate: '#ea4a30', cebolla: '#d58cbc', pepinillos: '#a9bd45', champinones: '#d9b583', salsa: '#e2500c' };

function estudio() {
  const s = new THREE.Scene(), caja = new THREE.BoxGeometry();
  s.background = new THREE.Color('#33436f');
  const luz = (color, fuerza, pos, tam) => { const m = new THREE.Mesh(caja, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(fuerza) })); m.position.set(...pos); m.scale.set(...tam); s.add(m); };
  luz('#fff6e6', 9, [0, 6, 1.5], [6, 0.2, 4]);
  luz('#ffffff', 5, [-6, 2, 3], [0.2, 4, 3]);
  luz('#ffe0b0', 3, [6, 1.5, 2], [0.2, 4, 2.4]);
  luz('#ffe9d2', 0.9, [0, 2.5, -6], [7, 3, 0.2]);
  luz('#fff4e2', 1.4, [0, 1.5, 8], [7, 2.4, 0.2]);
  luz('#c9b8a4', 0.8, [0, -3, 0], [12, 0.2, 12]);
  return s;
}

export function crearEscena(marco, { alTocar, alFallar }) {
  const render = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false });
  render.toneMapping = THREE.ACESFilmicToneMapping;
  render.toneMappingExposure = 1.05;
  render.shadowMap.enabled = true;
  render.shadowMap.type = THREE.PCFSoftShadowMap;

  const escena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(render);
  escena.environment = pmrem.fromScene(estudio(), 0.03).texture;
  escena.environmentIntensity = 0.75;
  const camara = new THREE.PerspectiveCamera(28, 1, 0.1, 80);

  const sol = new THREE.DirectionalLight('#fff1da', 2.5);
  sol.position.set(-3.5, 8, 5);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, { left: -3.4, right: 3.4, top: 6, bottom: -3.4, near: 1, far: 22 });
  sol.shadow.radius = 5; sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.025;
  escena.add(sol, sol.target);

  // --- Miniaturas de los botones: se dibujan con los mismos modelos ---
  function miniaturas(ids) {
    const T = 220, cam = new THREE.PerspectiveCamera(22, 1, 0.1, 30), out = {};
    cam.position.set(0, 4.5, 5.6); cam.lookAt(0, 0.08, 0);
    render.setPixelRatio(1); render.setSize(T, T, false); render.setClearColor(0, 0);
    const s = new THREE.Scene(); s.environment = escena.environment; s.environmentIntensity = 0.85;
    const l = new THREE.DirectionalLight('#fff1da', 2.6); l.position.set(-3, 6, 4); s.add(l);
    for (const id of ids) { const m = crear(id); m.rotation.y = 0.5; s.add(m); render.render(s, cam); out[id] = render.domElement.toDataURL('image/webp', 0.9); s.remove(m); }
    return out;
  }

  // --- Tabla, papel y sombra ---
  const giro = new THREE.Group(); escena.add(giro);
  const madera = tabla(); madera.position.y = -0.18; giro.add(madera);
  const hoja = papel(); hoja.rotation.y = 0.4; giro.add(hoja);
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ color: '#000000', opacity: 0.4 }));
  suelo.rotation.x = -Math.PI / 2; suelo.position.y = -0.19; suelo.receiveShadow = true; escena.add(suelo);

  const abajo = panAbajo(); giro.add(abajo);
  const tapa = { malla: panArriba(), y: ALTO_PAN, vy: 0, cae: false };
  tapa.malla.position.y = tapa.y; giro.add(tapa.malla);

  // --- Contraluz, migas, vapor y chispas ---
  const contraA = new THREE.SpotLight('#ffffff', 70, 0, 0.7, 0.8), contraB = new THREE.SpotLight('#ffffff', 45, 0, 0.7, 0.8);
  contraA.position.set(5, 4.5, -5.5); contraB.position.set(-5.5, 2.4, -4.5); escena.add(contraA, contraA.target, contraB, contraB.target);
  const NM = 110, migas = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.6 }), NM), datos = Array.from({ length: NM }, () => ({ vida: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0 }));
  const caja = new THREE.Object3D(), tono = new THREE.Color(); let turno = 0;
  migas.frustumCulled = false; for (let i = 0; i < NM; i++) { migas.setColorAt(i, tono); caja.scale.setScalar(0); caja.updateMatrix(); migas.setMatrixAt(i, caja.matrix); } giro.add(migas);
  function salpicar(id, y) {
    if (quieto.matches) return;
    for (let k = 0; k < 13; k++) { const d = datos[turno], a = Math.random() * Math.PI * 2, r = 1.15; d.vida = 0.9; d.t = 0.014 + Math.random() * 0.026; d.p.set(Math.cos(a) * r, y + 0.05, Math.sin(a) * r); d.v.set(Math.cos(a) * (0.8 + Math.random() * 1.7), 1 + Math.random() * 2.2, Math.sin(a) * (0.8 + Math.random() * 1.7)); migas.setColorAt(turno, tono.set(MIGAS[id] ?? '#e2a04e')); turno = (turno + 1) % NM; }
    migas.instanceColor.needsUpdate = true;
  }
  const punto = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const vapor = Array.from({ length: 9 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: punto, transparent: true, opacity: 0, depthWrite: false })); s.userData = { t: i / 9, x: Math.random() * 2 - 1 }; escena.add(s); return s; });
  const NC = 46, posC = new Float32Array(NC * 3); for (let i = 0; i < NC; i++) { posC[i * 3] = (Math.random() - 0.5) * 9; posC[i * 3 + 1] = Math.random() * 6; posC[i * 3 + 2] = -1 - Math.random() * 4; }
  const geoC = new THREE.BufferGeometry(); geoC.setAttribute('position', new THREE.BufferAttribute(posC, 3));
  const chispas = new THREE.Points(geoC, new THREE.PointsMaterial({ map: punto, size: 0.13, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending })); escena.add(chispas);
  let calor = 0, reloj = 0;
  function ambiente(dt) {
    reloj += dt; let vivas = false;
    datos.forEach((d, i) => { if (d.vida <= 0) return; vivas = true; d.vida -= dt; d.v.y -= 9 * dt; d.p.addScaledVector(d.v, dt); if (d.p.y < 0.02) { d.p.y = 0.02; d.v.multiplyScalar(0.3); } caja.position.copy(d.p); caja.scale.setScalar(d.vida > 0 ? d.t * Math.min(1, d.vida * 5) : 0); caja.updateMatrix(); migas.setMatrixAt(i, caja.matrix); });
    if (vivas) migas.instanceMatrix.needsUpdate = true;
    const caliente = pisos.some((p) => (p.id === 'carne' || p.id === 'pollo') && !p.cae) ? 1 : 0; calor += (caliente - calor) * Math.min(1, dt * 1.5);
    for (const s of vapor) { const u = s.userData; u.t += dt * 0.17; if (u.t > 1) { u.t -= 1; u.x = Math.random() * 2 - 1; } s.position.set(u.x * 0.95 + Math.sin(u.t * 6 + u.x * 9) * 0.16, tapa.y * 0.55 + u.t * 2.3, -0.9); s.scale.setScalar(0.7 + u.t * 1.5); s.material.opacity = calor * Math.sin(u.t * Math.PI) * 0.15; }
    for (let i = 0; i < NC; i++) { posC[i * 3 + 1] += dt * (0.16 + (i % 5) * 0.05); posC[i * 3] += Math.sin(reloj * 0.7 + i) * dt * 0.1; if (posC[i * 3 + 1] > 6.5) posC[i * 3 + 1] = -0.5; }
    geoC.attributes.position.needsUpdate = true;
  }
  function pintarTema({ contra, papel: cuadros, chispa }) { contraA.color.set(contra); contraB.color.set(contra); hoja.userData.tenir(cuadros); chispas.material.color.set(chispa); }

  let pisos = [], sueltos = [], separado = 0, separar = false, elegido = null, serie = 0;
  const altoTotal = () => pisos.reduce((s, p) => s + PORID[p.id].alto, 0);

  // Lleva la torre 3D a la lista pedida. Reutiliza los pisos que siguen en ella.
  function sincronizar(lista) {
    const quedan = new Set(lista.map((c) => c.clave));
    for (const p of pisos) if (!quedan.has(p.clave)) lanzar(p);
    const previos = new Map(pisos.map((p) => [p.clave, p]));
    let espera = 0;
    pisos = lista.map(({ id, clave }) => {
      if (previos.has(clave)) return previos.get(clave);
      const m = crear(id); m.rotation.y = (serie++ * 1.37) % (Math.PI * 2);
      const p = { id, clave, malla: m, y: 0, vy: 0, cae: true, espera: quieto.matches ? 0 : espera, golpe: 0, x: (Math.random() - 0.5) * 0.07, z: (Math.random() - 0.5) * 0.07 };
      espera += 0.13; m.visible = false; giro.add(m);
      m.traverse((o) => { o.userData.piso = p; });
      return p;
    });
    if (quieto.matches) { colocar(); for (const p of pisos) { p.y = p.meta; p.cae = false; p.malla.visible = true; } tapa.y = tapa.meta; }
    if (elegido && !pisos.includes(elegido)) elegido = null;
  }
  function lanzar(p) {
    if (quieto.matches) { giro.remove(p.malla); return; }
    const a = Math.random() * Math.PI * 2;
    p.v = new THREE.Vector3(Math.cos(a) * 4.6, 3.6, Math.sin(a) * 4.6); p.vida = 0; sueltos.push(p); marcar(p, false);
  }
  function marcar(p, si) { p?.malla.traverse((o) => { if (o.isMesh) { o.material.emissive.set(si ? '#ffd24a' : '#000000'); o.material.emissiveIntensity = si ? 0.32 : 0; } }); }
  function elegir(clave) { marcar(elegido, false); elegido = pisos.find((p) => p.clave === clave) ?? null; marcar(elegido, true); }

  function colocar() {
    const hueco = separado * 0.44;
    let y = ALTO_PAN + hueco;
    for (const p of pisos) { p.meta = y; y += PORID[p.id].alto + hueco; }
    tapa.meta = y + separado * 0.1;
  }
  function impacto(hasta, fuerza) { for (let i = hasta; i >= 0; i--) { pisos[i].vy -= fuerza * Math.exp(-(hasta - i) * 0.3); pisos[i].golpe = Math.min(1, pisos[i].golpe + 0.5 * Math.exp(-(hasta - i) * 0.35)); } }

  // --- Interacción: arrastrar gira, tocar elige ---
  const puntero = { baja: false, x: 0, y: 0, recorrido: 0 };
  let angulo = 0.5, vAngulo = 0, altura = 0.3, inclina = 0, vInclina = 0, sinTocar = 9;
  const lona = render.domElement; marco.append(lona);
  lona.addEventListener('pointerdown', (e) => { Object.assign(puntero, { baja: true, x: e.clientX, y: e.clientY, recorrido: 0 }); lona.setPointerCapture(e.pointerId); sinTocar = 0; });
  lona.addEventListener('pointermove', (e) => {
    if (!puntero.baja) return;
    const dx = e.clientX - puntero.x, dy = e.clientY - puntero.y; puntero.x = e.clientX; puntero.y = e.clientY;
    puntero.recorrido += Math.abs(dx) + Math.abs(dy); sinTocar = 0;
    angulo += dx * 0.01; vAngulo = dx * 0.45; vInclina += dx * 0.012; altura = clamp(altura + dy * 0.004, 0.05, 1.05);
  });
  const rayo = new THREE.Raycaster();
  lona.addEventListener('pointerup', (e) => {
    puntero.baja = false; if (puntero.recorrido > 7) return;
    const r = lona.getBoundingClientRect();
    rayo.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camara);
    const toque = rayo.intersectObject(giro, true).find((t) => t.object.visible);
    alTocar(toque?.object.userData.piso?.clave ?? null);
  });
  lona.addEventListener('pointercancel', () => { puntero.baja = false; });

  let techo = 70, ancho = 1, alto = 1, escala = Math.min(devicePixelRatio || 1, 2);
  function medir() { ancho = marco.clientWidth || 1; alto = marco.clientHeight || 1; render.setPixelRatio(escala); render.setSize(ancho, alto); camara.aspect = ancho / alto; camara.updateProjectionMatrix(); }

  const vista = { centro: 0.7, lejos: 9 }, etiquetas = [];
  const v = new THREE.Vector3();
  function paso(dt) {
    separado = lerp(separado, separar ? 1 : 0, 1 - Math.exp(-7 * dt)); colocar();
    let cayendo = 0;
    pisos.forEach((p, i) => {
      if (p.espera > 0) { p.espera -= dt; cayendo++; return; }
      if (p.cae) {
        cayendo++;
        if (!p.malla.visible) { p.malla.visible = true; p.y = p.meta + 3.4; p.vy = -2; }
        p.vy -= 26 * dt; p.y += p.vy * dt;
        if (p.y <= p.meta) { p.y = p.meta; p.cae = false; p.vy = 0; p.golpe = 1; impacto(i - 1, 0.95); salpicar(p.id, p.y); vInclina += (Math.random() - 0.5) * 0.18; }
      } else { p.vy += ((p.meta - p.y) * 230 - p.vy * 17) * dt; p.y += p.vy * dt; }
      p.golpe *= Math.exp(-9 * dt);
    });
    // La tapa espera arriba mientras caen ingredientes y después baja.
    if (cayendo) { tapa.cae = true; const m = tapa.meta + 1.75; tapa.vy += ((m - tapa.y) * 95 - tapa.vy * 17) * dt; tapa.y += tapa.vy * dt; }
    else if (tapa.cae) { tapa.vy -= 24 * dt; tapa.y += tapa.vy * dt; if (tapa.y <= tapa.meta) { tapa.y = tapa.meta; tapa.cae = false; tapa.vy = 0; if (pisos.length) impacto(pisos.length - 1, 1.1); salpicar('pan', tapa.y); } }
    else { tapa.vy += ((tapa.meta - tapa.y) * 230 - tapa.vy * 17) * dt; tapa.y += tapa.vy * dt; }

    vInclina += (-inclina * 60 - vInclina * 5) * dt; inclina = clamp(inclina + vInclina * dt, -0.09, 0.09);
    const flex = (y) => inclina * y * y * 0.4;
    for (const p of pisos) {
      p.malla.position.set(p.x + flex(p.y), p.y, p.z); p.malla.rotation.z = -inclina * p.y * 0.7;
      const g = p.golpe * 0.13; p.malla.scale.set(1 + g * 0.5, 1 - g, 1 + g * 0.5);
    }
    tapa.malla.position.set(flex(tapa.y), tapa.y, 0); tapa.malla.rotation.z = -inclina * tapa.y * 0.7;
    sueltos = sueltos.filter((p) => {
      p.vida += dt; p.v.y -= 15 * dt; p.malla.position.addScaledVector(p.v, dt); p.malla.rotation.x += 5 * dt; p.malla.rotation.z += 3.4 * dt; p.malla.scale.setScalar(Math.max(0.01, 1 - Math.max(0, p.vida - 0.35) * 2.4));
      if (p.vida < 0.76) return true;
      giro.remove(p.malla); p.malla.traverse((o) => o.isMesh && o.material.dispose()); return false;
    });

    sinTocar += dt;
    if (!puntero.baja) { angulo += vAngulo * dt; vAngulo *= Math.exp(-3 * dt); if (sinTocar > 2.5 && !quieto.matches && !elegido) angulo += 0.22 * dt; }
    giro.rotation.y = angulo;

    // La cámara se aleja sola para que la torre completa quepa siempre.
    const cima = tapa.meta + 1.05, mediaV = Math.tan((camara.fov * Math.PI) / 360);
    // Se reserva espacio para el título arriba y los botones abajo.
    const arriba = techo, pie = ancho > 600 ? 116 : 76, util = Math.max(0.5, (alto - arriba - pie) / alto);
    const necesita = Math.max((cima + 0.75) / 2 / mediaV / util, 2.3 / (mediaV * camara.aspect)) + 1.1, k = 1 - Math.exp(-4.2 * dt);
    vista.lejos = lerp(vista.lejos, necesita, k); vista.centro = lerp(vista.centro, cima / 2 - 0.12 + ((arriba - pie) / alto) * vista.lejos * mediaV, k);
    camara.position.set(0, vista.centro + Math.sin(altura) * vista.lejos, Math.cos(altura) * vista.lejos); camara.lookAt(0, vista.centro, 0);
    sol.target.position.y = contraA.target.position.y = contraB.target.position.y = vista.centro * 0.6;
    if (!quieto.matches) ambiente(dt);
  }
  function posicionDe(p) { v.set(p.malla.position.x, p.y + PORID[p.id].alto / 2, 0).applyMatrix4(giro.matrixWorld); v.x = 1.45; v.z = 0; v.project(camara); return { x: ((v.x + 1) / 2) * ancho, y: ((1 - v.y) / 2) * alto }; }

  let antes = 0, cuadro = 0, visible = true, muestras = 0, suma = 0, alDibujar = () => {};
  function ciclo(t) {
    cuadro = requestAnimationFrame(ciclo);
    const real = antes ? (t - antes) / 1000 : 0.016; antes = t;
    let resto = Math.min(real, 0.06); while (resto > 0) { const d = Math.min(resto, 1 / 90); paso(d); resto -= d; }
    render.render(escena, camara); alDibujar();
    // En equipos lentos bajo la resolución en vez de perder fluidez.
    if (real < 0.4 && ++muestras > 8) { suma += real; if (muestras === 60) { if (suma / 52 > 0.03 && escala > 1) { escala = Math.max(1, escala - 0.5); medir(); } muestras = suma = 0; } }
  }
  function activar() { cancelAnimationFrame(cuadro); antes = 0; if (visible && !document.hidden) cuadro = requestAnimationFrame(ciclo); }
  document.addEventListener('visibilitychange', activar);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; activar(); }).observe(marco);
  lona.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(cuadro); alFallar(); });

  return {
    miniaturas, sincronizar, elegir,
    iniciar() { medir(); new ResizeObserver(medir).observe(marco); activar(); },
    separar(si) { separar = si; },
    pintarTema,
    // Alto en píxeles que ocupa el título: la cámara deja ese espacio libre.
    reservar(px) { techo = px; },
    enCadaCuadro(f) { alDibujar = f; },
    pisos: () => pisos.filter((p) => p.malla.visible).map((p) => ({ clave: p.clave, id: p.id, ...posicionDe(p) })),
    altoTotal,
  };
}
