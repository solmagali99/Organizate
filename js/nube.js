// ============================================
// NUBE: guarda y trae los datos de Supabase
// - Los datos se guardan primero en el dispositivo (funciona sin internet)
// - Si hay sesión iniciada, se suben a la nube
// ============================================

const CLAVE_DUENO = "organizate-dueno";                         // id de la cuenta dueña de los datos de este dispositivo
const CLAVE_ACTUALIZADO = "organizate-actualizado";             // fecha del último cambio local
const CLAVE_PENDIENTE = "organizate-pendiente";                 // "1" si hay cambios sin subir
const CLAVE_ARCHIVOS_PENDIENTES = "organizate-archivos-pendientes"; // ids de archivos sin subir
const BUCKET = "archivos";                                      // carpeta de archivos en Supabase Storage

let clienteSupabase = crearClienteSupabase();
let usuarioActual = null;
let sincronizadoPara = null;
let temporizadorSubida = null;
let subiendo = false;

function crearClienteSupabase() {
  // Si no cargó la librería (por ejemplo, sin internet la primera vez) la app funciona sin cuenta
  if (window.supabase === undefined) {
    return null;
  }
  if (SUPABASE_URL === "" || SUPABASE_CLAVE === "") {
    return null;
  }
  return window.supabase.createClient(SUPABASE_URL, SUPABASE_CLAVE);
}

function rutaArchivo(id) {
  return usuarioActual.id + "/" + id;
}

function fechaEnMilisegundos(texto) {
  const valor = Date.parse(texto);
  if (isNaN(valor)) {
    return 0;
  }
  return valor;
}

// ----- Estado ("Sincronizado", "Guardando..." etc.) -----

function mostrarEstadoNube(estado) {
  let texto = "";
  if (estado === "sincronizado") {
    texto = "☁️ Sincronizado";
  } else if (estado === "subiendo") {
    texto = "⏳ Guardando...";
  } else if (estado === "pendiente") {
    texto = "📴 Sin conexión: se guarda al volver internet";
  } else if (estado === "error") {
    texto = "⚠️ No se pudo sincronizar";
  }
  actualizarEstadoEnPantalla(texto);
}

// ----- Archivos pendientes de subir -----

function leerArchivosPendientes() {
  const texto = localStorage.getItem(CLAVE_ARCHIVOS_PENDIENTES);
  if (texto === null) {
    return [];
  }
  return JSON.parse(texto);
}

function guardarArchivosPendientes(lista) {
  localStorage.setItem(CLAVE_ARCHIVOS_PENDIENTES, JSON.stringify(lista));
}

function agregarArchivoPendiente(id) {
  const lista = leerArchivosPendientes();
  if (!lista.includes(id)) {
    lista.push(id);
    guardarArchivosPendientes(lista);
  }
}

function quitarArchivoPendiente(id) {
  const lista = leerArchivosPendientes();
  const posicion = lista.indexOf(id);
  if (posicion !== -1) {
    lista.splice(posicion, 1);
    guardarArchivosPendientes(lista);
  }
}

function hayArchivosPendientes() {
  return leerArchivosPendientes().length > 0;
}

function marcarTodosLosArchivosPendientes() {
  for (let i = 0; i < materias.length; i++) {
    for (let j = 0; j < materias[i].archivos.length; j++) {
      agregarArchivoPendiente(materias[i].archivos[j].id);
    }
  }
}

// ----- Subir -----

// Se llama cada vez que se guardan datos. Espera 1,5 segundos por si
// hay más cambios seguidos, y después sube todo junto.
function programarSubida() {
  if (usuarioActual === null) {
    return;
  }
  localStorage.setItem(CLAVE_PENDIENTE, "1");
  mostrarEstadoNube("subiendo");
  clearTimeout(temporizadorSubida);
  temporizadorSubida = setTimeout(subirDatos, 1500);
}

// Sube las materias (y después los archivos pendientes). Devuelve true si salió bien.
async function subirDatos() {
  if (usuarioActual === null || clienteSupabase === null) {
    return false;
  }
  if (subiendo) {
    programarSubida();
    return false;
  }

  subiendo = true;
  mostrarEstadoNube("subiendo");
  const actualizado = localStorage.getItem(CLAVE_ACTUALIZADO) || new Date().toISOString();

  let error = null;
  try {
    const respuesta = await clienteSupabase.from("datos_usuario").upsert({
      user_id: usuarioActual.id,
      materias: materias,
      actualizado: actualizado
    });
    error = respuesta.error;
  } catch (excepcion) {
    error = excepcion;
  }
  subiendo = false;

  if (error) {
    console.warn("No se pudieron subir los datos", error);
    if (navigator.onLine) {
      mostrarEstadoNube("error");
    } else {
      mostrarEstadoNube("pendiente");
    }
    return false;
  }

  // Si mientras subía hubo otro cambio, queda pendiente para la próxima subida
  if (localStorage.getItem(CLAVE_ACTUALIZADO) === actualizado) {
    localStorage.removeItem(CLAVE_PENDIENTE);
  }

  await subirArchivosPendientes();
  if (hayArchivosPendientes() || localStorage.getItem(CLAVE_PENDIENTE) === "1") {
    mostrarEstadoNube("pendiente");
  } else {
    mostrarEstadoNube("sincronizado");
  }
  return true;
}

