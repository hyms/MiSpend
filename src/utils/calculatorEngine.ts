/**
 * Parser de expresiones matemáticas para la calculadora integrada de MiSpend.
 * Realiza operaciones básicas (+, -, *, /) de forma local y segura,
 * limitando el resultado a un máximo de 2 decimales.
 */
export function parseExpression(expression: string): number {
  if (!expression) {
    return 0;
  }

  // 1. Limpiar caracteres no deseados. Solo permitimos números, puntos y operadores.
  let clean = expression.replace(/[^0-9+\-*/.]/g, '');

  if (!clean) {
    return 0;
  }

  // 2. Manejar operadores al final de la expresión (errores de sintaxis típicos al escribir)
  // Eliminamos de forma recursiva cualquier operador que haya quedado al final de la cadena
  while (clean && /[+\-*/.]$/.test(clean)) {
    clean = clean.slice(0, -1);
  }

  if (!clean) {
    return 0;
  }

  try {
    // 3. Evaluación segura de la expresión matemática sanitizada
    // Como hemos limpiado rigurosamente la cadena para permitir SOLO números y operadores básicos,
    // es completamente seguro evaluar con Function.
    const result = new Function(`return (${clean})`)();

    if (typeof result !== 'number' || isNaN(result) || !isFinite(result)) {
      return 0;
    }

    // 4. Redondear a un máximo de 2 decimales
    return Math.round((result + Number.EPSILON) * 100) / 100;
  } catch (error) {
    // En caso de error de sintaxis interna que no pudimos corregir recortando,
    // intentamos evaluar sub-expresiones anteriores o devolvemos 0
    return tryEvaluatePartial(clean);
  }
}

/**
 * Intenta evaluar la expresión de forma parcial de derecha a izquierda
 * eliminando tokens hasta encontrar una sub-expresión matemática válida.
 */
function tryEvaluatePartial(expression: string): number {
  let temp = expression;
  while (temp.length > 0) {
    temp = temp.slice(0, -1);
    // Eliminar operadores al final si quedan tras recortar
    while (temp && /[+\-*/.]$/.test(temp)) {
      temp = temp.slice(0, -1);
    }
    if (!temp) break;
    try {
      const result = new Function(`return (${temp})`)();
      if (typeof result === 'number' && !isNaN(result) && isFinite(result)) {
        return Math.round((result + Number.EPSILON) * 100) / 100;
      }
    } catch {
      // Continuar intentando recortar
    }
  }
  return 0;
}
