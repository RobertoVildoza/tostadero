// Estado de la aplicación
const estado = {
  productos: [],      // catálogo cargado desde el JSON
  carrito: [],        // { id, nombre, precio, emoji, cantidad }
  categoria: "Todas", // filtro activo
};

// Referencias al DOM
const dom = {
  catalogo: document.getElementById("catalogo"),
  filtros: document.getElementById("filtros"),
  panel: document.getElementById("panelCarrito"),
  items: document.getElementById("carritoItems"),
  total: document.getElementById("carritoTotal"),
  count: document.getElementById("cartCount"),
  overlay: document.getElementById("overlay"),
  btnCarrito: document.getElementById("btnAbrirCarrito"),
};

// Formatea un número como precio en pesos
const formatearPrecio = (valor) =>
  "$" + valor.toLocaleString("es-AR");

// Escapa HTML para poder mostrar texto de un input sin que se interprete como markup
const escaparHtml = (texto) =>
  texto.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Carga de datos
async function cargarProductos() {
  try {
    const respuesta = await fetch("data/productos.json");
    if (!respuesta.ok) throw new Error("No se pudo cargar el catálogo");
    estado.productos = await respuesta.json();
    renderizarFiltros();
    renderizarCatalogo();
  } catch (error) {
    dom.catalogo.innerHTML =
      `<div class="cargando">${error.message}. Intentá recargar la página.</div>`;
  }
}

// Filtros por categoría 
function renderizarFiltros() {
  // Categorías únicas obtenidas con métodos funcionales
  const categorias = ["Todas", ...new Set(estado.productos.map((p) => p.categoria))];

  dom.filtros.innerHTML = categorias
    .map(
      (cat) =>
        `<button class="chip ${cat === estado.categoria ? "activo" : ""}" data-cat="${cat}" aria-pressed="${cat === estado.categoria}">${cat}</button>`
    )
    .join("");
}

/* ------------------- Catálogo ------------------- */
function renderizarCatalogo() {
  const visibles =
    estado.categoria === "Todas"
      ? estado.productos
      : estado.productos.filter((p) => p.categoria === estado.categoria);

  if (visibles.length === 0) {
    dom.catalogo.innerHTML = `<div class="cargando">Sin productos en esta categoría.</div>`;
    return;
  }

  dom.catalogo.innerHTML = visibles
    .map((p) => {
      const agotado = p.stock === 0;
      return `
        <article class="card ${agotado ? "sin-stock" : ""}">
          <span class="card__emoji">${p.emoji}</span>
          <span class="card__cat">${p.categoria}</span>
          <h3 class="card__name">${p.nombre}</h3>
          <p class="card__desc">${p.descripcion}</p>
          <div class="card__foot">
            <span class="card__price">${formatearPrecio(p.precio)}</span>
            ${
              agotado
                ? `<span class="badge-stock">Agotado</span>`
                : `<button class="btn btn--solid" data-add="${p.id}">Agregar</button>`
            }
          </div>
        </article>`;
    })
    .join("");
}

/* ------------------- Carrito ------------------- */
function agregarAlCarrito(id) {
  const producto = estado.productos.find((p) => p.id === id);
  if (!producto || producto.stock === 0) return;

  const enCarrito = estado.carrito.find((item) => item.id === id);

  if (enCarrito) {
    if (enCarrito.cantidad >= producto.stock) {
      notificar("Sin más stock", `Solo hay ${producto.stock} unidades de ${producto.nombre}.`, "warning");
      return;
    }
    enCarrito.cantidad++;
  } else {
    estado.carrito.push({
      id: producto.id,
      nombre: producto.nombre,
      precio: producto.precio,
      emoji: producto.emoji,
      cantidad: 1,
    });
  }

  renderizarCarrito();
  toast(`${producto.nombre} agregado`);
}

function cambiarCantidad(id, delta) {
  const item = estado.carrito.find((i) => i.id === id);
  const producto = estado.productos.find((p) => p.id === id);
  if (!item) return;

  const nueva = item.cantidad + delta;
  if (nueva <= 0) {
    eliminarDelCarrito(id);
    return;
  }
  if (nueva > producto.stock) {
    notificar("Sin más stock", `Solo hay ${producto.stock} unidades disponibles.`, "warning");
    return;
  }
  item.cantidad = nueva;
  renderizarCarrito();
}

function eliminarDelCarrito(id) {
  estado.carrito = estado.carrito.filter((i) => i.id !== id);
  renderizarCarrito();
}

function calcularTotal() {
  // reduce para sumar precio * cantidad de cada item
  return estado.carrito.reduce((acc, i) => acc + i.precio * i.cantidad, 0);
}

function renderizarCarrito() {
  const totalUnidades = estado.carrito.reduce((acc, i) => acc + i.cantidad, 0);
  dom.count.textContent = totalUnidades;

  if (estado.carrito.length === 0) {
    dom.items.innerHTML = `<p class="carrito__vacio">Tu carrito está vacío</p>`;
  } else {
    dom.items.innerHTML = estado.carrito
      .map(
        (i) => `
        <div class="item">
          <span class="item__emoji">${i.emoji}</span>
          <div>
            <p class="item__name">${i.nombre}</p>
            <p class="item__price">${formatearPrecio(i.precio)} c/u</p>
            <div class="item__ctrls">
              <button class="item__btn" data-menos="${i.id}">−</button>
              <span class="item__qty">${i.cantidad}</span>
              <button class="item__btn" data-mas="${i.id}">+</button>
            </div>
          </div>
          <button class="item__del" data-del="${i.id}">🗑</button>
        </div>`
      )
      .join("");
  }

  dom.total.textContent = formatearPrecio(calcularTotal());
}

