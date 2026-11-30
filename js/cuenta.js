// ============================================
// CUENTA: registrarse, iniciar sesión, recuperar contraseña,
// cerrar sesión y borrar la cuenta
// ============================================

const btnCuenta = document.getElementById("btn-cuenta");
const estadoSync = document.getElementById("estado-sync");

const modalCuenta = document.getElementById("modal-cuenta");
const cuentaCerrar = document.getElementById("cuenta-cerrar");

const cuentaFormulario = document.getElementById("cuenta-formulario");
const cuentaTitulo = document.getElementById("cuenta-titulo");
const cuentaExplicacion = document.getElementById("cuenta-explicacion");
const cuentaConGoogle = document.getElementById("cuenta-con-google");
const cuentaGoogle = document.getElementById("cuenta-google");
const formCuenta = document.getElementById("form-cuenta");
const cuentaEmail = document.getElementById("cuenta-email");
const cuentaContrasena = document.getElementById("cuenta-contrasena");
const cuentaEnviar = document.getElementById("cuenta-enviar");
const cuentaMensaje = document.getElementById("cuenta-mensaje");
const cuentaCambiarModo = document.getElementById("cuenta-cambiar-modo");
const cuentaOlvide = document.getElementById("cuenta-olvide");

const cuentaSesion = document.getElementById("cuenta-sesion");
const cuentaEmailActual = document.getElementById("cuenta-email-actual");
const cuentaEstado = document.getElementById("cuenta-estado");
const cuentaSincronizar = document.getElementById("cuenta-sincronizar");
const cuentaSalir = document.getElementById("cuenta-salir");
const cuentaBorrar = document.getElementById("cuenta-borrar");

// "ingresar", "registro", "recuperar" o "nueva" (nueva contraseña)
let modoCuenta = "ingresar";

// ----- Pantalla -----

function mostrarBotonCuenta() {
  btnCuenta.hidden = false;
}

function actualizarPantallaCuenta() {
  if (usuarioActual === null) {
    btnCuenta.textContent = "👤 Iniciar sesión";
    estadoSync.hidden = true;
    estadoSync.textContent = "";
  } else {
    btnCuenta.textContent = "👤 Mi cuenta";
    estadoSync.hidden = false;
    cuentaEmailActual.textContent = usuarioActual.email;
  }

  // Si el modal está abierto, se actualiza lo que muestra
  if (!modalCuenta.hidden && modoCuenta !== "nueva") {
    mostrarContenidoModal();
  }
}

function actualizarEstadoEnPantalla(texto) {
  estadoSync.textContent = texto;
  cuentaEstado.textContent = texto;
  if (usuarioActual === null) {
    estadoSync.hidden = true;
  }
}

function mostrarMensaje(texto, esError) {
  cuentaMensaje.textContent = texto;
  cuentaMensaje.hidden = texto === "";
  cuentaMensaje.classList.toggle("error", esError === true);
}

function abrirModalCuenta(modo) {
  modoCuenta = modo;
  mostrarMensaje("", false);
  formCuenta.reset();
  mostrarContenidoModal();
  modalCuenta.hidden = false;
}

function cerrarModalCuenta() {
  modalCuenta.hidden = true;
}

