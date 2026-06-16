import { create } from 'zustand';
import { type SQLiteDatabase } from 'expo-sqlite';
import {
  getActiveGoal,
  createGoal,
  updateGoalSavedAmount,
  type MetaAhorro,
} from '../database/queries';

interface GoalState {
  activeGoalId: number | null;
  goalName: string;
  goalAmount: number;
  savedAmount: number;
  startDate: string;
  endDate: string;
  profile: string;
  income: number;
  fixedExpenses: number;
  currency: string;
  daysSinceLastConciliation: number;

  loadFromDb: (db: SQLiteDatabase) => Promise<void>;
  setActiveGoal: (goal: { id: number; name: string; amount: number; saved: number; start: string; end: string; profile: string; income: number; fixedExpenses: number; currency: string }) => void;
  updateSavedAmount: (amount: number) => void;
  markConciliated: () => void;
  reset: () => void;
}

const initialState = {
  activeGoalId: null as number | null,
  goalName: '',
  goalAmount: 0,
  savedAmount: 0,
  startDate: '',
  endDate: '',
  profile: 'SALARIED',
  income: 0,
  fixedExpenses: 0,
  currency: '$',
  daysSinceLastConciliation: 0,
};

export const useGoalStore = create<GoalState>()((set, get) => ({
  ...initialState,

  loadFromDb: async (db) => {
    try {
      const goal = await getActiveGoal(db);
      if (goal) {
        set({
          activeGoalId: goal.id ?? null,
          goalName: goal.nombre,
          goalAmount: goal.monto_objetivo,
          savedAmount: goal.monto_ahorrado,
          startDate: goal.fecha_inicio,
          endDate: goal.fecha_limite,
          profile: goal.perfil,
          income: goal.ingreso_estimado_mensual,
          currency: goal.moneda || '$',
        });
      }
    } catch (error) {
      console.error('Error cargando meta desde DB:', error);
    }
  },

  setActiveGoal: (goal) => set({
    activeGoalId: goal.id,
    goalName: goal.name,
    goalAmount: goal.amount,
    savedAmount: goal.saved,
    startDate: goal.start,
    endDate: goal.end,
    profile: goal.profile,
    income: goal.income,
    fixedExpenses: goal.fixedExpenses,
    currency: goal.currency,
  }),

  updateSavedAmount: (amount) => set({ savedAmount: amount }),

  markConciliated: () => set({ daysSinceLastConciliation: 0 }),

  reset: () => set(initialState),
}));
