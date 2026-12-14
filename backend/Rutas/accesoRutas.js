import express from "express";
import { validar } from "../Middlewares/validar.js";
import { autenticar, permitir, ADMIN } from "../Middlewares/autenticacion.js";
import { listarAccesos, validacionesLog } from "../Controladores/accesoControlador.js";

// auditoria: solo lectura y solo Administrador
const rutas = express.Router();
rutas.get("/", autenticar, permitir(ADMIN), validacionesLog, validar, listarAccesos);
export default rutas;
