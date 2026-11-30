// ============================================
// 1. DATOS: cargar y guardar en el navegador
// ============================================

const CLAVE = "organizate-materias";

let materias = cargarDatos();
let materiaSeleccionadaId = null;

function cargarDatos() {
  const texto = localStorage.getItem(CLAVE);
  if (texto === null) {
    return [];
  }
  const lista = JSON.parse(texto);

  // NUEVO: las materias creadas antes no tenían "archivos"
  for (let i = 0; i < lista.length; i++) {
    if (lista[i].archivos === undefined) {
      lista[i].archivos = [];
    }
    for (let j = 0; j < lista[i].archivos.length; j++) {
      if (lista[i].archivos[j].parcialId === undefined) {
        lista[i].archivos[j].parcialId = "";
      }
    }
  }
  return lista;
}

function guardarDatos() {
  localStorage.setItem(CLAVE, JSON.stringify(materias));
}

function generarId() {
  return Date.now().toString();
}

function buscarMateria(id) {
  for (let i = 0; i < materias.length; i++) {
    if (materias[i].id === id) {
      return materias[i];
    }
  }
  return null;
}

function formatearFecha(fecha) {
  const partes = fecha.split("-");
  return partes[2] + "/" + partes[1] + "/" + partes[0];
}

function crearBotonBorrar(alHacerClic) {
  const boton = document.createElement("button");
  boton.textContent = "✕";
  boton.className = "btn-borrar";
  boton.title = "Borrar";
  boton.addEventListener("click", alHacerClic);
  return boton;
}

// ============================================
// 2. ELEMENTOS DEL HTML
// ============================================

const formMateria = document.getElementById("form-materia");
const inputNombre = document.getElementById("input-nombre");
const inputProfesor = document.getElementById("input-profesor");
const listaMaterias = document.getElementById("lista-materias");

const mensajeVacio = document.getElementById("mensaje-vacio");
const detalle = document.getElementById("detalle");
const tituloMateria = document.getElementById("titulo-materia");
const profesorMateria = document.getElementById("profesor-materia");

const formParcial = document.getElementById("form-parcial");
const inputFecha = document.getElementById("input-fecha");
const inputTema = document.getElementById("input-tema");
const listaParciales = document.getElementById("lista-parciales");

const formNota = document.getElementById("form-nota");
const inputNota = document.getElementById("input-nota");
const listaNotas = document.getElementById("lista-notas");

const inputArchivo = document.getElementById("input-archivo");
const selectParcial = document.getElementById("select-parcial");
const listaArchivos = document.getElementById("lista-archivos");

const visor = document.getElementById("visor");
const visorNombre = document.getElementById("visor-nombre");
const visorDescargar = document.getElementById("visor-descargar");
const visorCerrar = document.getElementById("visor-cerrar");
const visorContenido = document.getElementById("visor-contenido");

const btnBorrarMateria = document.getElementById("btn-borrar-materia");

// ============================================
// 3. MOSTRAR EN PANTALLA
// ============================================

function mostrarTodo() {
  mostrarMaterias();
  mostrarDetalle();
}

function mostrarMaterias() {
  listaMaterias.innerHTML = "";

  for (let i = 0; i < materias.length; i++) {
    const materia = materias[i];
    const li = document.createElement("li");
    li.textContent = materia.nombre;

    if (materia.id === materiaSeleccionadaId) {
      li.classList.add("seleccionada");
    }

    li.addEventListener("click", function () {
      materiaSeleccionadaId = materia.id;
      mostrarTodo();
    });

    listaMaterias.appendChild(li);
  }
}

function mostrarDetalle() {
  const materia = buscarMateria(materiaSeleccionadaId);

  if (materia === null) {
    detalle.hidden = true;
    mensajeVacio.hidden = false;
    return;
  }

  detalle.hidden = false;
  mensajeVacio.hidden = true;

  tituloMateria.textContent = materia.nombre;
  if (materia.profesor !== "") {
    profesorMateria.textContent = "Profesor/a: " + materia.profesor;
  } else {
    profesorMateria.textContent = "";
  }

  mostrarParciales(materia);
  mostrarNotas(materia);
  mostrarArchivos(materia);
}

function mostrarParciales(materia) {
  listaParciales.innerHTML = "";

  if (materia.parciales.length === 0) {
    listaParciales.innerHTML = "<li class='vacio'>Todavía no cargaste parciales.</li>";
    return;
  }

  materia.parciales.sort(function (a, b) {
    if (a.fecha < b.fecha) {
      return -1;
    } else if (a.fecha > b.fecha) {
      return 1;
    } else {
      return 0;
    }
  });

  for (let i = 0; i < materia.parciales.length; i++) {
    const parcial = materia.parciales[i];
    const li = document.createElement("li");

    const texto = document.createElement("span");
    texto.textContent = formatearFecha(parcial.fecha) + " — " + parcial.tema;

    const btnBorrar = crearBotonBorrar(function () {
      for (let j = 0; j < materia.archivos.length; j++) {
        if (materia.archivos[j].parcialId === parcial.id) {
          materia.archivos[j].parcialId = "";
        }
      }
      materia.parciales.splice(i, 1);
      guardarDatos();
      mostrarDetalle();
    });

    li.appendChild(texto);
    li.appendChild(btnBorrar);
    listaParciales.appendChild(li);
  }
}

