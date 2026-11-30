// ============================================
// MATERIAS, PARCIALES, TEMAS, NOTAS Y PRÓXIMOS PARCIALES
// ============================================

// ----- Elementos del HTML -----

const formMateria = document.getElementById("form-materia");
const inputNombre = document.getElementById("input-nombre");
const inputProfesor = document.getElementById("input-profesor");
const coloresNueva = document.getElementById("colores-nueva");
const listaMaterias = document.getElementById("lista-materias");
const seccionAprobadas = document.getElementById("seccion-aprobadas");
const listaAprobadas = document.getElementById("lista-aprobadas");
const cantidadAprobadas = document.getElementById("cantidad-aprobadas");
const buscarMateriaInput = document.getElementById("buscar-materia");

const listaProximos = document.getElementById("lista-proximos");

const panelDetalle = document.getElementById("panel-detalle");
const mensajeVacio = document.getElementById("mensaje-vacio");
const detalle = document.getElementById("detalle");
const cabeceraMateria = document.getElementById("cabecera-materia");
const tituloMateria = document.getElementById("titulo-materia");
const profesorMateria = document.getElementById("profesor-materia");
const promedioMateria = document.getElementById("promedio-materia");
const btnEditarMateria = document.getElementById("btn-editar-materia");

const formEditarMateria = document.getElementById("form-editar-materia");
const editarNombre = document.getElementById("editar-nombre");
const editarProfesor = document.getElementById("editar-profesor");
const coloresEditar = document.getElementById("colores-editar");
const btnCancelarMateria = document.getElementById("btn-cancelar-materia");

const formParcial = document.getElementById("form-parcial");
const inputTipo = document.getElementById("input-tipo");
const inputFecha = document.getElementById("input-fecha");
const inputHora = document.getElementById("input-hora");
const inputTema = document.getElementById("input-tema");
const listaParciales = document.getElementById("lista-parciales");
const btnPlegarParcial = document.getElementById("btn-plegar-parcial");

const formNota = document.getElementById("form-nota");
const inputNota = document.getElementById("input-nota");
const listaNotas = document.getElementById("lista-notas");

const btnBorrarMateria = document.getElementById("btn-borrar-materia");

// ----- Estado de la pantalla -----

// Qué se está editando ahora: null, o { tipo: "materia" | "parcial" | "nota", id: "..." }
let edicion = null;

// Ids de los parciales que tienen la lista de temas abierta
const parcialesAbiertos = [];

// ============================================
// MOSTRAR EN PANTALLA
// ============================================

function mostrarTodo() {
  mostrarMaterias();
  mostrarProximos();
  mostrarDetalle();
  mostrarSemana();
  mostrarCalendario();
  mostrarAvisos();
  actualizarMateriasPomodoro();
}

// Ordena exámenes por fecha y después por hora (sin hora va primero en el día)
function compararPorFechaYHora(a, b) {
  const textoA = a.fecha + " " + a.hora;
  const textoB = b.fecha + " " + b.hora;
  if (textoA < textoB) {
    return -1;
  } else if (textoA > textoB) {
    return 1;
  } else {
    return 0;
  }
}

// "05/12/2026" o "05/12/2026 · 18:00"
function fechaConHora(parcial) {
  if (parcial.hora === "") {
    return formatearFecha(parcial.fecha);
  }
  return formatearFecha(parcial.fecha) + " · " + parcial.hora;
}

