// ============================================
// SERVICE WORKER: permite instalar la app y usarla sin internet
// ============================================

// Cuando cambies archivos de la app, subí este número (v2, v3...)
// para que los celulares descarguen la versión nueva
const VERSION = "organizate-v14";

const ARCHIVOS_APP = [
  "./",
  "./index.html",
  "./estilos.css",
  "./manifest.json",
  "./politica-privacidad.html",
  "./js/fuentes.js",
  "./js/config.js",
  "./js/temas.js",
  "./js/datos.js",
  "./js/archivos.js",
  "./js/materias.js",
  "./js/cursada.js",
  "./js/semana.js",
  "./js/calendario.js",
  "./js/pomodoro.js",
  "./js/recordatorios.js",
  "./js/respaldo.js",
  "./js/nube.js",
  "./js/cuenta.js",
  "./js/ajustes.js",
  "./js/bienvenida.js",
  "./js/inicio.js",
  "./iconos/favicon-32.png",
  "./iconos/icon-192.png",
  "./iconos/icon-512.png"
];

// 1. Instalación: guarda los archivos de la app en la caché
self.addEventListener("install", function (evento) {
  evento.waitUntil(
    caches.open(VERSION).then(function (cache) {
      return cache.addAll(ARCHIVOS_APP);
    })
  );
  self.skipWaiting();
});

// 2. Activación: borra las cachés de versiones viejas
self.addEventListener("activate", function (evento) {
  evento.waitUntil(
    caches.keys().then(function (nombres) {
      const borrados = [];
      for (let i = 0; i < nombres.length; i++) {
        if (nombres[i] !== VERSION) {
          borrados.push(caches.delete(nombres[i]));
        }
      }
      return Promise.all(borrados);
    }).then(function () {
      return self.clients.claim();
    })
  );
});

// 3. Cada pedido de la app pasa por acá
self.addEventListener("fetch", function (evento) {
  const pedido = evento.request;
  if (pedido.method !== "GET") {
    return;
  }

  const url = new URL(pedido.url);

  if (url.origin === self.location.origin) {
    // Archivos de la app: primero internet (para tener lo último), si falla, la caché
    evento.respondWith(
      fetch(pedido).then(function (respuesta) {
        if (respuesta.ok) {
          const copia = respuesta.clone();
          caches.open(VERSION).then(function (cache) {
            cache.put(pedido, copia);
          });
        }
        return respuesta;
      }).catch(function () {
        return caches.match(pedido).then(function (guardada) {
          if (guardada !== undefined) {
            return guardada;
          }
          return caches.match("./index.html");
        });
      })
    );
  } else if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com" || url.hostname === "cdn.jsdelivr.net") {
    // Fuentes de Google y librería de Supabase: primero la caché (casi nunca cambian)
    evento.respondWith(
      caches.match(pedido).then(function (guardada) {
        if (guardada !== undefined) {
          return guardada;
        }
        return fetch(pedido).then(function (respuesta) {
          const copia = respuesta.clone();
          caches.open(VERSION).then(function (cache) {
            cache.put(pedido, copia);
          });
          return respuesta;
        });
      })
    );
  }
});

// 4. Al tocar una notificación, se abre la app
self.addEventListener("notificationclick", function (evento) {
  evento.notification.close();
  evento.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (ventanas) {
      if (ventanas.length > 0) {
        return ventanas[0].focus();
      }
      return self.clients.openWindow("./");
    })
  );
});