function mostrarNotas(materia) {
  listaNotas.innerHTML = "";

  if (materia.notas.length === 0) {
    listaNotas.innerHTML = "<li class='vacio'>Todavía no escribiste notas.</li>";
    return;
  }

  for (let i = 0; i < materia.notas.length; i++) {
    const nota = materia.notas[i];
    const li = document.createElement("li");

    const texto = document.createElement("span");
    texto.textContent = nota.texto;

    const fecha = document.createElement("small");
    fecha.textContent = nota.creada;

    const btnBorrar = crearBotonBorrar(function () {
      materia.notas.splice(i, 1);
      guardarDatos();
      mostrarDetalle();
    });

    const contenido = document.createElement("div");
    contenido.appendChild(texto);
    contenido.appendChild(fecha);

    li.appendChild(contenido);
    li.appendChild(btnBorrar);
    listaNotas.appendChild(li);
  }
}

// ============================================
// NUEVO - ARCHIVOS: se guardan en IndexedDB
// ============================================

let promesaBase = null;
let urlVisor = null;

function abrirBaseArchivos() {
  if (promesaBase === null) {
    promesaBase = new Promise(function (resolve, reject) {
      const pedido = indexedDB.open("organizate-archivos", 1);

      pedido.onupgradeneeded = function () {
        pedido.result.createObjectStore("archivos");
      };
      pedido.onsuccess = function () {
        resolve(pedido.result);
      };
      pedido.onerror = function () {
        reject(pedido.error);
      };
    });
  }
  return promesaBase;
}

async function guardarArchivo(id, archivo) {
  const base = await abrirBaseArchivos();
  return new Promise(function (resolve, reject) {
    const transaccion = base.transaction("archivos", "readwrite");
    transaccion.objectStore("archivos").put(archivo, id);
    transaccion.oncomplete = function () {
      resolve();
    };
    transaccion.onerror = function () {
      reject(transaccion.error);
    };
  });
}

async function leerArchivo(id) {
  const base = await abrirBaseArchivos();
  return new Promise(function (resolve, reject) {
    const pedido = base.transaction("archivos", "readonly").objectStore("archivos").get(id);
    pedido.onsuccess = function () {
      resolve(pedido.result);
    };
    pedido.onerror = function () {
      reject(pedido.error);
    };
  });
}

async function borrarArchivoGuardado(id) {
  const base = await abrirBaseArchivos();
  base.transaction("archivos", "readwrite").objectStore("archivos").delete(id);
}

function tipoDeArchivo(tipo) {
  if (tipo.startsWith("image/")) {
    return "imagen";
  } else if (tipo === "application/pdf") {
    return "pdf";
  } else if (tipo.startsWith("text/")) {
    return "texto";
  } else if (tipo.startsWith("video/")) {
    return "video";
  } else if (tipo.startsWith("audio/")) {
    return "audio";
  } else {
    return "otro";
  }
}

function iconoDeArchivo(tipo) {
  if (tipo === "pdf") {
    return "📕";
  } else if (tipo === "texto") {
    return "📝";
  } else if (tipo === "video") {
    return "🎬";
  } else if (tipo === "audio") {
    return "🎵";
  } else {
    return "📁";
  }
}

function formatearTamanio(bytes) {
  if (bytes < 1024) {
    return bytes + " B";
  } else if (bytes < 1024 * 1024) {
    return (bytes / 1024).toFixed(0) + " KB";
  } else {
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  }
}

function llenarOpcionesParciales(select, materia, valorElegido) {
  select.innerHTML = "";

  const opcionGeneral = document.createElement("option");
  opcionGeneral.value = "";
  opcionGeneral.textContent = "General (sin parcial)";
  select.appendChild(opcionGeneral);

  for (let i = 0; i < materia.parciales.length; i++) {
    const parcial = materia.parciales[i];
    const opcion = document.createElement("option");
    opcion.value = parcial.id;
    opcion.textContent = formatearFecha(parcial.fecha) + " — " + parcial.tema;
    select.appendChild(opcion);
  }

  select.value = valorElegido;
  if (select.value !== valorElegido) {
    select.value = "";
  }
}

function existeParcial(materia, parcialId) {
  for (let i = 0; i < materia.parciales.length; i++) {
    if (materia.parciales[i].id === parcialId) {
      return true;
    }
  }
  return false;
}

