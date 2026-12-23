import { INGREDIENTES, PORID, RECETAS, BASE, MAX_PISOS, pesos, total } from './catalogo.js';
import { crearEscena } from './escena.js';
import { TEMAS, TEMA_INICIAL } from './temas.js';

const $ = (id) => document.getElementById(id);
const CLAVE = 'la-pila-v1';
let capas = [], historia = [], serie = 0, elegida = null, separada = false, escena;

// ---------------------------------------------------------------------------
// Acciones: lo único que modifica la hamburguesa. En la etapa 2, la IA llamará
// a estas mismas funciones, así que todas validan y devuelven { ok, mensaje }.
// ---------------------------------------------------------------------------
const nueva = (id) => ({ id, clave: ++serie });
function cambiar(siguiente, mensaje) {
  historia.push(capas); if (historia.length > 40) historia.shift();
  capas = siguiente; elegida = null; dibujar(); avisar(mensaje);
  return { ok: true, mensaje, total: total(capas.map((c) => c.id)) };
}
function rechazar(mensaje) { avisar(mensaje, true); return { ok: false, mensaje }; }

export const acciones = {
  agregar(id) {
    if (!PORID[id]) return rechazar('Ese ingrediente no está en la carta.');
    if (capas.length >= MAX_PISOS) return rechazar(`Hasta ${MAX_PISOS} pisos: más arriba se cae.`);
    return cambiar([...capas, nueva(id)], `${PORID[id].nombre} arriba`);
  },
  quitar(clave) {
    const c = capas.find((x) => x.clave === clave); if (!c) return rechazar('Ese piso ya no está.');
    return cambiar(capas.filter((x) => x !== c), `Sin ${PORID[c.id].nombre.toLowerCase()}`);
  },
  quitarUltimo(id) { const c = capas.findLast((x) => x.id === id); return c ? acciones.quitar(c.clave) : rechazar('No hay ninguno para quitar.'); },
  mover(clave, dir) {
    const i = capas.findIndex((x) => x.clave === clave), j = i + dir;
    if (i < 0 || j < 0 || j >= capas.length) return rechazar('Ya está en el borde.');
    const s = [...capas]; [s[i], s[j]] = [s[j], s[i]]; const r = cambiar(s, `${PORID[s[j].id].nombre} ${dir > 0 ? 'sube' : 'baja'} un piso`);
    elegir(clave); return r;
  },
  receta(ids, nombre) { return cambiar(ids.slice(0, MAX_PISOS).map(nueva), nombre); },
  vaciar() { return cambiar([], 'Solo el pan. Parte de cero.'); },
  deshacer() { if (!historia.length) return rechazar('No hay nada que deshacer.'); capas = historia.pop(); elegida = null; dibujar(); avisar('Volvimos un paso'); return { ok: true }; },
  estado: () => ({ capas: capas.map((c) => c.id), total: total(capas.map((c) => c.id)) }),
};
window.laPila = acciones;

// --- Interfaz ---
let reloj;
function avisar(texto, alerta = false) { const a = $('aviso'); a.textContent = texto; a.classList.toggle('alerta', alerta); a.classList.add('ver'); clearTimeout(reloj); reloj = setTimeout(() => a.classList.remove('ver'), 1700); }

function nombrar(ids) {
  const r = RECETAS.find((x) => x.capas.join() === ids.join()); if (r) return r.nombre;
  if (!ids.length) return 'Pan con nada';
  const n = (id) => ids.filter((x) => x === id).length, carnes = n('carne') + n('pollo');
  if (!carnes) return 'Sin carne'; if (ids.length >= 12) return 'Rascacielos'; if (carnes >= 3) return 'La bestia'; if (n('queso') >= 3) return 'Lluvia de queso';
  return 'A tu manera';
}

