# Tostadero — Simulador de café de especialidad

Aplicación web interactiva que simula el circuito completo de una tienda online de café:
**catálogo → filtros → carrito → checkout → confirmación de pedido.**

Proyecto final del curso de JavaScript.

## Cómo ejecutar

El proyecto usa `fetch` para leer un archivo JSON local, por lo que **debe correr sobre un servidor** (no abriendo el `index.html` directamente).

Opción rápida con Visual Studio Code:
1. Instalá la extensión **Live Server**.
2. Click derecho sobre `index.html` → *Open with Live Server*.

O con Python:
```bash
python -m http.server 8000
# abrir http://localhost:8000
```

## Funcionalidades

- Catálogo cargado dinámicamente desde `data/productos.json` mediante **Fetch**.
- Filtros por categoría generados automáticamente.
- Carrito con agregar, sumar, restar, eliminar y vaciar.
- Control de stock por producto.
- Checkout en pasos con datos del cliente y número de pedido.
- Total calculado en tiempo real.

## Tecnologías

- HTML5 + CSS3 (responsive)
- JavaScript (ES6+): DOM, eventos, async/await, `map`/`filter`/`reduce`/`find`
- **SweetAlert2** — librería externa que reemplaza `alert`, `confirm` y `prompt`
- **Google Fonts** (Fraunces + Outfit)

## Estructura

```
cafe-simulador/
├── index.html
├── styles.css
├── app.js
└── data/
    └── productos.json
```
