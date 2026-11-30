// ============================================
// COPIA DE SEGURIDAD: exportar e importar todos los datos
// ============================================

const btnExportar = document.getElementById("btn-exportar");
const inputImportar = document.getElementById("input-importar");

// Convierte un archivo en texto (data URL) para poder guardarlo dentro del JSON
function convertirADataURL(archivo) {
  return new Promise(function (resolve, reject) {
    const lector = new FileReader();
    lector.onload = function () {
      resolve(lector.result);
    };
    lector.onerror = function () {
      reject(lector.error);
    };
    lector.readAsDataURL(archivo);
  });
}

async function exportarCopia() {
  btnExportar.disabled = true;
  btnExportar.textContent = "Preparando...";

  try {
    // Los archivos se guardan como texto, identificados por su id
    const archivos = {};
    for (let i = 0; i < materias.length; i++) {
      for (let j = 0; j < materias[i].archivos.length; j++) {
        const info = materias[i].archivos[j];
        const archivo = await obtenerArchivo(info.id);
        if (archivo !== undefined) {
          archivos[info.id] = await convertirADataURL(archivo);
        }
      }
    }

    const copia = {
      app: "OrganizaTe",
      version: 1,
      fecha: new Date().toISOString(),
      materias: materias,
      archivos: archivos
    };

    // Se crea el archivo .json y se descarga
    const contenido = new Blob([JSON.stringify(copia)], { type: "application/json" });
    const url = URL.createObjectURL(contenido);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = "organizate-copia-" + fechaHoyTexto() + ".json";
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  } catch (error) {
    alert("No se pudo crear la copia de seguridad.");
    console.error(error);
  }

  btnExportar.disabled = false;
  btnExportar.textContent = "⬇ Exportar";
}

async function importarCopia(archivo) {
  let copia;
  try {
    copia = JSON.parse(await archivo.text());
  } catch (error) {
    alert("Ese archivo no es una copia de seguridad válida.");
    return;
  }

  if (copia.app !== "OrganizaTe" || !Array.isArray(copia.materias)) {
    alert("Ese archivo no es una copia de seguridad de OrganizaTe.");
    return;
  }

  const seguro = confirm(
    "Esto va a REEMPLAZAR todos tus datos actuales por los de la copia (" +
    copia.materias.length + " materias). ¿Continuar?"
  );
  if (!seguro) {
    return;
  }

  try {
    await borrarTodosLosArchivos();

    const archivos = copia.archivos || {};
    const ids = Object.keys(archivos);
    for (let i = 0; i < ids.length; i++) {
      // fetch convierte el texto (data URL) de nuevo en archivo
      const respuesta = await fetch(archivos[ids[i]]);
      const contenido = await respuesta.blob();
      await guardarArchivo(ids[i], contenido);
    }

    materias = normalizarMaterias(copia.materias);
    materiaSeleccionadaId = null;
    edicion = null;
    // Si hay sesión iniciada, los archivos importados también se suben a la nube
    if (usuarioActual !== null) {
      marcarTodosLosArchivosPendientes();
    }
    guardarDatos();
    mostrarTodo();
    alert("¡Listo! Se importaron " + materias.length + " materias.");
  } catch (error) {
    alert("Hubo un problema al importar la copia.");
    console.error(error);
  }
}

// ----- Eventos -----

btnExportar.addEventListener("click", exportarCopia);

inputImportar.addEventListener("change", function () {
  if (inputImportar.files.length > 0) {
    importarCopia(inputImportar.files[0]);
  }
  inputImportar.value = "";
});
