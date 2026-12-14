import { DataTypes } from "sequelize";
import { sequelize } from "../config/bd.js";

// MODELO: bloqueos_acceso
export const Bloqueo = sequelize.define("bloqueos_acceso", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  clave: { type: DataTypes.STRING(120), allowNull: false, unique: true },
  intentos: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  bloqueado_hasta: { type: DataTypes.DATE, allowNull: true },
});
