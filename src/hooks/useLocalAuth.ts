import { useState, useEffect, useCallback } from 'react';
import { Alert } from 'react-native';
import {
  isPinConfigured,
  setupAccess,
  verifyPin,
  getRecoveryQuestion,
  resetPinWithRecovery,
  isBiometricsEnabledAndSupported,
  authenticateWithBiometrics,
  setBiometricsEnabled,
} from '../utils/security';

export type AuthState = 'LOADING' | 'SETUP_PIN' | 'CONFIRM_PIN' | 'CHALLENGE_PIN' | 'AUTHORIZED' | 'RECOVERY';

export function useLocalAuth(dbReady: boolean = true) {
  const [authState, setAuthState] = useState<AuthState>('LOADING');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [inputPin, setInputPin] = useState('');
  const [biometricsSupported, setBiometricsSupported] = useState(false);
  const [recoveryQuestionText, setRecoveryQuestionText] = useState('Pregunta de seguridad');

  const resetSetup = useCallback(() => {
    setPin('');
    setConfirmPin('');
    setInputPin('');
    setAuthState('SETUP_PIN');
  }, []);

  const logout = useCallback(() => {
    setInputPin('');
    setAuthState('CHALLENGE_PIN');
  }, []);

  const triggerBiometricAuth = useCallback(async () => {
    const success = await authenticateWithBiometrics('Desbloquea MiSpend');
    if (success) {
      setAuthState('AUTHORIZED');
    }
  }, []);

  const initializeSecurity = useCallback(async () => {
    try {
      const pinSet = await isPinConfigured();
      const bioEnabled = await isBiometricsEnabledAndSupported();
      setBiometricsSupported(bioEnabled);

      if (!pinSet) {
        setAuthState('SETUP_PIN');
      } else {
        const qText = await getRecoveryQuestion();
        setRecoveryQuestionText(qText || 'Pregunta de seguridad');
        
        // Intentar autenticar por biometría de inmediato si está disponible
        if (bioEnabled) {
          const success = await authenticateWithBiometrics('Desbloquea MiSpend');
          if (success) {
            setAuthState('AUTHORIZED');
            return;
          }
        }
        setAuthState('CHALLENGE_PIN');
      }
    } catch (err) {
      console.error('Error inicializando seguridad:', err);
      setAuthState('CHALLENGE_PIN');
    }
  }, []);

  // Inicializar estado de seguridad una vez que la DB esté lista
  useEffect(() => {
    if (!dbReady) return;
    initializeSecurity();
  }, [dbReady, initializeSecurity]);

  const handleKeyPress = useCallback(async (char: string) => {
    setInputPin((prev) => {
      const updated = prev + char;
      if (updated.length === 4) {
        if (authState === 'CHALLENGE_PIN') {
          verifyPin(updated).then((isValid) => {
            if (isValid) {
              setAuthState('AUTHORIZED');
              setInputPin('');
            } else {
              Alert.alert('PIN Incorrecto', 'El PIN ingresado no coincide con el registrado.');
              setInputPin('');
            }
          });
        } else if (authState === 'SETUP_PIN') {
          setPin(updated);
          setAuthState('CONFIRM_PIN');
          return ''; // Limpiar inputPin para el siguiente paso
        } else if (authState === 'CONFIRM_PIN') {
          setConfirmPin(updated);
          return updated; // Mantener para la confirmación
        }
      }
      return updated;
    });
  }, [authState]);

  const handleBackspace = useCallback(() => {
    setInputPin((prev) => prev.slice(0, -1));
  }, []);

  const configureAccess = useCallback(async (
    setupPinVal: string,
    question: string,
    answer: string,
    enableBiometrics: boolean
  ): Promise<boolean> => {
    const success = await setupAccess(setupPinVal, question, answer, enableBiometrics);
    if (success) {
      setRecoveryQuestionText(question);
      const bioEnabled = await isBiometricsEnabledAndSupported();
      setBiometricsSupported(bioEnabled);
      setAuthState('AUTHORIZED');
      setPin('');
      setConfirmPin('');
      setInputPin('');
      return true;
    }
    return false;
  }, []);

  const recoverPin = useCallback(async (answer: string, newPin: string): Promise<boolean> => {
    const success = await resetPinWithRecovery(answer, newPin);
    if (success) {
      setInputPin('');
      setAuthState('CHALLENGE_PIN');
      return true;
    }
    return false;
  }, []);

  const updateBiometricsPreference = useCallback(async (enabled: boolean) => {
    await setBiometricsEnabled(enabled);
    setBiometricsSupported(enabled);
  }, []);

  return {
    authState,
    setAuthState,
    pin,
    confirmPin,
    inputPin,
    setInputPin,
    biometricsSupported,
    recoveryQuestionText,
    handleKeyPress,
    handleBackspace,
    triggerBiometricAuth,
    resetSetup,
    logout,
    configureAccess,
    recoverPin,
    updateBiometricsPreference,
  };
}
