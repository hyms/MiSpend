import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';

const PIN_KEY = 'mispend_secure_pin';
const RECOVERY_QUESTION_KEY = 'mispend_recovery_question';
const RECOVERY_ANSWER_KEY = 'mispend_recovery_answer';
const BIOMETRICS_ENABLED_KEY = 'mispend_biometrics_enabled';

/**
 * Comprueba si ya se ha configurado un PIN de acceso.
 */
export async function isPinConfigured(): Promise<boolean> {
  try {
    const pin = await SecureStore.getItemAsync(PIN_KEY);
    return pin !== null && pin.length === 4;
  } catch (error) {
    console.error('Error comprobando configuración de PIN:', error);
    return false;
  }
}

/**
 * Registra un nuevo PIN y la pregunta de seguridad para recuperación.
 */
export async function setupAccess(
  pin: string,
  question: string,
  answer: string,
  enableBiometrics: boolean
): Promise<boolean> {
  try {
    if (pin.length !== 4) return false;
    await SecureStore.setItemAsync(PIN_KEY, pin);
    await SecureStore.setItemAsync(RECOVERY_QUESTION_KEY, question);
    // Guardamos la respuesta en minúsculas y sin espacios al inicio/final para que la comparación sea más robusta
    await SecureStore.setItemAsync(RECOVERY_ANSWER_KEY, answer.trim().toLowerCase());
    await SecureStore.setItemAsync(BIOMETRICS_ENABLED_KEY, enableBiometrics ? 'true' : 'false');
    return true;
  } catch (error) {
    console.error('Error al configurar acceso seguro:', error);
    return false;
  }
}

/**
 * Verifica si el PIN ingresado coincide con el guardado.
 */
export async function verifyPin(enteredPin: string): Promise<boolean> {
  try {
    const savedPin = await SecureStore.getItemAsync(PIN_KEY);
    return savedPin === enteredPin;
  } catch (error) {
    console.error('Error al verificar PIN:', error);
    return false;
  }
}

/**
 * Obtiene la pregunta de seguridad guardada.
 */
export async function getRecoveryQuestion(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(RECOVERY_QUESTION_KEY);
  } catch (error) {
    console.error('Error al obtener pregunta de seguridad:', error);
    return null;
  }
}

/**
 * Restablece el PIN si la respuesta de seguridad es correcta.
 */
export async function resetPinWithRecovery(enteredAnswer: string, newPin: string): Promise<boolean> {
  try {
    if (newPin.length !== 4) return false;
    const savedAnswer = await SecureStore.getItemAsync(RECOVERY_ANSWER_KEY);
    if (savedAnswer === enteredAnswer.trim().toLowerCase()) {
      await SecureStore.setItemAsync(PIN_KEY, newPin);
      return true;
    }
    return false;
  } catch (error) {
    console.error('Error al recuperar cuenta con respuesta:', error);
    return false;
  }
}

/**
 * Comprueba si la biometría está disponible y activada en la app.
 */
export async function isBiometricsEnabledAndSupported(): Promise<boolean> {
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    const isEnabled = await SecureStore.getItemAsync(BIOMETRICS_ENABLED_KEY);
    
    return hasHardware && isEnrolled && isEnabled === 'true';
  } catch (error) {
    console.error('Error comprobando biometría:', error);
    return false;
  }
}

/**
 * Solicita autenticación biométrica (Huella / Rostro).
 */
export async function authenticateWithBiometrics(reason = 'Accede de forma segura a MiSpend'): Promise<boolean> {
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    if (!hasHardware || !isEnrolled) return false;

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: reason,
      fallbackLabel: 'Ingresar PIN',
      disableDeviceFallback: true,
    });

    return result.success;
  } catch (error) {
    console.error('Error durante autenticación biométrica:', error);
    return false;
  }
}

/**
 * Permite cambiar el estado de activación de la biometría.
 */
export async function setBiometricsEnabled(enabled: boolean): Promise<void> {
  try {
    await SecureStore.setItemAsync(BIOMETRICS_ENABLED_KEY, enabled ? 'true' : 'false');
  } catch (error) {
    console.error('Error al actualizar preferencia de biometría:', error);
  }
}
