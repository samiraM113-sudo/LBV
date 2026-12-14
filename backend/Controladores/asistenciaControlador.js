import { Op, fn, col } from "sequelize";
import { body } from "express-validator";
import { Asistencia } from "../Modelos/asistenciaModelo.js";
import { Voluntario } from "../Modelos/voluntarioModelo.js";
import { crearCrud } from "../Utils/fabricaCrud.js";
import { ErrorApi } from "../Utils/errores.js";
import { ok } from "../Utils/respuestas.js";
import { campo, existe } from "../Middlewares/validar.js";

const HORA = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/; // HH:MM o HH:MM:SS

// =====================================================================
// VALIDACIONES (express-validator)
// =====================================================================
export const validacionesAsistencia = (esActualizacion = false) => [
  campo(body, "voluntario_id", esActualizacion)
    .isInt({ min: 1 }).withMessage("voluntario_id debe ser un número entero").bail()
    .custom(existe(Voluntario, "El voluntario indicado no existe")),

  campo(body, "fecha", esActualizacion)
    .isDate({ format: "YYYY-MM-DD", strictMode: true }).withMessage("La fecha debe ser válida (YYYY-MM-DD)"),

  campo(body, "entrada", esActualizacion).matches(HORA).withMessage("La hora de entrada debe tener formato HH:MM"),
  campo(body, "salida", esActualizacion).matches(HORA).withMessage("La hora de salida debe tener formato HH:MM"),

  campo(body, "estado", esActualizacion)
    .isIn(["Presente", "Ausente", "Justificado"]).withMessage("El estado debe ser Presente, Ausente o Justificado"),
];

// ---------------------------------------------------------------------
// Cómputo de horas: lo hace el SERVIDOR (el cliente no puede inventar horas)
//   horas = salida - entrada   (solo si el estado es "Presente")
// ---------------------------------------------------------------------
const aSegundos = (hora) => {
  const [h, m, s = 0] = String(hora).split(":").map(Number);
  return h * 3600 + m * 60 + s;
};

function calcularHoras(datos) {
  if (datos.estado !== "Presente") return { ...datos, horas: 0 };
  const segundos = aSegundos(datos.salida) - aSegundos(datos.entrada);
  if (segundos <= 0) throw new ErrorApi(400, "La hora de salida debe ser posterior a la hora de entrada");
  return { ...datos, horas: Math.round((segundos / 3600) * 100) / 100 };
}

// Mismos includes para mostrar el nombre del voluntario
const incluir = [{ model: Voluntario.unscoped(), as: "voluntario", attributes: ["id", "nombre"] }];

// =====================================================================
// CRUD
// =====================================================================
export const asistencias = crearCrud({
  Modelo: Asistencia,
  etiqueta: "asistencia",
  incluir,
  camposPermitidos: ["voluntario_id", "fecha", "entrada", "salida", "estado"],
  orden: [["fecha", "DESC"], ["id", "DESC"]],

  antesDeCrear: async (datos) => calcularHoras(datos),

  // En un PATCH parcial se combinan los datos nuevos con los ya guardados
  // para recalcular las horas con valores completos.
  antesDeActualizar: async (datos, registro) =>
    calcularHoras({
      estado: registro.estado,
      entrada: registro.entrada,
      salida: registro.salida,
      ...datos,
    }),
});

// =====================================================================
// REPORTES
// =====================================================================

// GET /asistencias/reportes/horas-totales  -> horas acumuladas y cantidad de registros
export const horasTotales = async (req, res) => {
  const [horas, registros] = await Promise.all([Asistencia.sum("horas"), Asistencia.count()]);
  ok(res, { horasAcumuladas: Number(horas) || 0, registros }, "Horas acumuladas de voluntariado");
};

// GET /asistencias/reportes/horas-por-voluntario   -> SUM(horas) agrupado por voluntario
export const horasPorVoluntario = async (req, res) => {
  const filas = await Asistencia.findAll({
    attributes: ["voluntario_id", [fn("SUM", col("horas")), "horas"], [fn("COUNT", col("asistencias.id")), "asistencias"]],
    include: [{ model: Voluntario.unscoped(), as: "voluntario", attributes: ["nombre"] }],
    group: ["voluntario_id", "voluntario.id", "voluntario.nombre"],
    order: [[fn("SUM", col("horas")), "DESC"]],
    raw: true,
  });
  ok(res, filas.map((f) => ({
    voluntario_id: f.voluntario_id,
    voluntario: f["voluntario.nombre"],
    horas: Number(f.horas),
    asistencias: Number(f.asistencias),
  })), "Horas acumuladas por voluntario");
};

// GET /asistencias/fechas/:inicio/:fin
export const asistenciasEntreFechas = async (req, res) => {
  const { inicio, fin } = req.params;
  if (inicio > fin) throw new ErrorApi(400, "La fecha inicial no puede ser mayor que la final");
  const resultados = await Asistencia.findAll({
    where: { fecha: { [Op.between]: [inicio, fin] } },
    include: incluir,
    order: [["fecha", "ASC"]],
  });
  ok(res, resultados, `${resultados.length} asistencia(s) entre ${inicio} y ${fin}`);
};
