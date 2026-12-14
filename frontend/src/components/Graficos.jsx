// =====================================================================
// GRÁFICOS EST (hechos con HTML/Tailwind, sin librerías externas)
// =====================================================================

// Barras verticales: ideal para evolución en el tiempo (horas por mes)
export function GraficoBarras({ datos, unidad = "h", vacio = "Aún no hay datos para graficar." }) {
  const maximo = Math.max(...datos.map((d) => d.valor), 0);
  if (datos.length === 0 || maximo === 0) {
    return <p className="mt-6 rounded-xl bg-slate-50 p-6 text-center text-xs text-slate-400">{vacio}</p>;
  }
  return (
    <div className="mt-8 flex h-52 items-end justify-around gap-2 border-b-2 border-slate-200 px-2 pb-2 sm:gap-4" role="img" aria-label="Gráfico de barras">
      {datos.map((barra, i) => (
        <div key={barra.etiqueta} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
          <span className="text-[11px] font-bold text-slate-600">{barra.valor}{unidad}</span>
          <div
            className={`w-full max-w-10 rounded-t-md transition-all duration-300 hover:opacity-90 ${i % 2 === 0 ? "bg-blue-800" : "bg-amber-400"}`}
            style={{ height: `${Math.max((barra.valor / maximo) * 78, barra.valor > 0 ? 3 : 0)}%` }}
            title={`${barra.etiqueta}: ${barra.valor} ${unidad}`}
          />
          <span className="text-xs font-bold text-slate-700">{barra.etiqueta}</span>
        </div>
      ))}
    </div>
  );
}

// Barras porcentaje : comparar
export function BarrasHorizontales({ datos, unidad = "", vacio = "Aún no hay datos para graficar." }) {
  const total = datos.reduce((suma, d) => suma + d.valor, 0);
  const maximo = Math.max(...datos.map((d) => d.valor), 0);
  if (datos.length === 0 || total === 0) {
    return <p className="mt-4 rounded-xl bg-slate-50 p-6 text-center text-xs text-slate-400">{vacio}</p>;
  }
  return (
    <div className="mt-5 space-y-4">
      {datos.map((d, i) => (
        <div key={d.etiqueta}>
          <div className="mb-1.5 flex items-center justify-between text-xs sm:text-sm">
            <span className="font-semibold text-slate-700">{d.etiqueta}</span>
            <span className="font-black text-blue-900">{Math.round((d.valor / total) * 100)}% ({d.valor}{unidad})</span>
          </div>
          <div className="h-3.5 w-full overflow-hidden rounded-full border border-slate-200 bg-slate-100 p-0.5">
            <div
              className={`h-full rounded-full transition-all duration-500 ${i % 2 === 0 ? "bg-blue-800" : "bg-amber-400"}`}
              style={{ width: `${(d.valor / maximo) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
