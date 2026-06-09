// ==========================================================================
// CONFIGURACIÓN DE BASE DE DATOS E INVENTARIO
// ==========================================================================
const TELEFONO_WHATSAPP = "51910969294"; 
const CONTRASEÑA_ACCESO = "1234"; // Clave del vendedor para desplegar panel

const datosGuardados = localStorage.getItem('inventario_artesanias');
let inventario = datosGuardados ? JSON.parse(datosGuardados) : [];

// Memoria dinámica del Carrito de Compras de los Clientes
let carrito = [];

let modoVendedorActivo = false; 
let categoriaSeleccionada = "Todos";
let textoBuscado = "";

const formulario = document.getElementById('formulario-producto');
const contenedorCatalogo = document.getElementById('contenedor-catalogo');
const panelVendedor = document.getElementById('panel-vendedor');
const btnModoVendedor = document.getElementById('btn-modo-vendedor');

// Elementos del carrito en la interfaz
const carritoFlotante = document.getElementById('carrito-flotante');
const carritoContador = document.getElementById('carrito-contador');
const carritoItemsLista = document.getElementById('carrito-items-lista');
const carritoTotalPrecio = document.getElementById('carrito-total-precio');

function guardarEnMemoria() {
    localStorage.setItem('inventario_artesanias', JSON.stringify(inventario));
}

// ==========================================================================
// CONTROL DEL MODO VENDEDOR CON CONTRASEÑA DE SEGURIDAD
// ==========================================================================
function actualizarVistaModo() {
    if (modoVendedorActivo) {
        panelVendedor.classList.remove('hidden');
        btnModoVendedor.textContent = "👁️ Ver como Cliente";
        btnModoVendedor.style.backgroundColor = "#27ae60";
    } else {
        panelVendedor.classList.add('hidden');
        btnModoVendedor.textContent = "⚙️ Modo Vendedor";
        btnModoVendedor.style.backgroundColor = "rgba(255, 255, 255, 0.15)";
    }
    mostrarProductos();
}

btnModoVendedor.addEventListener('click', () => {
    if (!modoVendedorActivo) {
        // Solicita contraseña cuando el panel está cerrado
        const claveIngresada = prompt("Por favor, introduce la contraseña de administrador:");
        if (claveIngresada === CONTRASEÑA_ACCESO) {
            modoVendedorActivo = true;
            actualizarVistaModo();
        } else if (claveIngresada !== null) {
            alert("❌ Contraseña incorrecta. Acceso denegado.");
        }
    } else {
        modoVendedorActivo = false;
        actualizarVistaModo();
    }
});

document.getElementById('btn-cerrar-vendedor').addEventListener('click', () => {
    modoVendedorActivo = false;
    actualizarVistaModo();
});

// ==========================================================================
// RENDERIZADO DEL CATÁLOGO DE PRODUCTOS
// ==========================================================================
function mostrarProductos() {
    contenedorCatalogo.innerHTML = "";

    const productosFiltrados = inventario.filter(producto => {
        const coincideCategoria = (categoriaSeleccionada === "Todos" || producto.tipo === categoriaSeleccionada);
        const coincideTexto = producto.nombre.toLowerCase().includes(textoBuscado.toLowerCase());
        return coincideCategoria && coincideTexto;
    });

    if (inventario.length === 0) {
        contenedorCatalogo.innerHTML = `<p class="loading-text">No hay productos en exhibición.</p>`;
        return;
    }

    if (productosFiltrados.length === 0) {
        contenedorCatalogo.innerHTML = `<p class="loading-text">❌ No hay coincidencias.</p>`;
        return;
    }

    productosFiltrados.forEach(producto => {
        const tarjeta = document.createElement('div');
        tarjeta.className = `producto-card ${producto.estado === 'agotado' ? 'opaco' : ''}`;

        let imgHtml = producto.foto 
            ? `<img src="${producto.foto}" alt="${producto.nombre}">`
            : `<div class="card-imagen-placeholder">🏺</div>`;

        let controlesEdicionVendedor = "";
        if (modoVendedorActivo) {
            controlesEdicionVendedor = `
                <div class="row-vendedor">
                    <button class="btn-accion btn-cambiar-estado" onclick="alternarEstado(${producto.id})">🔄 Stock</button>
                    <button class="btn-accion btn-eliminar" onclick="borrarProducto(${producto.id})">🗑️ Borrar</button>
                </div>
            `;
        }

        tarjeta.innerHTML = `
            <span class="status-badge ${producto.estado === 'disponible' ? 'status-disponible' : 'status-agotado'}">
                ${producto.estado === 'disponible' ? 'Disponible' : 'Agotado'}
            </span>
            ${imgHtml}
            <div class="card-contenido">
                <span class="card-tipo">${producto.tipo}</span>
                <h3 class="card-nombre">${producto.nombre}</h3>
                <p class="card-precio">S/. ${producto.precio.toFixed(2)}</p>
                <p class="card-detalles">${producto.detalles}</p>
                
                <div class="card-acciones">
                    ${producto.estado === 'disponible' 
                        ? `<button class="btn-accion btn-agregar-carrito" onclick="agregarAlCarrito(${producto.id})">🛒 Añadir al Carrito</button>`
                        : `<button class="btn-accion" style="background:#bdc3c7;color:#7f8c8d;cursor:not-allowed;" disabled>Agotado</button>`
                    }
                    ${controlesEdicionVendedor}
                </div>
            </div>
        `;
        contenedorCatalogo.appendChild(tarjeta);
    });
}

