// ============================================
// CURSADA: estado de la materia, nota final, asistencia y horarios
// ============================================

const ESTADOS = [
  { valor: "cursando", nombre: "Cursando" },
  { valor: "regular", nombre: "Regular" },
  { valor: "promocionada", nombre: "Promocionada" },
  { valor: "final-pendiente", nombre: "Final pendiente" },
  { valor: "aprobada", nombre: "Aprobada" }
];

// Días de la semana. "valor" es el que usa JavaScript (getDay): 0 = domingo
const DIAS = [
  { valor: 1, nombre: "Lunes" },
  { valor: 2, nombre: "Martes" },
  { valor: 3, nombre: "Miércoles" },
  { valor: 4, nombre: "Jueves" },
  { valor: 5, nombre: "Viernes" },
  { valor: 6, nombre: "Sábado" },
  { valor: 0, nombre: "Domingo" }
];

const selectEstado = document.getElementById("select-estado");
const campoNotaFinal = document.getElementById("campo-nota-final");
const inputNotaFinal = document.getElementById("input-nota-final");

const bloqueAsistencia = document.getElementById("bloque-asistencia");
const cantidadFaltas = document.getElementById("cantidad-faltas");
const btnMenosFalta = document.getElementById("btn-menos-falta");
const btnMasFalta = document.getElementById("btn-mas-falta");
const inputMaxFaltas = document.getElementById("input-max-faltas");
const estadoFaltas = document.getElementById("estado-faltas");

const formHorario = document.getElementById("form-horario");
const btnPlegarHorario = document.getElementById("btn-plegar-horario");
const horarioDia = document.getElementById("horario-dia");
const horarioDesde = document.getElementById("horario-desde");
const horarioHasta = document.getElementById("horario-hasta");
const horarioAula = document.getElementById("horario-aula");
const listaHorarios = document.getElementById("lista-horarios");

// ----- Ayudas -----

function nombreEstado(valor) {
  for (let i = 0; i < ESTADOS.length; i++) {
    if (ESTADOS[i].valor === valor) {
      return ESTADOS[i].nombre;
    }
  }
  return ESTADOS[0].nombre;
}

function nombreDia(valor) {
  for (let i = 0; i < DIAS.length; i++) {
    if (DIAS[i].valor === valor) {
      return DIAS[i].nombre;
    }
  }
  return "";
}

// Lunes primero: lunes = 0 ... domingo = 6 (sirve para ordenar)
function ordenDia(valor) {
  return (valor + 6) % 7;
}

// Cuántas faltas le quedan (null si no se cargó el máximo)
function faltasRestantes(materia) {
  if (materia.maxFaltas === null) {
    return null;
  }
  return materia.maxFaltas - materia.faltas;
}

// "Lunes 18:00–21:00 · Aula 304"
function textoHorario(horario) {
  let texto = nombreDia(horario.dia) + " " + horario.desde + "–" + horario.hasta;
  if (horario.aula !== "") {
    texto = texto + " · " + horario.aula;
  }
  return texto;
}

// ----- Mostrar -----

function mostrarCursada(materia) {
  // Estado y nota final
  selectEstado.value = materia.estado;
  const tieneNotaFinal = materia.estado === "promocionada" || materia.estado === "aprobada";
  campoNotaFinal.hidden = !tieneNotaFinal;
  if (materia.notaFinal === null) {
    inputNotaFinal.value = "";
  } else {
    inputNotaFinal.value = materia.notaFinal;
  }

  // Asistencia: solo tiene sentido mientras se cursa
  bloqueAsistencia.hidden = materia.estado !== "cursando";
  cantidadFaltas.textContent = materia.faltas;
  if (materia.maxFaltas === null) {
    inputMaxFaltas.value = "";
  } else {
    inputMaxFaltas.value = materia.maxFaltas;
  }

  const restantes = faltasRestantes(materia);
  estadoFaltas.className = "estado-faltas";
  if (restantes === null) {
    estadoFaltas.textContent = "Cargá el máximo para saber cuántas te quedan.";
  } else if (restantes < 0) {
    estadoFaltas.textContent = "Superaste el máximo de faltas.";
    estadoFaltas.classList.add("peligro-texto");
  } else if (restantes === 0) {
    estadoFaltas.textContent = "No te quedan faltas.";
    estadoFaltas.classList.add("peligro-texto");
  } else if (restantes === 1) {
    estadoFaltas.textContent = "Te queda 1 falta.";
    estadoFaltas.classList.add("alerta-texto");
  } else {
    estadoFaltas.textContent = "Te quedan " + restantes + " faltas.";
    if (restantes <= 2) {
      estadoFaltas.classList.add("alerta-texto");
    }
  }

  mostrarHorarios(materia);
}

