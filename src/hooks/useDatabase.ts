import { useState, useEffect, useCallback } from 'react';
import * as SQLite from 'expo-sqlite';
import { migrateDbIfNeeded } from '../database/db';
import {
  getAccounts,
  getCategories,
  getTransactions,
  getCategoryReport,
  getPeriodTotals,
  createTransaction,
  deleteCategory,
  createCategory,
  deleteAccount,
  deleteTransaction,
  getActiveGoal,
  getFixedExpensesByGoal,
  type Cuenta,
  type Categoria,
  type TransaccionConDetalles,
  type ReporteCategoria,
  type TotalesPeriodo,
  AccountType,
} from '../database/queries';
import { parseExpression } from '../utils/calculatorEngine';
import { useGoalStore } from '../store/goalStore';
import { useBudgetStore } from '../store/budgetStore';

export function useDatabase(isAuthenticated: boolean) {
  const [db, setDb] = useState<SQLite.SQLiteDatabase | null>(null);
  const [dbReady, setDbReady] = useState(false);
  const [accounts, setAccounts] = useState<Cuenta[]>([]);
  const [categories, setCategories] = useState<Categoria[]>([]);
  const [recentTransactions, setRecentTransactions] = useState<TransaccionConDetalles[]>([]);
  const [reportData, setReportData] = useState<ReporteCategoria[]>([]);
  const [periodTotals, setPeriodTotals] = useState<TotalesPeriodo>({ total_gastos: 0, total_ganancias: 0 });

  // Inicializar base de datos
  useEffect(() => {
    async function initialize() {
      try {
        const sqliteDb = await SQLite.openDatabaseAsync('mispend.db');
        await migrateDbIfNeeded(sqliteDb);
        setDb(sqliteDb);
        setDbReady(true);
      } catch (err) {
        console.error('Error inicializando base de datos:', err);
        setDbReady(true);
      }
    }
    initialize();
  }, []);

  // Cargar datos principales de la app
  const loadAppData = useCallback(async () => {
    if (!db) return;
    try {
      const accs = await getAccounts(db);
      setAccounts(accs);

      const cats = await getCategories(db);
      setCategories(cats);

      const txs = await getTransactions(db);
      setRecentTransactions(txs);

      const goal = await getActiveGoal(db);
      if (goal && goal.id) {
        const fixedExpenses = await getFixedExpensesByGoal(db, goal.id);
        const totalFixed = fixedExpenses.reduce((sum, f) => sum + f.monto, 0);

        useGoalStore.getState().setActiveGoal({
          id: goal.id,
          name: goal.nombre,
          amount: goal.monto_objetivo,
          saved: goal.monto_ahorrado,
          start: goal.fecha_inicio,
          end: goal.fecha_limite,
          profile: goal.perfil,
          income: goal.ingreso_estimado_mensual,
          fixedExpenses: totalFixed,
          currency: goal.moneda || '$',
        });

        const endDate = new Date(goal.fecha_limite);
        const now = new Date();
        const daysRemaining = Math.max(Math.ceil((endDate.getTime() - now.getTime()) / 86400000), 1);

        useBudgetStore.getState().hydrateFromGoal({
          profile: goal.perfil,
          income: goal.ingreso_estimado_mensual,
          fixedExpenses: totalFixed,
          savingsGoal: goal.monto_objetivo,
          timeRemainingDays: daysRemaining,
        });
      }
    } catch (error) {
      console.error('Error cargando datos principales:', error);
    }
  }, [db]);

  // Cargar datos de reportes mensuales
  const loadReportData = useCallback(async (accountIdFilter: number | null, selectedDate: Date = new Date()) => {
    if (!db) return;
    try {
      const year = selectedDate.getFullYear();
      const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
      const startOfPeriod = `${year}-${month}-01 00:00:00`;
      const endOfPeriod = `${year}-${month}-31 23:59:59`;

      const rData = await getCategoryReport(db, startOfPeriod, endOfPeriod, accountIdFilter || undefined);
      setReportData(rData);

      const totals = await getPeriodTotals(db, startOfPeriod, endOfPeriod, accountIdFilter || undefined);
      setPeriodTotals(totals);
    } catch (error) {
      console.error('Error cargando datos de reporte:', error);
    }
  }, [db]);

  // Recargar datos cuando el usuario se autentica
  useEffect(() => {
    if (isAuthenticated && db) {
      loadAppData();
    }
  }, [isAuthenticated, db, loadAppData]);

  const saveTransaction = useCallback(async (
    amountExpression: string,
    txType: 'gasto' | 'ganancia',
    description: string,
    categoryId: number,
    accountId: number
  ): Promise<boolean> => {
    if (!db) return false;
    const finalAmount = parseExpression(amountExpression);
    if (finalAmount === 0) {
      throw new Error('El monto debe ser mayor a 0');
    }

    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 19);

    await createTransaction(db, {
      monto: finalAmount,
      tipo: txType,
      descripcion: description.trim(),
      categoria_id: categoryId,
      cuenta_origen_id: accountId,
      cuenta_destino_id: null,
      fecha: nowStr,
      foto_path: null,
    });

    await loadAppData();
    return true;
  }, [db, loadAppData]);

  const addCategory = useCallback(async (nombre: string, color: string, tipo: 'gasto' | 'ganancia', icono: string): Promise<boolean> => {
    if (!db) return false;
    await db.runAsync(
      'INSERT INTO Categorias (nombre, color, tipo, icono) VALUES (?, ?, ?, ?);',
      [nombre, color, tipo, icono]
    );
    await loadAppData();
    return true;
  }, [db, loadAppData]);

  const removeCategory = useCallback(async (id: number): Promise<boolean> => {
    if (!db) return false;
    await deleteCategory(db, id);
    await loadAppData();
    return true;
  }, [db, loadAppData]);

  const addAccount = useCallback(async (nombre: string, tipo: AccountType, saldoInicial: number): Promise<boolean> => {
    if (!db) return false;
    await db.runAsync(
      'INSERT INTO Cuentas (nombre, tipo, saldo_inicial, saldo_actual) VALUES (?, ?, ?, ?);',
      [nombre, tipo, saldoInicial, saldoInicial]
    );
    await loadAppData();
    return true;
  }, [db, loadAppData]);

  const removeAccount = useCallback(async (id: number): Promise<boolean> => {
    if (!db) return false;
    await deleteAccount(db, id);
    await loadAppData();
    return true;
  }, [db, loadAppData]);

  const removeTransaction = useCallback(async (id: number): Promise<void> => {
    if (!db) return;
    await deleteTransaction(db, id);
    await loadAppData();
  }, [db, loadAppData]);

  const resetAllData = useCallback(async () => {
    if (!db) return;
    await db.execAsync('DELETE FROM Transacciones;');
    await db.execAsync('DELETE FROM Cuentas;');
    await db.execAsync('DELETE FROM Categorias;');
    await db.execAsync('PRAGMA user_version = 0;');
    await migrateDbIfNeeded(db);
    await loadAppData();
  }, [db, loadAppData]);

  const closeDb = useCallback(async () => {
    if (db) {
      await db.closeAsync();
      setDb(null);
    }
  }, [db]);

  const reopenDb = useCallback(async () => {
    const sqliteDb = await SQLite.openDatabaseAsync('mispend.db');
    setDb(sqliteDb);
  }, []);

  return {
    db,
    dbReady,
    accounts,
    categories,
    recentTransactions,
    reportData,
    periodTotals,
    loadAppData,
    loadReportData,
    saveTransaction,
    addCategory,
    removeCategory,
    addAccount,
    removeAccount,
    removeTransaction,
    resetAllData,
    closeDb,
    reopenDb,
  };
}
