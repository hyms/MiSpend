import { type SQLiteDatabase } from 'expo-sqlite';
import { DEFAULT_ACCOUNTS, DEFAULT_CATEGORIES } from '../constants/defaults';

export enum AccountType {
  Efectivo = 'efectivo',
  Banco = 'banco',
}

export interface Cuenta {
  id?: number;
  nombre: string;
  tipo: AccountType;
  saldo_inicial: number;
  saldo_actual: number;
}

export interface Categoria {
  id?: number;
  nombre: string;
  color: string;
  tipo: 'gasto' | 'ganancia';
  icono?: string;
}

export interface Transaccion {
  id?: number;
  monto: number;
  tipo: 'gasto' | 'ganancia' | 'transferencia';
  descripcion: string;
  categoria_id: number | null;
  cuenta_origen_id: number;
  cuenta_destino_id: number | null;
  fecha: string;
  foto_path: string | null;
}

export interface TransaccionConDetalles extends Transaccion {
  categoria_nombre?: string;
  categoria_color?: string;
  categoria_icono?: string;
  cuenta_origen_nombre?: string;
  cuenta_destino_nombre?: string;
}

export interface ReporteCategoria {
  categoria_id: number;
  categoria_nombre: string;
  categoria_icono?: string;
  categoria_color: string;
  total: number;
}

export interface MetaAhorro {
  id?: number;
  nombre: string;
  monto_objetivo: number;
  monto_ahorrado: number;
  perfil: string;
  fecha_inicio: string;
  fecha_limite: string;
  ingreso_estimado_mensual: number;
  activa: number;
  moneda: string;
}

export interface GastoFijo {
  id?: number;
  nombre: string;
  monto: number;
  periodicidad: string;
  dia_vencimiento: number | null;
  cuenta_id: number | null;
  presupuesto_id: number | null;
}

export interface TotalesPeriodo {
  total_gastos: number;
  total_ganancias: number;
}

// ==========================================
// CONSULTAS DE CUENTAS
// ==========================================

export async function getAccounts(db: SQLiteDatabase): Promise<Cuenta[]> {
  return await db.getAllAsync<Cuenta>('SELECT * FROM Cuentas ORDER BY nombre ASC;');
}

export async function createAccount(db: SQLiteDatabase, account: Omit<Cuenta, 'id'>): Promise<number> {
  const result = await db.runAsync(
    'INSERT INTO Cuentas (nombre, tipo, saldo_inicial, saldo_actual) VALUES (?, ?, ?, ?);',
    [account.nombre, account.tipo, account.saldo_inicial, account.saldo_inicial]
  );
  return result.lastInsertRowId;
}

/**
 * Elimina una cuenta reasignando sus transacciones a la cuenta por defecto (Efectivo).
 */
export async function deleteAccount(db: SQLiteDatabase, id: number): Promise<void> {
  const account = await db.getFirstAsync<Cuenta>('SELECT * FROM Cuentas WHERE id = ?;', [id]);
  if (!account) return;

  let defaultAccount = await db.getFirstAsync<Cuenta>('SELECT * FROM Cuentas WHERE nombre = ? LIMIT 1;', [DEFAULT_ACCOUNTS.EFECTIVO]);
  
  if (!defaultAccount) {
    const insertId = await createAccount(db, { nombre: DEFAULT_ACCOUNTS.EFECTIVO, tipo: AccountType.Efectivo, saldo_inicial: 0, saldo_actual: 0 });
    defaultAccount = { id: insertId, nombre: DEFAULT_ACCOUNTS.EFECTIVO, tipo: AccountType.Efectivo, saldo_inicial: 0, saldo_actual: 0 };
  }

  // Si se intenta eliminar la cuenta por defecto, lanzamos un error para proteger
  if (defaultAccount.id === id) {
    throw new Error('No se puede eliminar la cuenta principal por defecto.');
  }

  // 2. Reasignar transacciones y eliminar la cuenta
  await db.withTransactionAsync(async () => {
    const accountId = defaultAccount!.id!;
    await db.runAsync('UPDATE Transacciones SET cuenta_origen_id = ? WHERE cuenta_origen_id = ?;', [accountId, id]);
    await db.runAsync('UPDATE Transacciones SET cuenta_destino_id = ? WHERE cuenta_destino_id = ?;', [accountId, id]);
    await db.runAsync('DELETE FROM Cuentas WHERE id = ?;', [id]);
  });
}

