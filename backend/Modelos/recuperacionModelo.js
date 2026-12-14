import { DataTypes } from "sequelize";
import { sequelize } from "../config/bd.js";

// MODELO: recuperaciones (codigos para restablecer la contraseña)
export const Recuperacion = sequelize.define("recuperaciones", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  usuario_id: { type: DataTypes.INTEGER, allowNull: false },
  codigo_hash: { type: DataTypes.CHAR(64), allowNull: false },
  intentos: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  expira: { type: DataTypes.DATE, allowNull: false },
  usado: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  creado: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
});
