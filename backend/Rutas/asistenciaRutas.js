import express from "express";
import { validar, validarId } from "../Middlewares/validar.js";
import { autenticar, permitir, ADMIN, COORD, VOLUNT } from "../Middlewares/autenticacion.js";
import { validacionesRangoFechas } from "../Controladores/asignacionControlador.js";
import {
  asistencias, validacionesAsistencia, horasTotales, horasPorVoluntario, asistenciasEntreFechas,
} from "../Controladores/asistenciaControlador.js";

// MÓDULO "Asistencias y horas"
const rutas = express.Router();
rutas.use(autenticar);

rutas.get("/reportes/horas-totales", horasTotales);
rutas.get("/reportes/horas-por-voluntario", permitir(ADMIN, COORD), horasPorVoluntario);
rutas.get("/fechas/:inicio/:fin", validacionesRangoFechas, validar, asistenciasEntreFechas);

rutas.get("/", asistencias.listar);
rutas.post("/", permitir(ADMIN, COORD, VOLUNT), validacionesAsistencia(false), validar, asistencias.crear);
rutas.get("/:id", validarId, asistencias.obtener);
rutas.patch("/:id/restaurar", permitir(ADMIN, COORD), validarId, asistencias.restaurar);
rutas.patch("/:id", permitir(ADMIN, COORD), validarId, validacionesAsistencia(true), validar, asistencias.actualizar);
rutas.delete("/:id", permitir(ADMIN, COORD), validarId, asistencias.eliminar);

export default rutas;
