import { getCategoryReport, getPeriodTotals } from '../queries';
import { type SQLiteDatabase } from 'expo-sqlite';

// Mock de expo-sqlite para que no falle en entorno Node (Jest)
jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(),
}));

describe('Report Queries DB Engine', () => {
  let mockDb: jest.Mocked<Partial<SQLiteDatabase>>;

  beforeEach(() => {
    mockDb = {
      execAsync: jest.fn(),
      runAsync: jest.fn(),
      getFirstAsync: jest.fn(),
      getAllAsync: jest.fn(),
      withTransactionAsync: jest.fn((cb) => cb()),
    } as any;
  });

  test('getCategoryReport debe llamar a getAllAsync con los filtros y fechas correctas', async () => {
    const mockReportData = [
      {
        categoria_id: 1,
        categoria_nombre: 'Alimentación',
        categoria_icono: 'restaurant',
        categoria_color: '#EF4444',
        total: 1500.5,
      },
      {
        categoria_id: 2,
        categoria_nombre: 'Transporte',
        categoria_icono: 'car',
        categoria_color: '#3B82F6',
        total: 450.0,
      },
    ];

    (mockDb.getAllAsync as jest.Mock).mockResolvedValue(mockReportData);

    const startDate = '2026-05-01 00:00:00';
    const endDate = '2026-05-31 23:59:59';
    const accountId = 1;

    const result = await getCategoryReport(mockDb as SQLiteDatabase, startDate, endDate, accountId);

    // Verificar que retornó los datos esperados
    expect(result).toEqual(mockReportData);

    // Verificar que se hizo la consulta con los parámetros de fecha e id de cuenta
    expect(mockDb.getAllAsync).toHaveBeenCalledWith(
      expect.stringContaining("t.tipo = 'gasto'"),
      [startDate, endDate, accountId]
    );

    // Verificar que incluye filtrado por cuenta origen
    expect(mockDb.getAllAsync).toHaveBeenCalledWith(
      expect.stringContaining("AND t.cuenta_origen_id = ?"),
      expect.any(Array)
    );
  });

  test('getPeriodTotals debe ignorar transferencias y sumar gastos y ganancias correctamente', async () => {
    // Para gastos: simulamos que devuelve la suma total del periodo
    (mockDb.getFirstAsync as jest.Mock)
      .mockResolvedValueOnce({ total: 1950.5 })   // Primer llamado (gastos)
      .mockResolvedValueOnce({ total: 5000.0 });  // Segundo llamado (ganancias)

    const startDate = '2026-05-01 00:00:00';
    const endDate = '2026-05-31 23:59:59';

    const result = await getPeriodTotals(mockDb as SQLiteDatabase, startDate, endDate);

    // Debió devolver la sumatoria de gastos y ganancias
    expect(result).toEqual({
      total_gastos: 1950.5,
      total_ganancias: 5000.0,
    });

    // Validar que se realizaron exactamente 2 llamados independientes (uno para cada tipo, excluyendo transferencias)
    expect(mockDb.getFirstAsync).toHaveBeenCalledTimes(2);

    // Primer llamado: gastos
    expect(mockDb.getFirstAsync).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining("tipo = 'gasto'"),
      [startDate, endDate]
    );

    // Segundo llamado: ganancias
    expect(mockDb.getFirstAsync).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining("tipo = 'ganancia'"),
      [startDate, endDate]
    );

    // Verificar que las consultas NO incluyen 'transferencia' en las sumas
    expect(mockDb.getFirstAsync).not.toHaveBeenCalledWith(
      expect.stringContaining("tipo = 'transferencia'"),
      expect.any(Array)
    );
  });
});
