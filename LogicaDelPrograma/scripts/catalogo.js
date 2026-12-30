const carrito = [];
const carritoItems = document.getElementById('carrito-items');
const carritoVacio = document.getElementById('carrito-vacio');
const btnVaciar = document.getElementById('btn-vaciar-carrito');
const btnPedido = document.getElementById('btn-realizar-pedido');
const modalCaja = document.getElementById('modal-caja');
const formularioCaja = document.getElementById('formulario-caja');
const listaSabores = document.getElementById('lista-sabores');
const contadorCaja = document.getElementById('contador-caja');
const confirmarCaja = document.getElementById('confirmar-caja');
const btnCancelarCaja = document.getElementById('cancelar-caja');
const saboresDisponibles = Array.from(document.querySelectorAll('.grid-productos:not(.grid-productos-secundarios) .producto'))
    .map(card => card.querySelector('h3')?.textContent.trim())
    .filter(Boolean);
const cantidadesSabores = [];

saboresDisponibles.forEach(sabor => {
    const fila = document.createElement('label');
    fila.className = 'modal-sabor';

    const nombre = document.createElement('span');
    nombre.textContent = sabor;

    const cantidad = document.createElement('input');
    cantidad.type = 'number';
    cantidad.min = '0';
    cantidad.max = '6';
    cantidad.step = '1';
    cantidad.value = '0';
    cantidad.setAttribute('aria-label', `Cantidad de mochi de ${sabor}`);
    cantidadesSabores.push(cantidad);

    fila.append(nombre, cantidad);
    listaSabores.appendChild(fila);
});

function actualizarSeleccionCaja() {
    const total = cantidadesSabores.reduce((suma, input) => suma + (parseInt(input.value, 10) || 0), 0);
    contadorCaja.textContent = `${total} de 6 seleccionados`;
    confirmarCaja.disabled = total !== 6;
}

function abrirModalCaja() {
    cantidadesSabores.forEach(input => {
        input.value = '0';
    });
    actualizarSeleccionCaja();
    modalCaja.showModal();
}

cantidadesSabores.forEach(input => {
    input.addEventListener('input', () => {
        const otrosSeleccionados = cantidadesSabores.reduce((suma, otro) => {
            return suma + (otro === input ? 0 : (parseInt(otro.value, 10) || 0));
        }, 0);
        const maximoDisponible = Math.max(0, 6 - otrosSeleccionados);
        const cantidad = Math.max(0, parseInt(input.value, 10) || 0);
        input.value = String(Math.min(cantidad, maximoDisponible));
        actualizarSeleccionCaja();
    });
});

btnCancelarCaja.addEventListener('click', () => modalCaja.close());

formularioCaja.addEventListener('submit', event => {
    const seleccion = cantidadesSabores
        .map((input, index) => ({ sabor: saboresDisponibles[index], cantidad: parseInt(input.value, 10) || 0 }))
        .filter(item => item.cantidad > 0);
    const total = seleccion.reduce((suma, item) => suma + item.cantidad, 0);

    if (total !== 6) {
        event.preventDefault();
        actualizarSeleccionCaja();
        return;
    }

    const detalle = seleccion.map(item => `${item.sabor} × ${item.cantidad}`).join(', ');
    const precio = obtenerPrecio(document.querySelector('.producto-combo .precio')?.textContent);
    agregarAlCarrito(`CAJA 6 MOCHIS (${detalle})`, precio, 1);
});

function obtenerPrecio(texto) {
    const precio = parseFloat((texto || '').replace(/[^0-9.]/g, ''));
    return Number.isFinite(precio) ? precio : 0;
}

function agregarAlCarrito(nombre, precio, cantidad) {
    const cantidadNumero = parseInt(cantidad, 10);

    if (!Number.isInteger(cantidadNumero) || cantidadNumero < 1) {
        return;
    }

    const existente = carrito.find(item => item.nombre === nombre);

    if (existente) {
        existente.cantidad += cantidadNumero;
    } else {
        carrito.push({ nombre, precio, cantidad: cantidadNumero });
    }

    renderizarCarrito();
}

function renderizarCarrito() {
    if (carrito.length === 0) {
        carritoVacio.style.display = 'block';
        carritoItems.innerHTML = '';
        btnPedido.disabled = true;
        return;
    }

    carritoVacio.style.display = 'none';
    btnPedido.disabled = false;
    carritoItems.innerHTML = carrito.map(item => `
        <li class="carrito-item">
            <span>${item.cantidad} × ${item.nombre}</span>
            <strong>$${(item.precio * item.cantidad).toFixed(2)} USD</strong>
        </li>
    `).join('');
}

document.querySelectorAll('.producto').forEach((card, index) => {
    const titulo = card.querySelector('h3');
    const precioEl = card.querySelector('.precio');

    if (!titulo) return;

    const precioTexto = precioEl ? precioEl.textContent.trim() : '';
    const tienePrecio = precioTexto !== '';

    if (!tienePrecio) {
        card.classList.add('producto-sin-pedido');
        return;
    }

    const nombre = titulo.textContent.trim();
    const precio = precioEl ? obtenerPrecio(precioEl.textContent) : 0;
    const esCaja = nombre.toLocaleUpperCase('es') === 'CAJA 6 MOCHIS';
    const id = `${index}-${nombre.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

    const controls = document.createElement('div');
    controls.className = 'pedido-controls';
    controls.innerHTML = esCaja ? `
        <button type="button" class="btn-agregar">Elegir sabores</button>
    ` : `
        <label class="cantidad-label" for="${id}">Cant.</label>
        <div class="cantidad-bloque">
            <button type="button" class="btn-cantidad btn-cantidad-subir" aria-label="Aumentar cantidad">+</button>
            <input type="number" class="cantidad-input" id="${id}" min="1" value="1">
            <button type="button" class="btn-cantidad btn-cantidad-bajar" aria-label="Disminuir cantidad">−</button>
        </div>
        <button type="button" class="btn-agregar">Agregar</button>
    `;

    card.appendChild(controls);

    if (esCaja) {
        controls.querySelector('.btn-agregar').addEventListener('click', abrirModalCaja);
        return;
    }

    const input = controls.querySelector('.cantidad-input');

    controls.querySelector('.btn-agregar').addEventListener('click', () => {
        agregarAlCarrito(nombre, precio, input.value);
        if (input.value && parseInt(input.value, 10) >= 1) {
            input.value = 1;
        }
    });

    controls.querySelector('.btn-cantidad-subir').addEventListener('click', () => {
        const valorActual = parseInt(input.value, 10) || 1;
        input.value = valorActual + 1;
    });

    controls.querySelector('.btn-cantidad-bajar').addEventListener('click', () => {
        const valorActual = parseInt(input.value, 10) || 1;
        input.value = Math.max(1, valorActual - 1);
    });
});

btnVaciar.addEventListener('click', () => {
    carrito.length = 0;
    renderizarCarrito();
});

btnPedido.addEventListener('click', () => {
    if (carrito.length === 0) return;

    const total = carrito.reduce((sum, item) => sum + item.precio * item.cantidad, 0);
    const texto = `Hola, quiero realizar este pedido:\n${carrito.map(item => `- ${item.cantidad} x ${item.nombre} ($${(item.precio * item.cantidad).toFixed(2)} USD)`).join('\n')}\n\nTotal: $${total.toFixed(2)} USD`;
    window.open(`https://wa.me/593984674723?text=${encodeURIComponent(texto)}`, '_blank');
});

renderizarCarrito();