function mostrarArchivos(materia) {
  llenarOpcionesParciales(selectParcial, materia, selectParcial.value);
  listaArchivos.innerHTML = "";

  if (materia.archivos.length === 0 && materia.parciales.length === 0) {
    listaArchivos.innerHTML = "<p class='sin-archivos'>Todavía no subiste archivos.</p>";
    return;
  }

  // Un grupo por cada parcial
  for (let i = 0; i < materia.parciales.length; i++) {
    const parcial = materia.parciales[i];
    const archivosDelParcial = [];

    for (let j = 0; j < materia.archivos.length; j++) {
      if (materia.archivos[j].parcialId === parcial.id) {
        archivosDelParcial.push(materia.archivos[j]);
      }
    }

    const titulo = "📅 " + formatearFecha(parcial.fecha) + " — " + parcial.tema;
    mostrarGrupoArchivos(materia, titulo, archivosDelParcial, false);
  }

  // Grupo "General": archivos sin parcial
  const archivosGenerales = [];
  for (let j = 0; j < materia.archivos.length; j++) {
    if (!existeParcial(materia, materia.archivos[j].parcialId)) {
      archivosGenerales.push(materia.archivos[j]);
    }
  }

  if (archivosGenerales.length > 0) {
    mostrarGrupoArchivos(materia, "📂 General", archivosGenerales, true);
  }
}

function mostrarGrupoArchivos(materia, titulo, archivos, esGeneral) {
  const grupo = document.createElement("div");
  grupo.className = "grupo-archivos";
  if (esGeneral) {
    grupo.classList.add("general");
  }

  const encabezado = document.createElement("h4");
  encabezado.textContent = titulo;
  grupo.appendChild(encabezado);

  if (archivos.length === 0) {
    const vacio = document.createElement("p");
    vacio.className = "sin-archivos";
    vacio.textContent = "Sin archivos todavía.";
    grupo.appendChild(vacio);
  } else {
    const grilla = document.createElement("ul");
    grilla.className = "grilla-archivos";
    for (let i = 0; i < archivos.length; i++) {
      grilla.appendChild(crearTarjetaArchivo(materia, archivos[i]));
    }
    grupo.appendChild(grilla);
  }

  listaArchivos.appendChild(grupo);
}

function crearTarjetaArchivo(materia, info) {
  const tipo = tipoDeArchivo(info.tipo);

  const li = document.createElement("li");
  li.className = "tarjeta-archivo";

  const miniatura = document.createElement("div");
  miniatura.className = "miniatura";
  if (tipo === "imagen") {
    cargarMiniatura(info.id, miniatura);
  } else {
    const extension = document.createElement("small");
    extension.textContent = info.nombre.split(".").pop().toUpperCase();
    miniatura.textContent = iconoDeArchivo(tipo);
    miniatura.appendChild(extension);
  }

  const nombre = document.createElement("span");
  nombre.className = "nombre-archivo";
  nombre.textContent = info.nombre;
  nombre.title = info.nombre;

  const tamanio = document.createElement("small");
  tamanio.textContent = formatearTamanio(info.tamanio) + " · " + info.subido;

  // Selector para mover el archivo a otro parcial
  const mover = document.createElement("select");
  mover.className = "mover-archivo";
  mover.title = "Mover a otro parcial";
  llenarOpcionesParciales(mover, materia, info.parcialId);
  mover.addEventListener("click", function (evento) {
    evento.stopPropagation();
  });
  mover.addEventListener("change", function () {
    info.parcialId = mover.value;
    guardarDatos();
    mostrarDetalle();
  });

  const btnBorrar = crearBotonBorrar(function (evento) {
    evento.stopPropagation();
    const seguro = confirm("¿Borrar el archivo " + info.nombre + "?");
    if (!seguro) {
      return;
    }
    for (let i = 0; i < materia.archivos.length; i++) {
      if (materia.archivos[i].id === info.id) {
        materia.archivos.splice(i, 1);
        break;
      }
    }
    borrarArchivoGuardado(info.id);
    guardarDatos();
    mostrarDetalle();
  });

  li.addEventListener("click", function () {
    abrirVisor(info);
  });

  li.appendChild(miniatura);
  li.appendChild(nombre);
  li.appendChild(tamanio);
  li.appendChild(mover);
  li.appendChild(btnBorrar);
  return li;
}

async function cargarMiniatura(id, contenedor) {
  const archivo = await leerArchivo(id);
  if (archivo === undefined) {
    return;
  }
  const url = URL.createObjectURL(archivo);
  const imagen = document.createElement("img");
  imagen.src = url;
  imagen.alt = "";
  imagen.onload = function () {
    URL.revokeObjectURL(url);
  };
  contenedor.appendChild(imagen);
}