function dibujar() {
  const ids = capas.map((c) => c.id), t = total(ids);
  $('nombre').textContent = nombrar(ids); ajustarTitulo();
  $('pisos').textContent = ids.length === 1 ? '1 piso' : `${ids.length} pisos`;
  $('total').textContent = pesos(t);
  for (const { id, nombre } of INGREDIENTES) {
    const n = ids.filter((x) => x === id).length, f = $('i-' + id);
    f.classList.toggle('con', n > 0); f.querySelector('output').textContent = n || '';
    f.querySelector('.menos').hidden = !n; f.querySelector('.mas').setAttribute('aria-label', `Agregar ${nombre}, llevas ${n}`);
  }
  $('deshacer').disabled = !historia.length; $('vaciar').disabled = !ids.length; $('separar').disabled = !ids.length;
  if (!ids.length && separada) alternarSeparar();
  escena?.sincronizar(capas); elegir(null);
  try { localStorage.setItem(CLAVE, JSON.stringify(ids)); } catch { /* sin almacenamiento */ }
}
// El nombre va gigante detrás de la hamburguesa, ajustado al ancho disponible.
function ajustarTitulo() {
  const h = $('nombre'), m = $('mesa'); h.style.fontSize = '100px';
  const px = Math.min((m.clientWidth * 0.9 / h.offsetWidth) * 100, m.clientHeight * 0.27, 210);
  h.style.fontSize = px + 'px'; escena?.reservar(h.offsetTop + px * 0.66);
}
function vestir(id, guardar = true) {
  const t = TEMAS[id]; if (!t) return;
  for (const [k, v] of Object.entries(t.css)) document.documentElement.style.setProperty('--' + k, v);
  escena?.pintarTema(t.luz);
  for (const b of $('temas').children) b.setAttribute('aria-pressed', b.dataset.t === id);
  if (guardar) try { localStorage.setItem(CLAVE + '-tema', id); } catch { /* sin almacenamiento */ }
}

function elegir(clave) {
  elegida = clave; escena?.elegir(clave);
  const c = capas.find((x) => x.clave === clave), i = capas.indexOf(c), g = $('globo');
  g.hidden = !c; if (!c) return;
  g.querySelector('b').textContent = PORID[c.id].nombre;
  $('subir').disabled = i === capas.length - 1; $('bajar').disabled = i === 0;
}
function alternarSeparar() { separada = !separada; escena?.separar(separada); $('separar').setAttribute('aria-pressed', separada); $('separar').querySelector('span').textContent = separada ? 'Juntar' : 'Separar'; }

$('carta').innerHTML = INGREDIENTES.map((i) => `<li id="i-${i.id}"><button class="mas" type="button" data-id="${i.id}"><img alt="" width="110" height="110"><b>${i.nombre}</b><span>${pesos(i.precio)}</span><output></output></button><button class="menos" type="button" data-id="${i.id}" aria-label="Quitar ${i.nombre}" hidden>−</button></li>`).join('');
$('recetas').innerHTML = RECETAS.map((r, i) => `<button type="button" data-r="${i}">${r.nombre}</button>`).join('') + '<button type="button" data-r="azar">Sorpréndeme</button>';
$('temas').innerHTML = Object.entries(TEMAS).map(([id, t]) => `<button type="button" data-t="${id}" aria-label="Paleta ${t.nombre}" title="${t.nombre}" style="--a:${t.muestra[0]};--b:${t.muestra[1]}"></button>`).join('');
$('temas').onclick = (e) => { const b = e.target.closest('button'); if (b) vestir(b.dataset.t); };
$('carta').onclick = (e) => { const b = e.target.closest('button'); if (b) b.classList.contains('mas') ? acciones.agregar(b.dataset.id) : acciones.quitarUltimo(b.dataset.id); };
$('recetas').onclick = (e) => {
  const r = e.target.closest('button')?.dataset.r; if (!r) return;
  if (r !== 'azar') return acciones.receta(RECETAS[r].capas, RECETAS[r].nombre);
  const al = (l) => l[Math.floor(Math.random() * l.length)], extra = INGREDIENTES.filter((i) => !['carne', 'pollo'].includes(i.id)).map((i) => i.id).sort(() => Math.random() - 0.5).slice(0, 3 + Math.floor(Math.random() * 3));
  extra.splice(1 + Math.floor(Math.random() * 2), 0, al(['carne', 'pollo'])); acciones.receta(extra, 'A ver qué te parece');
};
$('deshacer').onclick = acciones.deshacer; $('vaciar').onclick = acciones.vaciar; $('separar').onclick = alternarSeparar;
$('subir').onclick = () => acciones.mover(elegida, 1); $('bajar').onclick = () => acciones.mover(elegida, -1); $('quitar').onclick = () => acciones.quitar(elegida);
$('comanda').onclick = () => {
  const ids = capas.map((c) => c.id), lineas = [];
  for (const { id } of INGREDIENTES) { const n = ids.filter((x) => x === id).length; if (n) lineas.push([`${n}× ${PORID[id].nombre}`, pesos(PORID[id].precio * n)]); }
  $('lineas').innerHTML = [[`1× ${BASE.nombre}`, pesos(BASE.precio)], ...lineas].map(([a, b]) => `<li><span>${a}</span><b>${b}</b></li>`).join('');
  $('orden').textContent = ids.length ? 'De abajo hacia arriba: ' + ids.map((id) => PORID[id].nombre.toLowerCase()).join(', ') + '.' : 'Solo pan.';
  $('ticket-nombre').textContent = nombrar(ids); $('ticket-total').textContent = pesos(total(ids)); $('ticket').showModal();
};
$('cerrar').onclick = () => $('ticket').close();
$('ticket').onclick = (e) => { if (e.target === $('ticket')) $('ticket').close(); };
addEventListener('keydown', (e) => { if (e.key === 'Escape') elegir(null); if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); acciones.deshacer(); } });

