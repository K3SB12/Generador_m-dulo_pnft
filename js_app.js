document.addEventListener('DOMContentLoaded', () => {
  const nivelSelect = document.getElementById('nivel');
  const cicloSelect = document.getElementById('ciclo');
  const areaSelect = document.getElementById('area');
  const temaInput = document.getElementById('temaEspecifico');
  const saberesContainer = document.getElementById('saberesContainer');
  const indicadoresList = document.getElementById('indicadoresList');
  const errorSaberes = document.getElementById('errorSaberes');
  const metodologiaSelect = document.getElementById('metodologia');
  const otraMetodologia = document.getElementById('otraMetodologia');
  const form = document.getElementById('moduloForm');
  const resultadoDiv = document.getElementById('resultado');
  const historialActividades = document.getElementById('historialActividades');

  // Elementos nuevos
  const contenedorIA = document.getElementById('contenedorIA');
  const editorIA = document.getElementById('editorIA');
  const btnLimpiar = document.getElementById('btnLimpiar');
  const btnCopilot = document.getElementById('btnCopilot');
  const btnPDFIA = document.getElementById('btnPDFIA');
  const btnClassroom = document.getElementById('btnClassroom');
  const btnGuardarModulo = document.getElementById('btnGuardarModulo');
  const btnCargarModulo = document.getElementById('btnCargarModulo');
  const cargarModuloInput = document.getElementById('cargarModulo');
  const btnCopiarIA = document.getElementById('btnCopiarIA');

  let ultimaActividad = null;

  // Mostrar saberes completos
  if (typeof SABERES_PROCEDIMENTALES !== 'undefined') {
    document.getElementById('procedimentalesCompletos').textContent = SABERES_PROCEDIMENTALES;
  }
  if (typeof SABERES_ACTITUDINALES !== 'undefined') {
    document.getElementById('actitudinalesCompletos').textContent = SABERES_ACTITUDINALES;
  }

  // Actualizar ciclo
  nivelSelect.addEventListener('change', () => {
    const nivel = nivelSelect.value;
    if (nivel === 'Preescolar') cicloSelect.value = 'Preescolar';
    else if (['1°', '2°', '3°'].includes(nivel)) cicloSelect.value = 'I Ciclo';
    else if (['4°', '5°', '6°'].includes(nivel)) cicloSelect.value = 'II Ciclo';
    else if (['7°', '8°', '9°'].includes(nivel)) cicloSelect.value = 'III Ciclo';
  });

  // Mostrar "Otra metodología"
  metodologiaSelect.addEventListener('change', () => {
    otraMetodologia.style.display = metodologiaSelect.value === 'Otra' ? 'block' : 'none';
  });

// Cargar saberes al seleccionar área
areaSelect.addEventListener('change', () => {
  const nivel = nivelSelect.value;
  const area = areaSelect.value;
  saberesContainer.innerHTML = '';
  indicadoresList.innerHTML = '';
  document.getElementById('procedimentalSugerido').textContent = '—';
  document.getElementById('actitudinalSugerido').textContent = '—';
  errorSaberes.style.display = 'none';
  if (!nivel || !area) return;
  if (PNFT_DATA[nivel] && PNFT_DATA[nivel][area]) {
    const saberes = PNFT_DATA[nivel][area].saberes;
    saberes.forEach(saber => {
      // Verificar si existe recurso
      const tieneRecurso = typeof RECURSOS_POR_SABER !== 'undefined' &&
                           RECURSOS_POR_SABER[nivel] &&
                           RECURSOS_POR_SABER[nivel][area] &&
                           RECURSOS_POR_SABER[nivel][area][saber.nombre];
      
      let botonesRecursos = '';
      if (tieneRecurso) {
        const nombreArchivo = RECURSOS_POR_SABER[nivel][area][saber.nombre];
        const pdfUrl = `recursos/${encodeURIComponent(nivel)}/${encodeURIComponent(area)}/${nombreArchivo}.pdf`;
        botonesRecursos = `
          <span class="botones-recurso">
            <a href="${pdfUrl}" target="_blank" title="Ver guía"><i class="fas fa-eye"></i></a>
            <a href="${pdfUrl.replace('.pdf', '.pptx')}" download title="Descargar presentación"><i class="fas fa-download"></i></a>
          </span>
        `;
      }

      const label = document.createElement('label');
      label.className = 'saber-item';
      label.innerHTML = `
        <input type="checkbox" data-indicadores='${JSON.stringify(saber.indicadores)}' value="${saber.nombre}">
        ${saber.nombre}
        ${botonesRecursos}
      `;
      saberesContainer.appendChild(label);
    });
  }
});

  // Mostrar indicadores y sugerir saberes
  saberesContainer.addEventListener('change', () => {
    indicadoresList.innerHTML = '';
    let todosLosIndicadores = [];
    const checkboxes = saberesContainer.querySelectorAll('input[type="checkbox"]:checked');

    checkboxes.forEach(cb => {
      const indicadores = JSON.parse(cb.dataset.indicadores);
      todosLosIndicadores = [...todosLosIndicadores, ...indicadores];
      indicadores.forEach(texto => {
        const li = document.createElement('li');
        li.textContent = texto;
        indicadoresList.appendChild(li);
      });
    });

    const procedimental = sugerirProcedimental(checkboxes);
    const actitudinal = sugerirActitudinal(checkboxes);
    document.getElementById('procedimentalSugerido').textContent = procedimental;
    document.getElementById('actitudinalSugerido').textContent = actitudinal;
  });

  // Generar actividad
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const checkboxes = saberesContainer.querySelectorAll('input[type="checkbox"]:checked');
    if (checkboxes.length < 1) {
      errorSaberes.style.display = 'block';
      return;
    }
    errorSaberes.style.display = 'none';

    const nivel = nivelSelect.value;
    const area = areaSelect.value;
    const tema = temaInput ? temaInput.value.trim() : '';
    const saberesNombres = Array.from(checkboxes).map(cb => cb.value).join(', ');
    const eje = document.querySelector('input[name="eje"]:checked')?.value || 'No especificado';
    const metodologia = metodologiaSelect.value === 'Otra' ? otraMetodologia.value : metodologiaSelect.value;
    const tecnologia = document.querySelector('input[name="tecnologia"]:checked')?.value || 'No especificado';

    let todosLosIndicadores = [];
    if (PNFT_DATA[nivel] && PNFT_DATA[nivel][area]) {
      const saberesSeleccionados = saberesNombres.split(', ').map(s => s.trim());
      saberesSeleccionados.forEach(nombreSaber => {
        const saber = PNFT_DATA[nivel][area].saberes.find(s => s.nombre === nombreSaber);
        if (saber && saber.indicadores) {
          todosLosIndicadores = [...todosLosIndicadores, ...saber.indicadores];
        }
      });
    }

    ultimaActividad = generarActividadConIA(nivel, area, saberesNombres, eje, metodologia, tecnologia, tema, todosLosIndicadores);

    // Mostrar actividad
    historialActividades.innerHTML = `
      <div class="actividad-item">
        <h3>📌 ${ultimaActividad.titulo}</h3>
        <p><strong>Objetivo:</strong> ${ultimaActividad.objetivo}</p>
        <p><strong>Duración:</strong> ${ultimaActividad.duracion}</p>
        <p><strong>Materiales:</strong> ${ultimaActividad.materiales}</p>
        <h4>📝 Desarrollo:</h4>
        <ol>${ultimaActividad.desarrollo.map(paso => `<li>${paso}</li>`).join('')}</ol>
        <p><strong>Evaluación:</strong> ${ultimaActividad.evaluacion}</p>
        <p><strong>Indicadores:</strong> ${ultimaActividad.indicadores.join('; ')}</p>
      </div>
    `;
    resultadoDiv.style.display = 'block';

    // Mostrar botones
    btnLimpiar.style.display = 'inline-block';
    btnCopilot.style.display = 'inline-block';
    btnPDFIA.style.display = 'inline-block';
    if (nivel.includes('°') && parseInt(nivel) >= 7) {
      btnClassroom.style.display = 'inline-block';
    }
    btnGuardarModulo.style.display = 'inline-block';
    contenedorIA.style.display = 'block';
    contenedorIA.scrollIntoView({ behavior: 'smooth' });
  });

  // Botón Limpiar
  btnLimpiar.addEventListener('click', () => {
    historialActividades.innerHTML = '';
    resultadoDiv.style.display = 'none';
    contenedorIA.style.display = 'none';
    editorIA.value = '';
    btnLimpiar.style.display = 'none';
    btnCopilot.style.display = 'none';
    btnPDFIA.style.display = 'none';
    btnClassroom.style.display = 'none';
    btnGuardarModulo.style.display = 'none';
    ultimaActividad = null;
  });

  // Botón Copilot
  btnCopilot.addEventListener('click', () => {
    if (!ultimaActividad) return;
    const prompt = ultimaActividad.prompt || `Genera una actividad educativa para ${ultimaActividad.titulo}.`;
    const url = `https://copilot.microsoft.com/?q=${encodeURIComponent(prompt)}`;
    const newWindow = window.open(url, '_blank', 'noopener,noreferrer');
    if (!newWindow) alert("Por favor, permite ventanas emergentes.");
  });

  // PDF de la versión IA
  btnPDFIA.addEventListener('click', () => {
    const texto = editorIA.value.trim();
    if (!texto) {
      alert("⚠️ El área de texto está vacía. Pega primero la actividad mejorada.");
      return;
    }
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const margin = 15;
    const pageWidth = doc.internal.pageSize.width || doc.internal.pageSize.getWidth();
    const maxWidth = pageWidth - 2 * margin;
    let y = 20;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(12);
    const lines = doc.splitTextToSize(texto, maxWidth);
    lines.forEach(line => {
      if (y > 285) {
        doc.addPage();
        y = 20;
      }
      doc.text(line, margin, y);
      y += 7;
    });
    doc.save(`Actividad_IA_PNFT_${new Date().toISOString().slice(0,10)}.pdf`);
  });

  // Google Classroom (solo secundaria)
  btnClassroom.addEventListener('click', () => {
    if (!ultimaActividad) return;
    const title = encodeURIComponent(ultimaActividad.titulo);
    const description = encodeURIComponent(
      `Objetivo: ${ultimaActividad.objetivo}\nMateriales: ${ultimaActividad.materiales}\nEvaluación: ${ultimaActividad.evaluacion}`
    );
    const url = `https://classroom.google.com/u/0/?action=CREATE_ASSIGNMENT&title=${title}&description=${description}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  });

  // Guardar módulo completo
  btnGuardarModulo.addEventListener('click', () => {
    if (!ultimaActividad) {
      alert("⚠️ Primero genera una actividad.");
      return;
    }

    const datosModulo = {
      fechaGuardado: new Date().toISOString(),
      nivel: nivelSelect.value,
      ciclo: cicloSelect.value,
      area: areaSelect.value,
      temaEspecifico: temaInput.value.trim(),
      saberesSeleccionados: Array.from(
        saberesContainer.querySelectorAll('input[type="checkbox"]:checked')
      ).map(cb => cb.value),
      indicadores: ultimaActividad.indicadores,
      ejeTransversal: document.querySelector('input[name="eje"]:checked')?.value || '',
      metodologia: metodologiaSelect.value === 'Otra' 
        ? otraMetodologia.value 
        : metodologiaSelect.value,
      tecnologia: document.querySelector('input[name="tecnologia"]:checked')?.value || '',
      actividadGenerada: ultimaActividad,
      versionIA: editorIA.value || ''
    };

    const jsonStr = JSON.stringify(datosModulo, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Modulo_PNFT_${new Date().toISOString().slice(0,10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    alert("✅ ¡Módulo guardado! Revisa tu carpeta de Descargas.");
  });

  // Cargar módulo
  btnCargarModulo.addEventListener('click', () => {
    cargarModuloInput.click();
  });

  cargarModuloInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const datos = JSON.parse(event.target.result);
        
        // Rellenar formulario
        nivelSelect.value = datos.nivel || '';
        nivelSelect.dispatchEvent(new Event('change'));
        areaSelect.value = datos.area || '';
        areaSelect.dispatchEvent(new Event('change'));
        temaInput.value = datos.temaEspecifico || '';
        
        // Marcar saberes
        setTimeout(() => {
          datos.saberesSeleccionados?.forEach(nombre => {
            const checkbox = saberesContainer.querySelector(`input[value="${nombre}"]`);
            if (checkbox) checkbox.checked = true;
          });
          saberesContainer.dispatchEvent(new Event('change'));
        }, 300);

        // Rellenar radios y selects
        document.querySelector(`input[name="eje"][value="${datos.ejeTransversal}"]`)?.click();
        metodologiaSelect.value = datos.metodologia || '';
        if (datos.metodologia === 'Otra') {
          otraMetodologia.style.display = 'block';
          otraMetodologia.value = datos.otraMetodologia || '';
        }
        document.querySelector(`input[name="tecnologia"][value="${datos.tecnologia}"]`)?.click();

        // Restaurar actividad
        ultimaActividad = datos.actividadGenerada;
        historialActividades.innerHTML = `
          <div class="actividad-item">
            <h3>📌 ${ultimaActividad.titulo}</h3>
            <p><strong>Objetivo:</strong> ${ultimaActividad.objetivo}</p>
            <p><strong>Duración:</strong> ${ultimaActividad.duracion}</p>
            <p><strong>Materiales:</strong> ${ultimaActividad.materiales}</p>
            <h4>📝 Desarrollo:</h4>
            <ol>${ultimaActividad.desarrollo.map(paso => `<li>${paso}</li>`).join('')}</ol>
            <p><strong>Evaluación:</strong> ${ultimaActividad.evaluacion}</p>
            <p><strong>Indicadores:</strong> ${ultimaActividad.indicadores.join('; ')}</p>
          </div>
        `;
        resultadoDiv.style.display = 'block';

        // Restaurar versión IA
        if (datos.versionIA) {
          editorIA.value = datos.versionIA;
          contenedorIA.style.display = 'block';
        }

        // Mostrar botones
        btnLimpiar.style.display = 'inline-block';
        btnCopilot.style.display = 'inline-block';
        btnPDFIA.style.display = 'inline-block';
        btnGuardarModulo.style.display = 'inline-block';
        if (datos.nivel?.includes('°') && parseInt(datos.nivel) >= 7) {
          btnClassroom.style.display = 'inline-block';
        }

        alert("✅ Módulo cargado correctamente.");
      } catch (err) {
        alert("❌ Error al cargar el archivo. Asegúrate de que sea un .json válido.");
      }
    };
    reader.readAsText(file);
  });

  // Copiar versión IA
  btnCopiarIA.addEventListener('click', () => {
    if (!editorIA.value.trim()) {
      alert("⚠️ No hay texto para copiar.");
      return;
    }
    navigator.clipboard.writeText(editorIA.value).then(() => {
      alert("✅ Texto copiado al portapapeles.");
    });
  });
});

// === FUNCIONES DE SUGERENCIA Y GENERACIÓN ===
function sugerirProcedimental(checkboxes) {
  if (checkboxes.length === 0) return "—";
  const nombres = Array.from(checkboxes).map(cb => cb.value.toLowerCase());
  if (nombres.some(n => n.includes('algoritmo') || n.includes('programación') || n.includes('variable'))) {
    return "Formula algoritmos, programa, depura.";
  }
  if (nombres.some(n => n.includes('robot') || n.includes('sensor') || n.includes('actuador') || n.includes('domótica'))) {
    return "Construye prototipos, integra sensores y actuadores.";
  }
  if (nombres.some(n => n.includes('dato') || n.includes('visualización') || n.includes('recolección'))) {
    return "Organiza y visualiza datos, interpreta gráficos.";
  }
  if (nombres.some(n => n.includes('internet') || n.includes('huella') || n.includes('ética'))) {
    return "Maneja tecnologías de forma ética y segura.";
  }
  return "Reconoce patrones, abstrae, generaliza.";
}

function sugerirActitudinal(checkboxes) {
  if (checkboxes.length === 0) return "—";
  const nombres = Array.from(checkboxes).map(cb => cb.value.toLowerCase());
  if (nombres.some(n => n.includes('error') || n.includes('depura') || n.includes('algoritmo'))) {
    return "Aprender del error, tolerancia a la frustración.";
  }
  if (nombres.some(n => n.includes('colabora') || n.includes('equipo') || n.includes('grupo'))) {
    return "Colabora, comunica, piensa de forma creativa.";
  }
  return "Gusto por la precisión, flexibilidad para manejar problemas.";
}

function generarActividadConIA(nivel, area, saberes, eje, metodologia, tecnologia, tema = '', indicadores = []) {
  const procedimental = sugerirProcedimental(document.querySelectorAll('#saberesContainer input:checked'));
  const actitudinal = sugerirActitudinal(document.querySelectorAll('#saberesContainer input:checked'));

  const prompt = `Diseña una actividad educativa para el nivel ${nivel} en el área de ${area}, integrando los saberes conceptuales: ${saberes}. El eje transversal es ${eje}, la metodología es ${metodologia}, y se cuenta con tecnología: ${tecnologia}. ${tema ? `El tema específico es: ${tema}.` : ''} Incluye objetivo, duración, materiales, desarrollo paso a paso, evaluación e indicadores de logro.`;

  if (typeof PLANTILLAS_ACTIVIDADES !== 'undefined' && PLANTILLAS_ACTIVIDADES[nivel] && PLANTILLAS_ACTIVIDADES[nivel][area]) {
    let actividad = { ...PLANTILLAS_ACTIVIDADES[nivel][area] };
    if (tema) {
      actividad.titulo = `"${tema}" - ${actividad.titulo}`;
      actividad.objetivo = actividad.objetivo.replace('promueve el pensamiento computacional', `promueve el pensamiento computacional y el tema "${tema}"`);
    }
    actividad.indicadores = indicadores;
    actividad.procedimental = procedimental;
    actividad.actitudinal = actitudinal;
    actividad.prompt = prompt;
    return actividad;
  }

  return {
    titulo: tema ? `"${tema}" - Actividad de ${area} para ${nivel}` : `Actividad de ${area} para ${nivel}`,
    objetivo: `Integrar los saberes seleccionados (${saberes}) en una experiencia significativa que promueva el eje transversal de ${eje}.`,
    duracion: "40-80 minutos",
    materiales: tecnologia === 'Sí' ? "Dispositivos digitales, software educativo." : "Materiales físicos (cartulinas, fichas, marcadores).",
    desarrollo: [
      "Inicio (10 min): Activación de conocimientos previos sobre los saberes seleccionados.",
      "Desarrollo (30-50 min): Actividad práctica o proyecto guiado que integre los saberes.",
      "Cierre (10-20 min): Reflexión grupal y socialización de resultados."
    ],
    evaluacion: "Observación del proceso y producto final, valorando la aplicación de los saberes y la colaboración.",
    indicadores: indicadores,
    procedimental: procedimental,
    actitudinal: actitudinal,
    prompt: prompt
  };
}

const PLANTILLAS_ACTIVIDADES = {};
