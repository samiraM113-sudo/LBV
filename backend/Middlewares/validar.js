import { Op } from "sequelize";
import { validationResult, param } from "express-validator";
import { ErrorApi } from "../Utils/errores.js";

// =====================================================================
// VALIDACIONES (express-validator)
// =====================================================================
export const validar = (req, res, next) => {
  const errores = validationResult(req);
  if (errores.isEmpty()) return next();
  const lista = errores.array().map((e) => ({ campo: e.path, mensaje: e.msg }));
  throw new ErrorApi(400, "Error de validación: revisa los datos enviados", { errores: lista });
};

// Valida que el :id de la URL sea un entero positivo
export const validarId = [param("id").isInt({ min: 1 }).withMessage("El id debe ser un número entero positivo").toInt(), validar];

// Atajo para campos que en un PATCH (actualización parcial) son opcionales
export const campo = (check, nombre, esActualizacion) =>
  esActualizacion ? check(nombre).optional() : check(nombre);

// ---------------------------------------------------------------------
// Validadores reutilizables (se usan dentro de .custom())
// ---------------------------------------------------------------------

// El valor NO debe repetirse.
// En una actualización (PATCH /:id) se ignora el propio registro.
export const unico = (Modelo, columna, mensaje) => async (valor, { req }) => {
  const donde = { [columna]: valor };
  if (req.params.id) donde.id = { [Op.ne]: req.params.id };
  // unscoped(): cuenta los registros "eliminados" porque la restricción UNIQUE de la BD sí los cuenta
  if (await Modelo.unscoped().findOne({ where: donde })) throw new Error(mensaje);
  return true;
};

// El registro referenciado (llave foránea) DEBE existir y estar activo
export const existe = (Modelo, mensaje) => async (valor) => {
  if (!(await Modelo.findByPk(valor))) throw new Error(mensaje);
  return true;
};
