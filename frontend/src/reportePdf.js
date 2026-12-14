import { PDFDocument, registerStdFonts } from "pdfkit";
import Helvetica from "pdfkit/standard-fonts/Helvetica";
import HelveticaBold from "pdfkit/standard-fonts/HelveticaBold";

// Registramos las fuentes estándar para que PDFKit funcione en el navegador
registerStdFonts(Helvetica, HelveticaBold);

const MESES_LARGO = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const formatearFecha = (iso) => {
  const [anio, mes, dia] = String(iso).split("-");
  return `${Number(dia)} de ${MESES_LARGO[Number(mes) - 1]} de ${anio}`;
};

// =====================================================================
// REPORTE EN PDF 
// =====================================================================
export async function generarReportePDF(reporte, usuarioActual, descargar = descargarEnNavegador) {
  const resumen = reporte.resumen;
  const horasVol = reporte.horasPorVoluntario.map((v) => ({ etiqueta: v.voluntario, valor: v.horas }));
  const proyectos = reporte.proyectosPorEstado.map((p) => ({ etiqueta: p.estado, valor: p.cantidad }));
  const donaciones = reporte.donacionesPorTipo;
  const totalHoras = horasVol.reduce((suma, v) => suma + v.valor, 0);

  const doc = new PDFDocument({ size: "LETTER", margin: 50 });
  const chunks = [];

  // Guardamos los fragmentos binarios del PDF 
  doc.on("data", (chunk) => chunks.push(chunk));

  const descargaLista = new Promise((resolve) => {
    doc.on("end", () => {
      descargar(new Blob(chunks, { type: "application/pdf" }), `Reporte-Impacto-LBV-${reporte.fecha}.pdf`);
      resolve();
    });
  });

  // Si no cabe el siguiente bloque, se abre una página nueva
  let y = 0;
  const asegurarEspacio = (alto) => {
    if (y + alto > 720) {
      doc.addPage();
      y = 50;
    }
  };
  const titulo = (texto) => {
    asegurarEspacio(40);
    doc.fillColor("#1e3a8a").font("Helvetica-Bold").fontSize(11).text(texto, 50, y);
    y += 18;
  };
  const encabezadoTabla = (columnas) => {
    asegurarEspacio(50);
    doc.rect(50, y, 512, 24).fill("#1e3a8a");
    doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(9.5);
    columnas.forEach((c) => doc.text(c.texto, c.x, y + 7, { width: c.ancho, align: c.align || "left" }));
    y += 24;
  };
  const filaTabla = (indice, celdas) => {
    asegurarEspacio(26);
    doc.rect(50, y, 512, 24).fillAndStroke(indice % 2 === 0 ? "#ffffff" : "#f1f5f9", "#cbd5e1");
    doc.fillColor("#1e293b").font("Helvetica").fontSize(9.5);
    celdas.forEach((c) => doc.text(c.texto, c.x, y + 7, { width: c.ancho, align: c.align || "left" }));
    y += 24;
  };

  // 1. Cabecera institucional (fondo azul marino y franja amarilla)
  doc.rect(0, 0, doc.page.width, 95).fill("#1e3a8a");
  doc.rect(0, 95, doc.page.width, 5).fill("#fbbf24");

  // Intentamos cargar el logo oficial de LBV para ponerlo en la cabecera
  try {
    const respLogo = await fetch("/logo_lbv.png");
    if (respLogo.ok) {
      const logoBytes = new Uint8Array(await respLogo.arrayBuffer());
      doc.image(logoBytes, 45, 16, { height: 62 });
    }
  } catch {
    // Si el logo no carga, continuamos generando el PDF sin detenernos
  }

  doc
    .fillColor("#ffffff")
    .font("Helvetica-Bold")
    .fontSize(17)
    .text("LEGION DE LA BUENA VOLUNTAD (LBV)", 125, 25);

  doc
    .fillColor("#fde68a")
    .font("Helvetica")
    .fontSize(10)
    .text("Dirección Nacional de Voluntariado y Acción Social", 125, 48);

  doc
    .fillColor("#e2e8f0")
    .fontSize(9)
    .text(`Reporte Oficial N° LBV-${reporte.fecha.replaceAll("-", "")}   |   Fecha: ${formatearFecha(reporte.fecha)}`, 125, 66);

  // 2. Datos de emisión
  y = 122;
  doc.fillColor("#1e3a8a").font("Helvetica-Bold").fontSize(13).text("Reporte de Impacto Institucional", 50, y);
  y += 20;
  doc
    .fillColor("#475569")
    .font("Helvetica")
    .fontSize(10)
    .text(`Emitido por: ${usuarioActual?.usuario} (${usuarioActual?.perfil})`, 50, y);

  // 3. Resumen general en 4 cuadros (datos reales)
  y += 28;
  titulo("1. Resumen General del Periodo");
  const tarjetas = [
    { etiqueta: "Voluntarios Activos", valor: String(resumen.voluntariosActivos) },
    { etiqueta: "Horas Totales", valor: `${resumen.horasAcumuladas} h` },
    { etiqueta: "Proyectos Activos", valor: String(resumen.proyectosEnMarcha) },
    { etiqueta: "Donaciones", valor: String(resumen.donaciones) },
  ];
  tarjetas.forEach((t, i) => {
    const x = 50 + i * 130;
    doc.roundedRect(x, y, 120, 52, 6).fillAndStroke("#f8fafc", "#cbd5e1");
    doc.fillColor("#64748b").font("Helvetica").fontSize(8.5).text(t.etiqueta, x + 8, y + 10, { width: 104, align: "center" });
    doc.fillColor("#1e3a8a").font("Helvetica-Bold").fontSize(14).text(t.valor, x + 8, y + 26, { width: 104, align: "center" });
  });
  y += 76;

  // 4. Tabla: horas por voluntario
  titulo("2. Horas de Voluntariado por Persona");
  if (horasVol.length === 0) {
    doc.fillColor("#64748b").font("Helvetica").fontSize(9.5).text("Aún no hay horas registradas.", 50, y);
    y += 24;
  } else {
    encabezadoTabla([
      { texto: "Voluntario", x: 60, ancho: 240 },
      { texto: "Horas Acumuladas", x: 310, ancho: 110, align: "center" },
      { texto: "Participación (%)", x: 440, ancho: 110, align: "center" },
    ]);
    horasVol.forEach((v, indice) => {
      filaTabla(indice, [
        { texto: v.etiqueta, x: 60, ancho: 240 },
        { texto: `${v.valor} h`, x: 310, ancho: 110, align: "center" },
        { texto: `${totalHoras ? Math.round((v.valor / totalHoras) * 100) : 0}%`, x: 440, ancho: 110, align: "center" },
      ]);
    });
    y += 20;

    // 5. Gráfico de barras dentro del PDF
    titulo("3. Comparativa Visual de Horas");
    const maximo = Math.max(...horasVol.map((v) => v.valor));
    horasVol.forEach((v, indice) => {
      asegurarEspacio(36);
      doc.fillColor("#334155").font("Helvetica").fontSize(9).text(`${v.etiqueta} (${v.valor} h)`, 50, y);
      y += 13;
      doc.roundedRect(50, y, 512, 10, 4).fill("#e2e8f0");
      doc.roundedRect(50, y, Math.max((512 * v.valor) / maximo, 6), 10, 4).fill(indice % 2 === 0 ? "#1e40af" : "#f59e0b");
      y += 20;
    });
    y += 6;
  }

  // 6. Proyectos por estado
  titulo("4. Proyectos por Estado");
  encabezadoTabla([
    { texto: "Estado", x: 60, ancho: 240 },
    { texto: "Cantidad", x: 310, ancho: 110, align: "center" },
  ]);
  if (proyectos.length === 0) filaTabla(0, [{ texto: "Sin proyectos registrados", x: 60, ancho: 400 }]);
  proyectos.forEach((p, indice) => filaTabla(indice, [
    { texto: p.etiqueta, x: 60, ancho: 240 },
    { texto: String(p.valor), x: 310, ancho: 110, align: "center" },
  ]));
  y += 20;

  // 7. Donaciones por tipo
  titulo("5. Donaciones por Tipo de Aporte");
  encabezadoTabla([
    { texto: "Tipo de Aporte", x: 60, ancho: 240 },
    { texto: "Aportes", x: 310, ancho: 110, align: "center" },
    { texto: "Cantidad Total", x: 440, ancho: 110, align: "center" },
  ]);
  if (donaciones.length === 0) filaTabla(0, [{ texto: "Sin donaciones registradas", x: 60, ancho: 400 }]);
  donaciones.forEach((d, indice) => filaTabla(indice, [
    { texto: d.tipo, x: 60, ancho: 240 },
    { texto: String(d.aportes), x: 310, ancho: 110, align: "center" },
    { texto: String(d.total), x: 440, ancho: 110, align: "center" },
  ]));

  // 8. Firmas de responsabilidad al pie
  y += 50;
  asegurarEspacio(70);
  doc.moveTo(75, y).lineTo(245, y).stroke("#64748b");
  doc.moveTo(365, y).lineTo(535, y).stroke("#64748b");
  doc
    .fillColor("#1e293b")
    .font("Helvetica-Bold")
    .fontSize(9.5)
    .text(usuarioActual?.usuario || "Responsable", 75, y + 6, { width: 170, align: "center" })
    .text("Dirección Institucional", 365, y + 6, { width: 170, align: "center" });
  doc
    .fillColor("#64748b")
    .font("Helvetica")
    .fontSize(8.5)
    .text(usuarioActual?.perfil || "Responsable del Reporte", 75, y + 19, { width: 170, align: "center" })
    .text("Legión de la Buena Voluntad", 365, y + 19, { width: 170, align: "center" });

  // Finalizamos el documento y esperamos a que dispare la descarga
  doc.end();
  await descargaLista;
}

function descargarEnNavegador(blob, nombreArchivo) {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombreArchivo;
  document.body.appendChild(enlace);
  enlace.click();
  document.body.removeChild(enlace);
  URL.revokeObjectURL(url);
}
