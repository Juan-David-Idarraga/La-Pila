// Carta de ejemplo. Los precios viven aquí y son la única fuente del total.
export const BASE = { nombre: 'Pan brioche', precio: 2900 };

export const INGREDIENTES = [
  { id: 'carne', nombre: 'Carne', precio: 2500, alto: 0.34 },
  { id: 'pollo', nombre: 'Pollo crispy', precio: 2300, alto: 0.36 },
  { id: 'queso', nombre: 'Queso', precio: 900, alto: 0.08 },
  { id: 'tocino', nombre: 'Tocino', precio: 1500, alto: 0.15 },
  { id: 'huevo', nombre: 'Huevo frito', precio: 900, alto: 0.1 },
  { id: 'palta', nombre: 'Palta', precio: 1200, alto: 0.15 },
  { id: 'lechuga', nombre: 'Lechuga', precio: 400, alto: 0.14 },
  { id: 'tomate', nombre: 'Tomate', precio: 500, alto: 0.15 },
  { id: 'cebolla', nombre: 'Cebolla', precio: 400, alto: 0.12 },
  { id: 'pepinillos', nombre: 'Pepinillos', precio: 500, alto: 0.09 },
  { id: 'champinones', nombre: 'Champiñones', precio: 800, alto: 0.11 },
  { id: 'salsa', nombre: 'Salsa', precio: 300, alto: 0.06 },
];

export const PORID = Object.fromEntries(INGREDIENTES.map((i) => [i.id, i]));

// Siempre de abajo hacia arriba.
export const RECETAS = [
  { nombre: 'Clásica', capas: ['lechuga', 'tomate', 'carne', 'queso', 'cebolla', 'pepinillos'] },
  { nombre: 'Doble', capas: ['carne', 'queso', 'carne', 'queso', 'tocino', 'salsa'] },
  { nombre: 'A lo pobre', capas: ['carne', 'queso', 'cebolla', 'palta', 'huevo'] },
  { nombre: 'Crispy', capas: ['lechuga', 'pollo', 'queso', 'tomate', 'salsa'] },
  { nombre: 'Del bosque', capas: ['lechuga', 'carne', 'queso', 'champinones', 'cebolla'] },
];

export const MAX_PISOS = 14;
export const pesos = (n) => '$' + n.toLocaleString('es-CL');
export const total = (capas) => capas.reduce((suma, id) => suma + PORID[id].precio, BASE.precio);
