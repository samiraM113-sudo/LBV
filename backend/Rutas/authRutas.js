import express from "express";
import { validar } from "../Middlewares/validar.js";
import { autenticar } from "../Middlewares/autenticacion.js";
import {
  obtenerCaptcha, login, logout, perfil, solicitarCodigo, confirmarCodigo,
  validacionesLogin, validacionesSolicitarCodigo, validacionesConfirmarCodigo,
} from "../Controladores/authControlador.js";

// Rutas PÚBLICAS (no requieren token), excepto logout y perfil
const rutas = express.Router();

rutas.get("/captcha", obtenerCaptcha);
rutas.post("/login", validacionesLogin, validar, login);
rutas.post("/logout", autenticar, logout);
rutas.get("/perfil", autenticar, perfil);
rutas.post("/recuperar/solicitar", validacionesSolicitarCodigo, validar, solicitarCodigo);
rutas.post("/recuperar/confirmar", validacionesConfirmarCodigo, validar, confirmarCodigo);

export default rutas;