async function subirArchivosPendientes() {
  if (usuarioActual === null || clienteSupabase === null) {
    return;
  }
  const pendientes = leerArchivosPendientes();

  for (let i = 0; i < pendientes.length; i++) {
    const id = pendientes[i];
    const archivo = await leerArchivo(id);
    if (archivo === undefined) {
      // Ya no existe (se borró antes de subirse)
      quitarArchivoPendiente(id);
      continue;
    }

    let error = null;
    try {
      const respuesta = await clienteSupabase.storage.from(BUCKET).upload(rutaArchivo(id), archivo, {
        upsert: true,
        contentType: archivo.type || "application/octet-stream"
      });
      error = respuesta.error;
    } catch (excepcion) {
      error = excepcion;
    }

    if (error) {
      console.warn("No se pudo subir un archivo", error);
      return; // se reintenta más tarde
    }
    quitarArchivoPendiente(id);
  }
}

function borrarArchivoDeLaNube(id) {
  quitarArchivoPendiente(id);
  if (usuarioActual === null || clienteSupabase === null) {
    return;
  }
  clienteSupabase.storage.from(BUCKET).remove([rutaArchivo(id)]).then(function (respuesta) {
    if (respuesta.error) {
      console.warn("No se pudo borrar el archivo de la nube", respuesta.error);
    }
  });
}

// ----- Bajar -----

// Busca el archivo en el dispositivo; si no está (por ejemplo, se subió desde
// otro dispositivo), lo descarga de la nube y lo guarda para la próxima vez.
async function obtenerArchivo(id) {
  const local = await leerArchivo(id);
  if (local !== undefined) {
    return local;
  }
  if (usuarioActual === null || clienteSupabase === null) {
    return undefined;
  }

  try {
    const respuesta = await clienteSupabase.storage.from(BUCKET).download(rutaArchivo(id));
    if (respuesta.error || !respuesta.data) {
      return undefined;
    }
    await guardarArchivo(id, respuesta.data);
    return respuesta.data;
  } catch (excepcion) {
    return undefined;
  }
}

async function leerDatosDeLaNube() {
  try {
    return await clienteSupabase
      .from("datos_usuario")
      .select("materias, actualizado")
      .eq("user_id", usuarioActual.id)
      .maybeSingle();
  } catch (excepcion) {
    return { data: null, error: excepcion };
  }
}

// Reemplaza los datos del dispositivo por los de la nube
function aplicarDatosRemotos(remoto) {
  materias = normalizarMaterias(remoto.materias || []);
  localStorage.setItem(CLAVE, JSON.stringify(materias));
  localStorage.setItem(CLAVE_ACTUALIZADO, new Date(remoto.actualizado).toISOString());
  localStorage.removeItem(CLAVE_PENDIENTE);

  if (materiaSeleccionadaId !== null && buscarMateria(materiaSeleccionadaId) === null) {
    materiaSeleccionadaId = null;
  }
  edicion = null;

  mostrarTodo();
  programarNotificacionesAndroid();
  revisarRecordatoriosWeb();
}

// Borra todo lo guardado en este dispositivo (al cerrar sesión o cambiar de cuenta)
async function limpiarDatosLocales() {
  materias = [];
  materiaSeleccionadaId = null;
  edicion = null;
  localStorage.removeItem(CLAVE);
  localStorage.removeItem(CLAVE_ACTUALIZADO);
  localStorage.removeItem(CLAVE_PENDIENTE);
  localStorage.removeItem(CLAVE_DUENO);
  localStorage.removeItem(CLAVE_ARCHIVOS_PENDIENTES);
  localStorage.removeItem(CLAVE_AVISOS);
  await borrarTodosLosArchivos();
  mostrarTodo();
  programarNotificacionesAndroid();
}

// ----- Sincronizar -----

