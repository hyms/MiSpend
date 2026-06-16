import { type SQLiteDatabase } from 'expo-sqlite';
import { DEFAULT_ACCOUNTS, DEFAULT_CATEGORIES } from '../constants/defaults';

export const DATABASE_NAME = 'mispend.db';
export const DATABASE_VERSION = 6;

async function getCurrentVersion(db: SQLiteDatabase): Promise<number> {
  const result = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version;');
  return result?.user_version ?? 0;
}

async function seedDefaults(db: SQLiteDatabase): Promise<void> {
  const hasAccounts = await db.getFirstAsync<{ cnt: number }>('SELECT COUNT(*) as cnt FROM Cuentas;');
  if (hasAccounts && hasAccounts.cnt > 0) return;

  await db.runAsync(
    'INSERT INTO Cuentas (nombre, tipo, saldo_inicial, saldo_actual) VALUES (?, ?, ?, ?);',
    [DEFAULT_ACCOUNTS.EFECTIVO, 'efectivo', 0.0, 0.0]
  );

  const defaultCategories: [string, string, string, string][] = [
    [DEFAULT_CATEGORIES.COMPRAS, '#F43F5E', 'gasto', 'cart'],
    [DEFAULT_CATEGORIES.OTROS_GASTOS, '#64748B', 'gasto', 'ellipsis-horizontal'],
    [DEFAULT_CATEGORIES.SUELDO, '#10B981', 'ganancia', 'cash'],
    [DEFAULT_CATEGORIES.OTROS_INGRESOS, '#3B82F6', 'ganancia', 'add-circle'],
  ];

  for (const cat of defaultCategories) {
    await db.runAsync(
      'INSERT INTO Categorias (nombre, color, tipo, icono) VALUES (?, ?, ?, ?);',
      cat
    );
  }
}

export async function migrateDbIfNeeded(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await db.execAsync('PRAGMA journal_mode = WAL;');

  let currentVersion = await getCurrentVersion(db);

  if (currentVersion >= DATABASE_VERSION) return;

  // Versión 0: Crear schema inicial completo
  if (currentVersion === 0) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS Cuentas (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          nombre TEXT NOT NULL,
          tipo TEXT NOT NULL,
          saldo_inicial REAL DEFAULT 0.0,
          saldo_actual REAL DEFAULT 0.0
        );
      `);

      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS Categorias (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          nombre TEXT NOT NULL,
          color TEXT,
          tipo TEXT NOT NULL,
          icono TEXT
        );
      `);

      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS Transacciones (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          monto REAL NOT NULL,
          tipo TEXT NOT NULL,
          descripcion TEXT,
          categoria_id INTEGER,
          cuenta_origen_id INTEGER NOT NULL,
          cuenta_destino_id INTEGER,
          fecha TEXT NOT NULL,
          foto_path TEXT,
          FOREIGN KEY(categoria_id) REFERENCES Categorias(id) ON DELETE SET NULL,
          FOREIGN KEY(cuenta_origen_id) REFERENCES Cuentas(id),
          FOREIGN KEY(cuenta_destino_id) REFERENCES Cuentas(id)
        );
      `);

      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS MetasAhorro (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          nombre TEXT NOT NULL,
          monto_objetivo REAL NOT NULL,
          monto_ahorrado REAL DEFAULT 0.0,
          perfil TEXT NOT NULL,
          fecha_inicio TEXT NOT NULL,
          fecha_limite TEXT NOT NULL,
          ingreso_estimado_mensual REAL,
          activa INTEGER DEFAULT 1
        );
      `);

      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS GastosFijos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          nombre TEXT NOT NULL,
          monto REAL NOT NULL,
          periodicidad TEXT NOT NULL,
          dia_vencimiento INTEGER,
          cuenta_id INTEGER,
          FOREIGN KEY(cuenta_id) REFERENCES Cuentas(id)
        );
      `);
    });

    await seedDefaults(db);
    currentVersion = 4;
    await db.execAsync(`PRAGMA user_version = 4;`);
  }

  // Versión 4→5: Agregar moneda al plan activo y vincular gastos fijos al presupuesto
  if (currentVersion < 5) {
    await db.withTransactionAsync(async () => {
      const metaCols = await db.getAllAsync<{ name: string }>("PRAGMA table_info(MetasAhorro);");
      const hasMoneda = metaCols.some((c) => c.name === 'moneda');
      if (!hasMoneda) {
        await db.execAsync("ALTER TABLE MetasAhorro ADD COLUMN moneda TEXT DEFAULT '$';");
      }

      const gfCols = await db.getAllAsync<{ name: string }>("PRAGMA table_info(GastosFijos);");
      const hasPresupuestoId = gfCols.some((c) => c.name === 'presupuesto_id');
      if (!hasPresupuestoId) {
        await db.execAsync("ALTER TABLE GastosFijos ADD COLUMN presupuesto_id INTEGER REFERENCES MetasAhorro(id);");
      }
    });
    currentVersion = 5;
    await db.execAsync(`PRAGMA user_version = 5;`);
  }

  // Versión 5→6: Índices para queries frecuentes
  if (currentVersion < 6) {
    await db.withTransactionAsync(async () => {
      await db.execAsync('CREATE INDEX IF NOT EXISTS idx_transacciones_fecha ON Transacciones(fecha);');
      await db.execAsync('CREATE INDEX IF NOT EXISTS idx_transacciones_tipo ON Transacciones(tipo);');
      await db.execAsync('CREATE INDEX IF NOT EXISTS idx_metas_ahorro_activa ON MetasAhorro(activa);');
      await db.execAsync('CREATE INDEX IF NOT EXISTS idx_gastos_fijos_presupuesto ON GastosFijos(presupuesto_id);');
    });
    currentVersion = 6;
    await db.execAsync(`PRAGMA user_version = 6;`);
  }
}
