
import { useApi } from "../useApi";
import { GraficoBarras } from "../components/Graficos";

const MESES = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];

// "2026-12-15" -> "15 DIC" (sin usar Date para evitar desfases de zona horaria)
function formatearDia(fecha) {
  const [, mes, dia] = String(fecha).split("-");
  return `${Number(dia)} ${MESES[Number(mes) - 1] || ""}`;
}

function PanelPrincipal({ usuarioActual }) {
  // Indicadores reales calculados por el servidor (GET /panel/resumen)
  const { datos: resumen, cargando, error } = useApi("/panel/resumen");

  const estadisticas = [
    { nombre: "Voluntarios Activos", valor: resumen?.voluntariosActivos, icono: "🤝", color: "border-blue-500" },
    { nombre: "Proyectos en Marcha", valor: resumen?.proyectosEnMarcha, icono: "📋", color: "border-amber-500" },
    { nombre: "Actividades Próximas", valor: resumen?.actividadesProximas, icono: "📅", color: "border-blue-700" },
    { nombre: "Horas Acumuladas", valor: resumen ? `${resumen.horasAcumuladas} h` : undefined, icono: "⏱️", color: "border-yellow-500" },
  ];
  const actividades = resumen?.proximasActividades || [];
  const barras = (resumen?.horasPorMes || []).map((m) => ({ etiqueta: m.mes, valor: m.horas }));
  const totalSeisMeses = Math.round(barras.reduce((suma, b) => suma + b.valor, 0) * 100) / 100;

  return (
    <div className="space-y-6">
      
      {/* Banner de bienvenida con el Logo Oficial LBV */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-950 via-blue-900 to-blue-800 p-6 sm:p-8 text-white shadow-lg border-b-4 border-amber-400">
        <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-6">
          <div className="text-center sm:text-left">
            <span className="inline-block rounded-full bg-amber-400/20 px-3 py-1 text-xs font-black tracking-wider text-amber-300 uppercase">
              Legión de la Buena Voluntad
            </span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-black text-white">
              ¡Bienvenido, {usuarioActual?.usuario || "Usuario"}! 👋
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-blue-100">
              Sistema para la administración de actividades solidarias, control de asistencia, registro de colaboradores y reportes de impacto social.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 justify-center sm:justify-start text-xs font-semibold">
              <span className="bg-blue-800/90 text-amber-300 px-3 py-1.5 rounded-lg border border-blue-700">
                Rol: {usuarioActual?.perfil || "Administrador"}
              </span>
              <span className="bg-blue-800/90 text-white px-3 py-1.5 rounded-lg border border-blue-700">
                Gestión {new Date().getFullYear()}
              </span>
            </div>
          </div>

          {/* Logo transparente de LBV */}
          <div className="shrink-0 flex justify-center">
            <img
              src="/logo_lbv.png"
              alt="Logo LBV Oficial"
              className="h-32 sm:h-40 w-auto object-contain drop-shadow-xl transition hover:scale-105 duration-200"
            />
          </div>
        </div>
      </section>

      {/* Tarjetas de Resumen General */}
      <section>
        <h3 className="mb-3 text-base font-bold text-slate-800 flex items-center gap-2">
          📌 Resumen General de Actividades
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {estadisticas.map((dato) => (
            <article
              key={dato.nombre}
              className={`rounded-2xl border-l-4 ${dato.color} border-slate-200 bg-white p-5 shadow-xs transition hover:shadow-md`}
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  {dato.nombre}
                </p>
                <span className="text-2xl">{dato.icono}</span>
              </div>
              <p className="mt-3 text-3xl font-black text-blue-900">
                {cargando ? "…" : dato.valor ?? "—"}
              </p>
            </article>
          ))}
        </div>
        {error && <p className="mt-3 text-xs font-semibold text-red-600">⚠️ {error}</p>}
      </section>

      {/* Gráfico Estadístico y Actividades */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        
        {/* Gráfico Estadístico de Horas de Voluntariado */}
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-800">
                📊 Gráfico de Horas Registradas
              </h3>
              <p className="text-xs text-slate-500">
                Horas de voluntariado de los últimos 6 meses (datos de asistencias)
              </p>
            </div>
            <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
              Total: {totalSeisMeses} h
            </span>
          </div>

          {/* Gráfico de barras con las horas reales de los últimos 6 meses */}
          <GraficoBarras datos={barras} unidad="h" vacio={cargando ? "Cargando..." : "Aún no hay horas registradas en los últimos 6 meses."} />
        </article>

        {/* Lista de Próximas Actividades */}
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-base font-bold text-slate-800">
            🗓️ Agenda de Actividades Solidarias
          </h3>
          <p className="text-xs text-slate-500">
            Eventos programados para los siguientes días
          </p>

          <div className="mt-5 space-y-3.5">
            {!cargando && actividades.length === 0 && (
              <p className="rounded-xl bg-slate-50 p-6 text-center text-xs text-slate-400">No hay turnos pendientes programados.</p>
            )}
            {actividades.map((actividad) => (
              <div
                key={actividad.id}
                className="flex items-start gap-4 rounded-xl border border-slate-100 bg-slate-50 p-3 transition hover:bg-blue-50/50"
              >
                <div className="shrink-0 rounded-xl bg-blue-900 px-3 py-2 text-center text-xs font-black text-amber-300 shadow-xs">
                  {formatearDia(actividad.fecha)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-800 truncate">
                    {actividad.tarea}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    ⏰ {actividad.horario} · 📍 {actividad.sede}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </article>

      </section>

    </div>
  );
}

export default PanelPrincipal;
