import { BudgetInputs, BudgetResult } from './types';

function forecast(gd: number, realSoFar: number, daysLeft: number): number {
  return gd - (realSoFar - gd) / Math.max(daysLeft - 1, 1);
}

function isInviable(goal: number, saved: number, income: number, fixed: number): boolean {
  return (goal - saved) > (income - fixed);
}

export function calculateSalaried(inputs: BudgetInputs): BudgetResult {
  const monthsRemaining = inputs.timeRemainingDays / 30;
  const amr = inputs.savingsGoal / Math.max(monthsRemaining, 1);
  const gd = (inputs.income - inputs.fixedExpenses - amr - inputs.realExpensesSoFar) / Math.max(inputs.timeRemainingDays, 1);
  return {
    dailyAvailableSpending: Math.max(gd, 0),
    tomorrowForecast: Math.max(forecast(gd, inputs.realExpensesSoFar, inputs.timeRemainingDays), 0),
    isInviable: isInviable(inputs.savingsGoal, inputs.accumulatedSavings, inputs.income, inputs.fixedExpenses),
  };
}

export function calculateIndependent(inputs: BudgetInputs): BudgetResult {
  const sds = (inputs.past30DaysIncomeAvg || 0) * 0.8;
  const tr = inputs.savingsGoal / Math.max(inputs.income, 1);
  const fixedDaily = inputs.fixedExpenses / 30;
  const gd = (sds * (1 - tr)) - fixedDaily;
  return {
    dailyAvailableSpending: Math.max(gd, 0),
    tomorrowForecast: Math.max(forecast(gd, inputs.realExpensesSoFar, inputs.timeRemainingDays), 0),
    isInviable: isInviable(inputs.savingsGoal, inputs.accumulatedSavings, inputs.income, inputs.fixedExpenses),
  };
}

export function calculateBudget(inputs: BudgetInputs): BudgetResult {
  return inputs.profile === 'INDEPENDENT' ? calculateIndependent(inputs) : calculateSalaried(inputs);
}
