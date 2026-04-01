const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
        Header, Footer, AlignmentType, HeadingLevel, BorderStyle, WidthType,
        ShadingType, PageNumber, PageBreak, LevelFormat, TableOfContents } = require('docx');

// ── Helpers ──
const CONTENT_W = 9360; // US Letter 1" margins
const border = { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" };
const borders = { top: border, bottom: border, left: border, right: border };
const accentBorder = { style: BorderStyle.SINGLE, size: 1, color: "1a365d" };
const accentBorders = { top: accentBorder, bottom: accentBorder, left: accentBorder, right: accentBorder };

function heading(text, level = HeadingLevel.HEADING_1) {
  return new Paragraph({ heading: level, children: [new TextRun(text)], spacing: { before: 300, after: 200 } });
}
function h2(text) { return heading(text, HeadingLevel.HEADING_2); }
function h3(text) { return heading(text, HeadingLevel.HEADING_3); }
function para(text, opts = {}) {
  const runs = text.split('**').map((part, i) =>
    new TextRun({ text: part, bold: i % 2 === 1, ...opts })
  );
  return new Paragraph({ children: runs, spacing: { after: 120 } });
}
function bullet(text, ref = "bullets", level = 0) {
  const runs = text.split('**').map((part, i) =>
    new TextRun({ text: part, bold: i % 2 === 1, size: 22 })
  );
  return new Paragraph({ numbering: { reference: ref, level }, children: runs, spacing: { after: 60 } });
}
function numbered(text, ref = "numbers", level = 0) {
  const runs = text.split('**').map((part, i) =>
    new TextRun({ text: part, bold: i % 2 === 1, size: 22 })
  );
  return new Paragraph({ numbering: { reference: ref, level }, children: runs, spacing: { after: 60 } });
}
function spacer() { return new Paragraph({ children: [], spacing: { after: 100 } }); }

function makeRow(cells, isHeader = false) {
  return new TableRow({
    children: cells.map((text, i) => new TableCell({
      borders: isHeader ? accentBorders : borders,
      width: { size: Math.floor(CONTENT_W / cells.length), type: WidthType.DXA },
      shading: isHeader ? { fill: "1a365d", type: ShadingType.CLEAR } : undefined,
      margins: { top: 60, bottom: 60, left: 100, right: 100 },
      children: [new Paragraph({ children: [new TextRun({ text: String(text), bold: isHeader, color: isHeader ? "FFFFFF" : "333333", size: 20, font: "Arial" })] })]
    }))
  });
}
function makeTable(headers, rows) {
  const colW = headers.map(() => Math.floor(CONTENT_W / headers.length));
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: colW,
    rows: [makeRow(headers, true), ...rows.map(r => makeRow(r))]
  });
}

