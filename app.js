// =========================================
// PendienteIA - Landing Page Single Dark Mode
// CONFIGURACIÓN
// =========================================

// URL del endpoint que devuelve los pendientes detectados desde n8n
const N8N_PENDIENTES_URL = "https://manuugimenez.app.n8n.cloud/webhook/pendienteia-pendientes";

// Elementos del DOM
// =========================================
const headerIndicator = document.getElementById("header-indicator");
const pendientesSection = document.getElementById("pendientes");
const pendientesGrid = document.querySelector(".pendientes-grid");
const indicatorsBar = document.querySelector(".indicators-bar");
const filterBtns = document.querySelectorAll(".filter-btn");
const closeTitle = document.querySelector(".close-title");

// Estados del header indicator
const ESTADOS_HEADER = {
  CONECTANDO: "● Conectando",
  CONECTADO: "● Conectado",
  SIN_CONEXION: "● Sin conexión"
};

let estadoActual = "CONECTANDO";

// Datos actuales de pendientes (cargados del n8n)
let pendientesData = [];

// =========================================
// Funciones de UI
// =========================================

/**
 * Actualiza el indicador visual del header.
 * Cambia entre "● Conectando", "● Conectado", "● Sin conexión".
 * Usa la paleta actual: lima (#D6FF00) para conectado, gris para conectando, rojo para sin conexión.
 * @param {string} clave - Clave del estado
 */
 function actualizarIndicadorHeader(clave) {
  const texto = ESTADOS_HEADER[clave] || ESTADOS_HEADER.CONECTANDO;
  headerIndicator.textContent = texto;

  // Remover clases previas
  headerIndicator.classList.remove(
    "indicator-conectando",
    "indicator-conectado",
    "indicator-sin-conexion"
  );

  // Agregar clase correspondiente
  headerIndicator.classList.add("indicator-" + clave);

  // Ajustar color de texto dependiendo del fondo
  if (clave === 'CONECTANDO' || clave === 'SIN_CONEXION') {
    headerIndicator.style.color = '#FFFFFF';
  } else {
    headerIndicator.style.color = '#121212';
  }
}

/**
 * Actualiza los indicadores numéricos pequeños (7—Pendientes, 2—Urgentes, 1—Seguimiento).
 * @param {number} total - total de pendientes
 * @param {number} urgentes - cantidad con prioridad ALTA
 * @param {number} seguimientos - cantidad con tipo SEGUIMIENTO
 */
function actualizarIndicadores(total, urgentes, seguimientos) {
  if (!indicatorsBar) return;

  const indicatorTotal = indicatorsBar.querySelector('[id="indicator-total"]');
  const indicatorUrgentes = indicatorsBar.querySelector('[id="indicator-urgentes"]');
  const indicatorSeguimientos = indicatorsBar.querySelector('[id="indicator-seguimientos"]');

  if (indicatorTotal) indicatorTotal.textContent = total;
  if (indicatorUrgentes) indicatorUrgentes.textContent = urgentes;
  if (indicatorSeguimientos) indicatorSeguimientos.textContent = seguimientos;
}

/**
 * Renderiza un solo pendiente como card HTML - rediseño compacto, izquierda-alineado.
 * Usa la paleta dark mode: fondo #1A1A1A, borde #2A2A2A, badge lime cuando es activo.
 * Soporta origen de canal (Gmail por defecto).
 * @param {object} pendiente - Objeto con los datos del pendiente
 * @param {string} [pendiente.canal='Gmail'] - canal de origen (default Gmail para MVP)
 * @returns {string} - HTML de la card
 */
function renderizarCardPendiente(pendiente, canalDefault = 'Gmail') {
  const tipo = pendiente.tipo || "SIN_PENDIENTE";
  const accion = pendiente.accion || "";
  const contacto = pendiente.contacto || "";
  const fecha = pendiente.fecha || "";
  const monto = pendiente.monto;
  const canal = pendiente.canal || canalDefault; // 'Gmail' por defecto si no viene

  // Badge de tipo - usa acento moderadamente
  // Clase 'badge-activo' si es tipo SEGUIMIENTO para resaltar con lime
  const esTipoSeguimiento = tipo.trim().toUpperCase() === "SEGUIMIENTO";
  const badgeClase = esTipoSeguimiento ? "badge-activo" : "";

  // Build HTML card compacta, izquierda-alineada
  // Estructura: badge tipo + acción principal + meta info (fecha/autor/canal)
  const cardHtml = `
    <div class="pendiente-card">
      <!-- Badge categoría arriba -->
      <span class="pendiente-badge ${badgeClase}">${tipo}</span>

      <!-- Acción principal con peso visual -->
      <div class="pendiente-texto">${accion}</div>

      <!-- Meta info: fecha/autor/canal arriba a la derecha -->
      <div class="pendiente-meta">
        ${fecha ? `<span class="pendiente-fecha">${fecha}</span>` : ''}
        ${contacto ? `<span>${contacto}</span>` : ''}
        <span class="pendiente-badge-origen">${canal}</span>
      </div>
    </div>
  `;

  return cardHtml;
}

