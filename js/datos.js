// ============================================
// DATOS: cargar, guardar y funciones de ayuda
// ============================================

const CLAVE = "organizate-materias";

// Colores que se pueden elegir para cada materia (sacados de la paleta del diseño)
const COLORES = [
  { nombre: "Terracota", valor: "#dca48a" },
  { nombre: "Arena", valor: "#d9c29c" },
  { nombre: "Menta", valor: "#9dc5c3" },
  { nombre: "Salvia", valor: "#b7cba6" },
  { nombre: "Rosa", valor: "#ecc1bd" },
  { nombre: "Lavanda", valor: "#c7b8dd" },
  { nombre: "Cielo", valor: "#a9c4dc" },
  { nombre: "Mostaza", valor: "#e6cf8b" },
  // Colores oscuros
  { nombre: "Azul marino", valor: "#2f4a6d", oscuro: true },
  { nombre: "Verde bosque", valor: "#2f5a43", oscuro: true },
  { nombre: "Petróleo", valor: "#24575e", oscuro: true },
  { nombre: "Oliva", valor: "#5b5f2e", oscuro: true },
  { nombre: "Bordó", valor: "#6e2a33", oscuro: true },
  { nombre: "Marrón", valor: "#5a3d2b", oscuro: true },
  { nombre: "Violeta oscuro", valor: "#4a3a6b", oscuro: true },
  { nombre: "Grafito", valor: "#3d4148", oscuro: true }
];

// Cuántos colores claros hay (los que se sugieren al crear una materia)
const CANTIDAD_COLORES_CLAROS = COLORES.filter(function (color) {
  return !color.oscuro;
}).length;

// Devuelve "#ffffff" si el color de fondo es oscuro, para que el texto se lea.
// Si es claro devuelve "" y se usa el color de texto normal del tema.
function colorDeTextoSobre(fondo) {
  const r = parseInt(fondo.substr(1, 2), 16);
  const g = parseInt(fondo.substr(3, 2), 16);
  const b = parseInt(fondo.substr(5, 2), 16);
  const brillo = (r * 299 + g * 587 + b * 114) / 1000;
  if (brillo < 140) {
    return "#ffffff";
  }
  return "";
}

// Tipos de examen que se pueden elegir
const TIPOS_EXAMEN = [
  { valor: "examen", nombre: "Examen", icono: "📝" },
  { valor: "oral", nombre: "Examen oral", icono: "🗣️" },
  { valor: "tp", nombre: "Trabajo práctico", icono: "📄" },
  { valor: "recuperatorio", nombre: "Recuperatorio", icono: "🔁" }
];

let materias = cargarDatos();
let materiaSeleccionadaId = null;

function cargarDatos() {
  const texto = localStorage.getItem(CLAVE);
  if (texto === null) {
    return [];
  }
  return normalizarMaterias(JSON.parse(texto));
}

// Completa los datos que falten. Sirve para las materias creadas
// con una versión anterior de la app y para las copias importadas.
function normalizarMaterias(lista) {
  for (let i = 0; i < lista.length; i++) {
    const materia = lista[i];

    if (materia.profesor === undefined) {
      materia.profesor = "";
    }
    if (materia.color === undefined) {
      materia.color = COLORES[i % CANTIDAD_COLORES_CLAROS].valor;
    }
    if (materia.parciales === undefined) {
      materia.parciales = [];
    }
    if (materia.notas === undefined) {
      materia.notas = [];
    }
    if (materia.archivos === undefined) {
      materia.archivos = [];
    }
    // Agregados en la versión con cursada, asistencia y horarios
    if (materia.estado === undefined) {
      materia.estado = "cursando";
    }
    if (materia.notaFinal === undefined) {
      materia.notaFinal = null;
    }
    if (materia.faltas === undefined) {
      materia.faltas = 0;
    }
    if (materia.maxFaltas === undefined) {
      materia.maxFaltas = null;
    }
    if (materia.horarios === undefined) {
      materia.horarios = [];
    }
    // Minutos estudiados por día: { "2026-11-30": 50, ... }
    if (materia.estudio === undefined) {
      materia.estudio = {};
    }

    for (let j = 0; j < materia.parciales.length; j++) {
      if (materia.parciales[j].temas === undefined) {
        materia.parciales[j].temas = [];
      }
      if (materia.parciales[j].nota === undefined) {
        materia.parciales[j].nota = null;
      }
      if (materia.parciales[j].tipo === undefined) {
        materia.parciales[j].tipo = "examen";
      }
      if (materia.parciales[j].hora === undefined) {
        materia.parciales[j].hora = "";
      }
    }

    for (let j = 0; j < materia.archivos.length; j++) {
      if (materia.archivos[j].parcialId === undefined) {
        materia.archivos[j].parcialId = "";
      }
    }
  }
  return lista;
}

function guardarDatos() {
  localStorage.setItem(CLAVE, JSON.stringify(materias));
  // Fecha del último cambio: sirve para saber qué versión es más nueva al sincronizar
  localStorage.setItem(CLAVE_ACTUALIZADO, new Date().toISOString());
  // Si la app corre en Android, se vuelven a programar los recordatorios
  programarNotificacionesAndroid();
  // Si hay sesión iniciada, se suben los cambios a la nube
  programarSubida();
}

