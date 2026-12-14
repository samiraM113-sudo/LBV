import { Op } from "sequelize";
import { query } from "express-validator";
import { Acceso } from "../Modelos/accesoModelo.js";
import { ok } from "../Utils/respuestas.js";

// =====================================================================
// REGISTRO DE AUDITORÍA Y ACCESOS (módulo "Usuarios y acceso")
// Solo lectura: un log de auditoría no debe poder borrarse desde la API
// =====================================================================
export const validacionesLog = [
  query("usuario").optional().trim().isLength({ max: 50 }),
  query("evento").optional().trim().isLength({ max: 40 }),
  query("desde").optional().isDate({ format: "YYYY-MM-DD", strictMode: true }).withMessage("'desde' debe tener formato YYYY-MM-DD"),
  query("hasta").optional().isDate({ format: "YYYY-MM-DD", strictMode: true }).withMessage("'hasta' debe tener formato YYYY-MM-DD"),
  query("limite").optional().isInt({ min: 1, max: 500 }).withMessage("'limite' debe estar entre 1 y 500"),
];

// GET /accesos?usuario=&evento=&desde=&hasta=&limite=
export const listarAccesos = async (req, res) => {
  const { usuario, evento, desde, hasta } = req.query;
  // En Express 5 req.query no se modifica con .toInt(), así que "limite" llega como TEXTO.
  // MySQL rechaza LIMIT '100' (con comillas) hay que convertirlo a número aquí.
  const limite = Number.parseInt(req.query.limite, 10) || 100;
  const donde = {};
  if (usuario) donde.usuario = usuario.toLowerCase();
  if (evento) donde.evento = evento;
  if (desde || hasta) {
    donde.fecha = {};
    if (desde) donde.fecha[Op.gte] = new Date(`${desde}T00:00:00-04:00`);
    if (hasta) donde.fecha[Op.lte] = new Date(`${hasta}T23:59:59-04:00`);
  }
  const registros = await Acceso.findAll({ where: donde, order: [["id", "DESC"]], limit: limite });
  ok(res, registros, "Registro de accesos (más recientes primero)");
};