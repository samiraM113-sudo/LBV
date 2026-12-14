import { body } from "express-validator";
import { Capacitacion } from "../Modelos/capacitacionModelo.js";
import { crearCrud } from "../Utils/fabricaCrud.js";
import { contarPorColumna } from "../Utils/reportes.js";
import { ok } from "../Utils/respuestas.js";
import { campo } from "../Middlewares/validar.js";

// VALIDACIONES (express-validator)
export const validacionesCapacitacion = (esActualizacion = false) => [
  campo(body, "nombre", esActualizacion)
    .trim().notEmpty().withMessage("El nombre del curso no puede ir vacío")
    .isLength({ max: 150 }).withMessage("El nombre admite máximo 150 caracteres"),
  campo(body, "fecha", esActualizacion)
    .isDate({ format: "YYYY-MM-DD", strictMode: true }).withMessage("La fecha del taller debe ser válida (YYYY-MM-DD)"),
  campo(body, "responsable", esActualizacion)
    .trim().notEmpty().withMessage("El instructor / responsable es obligatorio")
    .isLength({ max: 100 }).withMessage("El responsable admite máximo 100 caracteres"),
  campo(body, "estado", esActualizacion)
    .isIn(["Programada", "En curso", "Finalizada"]).withMessage("El estado debe ser Programada, En curso o Finalizada"),
];

// CRUD
export const capacitaciones = crearCrud({
  Modelo: Capacitacion,
  etiqueta: "capacitación",
  camposPermitidos: ["nombre", "fecha", "responsable", "estado"],
  orden: [["fecha", "DESC"]],
});

// GET /capacitaciones/reportes/por-estado
export const capacitacionesPorEstado = async (req, res) => {
  ok(res, await contarPorColumna(Capacitacion, "estado"), "Cantidad de capacitaciones por estado");
};
