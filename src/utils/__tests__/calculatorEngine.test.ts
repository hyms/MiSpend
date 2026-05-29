import { calculateExpression } from '../calculatorEngine';

describe('Calculator Engine', () => {
  it('should calculate simple addition', () => {
    expect(calculateExpression('10+5')).toBe(15);
  });

  it('should calculate simple subtraction', () => {
    expect(calculateExpression('20-5')).toBe(15);
  });

  it('should calculate simple multiplication', () => {
    expect(calculateExpression('2*5')).toBe(10);
  });

  it('should calculate simple division', () => {
    expect(calculateExpression('10/2')).toBe(5);
  });

  it('should return 0 for invalid inputs', () => {
    expect(calculateExpression('abc')).toBe(0);
  });

  it('should handle decimal precision', () => {
    expect(calculateExpression('10.5+2.25')).toBe(12.75);
  });
});
