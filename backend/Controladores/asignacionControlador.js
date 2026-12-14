import { Op } from "sequelize";
import { body, param } from "express-validator";
import { Asignacion } from "../Modelos/asignacionModelo.js";
import { Voluntario } from "../Modelos/voluntarioModelo.js";
import { Proyecto } from "../Modelos/proyectoModelo.js";
import { crearCrud } from "../Utils/fabricaCrud.js";
import { contarPorColumna } from "../Utils/reportes.js";
import { ErrorApi } from "../Utils/errores.js";
import { ok } from "../Utils/respuestas.js";
import { campo, existe } from "../Middlewares/validar.js";
import { hoyBolivia } from "../Utils/fechas.js";

const FECHA = { format: "YYYY-MM-DD", strictMode: true };

// =====================================================================
// VALIDACIONES (express-validator)
// Incluye la verificación de llaves foráneas: el voluntario 
// =====================================================================
export const validacionesAsignacion = (esActualizacion = false) => [
  campo(body, "voluntario_id", esActualizacion)
    .isInt({ min: 1 }).withMessage("voluntario_id debe ser un número entero").bail()
    .custom(existe(Voluntario, "El voluntario indicado no existe")),

  body("proyecto_id").optional({ values: "null" })
    .isInt({ min: 1 }).withMessage("proyecto_id debe ser un número entero").bail()
    .custom(existe(Proyecto, "El proyecto indicado no existe")),

  campo(body, "tarea", esActualizacion)
    .trim().notEmpty().withMessage("La tarea asignada es obligatoria")
    .isLength({ max: 150 }).withMessage("La tarea admite máximo 150 caracteres"),

  campo(body, "fecha", esActualizacion)
    .isDate(FECHA).withMessage("La fecha programada debe ser válida (YYYY-MM-DD)"),

  campo(body, "horario", esActualizacion)
    .trim().matches(/^([01]\d|2[0-3]):[0-5]\d\s*-\s*([01]\d|2[0-3]):[0-5]\d$/)
    .withMessage("El horario debe tener el formato HH:MM - HH:MM (ej. 09:00 - 12:00)"),

  campo(body, "sede", esActualizacion)
    .trim().notEmpty().withMessage("La sede es obligatoria")
    .isLength({ max: 100 }).withMessage("La sede admite máximo 100 caracteres"),

  body("estado").optional()
    .isIn(["Pendiente", "Cumplido", "Cancelado"]).withMessage("El estado debe ser Pendiente, Cumplido o Cancelado"),
];

export const validacionesRangoFechas = [
  param("inicio").isDate(FECHA).withMessage("La fecha inicial debe tener formato YYYY-MM-DD"),
  param("fin").isDate(FECHA).withMessage("La fecha final debe tener formato YYYY-MM-DD"),
];

// Relaciones que se muestran al listar: nombre del voluntario y del proyecto.
// Se usa unscoped() para que se vea el nombre aunque ese registro esté "eliminado".
const incluir = [
  { model: Voluntario.unscoped(), as: "voluntario", attributes: ["id", "nombre"] },
  { model: Proyecto.unscoped(), as: "proyecto", attributes: ["id", "nombre"] },
];

// =====================================================================
// CRUD
// =====================================================================
export const asignaciones = crearCrud({
  Modelo: Asignacion,
  etiqueta: "asignación",
  incluir,
  camposPermitidos: ["voluntario_id", "proyecto_id", "tarea", "fecha", "horario", "sede", "estado"],
  orden: [["fecha", "ASC"], ["id", "ASC"]],
});

// =====================================================================
// REPORTES
// =====================================================================

// GET /asignaciones/fechas/:inicio/:fin   -> turnos entre dos fechas (inclusive)
export const asignacionesEntreFechas = async (req, res) => {
  const { inicio, fin } = req.params;
  if (inicio > fin) throw new ErrorApi(400, "La fecha inicial no puede ser mayor que la final");
  const resultados = await Asignacion.findAll({
    where: { fecha: { [Op.between]: [inicio, fin] } },
    include: incluir,
    order: [["fecha", "ASC"]],
  });
  ok(res, resultados, `${resultados.length} asignación(es) entre ${inicio} y ${fin}`);
};

// GET /asignaciones/reportes/por-estado   -> pendientes / cumplidos / cancelados
export const asignacionesPorEstado = async (req, res) => {
  ok(res, await contarPorColumna(Asignacion, "estado"), "Cantidad de asignaciones por estado");
};

// GET /asignaciones/reportes/proximas     -> turnos pendientes desde hoy
export const asignacionesProximas = async (req, res) => {
  const hoy = hoyBolivia();
  const resultados = await Asignacion.findAll({
    where: { fecha: { [Op.gte]: hoy }, estado: "Pendiente" },
    include: incluir,
    order: [["fecha", "ASC"]],
    limit: 20,
  });
  ok(res, resultados, "Próximas asignaciones");
};
