// ============================================
// SEMANA: clases, exámenes y entregas de hoy y los próximos 6 días
// ============================================

const listaSemana = document.getElementById("lista-semana");

// Lo que hay un día: clases (según los horarios) y exámenes, ordenado por hora
function cosasDelDia(fecha) {
  const fechaTexto = textoFecha(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
  const diaSemana = fecha.getDay();
  const lista = [];

  for (let i = 0; i < materias.length; i++) {
    const materia = materias[i];

    // Clases: solo de materias que se están cursando
    if (materia.estado === "cursando") {
      for (let j = 0; j < materia.horarios.length; j++) {
        const horario = materia.horarios[j];
        if (horario.dia === diaSemana) {
          let texto = "Clase de " + materia.nombre + " · " + horario.desde + "–" + horario.hasta;
          if (horario.aula !== "") {
            texto = texto + " · " + horario.aula;
          }
          lista.push({ hora: horario.desde, icono: "🕒", texto: texto, materia: materia, esExamen: false });
        }
      }
    }

    // Exámenes, orales, trabajos prácticos y recuperatorios
    for (let j = 0; j < materia.parciales.length; j++) {
      const parcial = materia.parciales[j];
      if (parcial.fecha === fechaTexto) {
        const tipo = buscarTipo(parcial.tipo);
        let texto = tipo.nombre + " de " + materia.nombre;
        if (parcial.hora !== "") {
          texto = texto + " · " + parcial.hora;
        }
        texto = texto + conTema(parcial);
        lista.push({ hora: parcial.hora, icono: tipo.icono, texto: texto, materia: materia, esExamen: true });
      }
    }
  }

  // Sin hora va primero; después, por hora
  lista.sort(function (a, b) {
    if (a.hora < b.hora) {
      return -1;
    } else if (a.hora > b.hora) {
      return 1;
    }
    return 0;
  });
  return lista;
}

function mostrarSemana() {
  listaSemana.innerHTML = "";
  const hoy = fechaDesdeTexto(fechaHoyTexto());

  for (let i = 0; i < 7; i++) {
    const fecha = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + i);
    const cosas = cosasDelDia(fecha);

    const dia = document.createElement("div");
    dia.className = "semana-dia";
    if (i === 0) {
      dia.classList.add("hoy");
    }

    const titulo = document.createElement("h4");
    let nombre = fecha.toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "numeric" });
    nombre = nombre.charAt(0).toUpperCase() + nombre.slice(1);
    if (i === 0) {
      nombre = "Hoy · " + nombre;
    } else if (i === 1) {
      nombre = "Mañana · " + nombre;
    }
    titulo.textContent = nombre;
    dia.appendChild(titulo);

    if (cosas.length === 0) {
      const libre = document.createElement("p");
      libre.className = "texto-vacio";
      libre.textContent = "Nada cargado.";
      dia.appendChild(libre);
    } else {
      const lista = document.createElement("ul");
      for (let j = 0; j < cosas.length; j++) {
        const cosa = cosas[j];
        const li = document.createElement("li");
        li.tabIndex = 0;
        li.setAttribute("role", "button");
        li.style.borderLeftColor = cosa.materia.color;
        if (cosa.esExamen) {
          li.classList.add("es-examen");
        }
        li.textContent = cosa.icono + " " + cosa.texto;
        li.addEventListener("click", function () {
          seleccionarMateria(cosa.materia.id, true);
        });
        li.addEventListener("keydown", function (evento) {
          if (evento.key === "Enter") {
            seleccionarMateria(cosa.materia.id, true);
          }
        });
        lista.appendChild(li);
      }
      dia.appendChild(lista);
    }

    listaSemana.appendChild(dia);
  }
}
