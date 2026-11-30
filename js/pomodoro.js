// ============================================
// POMODORO: temporizador de estudio y descanso
// ============================================

const pomoTiempo = document.getElementById("pomo-tiempo");
const pomoReloj = document.getElementById("pomo-reloj");
const pomoModoEstudio = document.getElementById("pomo-modo-estudio");
const pomoModoDescanso = document.getElementById("pomo-modo-descanso");
const pomoIniciar = document.getElementById("pomo-iniciar");
const pomoReiniciar = document.getElementById("pomo-reiniciar");
const pomoSaltar = document.getElementById("pomo-saltar");
const pomoMinEstudio = document.getElementById("pomo-min-estudio");
const pomoMinDescanso = document.getElementById("pomo-min-descanso");
const pomoContador = document.getElementById("pomo-contador");
const pomoMateria = document.getElementById("pomo-materia");
const pomoEstadisticas = document.getElementById("pomo-estadisticas");

const CLAVE_POMODORO = "organizate-pomodoro";

let pomoModo = "estudio";          // "estudio" o "descanso"
let pomoCorriendo = false;
let pomoRestanteMs = duracionModoMs("estudio");
let pomoFin = 0;                   // momento (en milisegundos) en que termina
let pomoIntervalo = null;
let contextoAudio = null;

// Minutos elegidos en los campos, pasados a milisegundos
function duracionModoMs(modo) {
  let minutos;
  if (modo === "estudio") {
    minutos = Number(pomoMinEstudio.value);
  } else {
    minutos = Number(pomoMinDescanso.value);
  }
  if (isNaN(minutos) || minutos < 1) {
    minutos = 1;
  }
  return minutos * 60 * 1000;
}

// 125000 ms → "02:05"
function formatearReloj(ms) {
  const totalSegundos = Math.ceil(ms / 1000);
  const minutos = Math.floor(totalSegundos / 60);
  const segundos = totalSegundos % 60;
  return dosDigitos(minutos) + ":" + dosDigitos(segundos);
}

// ----- Contador de pomodoros del día -----

function leerContador() {
  const texto = localStorage.getItem(CLAVE_POMODORO);
  if (texto === null) {
    return 0;
  }
  const datos = JSON.parse(texto);
  if (datos.fecha !== fechaHoyTexto()) {
    return 0;
  }
  return datos.cantidad;
}

function sumarPomodoro() {
  const cantidad = leerContador() + 1;
  localStorage.setItem(CLAVE_POMODORO, JSON.stringify({ fecha: fechaHoyTexto(), cantidad: cantidad }));
}

// ----- Mostrar -----

function mostrarPomodoro() {
  pomoTiempo.textContent = formatearReloj(pomoRestanteMs);

  // El círculo se va llenando: de 0 a 360 grados
  const progreso = 1 - pomoRestanteMs / duracionModoMs(pomoModo);
  pomoReloj.style.setProperty("--progreso", (progreso * 360) + "deg");
  pomoReloj.classList.toggle("descanso", pomoModo === "descanso");

  pomoModoEstudio.classList.toggle("activo", pomoModo === "estudio");
  pomoModoDescanso.classList.toggle("activo", pomoModo === "descanso");

  if (pomoCorriendo) {
    pomoIniciar.textContent = "⏸ Pausar";
    document.title = formatearReloj(pomoRestanteMs) + " · OrganizaTe";
  } else {
    pomoIniciar.textContent = "▶ Iniciar";
    document.title = "OrganizaTe";
  }

  const cantidad = leerContador();
  pomoContador.textContent = "🍅 Pomodoros completados hoy: " + cantidad;
}

// ----- Funcionamiento -----

function iniciarOPausar() {
  if (pomoCorriendo) {
    pomoRestanteMs = pomoFin - Date.now();
    clearInterval(pomoIntervalo);
    pomoCorriendo = false;
  } else {
    prepararSonido();
    pomoFin = Date.now() + pomoRestanteMs;
    pomoIntervalo = setInterval(tickPomodoro, 250);
    pomoCorriendo = true;
  }
  mostrarPomodoro();
}

// Se ejecuta 4 veces por segundo mientras corre
function tickPomodoro() {
  pomoRestanteMs = pomoFin - Date.now();
  if (pomoRestanteMs <= 0) {
    terminarFase(true);
  } else {
    mostrarPomodoro();
  }
}

// Pasa de estudio a descanso o al revés.
// "completa" es true si terminó el tiempo, y false si se tocó "Saltar"
function terminarFase(completa) {
  clearInterval(pomoIntervalo);
  pomoCorriendo = false;

  if (pomoModo === "estudio") {
    if (completa) {
      sumarPomodoro();
      registrarEstudio(pomoMateria.value, Number(pomoMinEstudio.value));
      sonar();
      avisarAhora("¡Terminó el tiempo de estudio! 🍅", "Tomate un descanso de " + pomoMinDescanso.value + " minutos.");
    }
    pomoModo = "descanso";
  } else {
    if (completa) {
      sonar();
      avisarAhora("¡Se terminó el descanso!", "Volvé a estudiar 💪");
    }
    pomoModo = "estudio";
  }

  pomoRestanteMs = duracionModoMs(pomoModo);
  mostrarPomodoro();
}

function cambiarModo(modo) {
  if (pomoCorriendo) {
    return;
  }
  pomoModo = modo;
  pomoRestanteMs = duracionModoMs(modo);
  mostrarPomodoro();
}

// ----- Estadísticas: minutos estudiados por materia -----

