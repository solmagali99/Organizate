// ============================================
// RECORDATORIOS DE PARCIALES
// - Carteles dentro de la app
// - Notificaciones en la web (al abrir la app)
// - Notificaciones programadas a las 8:00 en la app de Android
// ============================================

const contenedorAvisos = document.getElementById("avisos");
const btnActivarAvisos = document.getElementById("btn-activar-avisos");

const CLAVE_AVISOS = "organizate-avisos-enviados";
const HORA_AVISO = 8; // 8:00 de la mañana

const TITULO_DIA_EXAMEN = "¡Mucha suerte hoy!";

// "Faltan 2 días para tu examen. ¡A estudiar!" (cambia según el tipo)
function tituloDosDias(parcial) {
  return "Faltan 2 días para tu " + nombreEnFrase(parcial) + ". ¡A estudiar!";
}

// "Examen oral de Inglés I — Unidad 1"
function cuerpoAviso(materia, parcial) {
  return buscarTipo(parcial.tipo).nombre + " de " + materia.nombre + conTema(parcial);
}

// ¿La app está corriendo como app de Android (Capacitor)?
function esAppAndroid() {
  return window.Capacitor !== undefined && window.Capacitor.isNativePlatform();
}

function notificacionesWebDisponibles() {
  return "Notification" in window && !esAppAndroid();
}

// Parciales de hoy, mañana y pasado mañana
function parcialesCercanos() {
  const lista = [];
  const proximos = obtenerParcialesProximos();
  for (let i = 0; i < proximos.length; i++) {
    if (proximos[i].dias <= 2) {
      lista.push(proximos[i]);
    }
  }
  return lista;
}

// ----- Carteles dentro de la app -----

function mostrarAvisos() {
  contenedorAvisos.innerHTML = "";
  const cercanos = parcialesCercanos();

  for (let i = 0; i < cercanos.length; i++) {
    const item = cercanos[i];
    const aviso = document.createElement("div");
    aviso.className = "aviso";
    aviso.style.borderLeftColor = item.materia.color;

    let texto;
    if (item.dias === 2) {
      texto = "📚 Faltan 2 días para tu " + nombreEnFrase(item.parcial) + " de " + item.materia.nombre + ". ¡A estudiar!";
    } else if (item.dias === 1) {
      texto = "⏰ Mañana es tu " + nombreEnFrase(item.parcial) + " de " + item.materia.nombre + ". ¡Último repaso!";
    } else {
      texto = "🍀 ¡Mucha suerte hoy en tu " + nombreEnFrase(item.parcial) + " de " + item.materia.nombre + "!";
      aviso.classList.add("hoy");
    }

    aviso.textContent = texto;
    aviso.addEventListener("click", function () {
      seleccionarMateria(item.materia.id, true);
    });
    contenedorAvisos.appendChild(aviso);
  }

  actualizarBotonAvisos();
}

// ----- Notificaciones en la web -----

function actualizarBotonAvisos() {
  const mostrar = notificacionesWebDisponibles() && Notification.permission === "default";
  btnActivarAvisos.hidden = !mostrar;
}

async function activarRecordatorios() {
  const permiso = await Notification.requestPermission();
  actualizarBotonAvisos();
  if (permiso === "granted") {
    avisarAhora("¡Recordatorios activados! 🔔", "Te voy a avisar 2 días antes de cada examen y el mismo día.");
    revisarRecordatoriosWeb();
  }
}

// Muestra una notificación en este momento
async function avisarAhora(titulo, cuerpo) {
  // En la app de Android se usa el plugin de Capacitor
  if (esAppAndroid()) {
    const LocalNotifications = window.Capacitor.Plugins.LocalNotifications;
    if (LocalNotifications !== undefined) {
      await LocalNotifications.schedule({
        notifications: [{ id: Math.floor(Math.random() * 100000) + 100000, title: titulo, body: cuerpo }]
      });
    }
    return;
  }

  if (!notificacionesWebDisponibles() || Notification.permission !== "granted") {
    return;
  }

  const opciones = { body: cuerpo, icon: "iconos/icon-192.png", badge: "iconos/icon-192.png" };

  // En celulares las notificaciones tienen que salir desde el service worker
  try {
    if ("serviceWorker" in navigator) {
      const registro = await navigator.serviceWorker.getRegistration();
      if (registro !== undefined) {
        await registro.showNotification(titulo, opciones);
        return;
      }
    }
    new Notification(titulo, opciones);
  } catch (error) {
    console.warn("No se pudo mostrar la notificación", error);
  }
}

