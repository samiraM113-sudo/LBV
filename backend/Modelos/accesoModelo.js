import { DataTypes } from "sequelize";
import { sequelize } from "../config/bd.js";

// MODELO: accesos_log (auditoría)
// Registra usuario, IP, navegador, evento y fecha/hora de cada ingreso, salida,
// intento fallido, bloqueo y recuperación de contraseña.
export const Acceso = sequelize.define("accesos_log", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  usuario: { type: DataTypes.STRING(50), allowNull: false }, // texto: también se registran usuarios inexistentes
  ip: { type: DataTypes.STRING(60), allowNull: false },
  evento: { type: DataTypes.STRING(40), allowNull: false }, // Ingreso | Salida | Intento fallido | Bloqueo | Recuperación
  navegador: { type: DataTypes.STRING(100), allowNull: false },
  fecha: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
});
