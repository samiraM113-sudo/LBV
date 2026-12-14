import express from "express";
import { validar, validarId } from "../Middlewares/validar.js";
import { autenticar, permitir, ADMIN, COORD, VOLUNT } from "../Middlewares/autenticacion.js";
import { validacionesRangoFechas } from "../Controladores/asignacionControlador.js";
import { donaciones, validacionesDonacion, donacionesPorTipo, donacionesEntreFechas } from "../Controladores/donacionControlador.js";

// MÓDULO "Donaciones": todos leen y registran, solo Administrador y Coordinador modifican o eliminan
const rutas = express.Router();
rutas.use(autenticar);

rutas.get("/reportes/por-tipo", donacionesPorTipo);
rutas.get("/fechas/:inicio/:fin", validacionesRangoFechas, validar, donacionesEntreFechas);

rutas.get("/", donaciones.listar);
rutas.post("/", permitir(ADMIN, COORD, VOLUNT), validacionesDonacion(false), validar, donaciones.crear);
rutas.get("/:id", validarId, donaciones.obtener);
rutas.patch("/:id/restaurar", permitir(ADMIN, COORD), validarId, donaciones.restaurar);
rutas.patch("/:id", permitir(ADMIN, COORD), validarId, validacionesDonacion(true), validar, donaciones.actualizar);
rutas.delete("/:id", permitir(ADMIN, COORD), validarId, donaciones.eliminar);

export default rutas;
