import { calculateSalaried, calculateIndependent, calculateBudget } from './budgetEngine';

describe('calculateBudget', () => {
  test('salaried profile', () => {
    const result = calculateBudget({
      profile: 'SALARIED', income: 3000, fixedExpenses: 1000, savingsGoal: 600,
      timeRemainingDays: 30, accumulatedSavings: 0, realExpensesSoFar: 0,
    });
    expect(result.dailyAvailableSpending).toBeCloseTo(46.67, 2);
  });

  test('independent profile', () => {
    const result = calculateBudget({
      profile: 'INDEPENDENT', income: 3000, fixedExpenses: 900, savingsGoal: 600,
      timeRemainingDays: 30, accumulatedSavings: 0, realExpensesSoFar: 0, past30DaysIncomeAvg: 2500,
    });
    expect(result.dailyAvailableSpending).toBe(1570);
  });
});

describe('calculateSalaried', () => {
  test('matches expected values', () => {
    const result = calculateSalaried({
      profile: 'SALARIED', income: 3000, fixedExpenses: 1000, savingsGoal: 600,
      timeRemainingDays: 30, accumulatedSavings: 0, realExpensesSoFar: 0,
    });
    expect(result.dailyAvailableSpending).toBeCloseTo(46.67, 2);
  });
});

describe('calculateIndependent', () => {
  test('matches expected values', () => {
    const result = calculateIndependent({
      profile: 'INDEPENDENT', income: 3000, fixedExpenses: 900, savingsGoal: 600,
      timeRemainingDays: 30, accumulatedSavings: 0, realExpensesSoFar: 0, past30DaysIncomeAvg: 2500,
    });
    expect(result.dailyAvailableSpending).toBe(1570);
  });
});
