import { app } from "./app.js";
import { conectaDB } from "./config/bd.js";
import { config } from "./config/entorno.js";

// Punto de entrada
await conectaDB();

app.listen(config.puerto, () => {
  console.log(`Servidor LBV en http://localhost:${config.puerto}`);
});

// Un error inesperado fuera de una ruta no debe tumbar el servidor sin dejar rastro
process.on("unhandledRejection", (motivo) => console.error("Promesa rechazada sin control:", motivo));
