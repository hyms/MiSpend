import React from 'react';
import { useLocalAuth } from './src/hooks/useLocalAuth';
import { LoadingScreen } from './src/screens/LoadingScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { RecoveryScreen } from './src/screens/RecoveryScreen';
import { AuthLockScreen } from './src/screens/AuthLockScreen';

export default function App() {
  const {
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
  } = useLocalAuth();

  if (authState === 'LOADING') return <LoadingScreen />;
  if (authState === 'AUTHORIZED') return <HomeScreen onLogout={logout} />;
  
  if (authState === 'RECOVERY') {
    return (
      <RecoveryScreen
        recoveryQuestionText={recoveryQuestionText}
        onRecoverPin={recoverPin}
        onCancel={() => setAuthState('CHALLENGE_PIN')}
      />
    );
  }

  // Para SETUP_PIN, CONFIRM_PIN, CHALLENGE_PIN, etc.
  return (
    <AuthLockScreen
      authState={authState}
      setAuthState={setAuthState}
      pin={pin}
      confirmPin={confirmPin}
      inputPin={inputPin}
      setInputPin={setInputPin}
      biometricsSupported={biometricsSupported}
      recoveryQuestionText={recoveryQuestionText}
      handleKeyPress={handleKeyPress}
      handleBackspace={handleBackspace}
      triggerBiometricAuth={triggerBiometricAuth}
      resetSetup={resetSetup}
      configureAccess={configureAccess}
    />
  );
}
