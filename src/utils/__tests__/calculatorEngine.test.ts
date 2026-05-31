import { parseExpression } from '../calculatorEngine';

describe('Calculator Engine Parser', () => {
  test('debe realizar operaciones básicas suma y resta', () => {
    expect(parseExpression('150+45-20')).toBe(175);
  });

  test('debe realizar multiplicaciones y divisiones', () => {
    expect(parseExpression('10*5')).toBe(50);
    expect(parseExpression('10/3')).toBe(3.33); // Redondeado a máx 2 decimales
  });

  test('debe respetar el orden de las operaciones básicas o resolver secuencialmente', () => {
    // Si resolvemos secuencialmente: (100 + 5) * 2 - 10 = 210 - 10 = 200
    // Si resolvemos con precedencia: 100 + (5 * 2) - 10 = 100 + 10 - 10 = 100
    // Apoyemos precedencia matemática estándar:
    expect(parseExpression('100+5*2-10')).toBe(100);
  });

  test('debe limitar a un máximo de 2 decimales', () => {
    expect(parseExpression('0.1+0.2')).toBe(0.3);
    expect(parseExpression('20/6')).toBe(3.33);
    expect(parseExpression('1.1234*2')).toBe(2.25); // 2.2468 -> 2.25
  });

  test('debe manejar errores de sintaxis y devolver el último valor numérico válido', () => {
    // Si el usuario deja un operador al final, debe ignorarse y evaluar el prefijo
    expect(parseExpression('150+45-')).toBe(195);
    expect(parseExpression('10*5/')).toBe(50);
    expect(parseExpression('100+')).toBe(100);
  });

  test('debe devolver 0 para expresiones completamente inválidas', () => {
    expect(parseExpression('')).toBe(0);
    expect(parseExpression('abc')).toBe(0);
    expect(parseExpression('++--')).toBe(0);
  });
});
