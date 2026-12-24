<div align="center">

![La Pila: arma tu hamburguesa en 3D](docs/portada.webp)

</div>

## El problema

En una carta escrita, un pedido personalizado es difícil de imaginar. La Pila muestra la hamburguesa mientras la armas: cada ingrediente cae, rebota y se apila, y el total se actualiza al instante.

La marca es ficticia y los precios son de ejemplo. No se envía ningún pedido.

## Así se ve

### Las capas, una por una

![Vista separada con el nombre de cada capa](docs/capas.webp)

| La comanda | En el teléfono |
| :---: | :---: |
| <img src="docs/comanda.webp" alt="Comanda con el detalle y el total" width="520"> | <img src="docs/movil.webp" alt="La Pila en un teléfono" width="220"> |

### Cambia de paleta

| Brasa | Palta |
| :---: | :---: |
| <img src="docs/brasa.webp" alt="Paleta Brasa" width="420"> | <img src="docs/palta.webp" alt="Paleta Palta" width="420"> |

## Qué hace

- 12 ingredientes modelados con código, sin archivos 3D que descargar.
- Física de resortes: la torre cede con cada impacto y el pan espera arriba.
- Cada piso se puede subir, bajar o quitar.
- Recetas listas, deshacer y una opción al azar.
- Cuatro paletas que cambian la interfaz y las luces.
- Baja la resolución por sí sola en equipos lentos.
- Se pueden agregar y quitar ingredientes con teclado, y respeta la preferencia de movimiento reducido.

## Una decisión de diseño

Todo cambio pasa por el objeto `acciones` de `app.js`, que valida y calcula el precio. Así, la futura etapa de pedidos conversando no podrá inventar ingredientes ni precios.

```js
laPila.agregar('queso'); // { ok: true, mensaje: 'Queso arriba', total: 9000 }
laPila.agregar('piña');  // { ok: false, mensaje: 'Ese ingrediente no está en la carta.' }
```

## Tecnologías

Three.js, JavaScript, HTML y CSS.

## Probarlo en tu computador

No requiere instalación ni compilación; solo un servidor local, porque usa módulos de JavaScript.

```bash
python3 -m http.server 8000
```

Abre `http://localhost:8000`.

## Cómo está organizado

| Archivo | Qué contiene |
| --- | --- |
| `catalogo.js` | Ingredientes, precios y recetas. Única fuente del total |
| `app.js` | Acciones que modifican la hamburguesa e interfaz |
| `escena.js` | Cámara, luces, física, migas y vapor |
| `ingredientes.js` | Modelos y texturas generados con código |
| `temas.js` | Paletas de color |

## Estado

- [x] Hamburguesa 3D interactiva
- [ ] Pedir conversando
- [ ] Pantalla de cocina en vivo
- [ ] Preguntas sobre ventas con gráficos
- [ ] Realidad aumentada

---

Hecho por [Juan David Idarraga](https://juan-david-idarraga.github.io/).