// ==========================================================================
// LOGICA DE FUNCIONAMIENTO DEL CARRITO DE COMPRAS
// ==========================================================================
function agregarAlCarrito(id) {
    const productoEncontrado = inventario.find(p => p.id === id);
    if (!productoEncontrado) return;

    // Verificar si ya está dentro del carrito para sumar la cantidad
    const itemExistente = carrito.find(item => item.id === id);
    if (itemExistente) {
        itemExistente.cantidad += 1;
    } else {
        carrito.push({
            id: productoEncontrado.id,
            nombre: productoEncontrado.nombre,
            precio: productoEncontrado.precio,
            cantidad: 1
        });
    }

    // Asegurar que el carrito sea visible al añadir un item
    carritoFlotante.classList.remove('hidden');
    actualizarInterfazCarrito();
}

function removerDelCarrito(id) {
    carrito = carrito.filter(item => item.id !== id);
    if (carrito.length === 0) {
        carritoFlotante.classList.add('hidden'); // Ocultar si se vacía por completo
    }
    actualizarInterfazCarrito();
}

function actualizarInterfazCarrito() {
    carritoItemsLista.innerHTML = "";
    let cuentaTotalItems = 0;
    let montoCalculadoTotal = 0;

    carrito.forEach(item => {
        cuentaTotalItems += item.cantidad;
        montoCalculadoTotal += (item.precio * item.cantidad);

        const linea = document.createElement('div');
        linea.className = "carrito-item-linea";
        linea.innerHTML = `
            <div>
                <span>(${item.cantidad}x) ${item.nombre}</span><br>
                <small style="color:#27ae60;">S/. ${(item.precio * item.cantidad).toFixed(2)}</small>
            </div>
            <button class="btn-remover-item" onclick="removerDelCarrito(${item.id})">✕</button>
        `;
        carritoItemsLista.appendChild(linea);
    });

    carritoContador.textContent = cuentaTotalItems;
    carritoTotalPrecio.textContent = `S/. ${montoCalculadoTotal.toFixed(2)}`;
}

// Minimizar y desplegar la canasta al hacer clic en su barra verde
document.getElementById('btn-minimizar-carrito').addEventListener('click', () => {
    carritoFlotante.classList.toggle('colapsado');
    const flecha = carritoFlotante.classList.contains('colapsado') ? "▲" : "▼";
    document.querySelector('.carrito-indicador-flecha').textContent = flecha;
});

// DESPACHO COMPLETO A WHATSAPP MULTI-PRODUCTO
document.getElementById('btn-enviar-pedido-whatsapp').addEventListener('click', () => {
    if (carrito.length === 0) return;

    let mensajeTexto = `Olá! Deseo realizar la compra de los siguientes productos de su catálogo:\n\n`;
    let sumaTotal = 0;

    carrito.forEach((item, index) => {
        const subtotal = item.precio * item.cantidad;
        sumaTotal += subtotal;
        mensajeTexto += `${index + 1}. *${item.nombre}* \n   Cantidad: ${item.cantidad} unidades\n   Subtotal: S/. ${subtotal.toFixed(2)}\n\n`;
    });

    mensajeTexto += `*Monto Total a Pagar: S/. ${sumaTotal.toFixed(2)}*\n`;
    mensajeTexto += `¿Me podrían brindar los datos para realizar la transferencia y coordinar la entrega?`;

    const enlaceFinal = `https://wa.me/${TELEFONO_WHATSAPP}?text=${encodeURIComponent(mensajeTexto)}`;
    window.open(enlaceFinal, '_blank');
});

// ==========================================================================
// CAPTURA DE FILTROS EN TIEMPO REAL
// ==========================================================================
document.getElementById('buscador-texto').addEventListener('input', (e) => {
    textoBuscado = e.target.value;
    mostrarProductos();
});

const botones = document.querySelectorAll('.btn-filtro');
botones.forEach(boton => {
    boton.addEventListener('click', function() {
        botones.forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        categoriaSeleccionada = this.getAttribute('data-categoria');
        mostrarProductos();
    });
});

// ==========================================================================
// MANEJO DEL INVENTARIO DEL NEGOCIO
// ==========================================================================
formulario.addEventListener('submit', function(evento) {
    evento.preventDefault();

    const tipo = document.getElementById('tipo').value;
    const nombre = document.getElementById('nombre').value;
    const precio = parseFloat(document.getElementById('precio').value);
    const detalles = document.getElementById('detalles').value;
    const estado = document.getElementById('estado').value;
    const archivoFoto = document.getElementById('foto').files[0];

    const procederAGuardar = (fotoBase64) => {
        const nuevoProducto = { id: Date.now(), tipo, nombre, precio, detalles, estado, foto: fotoBase64 };
        inventario.unshift(nuevoProducto);
        guardarEnMemoria();
        mostrarProductos();
        formulario.reset();
        
        if(window.innerWidth < 900) {
            modoVendedorActivo = false;
            actualizarVistaModo();
        }
    };

    if (archivoFoto) {
        const lector = new FileReader();
        lector.onloadend = () => procederAGuardar(lector.result);
        lector.readAsDataURL(archivoFoto);
    } else {
        procederAGuardar(null);
    }
});

function alternarEstado(id) {
    inventario = inventario.map(p => p.id === id ? {...p, estado: p.estado === 'disponible' ? 'agotado' : 'disponible'} : p);
    guardarEnMemoria();
    mostrarProductos();
}

function borrarProducto(id) {
    if (confirm("¿Eliminar artesanía permanentemente?")) {
        inventario = inventario.filter(p => p.id !== id);
        guardarEnMemoria();
        mostrarProductos();
    }
}

actualizarVistaModo();