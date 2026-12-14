import express from "express";
import { config } from "./config/entorno.js";
import "./Modelos/relaciones.js"; // registra las relaciones 1-N entre modelos
import { cors } from "./Middlewares/cors.js";
import { rutaNoEncontrada, manejadorErrores } from "./Middlewares/errores.js";

import authRutas from "./Rutas/authRutas.js";
import usuarioRutas from "./Rutas/usuarioRutas.js";
import accesoRutas from "./Rutas/accesoRutas.js";
import voluntarioRutas from "./Rutas/voluntarioRutas.js";
import proyectoRutas from "./Rutas/proyectoRutas.js";
import asignacionRutas from "./Rutas/asignacionRutas.js";
import asistenciaRutas from "./Rutas/asistenciaRutas.js";
import capacitacionRutas from "./Rutas/capacitacionRutas.js";
import donacionRutas from "./Rutas/donacionRutas.js";
import panelRutas from "./Rutas/panelRutas.js";
import catalogoRutas from "./Rutas/catalogoRutas.js";
import docsRutas from "./docs/docsRutas.js";

// =====================================================================
// APLICACIÓN EXPRESS
// =====================================================================
export const app = express();

app.disable("x-powered-by"); 
app.set("trust proxy", config.confiarProxy); // solo confiar en X-Forwarded-For si hay un proxy real
app.use(cors);
app.use(express.json({ limit: "100kb" })); // JSON 

app.get("/", (req, res) => res.json({ ok: true, mensaje: "API LBV funcionando", version: "1.0.0" }));

// --- Documentación de la API (Scalar): http://localhost:3001/docs ---
app.use(docsRutas);

// --- Rutas de la API ---
app.use("/auth", authRutas);
app.use("/usuarios", usuarioRutas);
app.use("/accesos", accesoRutas);
app.use("/voluntarios", voluntarioRutas);
app.use("/proyectos", proyectoRutas);
app.use("/asignaciones", asignacionRutas);
app.use("/asistencias", asistenciaRutas);
app.use("/capacitaciones", capacitacionRutas);
app.use("/donaciones", donacionRutas);
app.use("/catalogos", catalogoRutas);
app.use("/", panelRutas); // /panel/resumen y /reportes/impacto

// --- Siempre al final: 404 y manejo central de errores ---
app.use(rutaNoEncontrada);
app.use(manejadorErrores);
