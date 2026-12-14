import express from "express";
import { autenticar, permitir, ADMIN, COORD } from "../Middlewares/autenticacion.js";
import { resumenPanel, reporteImpacto } from "../Controladores/panelControlador.js";

const rutas = express.Router();
rutas.get("/panel/resumen", autenticar, resumenPanel); // Panel principal: los 3 roles
rutas.get("/reportes/impacto", autenticar, permitir(ADMIN, COORD), reporteImpacto); // "Reportes e impacto"
export default rutas;