// --- Arranque ---
function sin3D() { $('carga').hidden = false; $('carga').textContent = 'Tu navegador no pudo mostrar el 3D. Puedes armar el pedido igual.'; }
let inicio = RECETAS[0].capas;
try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (Array.isArray(g) && g.length && g.every((id) => PORID[id])) inicio = g.slice(0, MAX_PISOS); } catch { /* primera visita */ }
try {
  escena = crearEscena($('lona'), { alTocar: (clave) => elegir(clave === elegida ? null : clave), alFallar: sin3D });
  const mini = escena.miniaturas(INGREDIENTES.map((i) => i.id));
  for (const [id, src] of Object.entries(mini)) document.querySelector(`#i-${id} img`).src = src;
  escena.iniciar(); $('carga').hidden = true;
  const caja = $('etiquetas');
  escena.enCadaCuadro(() => {
    const p = escena.pisos();
    if (elegida) { const e = p.find((x) => x.clave === elegida), g = $('globo'); if (e) g.style.transform = `translate(${Math.min(e.x, $('lona').clientWidth - g.offsetWidth - 10)}px, ${Math.max(8, Math.min(e.y - g.offsetHeight / 2, $('lona').clientHeight - g.offsetHeight - 8))}px)`; }
    const ver = separada && !elegida; caja.classList.toggle('ver', ver); if (!ver) return;
    for (let i = 1; i < p.length; i++) p[i].y = Math.min(p[i].y, p[i - 1].y - 22); // que no se monten
    while (caja.children.length < p.length) caja.append(document.createElement('span'));
    [...caja.children].forEach((s, i) => { s.hidden = !p[i]; if (p[i]) { s.textContent = PORID[p[i].id].nombre; s.style.transform = `translate(${Math.min(p[i].x, $('lona').clientWidth - s.offsetWidth - 8)}px, ${p[i].y - 14}px)`; } });
  });
} catch (error) { console.error(error); escena = null; sin3D(); }
let tema = TEMA_INICIAL; try { tema = localStorage.getItem(CLAVE + '-tema') ?? tema; } catch { /* primera visita */ }
vestir(TEMAS[tema] ? tema : TEMA_INICIAL, false);
capas = inicio.map(nueva); dibujar();
new ResizeObserver(ajustarTitulo).observe($('mesa')); document.fonts?.ready.then(ajustarTitulo);
