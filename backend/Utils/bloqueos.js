import { Bloqueo } from "../Modelos/bloqueoModelo.js";
import { config } from "../config/entorno.js";

// =====================================================================
// BLOQUEO POR INTENTOS FALLIDOS (3 intentos -> 30 segundos)
// Se controla por usuario Y por IP, guardado en la tabla bloqueos_acceso.
// =====================================================================
const { maxIntentos, segundosBloqueo } = config.seguridad;

// Devuelve los segundos que faltan de bloqueo (0 si no está bloqueado)
export async function segundosDeBloqueo(claves) {
  let maximo = 0;
  for (const clave of claves) {
    const fila = await Bloqueo.findOne({ where: { clave } });
    if (!fila) continue;
    if (fila.bloqueado_hasta) {
      const restantes = Math.ceil((new Date(fila.bloqueado_hasta).getTime() - Date.now()) / 1000);
      if (restantes > 0) {
        maximo = Math.max(maximo, restantes);
      } else {
        // El castigo ya terminó: se reinicia el contador (igual que el frontend)
        await fila.update({ intentos: 0, bloqueado_hasta: null });
      }
    }
  }
  return maximo;
}

// Suma un intento fallido a cada clave. Si llega al máximo, activa el bloqueo.
export async function registrarFallo(claves) {
  let bloqueado = false;
  let intentosMax = 0;
  for (const clave of claves) {
    const [fila] = await Bloqueo.findOrCreate({ where: { clave }, defaults: { intentos: 0 } });
    const intentos = fila.intentos + 1;
    intentosMax = Math.max(intentosMax, intentos);
    if (intentos >= maxIntentos) {
      bloqueado = true;
      await fila.update({ intentos, bloqueado_hasta: new Date(Date.now() + segundosBloqueo * 1000) });
    } else {
      await fila.update({ intentos });
    }
  }
  return { bloqueado, intentos: intentosMax, intentosRestantes: Math.max(0, maxIntentos - intentosMax), segundos: bloqueado ? segundosBloqueo : 0 };
}

// Login: se borran los contadores
export async function reiniciarIntentos(claves) {
  await Bloqueo.update({ intentos: 0, bloqueado_hasta: null }, { where: { clave: claves } });
}
