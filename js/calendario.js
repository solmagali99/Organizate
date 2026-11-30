// ============================================
// CALENDARIO: vista del mes con los parciales
// ============================================

const calTitulo = document.getElementById("cal-titulo");
const calGrilla = document.getElementById("cal-grilla");
const calLista = document.getElementById("cal-lista");
const calAnterior = document.getElementById("cal-anterior");
const calSiguiente = document.getElementById("cal-siguiente");
const calHoy = document.getElementById("cal-hoy");
const btnExportarCalendario = document.getElementById("btn-exportar-calendario");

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
      chip.style.color = colorDeTextoSobre(item.materia.color);
      chip.textContent = item.materia.nombre;
      chip.title = item.materia.nombre + " — " + buscarTipo(item.parcial.tipo).nombre + conTema(item.parcial);
      if (item.parcial.hora !== "") {
        chip.title = chip.title + " (" + item.parcial.hora + ")";
      }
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
  let fecha = formatearFechaCorta(item.parcial.fecha);
  if (item.parcial.hora !== "") {
    fecha = fecha + " " + item.parcial.hora;
  }
  texto.textContent = fecha + " · " + nombreConIcono(item.parcial) + " de " + item.materia.nombre + conTema(item.parcial);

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

// ============================================
// AGREGAR A MI CALENDARIO (archivo .ics)
// Google Calendar, el calendario del celular y Outlook entienden este formato
// ============================================

// En los .ics hay que "escapar" algunos caracteres especiales
function escaparIcs(texto) {
  return texto.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

// "2026-12-05" → "20261205"
function fechaIcs(fechaTexto) {
  return fechaTexto.split("-").join("");
}

// "items" es una lista de { materia, parcial }
function crearContenidoIcs(items) {
  const lineas = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//OrganizaTe//ES",
    "CALSCALE:GREGORIAN"
  ];
  const ahora = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

  for (let i = 0; i < items.length; i++) {
    const materia = items[i].materia;
    const parcial = items[i].parcial;
    const tipo = buscarTipo(parcial.tipo).nombre;

    lineas.push("BEGIN:VEVENT");
    lineas.push("UID:" + parcial.id + "@organizate");
    lineas.push("DTSTAMP:" + ahora);

    if (parcial.hora === "") {
      // Evento de todo el día: termina al día siguiente
      const dia = fechaDesdeTexto(parcial.fecha);
      const siguiente = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate() + 1);
      lineas.push("DTSTART;VALUE=DATE:" + fechaIcs(parcial.fecha));
      lineas.push("DTEND;VALUE=DATE:" + fechaIcs(textoFecha(siguiente.getFullYear(), siguiente.getMonth(), siguiente.getDate())));
    } else {
      // Con hora: dura 2 horas, en la hora local del dispositivo
      const partes = parcial.hora.split(":");
      const inicio = fechaDesdeTexto(parcial.fecha);
      inicio.setHours(Number(partes[0]), Number(partes[1]));
      const fin = new Date(inicio.getTime() + 2 * 60 * 60 * 1000);
      lineas.push("DTSTART:" + fechaIcs(parcial.fecha) + "T" + partes[0] + partes[1] + "00");
      lineas.push("DTEND:" + fechaIcs(textoFecha(fin.getFullYear(), fin.getMonth(), fin.getDate())) +
        "T" + dosDigitos(fin.getHours()) + dosDigitos(fin.getMinutes()) + "00");
    }

    lineas.push("SUMMARY:" + escaparIcs(tipo + " - " + materia.nombre));
    if (parcial.tema !== "") {
      lineas.push("DESCRIPTION:" + escaparIcs(parcial.tema));
    }
    // Recordatorio del calendario: 1 día antes
    lineas.push("BEGIN:VALARM");
    lineas.push("ACTION:DISPLAY");
    lineas.push("DESCRIPTION:" + escaparIcs(tipo + " de " + materia.nombre));
    lineas.push("TRIGGER:-P1D");
    lineas.push("END:VALARM");
    lineas.push("END:VEVENT");
  }

  lineas.push("END:VCALENDAR");
  // El formato pide saltos de línea "\r\n"
  return lineas.join("\r\n");
}

function descargarCalendario(items, nombreArchivo) {
  if (items.length === 0) {
    alert("No hay exámenes para agregar.");
    return;
  }
  const contenido = new Blob([crearContenidoIcs(items)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(contenido);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombreArchivo;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(function () {
    URL.revokeObjectURL(url);
  }, 1000);
}

// ----- Eventos -----

// Exporta todos los exámenes que todavía no pasaron
btnExportarCalendario.addEventListener("click", function () {
  descargarCalendario(obtenerParcialesProximos(), "organizate-examenes.ics");
});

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