// Id único: la hora actual + unas letras al azar
function generarId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function buscarMateria(id) {
  for (let i = 0; i < materias.length; i++) {
    if (materias[i].id === id) {
      return materias[i];
    }
  }
  return null;
}

// ============================================
// TIPOS DE EXAMEN
// ============================================

function buscarTipo(valor) {
  for (let i = 0; i < TIPOS_EXAMEN.length; i++) {
    if (TIPOS_EXAMEN[i].valor === valor) {
      return TIPOS_EXAMEN[i];
    }
  }
  return TIPOS_EXAMEN[0];
}

// "📝 Examen", "📄 Trabajo práctico"...
function nombreConIcono(parcial) {
  const tipo = buscarTipo(parcial.tipo);
  return tipo.icono + " " + tipo.nombre;
}

// "examen", "trabajo práctico"... (en minúscula, para usar dentro de una frase)
function nombreEnFrase(parcial) {
  return buscarTipo(parcial.tipo).nombre.toLowerCase();
}

// El tema es opcional: si hay, devuelve " — Unidad 1"; si no, devuelve ""
function conTema(parcial) {
  if (parcial.tema === "") {
    return "";
  }
  return " — " + parcial.tema;
}

function llenarOpcionesTipo(select, valorElegido) {
  select.innerHTML = "";
  for (let i = 0; i < TIPOS_EXAMEN.length; i++) {
    const opcion = document.createElement("option");
    opcion.value = TIPOS_EXAMEN[i].valor;
    opcion.textContent = TIPOS_EXAMEN[i].icono + " " + TIPOS_EXAMEN[i].nombre;
    select.appendChild(opcion);
  }
  select.value = valorElegido;
}

// ============================================
// FECHAS
// ============================================

// Agrega un 0 adelante si hace falta: 5 → "05"
function dosDigitos(numero) {
  return numero.toString().padStart(2, "0");
}

// Arma el texto "AAAA-MM-DD" (mes va de 0 a 11, como en JavaScript)
function textoFecha(anio, mes, dia) {
  return anio + "-" + dosDigitos(mes + 1) + "-" + dosDigitos(dia);
}

function fechaHoyTexto() {
  const hoy = new Date();
  return textoFecha(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
}

// Convierte "2026-12-05" en una fecha a las 00:00 en la hora local
function fechaDesdeTexto(texto) {
  const partes = texto.split("-");
  return new Date(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2]));
}

// Cuántos días faltan desde hoy (0 = hoy, negativo = ya pasó)
function diasHasta(fechaTexto) {
  const hoy = fechaDesdeTexto(fechaHoyTexto());
  const fecha = fechaDesdeTexto(fechaTexto);
  return Math.round((fecha - hoy) / (1000 * 60 * 60 * 24));
}

// "2026-12-05" → "05/12/2026"
function formatearFecha(fecha) {
  const partes = fecha.split("-");
  return partes[2] + "/" + partes[1] + "/" + partes[0];
}

// "2026-12-05" → "sáb 05/12"
function formatearFechaCorta(fechaTexto) {
  const fecha = fechaDesdeTexto(fechaTexto);
  const dia = fecha.toLocaleDateString("es-AR", { weekday: "short" }).replace(".", "");
  return dia + " " + dosDigitos(fecha.getDate()) + "/" + dosDigitos(fecha.getMonth() + 1);
}

// Texto corto para la cuenta regresiva
function textoDias(dias) {
  if (dias === 0) {
    return "¡Hoy!";
  } else if (dias === 1) {
    return "Mañana";
  } else {
    return dias + " días";
  }
}

// ============================================
// BOTONES Y PIEZAS QUE SE REPITEN
// ============================================

function crearBotonIcono(icono, titulo, alHacerClic) {
  const boton = document.createElement("button");
  boton.type = "button";
  boton.textContent = icono;
  boton.className = "btn-icono";
  boton.title = titulo;
  // Para lectores de pantalla: describe el botón, porque el ícono solo no se "lee"
  boton.setAttribute("aria-label", titulo);
  boton.addEventListener("click", alHacerClic);
  return boton;
}

function crearBotonBorrar(alHacerClic) {
  return crearBotonIcono("✕", "Borrar", alHacerClic);
}

function crearBotonEditar(alHacerClic) {
  return crearBotonIcono("✏️", "Editar", alHacerClic);
}

// Barra de progreso: "hechos" de "total"
function crearBarraProgreso(hechos, total) {
  const barra = document.createElement("div");
  barra.className = "barra-progreso";

  const relleno = document.createElement("div");
  relleno.className = "barra-relleno";
  if (total > 0) {
    relleno.style.width = Math.round((hechos / total) * 100) + "%";
  } else {
    relleno.style.width = "0%";
  }

  barra.appendChild(relleno);
  return barra;
}

function contarTemasHechos(parcial) {
  let hechos = 0;
  for (let i = 0; i < parcial.temas.length; i++) {
    if (parcial.temas[i].hecho) {
      hechos++;
    }
  }
  return hechos;
}
