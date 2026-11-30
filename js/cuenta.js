// ============================================
// CUENTA: iniciar sesión con Google, cerrar sesión y borrar la cuenta
// ============================================

const btnCuenta = document.getElementById("btn-cuenta");
const estadoSync = document.getElementById("estado-sync");

const modalCuenta = document.getElementById("modal-cuenta");
const cuentaCerrar = document.getElementById("cuenta-cerrar");

const cuentaFormulario = document.getElementById("cuenta-formulario");
const cuentaGoogle = document.getElementById("cuenta-google");
const cuentaMensaje = document.getElementById("cuenta-mensaje");

const cuentaSesion = document.getElementById("cuenta-sesion");
const cuentaEmailActual = document.getElementById("cuenta-email-actual");
const cuentaEstado = document.getElementById("cuenta-estado");
const cuentaSincronizar = document.getElementById("cuenta-sincronizar");
const cuentaSalir = document.getElementById("cuenta-salir");
const cuentaBorrar = document.getElementById("cuenta-borrar");

// ----- Pantalla -----

function mostrarBotonCuenta() {
  btnCuenta.hidden = false;
}

function actualizarPantallaCuenta() {
  if (usuarioActual === null) {
    btnCuenta.textContent = "👤 Iniciar sesión";
    estadoSync.hidden = true;
    estadoSync.textContent = "";
    cuentaFormulario.hidden = false;
    cuentaSesion.hidden = true;
  } else {
    btnCuenta.textContent = "👤 Mi cuenta";
    estadoSync.hidden = false;
    cuentaEmailActual.textContent = usuarioActual.email;
    cuentaFormulario.hidden = true;
    cuentaSesion.hidden = false;
  }
}

function actualizarEstadoEnPantalla(texto) {
  estadoSync.textContent = texto;
  cuentaEstado.textContent = texto;
  if (usuarioActual === null) {
    estadoSync.hidden = true;
  }
}

function mostrarMensaje(texto) {
  cuentaMensaje.textContent = texto;
  cuentaMensaje.hidden = texto === "";
}

function abrirModalCuenta() {
  mostrarMensaje("");
  cuentaGoogle.disabled = false;
  actualizarPantallaCuenta();
  modalCuenta.hidden = false;
}

function cerrarModalCuenta() {
  modalCuenta.hidden = true;
}

// La dirección de la app, para que Google vuelva acá después de iniciar sesión
function urlDeLaApp() {
  return window.location.origin + window.location.pathname;
}

// Pasa los errores de Supabase (en inglés) a mensajes claros
function traducirError(error) {
  const texto = (error.message || "").toLowerCase();
  if (texto.includes("provider is not enabled") || texto.includes("unsupported provider")) {
    return "El inicio de sesión con Google todavía no está activado.";
  }
  if (texto.includes("failed to fetch") || texto.includes("network")) {
    return "No hay conexión a internet.";
  }
  return "Ocurrió un error: " + error.message;
}

// ----- Acciones -----

// El navegador va a la página de Google y, cuando la persona acepta,
// vuelve a la app con la sesión iniciada. Devuelve el mensaje de error, o "" si salió bien.
async function ingresarConGoogle() {
  if (clienteSupabase === null) {
    return "Para iniciar sesión se necesita conexión a internet.";
  }
  try {
    const respuesta = await clienteSupabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: urlDeLaApp() }
    });
    if (respuesta.error) {
      return traducirError(respuesta.error);
    }
    return "";
  } catch (error) {
    return traducirError(error);
  }
}

async function cerrarSesion() {
  // Antes de salir, se intenta subir lo que falte
  if (localStorage.getItem(CLAVE_PENDIENTE) === "1" || hayArchivosPendientes()) {
    await subirDatos();
    if (localStorage.getItem(CLAVE_PENDIENTE) === "1" || hayArchivosPendientes()) {
      const seguro = confirm("Hay cambios que todavía no se subieron a la nube (¿estás sin internet?). Si cerrás sesión ahora se pierden. ¿Cerrar sesión igual?");
      if (!seguro) {
        return;
      }
    }
  }

  await clienteSupabase.auth.signOut();
  usuarioActual = null;
  sincronizadoPara = null;
  // Los datos quedan guardados en la nube; del dispositivo se borran
  await limpiarDatosLocales();
  actualizarPantallaCuenta();
  cerrarModalCuenta();
}

async function borrarCuenta() {
  const seguro = confirm("¿Seguro que querés borrar tu cuenta?\n\nSe borran tu cuenta y TODOS tus datos (materias, exámenes, notas y archivos), en la nube y en este dispositivo. No se puede deshacer.");
  if (!seguro) {
    return;
  }

  cuentaBorrar.disabled = true;
  try {
    // 1. Borrar los archivos de la nube (de a 100)
    while (true) {
      const lista = await clienteSupabase.storage.from(BUCKET).list(usuarioActual.id, { limit: 100 });
      if (lista.error) {
        throw lista.error;
      }
      if (lista.data.length === 0) {
        break;
      }
      const rutas = [];
      for (let i = 0; i < lista.data.length; i++) {
        rutas.push(usuarioActual.id + "/" + lista.data[i].name);
      }
      const borrado = await clienteSupabase.storage.from(BUCKET).remove(rutas);
      if (borrado.error) {
        throw borrado.error;
      }
    }

    // 2. Borrar la cuenta y sus datos (función creada en la base de datos)
    const respuesta = await clienteSupabase.rpc("borrar_mi_cuenta");
    if (respuesta.error) {
      throw respuesta.error;
    }

    await clienteSupabase.auth.signOut({ scope: "local" });
    usuarioActual = null;
    sincronizadoPara = null;
    await limpiarDatosLocales();
    actualizarPantallaCuenta();
    cerrarModalCuenta();
    alert("Tu cuenta y tus datos se borraron.");
  } catch (error) {
    console.error(error);
    alert("No se pudo borrar la cuenta. " + traducirError(error));
  }
  cuentaBorrar.disabled = false;
}

// ----- Eventos -----

btnCuenta.addEventListener("click", abrirModalCuenta);
cuentaCerrar.addEventListener("click", cerrarModalCuenta);

modalCuenta.addEventListener("click", function (evento) {
  if (evento.target === modalCuenta) {
    cerrarModalCuenta();
  }
});

cuentaGoogle.addEventListener("click", async function () {
  cuentaGoogle.disabled = true;
  mostrarMensaje("");
  const error = await ingresarConGoogle();
  if (error !== "") {
    mostrarMensaje(error);
    cuentaGoogle.disabled = false;
  }
});

cuentaSincronizar.addEventListener("click", traerCambiosDeLaNube);
cuentaSalir.addEventListener("click", cerrarSesion);
cuentaBorrar.addEventListener("click", borrarCuenta);
