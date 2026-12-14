// =====================================================================
// ERROR PERSONALIZADO DE LA API
// Lo lanzamos con "throw new ErrorApi(404, 'mensaje')" desde cualquier
// controlador; el middleware de errores (Middlewares/errores.js) lo
// convierte en una respuesta JSON con el código HTTP correcto.
// =====================================================================
export class ErrorApi extends Error {
  constructor(codigo, mensaje, extra = {}) {
    super(mensaje);
    this.codigo = codigo; // código HTTP (400, 401, 403, 404, 409, 429...)
    this.extra = extra; 
  }
}