// ==========================================
// CONSULTAS DE CATEGORÍAS
// ==========================================

export async function getCategories(db: SQLiteDatabase): Promise<Categoria[]> {
  return await db.getAllAsync<Categoria>('SELECT * FROM Categorias ORDER BY nombre ASC;');
}

export async function createCategory(db: SQLiteDatabase, category: Omit<Categoria, 'id'>): Promise<number> {
  const result = await db.runAsync(
    'INSERT INTO Categorias (nombre, color, tipo) VALUES (?, ?, ?);',
    [category.nombre, category.color, category.tipo]
  );
  return result.lastInsertRowId;
}

/**
 * Elimina una categoría reasignando sus transacciones a una por defecto.
 */
export async function deleteCategory(db: SQLiteDatabase, id: number): Promise<void> {
  const category = await db.getFirstAsync<Categoria>('SELECT * FROM Categorias WHERE id = ?;', [id]);
  if (!category) return;

  // 1. Identificar categoría por defecto
  const defaultName = category.tipo === 'gasto' ? DEFAULT_CATEGORIES.OTROS_GASTOS : DEFAULT_CATEGORIES.OTROS_INGRESOS;
  let defaultCategory = await db.getFirstAsync<Categoria>('SELECT * FROM Categorias WHERE nombre = ? AND tipo = ?;', [defaultName, category.tipo]);

  if (!defaultCategory) {
    const insertId = await createCategory(db, { nombre: defaultName, color: '#64748B', tipo: category.tipo });
    defaultCategory = { id: insertId, nombre: defaultName, color: '#64748B', tipo: category.tipo };
  }

  // 2. Reasignar transacciones y eliminar categoría en transacción
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE Transacciones SET categoria_id = ? WHERE categoria_id = ?;', [defaultCategory!.id!, id]);
    await db.runAsync('DELETE FROM Categorias WHERE id = ?;', [id]);
  });
}

// ==========================================
// CONSULTAS DE TRANSACCIONES
// ==========================================

export async function getTransactions(db: SQLiteDatabase, limit = 50): Promise<TransaccionConDetalles[]> {
  const query = `
    SELECT 
      t.*,
      c.nombre as categoria_nombre,
      c.color as categoria_color,
      co.nombre as cuenta_origen_nombre,
      cd.nombre as cuenta_destino_nombre
    FROM Transacciones t
    LEFT JOIN Categorias c ON t.categoria_id = c.id
    JOIN Cuentas co ON t.cuenta_origen_id = co.id
    LEFT JOIN Cuentas cd ON t.cuenta_destino_id = cd.id
    ORDER BY t.fecha DESC, t.id DESC
    LIMIT ?;
  `;
  return await db.getAllAsync<TransaccionConDetalles>(query, [limit]);
}

/**
 * Crea una transacción y actualiza los saldos de las cuentas en una sola transacción.
 */
