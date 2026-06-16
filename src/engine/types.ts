export type UserProfile = 'SALARIED' | 'INDEPENDENT';

export interface BudgetInputs {
  profile: UserProfile;
  income: number;
  fixedExpenses: number;
  savingsGoal: number;
  timeRemainingDays: number;
  accumulatedSavings: number;
  realExpensesSoFar: number;
  past30DaysIncomeAvg?: number;
}

export interface BudgetResult {
  dailyAvailableSpending: number;
  tomorrowForecast: number;
  isInviable: boolean;
}
