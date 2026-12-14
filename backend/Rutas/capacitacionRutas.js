import express from "express";
import { validar, validarId } from "../Middlewares/validar.js";
import { autenticar, permitir, ADMIN, COORD } from "../Middlewares/autenticacion.js";
import { capacitaciones, validacionesCapacitacion, capacitacionesPorEstado } from "../Controladores/capacitacionControlador.js";

// MÓDULO "Capacitaciones"
const rutas = express.Router();
rutas.use(autenticar);

rutas.get("/reportes/por-estado", capacitacionesPorEstado);

rutas.get("/", capacitaciones.listar);
rutas.post("/", permitir(ADMIN, COORD), validacionesCapacitacion(false), validar, capacitaciones.crear);
rutas.get("/:id", validarId, capacitaciones.obtener);
rutas.patch("/:id/restaurar", permitir(ADMIN, COORD), validarId, capacitaciones.restaurar);
rutas.patch("/:id", permitir(ADMIN, COORD), validarId, validacionesCapacitacion(true), validar, capacitaciones.actualizar);
rutas.delete("/:id", permitir(ADMIN, COORD), validarId, capacitaciones.eliminar);

export default rutas;
