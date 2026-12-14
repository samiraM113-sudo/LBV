import express from "express";
import { validar, validarId } from "../Middlewares/validar.js";
import { autenticar, permitir, ADMIN, COORD } from "../Middlewares/autenticacion.js";
import {
  asignaciones, validacionesAsignacion, validacionesRangoFechas,
  asignacionesEntreFechas, asignacionesPorEstado, asignacionesProximas,
} from "../Controladores/asignacionControlador.js";

// MÓDULO "Asignaciones y turnos": Administrador y Coordinador
const rutas = express.Router();
rutas.use(autenticar, permitir(ADMIN, COORD));

rutas.get("/reportes/por-estado", asignacionesPorEstado);
rutas.get("/reportes/proximas", asignacionesProximas);
rutas.get("/fechas/:inicio/:fin", validacionesRangoFechas, validar, asignacionesEntreFechas);

rutas.get("/", asignaciones.listar);
rutas.post("/", validacionesAsignacion(false), validar, asignaciones.crear);
rutas.get("/:id", validarId, asignaciones.obtener);
rutas.patch("/:id/restaurar", validarId, asignaciones.restaurar);
rutas.patch("/:id", validarId, validacionesAsignacion(true), validar, asignaciones.actualizar);
rutas.delete("/:id", validarId, asignaciones.eliminar);

export default rutas;
