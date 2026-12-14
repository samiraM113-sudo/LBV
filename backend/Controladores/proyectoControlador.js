import { body } from "express-validator";
import { Proyecto } from "../Modelos/proyectoModelo.js";
import { Asignacion } from "../Modelos/asignacionModelo.js";
import { Voluntario } from "../Modelos/voluntarioModelo.js";
import { crearCrud } from "../Utils/fabricaCrud.js";
import { contarPorColumna } from "../Utils/reportes.js";
import { ErrorApi } from "../Utils/errores.js";
import { ok } from "../Utils/respuestas.js";
import { campo } from "../Middlewares/validar.js";

// =====================================================================
// VALIDACIONES (express-validator)
// =====================================================================
export const validacionesProyecto = (esActualizacion = false) => [
  campo(body, "nombre", esActualizacion)
    .trim().notEmpty().withMessage("El nombre del proyecto no puede ir vacío")
    .isLength({ max: 150 }).withMessage("El nombre admite máximo 150 caracteres"),

  campo(body, "responsable", esActualizacion)
    .trim().notEmpty().withMessage("El responsable es obligatorio")
    .isLength({ max: 100 }).withMessage("El responsable admite máximo 100 caracteres"),

  campo(body, "fecha", esActualizacion)
    .isDate({ format: "YYYY-MM-DD", strictMode: true }).withMessage("La fecha de inicio debe ser válida (YYYY-MM-DD)"),

  campo(body, "estado", esActualizacion)
    .isIn(["Planificado", "En ejecución", "Finalizado"]).withMessage("El estado debe ser Planificado, En ejecución o Finalizado"),
];

// =====================================================================
// CRUD
// =====================================================================
export const proyectos = crearCrud({
  Modelo: Proyecto,
  etiqueta: "proyecto",
  camposPermitidos: ["nombre", "responsable", "fecha", "estado"],
  orden: [["fecha", "DESC"]],

  // Decisión (como el punto 5 de la práctica): un proyecto con asignaciones
  // pendientes NO se puede eliminar, para no dejar turnos sin proyecto.
  antesDeEliminar: async (registro) => {
    const pendientes = await Asignacion.count({ where: { proyecto_id: registro.id, estado: "Pendiente" } });
    if (pendientes > 0) {
      throw new ErrorApi(409, `No se puede eliminar: el proyecto tiene ${pendientes} asignación(es) pendiente(s)`);
    }
  },
});

// GET /proyectos/reportes/por-estado
export const proyectosPorEstado = async (req, res) => {
  ok(res, await contarPorColumna(Proyecto, "estado"), "Cantidad de proyectos por estado");
};

// GET /proyectos/:id/asignaciones  -> turnos de un proyecto con el nombre del voluntario
export const asignacionesDeProyecto = async (req, res) => {
  const proyecto = await Proyecto.findByPk(req.params.id);
  if (!proyecto) throw new ErrorApi(404, `No existe el proyecto con id ${req.params.id}`);
  const asignaciones = await Asignacion.findAll({
    where: { proyecto_id: proyecto.id },
    include: [{ model: Voluntario.unscoped(), as: "voluntario", attributes: ["id", "nombre"] }],
    order: [["fecha", "ASC"]],
  });
  ok(res, { proyecto: { id: proyecto.id, nombre: proyecto.nombre }, asignaciones }, "Asignaciones del proyecto");
};
