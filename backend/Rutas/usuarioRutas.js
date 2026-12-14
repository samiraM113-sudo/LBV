import express from "express";
import { validar, validarId } from "../Middlewares/validar.js";
import { autenticar, permitir, ADMIN } from "../Middlewares/autenticacion.js";
import { usuarios, validacionesUsuario } from "../Controladores/usuarioControlador.js";

// MÓDULO "Usuarios y acceso": solo el Administrador 
const rutas = express.Router();
rutas.use(autenticar, permitir(ADMIN));

rutas.get("/", usuarios.listar); // ?eliminados=true -> papelera
rutas.get("/:id", validarId, usuarios.obtener);
rutas.post("/", validacionesUsuario(false), validar, usuarios.crear);
rutas.patch("/:id/restaurar", validarId, usuarios.restaurar);
rutas.patch("/:id", validarId, validacionesUsuario(true), validar, usuarios.actualizar);
rutas.delete("/:id", validarId, usuarios.eliminar);

export default rutas;
