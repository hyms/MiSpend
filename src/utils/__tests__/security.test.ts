import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';
import {
  isPinConfigured,
  setupAccess,
  verifyPin,
  getRecoveryQuestion,
  resetPinWithRecovery,
  isBiometricsEnabledAndSupported,
  authenticateWithBiometrics,
  setBiometricsEnabled,
} from '../security';

// Mock de expo-secure-store
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
}));

// Mock de expo-local-authentication
jest.mock('expo-local-authentication', () => ({
  hasHardwareAsync: jest.fn(),
  isEnrolledAsync: jest.fn(),
  authenticateAsync: jest.fn(),
}));

describe('Security Utils Engine', () => {
  const mockGetItem = SecureStore.getItemAsync as jest.Mock;
  const mockSetItem = SecureStore.setItemAsync as jest.Mock;
  const mockHasHardware = LocalAuthentication.hasHardwareAsync as jest.Mock;
  const mockIsEnrolled = LocalAuthentication.isEnrolledAsync as jest.Mock;
  const mockAuthenticate = LocalAuthentication.authenticateAsync as jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('isPinConfigured', () => {
    test('debe retornar true si el PIN existe y es de 4 dígitos', async () => {
      mockGetItem.mockResolvedValue('1234');
      const result = await isPinConfigured();
      expect(result).toBe(true);
      expect(mockGetItem).toHaveBeenCalledWith('mispend_secure_pin');
    });

    test('debe retornar false si el PIN no existe', async () => {
      mockGetItem.mockResolvedValue(null);
      const result = await isPinConfigured();
      expect(result).toBe(false);
    });

    test('debe retornar false si el PIN tiene longitud incorrecta', async () => {
      mockGetItem.mockResolvedValue('123');
      const result = await isPinConfigured();
      expect(result).toBe(false);
    });
  });

  describe('setupAccess', () => {
    test('debe guardar el PIN, la pregunta, respuesta normalizada y preferencia de biometría', async () => {
      mockSetItem.mockResolvedValue(undefined);
      
      const success = await setupAccess('1234', '¿Mascota?', '  Fido  ', true);
      
      expect(success).toBe(true);
      expect(mockSetItem).toHaveBeenCalledWith('mispend_secure_pin', '1234');
      expect(mockSetItem).toHaveBeenCalledWith('mispend_recovery_question', '¿Mascota?');
      expect(mockSetItem).toHaveBeenCalledWith('mispend_recovery_answer', 'fido');
      expect(mockSetItem).toHaveBeenCalledWith('mispend_biometrics_enabled', 'true');
    });

    test('debe fallar si el PIN no es de 4 dígitos', async () => {
      const success = await setupAccess('12', '¿Mascota?', 'Fido', true);
      expect(success).toBe(false);
      expect(mockSetItem).not.toHaveBeenCalled();
    });
  });

  describe('verifyPin', () => {
    test('debe retornar true si coincide con el PIN guardado', async () => {
      mockGetItem.mockResolvedValue('4321');
      const result = await verifyPin('4321');
      expect(result).toBe(true);
    });

    test('debe retornar false si no coincide con el PIN guardado', async () => {
      mockGetItem.mockResolvedValue('4321');
      const result = await verifyPin('1111');
      expect(result).toBe(false);
    });
  });

  describe('getRecoveryQuestion', () => {
    test('debe obtener la pregunta de seguridad guardada', async () => {
      mockGetItem.mockResolvedValue('¿Ciudad?');
      const q = await getRecoveryQuestion();
      expect(q).toBe('¿Ciudad?');
      expect(mockGetItem).toHaveBeenCalledWith('mispend_recovery_question');
    });
  });

  describe('resetPinWithRecovery', () => {
    test('debe actualizar el PIN si la respuesta coincide (insensible a mayúsculas y espacios)', async () => {
      mockGetItem.mockResolvedValue('parís');
      mockSetItem.mockResolvedValue(undefined);

      const success = await resetPinWithRecovery('  París  ', '9999');

      expect(success).toBe(true);
      expect(mockSetItem).toHaveBeenCalledWith('mispend_secure_pin', '9999');
    });

    test('debe fallar si la respuesta no coincide', async () => {
      mockGetItem.mockResolvedValue('parís');

      const success = await resetPinWithRecovery('Londres', '9999');

      expect(success).toBe(false);
      expect(mockSetItem).not.toHaveBeenCalled();
    });

    test('debe fallar si el nuevo PIN no tiene 4 dígitos', async () => {
      mockGetItem.mockResolvedValue('parís');

      const success = await resetPinWithRecovery('parís', '99');

      expect(success).toBe(false);
      expect(mockSetItem).not.toHaveBeenCalled();
    });
  });

  describe('isBiometricsEnabledAndSupported', () => {
    test('debe retornar true si hay hardware, biometría registrada y está habilitado en la app', async () => {
      mockHasHardware.mockResolvedValue(true);
      mockIsEnrolled.mockResolvedValue(true);
      mockGetItem.mockResolvedValue('true');

      const result = await isBiometricsEnabledAndSupported();
      expect(result).toBe(true);
      expect(mockGetItem).toHaveBeenCalledWith('mispend_biometrics_enabled');
    });

    test('debe retornar false si no está habilitado en la app', async () => {
      mockHasHardware.mockResolvedValue(true);
      mockIsEnrolled.mockResolvedValue(true);
      mockGetItem.mockResolvedValue('false');

      const result = await isBiometricsEnabledAndSupported();
      expect(result).toBe(false);
    });

    test('debe retornar false si no hay hardware', async () => {
      mockHasHardware.mockResolvedValue(false);
      mockIsEnrolled.mockResolvedValue(true);
      mockGetItem.mockResolvedValue('true');

      const result = await isBiometricsEnabledAndSupported();
      expect(result).toBe(false);
    });
  });

  describe('authenticateWithBiometrics', () => {
    test('debe llamar a authenticateAsync y retornar su éxito', async () => {
      mockHasHardware.mockResolvedValue(true);
      mockIsEnrolled.mockResolvedValue(true);
      mockAuthenticate.mockResolvedValue({ success: true });

      const result = await authenticateWithBiometrics('Prueba');

      expect(result).toBe(true);
      expect(mockAuthenticate).toHaveBeenCalledWith({
        promptMessage: 'Prueba',
        fallbackLabel: 'Ingresar PIN',
        disableDeviceFallback: true,
      });
    });

    test('debe retornar false de inmediato si no hay soporte', async () => {
      mockHasHardware.mockResolvedValue(false);

      const result = await authenticateWithBiometrics();

      expect(result).toBe(false);
      expect(mockAuthenticate).not.toHaveBeenCalled();
    });
  });

  describe('setBiometricsEnabled', () => {
    test('debe guardar la preferencia en SecureStore', async () => {
      mockSetItem.mockResolvedValue(undefined);

      await setBiometricsEnabled(true);

      expect(mockSetItem).toHaveBeenCalledWith('mispend_biometrics_enabled', 'true');
    });
  });
});