async function abrirVisor(info) {
  const archivo = await leerArchivo(info.id);
  if (archivo === undefined) {
    alert("No se encontró el archivo.");
    return;
  }

  urlVisor = URL.createObjectURL(archivo);
  visorNombre.textContent = info.nombre;
  visorDescargar.href = urlVisor;
  visorDescargar.download = info.nombre;
  visorContenido.innerHTML = "";

  const tipo = tipoDeArchivo(info.tipo);
  let elemento;

  if (tipo === "imagen") {
    elemento = document.createElement("img");
    elemento.src = urlVisor;
  } else if (tipo === "pdf") {
    elemento = document.createElement("iframe");
    elemento.src = urlVisor;
  } else if (tipo === "texto") {
    elemento = document.createElement("pre");
    elemento.textContent = await archivo.text();
  } else if (tipo === "video") {
    elemento = document.createElement("video");
    elemento.src = urlVisor;
    elemento.controls = true;
  } else if (tipo === "audio") {
    elemento = document.createElement("audio");
    elemento.src = urlVisor;
    elemento.controls = true;
  } else {
    elemento = document.createElement("p");
    elemento.textContent = "Este tipo de archivo no tiene vista previa. Podés descargarlo con el botón de arriba.";
  }

  visorContenido.appendChild(elemento);
  visor.hidden = false;
}

function cerrarVisor() {
  visor.hidden = true;
  visorContenido.innerHTML = "";
  if (urlVisor !== null) {
    URL.revokeObjectURL(urlVisor);
    urlVisor = null;
  }
}

// ============================================
// 4. EVENTOS: qué pasa cuando la persona hace algo
// ============================================

formMateria.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const nombre = inputNombre.value.trim();
  if (nombre === "") {
    return;
  }

  const nuevaMateria = {
    id: generarId(),
    nombre: nombre,
    profesor: inputProfesor.value.trim(),
    parciales: [],
    notas: [],
    archivos: []
  };

  materias.push(nuevaMateria);
  materiaSeleccionadaId = nuevaMateria.id;
  guardarDatos();
  formMateria.reset();
  mostrarTodo();
});

formParcial.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const materia = buscarMateria(materiaSeleccionadaId);
  if (materia === null) {
    return;
  }

  materia.parciales.push({
    id: generarId(),
    fecha: inputFecha.value,
    tema: inputTema.value.trim()
  });

  guardarDatos();
  formParcial.reset();
  mostrarDetalle();
});

formNota.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const materia = buscarMateria(materiaSeleccionadaId);
  if (materia === null) {
    return;
  }

  materia.notas.push({
    id: generarId(),
    texto: inputNota.value.trim(),
    creada: new Date().toLocaleDateString("es-AR")
  });

  guardarDatos();
  formNota.reset();
  mostrarDetalle();
});

btnBorrarMateria.addEventListener("click", function () {
  const materia = buscarMateria(materiaSeleccionadaId);
  if (materia === null) {
    return;
  }

  const seguro = confirm("¿Seguro que querés borrar " + materia.nombre + " con todos sus parciales y notas?");
  if (!seguro) {
    return;
  }

  for (let i = 0; i < materia.archivos.length; i++) {
    borrarArchivoGuardado(materia.archivos[i].id);
  }

  for (let i = 0; i < materias.length; i++) {
    if (materias[i].id === materiaSeleccionadaId) {
      materias.splice(i, 1);
      break;
    }
  }

  materiaSeleccionadaId = null;
  guardarDatos();
  mostrarTodo();
});

// NUEVO: subir archivos
inputArchivo.addEventListener("change", async function () {
  const materia = buscarMateria(materiaSeleccionadaId);
  if (materia === null) {
    return;
  }

  for (let i = 0; i < inputArchivo.files.length; i++) {
    const archivo = inputArchivo.files[i];
    const id = generarId() + "-" + i;

    try {
      await guardarArchivo(id, archivo);
      materia.archivos.push({
        id: id,
        parcialId: selectParcial.value,
        nombre: archivo.name,
        tipo: archivo.type,
        tamanio: archivo.size,
        subido: new Date().toLocaleDateString("es-AR")
      });
    } catch (error) {
      alert("No se pudo guardar " + archivo.name + ". Puede que sea demasiado grande.");
    }
  }

  guardarDatos();
  inputArchivo.value = "";
  mostrarDetalle();
});

// NUEVO: cerrar el visor
visorCerrar.addEventListener("click", cerrarVisor);

visor.addEventListener("click", function (evento) {
  if (evento.target === visor) {
    cerrarVisor();
  }
});

document.addEventListener("keydown", function (evento) {
  if (evento.key === "Escape" && !visor.hidden) {
    cerrarVisor();
  }
});

// ============================================
// 5. ARRANQUE: mostrar lo guardado al abrir la página
// ============================================

mostrarTodo();