// Elige una materia. Si "desplazar" es true, cambia a la pestaña Materias y baja hasta el detalle
function seleccionarMateria(id, desplazar) {
  if (id !== materiaSeleccionadaId) {
    formulariosAbiertos.horario = false;
    formulariosAbiertos.parcial = false;
  }
  materiaSeleccionadaId = id;
  edicion = null;
  cambiarVista("vista-materias");
  mostrarTodo();
  if (desplazar) {
    panelDetalle.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

// ----- Selector de colores -----

function crearSelectorColores(contenedor, colorElegido) {
  contenedor.innerHTML = "";
  contenedor.dataset.color = colorElegido;

  const filaClaros = document.createElement("div");
  filaClaros.className = "fila-colores";
  const filaOscuros = document.createElement("div");
  filaOscuros.className = "fila-colores";

  for (let i = 0; i < COLORES.length; i++) {
    const color = COLORES[i];
    const muestra = document.createElement("button");
    muestra.type = "button";
    muestra.className = "muestra-color";
    muestra.style.background = color.valor;
    muestra.title = color.nombre;
    muestra.setAttribute("aria-label", "Color " + color.nombre);

    if (color.valor === colorElegido) {
      muestra.classList.add("elegido");
      muestra.setAttribute("aria-pressed", "true");
    }

    muestra.addEventListener("click", function () {
      crearSelectorColores(contenedor, color.valor);
    });

    if (color.oscuro) {
      filaOscuros.appendChild(muestra);
    } else {
      filaClaros.appendChild(muestra);
    }
  }

  contenedor.appendChild(filaClaros);
  contenedor.appendChild(filaOscuros);
}

function colorSugerido() {
  return COLORES[materias.length % CANTIDAD_COLORES_CLAROS].valor;
}

// ----- Formularios que se pueden ocultar -----
// Si la materia ya tiene horarios (o exámenes), el formulario se oculta
// y queda solo el botón "+ Agregar" para volver a abrirlo.

const formulariosAbiertos = { horario: false, parcial: false };

function actualizarPlegable(clave, formulario, boton, hayElementos) {
  const abierto = formulariosAbiertos[clave];
  formulario.hidden = hayElementos && !abierto;
  boton.hidden = !hayElementos;
  if (abierto) {
    boton.textContent = "✕ Cerrar";
    boton.setAttribute("aria-expanded", "true");
  } else {
    boton.textContent = "+ Agregar";
    boton.setAttribute("aria-expanded", "false");
  }
}

function prepararPlegable(clave, formulario, boton) {
  boton.addEventListener("click", function () {
    formulariosAbiertos[clave] = !formulariosAbiertos[clave];
    mostrarDetalle();
    if (formulariosAbiertos[clave]) {
      formulario.querySelector("select, input").focus();
    }
  });
}

// ----- Lista de materias -----

// Saca tildes y pasa a minúscula, para buscar "programacion" y encontrar "Programación"
function textoParaBuscar(texto) {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

// Mueve una materia un lugar arriba (-1) o abajo (+1) en la lista
// Las materias aprobadas o promocionadas van a la sección "Aprobadas"
function estaAprobada(materia) {
  return materia.estado === "aprobada" || materia.estado === "promocionada";
}

// Mueve una materia arriba o abajo, pero solo entre las de su mismo grupo
// (las que se cursan por un lado y las aprobadas por otro)
function moverMateria(posicion, direccion) {
  const materia = materias[posicion];
  let nueva = posicion + direccion;
  while (nueva >= 0 && nueva < materias.length && estaAprobada(materias[nueva]) !== estaAprobada(materia)) {
    nueva += direccion;
  }
  if (nueva < 0 || nueva >= materias.length) {
    return;
  }
  materias.splice(posicion, 1);
  materias.splice(nueva, 0, materia);
  guardarDatos();
  mostrarTodo();
}

// Devuelve las posiciones (en el arreglo materias) de las materias de un grupo
function posicionesDelGrupo(aprobadas) {
  const posiciones = [];
  for (let i = 0; i < materias.length; i++) {
    if (estaAprobada(materias[i]) === aprobadas) {
      posiciones.push(i);
    }
  }
  return posiciones;
}

function crearItemMateria(materia, posicion, esPrimera, esUltima, conFlechas) {
  const li = document.createElement("li");
  li.tabIndex = 0;
  li.setAttribute("role", "button");

  const punto = document.createElement("span");
  punto.className = "punto-color";
  punto.style.background = materia.color;

  const textos = document.createElement("span");
  textos.className = "materia-textos";
  const nombre = document.createElement("span");
  nombre.textContent = materia.nombre;
  const estado = document.createElement("small");
  estado.className = "materia-estado";
  estado.textContent = nombreEstado(materia.estado);
  if (materia.notaFinal !== null && materia.notaFinal !== undefined && estaAprobada(materia)) {
    estado.textContent += " · Nota " + String(materia.notaFinal).replace(".", ",");
  }
  textos.appendChild(nombre);
  textos.appendChild(estado);

  // Flechas para reordenar (solo sin búsqueda, para no confundir posiciones)
  const flechas = document.createElement("span");
  flechas.className = "flechas";
  if (conFlechas) {
    const subir = crearBotonIcono("▲", "Subir " + materia.nombre, function (evento) {
      evento.stopPropagation();
      moverMateria(posicion, -1);
    });
    const bajar = crearBotonIcono("▼", "Bajar " + materia.nombre, function (evento) {
      evento.stopPropagation();
      moverMateria(posicion, 1);
    });
    subir.disabled = esPrimera;
    bajar.disabled = esUltima;
    flechas.appendChild(subir);
    flechas.appendChild(bajar);
  }

  li.appendChild(punto);
  li.appendChild(textos);
  li.appendChild(flechas);

  if (materia.id === materiaSeleccionadaId) {
    li.classList.add("seleccionada");
    li.style.background = materia.color;
    li.style.color = colorDeTextoSobre(materia.color);
  }

  li.addEventListener("click", function () {
    seleccionarMateria(materia.id, false);
  });
  li.addEventListener("keydown", function (evento) {
    if (evento.key === "Enter" && evento.target === li) {
      seleccionarMateria(materia.id, false);
    }
  });

  return li;
}

// Llena una lista con las materias de un grupo. Devuelve cuántas mostró.
function llenarListaMaterias(lista, aprobadas, busqueda) {
  lista.innerHTML = "";
  const posiciones = posicionesDelGrupo(aprobadas);
  let mostradas = 0;

  for (let k = 0; k < posiciones.length; k++) {
    const materia = materias[posiciones[k]];
    if (busqueda !== "" && !textoParaBuscar(materia.nombre).includes(busqueda)) {
      continue;
    }
    mostradas++;
    lista.appendChild(crearItemMateria(
      materia,
      posiciones[k],
      k === 0,
      k === posiciones.length - 1,
      busqueda === ""
    ));
  }
  return mostradas;
}

function mostrarMaterias() {
  const busqueda = textoParaBuscar(buscarMateriaInput.value.trim());

  // El buscador aparece cuando hay 4 materias o más
  buscarMateriaInput.hidden = materias.length < 4;

  const mostradasCursando = llenarListaMaterias(listaMaterias, false, busqueda);
  const mostradasAprobadas = llenarListaMaterias(listaAprobadas, true, busqueda);
  const totalAprobadas = posicionesDelGrupo(true).length;

  // La sección "Aprobadas" solo aparece si hay alguna
  seccionAprobadas.hidden = totalAprobadas === 0 || (busqueda !== "" && mostradasAprobadas === 0);
  cantidadAprobadas.textContent = "(" + totalAprobadas + ")";
  // Si se busca y hay coincidencias entre las aprobadas, se abre sola
  if (busqueda !== "" && mostradasAprobadas > 0) {
    seccionAprobadas.open = true;
  }

  if (materias.length > 0 && mostradasCursando + mostradasAprobadas === 0) {
    listaMaterias.innerHTML = "<li class='texto-vacio'>No hay materias con ese nombre.</li>";
  } else if (mostradasCursando === 0 && busqueda === "" && totalAprobadas > 0) {
    listaMaterias.innerHTML = "<li class='texto-vacio'>No tenés materias en curso.</li>";
  }
}

// ----- Próximos parciales (de todas las materias) -----

function obtenerParcialesProximos() {
  const lista = [];

  for (let i = 0; i < materias.length; i++) {
    for (let j = 0; j < materias[i].parciales.length; j++) {
      const parcial = materias[i].parciales[j];
      const dias = diasHasta(parcial.fecha);
      if (dias >= 0) {
        lista.push({ materia: materias[i], parcial: parcial, dias: dias });
      }
    }
  }

  lista.sort(function (a, b) {
    return compararPorFechaYHora(a.parcial, b.parcial);
  });
  return lista;
}

function mostrarProximos() {
  listaProximos.innerHTML = "";
  const proximos = obtenerParcialesProximos();

  if (proximos.length === 0) {
    listaProximos.innerHTML = "<p class='texto-vacio'>No tenés exámenes próximos. ¡A disfrutar! 🎉</p>";
    return;
  }

  for (let i = 0; i < proximos.length; i++) {
    const item = proximos[i];

    const tarjeta = document.createElement("button");
    tarjeta.type = "button";
    tarjeta.className = "proximo";
    tarjeta.style.borderTopColor = item.materia.color;
    if (item.dias <= 2) {
      tarjeta.classList.add("urgente");
    }

    const dias = document.createElement("span");
    dias.className = "proximo-dias";
    dias.textContent = textoDias(item.dias);

    const nombre = document.createElement("strong");
    nombre.textContent = item.materia.nombre;

    const tipo = document.createElement("span");
    tipo.className = "proximo-tipo";
    tipo.textContent = nombreConIcono(item.parcial);

    const tema = document.createElement("span");
    tema.className = "proximo-tema";
    tema.textContent = item.parcial.tema;

    const fecha = document.createElement("small");
    fecha.textContent = formatearFechaCorta(item.parcial.fecha);
    if (item.parcial.hora !== "") {
      fecha.textContent = fecha.textContent + " · " + item.parcial.hora;
    }

    tarjeta.appendChild(dias);
    tarjeta.appendChild(nombre);
    tarjeta.appendChild(tipo);
    tarjeta.appendChild(tema);
    tarjeta.appendChild(fecha);

    if (item.parcial.temas.length > 0) {
      const hechos = contarTemasHechos(item.parcial);
      tarjeta.appendChild(crearBarraProgreso(hechos, item.parcial.temas.length));
    }

    tarjeta.addEventListener("click", function () {
      seleccionarMateria(item.materia.id, true);
    });

    listaProximos.appendChild(tarjeta);
  }
}

// ----- Detalle de la materia elegida -----

function calcularPromedio(materia) {
  let suma = 0;
  let cantidad = 0;
  for (let i = 0; i < materia.parciales.length; i++) {
    if (materia.parciales[i].nota !== null) {
      suma = suma + materia.parciales[i].nota;
      cantidad++;
    }
  }
  if (cantidad === 0) {
    return null;
  }
  return suma / cantidad;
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
  detalle.style.setProperty("--color-materia", materia.color);

  // Cabecera o formulario de edición
  const editandoMateria = edicion !== null && edicion.tipo === "materia";
  cabeceraMateria.hidden = editandoMateria;
  formEditarMateria.hidden = !editandoMateria;

  tituloMateria.textContent = materia.nombre;
  if (materia.profesor !== "") {
    profesorMateria.textContent = "Profesor/a: " + materia.profesor;
  } else {
    profesorMateria.textContent = "";
  }

  const promedio = calcularPromedio(materia);
  if (promedio === null) {
    promedioMateria.hidden = true;
  } else {
    promedioMateria.hidden = false;
    promedioMateria.textContent = "⭐ Promedio: " + promedio.toFixed(2).replace(".", ",");
  }

  mostrarParciales(materia);
  mostrarNotas(materia);
  mostrarCursada(materia);
  mostrarArchivos(materia);
}

// ----- Parciales -----

function mostrarParciales(materia) {
  listaParciales.innerHTML = "";
  actualizarPlegable("parcial", formParcial, btnPlegarParcial, materia.parciales.length > 0);

  if (materia.parciales.length === 0) {
    listaParciales.innerHTML = "<li class='texto-vacio'>Todavía no cargaste exámenes ni trabajos prácticos.</li>";
    return;
  }

  materia.parciales.sort(compararPorFechaYHora);

  for (let i = 0; i < materia.parciales.length; i++) {
    listaParciales.appendChild(crearTarjetaParcial(materia, materia.parciales[i]));
  }
}

function crearTarjetaParcial(materia, parcial) {
  const li = document.createElement("li");
  li.className = "parcial";

  // Si se está editando este parcial, se muestra el formulario
  if (edicion !== null && edicion.tipo === "parcial" && edicion.id === parcial.id) {
    li.appendChild(crearFormEditarParcial(materia, parcial));
    return li;
  }

  const dias = diasHasta(parcial.fecha);

  // --- Fila de arriba: fecha, tema, cuenta regresiva y botones ---
  const cabecera = document.createElement("div");
  cabecera.className = "parcial-cabecera";

  const info = document.createElement("div");
  info.className = "parcial-info";

  const fecha = document.createElement("strong");
  fecha.textContent = fechaConHora(parcial);

  const tipo = document.createElement("span");
  tipo.className = "chip-tipo";
  tipo.textContent = nombreConIcono(parcial);

  const tema = document.createElement("span");
  tema.textContent = parcial.tema;

  info.appendChild(fecha);
  info.appendChild(tipo);
  info.appendChild(tema);

  const chip = document.createElement("span");
  chip.className = "chip-dias";
  if (dias < 0) {
    chip.classList.add("pasado");
    if (parcial.nota !== null && parcial.tipo === "tp") {
      chip.textContent = "Entregado";
    } else if (parcial.nota !== null) {
      chip.textContent = "Rendido";
    } else {
      chip.textContent = "Ya pasó";
    }
  } else {
    chip.textContent = textoDias(dias);
    if (dias <= 2) {
      chip.classList.add("urgente");
    }
  }

  const acciones = document.createElement("div");
  acciones.className = "acciones";
  acciones.appendChild(crearBotonIcono("📅", "Agregar a mi calendario", function () {
    descargarCalendario([{ materia: materia, parcial: parcial }], "organizate-" + parcial.fecha + ".ics");
  }));
  acciones.appendChild(crearBotonEditar(function () {
    edicion = { tipo: "parcial", id: parcial.id };
    mostrarDetalle();
  }));
  acciones.appendChild(crearBotonBorrar(function () {
    const seguro = confirm("¿Borrar el " + nombreEnFrase(parcial) + " del " + formatearFecha(parcial.fecha) + "? Sus archivos pasan a General.");
    if (!seguro) {
      return;
    }
    for (let j = 0; j < materia.archivos.length; j++) {
      if (materia.archivos[j].parcialId === parcial.id) {
        materia.archivos[j].parcialId = "";
      }
    }
    for (let j = 0; j < materia.parciales.length; j++) {
      if (materia.parciales[j].id === parcial.id) {
        materia.parciales.splice(j, 1);
        break;
      }
    }
    guardarDatos();
    mostrarTodo();
  }));

  cabecera.appendChild(info);
  cabecera.appendChild(chip);
  cabecera.appendChild(acciones);

  // --- Fila de abajo: progreso de temas y nota obtenida ---
  const fila = document.createElement("div");
  fila.className = "parcial-fila";

  const hechos = contarTemasHechos(parcial);
  const total = parcial.temas.length;

  const btnTemas = document.createElement("button");
  btnTemas.type = "button";
  btnTemas.className = "btn-texto";
  const abierto = parcialesAbiertos.includes(parcial.id);
  let flecha = "▾";
  if (abierto) {
    flecha = "▴";
  }
  btnTemas.textContent = "📋 Temas " + hechos + "/" + total + " " + flecha;
  btnTemas.addEventListener("click", function () {
    const posicion = parcialesAbiertos.indexOf(parcial.id);
    if (posicion === -1) {
      parcialesAbiertos.push(parcial.id);
    } else {
      parcialesAbiertos.splice(posicion, 1);
    }
    mostrarDetalle();
  });

  const progreso = crearBarraProgreso(hechos, total);

  const etiquetaNota = document.createElement("label");
  etiquetaNota.className = "nota-parcial";
  etiquetaNota.textContent = "Nota:";
  const inputNotaParcial = document.createElement("input");
  inputNotaParcial.type = "number";
  inputNotaParcial.min = "0";
  inputNotaParcial.max = "10";
  inputNotaParcial.step = "0.01";
  inputNotaParcial.placeholder = "—";
  if (parcial.nota !== null) {
    inputNotaParcial.value = parcial.nota;
  }
  inputNotaParcial.addEventListener("change", function () {
    if (inputNotaParcial.value === "") {
      parcial.nota = null;
    } else {
      const valor = Number(inputNotaParcial.value);
      if (isNaN(valor) || valor < 0 || valor > 10) {
        alert("La nota tiene que ser un número entre 0 y 10.");
        mostrarDetalle();
        return;
      }
      parcial.nota = valor;
    }
    guardarDatos();
    mostrarDetalle();
  });
  etiquetaNota.appendChild(inputNotaParcial);

  fila.appendChild(btnTemas);
  fila.appendChild(progreso);
  fila.appendChild(etiquetaNota);

  li.appendChild(cabecera);
  li.appendChild(fila);

  // --- Lista de temas (solo si está abierta) ---
  if (abierto) {
    li.appendChild(crearListaTemas(materia, parcial));
  }

  return li;
}

function crearFormEditarParcial(materia, parcial) {
  const form = document.createElement("form");
  form.className = "form-edicion";

  const tipo = document.createElement("select");
  tipo.setAttribute("aria-label", "Tipo");
  llenarOpcionesTipo(tipo, parcial.tipo);

  const fecha = document.createElement("input");
  fecha.type = "date";
  fecha.required = true;
  fecha.value = parcial.fecha;
  fecha.setAttribute("aria-label", "Fecha");

  const hora = document.createElement("input");
  hora.type = "time";
  hora.value = parcial.hora;
  hora.setAttribute("aria-label", "Hora (opcional)");

  const fechaYHora = document.createElement("div");
  fechaYHora.className = "fecha-y-hora";
  fechaYHora.appendChild(fecha);
  fechaYHora.appendChild(hora);

  const tema = document.createElement("input");
  tema.type = "text";
  tema.placeholder = "Tema (opcional)";
  tema.value = parcial.tema;

  const botones = crearBotonesGuardarCancelar();

  form.appendChild(tipo);
  form.appendChild(fechaYHora);
  form.appendChild(tema);
  form.appendChild(botones);

  form.addEventListener("submit", function (evento) {
    evento.preventDefault();
    parcial.tipo = tipo.value;
    parcial.fecha = fecha.value;
    parcial.hora = hora.value;
    parcial.tema = tema.value.trim();
    edicion = null;
    guardarDatos();
    mostrarTodo();
  });

  return form;
}

function crearBotonesGuardarCancelar() {
  const botones = document.createElement("div");
  botones.className = "botones-fila";

  const guardar = document.createElement("button");
  guardar.type = "submit";
  guardar.textContent = "Guardar";

  const cancelar = document.createElement("button");
  cancelar.type = "button";
  cancelar.className = "btn-secundario";
  cancelar.textContent = "Cancelar";
  cancelar.addEventListener("click", function () {
    edicion = null;
    mostrarDetalle();
  });

  botones.appendChild(guardar);
  botones.appendChild(cancelar);
  return botones;
}

// ----- Temas para estudiar de un parcial -----

function crearListaTemas(materia, parcial) {
  const contenedor = document.createElement("div");
  contenedor.className = "temas";

  const lista = document.createElement("ul");

  for (let i = 0; i < parcial.temas.length; i++) {
    const tema = parcial.temas[i];
    const li = document.createElement("li");
    if (tema.hecho) {
      li.classList.add("hecho");
    }

    const etiqueta = document.createElement("label");
    const casilla = document.createElement("input");
    casilla.type = "checkbox";
    casilla.checked = tema.hecho;
    casilla.addEventListener("change", function () {
      tema.hecho = casilla.checked;
      guardarDatos();
      mostrarTodo();
    });

    const texto = document.createElement("span");
    texto.textContent = tema.texto;

    etiqueta.appendChild(casilla);
    etiqueta.appendChild(texto);

    li.appendChild(etiqueta);
    li.appendChild(crearBotonBorrar(function () {
      parcial.temas.splice(i, 1);
      guardarDatos();
      mostrarTodo();
    }));

    lista.appendChild(li);
  }

  const form = document.createElement("form");
  form.className = "form-tema";
  const input = document.createElement("input");
  input.type = "text";
  input.placeholder = "Agregar tema (ej: Normalización)";
  input.required = true;
  const boton = document.createElement("button");
  boton.type = "submit";
  boton.textContent = "+";
  boton.title = "Agregar tema";
  form.appendChild(input);
  form.appendChild(boton);

  form.addEventListener("submit", function (evento) {
    evento.preventDefault();
    const texto = input.value.trim();
    if (texto === "") {
      return;
    }
    parcial.temas.push({ id: generarId(), texto: texto, hecho: false });
    guardarDatos();
    mostrarTodo();
    // Deja el cursor en el campo para seguir agregando temas
    const nuevoInput = listaParciales.querySelector(".form-tema input");
    if (nuevoInput !== null) {
      nuevoInput.focus();
    }
  });

  contenedor.appendChild(lista);
  contenedor.appendChild(form);
  return contenedor;
}

// ----- Notas -----

function mostrarNotas(materia) {
  listaNotas.innerHTML = "";

  if (materia.notas.length === 0) {
    listaNotas.innerHTML = "<li class='texto-vacio'>Todavía no escribiste notas.</li>";
    return;
  }

  for (let i = 0; i < materia.notas.length; i++) {
    const nota = materia.notas[i];
    const li = document.createElement("li");

    if (edicion !== null && edicion.tipo === "nota" && edicion.id === nota.id) {
      li.appendChild(crearFormEditarNota(nota));
      listaNotas.appendChild(li);
      continue;
    }

    const contenido = document.createElement("div");
    const texto = document.createElement("span");
    texto.textContent = nota.texto;
    const fecha = document.createElement("small");
    fecha.textContent = nota.creada;
    contenido.appendChild(texto);
    contenido.appendChild(fecha);

    const acciones = document.createElement("div");
    acciones.className = "acciones";
    acciones.appendChild(crearBotonEditar(function () {
      edicion = { tipo: "nota", id: nota.id };
      mostrarDetalle();
    }));
    acciones.appendChild(crearBotonBorrar(function () {
      materia.notas.splice(i, 1);
      guardarDatos();
      mostrarDetalle();
    }));

    li.appendChild(contenido);
    li.appendChild(acciones);
    listaNotas.appendChild(li);
  }
}

function crearFormEditarNota(nota) {
  const form = document.createElement("form");
  form.className = "form-edicion";

  const texto = document.createElement("textarea");
  texto.required = true;
  texto.value = nota.texto;

  form.appendChild(texto);
  form.appendChild(crearBotonesGuardarCancelar());

  form.addEventListener("submit", function (evento) {
    evento.preventDefault();
    nota.texto = texto.value.trim();
    edicion = null;
    guardarDatos();
    mostrarDetalle();
  });

  return form;
}

// ============================================
// EVENTOS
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
    color: coloresNueva.dataset.color,
    estado: "cursando",
    notaFinal: null,
    faltas: 0,
    maxFaltas: null,
    horarios: [],
    estudio: {},
    parciales: [],
    notas: [],
    archivos: []
  };

  materias.push(nuevaMateria);
  materiaSeleccionadaId = nuevaMateria.id;
  edicion = null;
  guardarDatos();
  formMateria.reset();
  crearSelectorColores(coloresNueva, colorSugerido());
  mostrarTodo();
});

