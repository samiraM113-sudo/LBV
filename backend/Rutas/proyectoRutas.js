import express from "express";
import { validar, validarId } from "../Middlewares/validar.js";
import { autenticar, permitir, ADMIN, COORD } from "../Middlewares/autenticacion.js";
import { proyectos, validacionesProyecto, proyectosPorEstado, asignacionesDeProyecto } from "../Controladores/proyectoControlador.js";

// MÓDULO "Proyectos y programas": Administrador y Coordinador
const rutas = express.Router();
rutas.use(autenticar, permitir(ADMIN, COORD));

rutas.get("/reportes/por-estado", proyectosPorEstado);

rutas.get("/", proyectos.listar);
rutas.post("/", validacionesProyecto(false), validar, proyectos.crear);
rutas.get("/:id", validarId, proyectos.obtener);
rutas.get("/:id/asignaciones", validarId, asignacionesDeProyecto);
rutas.patch("/:id/restaurar", validarId, proyectos.restaurar);
rutas.patch("/:id", validarId, validacionesProyecto(true), validar, proyectos.actualizar);
rutas.delete("/:id", validarId, proyectos.eliminar);

export default rutas;
