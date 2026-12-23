// Paletas de la marca. `css` pinta la interfaz y `luz` la escena 3D.
export const TEMAS = {
  brasa: {
    nombre: 'Brasa', muestra: ['#7d1b12', '#ffb42b'],
    css: { centro: '#c8431f', medio: '#7d1b12', borde: '#280807', palabra: '#ffb42b', acento: '#ffb42b', 'sobre-acento': '#2a0b06', panel: '#1c0c09', tinta: '#fff0df', tarjeta: '#321710', activa: '#4d2214', gris: '#dcb49c' },
    luz: { contra: '#ff7a2a', papel: '#c22a17', chispa: '#ffb04a', aire: '#5a2415' },
  },
  tomate: {
    nombre: 'Tomate', muestra: ['#ee4427', '#ffd447'],
    css: { centro: '#ff7d5e', medio: '#ee4427', borde: '#c42b12', palabra: '#ffe3d6', acento: '#ffd447', 'sobre-acento': '#45130a', panel: '#fff5ef', tinta: '#45130a', tarjeta: '#ffe2d6', activa: '#ffffff', gris: '#8c4f40' },
    luz: { contra: '#ffd0b0', papel: '#e23a1e', chispa: '#fff0c0', aire: '#9a5140' },
  },
  palta: {
    nombre: 'Palta', muestra: ['#2f632f', '#dcef72'],
    css: { centro: '#6d9f45', medio: '#2f632f', borde: '#12301a', palabra: '#dcef72', acento: '#dcef72', 'sobre-acento': '#15341c', panel: '#f8faec', tinta: '#15341c', tarjeta: '#e5eecb', activa: '#ffffff', gris: '#55704a' },
    luz: { contra: '#e8ff9a', papel: '#3f7d35', chispa: '#e9f7a0', aire: '#4c6a40' },
  },
  cobalto: {
    nombre: 'Cobalto', muestra: ['#2453e0', '#ffc931'],
    css: { centro: '#5b85ff', medio: '#2453e0', borde: '#123399', palabra: '#ffc931', acento: '#ffc931', 'sobre-acento': '#0f1b45', panel: '#ffffff', tinta: '#0f1b45', tarjeta: '#e9eefc', activa: '#ffffff', gris: '#55608a' },
    luz: { contra: '#a9c4ff', papel: '#2453e0', chispa: '#dbe6ff', aire: '#33436f' },
  },
};
export const TEMA_INICIAL = 'brasa';
