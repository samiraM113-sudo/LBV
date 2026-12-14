import { Op, fn, col } from "sequelize";
import { body, query } from "express-validator";
import { Voluntario } from "../Modelos/voluntarioModelo.js";
import { Asignacion } from "../Modelos/asignacionModelo.js";
import { Asistencia } from "../Modelos/asistenciaModelo.js";
import { Proyecto } from "../Modelos/proyectoModelo.js";
import { crearCrud } from "../Utils/fabricaCrud.js";
import { contarPorColumna } from "../Utils/reportes.js";
import { ErrorApi } from "../Utils/errores.js";
import { ok } from "../Utils/respuestas.js";
import { campo, unico } from "../Middlewares/validar.js";
import { inicioMesBolivia } from "../Utils/fechas.js";

// =====================================================================
// VALIDACIONES (express-validator)
// =====================================================================
export const validacionesVoluntario = (esActualizacion = false) => [
  campo(body, "nombre", esActualizacion)
    .trim().notEmpty().withMessage("El nombre no puede ir vacío")
    .isLength({ max: 100 }).withMessage("El nombre admite máximo 100 caracteres"),

  campo(body, "documento", esActualizacion)
    .trim().notEmpty().withMessage("El documento (C.I.) es obligatorio")
    .matches(/^[0-9A-Za-z-]{5,20}$/).withMessage("El documento debe tener entre 5 y 20 caracteres (letras, números o guion)")
    .custom(unico(Voluntario, "documento", "Ya existe un voluntario con ese documento")),

  campo(body, "correo", esActualizacion)
    .trim().toLowerCase()
    .notEmpty().withMessage("El correo es obligatorio")
    .isEmail().withMessage("El formato del correo no es válido")
    .custom(unico(Voluntario, "correo", "Ya existe un voluntario con ese correo")),

  campo(body, "telefono", esActualizacion)
    .trim().notEmpty().withMessage("El teléfono es obligatorio")
    .matches(/^[0-9+()\s-]{7,20}$/).withMessage("El teléfono no es válido (solo números, +, -, paréntesis; 7 a 20 caracteres)"),

  campo(body, "disponibilidad", esActualizacion)
    .trim().notEmpty().withMessage("La disponibilidad horaria es obligatoria")
    .isLength({ max: 100 }).withMessage("La disponibilidad admite máximo 100 caracteres"),

  campo(body, "estado", esActualizacion)
    .isIn(["Activo", "Inactivo", "En evaluación"]).withMessage("El estado debe ser Activo, Inactivo o En evaluación"),
];

export const validacionesBusqueda = [
  query("nombre").trim().notEmpty().withMessage("Envía el texto a buscar en ?nombre="),
];

// =====================================================================
// CRUD (listar, obtener, crear, actualizar, eliminar lógico, restaurar)
// =====================================================================
export const voluntarios = crearCrud({
  Modelo: Voluntario,
  etiqueta: "voluntario",
  camposPermitidos: ["nombre", "documento", "correo", "telefono", "disponibilidad", "estado"],

  // Regla de negocio: no se puede dar de baja a quien aún tiene turnos pendientes
  antesDeEliminar: async (registro) => {
    const pendientes = await Asignacion.count({ where: { voluntario_id: registro.id, estado: "Pendiente" } });
    if (pendientes > 0) {
      throw new ErrorApi(409, `No se puede eliminar: el voluntario tiene ${pendientes} asignación(es) pendiente(s)`);
    }
  },
});

// =====================================================================
// CONSULTAS Y REPORTES
// =====================================================================

// GET /voluntarios/buscar?nombre=ana   -> nombre que CONTENGA el texto (LIKE %texto%)
export const buscarPorNombre = async (req, res) => {
  const resultados = await Voluntario.findAll({
    where: { nombre: { [Op.like]: `%${req.query.nombre}%` } },
    order: [["nombre", "ASC"]],
  });
  ok(res, resultados, `${resultados.length} voluntario(s) encontrado(s)`);
};

// GET /voluntarios/reportes/resumen  -> total, por estado y nuevos del mes
export const resumenVoluntarios = async (req, res) => {
  const inicioMes = inicioMesBolivia();
  const [total, porEstado, nuevosEsteMes] = await Promise.all([
    Voluntario.count(),
    contarPorColumna(Voluntario, "estado"),
    Voluntario.count({ where: { fecha_registro: { [Op.gte]: inicioMes } } }),
  ]);
  ok(res, { total, porEstado, nuevosEsteMes }, "Resumen de voluntarios");
};

// GET /voluntarios/:id/asignaciones   -> relación 1 a N: turnos del voluntario
export const asignacionesDeVoluntario = async (req, res) => {
  const voluntario = await Voluntario.findByPk(req.params.id);
  if (!voluntario) throw new ErrorApi(404, `No existe el voluntario con id ${req.params.id}`);
  const asignaciones = await Asignacion.findAll({
    where: { voluntario_id: voluntario.id },
    include: [{ model: Proyecto.unscoped(), as: "proyecto", attributes: ["id", "nombre"] }],
    order: [["fecha", "ASC"]],
  });
  ok(res, { voluntario: { id: voluntario.id, nombre: voluntario.nombre }, asignaciones }, "Asignaciones del voluntario");
};

// GET /voluntarios/:id/asistencias    -> asistencias del voluntario y sus horas totales
export const asistenciasDeVoluntario = async (req, res) => {
  const voluntario = await Voluntario.findByPk(req.params.id);
  if (!voluntario) throw new ErrorApi(404, `No existe el voluntario con id ${req.params.id}`);
  const asistencias = await Asistencia.findAll({ where: { voluntario_id: voluntario.id }, order: [["fecha", "DESC"]] });
  const horasTotales = Number(await Asistencia.sum("horas", { where: { voluntario_id: voluntario.id } })) || 0;
  ok(res, { voluntario: { id: voluntario.id, nombre: voluntario.nombre }, horasTotales, asistencias }, "Asistencias del voluntario");
};
