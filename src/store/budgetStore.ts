import { create } from 'zustand';
import { calculateBudget } from '../engine/budgetEngine';
import { BudgetResult, UserProfile } from '../engine/types';

interface BudgetState {
  profile: UserProfile;
  income: number;
  fixedExpenses: number;
  savingsGoal: number;
  timeRemainingDays: number;
  accumulatedSavings: number;
  realExpensesSoFar: number;
  past30DaysIncomeAvg: number;

  dailyAvailableSpending: number;
  tomorrowForecast: number;
  isInviable: boolean;

  hydrateFromGoal: (params: { profile: string; income: number; fixedExpenses: number; savingsGoal: number; timeRemainingDays: number }) => void;
  updateAll: (inputs: {
    profile?: UserProfile;
    income?: number;
    fixedExpenses?: number;
    savingsGoal?: number;
    timeRemainingDays?: number;
    accumulatedSavings?: number;
    realExpensesSoFar?: number;
    past30DaysIncomeAvg?: number;
  }) => void;
  addExpense: (amount: number) => void;
  addIncome: (amount: number) => void;
  reset: () => void;
}

const initialState = {
  profile: 'SALARIED' as UserProfile,
  income: 0,
  fixedExpenses: 0,
  savingsGoal: 0,
  timeRemainingDays: 30,
  accumulatedSavings: 0,
  realExpensesSoFar: 0,
  past30DaysIncomeAvg: 0,
  dailyAvailableSpending: 0,
  tomorrowForecast: 0,
  isInviable: false,
};

export const useBudgetStore = create<BudgetState>()((set, get) => ({
  ...initialState,

  hydrateFromGoal: (params) => {
    const inputs = {
      profile: (params.profile as UserProfile) ?? 'SALARIED',
      income: params.income,
      fixedExpenses: params.fixedExpenses,
      savingsGoal: params.savingsGoal,
      timeRemainingDays: params.timeRemainingDays,
      accumulatedSavings: 0,
      realExpensesSoFar: 0,
      past30DaysIncomeAvg: 0,
    };
    const result: BudgetResult = calculateBudget(inputs);
    set({ ...inputs, ...result });
  },

  updateAll: (inputs) => {
    const s = get();
    const merged = {
      profile: inputs.profile ?? s.profile ?? 'SALARIED',
      income: inputs.income ?? s.income,
      fixedExpenses: inputs.fixedExpenses ?? s.fixedExpenses,
      savingsGoal: inputs.savingsGoal ?? s.savingsGoal,
      timeRemainingDays: inputs.timeRemainingDays ?? s.timeRemainingDays,
      accumulatedSavings: inputs.accumulatedSavings ?? s.accumulatedSavings,
      realExpensesSoFar: inputs.realExpensesSoFar ?? s.realExpensesSoFar,
      past30DaysIncomeAvg: inputs.past30DaysIncomeAvg ?? s.past30DaysIncomeAvg,
    };

    const result: BudgetResult = calculateBudget(merged);

    set({ ...merged, ...result });
  },

  addExpense: (amount) => {
    const s = get();
    const newExpenses = s.realExpensesSoFar + amount;
    get().updateAll({ realExpensesSoFar: newExpenses });
  },

  addIncome: (amount) => {
    const s = get();
    const newIncome = s.income + amount;
    get().updateAll({ income: newIncome });
  },

  reset: () => set(initialState),
}));
