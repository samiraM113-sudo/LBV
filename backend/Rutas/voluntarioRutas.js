import express from "express";
import { validar, validarId } from "../Middlewares/validar.js";
import { autenticar, permitir, ADMIN, COORD } from "../Middlewares/autenticacion.js";
import {
  voluntarios, validacionesVoluntario, validacionesBusqueda,
  buscarPorNombre, resumenVoluntarios, asignacionesDeVoluntario, asistenciasDeVoluntario,
} from "../Controladores/voluntarioControlador.js";

// MÓDULO "Voluntarios y colaboradores": Administrador y Coordinador
const rutas = express.Router();
rutas.use(autenticar, permitir(ADMIN, COORD));

// IMPORTANTE: las rutas fijas (/buscar, /reportes/...) van ANTES de "/:id"
rutas.get("/buscar", validacionesBusqueda, validar, buscarPorNombre);
rutas.get("/reportes/resumen", resumenVoluntarios);

rutas.get("/", voluntarios.listar);
rutas.post("/", validacionesVoluntario(false), validar, voluntarios.crear);
rutas.get("/:id", validarId, voluntarios.obtener);
rutas.get("/:id/asignaciones", validarId, asignacionesDeVoluntario);
rutas.get("/:id/asistencias", validarId, asistenciasDeVoluntario);
rutas.patch("/:id/restaurar", validarId, voluntarios.restaurar);
rutas.patch("/:id", validarId, validacionesVoluntario(true), validar, voluntarios.actualizar);
rutas.delete("/:id", validarId, voluntarios.eliminar);

export default rutas;