/**
 * Renderiza el array completo de pendientes en el grid.
 * Calcula indicadores (total, urgentes ALTA, seguimientos SEGUIMIENTO),
 * aplica filtros y renderiza cards.
 * @param {Array} data - Array de objetos con los datos de pendientes
 * @param {string} [filtro='todos'] - filtro aplicado
 */
function renderizarPendientes(data, filtro = 'todos') {
  // Limpiar contenedor anterior
  if (pendientesGrid) {
    pendientesGrid.innerHTML = "";
  }

  // Guardar datos globales para filtrado
  pendientesData = data || [];

  // Si no hay pendientes o array vacío, mostrar estado vacío
  if (!pendientesData || pendientesData.length === 0) {
    if (pendientesSection) {
      pendientesSection.innerHTML = `
        <h2 class="pendientes-h2">Pendientes detectados</h2>
        <p class="estado-vacio ejemplo">Conectá tu chat y la IA detectará pendientes automáticamente</p>
      `;
    }
    actualizarIndicadores(0, 0, 0);
    //actualizarIndicadorHeader("CONECTANDO");
    // Limpiar filtros
    filterBtns.forEach(btn => btn.classList.remove('filter-activo'));
    if (filterBtns.length > 0) filterBtns[0].classList.add('filter-activo');
    return;
  }

  // Calcular filtros
  const filtroLower = (filtro || 'todos').toLowerCase();

  // Filtrar segun la categoria seleccionada
  let pendientesFiltrados = pendientesData;
  if (filtroLower !== 'todos') {
    pendientesFiltrados = pendientesData.filter(p => {
      const tipo = (p.tipo || '').toUpperCase();
      return tipo === filtroUpper(filtroLower);
    });
  }

  // Calcular indicadores sobre los datos TOTALES (no filtrados) - consistencia con la guía
  const total = pendientesData.length;
  const urgentes = pendientesData.filter(p => {
    const prioridad = p.prioridad || "";
    return prioridad.trim().toUpperCase() === "ALTA";
  }).length;
  const seguimientos = pendientesData.filter(p => {
    const tipo = p.tipo || "";
    return tipo.trim().toUpperCase() === "SEGUIMIENTO";
  }).length;

  // Actualizar indicadores pequeños
  actualizarIndicadores(total, urgentes, seguimientos);
 // actualizarIndicadorHeader("CONECTADO");

  // Renderizar cada pendiente como card (solo los filtrados)
  pendientesFiltrados.map(renderizarCardPendiente).forEach(cardHtml => {
    const div = document.createElement('div');
    div.innerHTML = cardHtml;
    pendientesGrid.appendChild(div.firstElementChild);
  });

  // Aplicar Intersection Observer después de renderizar
  iniciarObservadorIntersection();
}

/**
 * Helper: mapea filtro string a valor de tipo upper
 */
function filtroUpper(filtro) {
  const map = {
    'todos': 'TODOS',
    'urgentes': 'ALTA',
    'RESPONDER': 'RESPONDER',
    'COBRAR': 'COBRAR',
    'ENVIAR': 'ENVIAR',
    'HACER': 'HACER',
    'SEGUIMIENTO': 'SEGUIMIENTO'
  };
  return map[filtro] || 'TODOS';
}

// =========================================
// Filters event listeners
// =========================================

document.addEventListener('DOMContentLoaded', () => {
  // Event listeners para los botones de filtro
  if (filterBtns.length > 0) {
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        // Remover class activo previo
        filterBtns.forEach(b => b.classList.remove('filter-activo'));
        // Agregar class activo al clickeado
        btn.classList.add('filter-activo');
        // Renderizar con el filtro seleccionado
        const filtro = btn.getAttribute('data-filtro');
        renderizarPendientes(pendientesData, filtro);
      });
    });
  }
});

