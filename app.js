// ==========================================================================
// 1. IMPORTAR E INICIALIZAR GOOGLE FIREBASE (En la nube)
// ==========================================================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, set, push, onValue, remove, update } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

// Tus credenciales reales de Firebase integradas
const firebaseConfig = {
    apiKey: "AIzaSyDamB-fM2gvS1PDpHaIoXTG8TX7y8_hrKI",
    authDomain: "tienda---artesana.firebaseapp.com",
    databaseURL: "https://tienda---artesana-default-rtdb.firebaseio.com",
    projectId: "tienda---artesana",
    storageBucket: "tienda---artesana.firebasestorage.app",
    messagingSenderId: "1020125427982",
    appId: "1:1020125427982:web:0f9bdcfd3ca5d87b28ff5f",
    measurementId: "G-6ZXQSBZ24G"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// Configuración de contacto de WhatsApp y Contraseña del Administrador
const TELEFONO_WHATSAPP = "51910969294"; 
const CONTRASEÑA_ACCESO = "1234"; 

// Memoria dinámica del sistema
let inventario = [];
let carrito = [];
let modoVendedorActivo = false; 
let categoriaSeleccionada = "Todos";
let textoBuscado = "";

const formulario = document.getElementById('formulario-producto');
const contenedorCatalogo = document.getElementById('contenedor-catalogo');
const panelVendedor = document.getElementById('panel-vendedor');
const btnModoVendedor = document.getElementById('btn-modo-vendedor');
const carritoFlotante = document.getElementById('carrito-flotante');
const carritoContador = document.getElementById('carrito-contador');
const carritoItemsLista = document.getElementById('carrito-items-lista');
const carritoTotalPrecio = document.getElementById('carrito-total-precio');

// ==========================================================================
// 2. ESCUCHAR CAMBIOS EN LA NUBE (Sincronización automática)
// ==========================================================================
const productosRef = ref(db, 'productos');

onValue(productosRef, (snapshot) => {
    const datos = snapshot.val();
    inventario = [];
    
    if (datos) {
        Object.keys(datos).forEach(idFirebase => {
            inventario.push({
                idNode: idFirebase, 
                ...datos[idFirebase]
            });
        });
    }
    mostrarProductos(); 
});

// ==========================================================================
// 3. SEGURIDAD DEL MODO VENDEDOR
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
// 4. RENDERIZADO DEL CATÁLOGO DE PRODUCTOS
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
        contenedorCatalogo.innerHTML = `<p class="loading-text">❌ No hay coincidencias en la búsqueda.</p>`;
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
                    <button class="btn-accion btn-cambiar-estado" onclick="alternarEstado('${producto.idNode}', '${producto.estado}')">🔄 Stock</button>
                    <button class="btn-accion btn-eliminar" onclick="borrarProducto('${producto.idNode}')">🗑️ Borrar</button>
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
                        ? `<button class="btn-accion btn-agregar-carrito" onclick="agregarAlCarrito('${producto.idNode}')">🛒 Añadir al Carrito</button>`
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
// 5. ENVIAR NUEVO PRODUCTO A LA NUBE (FIREBASE)
// ==========================================================================
formulario.addEventListener('submit', function(evento) {
    evento.preventDefault();

    const tipo = document.getElementById('tipo').value;
    const nombre = document.getElementById('nombre').value;
    const precio = parseFloat(document.getElementById('precio').value);
    const detalles = document.getElementById('detalles').value;
    const estado = document.getElementById('estado').value;
    const archivoFoto = document.getElementById('foto').files[0];

    const subirAFirebase = (fotoBase64) => {
        const nuevoProductoRef = push(productosRef); 
        
        set(nuevoProductoRef, {
            tipo,
            nombre,
            precio,
            detalles,
            estado,
            foto: fotoBase64
        }).then(() => {
            formulario.reset();
            if(window.innerWidth < 900) {
                modoVendedorActivo = false;
                actualizarVistaModo();
            }
        }).catch(err => alert("Error al subir a la nube: " + err));
    };

    if (archivoFoto) {
        const lector = new FileReader();
        lector.onloadend = () => subirAFirebase(lector.result);
        lector.readAsDataURL(archivoFoto);
    } else {
        subirAFirebase(null);
    }
});

// ==========================================================================
// 6. CONTROLADORES GLOBALES DE MODIFICACIÓN EN LA NUBE
// ==========================================================================
window.alternarEstado = function(idNode, estadoActual) {
    const nuevoEstado = estadoActual === 'disponible' ? 'agotado' : 'disponible';
    const productoEspecificoRef = ref(db, `productos/${idNode}`);
    update(productoEspecificoRef, { estado: nuevoEstado });
};

window.borrarProducto = function(idNode) {
    if (confirm("¿Eliminar artesanía permanentemente de la nube?")) {
        const productoEspecificoRef = ref(db, `productos/${idNode}`);
        remove(productoEspecificoRef);
    }
};

// ==========================================================================
// 7. FUNCIONES DEL CARRITO DE COMPRAS DEL CLIENTE
// ==========================================================================
window.agregarAlCarrito = function(idNode) {
    const productoEncontrado = inventario.find(p => p.idNode === idNode);
    if (!productoEncontrado) return;

    const itemExistente = carrito.find(item => item.idNode === idNode);
    if (itemExistente) {
        itemExistente.cantidad += 1;
    } else {
        carrito.push({
            idNode: productoEncontrado.idNode,
            nombre: productoEncontrado.nombre,
            precio: productoEncontrado.precio,
            cantidad: 1
        });
    }
    carritoFlotante.classList.remove('hidden');
    actualizarInterfazCarrito();
};

window.removerDelCarrito = function(idNode) {
    carrito = carrito.filter(item => item.idNode !== idNode);
    if (carrito.length === 0) carritoFlotante.classList.add('hidden');
    actualizarInterfazCarrito();
};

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
            <button class="btn-remover-item" onclick="removerDelCarrito('${item.idNode}')">✕</button>
        `;
        carritoItemsLista.appendChild(linea);
    });

    carritoContador.textContent = cuentaTotalItems;
    carritoTotalPrecio.textContent = `S/. ${montoCalculadoTotal.toFixed(2)}`;
}

document.getElementById('btn-minimizar-carrito').addEventListener('click', () => {
    carritoFlotante.classList.toggle('colapsado');
});

document.getElementById('btn-enviar-pedido-whatsapp').addEventListener('click', () => {
    if (carrito.length === 0) return;
    let mensajeTexto = `¡Hola! Deseo realizar la compra de los siguientes productos de su catálogo:\n\n`;
    let sumaTotal = 0;

    carrito.forEach((item, index) => {
        const subtotal = item.precio * item.cantidad;
        sumaTotal += subtotal;
        mensajeTexto += `${index + 1}. *${item.nombre}* \n   Cantidad: ${item.cantidad} unidades\n   Subtotal: S/. ${subtotal.toFixed(2)}\n\n`;
    });

    mensajeTexto += `*Monto Total a Pagar: S/. ${sumaTotal.toFixed(2)}*\n\n`;
    mensajeTexto += `¿Me podrían brindar los datos para realizar el depósito y coordinar el envío?`;

    window.open(`https://wa.me/${TELEFONO_WHATSAPP}?text=${encodeURIComponent(mensajeTexto)}`, '_blank');
});

// FILTROS DE BÚSQUEDA Y CATEGORÍAS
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

actualizarVistaModo();