function mostrarContenidoModal() {
  // Con sesión iniciada (salvo cuando se está poniendo una contraseña nueva)
  if (usuarioActual !== null && modoCuenta !== "nueva") {
    cuentaFormulario.hidden = true;
    cuentaSesion.hidden = false;
    return;
  }

  cuentaFormulario.hidden = false;
  cuentaSesion.hidden = true;

  // El botón de Google solo aparece al ingresar o registrarse
  cuentaConGoogle.hidden = modoCuenta !== "ingresar" && modoCuenta !== "registro";
  cuentaGoogle.disabled = false;

  cuentaEmail.hidden = modoCuenta === "nueva";
  cuentaEmail.required = modoCuenta !== "nueva";
  cuentaContrasena.hidden = modoCuenta === "recuperar";
  cuentaContrasena.required = modoCuenta !== "recuperar";
  cuentaCambiarModo.hidden = modoCuenta === "nueva";
  cuentaOlvide.hidden = modoCuenta !== "ingresar";

  if (modoCuenta === "ingresar") {
    cuentaTitulo.textContent = "Iniciar sesión";
    cuentaExplicacion.textContent = "Con una cuenta, tus materias, exámenes, notas y archivos se guardan en la nube y los ves en todos tus dispositivos.";
    cuentaContrasena.placeholder = "Contraseña";
    cuentaContrasena.autocomplete = "current-password";
    cuentaEnviar.textContent = "Ingresar";
    cuentaCambiarModo.textContent = "¿No tenés cuenta? Registrate";
  } else if (modoCuenta === "registro") {
    cuentaTitulo.textContent = "Crear cuenta";
    cuentaExplicacion.textContent = "Lo que ya cargaste en este dispositivo se sube a tu cuenta.";
    cuentaContrasena.placeholder = "Contraseña (mínimo 6 caracteres)";
    cuentaContrasena.autocomplete = "new-password";
    cuentaEnviar.textContent = "Crear cuenta";
    cuentaCambiarModo.textContent = "¿Ya tenés cuenta? Iniciá sesión";
  } else if (modoCuenta === "recuperar") {
    cuentaTitulo.textContent = "Recuperar contraseña";
    cuentaExplicacion.textContent = "Te mandamos un mail con un enlace para elegir una contraseña nueva.";
    cuentaEnviar.textContent = "Enviar mail";
    cuentaCambiarModo.textContent = "Volver a iniciar sesión";
  } else {
    cuentaTitulo.textContent = "Contraseña nueva";
    cuentaExplicacion.textContent = "Escribí la contraseña nueva para tu cuenta.";
    cuentaContrasena.placeholder = "Contraseña nueva (mínimo 6 caracteres)";
    cuentaContrasena.autocomplete = "new-password";
    cuentaEnviar.textContent = "Guardar contraseña";
  }
}

// La dirección de la app, para que los mails de Supabase vuelvan acá
function urlDeLaApp() {
  return window.location.origin + window.location.pathname;
}

// Pasa los errores de Supabase (en inglés) a mensajes claros
function traducirError(error) {
  const codigo = error.code || "";
  const texto = (error.message || "").toLowerCase();

  if (codigo === "invalid_credentials" || texto.includes("invalid login")) {
    return "Email o contraseña incorrectos.";
  }
  if (codigo === "email_not_confirmed" || texto.includes("not confirmed")) {
    return "Todavía no confirmaste tu email. Revisá tu correo (también en spam).";
  }
  if (codigo === "user_already_exists" || texto.includes("already registered")) {
    return "Ya existe una cuenta con ese email. Iniciá sesión.";
  }
  if (codigo === "weak_password" || texto.includes("password should")) {
    return "La contraseña es muy débil: usá al menos 6 caracteres.";
  }
  if (codigo === "email_address_invalid" || texto.includes("invalid format")) {
    return "Ese email no es válido.";
  }
  if (codigo === "email_address_not_authorized" || texto.includes("not authorized")) {
    return "Por ahora la app no puede enviar mails a esa dirección.";
  }
  if (texto.includes("provider is not enabled") || texto.includes("unsupported provider")) {
    return "El inicio de sesión con Google todavía no está activado.";
  }
  if (codigo === "over_email_send_rate_limit" || texto.includes("rate limit")) {
    return "Se mandaron demasiados mails. Esperá unos minutos y probá de nuevo.";
  }
  if (texto.includes("failed to fetch") || texto.includes("network")) {
    return "No hay conexión a internet.";
  }
  return "Ocurrió un error: " + error.message;
}

// ----- Acciones -----