// =========================================
// Fetch automático de pendientes
// =========================================

/**
 * Carga los pendientes desde el endpoint de n8n.
 * Estados simples: '● Conectando' mientras carga, '● Conectado' si responde,
 * '● Sin conexión' si falla.
 */
async function cargarPendientesDesdeN8n() {


//  mostrarLoading(); 
  // actualizarIndicadorHeader("CONECTANDO");

  try {
    const response = await fetch(N8N_PENDIENTES_URL, {
      method: "GET",
      headers: {
        "Content-Type": "application/json"
      }
    });

    if (!response.ok) {
      throw new Error(`Error ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    
const estadoVacio = document.getElementById("estado-vacio");

if (estadoVacio) {
  estadoVacio.style.display =
    data.pendientes && data.pendientes.length > 0 ? "none" : "";
}
    // Validar estructura esperada
    if (!data || !Array.isArray(data.pendientes)) {
      throw new Error("Respuesta inválida: falta 'pendientes' como array");
    }

    // Renderizar pendientes en UI (con datos reales traídos)
    renderizarPendientes(data.pendientes);
    //ocultarLoading();

  } catch (error) {
    console.error("Error al cargar pendientes:", error);
    mostrarError("No se pudo conectar con el servicio. Verifique la conexión.");
    //actualizarIndicadorHeader("SIN_CONEXION");
    // Renderizar estado vacío en caso de error
    if (pendientesSection) {
      pendientesSection.innerHTML = `
        <h2 class="pendientes-h2">Pendientes detectados</h2>
        <p class="estado-vacio ejemplo">No se pudieron cargar los pendientes. Inténtalo más tarde.</p>
      `;
    }
  } finally {
    // Pequeño delay para que el usuario vea el estado de loading
    setTimeout(ocultarLoading, 800);
  }
}

// =========================================
// Intersection Observer para animaciones fade-in + slide-up
// =========================================

/**
 * Inicializa el Intersection Observer para aplicar animaciones 
 * fade-in + slide-up a las cards cuando entran en viewport.
 * Se aplica a las cards de "Cómo funciona" y "Pendientes detectados".
 */
function iniciarObservadorIntersection() {
  // Observar las cards de pendientes detectados
  const pendientesCards = document.querySelectorAll(".pendiente-card");
  const observerPendientes = new IntersectionObserver(
    (entradas) => {
      entradas.forEach((entrada, index) => {
        if (entrada.isIntersecting) {
          // Delay escalonado para las pendientes cards
          const delay = 0.1 + index * 0.08;
          entrada.target.style.transitionDelay = `${delay}s`;
          entrada.target.style.opacity = "1";
          entrada.target.style.transform = "translateY(0)";
          observerPendientes.unobserve(entrada.target);
        }
      });
    },
    {
      threshold: 0.1,
      rootMargin: "0px 0px -30px 0px"
    }
  );

  if (pendientesCards.length > 0) {
    pendientesCards.forEach((card, index) => {
      // Estado inicial oculto
      card.style.opacity = "0";
      card.style.transform = "translateY(24px)";
      card.style.transition = "opacity 0.3s ease, transform 0.3s ease";
      card.style.transitionDelay = `${0.1 + index * 0.08}s`;
      observerPendientes.observe(card);
    });
  }
}

// =========================================
// Event Listeners additional
// =========================================

document.addEventListener('DOMContentLoaded', () => {
  // 1. Cargar automáticamente los pendientes al iniciar la página
  // Esta es la acción principal - el usuario NO debe escribir ni pegar nada
  cargarPendientesDesdeN8n();

  // 2. Inicializar Intersection Observer después de que el DOM esté listo
  setTimeout(iniciarObservadorIntersection, 300);
});

// =========================================
// Inicialización adicional
// =========================================

// Asegurar que el H2 "Pendientes detectados" se renderice correctamente
document.addEventListener('DOMContentLoaded', () => {
  const h2Pendientes = document.querySelector(".pendientes-h2");
  if (h2Pendientes) {
    h2Pendientes.textContent = "Pendientes detectados";
    h2Pendientes.style.display = "block";
  }
});

// Hacer functions disponibles globalmente si se necesitan para debugging
window.renderizarCardPendiente = renderizarCardPendiente;
window.renderizarPendientes = renderizarPendientes;
window.cargarPendientesDesdeN8n = cargarPendientesDesdeN8n;