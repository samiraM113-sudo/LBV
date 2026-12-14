import express from "express";
import { especificacion } from "./openapi.js";

// GET /openapi.json -> en JSON (sirve para Swagger, Postman, etc.)
// GET /docs         -> documentación interactiva con Scalar (se carga desde un CDN)
const rutas = express.Router();

rutas.get("/openapi.json", (req, res) => res.json(especificacion));

rutas.get("/docs", (req, res) => {
  res.type("html").send(`<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>API LBV - Documentación</title>
  </head>
  <body>
    <script id="api-reference" data-url="/openapi.json"></script>
    <script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"></script>
  </body>
</html>`);
});

export default rutas;
