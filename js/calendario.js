// ============================================
// CALENDARIO: vista del mes con los parciales
// ============================================

const calTitulo = document.getElementById("cal-titulo");
const calGrilla = document.getElementById("cal-grilla");
const calLista = document.getElementById("cal-lista");
const calAnterior = document.getElementById("cal-anterior");
const calSiguiente = document.getElementById("cal-siguiente");
const calHoy = document.getElementById("cal-hoy");

// Primer día del mes que se está mirando
let mesCalendario = primerDiaDelMesActual();

function primerDiaDelMesActual() {
  const hoy = new Date();
  return new Date(hoy.getFullYear(), hoy.getMonth(), 1);
}

// Devuelve los parciales de un día: [{ materia, parcial }, ...]
function parcialesDelDia(fechaTexto) {
  const lista = [];
  for (let i = 0; i < materias.length; i++) {
    for (let j = 0; j < materias[i].parciales.length; j++) {
      if (materias[i].parciales[j].fecha === fechaTexto) {
        lista.push({ materia: materias[i], parcial: materias[i].parciales[j] });
      }
    }
  }
  return lista;
}

function mostrarCalendario() {
  const anio = mesCalendario.getFullYear();
  const mes = mesCalendario.getMonth();

  // Título: "Diciembre de 2026" (con la primera letra en mayúscula)
  const titulo = mesCalendario.toLocaleDateString("es-AR", { month: "long", year: "numeric" });
  calTitulo.textContent = titulo.charAt(0).toUpperCase() + titulo.slice(1);

  calGrilla.innerHTML = "";
  calLista.innerHTML = "";

  // getDay() da 0 = domingo. Lo paso a 0 = lunes para que la semana empiece el lunes
  const primerDia = new Date(anio, mes, 1);
  const espaciosVacios = (primerDia.getDay() + 6) % 7;
  // El día 0 del mes siguiente es el último día de este mes
  const diasDelMes = new Date(anio, mes + 1, 0).getDate();
  const hoy = fechaHoyTexto();

  for (let i = 0; i < espaciosVacios; i++) {
    const vacio = document.createElement("div");
    vacio.className = "cal-dia vacio";
    calGrilla.appendChild(vacio);
  }

  let cantidadEnElMes = 0;

  for (let dia = 1; dia <= diasDelMes; dia++) {
    const fechaTexto = textoFecha(anio, mes, dia);
    const celda = document.createElement("div");
    celda.className = "cal-dia";
    if (fechaTexto === hoy) {
      celda.classList.add("hoy");
    }

    const numero = document.createElement("span");
    numero.className = "cal-numero";
    numero.textContent = dia;
    celda.appendChild(numero);

    const delDia = parcialesDelDia(fechaTexto);
    for (let k = 0; k < delDia.length; k++) {
      const item = delDia[k];
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "cal-parcial";
      chip.style.background = item.materia.color;
      chip.textContent = item.materia.nombre;
      chip.title = item.materia.nombre + " — " + buscarTipo(item.parcial.tipo).nombre + conTema(item.parcial);
      chip.addEventListener("click", function () {
        seleccionarMateria(item.materia.id, true);
      });
      celda.appendChild(chip);

      calLista.appendChild(crearItemListaCalendario(item));
      cantidadEnElMes++;
    }

    calGrilla.appendChild(celda);
  }

  if (cantidadEnElMes === 0) {
    calLista.innerHTML = "<li class='texto-vacio'>No hay exámenes este mes.</li>";
  }
}

function crearItemListaCalendario(item) {
  const li = document.createElement("li");

  const punto = document.createElement("span");
  punto.className = "punto-color";
  punto.style.background = item.materia.color;

  const texto = document.createElement("span");
  texto.className = "cal-lista-texto";
  texto.textContent = formatearFechaCorta(item.parcial.fecha) + " · " + nombreConIcono(item.parcial) + " de " + item.materia.nombre + conTema(item.parcial);

  const dias = diasHasta(item.parcial.fecha);
  const chip = document.createElement("span");
  chip.className = "chip-dias";
  if (dias < 0) {
    chip.classList.add("pasado");
    chip.textContent = "Ya pasó";
  } else {
    chip.textContent = textoDias(dias);
    if (dias <= 2) {
      chip.classList.add("urgente");
    }
  }

  li.appendChild(punto);
  li.appendChild(texto);
  li.appendChild(chip);
  li.addEventListener("click", function () {
    seleccionarMateria(item.materia.id, true);
  });
  return li;
}

// ----- Eventos -----

calAnterior.addEventListener("click", function () {
  mesCalendario = new Date(mesCalendario.getFullYear(), mesCalendario.getMonth() - 1, 1);
  mostrarCalendario();
});

calSiguiente.addEventListener("click", function () {
  mesCalendario = new Date(mesCalendario.getFullYear(), mesCalendario.getMonth() + 1, 1);
  mostrarCalendario();
});

calHoy.addEventListener("click", function () {
  mesCalendario = primerDiaDelMesActual();
  mostrarCalendario();
});
