import { DataTypes } from "sequelize";
import { sequelize } from "../config/bd.js";

// MODELO: donaciones (aportes solidarios)
// El frontend tenía un solo campo de texto "50 paquetes" por lo qeu aqui se separa para sumar 
export const Donacion = sequelize.define(
  "donaciones",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    donante: { type: DataTypes.STRING(150), allowNull: false },
    tipo: {
      type: DataTypes.ENUM("Alimentos no perecederos", "Ropa y Abrigo", "Materiales escolares", "Monetario", "Otro"),
      allowNull: false,
    },
    cantidad: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      get() {
        return Number(this.getDataValue("cantidad"));
      },
    },
    unidad: { type: DataTypes.STRING(50), allowNull: true },
    fecha: { type: DataTypes.DATEONLY, allowNull: false },
    eliminado: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  },
  { defaultScope: { where: { eliminado: false } } }
);
