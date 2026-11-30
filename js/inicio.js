// ============================================
// INICIO: pestañas, instalación (PWA) y arranque de la app
// ============================================

const pestanas = document.querySelectorAll(".pestana");
const vistas = document.querySelectorAll(".vista");
const btnInstalar = document.getElementById("btn-instalar");

// ----- Pestañas -----

function cambiarVista(idVista) {
  for (let i = 0; i < vistas.length; i++) {
    vistas[i].hidden = vistas[i].id !== idVista;
  }
  for (let i = 0; i < pestanas.length; i++) {
    pestanas[i].classList.toggle("activa", pestanas[i].dataset.vista === idVista);
  }
}

for (let i = 0; i < pestanas.length; i++) {
  pestanas[i].addEventListener("click", function () {
    cambiarVista(pestanas[i].dataset.vista);
  });
}

// ----- PWA: service worker -----

if ("serviceWorker" in navigator && !esAppAndroid()) {
  navigator.serviceWorker.register("service-worker.js").catch(function (error) {
    console.warn("No se pudo registrar el service worker", error);
  });
}

// ----- PWA: botón "Instalar app" -----

let eventoInstalacion = null;

// El navegador avisa cuando la app se puede instalar
window.addEventListener("beforeinstallprompt", function (evento) {
  evento.preventDefault();
  eventoInstalacion = evento;
  btnInstalar.hidden = false;
  // Si la bienvenida está en el paso "Instalá la app", aparece el botón
  if (!bienvenida.hidden && pasoActual === 3) {
    prepararPasoInstalar();
  }
});

btnInstalar.addEventListener("click", async function () {
  if (eventoInstalacion === null) {
    return;
  }
  eventoInstalacion.prompt();
  await eventoInstalacion.userChoice;
  eventoInstalacion = null;
  btnInstalar.hidden = true;
});

window.addEventListener("appinstalled", function () {
  btnInstalar.hidden = true;
});

// ----- Al volver a la app (por ejemplo, otro día) se actualiza todo -----

document.addEventListener("visibilitychange", function () {
  if (!document.hidden) {
    mostrarTodo();
    revisarRecordatoriosWeb();
    traerCambiosDeLaNube();
  }
});

// ----- Arranque -----

crearSelectorColores(coloresNueva, colorSugerido());
llenarOpcionesTipo(inputTipo, "examen");
mostrarTodo();
mostrarPomodoro();
revisarRecordatoriosWeb();
programarNotificacionesAndroid();
iniciarNube();
iniciarBienvenida();