// Llena el desplegable "¿Qué estás estudiando?" con las materias que se cursan
function actualizarMateriasPomodoro() {
  const elegida = pomoMateria.value;
  pomoMateria.innerHTML = "";

  const ninguna = document.createElement("option");
  ninguna.value = "";
  ninguna.textContent = "Sin elegir materia";
  pomoMateria.appendChild(ninguna);

  for (let i = 0; i < materias.length; i++) {
    const opcion = document.createElement("option");
    opcion.value = materias[i].id;
    opcion.textContent = materias[i].nombre;
    pomoMateria.appendChild(opcion);
  }

  pomoMateria.value = elegida;
  if (pomoMateria.value !== elegida) {
    pomoMateria.value = "";
  }
  mostrarEstadisticas();
}

// Suma minutos a la materia, en el día de hoy (se guarda junto con la materia y se sincroniza)
function registrarEstudio(materiaId, minutos) {
  const materia = buscarMateria(materiaId);
  if (materia === null || isNaN(minutos) || minutos <= 0) {
    return;
  }
  const hoy = fechaHoyTexto();
  if (materia.estudio[hoy] === undefined) {
    materia.estudio[hoy] = 0;
  }
  materia.estudio[hoy] = materia.estudio[hoy] + minutos;
  guardarDatos();
  mostrarEstadisticas();
}

// Minutos de una materia en los últimos 7 días (hoy incluido)
function minutosUltimaSemana(materia) {
  const hoy = fechaDesdeTexto(fechaHoyTexto());
  let total = 0;
  for (let i = 0; i < 7; i++) {
    const dia = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - i);
    const clave = textoFecha(dia.getFullYear(), dia.getMonth(), dia.getDate());
    if (materia.estudio[clave] !== undefined) {
      total = total + materia.estudio[clave];
    }
  }
  return total;
}

// 95 → "1 h 35 min"
function formatearMinutos(minutos) {
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  if (horas === 0) {
    return resto + " min";
  }
  if (resto === 0) {
    return horas + " h";
  }
  return horas + " h " + resto + " min";
}

function mostrarEstadisticas() {
  pomoEstadisticas.innerHTML = "";

  const datos = [];
  let maximo = 0;
  for (let i = 0; i < materias.length; i++) {
    const minutos = minutosUltimaSemana(materias[i]);
    if (minutos > 0) {
      datos.push({ materia: materias[i], minutos: minutos });
      if (minutos > maximo) {
        maximo = minutos;
      }
    }
  }

  if (datos.length === 0) {
    pomoEstadisticas.innerHTML = "<li class='texto-vacio'>Elegí una materia antes de iniciar y acá vas a ver cuánto estudiaste cada una.</li>";
    return;
  }

  datos.sort(function (a, b) {
    return b.minutos - a.minutos;
  });

  for (let i = 0; i < datos.length; i++) {
    const li = document.createElement("li");

    const nombre = document.createElement("span");
    nombre.className = "estadistica-nombre";
    nombre.textContent = datos[i].materia.nombre;

    const barra = document.createElement("span");
    barra.className = "estadistica-barra";
    const relleno = document.createElement("span");
    relleno.style.width = Math.round((datos[i].minutos / maximo) * 100) + "%";
    relleno.style.background = datos[i].materia.color;
    barra.appendChild(relleno);

    const tiempo = document.createElement("span");
    tiempo.className = "estadistica-tiempo";
    tiempo.textContent = formatearMinutos(datos[i].minutos);

    li.appendChild(nombre);
    li.appendChild(barra);
    li.appendChild(tiempo);
    pomoEstadisticas.appendChild(li);
  }
}

// ----- Sonido (tres pitidos) -----

// El navegador solo deja reproducir sonido después de que la persona tocó algo,
// por eso se prepara al tocar "Iniciar"
function prepararSonido() {
  if (contextoAudio === null && window.AudioContext !== undefined) {
    contextoAudio = new AudioContext();
  }
}

function sonar() {
  if (contextoAudio === null) {
    return;
  }
  for (let i = 0; i < 3; i++) {
    const inicio = contextoAudio.currentTime + i * 0.35;
    const oscilador = contextoAudio.createOscillator();
    const volumen = contextoAudio.createGain();
    oscilador.frequency.value = 880;
    volumen.gain.setValueAtTime(0.2, inicio);
    volumen.gain.exponentialRampToValueAtTime(0.001, inicio + 0.25);
    oscilador.connect(volumen);
    volumen.connect(contextoAudio.destination);
    oscilador.start(inicio);
    oscilador.stop(inicio + 0.25);
  }
}

// ----- Eventos -----

pomoIniciar.addEventListener("click", iniciarOPausar);

pomoReiniciar.addEventListener("click", function () {
  clearInterval(pomoIntervalo);
  pomoCorriendo = false;
  pomoRestanteMs = duracionModoMs(pomoModo);
  mostrarPomodoro();
});

pomoSaltar.addEventListener("click", function () {
  terminarFase(false);
});

pomoModoEstudio.addEventListener("click", function () {
  cambiarModo("estudio");
});

pomoModoDescanso.addEventListener("click", function () {
  cambiarModo("descanso");
});

pomoMinEstudio.addEventListener("change", function () {
  if (!pomoCorriendo && pomoModo === "estudio") {
    pomoRestanteMs = duracionModoMs("estudio");
  }
  mostrarPomodoro();
});

pomoMinDescanso.addEventListener("change", function () {
  if (!pomoCorriendo && pomoModo === "descanso") {
    pomoRestanteMs = duracionModoMs("descanso");
  }
  mostrarPomodoro();
});
