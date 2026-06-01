import { type SQLiteDatabase } from 'expo-sqlite';
import { DEFAULT_ACCOUNTS, DEFAULT_CATEGORIES } from '../constants/defaults';

export const DATABASE_NAME = 'mispend.db';
export const DATABASE_VERSION = 3;

/**
 * Inicializa y migra la base de datos si es necesario.
 * Inserta datos semilla si las tablas están vacías.
 */
export async function migrateDbIfNeeded(db: SQLiteDatabase): Promise<void> {
  // Asegurarnos de habilitar llaves foráneas y modo WAL
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await db.execAsync('PRAGMA journal_mode = WAL;');
  
  // Obtener la versión actual de la base de datos
  let currentDbVersion = 0;
  try {
    const result = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version;');
    if (result) {
      currentDbVersion = result.user_version;
    }
  } catch (error) {
    console.error('Error leyendo user_version:', error);
  }

  // Dado que estamos en desarrollo, si la versión actual es menor que la requerida,
  // recreamos la base de datos completa de manera limpia para evitar desajustes de columnas.
  if (currentDbVersion < DATABASE_VERSION) {
    await db.withTransactionAsync(async () => {
      // 1. Eliminar tablas antiguas para asegurar una estructura fresca
      await db.execAsync('DROP TABLE IF EXISTS Transacciones;');
      await db.execAsync('DROP TABLE IF EXISTS Categorias;');
      await db.execAsync('DROP TABLE IF EXISTS Cuentas;');

      // 2. Crear Tabla Cuentas
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS Cuentas (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          nombre TEXT NOT NULL,
          tipo TEXT NOT NULL,
          saldo_inicial REAL DEFAULT 0.0,
          saldo_actual REAL DEFAULT 0.0
        );
      `);

      // 3. Crear Tabla Categorías (Con icono nativo para desarrollo rápido)
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS Categorias (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          nombre TEXT NOT NULL,
          color TEXT,
          tipo TEXT NOT NULL,
          icono TEXT
        );
      `);

      // 4. Crear Tabla Transacciones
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

       // 5. Insertar datos semilla (Seeding)
       await db.runAsync(
         "INSERT INTO Cuentas (nombre, tipo, saldo_inicial, saldo_actual) VALUES (?, ?, ?, ?);",
         [DEFAULT_ACCOUNTS.EFECTIVO, 'efectivo', 0.0, 0.0]
       );

       const defaultCategories = [
         [DEFAULT_CATEGORIES.COMPRAS, '#F43F5E', 'gasto', 'cart'],
         [DEFAULT_CATEGORIES.OTROS_GASTOS, '#64748B', 'gasto', 'ellipsis-horizontal'],
         [DEFAULT_CATEGORIES.SUELDO, '#10B981', 'ganancia', 'cash'],
         [DEFAULT_CATEGORIES.OTROS_INGRESOS, '#059669', 'ganancia', 'add-circle']
       ];

      for (const cat of defaultCategories) {
        await db.runAsync(
          "INSERT INTO Categorias (nombre, color, tipo, icono) VALUES (?, ?, ?, ?);",
          cat
        );
      }
    });

    // Actualizar la versión de la base de datos a la versión de desarrollo
    await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION};`);
  }
}