// Se ejecuta al abrir la app (y al volver a ella).
// Manda cada aviso una sola vez por día.
function revisarRecordatoriosWeb() {
  if (!notificacionesWebDisponibles() || Notification.permission !== "granted") {
    return;
  }

  const hoy = fechaHoyTexto();
  let enviados = [];
  const texto = localStorage.getItem(CLAVE_AVISOS);
  if (texto !== null) {
    enviados = JSON.parse(texto);
  }

  // Me quedo solo con los avisos de hoy (los viejos ya no sirven)
  const deHoy = [];
  for (let i = 0; i < enviados.length; i++) {
    if (enviados[i].endsWith("|" + hoy)) {
      deHoy.push(enviados[i]);
    }
  }

  const cercanos = parcialesCercanos();
  for (let i = 0; i < cercanos.length; i++) {
    const item = cercanos[i];
    if (item.dias !== 2 && item.dias !== 0) {
      continue;
    }

    const clave = item.parcial.id + "|" + item.dias + "|" + hoy;
    if (deHoy.includes(clave)) {
      continue;
    }

    if (item.dias === 2) {
      avisarAhora(tituloDosDias(item.parcial), cuerpoAviso(item.materia, item.parcial));
    } else {
      avisarAhora(TITULO_DIA_EXAMEN, cuerpoAviso(item.materia, item.parcial));
    }
    deHoy.push(clave);
  }

  localStorage.setItem(CLAVE_AVISOS, JSON.stringify(deHoy));
}

// ----- Notificaciones programadas en Android (Capacitor) -----

// Borra los avisos que había y vuelve a programar todos.
// Se llama cada vez que se guardan los datos.
async function programarNotificacionesAndroid() {
  if (!esAppAndroid()) {
    return;
  }
  const LocalNotifications = window.Capacitor.Plugins.LocalNotifications;
  if (LocalNotifications === undefined) {
    return;
  }

  try {
    const permiso = await LocalNotifications.requestPermissions();
    if (permiso.display !== "granted") {
      return;
    }

    // 1. Cancelar los que estaban programados
    const pendientes = await LocalNotifications.getPending();
    if (pendientes.notifications.length > 0) {
      const aCancelar = [];
      for (let i = 0; i < pendientes.notifications.length; i++) {
        aCancelar.push({ id: pendientes.notifications[i].id });
      }
      await LocalNotifications.cancel({ notifications: aCancelar });
    }

    // 2. Programar dos avisos por parcial: 2 días antes y el mismo día, a las 8:00
    const ahora = new Date();
    const nuevas = [];
    let numero = 1;

    for (let i = 0; i < materias.length; i++) {
      const materia = materias[i];
      for (let j = 0; j < materia.parciales.length; j++) {
        const parcial = materia.parciales[j];
        const dia = fechaDesdeTexto(parcial.fecha);

        const avisoAntes = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate() - 2, HORA_AVISO, 0, 0);
        const avisoDia = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), HORA_AVISO, 0, 0);

        if (avisoAntes > ahora) {
          nuevas.push({
            id: numero,
            title: tituloDosDias(parcial),
            body: cuerpoAviso(materia, parcial),
            schedule: { at: avisoAntes, allowWhileIdle: true }
          });
        }
        numero++;

        if (avisoDia > ahora) {
          nuevas.push({
            id: numero,
            title: TITULO_DIA_EXAMEN,
            body: cuerpoAviso(materia, parcial),
            schedule: { at: avisoDia, allowWhileIdle: true }
          });
        }
        numero++;
      }
    }

    if (nuevas.length > 0) {
      await LocalNotifications.schedule({ notifications: nuevas });
    }
  } catch (error) {
    console.error("No se pudieron programar los recordatorios", error);
  }
}

// ----- Eventos -----

btnActivarAvisos.addEventListener("click", activarRecordatorios);
