import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';

export const PIN_KEY = 'mispend_user_pin_hash';

export const AuthService = {
  /**
   * Verifica si el dispositivo soporta biometría y si está configurada.
   */
  async isBiometricAvailable(): Promise<boolean> {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    return hasHardware && isEnrolled;
  },

  /**
   * Lanza la autenticación biométrica nativa.
   */
  async authenticateBiometric(): Promise<boolean> {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Autenticación MiSpend',
      cancelLabel: 'Usar PIN',
      disableDeviceFallback: true,
    });
    return result.success;
  },

  /**
   * Guarda el PIN de forma segura.
   */
  async savePin(pin: string): Promise<void> {
    await SecureStore.setItemAsync(PIN_KEY, pin);
  },

  /**
   * Verifica el PIN ingresado contra el almacenado.
   */
  async verifyPin(inputPin: string): Promise<boolean> {
    const storedPin = await SecureStore.getItemAsync(PIN_KEY);
    return inputPin === storedPin;
  },

  /**
   * Elimina el PIN (para cierre de sesión o reset).
   */
  async clearPin(): Promise<void> {
    await SecureStore.deleteItemAsync(PIN_KEY);
  }
};
