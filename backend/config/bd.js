import { Sequelize } from "sequelize";
import { config } from "./entorno.js";

// =====================================================================
// CONEXIÓN A MySQL CON SEQUELIZE
// Mismo esquema que el backend, pero leyendo los datos desde el archivo .env
// =====================================================================
export const sequelize = new Sequelize(
  config.bd.nombre,
  config.bd.usuario,
  config.bd.clave,
  {
    host: config.bd.host,
    port: config.bd.puerto,
    dialect: "mysql",
    // En la nube: DB_SSL=true activa la conexión cifrada
    dialectOptions: config.bd.ssl ? { ssl: { rejectUnauthorized: true } } : {},
    logging: false,
    timezone: "-04:00", // hora de Bolivia
    define: {
      timestamps: false, // no usamos createdAt/updatedAt automáticos
      freezeTableName: true, 
    },
  }
);

export const conectaDB = async () => {
  try {
    await sequelize.authenticate();
    console.log(`Conectado con MySQL (base de datos: ${config.bd.nombre})`);
    // sync() solo CREA las tablas que falten, nunca borra ni modifica las existentes.
    await sequelize.sync();
    console.log("Modelos sincronizados");
  } catch (error) {
    console.error("Error de conexión con la base de datos:", error.message);
    console.error("Revisa que MySQL esté encendido en XAMPP y que hayas ejecutado baseDeDatos/lbv.sql");
    process.exit(1);
  }
};
