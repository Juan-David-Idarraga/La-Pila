# La Pila

Arma tu hamburguesa en 3D: cada ingrediente cae, rebota y se apila sobre los demás.

![La Pila con la paleta Brasa](docs/brasa.webp)

La marca es ficticia y los precios son de ejemplo. No se envía ningún pedido.

## Qué hace

- 12 ingredientes modelados con código, sin archivos 3D que descargar.
- Física de resortes: la torre cede con cada impacto y el pan espera arriba.
- Tocar un piso permite subirlo, bajarlo o quitarlo.
- La vista separada muestra cada capa con su nombre.
- Cuatro paletas que cambian la interfaz, las luces y el papel de la mesa.
- Los ingredientes también se agregan y quitan con teclado, y respeta la preferencia de movimiento reducido.
- Baja la resolución por sí sola en equipos lentos.

## Probarlo en tu computador

No requiere instalación ni compilación. Solo un servidor local, porque usa módulos de JavaScript:

```bash
python3 -m http.server 8000
```

Luego abre `http://localhost:8000`.

## Cómo está organizado

| Archivo | Qué contiene |
|---|---|
| `catalogo.js` | Ingredientes, precios y recetas. Única fuente del total |
| `app.js` | Acciones que modifican la hamburguesa e interfaz |
| `escena.js` | Cámara, luces, física, migas y vapor |
| `ingredientes.js` | Modelos y texturas generados con código |
| `temas.js` | Paletas de color |

Todo cambio pasa por el objeto `acciones` de `app.js`, que valida y calcula el precio. Se puede probar desde la consola del navegador:

```js
laPila.agregar('queso'); // { ok: true, mensaje: 'Queso arriba', total: 9000 }
laPila.agregar('piña');  // { ok: false, mensaje: 'Ese ingrediente no está en la carta.' }
```

## Próximas etapas

- [x] Hamburguesa 3D interactiva
- [ ] Pedir conversando: la IA usará las mismas acciones, sin poder inventar ingredientes ni precios
- [ ] Pantalla de cocina en vivo
- [ ] Preguntas sobre ventas con gráficos
- [ ] Realidad aumentada

## Tecnologías

Three.js, JavaScript, HTML y CSS.

Hecho por [Juan David Idarraga](https://juan-david-idarraga.github.io/).