// Inicia sesión con Google: el navegador va a la página de Google
// y, cuando la persona acepta, vuelve a la app con la sesión iniciada
async function ingresarConGoogle() {
  cuentaGoogle.disabled = true;
  mostrarMensaje("", false);
  try {
    const respuesta = await clienteSupabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: urlDeLaApp() }
    });
    if (respuesta.error) {
      mostrarMensaje(traducirError(respuesta.error), true);
      cuentaGoogle.disabled = false;
    }
  } catch (error) {
    mostrarMensaje(traducirError(error), true);
    cuentaGoogle.disabled = false;
  }
}

async function enviarFormularioCuenta() {
  const email = cuentaEmail.value.trim();
  const contrasena = cuentaContrasena.value;
  cuentaEnviar.disabled = true;
  mostrarMensaje("", false);

  try {
    if (modoCuenta === "ingresar") {
      const respuesta = await clienteSupabase.auth.signInWithPassword({ email: email, password: contrasena });
      if (respuesta.error) {
        mostrarMensaje(traducirError(respuesta.error), true);
      } else {
        cerrarModalCuenta();
      }
    } else if (modoCuenta === "registro") {
      const respuesta = await clienteSupabase.auth.signUp({
        email: email,
        password: contrasena,
        options: { emailRedirectTo: urlDeLaApp() }
      });
      if (respuesta.error) {
        mostrarMensaje(traducirError(respuesta.error), true);
      } else if (respuesta.data.session) {
        // Cuenta creada y sesión iniciada
        cerrarModalCuenta();
      } else if (respuesta.data.user && respuesta.data.user.identities && respuesta.data.user.identities.length === 0) {
        mostrarMensaje("Ya existe una cuenta con ese email. Iniciá sesión.", true);
      } else {
        // Hay que confirmar el email
        mostrarMensaje("¡Listo! Te mandamos un mail a " + email + ". Abrí el enlace para confirmar tu cuenta y después iniciá sesión.", false);
        modoCuenta = "ingresar";
        mostrarContenidoModal();
      }
    } else if (modoCuenta === "recuperar") {
      const respuesta = await clienteSupabase.auth.resetPasswordForEmail(email, { redirectTo: urlDeLaApp() });
      if (respuesta.error) {
        mostrarMensaje(traducirError(respuesta.error), true);
      } else {
        mostrarMensaje("Si hay una cuenta con ese email, te va a llegar un mail para elegir una contraseña nueva.", false);
      }
    } else {
      const respuesta = await clienteSupabase.auth.updateUser({ password: contrasena });
      if (respuesta.error) {
        mostrarMensaje(traducirError(respuesta.error), true);
      } else {
        modoCuenta = "ingresar";
        cerrarModalCuenta();
        alert("¡Contraseña cambiada!");
      }
    }
  } catch (error) {
    mostrarMensaje(traducirError(error), true);
  }

  cuentaEnviar.disabled = false;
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

btnCuenta.addEventListener("click", function () {
  abrirModalCuenta("ingresar");
});

cuentaCerrar.addEventListener("click", cerrarModalCuenta);

modalCuenta.addEventListener("click", function (evento) {
  if (evento.target === modalCuenta) {
    cerrarModalCuenta();
  }
});

cuentaGoogle.addEventListener("click", ingresarConGoogle);

formCuenta.addEventListener("submit", function (evento) {
  evento.preventDefault();
  enviarFormularioCuenta();
});

cuentaCambiarModo.addEventListener("click", function () {
  if (modoCuenta === "ingresar") {
    modoCuenta = "registro";
  } else {
    modoCuenta = "ingresar";
  }
  mostrarMensaje("", false);
  mostrarContenidoModal();
});

cuentaOlvide.addEventListener("click", function () {
  modoCuenta = "recuperar";
  mostrarMensaje("", false);
  mostrarContenidoModal();
});

cuentaSincronizar.addEventListener("click", traerCambiosDeLaNube);
cuentaSalir.addEventListener("click", cerrarSesion);
cuentaBorrar.addEventListener("click", borrarCuenta);
