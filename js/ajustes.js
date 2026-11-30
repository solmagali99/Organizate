// ============================================
// AJUSTES: tema, hora de los recordatorios y ayuda
// ============================================

const btnAjustes = document.getElementById("btn-ajustes");
const modalAjustes = document.getElementById("modal-ajustes");
const ajustesCerrar = document.getElementById("ajustes-cerrar");
const selectHoraAviso = document.getElementById("select-hora-aviso");
const btnComoSeUsa = document.getElementById("btn-como-se-usa");
const btnSugerencia = document.getElementById("btn-sugerencia");

function abrirAjustes() {
  // Se descargan todas las letras para que las vistas previas se vean bien
  cargarTodasLasFuentes();
  mostrarListaTemas(listaTemas);
  selectHoraAviso.value = String(horaAviso());
  modalAjustes.hidden = false;
}

function cerrarAjustes() {
  modalAjustes.hidden = true;
}

// Opciones de 6:00 a 22:00 (así nunca suena de madrugada)
function llenarHorasDeAviso() {
  selectHoraAviso.innerHTML = "";
  for (let hora = 6; hora <= 22; hora++) {
    const opcion = document.createElement("option");
    opcion.value = String(hora);
    opcion.textContent = dosDigitos(hora) + ":00";
    selectHoraAviso.appendChild(opcion);
  }
  selectHoraAviso.value = String(horaAviso());
}

// Botón de sugerencias: solo aparece si cargaste tu email en config.js
function prepararBotonSugerencia() {
  if (typeof EMAIL_SUGERENCIAS === "undefined" || EMAIL_SUGERENCIAS === "") {
    btnSugerencia.hidden = true;
    return;
  }
  btnSugerencia.hidden = false;
  btnSugerencia.href = "mailto:" + EMAIL_SUGERENCIAS +
    "?subject=" + encodeURIComponent("Sugerencia para OrganizaTe");
}

// ----- Eventos -----

btnAjustes.addEventListener("click", abrirAjustes);
ajustesCerrar.addEventListener("click", cerrarAjustes);

modalAjustes.addEventListener("click", function (evento) {
  if (evento.target === modalAjustes) {
    cerrarAjustes();
  }
});

selectHoraAviso.addEventListener("change", function () {
  cambiarHoraAviso(Number(selectHoraAviso.value), "usuario");
});

btnComoSeUsa.addEventListener("click", function () {
  cerrarAjustes();
  abrirTutorial();
});

llenarHorasDeAviso();
prepararBotonSugerencia();