// Panel abrir/cerrar 
function abrirCarrito() {
  dom.panel.classList.add("abierto");
  dom.panel.setAttribute("aria-hidden", "false");
  dom.overlay.hidden = false;
  dom.btnCarrito.setAttribute("aria-label", "Cerrar carrito");
}
function cerrarCarrito() {
  dom.panel.classList.remove("abierto");
  dom.panel.setAttribute("aria-hidden", "true");
  dom.overlay.hidden = true;
  dom.btnCarrito.setAttribute("aria-label", "Abrir carrito");
}

// Checkout 
async function finalizarCompra() {
  if (estado.carrito.length === 0) {
    notificar("Carrito vacío", "Agregá productos antes de finalizar.", "info");
    return;
  }

  const total = calcularTotal();

  // Paso 1: confirmar pedido (reemplaza confirm)
  const confirma = await Swal.fire({
    title: "Confirmar pedido",
    html: `Vas a pagar <strong>${formatearPrecio(total)}</strong> por ${estado.carrito.reduce((a, i) => a + i.cantidad, 0)} producto(s).`,
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "Pagar",
    cancelButtonText: "Volver",
    confirmButtonColor: "#4a3424",
    cancelButtonColor: "#c8552b",
  });
  if (!confirma.isConfirmed) return;

  // Paso 2: pedir datos del cliente (reemplaza prompt)
  const datos = await Swal.fire({
    title: "Datos de envío",
    html:
      '<input id="swal-nombre" class="swal2-input" placeholder="Nombre y apellido">' +
      '<input id="swal-email" class="swal2-input" type="email" placeholder="Email">',
    focusConfirm: false,
    showCancelButton: true,
    confirmButtonText: "Confirmar compra",
    confirmButtonColor: "#4a3424",
    preConfirm: () => {
      const nombre = document.getElementById("swal-nombre").value.trim();
      const email = document.getElementById("swal-email").value.trim();
      if (!nombre || !email) {
        Swal.showValidationMessage("Completá todos los campos");
        return false;
      }
      return { nombre, email };
    },
  });
  if (!datos.isConfirmed) return;

  // Paso 3: simular procesamiento del pago
  await Swal.fire({
    title: "Procesando pago…",
    timer: 1400,
    timerProgressBar: true,
    didOpen: () => Swal.showLoading(),
    showConfirmButton: false,
  });

  // Paso 4: confirmación final y reseteo
  const numeroPedido = "TST-" + Date.now().toString().slice(-6);
  await Swal.fire({
    title: "¡Gracias por tu compra!",
    html: `Pedido <strong>${numeroPedido}</strong> confirmado.<br>Te enviamos el detalle a <strong>${escaparHtml(datos.value.email)}</strong>.`,
    icon: "success",
    confirmButtonText: "Listo",
    confirmButtonColor: "#4a3424",
  });

  estado.carrito = [];
  renderizarCarrito();
  cerrarCarrito();
}

// Notificaciones

function notificar(titulo, texto, icono) {
  Swal.fire({ title: titulo, text: texto, icon: icono, confirmButtonColor: "#4a3424" });
}

const toast = (texto) =>
  Swal.fire({
    toast: true,
    position: "bottom-end",
    text: texto,
    showConfirmButton: false,
    timer: 1600,
    timerProgressBar: true,
  });

// Eventos 

function registrarEventos() {
  // Filtros
  dom.filtros.addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    estado.categoria = chip.dataset.cat;
    renderizarFiltros();
    renderizarCatalogo();
  });

  // Agregar productos
  dom.catalogo.addEventListener("click", (e) => {
    const boton = e.target.closest("[data-add]");
    if (boton) agregarAlCarrito(Number(boton.dataset.add));
  });

  // Controles dentro del carrito
  dom.items.addEventListener("click", (e) => {
    const mas = e.target.closest("[data-mas]");
    const menos = e.target.closest("[data-menos]");
    const del = e.target.closest("[data-del]");
    if (mas) cambiarCantidad(Number(mas.dataset.mas), 1);
    if (menos) cambiarCantidad(Number(menos.dataset.menos), -1);
    if (del) eliminarDelCarrito(Number(del.dataset.del));
  });

  // Apertura / cierre del panel
  document.getElementById("btnAbrirCarrito").addEventListener("click", abrirCarrito);
  document.getElementById("btnCerrarCarrito").addEventListener("click", cerrarCarrito);
  dom.overlay.addEventListener("click", cerrarCarrito);
  document.getElementById("btnVaciar").addEventListener("click", () => {
    estado.carrito = [];
    renderizarCarrito();
  });
  document.getElementById("btnCheckout").addEventListener("click", finalizarCompra);
}

// Inicio 
document.addEventListener("DOMContentLoaded", () => {
  registrarEventos();
  renderizarCarrito();
  cargarProductos();
});
