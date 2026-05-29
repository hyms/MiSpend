export const calculateExpression = (expression: string): number => {
  if (!expression || typeof expression !== 'string') return 0;
  
  // Validar caracteres permitidos
  if (/[^0-9+\-*/.]/.test(expression)) return 0;
  
  try {
    const parts = expression.split(/([+\-*/])/).filter(Boolean);
    if (parts.length === 0) return 0;
    
    let result = parseFloat(parts[0]);
    for (let i = 1; i < parts.length; i += 2) {
      const operator = parts[i];
      const nextNum = parseFloat(parts[i + 1]);
      if (isNaN(nextNum)) return 0;
      
      switch(operator) {
        case '+': result += nextNum; break;
        case '-': result -= nextNum; break;
        case '*': result *= nextNum; break;
        case '/': result /= nextNum; break;
        default: return 0;
      }
    }
    return Math.round(result * 100) / 100;
  } catch {
    return 0;
  }
};
