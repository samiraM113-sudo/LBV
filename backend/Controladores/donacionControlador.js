import { Op, fn, col } from "sequelize";
import { body } from "express-validator";
import { Donacion } from "../Modelos/donacionModelo.js";
import { crearCrud } from "../Utils/fabricaCrud.js";
import { ErrorApi } from "../Utils/errores.js";
import { ok } from "../Utils/respuestas.js";
import { campo } from "../Middlewares/validar.js";

export const TIPOS_DONACION = ["Alimentos no perecederos", "Ropa y Abrigo", "Materiales escolares", "Monetario", "Otro"];

// VALIDACIONES (express-validator)
export const validacionesDonacion = (esActualizacion = false) => [
  campo(body, "donante", esActualizacion)
    .trim().notEmpty().withMessage("El nombre del donante no puede ir vacío")
    .isLength({ max: 150 }).withMessage("El donante admite máximo 150 caracteres"),
  campo(body, "tipo", esActualizacion)
    .isIn(TIPOS_DONACION).withMessage(`El tipo de aporte debe ser uno de: ${TIPOS_DONACION.join(", ")}`),
  campo(body, "cantidad", esActualizacion)
    .isFloat({ gt: 0 }).withMessage("La cantidad o monto debe ser un número mayor a 0"),
  body("unidad").optional({ values: "null" }).trim().isLength({ max: 50 }).withMessage("La unidad admite máximo 50 caracteres"),
  campo(body, "fecha", esActualizacion)
    .isDate({ format: "YYYY-MM-DD", strictMode: true }).withMessage("La fecha de recepción debe ser válida (YYYY-MM-DD)"),
];

// CRUD
export const donaciones = crearCrud({
  Modelo: Donacion,
  etiqueta: "donación",
  camposPermitidos: ["donante", "tipo", "cantidad", "unidad", "fecha"],
  orden: [["fecha", "DESC"]],
});

// GET /donaciones/reportes/por-tipo   -> cantidad de aportes y total recibido por tipo
export const donacionesPorTipo = async (req, res) => {
  const filas = await Donacion.findAll({
    attributes: ["tipo", [fn("COUNT", col("id")), "aportes"], [fn("SUM", col("cantidad")), "total"]],
    group: ["tipo"],
    raw: true,
  });
  ok(res, filas.map((f) => ({ tipo: f.tipo, aportes: Number(f.aportes), total: Number(f.total) })), "Donaciones por tipo de aporte");
};

// GET /donaciones/fechas/:inicio/:fin
export const donacionesEntreFechas = async (req, res) => {
  const { inicio, fin } = req.params;
  if (inicio > fin) throw new ErrorApi(400, "La fecha inicial no puede ser mayor que la final");
  const resultados = await Donacion.findAll({ where: { fecha: { [Op.between]: [inicio, fin] } }, order: [["fecha", "ASC"]] });
  ok(res, resultados, `${resultados.length} donación(es) entre ${inicio} y ${fin}`);
};
