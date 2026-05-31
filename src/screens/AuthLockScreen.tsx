import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Switch,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PinDots } from '../components/PinDots';
import { VirtualKeypad } from '../components/VirtualKeypad';
import { AuthState } from '../hooks/useLocalAuth';

interface AuthLockScreenProps {
  authState: AuthState;
  setAuthState: (state: AuthState) => void;
  pin: string;
  confirmPin: string;
  inputPin: string;
  setInputPin: (pin: string) => void;
  biometricsSupported: boolean;
  recoveryQuestionText: string;
  handleKeyPress: (char: string) => void;
  handleBackspace: () => void;
  triggerBiometricAuth: () => Promise<void>;
  resetSetup: () => void;
  configureAccess: (
    setupPinVal: string,
    question: string,
    answer: string,
    enableBiometrics: boolean
  ) => Promise<boolean>;
}

const PREDEFINED_QUESTIONS = [
  '¿Cuál es el nombre de tu primera mascota?',
  '¿En qué ciudad naciste?',
  '¿Cuál era el nombre de tu escuela primaria?',
  '¿Cuál es tu comida favorita?',
];

export const AuthLockScreen: React.FC<AuthLockScreenProps> = ({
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
  configureAccess,
}) => {
  // Setup state for the questions and biometrics switch
  const [selectedQuestion, setSelectedQuestion] = useState(PREDEFINED_QUESTIONS[0]);
  const [customQuestion, setCustomQuestion] = useState('');
  const [recoveryAnswer, setRecoveryAnswer] = useState('');
  const [biometricsSetupEnabled, setBiometricsSetupEnabled] = useState(false);
  const [showDetailsForm, setShowDetailsForm] = useState(false);

  // When confirmPin is set and matches pin, show details setup form
  useEffect(() => {
    if (authState === 'CONFIRM_PIN' && confirmPin.length === 4) {
      if (pin === confirmPin) {
        setShowDetailsForm(true);
      } else {
        Alert.alert('Error', 'Los PINs no coinciden. Inténtalo de nuevo.');
        resetSetup();
      }
    }
  }, [authState, confirmPin, pin, resetSetup]);

  const handleRegisterAccess = async () => {
    if (!recoveryAnswer.trim()) {
      Alert.alert('Error', 'Debes escribir una respuesta de seguridad para la recuperación.');
      return;
    }

    const question = selectedQuestion === 'Otra...' ? customQuestion : selectedQuestion;
    if (!question.trim()) {
      Alert.alert('Error', 'Debes especificar una pregunta de seguridad.');
      return;
    }

    const success = await configureAccess(
      pin,
      question,
      recoveryAnswer,
      biometricsSetupEnabled
    );

    if (success) {
      Alert.alert('Configuración Exitosa', '¡Tu acceso seguro se ha configurado localmente!');
    } else {
      Alert.alert('Error', 'No se pudieron guardar los ajustes de seguridad.');
    }
  };

  // 1. SETUP PIN & CONFIRM PIN SCREENS
  if (authState === 'SETUP_PIN' || (authState === 'CONFIRM_PIN' && !showDetailsForm)) {
    return (
      <View style={styles.container}>
        <View style={styles.lockContainer}>
          <View style={styles.logoCircle}>
            <Ionicons name="wallet-outline" size={32} color="#10B981" />
          </View>
          <Text style={styles.lockTitle}>
            {authState === 'SETUP_PIN' ? 'Crea tu PIN de seguridad' : 'Confirma tu PIN'}
          </Text>
          <Text style={styles.lockSub}>
            {authState === 'SETUP_PIN'
              ? 'Ingresa 4 números para tu acceso seguro'
              : 'Ingresa el mismo PIN para confirmar'}
          </Text>

          <PinDots length={inputPin.length} />

          <VirtualKeypad
            onKeyPress={handleKeyPress}
            onBackspace={handleBackspace}
          />
        </View>
      </View>
    );
  }

  // 2. SETUP DETAILS FORM (after PIN is set and confirmed)
  if (showDetailsForm) {
    return (
      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        <View style={styles.authHeader}>
          <View style={styles.logoCircle}>
            <Ionicons name="shield-checkmark-outline" size={32} color="#10B981" />
          </View>
          <Text style={styles.authTitle}>Pregunta de Seguridad</Text>
          <Text style={styles.authSub}>Completa los datos de recuperación local</Text>
        </View>

        <View style={styles.authCard}>
          <Text style={styles.inputLabel}>Pregunta de Seguridad (Para recuperar tu PIN)</Text>
          <View style={styles.pickerContainer}>
            {PREDEFINED_QUESTIONS.map((q) => (
              <TouchableOpacity
                key={q}
                style={[
                  styles.pickerOption,
                  selectedQuestion === q && styles.pickerOptionActive,
                ]}
                onPress={() => setSelectedQuestion(q)}
              >
                <Text style={[styles.pickerOptionText, selectedQuestion === q && styles.pickerOptionTextActive]}>
                  {q}
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={[
                styles.pickerOption,
                selectedQuestion === 'Otra...' && styles.pickerOptionActive,
              ]}
              onPress={() => setSelectedQuestion('Otra...')}
            >
              <Text style={[styles.pickerOptionText, selectedQuestion === 'Otra...' && styles.pickerOptionTextActive]}>
                Otra pregunta personalizada...
              </Text>
            </TouchableOpacity>
          </View>

          {selectedQuestion === 'Otra...' && (
            <TextInput
              style={styles.textInput}
              placeholder="Escribe tu pregunta de seguridad aquí"
              placeholderTextColor="#64748B"
              value={customQuestion}
              onChangeText={setCustomQuestion}
            />
          )}

          <Text style={styles.inputLabel}>Respuesta de Seguridad</Text>
          <TextInput
            style={styles.textInput}
            placeholder="Tu respuesta secreta"
            placeholderTextColor="#64748B"
            autoCapitalize="none"
            autoCorrect={false}
            value={recoveryAnswer}
            onChangeText={setRecoveryAnswer}
          />

          <View style={styles.switchRow}>
            <View style={styles.switchLabelArea}>
              <Text style={styles.switchLabel}>Habilitar Biometría Nativa</Text>
              <Text style={styles.switchSubLabel}>Huella dactilar o reconocimiento facial</Text>
            </View>
            <Switch
              value={biometricsSetupEnabled}
              onValueChange={setBiometricsSetupEnabled}
              trackColor={{ false: '#334155', true: '#10B981' }}
              thumbColor="#F8FAFC"
            />
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleRegisterAccess}
            style={styles.submitButton}
          >
            <Text style={styles.submitButtonText}>Registrar Acceso Seguro</Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              setShowDetailsForm(false);
              resetSetup();
            }}
            style={styles.cancelBtn}
          >
            <Text style={styles.cancelBtnText}>Volver a empezar</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  // 3. CHALLENGE SCREEN (Standard Lock Screen)
  return (
    <View style={styles.container}>
      <View style={styles.lockContainer}>
        <Ionicons name="lock-closed-outline" size={48} color="#10B981" style={{ marginBottom: 16 }} />
        <Text style={styles.lockTitle}>MiSpend Seguro</Text>
        <Text style={styles.lockSub}>Ingresa tu PIN de seguridad</Text>

        <PinDots length={inputPin.length} />

        <VirtualKeypad
          onKeyPress={handleKeyPress}
          onBackspace={handleBackspace}
          biometricsSupported={biometricsSupported}
          onTriggerBiometrics={triggerBiometricAuth}
        />

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setAuthState('RECOVERY')}
          style={styles.forgotBtn}
          testID="forgot-pin-button"
        >
          <Text style={styles.forgotBtnText}>¿Olvidaste tu PIN?</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  lockContainer: {
    alignItems: 'center',
    paddingHorizontal: 40,
    justifyContent: 'center',
  },
  logoCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#10B98115',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  lockTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#F8FAFC',
    marginBottom: 4,
  },
  lockSub: {
    fontSize: 14,
    color: '#94A3B8',
    marginBottom: 32,
    textAlign: 'center',
  },
  forgotBtn: {
    marginTop: 32,
    padding: 10,
  },
  forgotBtnText: {
    color: '#94A3B8',
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  scrollContainer: {
    padding: 20,
    paddingTop: 40,
    backgroundColor: '#0F172A',
  },
  authHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  authTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#F8FAFC',
    marginBottom: 6,
  },
  authSub: {
    fontSize: 14,
    color: '#94A3B8',
  },
  authCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 40,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#94A3B8',
    marginBottom: 6,
    marginTop: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  textInput: {
    height: 48,
    borderRadius: 10,
    backgroundColor: '#0F172A',
    color: '#F8FAFC',
    paddingHorizontal: 14,
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 12,
  },
  pickerContainer: {
    marginBottom: 12,
    gap: 8,
  },
  pickerOption: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
    backgroundColor: '#0F172A',
  },
  pickerOptionActive: {
    borderColor: '#10B981',
    backgroundColor: '#10B98110',
  },
  pickerOptionText: {
    color: '#94A3B8',
    fontSize: 13,
  },
  pickerOptionTextActive: {
    color: '#10B981',
    fontWeight: 'bold',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#334155',
    marginTop: 12,
  },
  switchLabelArea: {
    flex: 1,
    marginRight: 10,
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  switchSubLabel: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  submitButton: {
    height: 52,
    borderRadius: 12,
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },
  submitButtonText: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: 'bold',
  },
  cancelBtn: {
    marginTop: 16,
    alignItems: 'center',
    padding: 10,
  },
  cancelBtnText: {
    color: '#94A3B8',
    fontSize: 14,
  },
});
