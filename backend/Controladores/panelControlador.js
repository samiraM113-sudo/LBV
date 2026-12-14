import { Op, fn, col } from "sequelize";
import { Voluntario } from "../Modelos/voluntarioModelo.js";
import { Proyecto } from "../Modelos/proyectoModelo.js";
import { Asignacion } from "../Modelos/asignacionModelo.js";
import { Asistencia } from "../Modelos/asistenciaModelo.js";
import { Capacitacion } from "../Modelos/capacitacionModelo.js";
import { Donacion } from "../Modelos/donacionModelo.js";
import { contarPorColumna } from "../Utils/reportes.js";
import { ok } from "../Utils/respuestas.js";
import { hoyBolivia } from "../Utils/fechas.js";

// Indicadores que muestran el "Panel principal" y el PDF de "Reportes e impacto"
async function indicadores() {
  const hoy = hoyBolivia();
  const [voluntariosActivos, proyectosEnMarcha, actividadesProximas, horas, donaciones] = await Promise.all([
    Voluntario.count({ where: { estado: "Activo" } }),
    Proyecto.count({ where: { estado: "En ejecución" } }),
    Asignacion.count({ where: { fecha: { [Op.gte]: hoy }, estado: "Pendiente" } }),
    Asistencia.sum("horas"),
    Donacion.count(),
  ]);
  return { voluntariosActivos, proyectosEnMarcha, actividadesProximas, horasAcumuladas: Number(horas) || 0, donaciones };
}

// Horas de voluntariado de los últimos 6 meses.
// Se traen fecha y horas y se agrupan por mes aqui
const NOMBRES_MES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
async function horasPorMes() {
  const [anio, mes] = hoyBolivia().split("-").map(Number);
  const meses = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(anio, mes - 1 - i, 1));
    meses.push({ clave: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`, mes: NOMBRES_MES[d.getUTCMonth()], horas: 0 });
  }
  const desde = `${meses[0].clave}-01`;
  const filas = await Asistencia.findAll({ where: { fecha: { [Op.gte]: desde } }, attributes: ["fecha", "horas"], raw: true });
  for (const f of filas) {
    const m = meses.find((x) => x.clave === String(f.fecha).slice(0, 7));
    if (m) m.horas = Math.round((m.horas + Number(f.horas)) * 100) / 100;
  }
  return meses;
}

// GET /panel/resumen   (cualquier usuario con sesión)
export const resumenPanel = async (req, res) => {
  const proximas = await Asignacion.findAll({
    where: { fecha: { [Op.gte]: hoyBolivia() }, estado: "Pendiente" },
    order: [["fecha", "ASC"]],
    limit: 4,
    attributes: ["id", "tarea", "fecha", "horario", "sede"],
  });
  ok(res, { ...(await indicadores()), proximasActividades: proximas, horasPorMes: await horasPorMes() }, "Resumen del panel principal");
};

// GET /reportes/impacto   (Administrador y Coordinador) -> datos del reporte institucional
export const reporteImpacto = async (req, res) => {
  const [resumen, horasPorVoluntario, proyectosPorEstado, capacitacionesPorEstado, donacionesPorTipo] = await Promise.all([
    indicadores(),
    Asistencia.findAll({
      attributes: ["voluntario_id", [fn("SUM", col("horas")), "horas"]],
      include: [{ model: Voluntario.unscoped(), as: "voluntario", attributes: ["nombre"] }],
      group: ["voluntario_id", "voluntario.id", "voluntario.nombre"],
      order: [[fn("SUM", col("horas")), "DESC"]],
      limit: 10,
      raw: true,
    }),
    contarPorColumna(Proyecto, "estado"),
    contarPorColumna(Capacitacion, "estado"),
    Donacion.findAll({
      attributes: ["tipo", [fn("COUNT", col("id")), "aportes"], [fn("SUM", col("cantidad")), "total"]],
      group: ["tipo"],
      raw: true,
    }),
  ]);

  ok(res, {
    generadoPor: { usuario: req.usuario.usuario, perfil: req.usuario.perfil },
    fecha: hoyBolivia(),
    resumen,
    horasPorVoluntario: horasPorVoluntario.map((f) => ({ voluntario: f["voluntario.nombre"], horas: Number(f.horas) })),
    proyectosPorEstado,
    capacitacionesPorEstado,
    donacionesPorTipo: donacionesPorTipo.map((f) => ({ tipo: f.tipo, aportes: Number(f.aportes), total: Number(f.total) })),
  }, "Reporte de impacto institucional");
};
