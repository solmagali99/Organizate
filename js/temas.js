// ============================================
// TEMAS: la persona elige el estilo de la app
// Los colores y letras de cada tema están en estilos.css
// ============================================

const CLAVE_TEMA = "organizate-tema";

// "colores" se usa solo para dibujar la vista previa en el selector
const TEMAS = [
  {
    id: "salvia",
    superficie: "#fbfcf8",
    acento: "#5f7682",
    sobreAcento: "#ffffff",
    nombre: "Salvia",
    descripcion: "Verde suave y tonos cálidos",
    fondo: "#eef3e7",
    texto: "#5e2c28",
    fuente: "Dancing Script",
    colores: ["#dca48a", "#9dc5c3", "#e6cf8b"]
  },
  {
    id: "noche",
    superficie: "#0e0f4c",
    acento: "#fde6c8",
    sobreAcento: "#06063a",
    nombre: "Noche",
    descripcion: "Azul marino y crema",
    fondo: "#06063a",
    texto: "#fde6c8",
    fuente: "Bebas Neue",
    colores: ["#fde6c8", "#8fd18f", "#e98a6f"]
  },
  {
    id: "bosque",
    superficie: "#38553f",
    acento: "#f3ead8",
    sobreAcento: "#2f4a3a",
    nombre: "Bosque",
    descripcion: "Verde oscuro y crema",
    fondo: "#2f4a3a",
    texto: "#f6efe0",
    fuente: "DM Serif Display",
    colores: ["#f3ead8", "#b9d8a8", "#e7b98f"]
  },
  {
    id: "bordo",
    superficie: "#661b27",
    acento: "#f6e6d8",
    sobreAcento: "#5a1520",
    nombre: "Bordó",
    descripcion: "Rojo vino y crema",
    fondo: "#5a1520",
    texto: "#fbeee2",
    fuente: "DM Serif Display",
    colores: ["#f6e6d8", "#f2c6a8", "#f0a37f"]
  },
  {
    id: "bosque-sobrio",
    superficie: "#1d2621",
    acento: "#9fb3a5",
    sobreAcento: "#161d19",
    nombre: "Bosque sobrio",
    descripcion: "Verde casi negro, minimalista",
    fondo: "#161d19",
    texto: "#e6ebe7",
    fuente: "Inter",
    colores: ["#7fa184", "#9fb3a5", "#c9a46a"]
  },
  {
    id: "bordo-sobrio",
    superficie: "#22171a",
    acento: "#b8a7aa",
    sobreAcento: "#1a1214",
    nombre: "Bordó sobrio",
    descripcion: "Vino oscuro, minimalista",
    fondo: "#1a1214",
    texto: "#efe7e8",
    fuente: "Inter",
    colores: ["#a8434f", "#b8a7aa", "#3a272b"]
  },
  {
    id: "grafito",
    superficie: "#ffffff",
    acento: "#2f3a44",
    sobreAcento: "#ffffff",
    nombre: "Grafito",
    descripcion: "Gris claro y gris pizarra",
    fondo: "#f3f4f5",
    texto: "#1d242b",
    fuente: "Inter",
    colores: ["#2f3a44", "#4f6d7a", "#d9dcdf"]
  },
  {
    id: "biblioteca",
    superficie: "#ffffff",
    acento: "#23205e",
    sobreAcento: "#ffffff",
    nombre: "Biblioteca",
    descripcion: "Blanco y azul tinta",
    fondo: "#f4f4f8",
    texto: "#23205e",
    fuente: "Courier Prime",
    colores: ["#23205e", "#6f6ca8", "#dcdcea"]
  },
  {
    id: "minimalista",
    superficie: "#ffffff",
    acento: "#111111",
    sobreAcento: "#ffffff",
    nombre: "Minimalista",
    descripcion: "Blanco y negro",
    fondo: "#efefef",
    texto: "#111111",
    fuente: "Yellowtail",
    colores: ["#111111", "#777777", "#dcdcdc"]
  }
];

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

// Cambia el tema: pone data-tema="..." en <html> y el CSS hace el resto.
// "origen" puede ser "usuario" (lo eligió la persona), "nube" (vino de su cuenta) o "inicio".
function aplicarTema(id, origen) {
  const tema = buscarTema(id);
  document.documentElement.dataset.tema = tema.id;
  localStorage.setItem(CLAVE_TEMA, tema.id);
  cargarFuentesDelTema(tema.id);
  // Color de la barra del navegador en el celular
  metaColorTema.setAttribute("content", tema.fondo);

  // Se vuelven a dibujar las listas de temas (en Ajustes y en la bienvenida)
  const listas = document.querySelectorAll(".lista-temas");
  for (let i = 0; i < listas.length; i++) {
    mostrarListaTemas(listas[i]);
  }

  // Si la persona lo eligió y tiene sesión iniciada, se guarda en su cuenta
  if (origen === "usuario") {
    guardarPreferenciaEnLaNube("tema", tema.id);
  }
}

// Dibuja las tarjetas de los temas, cada una con una mini vista previa de la app
function mostrarListaTemas(contenedor) {
  contenedor.innerHTML = "";
  const actual = temaActual();

  for (let i = 0; i < TEMAS.length; i++) {
    const tema = TEMAS[i];

    const opcion = document.createElement("button");
    opcion.type = "button";
    opcion.className = "tema-opcion";
    opcion.setAttribute("aria-pressed", tema.id === actual.id ? "true" : "false");
    if (tema.id === actual.id) {
      opcion.classList.add("elegido");
    }

    // Mini vista previa: fondo, título con la letra del tema, una tarjeta y un botón
    const muestra = document.createElement("div");
    muestra.className = "tema-muestra";
    muestra.style.background = tema.fondo;
    muestra.style.color = tema.texto;
    muestra.setAttribute("aria-hidden", "true");

    const titulo = document.createElement("span");
    titulo.className = "tema-muestra-titulo";
    titulo.textContent = "OrganizaTe";
    titulo.style.fontFamily = '"' + tema.fuente + '"';

    const tarjeta = document.createElement("span");
    tarjeta.className = "tema-muestra-tarjeta";
    tarjeta.style.background = tema.superficie;
    tarjeta.style.borderLeftColor = tema.colores[0];

    const linea1 = document.createElement("span");
    linea1.className = "tema-muestra-linea";
    linea1.style.background = tema.texto;
    const linea2 = document.createElement("span");
    linea2.className = "tema-muestra-linea corta";
    linea2.style.background = tema.texto;
    tarjeta.appendChild(linea1);
    tarjeta.appendChild(linea2);

    const boton = document.createElement("span");
    boton.className = "tema-muestra-boton";
    boton.textContent = "Agregar";
    boton.style.background = tema.acento;
    boton.style.color = tema.sobreAcento;

    const puntos = document.createElement("span");
    puntos.className = "tema-puntos";
    for (let j = 0; j < tema.colores.length; j++) {
      const punto = document.createElement("span");
      punto.style.background = tema.colores[j];
      puntos.appendChild(punto);
    }

    muestra.appendChild(titulo);
    muestra.appendChild(tarjeta);
    muestra.appendChild(boton);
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
      aplicarTema(tema.id, "usuario");
    });

    contenedor.appendChild(opcion);
  }
}

// Al abrir la app se aplica el tema guardado
aplicarTema(temaActual().id, "inicio");
