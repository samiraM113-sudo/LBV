import express from "express";
import { autenticar } from "../Middlewares/autenticacion.js";
import { Voluntario } from "../Modelos/voluntarioModelo.js";
import { Proyecto } from "../Modelos/proyectoModelo.js";
import { ok } from "../Utils/respuestas.js";

// =====================================================================
// CATÁLOGOS
// =====================================================================
const rutas = express.Router();
rutas.use(autenticar);

rutas.get("/voluntarios", async (req, res) => {
  ok(res, await Voluntario.findAll({ where: { estado: "Activo" }, attributes: ["id", "nombre"], order: [["nombre", "ASC"]] }), "Catálogo de voluntarios activos");
});
rutas.get("/proyectos", async (req, res) => {
  ok(res, await Proyecto.findAll({ attributes: ["id", "nombre"], order: [["nombre", "ASC"]] }), "Catálogo de proyectos");
});

export default rutas;
