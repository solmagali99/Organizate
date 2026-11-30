// ============================================
// BIENVENIDA: aparece solo la primera vez, en 4 pasos (todos opcionales)
// 1. Iniciar sesión  2. Elegir tema  3. Instalar la app  4. Cómo se usa
// ============================================

const CLAVE_BIENVENIDA = "organizate-bienvenida";      // "lista" cuando ya se vio
const CLAVE_PASO_PENDIENTE = "organizate-bienvenida-paso"; // paso al que volver después de Google

const bienvenida = document.getElementById("bienvenida");
const bienvenidaProgreso = document.getElementById("bienvenida-progreso");
const pasosBienvenida = document.querySelectorAll("#bienvenida .paso");
const botonesSiguiente = document.querySelectorAll("#bienvenida .bienvenida-siguiente");
const bienvenidaGoogle = document.getElementById("bienvenida-google");
const bienvenidaTemas = document.getElementById("bienvenida-temas");
const bienvenidaInstalar = document.getElementById("bienvenida-instalar");
const bienvenidaInstalarAyuda = document.getElementById("bienvenida-instalar-ayuda");
const bienvenidaAvisos = document.getElementById("bienvenida-avisos");
const bienvenidaTerminar = document.getElementById("bienvenida-terminar");
const bienvenidaSaltar = document.getElementById("bienvenida-saltar");

let pasoActual = 1;
let soloTutorial = false; // true cuando se abre desde "❓ Cómo se usa"

// ¿Ya está instalada? (abierta como app, no en una pestaña del navegador)
function appYaInstalada() {
  return window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true ||
    esAppAndroid();
}

function esIphone() {
  return /iPhone|iPad|iPod/.test(navigator.userAgent);
}

function mostrarPaso(numero) {
  pasoActual = numero;

  for (let i = 0; i < pasosBienvenida.length; i++) {
    pasosBienvenida[i].hidden = Number(pasosBienvenida[i].dataset.paso) !== numero;
  }

  // Puntitos de progreso
  const puntos = bienvenidaProgreso.children;
  for (let i = 0; i < puntos.length; i++) {
    puntos[i].classList.toggle("activo", i < numero);
  }
  bienvenidaProgreso.hidden = soloTutorial;
  bienvenidaSaltar.hidden = soloTutorial;

  if (numero === 1) {
    // Sin conexión a Supabase no se puede iniciar sesión
    bienvenidaGoogle.hidden = clienteSupabase === null;
    bienvenidaGoogle.disabled = false;
  } else if (numero === 2) {
    cargarTodasLasFuentes();
    mostrarListaTemas(bienvenidaTemas);
  } else if (numero === 3) {
    prepararPasoInstalar();
  } else if (numero === 4) {
    bienvenidaAvisos.hidden = !(notificacionesWebDisponibles() && Notification.permission === "default");
    if (soloTutorial) {
      bienvenidaTerminar.textContent = "Entendido";
    } else {
      bienvenidaTerminar.textContent = "¡Empezar!";
    }
  }

  // El foco va al título del paso (ayuda a quien usa teclado o lector de pantalla)
  const titulo = document.querySelector('#bienvenida .paso[data-paso="' + numero + '"] h2');
  if (titulo !== null) {
    titulo.tabIndex = -1;
    titulo.focus();
  }
}

function siguientePaso() {
  let siguiente = pasoActual + 1;
  // Si ya está instalada, no tiene sentido el paso de instalar
  if (siguiente === 3 && appYaInstalada()) {
    siguiente = 4;
  }
  if (siguiente > 4) {
    terminarBienvenida();
  } else {
    mostrarPaso(siguiente);
  }
}

function prepararPasoInstalar() {
  if (eventoInstalacion !== null) {
    // El navegador permite instalarla con un botón
    bienvenidaInstalar.hidden = false;
    bienvenidaInstalarAyuda.textContent = "";
  } else if (esIphone()) {
    bienvenidaInstalar.hidden = true;
    bienvenidaInstalarAyuda.textContent = "En iPhone: abrila con Safari, tocá el botón Compartir (el cuadrado con la flecha hacia arriba) y elegí “Agregar a inicio”.";
  } else {
    bienvenidaInstalar.hidden = true;
    bienvenidaInstalarAyuda.textContent = "Abrí el menú ⋮ del navegador y elegí “Instalar app” o “Agregar a la pantalla principal”.";
  }
}

function terminarBienvenida() {
  localStorage.setItem(CLAVE_BIENVENIDA, "lista");
  localStorage.removeItem(CLAVE_PASO_PENDIENTE);
  bienvenida.hidden = true;
  soloTutorial = false;
}

// Se abre desde ⚙️ Ajustes → ❓ Cómo se usa
function abrirTutorial() {
  soloTutorial = true;
  bienvenida.hidden = false;
  mostrarPaso(4);
}

// Se llama al abrir la app
function iniciarBienvenida() {
  if (localStorage.getItem(CLAVE_BIENVENIDA) === "lista") {
    return;
  }
  // Si volvió de iniciar sesión con Google, sigue en el paso 2
  const pendiente = Number(localStorage.getItem(CLAVE_PASO_PENDIENTE));
  bienvenida.hidden = false;
  if (pendiente >= 2 && pendiente <= 4) {
    mostrarPaso(pendiente);
  } else {
    mostrarPaso(1);
  }
}

// ----- Eventos -----

for (let i = 0; i < botonesSiguiente.length; i++) {
  botonesSiguiente[i].addEventListener("click", siguientePaso);
}

bienvenidaGoogle.addEventListener("click", async function () {
  bienvenidaGoogle.disabled = true;
  // Se guarda el paso para seguir desde ahí cuando Google vuelva a la app
  localStorage.setItem(CLAVE_PASO_PENDIENTE, "2");
  const error = await ingresarConGoogle();
  if (error !== "") {
    localStorage.removeItem(CLAVE_PASO_PENDIENTE);
    bienvenidaGoogle.disabled = false;
    alert(error);
  }
});

bienvenidaInstalar.addEventListener("click", async function () {
  if (eventoInstalacion === null) {
    return;
  }
  eventoInstalacion.prompt();
  await eventoInstalacion.userChoice;
  eventoInstalacion = null;
  btnInstalar.hidden = true;
  siguientePaso();
});

bienvenidaAvisos.addEventListener("click", async function () {
  await activarRecordatorios();
  bienvenidaAvisos.hidden = true;
});

bienvenidaTerminar.addEventListener("click", terminarBienvenida);
bienvenidaSaltar.addEventListener("click", terminarBienvenida);

document.addEventListener("keydown", function (evento) {
  if (evento.key === "Escape" && !bienvenida.hidden && soloTutorial) {
    terminarBienvenida();
  }
});
