import { useState } from "react";
import { useApi } from "../useApi";
import { BarrasHorizontales } from "../components/Graficos";
import { generarReportePDF } from "../reportePdf";

function ReportesImpacto({ usuarioActual }) {
  const [generando, setGenerando] = useState(false);
  // Datos reales calculados en la base de datos (GET /reportes/impacto)
  const { datos: reporte, cargando, error } = useApi("/reportes/impacto");

  const resumen = reporte?.resumen;
  const horasVol = (reporte?.horasPorVoluntario || []).map((v) => ({ etiqueta: v.voluntario, valor: v.horas }));
  const proyectos = (reporte?.proyectosPorEstado || []).map((p) => ({ etiqueta: p.estado, valor: p.cantidad }));
  const donaciones = reporte?.donacionesPorTipo || [];

  // Genera y descarga el PDF con los datos reales (ver reportePdf.js)
  async function generarPDF() {
    if (!reporte) return;
    try {
      setGenerando(true);
      await generarReportePDF(reporte, usuarioActual);
    } catch (errorPdf) {
      console.error("Error al generar el PDF con pdfkit:", errorPdf);
      alert("No se pudo generar el PDF. Revisa la consola para más detalles.");
    } finally {
      setGenerando(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Encabezado visible en pantalla */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-black text-slate-800 sm:text-2xl">📊 Reportes e Impacto Institucional</h2>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            Estadísticas calculadas en la base de datos y reporte oficial descargable en PDF.
          </p>
        </div>
        <button
          onClick={generarPDF}
          disabled={generando || cargando || Boolean(error)}
          className="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-xs font-black text-blue-950 shadow-md transition hover:bg-amber-500 disabled:opacity-60 sm:text-sm"
        >
          {generando ? "⏳ Generando PDF..." : "📄 Descargar Reporte en PDF"}
        </button>
      </div>

      {error && <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">⚠️ {error}</p>}

      {/* Tarjetas de resumen */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[
          ["Voluntarios Activos", resumen?.voluntariosActivos],
          ["Horas Registradas", resumen ? `${resumen.horasAcumuladas} h` : undefined],
          ["Proyectos en Marcha", resumen?.proyectosEnMarcha],
          ["Donaciones Recibidas", resumen?.donaciones],
        ].map(([nombre, valor]) => (
          <article key={nombre} className="rounded-2xl border border-l-4 border-slate-200 border-l-blue-800 bg-white p-4 shadow-xs sm:p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{nombre}</p>
            <p className="mt-2 text-2xl font-black text-blue-900 sm:text-3xl">{cargando ? "…" : valor ?? "—"}</p>
          </article>
        ))}
      </div>

      {/* Gráfico estadístico: horas por voluntario */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="text-base font-bold text-slate-800">📈 Participación por Voluntario</h3>
        <p className="text-xs text-slate-500">Distribución porcentual de las horas acumuladas (top 10)</p>
        <BarrasHorizontales datos={horasVol} unidad=" h" vacio={cargando ? "Cargando..." : "Aún no hay horas registradas."} />
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-base font-bold text-slate-800">📋 Proyectos por Estado</h3>
          <BarrasHorizontales datos={proyectos} vacio={cargando ? "Cargando..." : "Sin proyectos registrados."} />
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-base font-bold text-slate-800">🎁 Donaciones por Tipo</h3>
          <BarrasHorizontales
            datos={donaciones.map((d) => ({ etiqueta: d.tipo, valor: d.aportes }))}
            unidad=" aportes"
            vacio={cargando ? "Cargando..." : "Sin donaciones registradas."}
          />
        </section>
      </div>
    </div>
  );
}

export default ReportesImpacto;
