// ============================================
// ARCHIVOS DE ESTUDIO: se guardan en IndexedDB
// ============================================

const inputArchivo = document.getElementById("input-archivo");
const selectParcial = document.getElementById("select-parcial");
const listaArchivos = document.getElementById("lista-archivos");

const visor = document.getElementById("visor");
const visorNombre = document.getElementById("visor-nombre");
const visorDescargar = document.getElementById("visor-descargar");
const visorCerrar = document.getElementById("visor-cerrar");
const visorContenido = document.getElementById("visor-contenido");

// Tamaño máximo por archivo: 20 MB (para no llenar el espacio gratis de la nube)
const TAMANIO_MAXIMO = 20 * 1024 * 1024;

let promesaBase = null;
let urlVisor = null;

// ----- Base de datos del navegador -----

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
  // Si hay sesión iniciada, también se borra de la nube
  borrarArchivoDeLaNube(id);
}

// Borra todos los archivos (se usa al importar una copia de seguridad)
async function borrarTodosLosArchivos() {
  const base = await abrirBaseArchivos();
  return new Promise(function (resolve, reject) {
    const transaccion = base.transaction("archivos", "readwrite");
    transaccion.objectStore("archivos").clear();
    transaccion.oncomplete = function () {
      resolve();
    };
    transaccion.onerror = function () {
      reject(transaccion.error);
    };
  });
}

// ----- Ayudas -----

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
  opcionGeneral.textContent = "General (sin examen)";
  select.appendChild(opcionGeneral);

  for (let i = 0; i < materia.parciales.length; i++) {
    const parcial = materia.parciales[i];
    const opcion = document.createElement("option");
    opcion.value = parcial.id;
    opcion.textContent = buscarTipo(parcial.tipo).icono + " " + formatearFecha(parcial.fecha) + conTema(parcial);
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

// ----- Mostrar en pantalla -----

function mostrarArchivos(materia) {
  llenarOpcionesParciales(selectParcial, materia, selectParcial.value);
  listaArchivos.innerHTML = "";

  if (materia.archivos.length === 0 && materia.parciales.length === 0) {
    listaArchivos.innerHTML = "<p class='texto-vacio'>Todavía no subiste archivos.</p>";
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

    const titulo = nombreConIcono(parcial) + " · " + formatearFecha(parcial.fecha) + conTema(parcial);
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
    vacio.className = "texto-vacio";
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
  mover.title = "Mover a otro examen";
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
  btnBorrar.classList.add("borrar-archivo");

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
  const archivo = await obtenerArchivo(id);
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

// ----- Visor (vista previa) -----

async function abrirVisor(info) {
  const archivo = await obtenerArchivo(info.id);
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

// ----- Eventos -----

inputArchivo.addEventListener("change", async function () {
  const materia = buscarMateria(materiaSeleccionadaId);
  if (materia === null) {
    return;
  }

  const demasiadoGrandes = [];

  for (let i = 0; i < inputArchivo.files.length; i++) {
    const archivo = inputArchivo.files[i];
    if (archivo.size > TAMANIO_MAXIMO) {
      demasiadoGrandes.push(archivo.name + " (" + formatearTamanio(archivo.size) + ")");
      continue;
    }
    const id = generarId();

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
      if (usuarioActual !== null) {
        agregarArchivoPendiente(id);
      }
    } catch (error) {
      alert("No se pudo guardar " + archivo.name + ". Puede que sea demasiado grande.");
    }
  }

  guardarDatos();
  inputArchivo.value = "";
  mostrarDetalle();

  if (demasiadoGrandes.length > 0) {
    alert("Estos archivos superan el máximo de 20 MB y no se subieron:\n\n• " + demasiadoGrandes.join("\n• "));
  }
});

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
