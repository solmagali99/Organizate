// ============================================
// FUENTES: se carga en el <head>, antes que el resto.
// 1. Aplica el tema guardado antes de dibujar la página (así no "parpadea").
// 2. Descarga de Google Fonts SOLO las letras de ese tema (la app carga más rápido).
// ============================================

// Qué letras usa cada tema (en el formato de Google Fonts)
const FUENTES_TEMA = {
  "salvia": "family=Dancing+Script:wght@600;700&family=Quicksand:wght@400;500;600;700",
  "noche": "family=Bebas+Neue&family=Poppins:wght@400;500;600;700",
  "bosque": "family=DM+Serif+Display&family=Poppins:wght@400;500;600;700",
  "bordo": "family=DM+Serif+Display&family=Poppins:wght@400;500;600;700",
  "bosque-sobrio": "family=Inter:wght@400;500;600;800",
  "bordo-sobrio": "family=Inter:wght@400;500;600;800",
  "grafito": "family=Inter:wght@400;500;600;800",
  "biblioteca": "family=Courier+Prime:wght@400;700",
  "minimalista": "family=Yellowtail&family=Poppins:wght@400;500;600;700"
};

// Todas juntas: se usan solo al abrir el selector de temas, para las vistas previas
const TODAS_LAS_FUENTES = "family=Dancing+Script:wght@600;700&family=Quicksand:wght@400;500;600;700&family=Poppins:wght@400;500;600;700&family=Bebas+Neue&family=DM+Serif+Display&family=Courier+Prime:wght@400;700&family=Yellowtail&family=Inter:wght@400;500;600;800";

function urlFuentes(familias) {
  return "https://fonts.googleapis.com/css2?" + familias + "&display=swap";
}

// Pone (o cambia) el <link> de las fuentes del tema
function cargarFuentesDelTema(idTema) {
  let familias = FUENTES_TEMA[idTema];
  if (familias === undefined) {
    familias = FUENTES_TEMA["salvia"];
  }
  let enlace = document.getElementById("fuentes-tema");
  if (enlace === null) {
    enlace = document.createElement("link");
    enlace.id = "fuentes-tema";
    enlace.rel = "stylesheet";
    document.head.appendChild(enlace);
  }
  enlace.href = urlFuentes(familias);
}

// Carga todas las fuentes (una sola vez), para mostrar las vistas previas de los temas
function cargarTodasLasFuentes() {
  if (document.getElementById("fuentes-todas") !== null) {
    return;
  }
  const enlace = document.createElement("link");
  enlace.id = "fuentes-todas";
  enlace.rel = "stylesheet";
  enlace.href = urlFuentes(TODAS_LAS_FUENTES);
  document.head.appendChild(enlace);
}

// Se ejecuta enseguida, mientras se lee el <head>
(function () {
  let tema = "salvia";
  try {
    tema = localStorage.getItem("organizate-tema") || "salvia";
  } catch (error) {
    // Si el navegador no deja usar localStorage, queda el tema por defecto
  }
  if (FUENTES_TEMA[tema] === undefined) {
    tema = "salvia";
  }
  document.documentElement.dataset.tema = tema;
  cargarFuentesDelTema(tema);
})();
