import { DataTypes } from "sequelize";
import { sequelize } from "../config/bd.js";

// MODELO: sesiones
export const Sesion = sequelize.define("sesiones", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  usuario_id: { type: DataTypes.INTEGER, allowNull: false },
  token_hash: { type: DataTypes.CHAR(64), allowNull: false, unique: true },
  ip: { type: DataTypes.STRING(60), allowNull: false },
  navegador: { type: DataTypes.STRING(100), allowNull: false },
  creada: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  expira: { type: DataTypes.DATE, allowNull: false },
  revocada: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
});
