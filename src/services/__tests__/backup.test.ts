import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { exportDatabaseBackup, importDatabaseBackup } from '../backup';
import { Alert } from 'react-native';

// Mocks de las APIs de Expo
jest.mock('expo-file-system/legacy', () => ({
  getInfoAsync: jest.fn(),
  copyAsync: jest.fn(),
  makeDirectoryAsync: jest.fn(),
  deleteAsync: jest.fn(),
  documentDirectory: 'file:///documentDirectory/',
  cacheDirectory: 'file:///cacheDirectory/',
}));

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(),
  shareAsync: jest.fn(),
}));

jest.mock('expo-document-picker', () => ({
  getDocumentAsync: jest.fn(),
}));

jest.mock('expo-updates', () => ({
  reloadAsync: jest.fn().mockResolvedValue(undefined),
}));

describe('Backup and Restore Engine', () => {
  const mockGetInfo = FileSystem.getInfoAsync as jest.Mock;
  const mockCopy = FileSystem.copyAsync as jest.Mock;
  const mockIsSharingAvailable = Sharing.isAvailableAsync as jest.Mock;
  const mockShare = Sharing.shareAsync as jest.Mock;
  const mockGetDocument = DocumentPicker.getDocumentAsync as jest.Mock;
  let alertSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  });

  afterEach(() => {
    alertSpy.mockRestore();
  });

  describe('exportDatabaseBackup', () => {
    test('debe retornar false e informar con un Alert si la base de datos no existe', async () => {
      mockGetInfo.mockResolvedValue({ exists: false });

      const result = await exportDatabaseBackup();

      expect(result).toBe(false);
      expect(Alert.alert).toHaveBeenCalledWith(
        'Error',
        expect.stringContaining('No se encontró ninguna base de datos')
      );
    });

    test('debe copiar y compartir la base de datos si existe y compartir está disponible', async () => {
      mockGetInfo.mockResolvedValue({ exists: true });
      mockCopy.mockResolvedValue(undefined);
      mockIsSharingAvailable.mockResolvedValue(true);
      mockShare.mockResolvedValue(true);

      const result = await exportDatabaseBackup();

      expect(result).toBe(true);
      expect(mockCopy).toHaveBeenCalledWith({
        from: 'file:///documentDirectory/SQLite/mispend.db',
        to: expect.stringContaining('file:///cacheDirectory/mispend_backup_'),
      });
      expect(mockShare).toHaveBeenCalledWith(
        expect.stringContaining('file:///cacheDirectory/mispend_backup_'),
        expect.objectContaining({
          mimeType: 'application/x-sqlite3',
          dialogTitle: 'Guardar copia de seguridad de MiSpend',
        })
      );
    });

    test('debe retornar false si la opción de compartir no está disponible', async () => {
      mockGetInfo.mockResolvedValue({ exists: true });
      mockCopy.mockResolvedValue(undefined);
      mockIsSharingAvailable.mockResolvedValue(false);

      const result = await exportDatabaseBackup();

      expect(result).toBe(false);
      expect(Alert.alert).toHaveBeenCalledWith(
        'Error',
        expect.stringContaining('compartir no está disponible')
      );
    });
  });

  describe('importDatabaseBackup', () => {
    test('debe retornar false si el selector de archivos es cancelado por el usuario', async () => {
      mockGetDocument.mockResolvedValue({ canceled: true });

      const result = await importDatabaseBackup(jest.fn());

      expect(result).toBe(false);
    });

    test('debe procesar el archivo seleccionado, pedir confirmación y sobreescribir la base de datos local', async () => {
      mockGetDocument.mockResolvedValue({
        canceled: false,
        assets: [{ uri: 'file:///temp/selected_backup.db', name: 'selected_backup.db' }],
      });

      // Simular que el usuario presiona "Restaurar" y luego el "OK" final
      alertSpy.mockImplementation((title, message, buttons) => {
        if (buttons) {
          if (buttons.length === 1 && buttons[0] && buttons[0].onPress) {
            // El botón OK de la Alerta final
            buttons[0].onPress();
          } else if (buttons.length > 1 && buttons[1] && buttons[1].onPress) {
            // El botón "Restaurar"
            buttons[1].onPress();
          }
        }
      });

      mockGetInfo.mockResolvedValue({ exists: true });
      const mockCloseDb = jest.fn().mockResolvedValue(undefined);
      mockCopy.mockResolvedValue(undefined);

      const result = await importDatabaseBackup(mockCloseDb);

      expect(result).toBe(true);
      expect(mockCloseDb).toHaveBeenCalled();
      expect(FileSystem.deleteAsync).toHaveBeenCalledWith(
        'file:///documentDirectory/SQLite/mispend.db',
        { idempotent: true }
      );
      expect(mockCopy).toHaveBeenCalledWith({
        from: 'file:///temp/selected_backup.db',
        to: 'file:///documentDirectory/SQLite/mispend.db',
      });
    });
  });
});