export async function createTransaction(db: SQLiteDatabase, tx: Omit<Transaccion, 'id'>): Promise<number> {
  let insertedId = 0;

  await db.withTransactionAsync(async () => {
    // 1. Insertar la transacción
    const result = await db.runAsync(
      `INSERT INTO Transacciones (
        monto, tipo, descripcion, categoria_id, cuenta_origen_id, cuenta_destino_id, fecha, foto_path
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        tx.monto,
        tx.tipo,
        tx.descripcion,
        tx.categoria_id,
        tx.cuenta_origen_id,
        tx.cuenta_destino_id || null,
        tx.fecha,
        tx.foto_path || null
      ]
    );
    insertedId = result.lastInsertRowId;

    // 2. Actualizar saldos de las cuentas implicadas
    if (tx.tipo === 'gasto') {
      await db.runAsync(
        'UPDATE Cuentas SET saldo_actual = saldo_actual - ? WHERE id = ?;',
        [tx.monto, tx.cuenta_origen_id]
      );
    } else if (tx.tipo === 'ganancia') {
      await db.runAsync(
        'UPDATE Cuentas SET saldo_actual = saldo_actual + ? WHERE id = ?;',
        [tx.monto, tx.cuenta_origen_id]
      );
    } else if (tx.tipo === 'transferencia' && tx.cuenta_destino_id !== null) {
      // Origen disminuye
      await db.runAsync(
        'UPDATE Cuentas SET saldo_actual = saldo_actual - ? WHERE id = ?;',
        [tx.monto, tx.cuenta_origen_id]
      );
      // Destino aumenta
      await db.runAsync(
        'UPDATE Cuentas SET saldo_actual = saldo_actual + ? WHERE id = ?;',
        [tx.monto, tx.cuenta_destino_id]
      );
    }
  });

  return insertedId;
}

/**
 * Elimina una transacción revirtiendo los efectos en los saldos de las cuentas.
 */
export async function deleteTransaction(db: SQLiteDatabase, id: number): Promise<void> {
  const tx = await db.getFirstAsync<Transaccion>('SELECT * FROM Transacciones WHERE id = ?;', [id]);
  if (!tx) return;

  await db.withTransactionAsync(async () => {
    // 1. Revertir saldos de cuenta
    if (tx.tipo === 'gasto') {
      await db.runAsync(
        'UPDATE Cuentas SET saldo_actual = saldo_actual + ? WHERE id = ?;',
        [tx.monto, tx.cuenta_origen_id]
      );
    } else if (tx.tipo === 'ganancia') {
      await db.runAsync(
        'UPDATE Cuentas SET saldo_actual = saldo_actual - ? WHERE id = ?;',
        [tx.monto, tx.cuenta_origen_id]
      );
    } else if (tx.tipo === 'transferencia' && tx.cuenta_destino_id !== null) {
      // Revertir origen (volver a sumar)
      await db.runAsync(
        'UPDATE Cuentas SET saldo_actual = saldo_actual + ? WHERE id = ?;',
        [tx.monto, tx.cuenta_origen_id]
      );
      // Revertir destino (volver a restar)
      await db.runAsync(
        'UPDATE Cuentas SET saldo_actual = saldo_actual - ? WHERE id = ?;',
        [tx.monto, tx.cuenta_destino_id]
      );
    }

    // 2. Eliminar transacción
    await db.runAsync('DELETE FROM Transacciones WHERE id = ?;', [id]);
  });
}

// ==========================================
// CONSULTAS PARA REPORTES (REQUERIDO)
// ==========================================

/**
 * Obtiene la sumatoria de gastos agrupados por categoría en un periodo de fechas.
 * Si se especifica accountId, filtra solo para esa cuenta.
 */
export async function getCategoryReport(
  db: SQLiteDatabase,
  startDate: string, // YYYY-MM-DD HH:MM:SS u formato ISO
  endDate: string,   // YYYY-MM-DD HH:MM:SS u formato ISO
  accountId?: number
): Promise<ReporteCategoria[]> {
  let query = `
    SELECT 
      c.id as categoria_id,
      c.nombre as categoria_nombre,
      c.color as categoria_color,
      SUM(t.monto) as total
    FROM Transacciones t
    JOIN Categorias c ON t.categoria_id = c.id
    WHERE t.tipo = 'gasto'
      AND t.fecha BETWEEN ? AND ?
  `;

  const params: (string | number)[] = [startDate, endDate];

  if (accountId !== undefined && accountId !== null) {
    query += ' AND t.cuenta_origen_id = ?';
    params.push(accountId);
  }

  query += `
    GROUP BY c.id
    ORDER BY total DESC;
  `;

  return await db.getAllAsync<ReporteCategoria>(query, params);
}

/**
 * Obtiene el resumen de ingresos y gastos totales del período.
 * Las transferencias deben ser excluidas de los totales (requisito del prompt).
 */
export async function getPeriodTotals(
  db: SQLiteDatabase,
  startDate: string,
  endDate: string,
  accountId?: number
): Promise<TotalesPeriodo> {
  // Query para gastos (excluyendo transferencias)
  let queryGastos = `
    SELECT COALESCE(SUM(monto), 0.0) as total
    FROM Transacciones
    WHERE tipo = 'gasto'
      AND fecha BETWEEN ? AND ?
  `;
  const paramsGastos: (string | number)[] = [startDate, endDate];
  if (accountId !== undefined && accountId !== null) {
    queryGastos += ' AND cuenta_origen_id = ?';
    paramsGastos.push(accountId);
  }

  // Query para ganancias (excluyendo transferencias)
  let queryGanancias = `
    SELECT COALESCE(SUM(monto), 0.0) as total
    FROM Transacciones
    WHERE tipo = 'ganancia'
      AND fecha BETWEEN ? AND ?
  `;
  const paramsGanancias: (string | number)[] = [startDate, endDate];
  if (accountId !== undefined && accountId !== null) {
    queryGanancias += ' AND cuenta_origen_id = ?';
    paramsGanancias.push(accountId);
  }

  const resGasto = await db.getFirstAsync<{ total: number }>(queryGastos, paramsGastos);
  const resGanancia = await db.getFirstAsync<{ total: number }>(queryGanancias, paramsGanancias);

  return {
    total_gastos: resGasto ? resGasto.total : 0.0,
    total_ganancias: resGanancia ? resGanancia.total : 0.0
  };
}

// ==========================================
// CONSULTAS DE METAS DE AHORRO
// ==========================================

export async function getActiveGoal(db: SQLiteDatabase): Promise<MetaAhorro | null> {
  return await db.getFirstAsync<MetaAhorro>(
    'SELECT * FROM MetasAhorro WHERE activa = 1 ORDER BY id DESC LIMIT 1;'
  ) ?? null;
}

export async function createGoal(db: SQLiteDatabase, goal: Omit<MetaAhorro, 'id'>): Promise<number> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE MetasAhorro SET activa = 0 WHERE activa = 1;');
  });
  const result = await db.runAsync(
    `INSERT INTO MetasAhorro (nombre, monto_objetivo, monto_ahorrado, perfil, fecha_inicio, fecha_limite, ingreso_estimado_mensual, activa, moneda)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?);`,
    [goal.nombre, goal.monto_objetivo, goal.monto_ahorrado, goal.perfil, goal.fecha_inicio, goal.fecha_limite, goal.ingreso_estimado_mensual, goal.moneda]
  );
  return result.lastInsertRowId;
}

export async function updateGoalSavedAmount(db: SQLiteDatabase, goalId: number, amount: number): Promise<void> {
  await db.runAsync('UPDATE MetasAhorro SET monto_ahorrado = ? WHERE id = ?;', [amount, goalId]);
}

export async function deactivateGoal(db: SQLiteDatabase, goalId: number): Promise<void> {
  await db.runAsync('UPDATE MetasAhorro SET activa = 0 WHERE id = ?;', [goalId]);
}

// ==========================================
// CONSULTAS DE GASTOS FIJOS
// ==========================================

export async function getFixedExpensesByGoal(db: SQLiteDatabase, goalId: number): Promise<GastoFijo[]> {
  return await db.getAllAsync<GastoFijo>(
    'SELECT * FROM GastosFijos WHERE presupuesto_id = ? ORDER BY nombre ASC;',
    [goalId]
  );
}

export async function createFixedExpense(db: SQLiteDatabase, expense: Omit<GastoFijo, 'id'>): Promise<number> {
  const result = await db.runAsync(
    'INSERT INTO GastosFijos (nombre, monto, periodicidad, dia_vencimiento, cuenta_id, presupuesto_id) VALUES (?, ?, ?, ?, ?, ?);',
    [expense.nombre, expense.monto, expense.periodicidad, expense.dia_vencimiento, expense.cuenta_id, expense.presupuesto_id]
  );
  return result.lastInsertRowId;
}

export async function deleteFixedExpensesByGoal(db: SQLiteDatabase, goalId: number): Promise<void> {
  await db.runAsync('DELETE FROM GastosFijos WHERE presupuesto_id = ?;', [goalId]);
}

export async function getTotalFixedExpenses(db: SQLiteDatabase, goalId: number): Promise<number> {
  const result = await db.getFirstAsync<{ total: number }>(
    'SELECT COALESCE(SUM(monto), 0) as total FROM GastosFijos WHERE presupuesto_id = ?;',
    [goalId]
  );
  return result?.total ?? 0;
}