buscarMateriaInput.addEventListener("input", mostrarMaterias);

btnEditarMateria.addEventListener("click", function () {
  const materia = buscarMateria(materiaSeleccionadaId);
  if (materia === null) {
    return;
  }
  editarNombre.value = materia.nombre;
  editarProfesor.value = materia.profesor;
  crearSelectorColores(coloresEditar, materia.color);
  edicion = { tipo: "materia", id: materia.id };
  mostrarDetalle();
  editarNombre.focus();
});

formEditarMateria.addEventListener("submit", function (evento) {
  evento.preventDefault();
  const materia = buscarMateria(materiaSeleccionadaId);
  if (materia === null) {
    return;
  }
  materia.nombre = editarNombre.value.trim();
  materia.profesor = editarProfesor.value.trim();
  materia.color = coloresEditar.dataset.color;
  edicion = null;
  guardarDatos();
  mostrarTodo();
});

btnCancelarMateria.addEventListener("click", function () {
  edicion = null;
  mostrarDetalle();
});

prepararPlegable("parcial", formParcial, btnPlegarParcial);

formParcial.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const materia = buscarMateria(materiaSeleccionadaId);
  if (materia === null) {
    return;
  }

  materia.parciales.push({
    id: generarId(),
    tipo: inputTipo.value,
    fecha: inputFecha.value,
    hora: inputHora.value,
    tema: inputTema.value.trim(),
    temas: [],
    nota: null
  });

  guardarDatos();
  formParcial.reset();
  inputTipo.value = "examen";
  formulariosAbiertos.parcial = false;
  mostrarTodo();
  revisarRecordatoriosWeb();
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

  const seguro = confirm("¿Seguro que querés borrar " + materia.nombre + " con todos sus exámenes, notas y archivos?");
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
  edicion = null;
  guardarDatos();
  mostrarTodo();
});
