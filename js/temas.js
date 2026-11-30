// ============================================
// TEMAS: la persona elige el estilo de la app
// Los colores y letras de cada tema están en estilos.css
// ============================================

const CLAVE_TEMA = "organizate-tema";

// "colores" se usa solo para dibujar la vista previa en el selector
const TEMAS = [
  {
    id: "salvia",
    nombre: "Salvia",
    descripcion: "Verde suave y tonos cálidos",
    fondo: "#eef3e7",
    texto: "#5e2c28",
    fuente: "Dancing Script",
    colores: ["#dca48a", "#9dc5c3", "#e6cf8b"]
  },
  {
    id: "noche",
    nombre: "Noche",
    descripcion: "Azul marino y crema",
    fondo: "#06063a",
    texto: "#fde6c8",
    fuente: "Bebas Neue",
    colores: ["#fde6c8", "#8fd18f", "#e98a6f"]
  },
  {
    id: "bosque",
    nombre: "Bosque",
    descripcion: "Verde oscuro y crema",
    fondo: "#2f4a3a",
    texto: "#f6efe0",
    fuente: "DM Serif Display",
    colores: ["#f3ead8", "#b9d8a8", "#e7b98f"]
  },
  {
    id: "bordo",
    nombre: "Bordó",
    descripcion: "Rojo vino y crema",
    fondo: "#5a1520",
    texto: "#fbeee2",
    fuente: "DM Serif Display",
    colores: ["#f6e6d8", "#f2c6a8", "#f0a37f"]
  },
  {
    id: "bosque-sobrio",
    nombre: "Bosque sobrio",
    descripcion: "Verde casi negro, minimalista",
    fondo: "#161d19",
    texto: "#e6ebe7",
    fuente: "Inter",
    colores: ["#7fa184", "#9fb3a5", "#c9a46a"]
  },
  {
    id: "bordo-sobrio",
    nombre: "Bordó sobrio",
    descripcion: "Vino oscuro, minimalista",
    fondo: "#1a1214",
    texto: "#efe7e8",
    fuente: "Inter",
    colores: ["#a8434f", "#b8a7aa", "#3a272b"]
  },
  {
    id: "grafito",
    nombre: "Grafito",
    descripcion: "Gris claro y gris pizarra",
    fondo: "#f3f4f5",
    texto: "#1d242b",
    fuente: "Inter",
    colores: ["#2f3a44", "#4f6d7a", "#d9dcdf"]
  },
  {
    id: "biblioteca",
    nombre: "Biblioteca",
    descripcion: "Blanco y azul tinta",
    fondo: "#f4f4f8",
    texto: "#23205e",
    fuente: "Courier Prime",
    colores: ["#23205e", "#6f6ca8", "#dcdcea"]
  },
  {
    id: "minimalista",
    nombre: "Minimalista",
    descripcion: "Blanco y negro",
    fondo: "#efefef",
    texto: "#111111",
    fuente: "Yellowtail",
    colores: ["#111111", "#777777", "#dcdcdc"]
  }
];

const btnTema = document.getElementById("btn-tema");
const modalTema = document.getElementById("modal-tema");
const temaCerrar = document.getElementById("tema-cerrar");
const listaTemas = document.getElementById("lista-temas");
const metaColorTema = document.getElementById("meta-color-tema");

function buscarTema(id) {
  for (let i = 0; i < TEMAS.length; i++) {
    if (TEMAS[i].id === id) {
      return TEMAS[i];
    }
  }
  return TEMAS[0];
}

function temaActual() {
  return buscarTema(localStorage.getItem(CLAVE_TEMA));
}

// Cambia el tema: pone data-tema="..." en <html> y el CSS hace el resto
function aplicarTema(id) {
  const tema = buscarTema(id);
  document.documentElement.dataset.tema = tema.id;
  localStorage.setItem(CLAVE_TEMA, tema.id);
  // Color de la barra del navegador en el celular
  metaColorTema.setAttribute("content", tema.fondo);
  mostrarListaTemas();
}

function mostrarListaTemas() {
  listaTemas.innerHTML = "";
  const actual = temaActual();

  for (let i = 0; i < TEMAS.length; i++) {
    const tema = TEMAS[i];

    const opcion = document.createElement("button");
    opcion.type = "button";
    opcion.className = "tema-opcion";
    if (tema.id === actual.id) {
      opcion.classList.add("elegido");
    }

    // Vista previa: fondo del tema, "Aa" con su letra y tres puntos de color
    const muestra = document.createElement("div");
    muestra.className = "tema-muestra";
    muestra.style.background = tema.fondo;
    muestra.style.color = tema.texto;
    muestra.style.fontFamily = '"' + tema.fuente + '"';

    const letras = document.createElement("span");
    letras.textContent = "Aa";

    const puntos = document.createElement("div");
    puntos.className = "tema-puntos";
    for (let j = 0; j < tema.colores.length; j++) {
      const punto = document.createElement("span");
      punto.style.background = tema.colores[j];
      puntos.appendChild(punto);
    }

    muestra.appendChild(letras);
    muestra.appendChild(puntos);

    const nombre = document.createElement("span");
    nombre.className = "tema-nombre";
    nombre.textContent = tema.nombre;

    const descripcion = document.createElement("span");
    descripcion.className = "tema-descripcion";
    descripcion.textContent = tema.descripcion;

    opcion.appendChild(muestra);
    opcion.appendChild(nombre);
    opcion.appendChild(descripcion);

    opcion.addEventListener("click", function () {
      aplicarTema(tema.id);
    });

    listaTemas.appendChild(opcion);
  }
}

// ----- Eventos -----

btnTema.addEventListener("click", function () {
  mostrarListaTemas();
  modalTema.hidden = false;
});

temaCerrar.addEventListener("click", function () {
  modalTema.hidden = true;
});

modalTema.addEventListener("click", function (evento) {
  if (evento.target === modalTema) {
    modalTema.hidden = true;
  }
});

// Al abrir la app se aplica el tema guardado
aplicarTema(temaActual().id);