// ── Build Document ──
const doc = new Document({
  styles: {
    default: { document: { run: { font: "Arial", size: 22, color: "333333" } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 36, bold: true, font: "Arial", color: "1a365d" },
        paragraph: { spacing: { before: 360, after: 200 }, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 28, bold: true, font: "Arial", color: "2a4a7f" },
        paragraph: { spacing: { before: 280, after: 160 }, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 24, bold: true, font: "Arial", color: "3a5a8f" },
        paragraph: { spacing: { before: 200, after: 120 }, outlineLevel: 2 } },
    ]
  },
  numbering: {
    config: [
      { reference: "bullets", levels: [
        { level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } },
        { level: 1, format: LevelFormat.BULLET, text: "\u25E6", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1440, hanging: 360 } } } },
      ]},
      { reference: "numbers", levels: [
        { level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } },
      ]},
      { reference: "numbers2", levels: [
        { level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } },
      ]},
      { reference: "numbers3", levels: [
        { level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } },
      ]},
      { reference: "numbers4", levels: [
        { level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } },
      ]},
      { reference: "numbers5", levels: [
        { level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } },
      ]},
    ]
  },
  sections: [
    // ═══════════ COVER PAGE ═══════════
    {
      properties: {
        page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } }
      },
      children: [
        spacer(), spacer(), spacer(), spacer(), spacer(), spacer(),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "CRM 321", size: 72, bold: true, font: "Arial", color: "1a365d" })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: [new TextRun({ text: "Soluciones Inmobiliarias", size: 36, font: "Arial", color: "666666" })] }),
        spacer(),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 100 }, children: [new TextRun({ text: "MANUAL DE USUARIO", size: 48, bold: true, font: "Arial", color: "1a365d" })] }),
        spacer(), spacer(),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "crm.321archlab.com", size: 24, color: "2a4a7f" })] }),
        spacer(), spacer(), spacer(), spacer(), spacer(), spacer(),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "321 Soluciones Inmobiliarias", size: 22, color: "666666" })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "Quito, Ecuador", size: 22, color: "666666" })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "Abril 2026 \u2014 Versi\u00f3n 1.0", size: 22, color: "666666" })] }),
      ]
    },

    // ═══════════ TOC + ALL CONTENT ═══════════
    {
      properties: {
        page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } }
      },
      headers: {
        default: new Header({ children: [
          new Paragraph({
            children: [new TextRun({ text: "CRM 321 \u2014 Manual de Usuario", size: 18, color: "999999", font: "Arial" })],
            alignment: AlignmentType.RIGHT,
            border: { bottom: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC", space: 4 } }
          })
        ]})
      },
      footers: {
        default: new Footer({ children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: "321 Soluciones Inmobiliarias \u2014 P\u00e1gina ", size: 18, color: "999999" }), new TextRun({ children: [PageNumber.CURRENT], size: 18, color: "999999" })]
          })
        ]})
      },
      children: [
        // TOC
        heading("Tabla de Contenidos"),
        new TableOfContents("Contenido", { hyperlink: true, headingStyleRange: "1-3" }),
        new Paragraph({ children: [new PageBreak()] }),

        // ═══════════ 1. INTRODUCCION ═══════════
        heading("1. Introducci\u00f3n"),
        para("El **CRM 321** es el sistema integral de gesti\u00f3n comercial de **321 Soluciones Inmobiliarias**. Centraliza la captaci\u00f3n, seguimiento, cotizaci\u00f3n y cierre de clientes para servicios de construcci\u00f3n, cargotectura, corretaje y administraci\u00f3n inmobiliaria en Ecuador."),
        spacer(),
        h2("1.1 Acceso al Sistema"),
        bullet("**URL**: crm.321archlab.com"),
        bullet("**Navegador recomendado**: Google Chrome o Microsoft Edge"),
        bullet("**Dispositivos**: Funciona en computadora, tablet y celular (responsive)"),
        spacer(),
        h2("1.2 Inicio de Sesi\u00f3n"),
        numbered("Ingrese a crm.321archlab.com"),
        numbered("Escriba su **email** y **contrase\u00f1a** proporcionados por el administrador"),
        numbered("Haga clic en **Iniciar Sesi\u00f3n**"),
        numbered("El sistema lo redirigir\u00e1 al Dashboard principal"),
        spacer(),
        h2("1.3 Roles de Usuario"),
        makeTable(
          ["Rol", "Descripci\u00f3n", "Accesos"],
          [
            ["Superadmin", "Control total del sistema", "Todo: agentes, leads, config, eliminar datos"],
            ["Admin", "Gesti\u00f3n operativa", "Todos los leads, crear agentes, reportes completos"],
            ["Agente", "Operaci\u00f3n de ventas", "Solo sus leads asignados, sus citas, reportes propios"],
          ]
        ),

        new Paragraph({ children: [new PageBreak()] }),

        // ═══════════ 2. NAVEGACION ═══════════
        heading("2. Navegaci\u00f3n del Sistema"),
        para("El men\u00fa lateral (sidebar) est\u00e1 organizado en **5 secciones l\u00f3gicas**:"),
        spacer(),
        makeTable(
          ["Secci\u00f3n", "M\u00f3dulos", "Prop\u00f3sito"],
          [
            ["Ventas", "Dashboard, Pipeline, Leads, Seguimientos, Citas", "Gesti\u00f3n comercial y cierre de ventas"],
            ["Cat\u00e1logo", "Propiedades, Base de Precios", "Inventario de inmuebles y precios de referencia"],
            ["Operaciones", "Obras, Admin Airbnb, 321 Post Pro", "Ejecuci\u00f3n de proyectos y operaciones"],
            ["An\u00e1lisis", "Reportes, Configuraci\u00f3n", "M\u00e9tricas y ajustes del sistema"],
            ["Admin", "Calculadora ROI, Agentes", "Solo visible para Admin y Superadmin"],
          ]
        ),
        para("En dispositivos m\u00f3viles, el men\u00fa se oculta autom\u00e1ticamente y se accede mediante el bot\u00f3n de hamburguesa (\u2630) en la esquina superior izquierda."),

        new Paragraph({ children: [new PageBreak()] }),

        // ═══════════ 3. DASHBOARD ═══════════
        heading("3. Dashboard"),
        para("El Dashboard es la pantalla principal del CRM. Muestra un resumen ejecutivo del estado comercial."),
        spacer(),
        h2("3.1 KPIs Principales"),
        bullet("**Leads activos**: Total de leads en etapas no cerradas"),
        bullet("**Valor del pipeline**: Suma de presupuestos estimados de leads activos"),
        bullet("**Revenue**: Monto total de deals cerrados ganados"),
        bullet("**Tasa de conversi\u00f3n**: Porcentaje de leads que llegan a cerrado_ganado"),
        spacer(),
        h2("3.2 Alertas Urgentes"),
        para("Panel rojo en la parte superior que muestra 4 tipos de alertas:"),
        makeTable(
          ["Alerta", "Condici\u00f3n", "Acci\u00f3n Requerida"],
          [
            ["Leads calientes sin contacto", "Temperatura caliente + sin contacto >48h", "Contactar inmediatamente"],
            ["Seguimientos vencidos", "Follow-ups programados no enviados", "Revisar secuencias activas"],
            ["Leads sin agente", "No tienen agente asignado", "Asignar a un agente"],
            ["Leads enfri\u00e1ndose", "Sin actividad >7 d\u00edas en secuencia", "Reactivar seguimiento"],
          ]
        ),

        new Paragraph({ children: [new PageBreak()] }),

        // ═══════════ 4. PIPELINE ═══════════
        heading("4. Pipeline"),
        para("Vista Kanban que muestra todos los leads organizados por etapa de venta."),
        spacer(),
        h2("4.1 Etapas del Pipeline"),
        makeTable(
          ["Etapa", "Significado", "Acci\u00f3n Autom\u00e1tica"],
          [
            ["Nuevo", "Lead reci\u00e9n captado, sin contactar", "Auto-asignaci\u00f3n de agente"],
            ["Contactado", "Primer contacto realizado", "Activa secuencia Post Contacto (5 pasos)"],
            ["Calificado", "Se valid\u00f3 inter\u00e9s y capacidad", "Ninguna"],
            ["Cotizado", "Se envi\u00f3 cotizaci\u00f3n formal", "Activa secuencia Post Cotizaci\u00f3n (5 pasos)"],
            ["Videollamada", "Reuni\u00f3n virtual realizada", "Activa secuencia Post Videollamada (9 pasos)"],
            ["Negociaci\u00f3n", "En proceso de cierre", "Ninguna"],
            ["Cerrado Ganado", "Venta exitosa", "Registra revenue"],
            ["Cerrado Perdido", "Venta perdida", "Registra motivo de p\u00e9rdida"],
          ]
        ),
        spacer(),
        h2("4.2 C\u00f3mo Mover un Lead"),
        numbered("Ubique la tarjeta del lead en la columna actual"),
        numbered("Arrastre la tarjeta (drag & drop) a la columna destino"),
        numbered("El sistema actualizar\u00e1 la etapa y activar\u00e1 automatizaciones si corresponde"),
        para("**Nota**: Cada columna muestra el n\u00famero de leads y el valor total del pipeline en esa etapa."),

        new Paragraph({ children: [new PageBreak()] }),

        // ═══════════ 5. LEADS ═══════════
        heading("5. Leads"),
        para("M\u00f3dulo central del CRM para la gesti\u00f3n de prospectos y clientes."),
        spacer(),
        h2("5.1 Crear un Lead"),
        para("Existen **3 formas** de crear leads:"),
        numbered("**Manual desde el CRM**: Bot\u00f3n \u201cNuevo Lead\u201d en la p\u00e1gina de Leads", "numbers2"),
        numbered("**Autom\u00e1tico v\u00eda WhatsApp**: Cuando un cliente escribe al WhatsApp Business, el sistema crea el lead autom\u00e1ticamente", "numbers2"),
        numbered("**Llamada entrante**: Si un n\u00famero desconocido llama al +18582983992, se crea un lead nuevo", "numbers2"),
        spacer(),
        h2("5.2 Buscar y Filtrar Leads"),
        bullet("**Por etapa**: Filtro dropdown (nuevo, contactado, cotizado, etc.)"),
        bullet("**Por temperatura**: Fr\u00edo, Tibio, Caliente"),
        bullet("**Por fuente**: Facebook, Instagram, WhatsApp, Referido, etc."),
        bullet("**Texto libre**: B\u00fasqueda por nombre, tel\u00e9fono o detalle de servicio"),
        spacer(),
        h2("5.3 Detalle del Lead"),
        para("Al hacer clic en un lead se accede a su perfil completo con las siguientes secciones:"),
        spacer(),
        h3("Informaci\u00f3n B\u00e1sica"),
        bullet("Nombre, tel\u00e9fono, email, c\u00e9dula/RUC"),
        bullet("Fuente de captaci\u00f3n (Facebook, WhatsApp, Referido, etc.)"),
        bullet("Agente asignado"),
        spacer(),
        h3("Clasificaci\u00f3n"),
        bullet("**Etapa**: Se cambia con selector dropdown"),
        bullet("**Temperatura**: Fr\u00edo (bajo inter\u00e9s), Tibio (inter\u00e9s medio), Caliente (listo para cerrar)"),
        bullet("**Scoring**: Necesidad (0-10) y Urgencia (0-10)"),
        spacer(),
        h3("Proyecto"),
        bullet("Tipo de servicio (construcci\u00f3n, cargotectura, corretaje, etc.)"),
        bullet("Detalle del servicio, presupuesto estimado"),
        bullet("Ubicaci\u00f3n del proyecto, metros cuadrados"),
        bullet("Tiene terreno (S\u00ed/No), Tiene financiamiento (S\u00ed/No)"),
        spacer(),
        h3("Cotizaci\u00f3n"),
        bullet("N\u00famero de cotizaci\u00f3n, monto, fecha"),
        bullet("Vinculada al m\u00f3dulo de cotizaciones"),
        spacer(),
        h3("Historial de Actividades"),
        para("Timeline cronol\u00f3gico con todos los eventos del lead:"),
        bullet("Mensajes WhatsApp enviados/recibidos"),
        bullet("Llamadas manuales e IA (con duraci\u00f3n y resumen)"),
        bullet("Videollamadas realizadas"),
        bullet("Cotizaciones generadas"),
        bullet("Seguimientos autom\u00e1ticos enviados"),
        bullet("Notas del agente"),
        spacer(),
        h2("5.4 Acciones sobre un Lead"),
        makeTable(
          ["Acci\u00f3n", "C\u00f3mo", "Resultado"],
          [
            ["Editar campos", "Clic en cualquier campo editable", "Guarda autom\u00e1ticamente"],
            ["Cambiar etapa", "Selector dropdown o drag en Pipeline", "Activa secuencia si aplica"],
            ["Cambiar temperatura", "Selector Fr\u00edo/Tibio/Caliente", "Actualiza clasificaci\u00f3n"],
            ["Asignar agente", "Selector de agentes", "El agente ver\u00e1 el lead en su lista"],
            ["Llamada IA", "Bot\u00f3n \u201cLlamada IA\u201d", "Retell AI llama al lead autom\u00e1ticamente"],
            ["Agendar cita", "Bot\u00f3n \u201cAgendar\u201d", "Crea cita + evento Google Calendar"],
            ["Enviar WhatsApp", "Bot\u00f3n WhatsApp", "Abre conversaci\u00f3n directa"],
            ["Crear cotizaci\u00f3n", "Bot\u00f3n \u201cCotizar\u201d", "Abre generador de cotizaci\u00f3n"],
            ["Activar secuencia", "Autom\u00e1tico al cambiar etapa", "Programa follow-ups WhatsApp"],
            ["Cancelar secuencia", "Bot\u00f3n en Seguimientos", "Cancela follow-ups pendientes"],
            ["Eliminar lead", "Bot\u00f3n eliminar (Admin+)", "Elimina permanentemente"],
          ]
        ),
        spacer(),
        h2("5.5 Auto-Asignaci\u00f3n"),
        para("Los leads que ingresan sin agente asignado se asignan autom\u00e1ticamente al primer administrador o superadmin activo del sistema."),
        spacer(),
        h2("5.6 Detecci\u00f3n Autom\u00e1tica de Servicio"),
        para("El sistema analiza el texto del mensaje del cliente y detecta autom\u00e1ticamente el tipo de servicio:"),
        makeTable(
          ["Palabras Clave", "Servicio Detectado"],
          [
            ["container, kaiyowai, cargotectura", "Cargotectura"],
            ["construc", "Construcci\u00f3n Convencional"],
            ["remodela, showroom", "Remodelaci\u00f3n"],
            ["dise\u00f1o", "Dise\u00f1o Arquitect\u00f3nico"],
            ["venta, casa, departamento, terreno", "Corretaje Venta"],
            ["arriendo, alquiler, airbnb", "Corretaje Arriendo"],
            ["aval\u00fao", "Aval\u00fao"],
            ["inspecci\u00f3n", "Inspecci\u00f3n"],
          ]
        ),

        new Paragraph({ children: [new PageBreak()] }),

        // ═══════════ 6. SEGUIMIENTOS AUTOMATICOS ═══════════
        heading("6. Seguimientos Autom\u00e1ticos"),
        para("El motor de seguimiento autom\u00e1tico es el coraz\u00f3n del sistema de ventas. Env\u00eda mensajes personalizados por WhatsApp generados por inteligencia artificial."),
        spacer(),
        h2("6.1 C\u00f3mo Funcionan"),
        numbered("Un lead cambia de etapa (ej: nuevo \u2192 contactado)", "numbers3"),
        numbered("El sistema detecta que la etapa tiene una secuencia asociada", "numbers3"),
        numbered("Se crean follow-ups programados en la base de datos", "numbers3"),
        numbered("Cada hora (9AM-8PM), n8n revisa si hay follow-ups vencidos", "numbers3"),
        numbered("GPT-4.1-mini genera un mensaje personalizado usando el contexto completo del lead", "numbers3"),
        numbered("El mensaje se env\u00eda por WhatsApp autom\u00e1ticamente", "numbers3"),
        numbered("Se registra en el historial del lead y en Chatwoot", "numbers3"),
        spacer(),
        h2("6.2 Secuencia Post Primer Contacto"),
        para("Se activa cuando un lead pasa a etapa **contactado**. 5 pasos en 30 d\u00edas."),
        makeTable(
          ["Paso", "D\u00eda", "Tema del Mensaje"],
          [
            ["1", "D\u00eda 1", "Proyecto similar + foto/render relevante"],
            ["2", "D\u00eda 3", "Contenido educativo: \u201c5 errores al construir\u201d"],
            ["3", "D\u00eda 7", "Check-in sin compromiso + resolver dudas"],
            ["4", "D\u00eda 14", "Caso de \u00e9xito / testimonio"],
            ["5", "D\u00eda 30", "\u00daltimo check-in + oferta de valor"],
          ]
        ),
        spacer(),
        h2("6.3 Secuencia Post Cotizaci\u00f3n"),
        para("Se activa cuando un lead pasa a etapa **cotizado**. 5 pasos en 15 d\u00edas."),
        makeTable(
          ["Paso", "D\u00eda", "Tema del Mensaje"],
          [
            ["1", "D\u00eda 1", "\u00bfPudiste revisar la propuesta?"],
            ["2", "D\u00eda 3", "Video/audio de Byron explicando punto clave"],
            ["3", "D\u00eda 5", "Comparativa de valor vs competencia"],
            ["4", "D\u00eda 10", "Invitaci\u00f3n a videollamada de 20 minutos"],
            ["5", "D\u00eda 15", "Testimonio o foto de obra similar terminada"],
          ]
        ),
        spacer(),
        h2("6.4 Secuencia Post Videollamada"),
        para("Se activa cuando un lead pasa a etapa **videollamada**. 9 pasos en 50 d\u00edas."),
        makeTable(
          ["Paso", "D\u00eda", "Tema del Mensaje"],
          [
            ["1", "2 horas despu\u00e9s", "Resumen escrito + pr\u00f3ximos pasos"],
            ["2", "D\u00eda 2", "Idea de valor personalizada para su proyecto"],
            ["3", "D\u00eda 5", "Contenido que ataque objeci\u00f3n espec\u00edfica"],
            ["4", "D\u00eda 8", "Fotos de avance de obra actual"],
            ["5", "D\u00eda 12", "\u00bfHas avanzado con la decisi\u00f3n?"],
            ["6", "D\u00eda 18", "Caso similar: cliente con misma duda"],
            ["7", "D\u00eda 25", "Contacto directo Byron (llamada/audio)"],
            ["8", "D\u00eda 35", "Seguimos disponibles, proyecto guardado"],
            ["9", "D\u00eda 50", "Reactivaci\u00f3n con novedad"],
          ]
        ),
        spacer(),
        h2("6.5 Horario de Env\u00edo"),
        bullet("Los mensajes se env\u00edan a las **9:00 AM hora Ecuador**"),
        bullet("Solo se procesan en **horario laboral** (8AM - 8PM)"),
        bullet("Si un lead fue contactado en las \u00faltimas 24 horas, se env\u00eda como mensaje libre"),
        bullet("Si pas\u00f3 m\u00e1s de 24 horas, se env\u00eda como template aprobado de WhatsApp"),
        spacer(),
        h2("6.6 Cancelar una Secuencia"),
        numbered("Vaya a **Seguimientos** en el men\u00fa lateral", "numbers4"),
        numbered("Encuentre el lead con secuencia activa", "numbers4"),
        numbered("Haga clic en **Cancelar Secuencia**", "numbers4"),
        numbered("Todos los follow-ups pendientes se cancelar\u00e1n y se registrar\u00e1 en el historial", "numbers4"),

        new Paragraph({ children: [new PageBreak()] }),

        // ═══════════ 7. CITAS ═══════════
        heading("7. Citas"),
        para("Sistema completo de gesti\u00f3n de reuniones con sincronizaci\u00f3n autom\u00e1tica a Google Calendar."),
        spacer(),
        h2("7.1 Crear una Cita"),
        numbered("Haga clic en el bot\u00f3n **+ Nueva Cita**", "numbers5"),
        numbered("Seleccione el **tipo**: Presencial, Videollamada o Tel\u00e9fono", "numbers5"),
        numbered("Ingrese **fecha y hora**", "numbers5"),
        numbered("Defina la **duraci\u00f3n** (minutos, por defecto 30)", "numbers5"),
        numbered("Si es presencial, ingrese la **ubicaci\u00f3n**", "numbers5"),
        numbered("Agregue **notas** opcionales", "numbers5"),
        numbered("Haga clic en **Crear Cita**", "numbers5"),
        para("La cita se crea en el CRM y autom\u00e1ticamente en Google Calendar."),
        spacer(),
        h2("7.2 Estados de Citas"),
        makeTable(
          ["Estado", "Significado", "Color"],
          [
            ["Programada", "Agendada, pendiente de confirmaci\u00f3n", "Azul"],
            ["Confirmada", "El cliente confirm\u00f3 asistencia", "Verde"],
            ["Completada", "La reuni\u00f3n se realiz\u00f3", "Gris"],
            ["Cancelada", "Se cancel\u00f3 la cita", "Rojo"],
            ["No asisti\u00f3", "El cliente no se present\u00f3", "Amarillo"],
          ]
        ),
        spacer(),
        h2("7.3 Acciones sobre Citas"),
        bullet("**Editar**: Icono de l\u00e1piz \u2014 abre modal con datos pre-llenados"),
        bullet("**Eliminar**: Icono de basura \u2014 con confirmaci\u00f3n"),
        bullet("**Confirmar**: Bot\u00f3n directo para cambiar a \u201cConfirmada\u201d"),
        bullet("**Completar**: Bot\u00f3n directo para marcar como \u201cCompletada\u201d"),
        bullet("**No asisti\u00f3**: Bot\u00f3n para registrar ausencia"),
        bullet("**Cancelar**: Bot\u00f3n para cancelar la cita"),
        bullet("**Google Calendar**: Link directo al evento en Calendar"),
        spacer(),
        h2("7.4 Vistas"),
        bullet("**Pr\u00f3ximas**: Agrupadas por Hoy, Ma\u00f1ana, Esta Semana, Pr\u00f3ximamente. Citas vencidas se resaltan en rojo."),
        bullet("**Todas**: Lista completa de citas"),
        bullet("**Completadas**: Solo citas finalizadas"),

        new Paragraph({ children: [new PageBreak()] }),

        // ═══════════ 8. PROPIEDADES ═══════════
        heading("8. Propiedades"),
        para("Inventario de inmuebles disponibles para venta, arriendo o gesti\u00f3n."),
        spacer(),
        h2("8.1 Campos de una Propiedad"),
        bullet("**C\u00f3digo de referencia**: Identificador \u00fanico"),
        bullet("**Tipo**: Casa, Apartamento, Terreno, Oficina, Local Comercial, etc."),
        bullet("**Ubicaci\u00f3n**: Direcci\u00f3n completa"),
        bullet("**\u00c1rea construida y terreno**: En metros cuadrados"),
        bullet("**Habitaciones, ba\u00f1os, estacionamientos**: Conteo"),
        bullet("**Precio de venta y arriendo**: En USD"),
        bullet("**Estado**: Disponible, Vendido, Arrendado, Reservado"),
        bullet("**Propietario**: Nombre del due\u00f1o"),
        bullet("**Fotos/Videos**: Links a contenido multimedia"),
        spacer(),
        h2("8.2 Acciones"),
        bullet("Crear, editar, eliminar propiedades"),
        bullet("Buscar y filtrar por tipo, estado, ubicaci\u00f3n, precio"),

        new Paragraph({ children: [new PageBreak()] }),

        // ═══════════ 9. BASE DE PRECIOS ═══════════
        heading("9. Base de Precios (Cat\u00e1logo)"),
        para("Cat\u00e1logo profesional de rubros de construcci\u00f3n con precios de referencia basados en CAMICON y Colegio de Arquitectos del Ecuador."),
        spacer(),
        h2("9.1 B\u00fasqueda de Rubros"),
        bullet("Barra de b\u00fasqueda con autocompletado"),
        bullet("Filtro por categor\u00eda y subcategor\u00eda"),
        bullet("Cada rubro muestra: c\u00f3digo, descripci\u00f3n, unidad, costo material, mano de obra, equipo, costo directo total"),
        spacer(),
        h2("9.2 Calculadora CAE"),
        para("Calcula el Costo-Arancel-Emolumento para presupuestos profesionales. Se integra directamente con el generador de cotizaciones."),

        new Paragraph({ children: [new PageBreak()] }),

        // ═══════════ 10. COTIZACIONES ═══════════
        heading("10. Cotizaciones"),
        para("Generador de propuestas econ\u00f3micas profesionales vinculadas a leads."),
        spacer(),
        bullet("**\u00cdtems de l\u00ednea**: Concepto, descripci\u00f3n, cantidad, precio unitario"),
        bullet("**Insertar desde cat\u00e1logo**: B\u00fasqueda de rubros y adici\u00f3n autom\u00e1tica"),
        bullet("**C\u00e1lculos autom\u00e1ticos**: Subtotal, IVA (15%), Total"),
        bullet("**Generar PDF**: Descarga con membrete profesional"),
        bullet("**Compartir por WhatsApp**: Env\u00edo directo al lead"),
        bullet("**Editar/eliminar \u00edtems**: Gesti\u00f3n completa"),

        new Paragraph({ children: [new PageBreak()] }),

        // ═══════════ 11. OBRAS ═══════════
        heading("11. Obras (Seguimiento de Construcci\u00f3n)"),
        para("Sistema completo de seguimiento de proyectos de construcci\u00f3n con 8 sub-m\u00f3dulos."),
        spacer(),
        h2("11.1 Crear una Obra"),
        bullet("Nombre del proyecto, cliente asociado"),
        bullet("Presupuesto preliminar y definitivo"),
        bullet("Fechas de inicio y fin estimadas"),
        bullet("Ubicaci\u00f3n del proyecto"),
        bullet("Estados: Planificaci\u00f3n, En Curso, Pausada, Completada, Cancelada"),
        spacer(),
        h2("11.2 Fases de Obra"),
        para("Cada obra se divide en fases con seguimiento de progreso:"),
        bullet("Crear m\u00faltiples fases por proyecto"),
        bullet("Editar porcentaje de avance (0-100%)"),
        bullet("Estado por fase: Pendiente, En Curso, Completada"),
        bullet("Fechas de inicio y fin por fase"),
        spacer(),
        h2("11.3 Sub-M\u00f3dulos de Obra"),
        spacer(),
        h3("Registros (Bit\u00e1cora)"),
        bullet("Tipos: diario, inspecci\u00f3n, novedad, etc."),
        bullet("Texto descriptivo + fotos adjuntas"),
        bullet("Autor y fecha autom\u00e1ticos"),
        spacer(),
        h3("Documentos"),
        bullet("Clasificados por tipo: contrato, plano, factura, permiso, etc."),
        bullet("Subir, descargar, eliminar archivos"),
        spacer(),
        h3("Proveedores"),
        bullet("Nombre, contacto, servicio/producto, condiciones de pago"),
        bullet("Estado: activo, inactivo"),
        spacer(),
        h3("Entregas"),
        bullet("Tracking de entregas de proveedores"),
        bullet("Cantidad, fecha, estado (entregado, parcial, pendiente)"),
        spacer(),
        h3("Pagos"),
        bullet("Registro por proveedor: monto, fecha, estado"),
        bullet("Estados: pagado, pendiente, vencido"),
        bullet("Resumen: total pagado, pendiente, vencido"),
        spacer(),
        h3("Personal"),
        bullet("Registro de trabajadores: nombre, rol, contacto, estado"),
        spacer(),
        h3("Asistencia"),
        bullet("Control diario por trabajador"),
        bullet("Estados: presente, ausente, justificado"),
        spacer(),
        h3("Checklists"),
        bullet("Listas de verificaci\u00f3n por fase de obra"),
        bullet("Marcar tareas como completadas"),
        spacer(),
        h2("11.4 Portal P\u00fablico de Obra"),
        para("Cada obra puede generar un **link p\u00fablico con token** que se comparte con el cliente para que vea el avance de su proyecto sin necesidad de cuenta en el CRM."),

        new Paragraph({ children: [new PageBreak()] }),

        // ═══════════ 12. ADMIN AIRBNB ═══════════
        heading("12. Admin Airbnb"),
        para("Sistema de administraci\u00f3n de propiedades para alquiler temporal (Airbnb, Booking, etc.)."),
        spacer(),
        h2("12.1 Sub-M\u00f3dulos"),
        makeTable(
          ["M\u00f3dulo", "Funci\u00f3n"],
          [
            ["Propiedades", "Crear/editar propiedades base para administraci\u00f3n"],
            ["Unidades", "Habitaciones o departamentos dentro de cada propiedad"],
            ["Inventario", "Control de items por categor\u00eda, stock, condici\u00f3n, costo"],
            ["Documentos", "Contratos, facturas, con fechas de vencimiento"],
            ["Pagos de Servicios", "Agua, luz, internet \u2014 monto, fecha, estado"],
            ["Mantenimiento", "Tipo, prioridad, contratista, costo, estado"],
            ["Personal", "Limpieza, mantenimiento \u2014 rol, contacto, horario"],
            ["Novedades", "Registro de eventos relevantes por propiedad"],
            ["Sincronizaci\u00f3n iCal", "Importar reservas desde Airbnb autom\u00e1ticamente"],
          ]
        ),
        spacer(),
        h2("12.2 Sincronizaci\u00f3n iCal"),
        para("Importa autom\u00e1ticamente las reservas desde Airbnb u otras plataformas usando la URL de calendario iCal. Se muestran estad\u00edsticas de importaci\u00f3n."),

        new Paragraph({ children: [new PageBreak()] }),

        // ═══════════ 13. POST PRO ═══════════
        heading("13. 321 Post Pro"),
        para("Generador de contenido para redes sociales con asistencia de inteligencia artificial."),
        spacer(),
        bullet("**Generar**: Crea captions con IA a partir de fotos/informaci\u00f3n de propiedades"),
        bullet("**Historial**: Registro de publicaciones realizadas con fecha, URL, estado"),
        bullet("**Alertas**: Notificaciones de errores o pendientes de publicaci\u00f3n"),
        bullet("**Instagram**: Integraci\u00f3n directa para publicaci\u00f3n"),

        new Paragraph({ children: [new PageBreak()] }),

        // ═══════════ 14. REPORTES ═══════════
        heading("14. Reportes"),
        para("M\u00f3dulo de an\u00e1lisis con m\u00e9tricas de rendimiento comercial."),
        spacer(),
        h2("14.1 M\u00e9tricas Disponibles"),
        bullet("Total de leads, valor del pipeline, revenue total"),
        bullet("Leads por fuente de captaci\u00f3n (gr\u00e1fico)"),
        bullet("Distribuci\u00f3n por temperatura (fr\u00edo/tibio/caliente)"),
        bullet("Tendencias mensuales de leads y revenue"),
        bullet("Seguimientos enviados"),
        spacer(),
        h2("14.2 Rendimiento por Agente"),
        para("Para cada agente muestra: leads asignados, leads activos, valor de pipeline, deals cerrados, revenue generado, tasa de conversi\u00f3n, seguimientos enviados."),
        spacer(),
        h2("14.3 Exportaci\u00f3n"),
        bullet("Exportar reportes en **CSV** o **PDF**"),

        new Paragraph({ children: [new PageBreak()] }),

        // ═══════════ 15. GESTION DE AGENTES ═══════════
        heading("15. Gesti\u00f3n de Agentes (Admin)"),
        para("Solo visible para **Admin** y **Superadmin**. Permite administrar los usuarios del sistema."),
        spacer(),
        h2("15.1 Crear un Agente"),
        numbered("Haga clic en **Nuevo Agente**"),
        numbered("Complete: nombre, email, contrase\u00f1a (m\u00edn. 6 caracteres), rol"),
        numbered("Solo un Superadmin puede crear otros Superadmins"),
        numbered("Haga clic en **Crear Agente**"),
        spacer(),
        h2("15.2 Acciones"),
        makeTable(
          ["Acci\u00f3n", "Qui\u00e9n puede", "Qu\u00e9 hace"],
          [
            ["Cambiar rol", "Admin / Superadmin", "Cambia entre Agente, Admin, Superadmin"],
            ["Desactivar", "Admin / Superadmin", "Soft delete: el agente no puede iniciar sesi\u00f3n, datos se mantienen"],
            ["Activar", "Admin / Superadmin", "Reactiva un agente desactivado"],
            ["Eliminar", "Solo Superadmin", "Eliminaci\u00f3n permanente. Desasigna leads autom\u00e1ticamente"],
          ]
        ),

        new Paragraph({ children: [new PageBreak()] }),

        // ═══════════ 16. CALCULADORA ROI ═══════════
        heading("16. Calculadora ROI"),
        spacer(),
        h2("16.1 Panel de Administraci\u00f3n (Admin)"),
        para("Accesible desde el men\u00fa Admin \u2192 Calculadora ROI. Permite gestionar las unidades que ven los clientes."),
        bullet("**Crear unidad**: Nombre, precio, m\u00b2, tarifa noche sugerida, orden, estado"),
        bullet("**Im\u00e1genes**: Agregar m\u00faltiples URLs (auto-conversi\u00f3n Google Drive). Preview en miniatura."),
        bullet("**Editar/Eliminar**: Todas las acciones inline"),
        bullet("**Activar/Desactivar**: Toggle sin eliminar datos"),
        bullet("**Ver como cliente**: Bot\u00f3n que abre la calculadora p\u00fablica"),
        spacer(),
        h2("16.2 Calculadora P\u00fablica"),
        para("P\u00e1gina p\u00fablica (sin login) para que inversores simulen el retorno de inversi\u00f3n en containers/Airbnb."),
        spacer(),
        h3("Selector de Unidad"),
        bullet("Tarjetas con imagen, nombre, m\u00b2, precio"),
        bullet("Galer\u00eda de im\u00e1genes con carrusel (flechas + thumbnails)"),
        bullet("Lightbox fullscreen al hacer clic en imagen"),
        bullet("Opci\u00f3n \u201cPersonalizado\u201d para definir precio y m\u00b2 propios"),
        spacer(),
        h3("Configuraci\u00f3n de Simulaci\u00f3n"),
        bullet("**Ubicaci\u00f3n**: Playa (65% ocupaci\u00f3n), Sierra (55%), Oriente (50%)"),
        bullet("**Tarifa por noche**: Slider ajustable"),
        bullet("**Plan de administraci\u00f3n 321**: Ninguno (0%), B\u00e1sico (15%), Est\u00e1ndar (25%), Premium (30%)"),
        bullet("**Gastos operativos**: Slider de gastos mensuales"),
        bullet("**Financiamiento**: Contado o Cr\u00e9dito Bancario (entrada, tasa, plazo)"),
        spacer(),
        h3("Resultados"),
        bullet("Ingreso bruto mensual y anual"),
        bullet("Desglose: gastos, administraci\u00f3n, cuota bancaria"),
        bullet("Ingreso neto y ROI anual"),
        bullet("Comparativa Container vs Plazo Fijo (5.5%)"),
        bullet("Proyecci\u00f3n a 10 a\u00f1os con apreciaci\u00f3n (3%)"),
        spacer(),
        h3("Captura de Lead"),
        bullet("Formulario nombre + tel\u00e9fono antes del CTA"),
        bullet("Modal para agendar videollamada"),
        bullet("Descarga PDF con resumen completo"),
        bullet("Link directo a WhatsApp para consultas"),

        new Paragraph({ children: [new PageBreak()] }),

        // ═══════════ 17. LLAMADAS IA ═══════════
        heading("17. Llamadas con Inteligencia Artificial (Retell)"),
        para("Sistema de llamadas automatizadas con agentes de voz IA que hablan en espa\u00f1ol."),
        spacer(),
        h2("17.1 Llamada Saliente"),
        numbered("Abra el detalle de un lead"),
        numbered("Haga clic en **Llamada IA**"),
        numbered("El sistema llama al tel\u00e9fono del lead autom\u00e1ticamente"),
        numbered("El agente IA (voz Alejandro) habla con el lead usando su contexto completo"),
        numbered("Al finalizar, se guarda un resumen en las notas del lead"),
        spacer(),
        h2("17.2 Llamada Entrante"),
        para("Cuando un lead llama al n\u00famero **+1 (858) 298-3992**:"),
        bullet("Contesta el agente IA \u201cClaudia\u201d (RECEPCI\u00d3N 321 INMO)"),
        bullet("Si el n\u00famero no existe en el CRM, se crea un lead nuevo autom\u00e1ticamente"),
        bullet("El agente puede agendar citas durante la llamada"),
        bullet("Se registra transcripci\u00f3n y resumen en el lead"),
        spacer(),
        h2("17.3 Variables Din\u00e1micas"),
        para("El agente IA recibe autom\u00e1ticamente el contexto del lead:"),
        bullet("Nombre, etapa, temperatura, presupuesto"),
        bullet("Tipo de servicio, ubicaci\u00f3n, metros cuadrados"),
        bullet("Historial de notas y conversaciones previas"),
        bullet("Objetivo de la llamada seg\u00fan la etapa (presentar, dar seguimiento, cerrar)"),
        spacer(),
        h2("17.4 Auto-Avance"),
        para("Si una llamada saliente a un lead \u201cnuevo\u201d es exitosa, el sistema autom\u00e1ticamente:"),
        bullet("Avanza el lead a etapa \u201ccontactado\u201d"),
        bullet("Activa la secuencia Post Primer Contacto"),

        new Paragraph({ children: [new PageBreak()] }),

        // ═══════════ 18. INTEGRACIONES ═══════════
        heading("18. Integraciones"),
        makeTable(
          ["Integraci\u00f3n", "Funci\u00f3n", "Configuraci\u00f3n"],
          [
            ["WhatsApp Business", "Env\u00edo de mensajes autom\u00e1ticos y manuales", "Via Meta Graph API + templates aprobados"],
            ["Google Calendar", "Sincronizaci\u00f3n de citas, verificaci\u00f3n de disponibilidad", "Service Account con acceso al calendario"],
            ["Retell AI", "Llamadas de voz con IA (salientes + entrantes)", "API Key + Agent IDs en Vercel"],
            ["Chatwoot", "Historial de conversaciones WhatsApp", "Railway deployment + API token"],
            ["n8n", "Orquestaci\u00f3n de workflows automatizados", "Railway deployment + webhooks"],
            ["OpenAI", "Generaci\u00f3n de mensajes personalizados con IA", "GPT-4.1-mini via API"],
          ]
        ),

        new Paragraph({ children: [new PageBreak()] }),

        // ═══════════ 19. ROLES Y PERMISOS ═══════════
        heading("19. Roles y Permisos (Detalle)"),
        makeTable(
          ["Funcionalidad", "Agente", "Admin", "Superadmin"],
          [
            ["Ver Dashboard", "\u2713", "\u2713", "\u2713"],
            ["Ver Pipeline", "\u2713 (sus leads)", "\u2713 (todos)", "\u2713 (todos)"],
            ["Crear Leads", "\u2713", "\u2713", "\u2713"],
            ["Editar Leads", "\u2713 (sus leads)", "\u2713 (todos)", "\u2713 (todos)"],
            ["Eliminar Leads", "\u2717", "\u2717", "\u2713"],
            ["Ver Seguimientos", "\u2713 (sus leads)", "\u2713 (todos)", "\u2713 (todos)"],
            ["Gestionar Citas", "\u2713 (sus citas)", "\u2713 (todas)", "\u2713 (todas)"],
            ["Ver Propiedades", "\u2713", "\u2713", "\u2713"],
            ["Gestionar Obras", "\u2713", "\u2713", "\u2713"],
            ["Admin Airbnb", "\u2713", "\u2713", "\u2713"],
            ["Ver Reportes", "\u2713 (propios)", "\u2713 (completos)", "\u2713 (completos)"],
            ["Crear Agentes", "\u2717", "\u2713", "\u2713"],
            ["Eliminar Agentes", "\u2717", "\u2717", "\u2713"],
            ["Calculadora ROI (Admin)", "\u2717", "\u2713", "\u2713"],
            ["Configuraci\u00f3n", "\u2713", "\u2713", "\u2713"],
          ]
        ),

        new Paragraph({ children: [new PageBreak()] }),

        // ═══════════ 20. GLOSARIO ═══════════
        heading("20. Glosario"),
        makeTable(
          ["T\u00e9rmino", "Definici\u00f3n"],
          [
            ["Lead", "Prospecto o contacto interesado en un servicio de 321"],
            ["Pipeline", "Embudo de ventas visual con todas las etapas del proceso comercial"],
            ["Stage (Etapa)", "Fase actual del lead en el proceso de venta"],
            ["Temperatura", "Nivel de inter\u00e9s del lead: Fr\u00edo, Tibio, Caliente"],
            ["Secuencia", "Serie autom\u00e1tica de mensajes WhatsApp programados"],
            ["Follow-up", "Mensaje de seguimiento individual dentro de una secuencia"],
            ["Scoring", "Puntuaci\u00f3n de necesidad (0-10) y urgencia (0-10) del lead"],
            ["Webhook", "Punto de conexi\u00f3n entre sistemas que env\u00eda datos autom\u00e1ticamente"],
            ["n8n", "Plataforma de automatizaci\u00f3n que orquesta los workflows"],
            ["Retell AI", "Servicio de llamadas de voz con inteligencia artificial"],
            ["Chatwoot", "Plataforma de gesti\u00f3n de conversaciones de WhatsApp"],
            ["CRM", "Customer Relationship Management \u2014 sistema de gesti\u00f3n de clientes"],
            ["ROI", "Return on Investment \u2014 retorno de la inversi\u00f3n"],
            ["CAE", "Costo-Arancel-Emolumento \u2014 metodolog\u00eda de presupuesto de construcci\u00f3n"],
            ["iCal", "Formato est\u00e1ndar de calendario para sincronizaci\u00f3n de reservas"],
            ["Cargotectura", "Construcci\u00f3n con containers mar\u00edtimos reutilizados"],
            ["RLS", "Row Level Security \u2014 seguridad a nivel de fila en la base de datos"],
          ]
        ),

        new Paragraph({ children: [new PageBreak()] }),

        // ═══════════ 21. FAQ ═══════════
        heading("21. Preguntas Frecuentes (FAQ)"),
        spacer(),
        h2("\u00bfC\u00f3mo recupero mi contrase\u00f1a?"),
        para("Contacte al administrador del sistema. Solo un Admin o Superadmin puede restablecer contrase\u00f1as."),
        spacer(),
        h2("\u00bfPor qu\u00e9 no veo todos los leads?"),
        para("Si su rol es **Agente**, solo ver\u00e1 los leads asignados a usted. Pida a un administrador que le asigne leads adicionales."),
        spacer(),
        h2("\u00bfPuedo cancelar un seguimiento autom\u00e1tico?"),
        para("S\u00ed. Vaya a **Seguimientos** en el men\u00fa, encuentre el lead y haga clic en **Cancelar Secuencia**. Los mensajes pendientes no se enviar\u00e1n."),
        spacer(),
        h2("\u00bfLas llamadas IA funcionan con n\u00fameros de Ecuador?"),
        para("S\u00ed. El sistema soporta llamadas a n\u00fameros +593 (Claro, Movistar, CNT). Las llamadas son realizadas por agentes de voz IA que hablan en espa\u00f1ol."),
        spacer(),
        h2("\u00bfC\u00f3mo agrego im\u00e1genes a las unidades ROI?"),
        para("Vaya a **Admin \u2192 Calculadora ROI**, edite una unidad y pegue URLs de im\u00e1genes. Los links de Google Drive se convierten autom\u00e1ticamente."),
        spacer(),
        h2("\u00bfC\u00f3mo comparto el avance de una obra con el cliente?"),
        para("En el detalle de la obra, genere un **link p\u00fablico con token**. El cliente podr\u00e1 ver el progreso sin necesidad de cuenta en el CRM."),
        spacer(),
        h2("\u00bfQu\u00e9 pasa si elimino un agente?"),
        para("Solo un Superadmin puede eliminar agentes permanentemente. Al eliminar, todos los leads asignados a ese agente quedan sin asignar y deben reasignarse manualmente."),

        spacer(), spacer(),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 400 },
          border: { top: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC", space: 8 } },
          children: [new TextRun({ text: "321 Soluciones Inmobiliarias \u2014 Quito, Ecuador", size: 20, color: "999999", italics: true })]
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: "crm.321archlab.com \u2014 +593 96 398 7124", size: 20, color: "999999", italics: true })]
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: "Documento generado autom\u00e1ticamente \u2014 Abril 2026", size: 18, color: "BBBBBB" })]
        }),
      ]
    }
  ]
});

// Generate
Packer.toBuffer(doc).then(buffer => {
  fs.writeFileSync("C:/dev/crm-321/docs/Manual_Usuario_CRM_321.docx", buffer);
  console.log("Manual generado exitosamente: docs/Manual_Usuario_CRM_321.docx");
  console.log("Tamano:", (buffer.length / 1024).toFixed(1), "KB");
});