// Se ejecuta al iniciar sesión (o al abrir la app con la sesión ya iniciada)
async function sincronizarAlIniciar() {
  if (usuarioActual === null || clienteSupabase === null) {
    return;
  }
  mostrarEstadoNube("subiendo");

  // 1. Si los datos de este dispositivo son de OTRA cuenta, se borran
  let dueno = localStorage.getItem(CLAVE_DUENO);
  if (dueno !== null && dueno !== usuarioActual.id) {
    await limpiarDatosLocales();
    dueno = null;
  }

  const respuesta = await leerDatosDeLaNube();
  if (respuesta.error) {
    console.warn("No se pudieron leer los datos de la nube", respuesta.error);
    if (navigator.onLine) {
      mostrarEstadoNube("error");
    } else {
      mostrarEstadoNube("pendiente");
    }
    return;
  }
  const remoto = respuesta.data;

  // 2. La cuenta todavía no tiene nada en la nube: se suben los datos de este dispositivo
  if (remoto === null) {
    localStorage.setItem(CLAVE_DUENO, usuarioActual.id);
    marcarTodosLosArchivosPendientes();
    await subirDatos();
    return;
  }

  // 3. Este dispositivo tenía datos de antes de iniciar sesión y la cuenta también tiene: se pregunta
  if (dueno === null && materias.length > 0) {
    localStorage.setItem(CLAVE_DUENO, usuarioActual.id);
    const usarNube = confirm(
      "Tu cuenta ya tiene datos guardados en la nube.\n\n" +
      "• Aceptar: usar los datos de la nube (se reemplazan los de este dispositivo).\n" +
      "• Cancelar: subir los datos de este dispositivo (se reemplazan los de la nube)."
    );
    if (usarNube) {
      await borrarTodosLosArchivos();
      localStorage.removeItem(CLAVE_ARCHIVOS_PENDIENTES);
      aplicarDatosRemotos(remoto);
      mostrarEstadoNube("sincronizado");
    } else {
      marcarTodosLosArchivosPendientes();
      await subirDatos();
    }
    return;
  }

  // 4. Caso normal: gana el cambio más nuevo
  localStorage.setItem(CLAVE_DUENO, usuarioActual.id);
  const hayPendiente = localStorage.getItem(CLAVE_PENDIENTE) === "1";
  const fechaLocal = fechaEnMilisegundos(localStorage.getItem(CLAVE_ACTUALIZADO));
  const fechaRemota = fechaEnMilisegundos(remoto.actualizado);

  if (hayPendiente && fechaLocal > fechaRemota) {
    await subirDatos();
  } else {
    aplicarDatosRemotos(remoto);
    await subirArchivosPendientes();
    mostrarEstadoNube("sincronizado");
  }
}

// Se ejecuta al volver a la app o cuando vuelve internet
async function traerCambiosDeLaNube() {
  if (usuarioActual === null || clienteSupabase === null) {
    return;
  }
  traerPreferencias();
  if (localStorage.getItem(CLAVE_PENDIENTE) === "1" || hayArchivosPendientes()) {
    await subirDatos();
    return;
  }

  const respuesta = await leerDatosDeLaNube();
  if (respuesta.error || respuesta.data === null) {
    return;
  }

  const fechaLocal = fechaEnMilisegundos(localStorage.getItem(CLAVE_ACTUALIZADO));
  const fechaRemota = fechaEnMilisegundos(respuesta.data.actualizado);
  if (fechaRemota > fechaLocal) {
    aplicarDatosRemotos(respuesta.data);
  }
  mostrarEstadoNube("sincronizado");
}

// ----- Preferencias (tema y hora de aviso) guardadas en la cuenta -----

// Se guardan en los "metadatos" del usuario de Supabase: no hace falta otra tabla
function guardarPreferenciaEnLaNube(clave, valor) {
  if (usuarioActual === null || clienteSupabase === null) {
    return;
  }
  const datos = {};
  datos[clave] = valor;
  clienteSupabase.auth.updateUser({ data: datos }).then(function (respuesta) {
    if (respuesta.error) {
      console.warn("No se pudo guardar la preferencia", respuesta.error);
    }
  });
}

function aplicarPreferencias(metadatos) {
  if (metadatos === undefined || metadatos === null) {
    return;
  }
  if (metadatos.tema !== undefined && metadatos.tema !== temaActual().id) {
    aplicarTema(metadatos.tema, "nube");
  }
  if (metadatos.horaAviso !== undefined && metadatos.horaAviso !== horaAviso()) {
    cambiarHoraAviso(Number(metadatos.horaAviso), "nube");
  }
}

// Trae las preferencias actualizadas (por si se cambiaron en otro dispositivo)
async function traerPreferencias() {
  try {
    const respuesta = await clienteSupabase.auth.getUser();
    if (!respuesta.error && respuesta.data.user) {
      aplicarPreferencias(respuesta.data.user.user_metadata);
    }
  } catch (error) {
    // Sin internet: se intenta la próxima vez
  }
}

// ----- Sesión -----

function iniciarNube() {
  if (clienteSupabase === null) {
    return;
  }
  mostrarBotonCuenta();

  clienteSupabase.auth.onAuthStateChange(function (evento, sesion) {
    // Supabase recomienda no usar await adentro de esta función,
    // por eso el trabajo se hace un instante después con setTimeout
    setTimeout(function () {
      manejarCambioDeSesion(evento, sesion);
    }, 0);
  });

  window.addEventListener("online", traerCambiosDeLaNube);
}

async function manejarCambioDeSesion(evento, sesion) {
  if (sesion !== null && sesion.user !== undefined) {
    usuarioActual = sesion.user;
    actualizarPantallaCuenta();
    if (sincronizadoPara !== usuarioActual.id) {
      sincronizadoPara = usuarioActual.id;
      aplicarPreferencias(usuarioActual.user_metadata);
      await sincronizarAlIniciar();
    }
  } else {
    usuarioActual = null;
    sincronizadoPara = null;
    actualizarPantallaCuenta();
  }
}
