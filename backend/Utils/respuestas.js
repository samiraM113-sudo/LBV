// =====================================================================
// FORMATO ÚNICO DE RESPUESTA 
// =====================================================================
export const responder = (res, codigo, mensaje, datos = null) => {
  const cuerpo = { ok: true, mensaje };
  if (datos !== null) cuerpo.datos = datos;
  return res.status(codigo).json(cuerpo);
};

export const ok = (res, datos, mensaje = "Operación exitosa") => responder(res, 200, mensaje, datos);
export const creado = (res, datos, mensaje = "Registro creado correctamente") => responder(res, 201, mensaje, datos);
