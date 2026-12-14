import { ErrorApi } from "../Utils/errores.js";

// =====================================================================
// MANEJO DE ERRORES CONSISTENTE
// Todo error de la API termina en este espacio y sale con el MISMO formato JSON
//   { ok: false, mensaje, errores? }
// =====================================================================

// Ruta que no existe -> 404
export const rutaNoEncontrada = (req, res) => {
  res.status(404).json({ ok: false, mensaje: `La ruta ${req.method} ${req.originalUrl} no existe` });
};

// eslint-disable-next-line no-unused-vars
export const manejadorErrores = (err, req, res, next) => {
  // 1) Errores que nosotros lanzamos a propósito
  if (err instanceof ErrorApi) {
    return res.status(err.codigo).json({ ok: false, mensaje: err.message, ...err.extra });
  }

  // 2) JSON mal escrito en el body de la petición
  if (err.type === "entity.parse.failed" || err instanceof SyntaxError) {
    return res.status(400).json({ ok: false, mensaje: "El cuerpo de la petición no es un JSON válido" });
  }

  // 3) Errores de la base de datos (Sequelize)
  switch (err.name) {
    case "SequelizeUniqueConstraintError": {
      const campos = err.errors?.map((e) => e.path).join(", ") || "un campo";
      return res.status(409).json({ ok: false, mensaje: `Ya existe un registro con el mismo valor en: ${campos}` });
    }
    case "SequelizeForeignKeyConstraintError":
      return res.status(409).json({ ok: false, mensaje: "Operación no permitida: el registro está relacionado con otros datos o referencia a un dato que no existe" });
    case "SequelizeValidationError":
      return res.status(400).json({ ok: false, mensaje: "Datos inválidos", errores: err.errors.map((e) => ({ campo: e.path, mensaje: e.message })) });
    case "SequelizeDatabaseError":
      return res.status(400).json({ ok: false, mensaje: "La base de datos rechazó los datos enviados" });
    case "SequelizeConnectionError":
    case "SequelizeConnectionRefusedError":
    case "SequelizeHostNotFoundError":
    case "SequelizeConnectionTimedOutError":
      return res.status(503).json({ ok: false, mensaje: "No hay conexión con la base de datos. Intenta de nuevo en unos momentos" });
  }

  // 4) Cualquier otro error inesperado: se registra en consola y se responde 500
  console.error("Error no controlado:", err);
  res.status(500).json({ ok: false, mensaje: "Error interno del servidor" });
};