function mostrarHorarios(materia) {
  listaHorarios.innerHTML = "";
  actualizarPlegable("horario", formHorario, btnPlegarHorario, materia.horarios.length > 0);

  if (materia.horarios.length === 0) {
    listaHorarios.innerHTML = "<li class='texto-vacio'>Todavía no cargaste horarios.</li>";
    return;
  }

  materia.horarios.sort(function (a, b) {
    if (a.dia !== b.dia) {
      return ordenDia(a.dia) - ordenDia(b.dia);
    }
    if (a.desde < b.desde) {
      return -1;
    } else if (a.desde > b.desde) {
      return 1;
    }
    return 0;
  });

  for (let i = 0; i < materia.horarios.length; i++) {
    const horario = materia.horarios[i];
    const li = document.createElement("li");

    const texto = document.createElement("span");
    texto.textContent = "🕒 " + textoHorario(horario);

    li.appendChild(texto);
    li.appendChild(crearBotonBorrar(function () {
      materia.horarios.splice(i, 1);
      guardarDatos();
      mostrarTodo();
    }));
    listaHorarios.appendChild(li);
  }
}

function llenarOpciones() {
  selectEstado.innerHTML = "";
  for (let i = 0; i < ESTADOS.length; i++) {
    const opcion = document.createElement("option");
    opcion.value = ESTADOS[i].valor;
    opcion.textContent = ESTADOS[i].nombre;
    selectEstado.appendChild(opcion);
  }

  horarioDia.innerHTML = "";
  for (let i = 0; i < DIAS.length; i++) {
    const opcion = document.createElement("option");
    opcion.value = String(DIAS[i].valor);
    opcion.textContent = DIAS[i].nombre;
    horarioDia.appendChild(opcion);
  }
}

// ----- Eventos -----

selectEstado.addEventListener("change", function () {
  const materia = buscarMateria(materiaSeleccionadaId);
  if (materia === null) {
    return;
  }
  materia.estado = selectEstado.value;
  // Si pasó a "Aprobadas", se abre esa sección para que se siga viendo en la lista
  if (estaAprobada(materia)) {
    seccionAprobadas.open = true;
  }
  guardarDatos();
  mostrarTodo();
});

inputNotaFinal.addEventListener("change", function () {
  const materia = buscarMateria(materiaSeleccionadaId);
  if (materia === null) {
    return;
  }
  if (inputNotaFinal.value === "") {
    materia.notaFinal = null;
  } else {
    const valor = Number(inputNotaFinal.value);
    if (isNaN(valor) || valor < 0 || valor > 10) {
      alert("La nota tiene que ser un número entre 0 y 10.");
      mostrarDetalle();
      return;
    }
    materia.notaFinal = valor;
  }
  guardarDatos();
  mostrarTodo();
});

btnMasFalta.addEventListener("click", function () {
  const materia = buscarMateria(materiaSeleccionadaId);
  if (materia === null) {
    return;
  }
  materia.faltas = materia.faltas + 1;
  guardarDatos();
  mostrarTodo();
});

btnMenosFalta.addEventListener("click", function () {
  const materia = buscarMateria(materiaSeleccionadaId);
  if (materia === null || materia.faltas === 0) {
    return;
  }
  materia.faltas = materia.faltas - 1;
  guardarDatos();
  mostrarTodo();
});

inputMaxFaltas.addEventListener("change", function () {
  const materia = buscarMateria(materiaSeleccionadaId);
  if (materia === null) {
    return;
  }
  if (inputMaxFaltas.value === "") {
    materia.maxFaltas = null;
  } else {
    const valor = Math.floor(Number(inputMaxFaltas.value));
    if (isNaN(valor) || valor < 0) {
      alert("El máximo de faltas tiene que ser un número igual o mayor a 0.");
      mostrarDetalle();
      return;
    }
    materia.maxFaltas = valor;
  }
  guardarDatos();
  mostrarTodo();
});

prepararPlegable("horario", formHorario, btnPlegarHorario);

formHorario.addEventListener("submit", function (evento) {
  evento.preventDefault();
  const materia = buscarMateria(materiaSeleccionadaId);
  if (materia === null) {
    return;
  }
  if (horarioHasta.value <= horarioDesde.value) {
    alert("La hora de fin tiene que ser después de la de inicio.");
    return;
  }
  materia.horarios.push({
    id: generarId(),
    dia: Number(horarioDia.value),
    desde: horarioDesde.value,
    hasta: horarioHasta.value,
    aula: horarioAula.value.trim()
  });
  guardarDatos();
  // Deja elegido el mismo día por si la materia tiene otra clase ese día
  const diaElegido = horarioDia.value;
  formHorario.reset();
  horarioDia.value = diaElegido;
  formulariosAbiertos.horario = false;
  mostrarTodo();
});

llenarOpciones();
