import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface LockScreenProps {
  enteredPin: string;
  biometricsSupported: boolean;
  recoveryQuestionText: string;
  onUnlockWithPin: (char: string) => Promise<void>;
  onTriggerBiometrics: () => Promise<void>;
  onRecoverPin: (answer: string, newPin: string) => Promise<boolean>;
  onClearPin: () => void;
}

export const LockScreen: React.FC<LockScreenProps> = ({
  enteredPin,
  biometricsSupported,
  recoveryQuestionText,
  onUnlockWithPin,
  onTriggerBiometrics,
  onRecoverPin,
  onClearPin,
}) => {
  const [isRecovering, setIsRecovering] = useState(false);
  const [recoveryInputAnswer, setRecoveryInputAnswer] = useState('');
  const [newPinAfterRecovery, setNewPinAfterRecovery] = useState('');

  const handleRecoveryReset = async () => {
    if (!recoveryInputAnswer.trim()) {
      Alert.alert('Campo requerido', 'Escribe tu respuesta de recuperación.');
      return;
    }
    if (newPinAfterRecovery.length !== 4) {
      Alert.alert('PIN inválido', 'El nuevo PIN debe tener exactamente 4 dígitos.');
      return;
    }

    const success = await onRecoverPin(recoveryInputAnswer, newPinAfterRecovery);
    if (success) {
      Alert.alert('PIN Restablecido', 'Tu nuevo PIN ha sido configurado con éxito. Ya puedes ingresar.');
      setIsRecovering(false);
      setRecoveryInputAnswer('');
      setNewPinAfterRecovery('');
    } else {
      Alert.alert('Respuesta Incorrecta', 'La respuesta de seguridad es incorrecta.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.lockContainer}>
        <Ionicons name="lock-closed-outline" size={48} color="#10B981" style={{ marginBottom: 16 }} />
        <Text style={styles.lockTitle}>MiSpend Seguro</Text>
        <Text style={styles.lockSub}>Ingresa tu PIN de seguridad</Text>

        {/* Dots de PIN */}
        <View style={styles.dotsRow}>
          {[1, 2, 3, 4].map((dotIndex) => {
            const isFilled = enteredPin.length >= dotIndex;
            return (
              <View
                key={dotIndex}
                style={[styles.dot, isFilled && styles.dotFilled]}
              />
            );
          })}
        </View>

        {/* Keypad numérico */}
        <View style={styles.keypadGrid}>
          {[
            ['1', '2', '3'],
            ['4', '5', '6'],
            ['7', '8', '9'],
          ].map((row, rIdx) => (
            <View key={rIdx} style={styles.keypadRow}>
              {row.map((num) => (
                <TouchableOpacity
                  key={num}
                  activeOpacity={0.7}
                  onPress={() => onUnlockWithPin(num)}
                  style={styles.keypadKey}
                >
                  <Text style={styles.keypadKeyText}>{num}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ))}

          <View style={styles.keypadRow}>
            {/* Tecla Izquierda: Biometría */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onTriggerBiometrics}
              style={[styles.keypadKey, !biometricsSupported && styles.keypadKeyDisabled]}
              disabled={!biometricsSupported}
            >
              <Ionicons
                name="finger-print-outline"
                size={28}
                color={biometricsSupported ? '#10B981' : '#334155'}
              />
            </TouchableOpacity>

            {/* Tecla Centro: Cero */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => onUnlockWithPin('0')}
              style={styles.keypadKey}
            >
              <Text style={styles.keypadKeyText}>0</Text>
            </TouchableOpacity>

            {/* Tecla Derecha: Retroceso */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onClearPin}
              style={styles.keypadKey}
            >
              <Ionicons name="backspace-outline" size={26} color="#94A3B8" />
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setIsRecovering(true)}
          style={styles.forgotBtn}
        >
          <Text style={styles.forgotBtnText}>¿Olvidaste tu PIN?</Text>
        </TouchableOpacity>
      </View>

      {/* MODAL DE RECUPERACIÓN */}
      <Modal visible={isRecovering} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Recuperar Acceso</Text>
              <TouchableOpacity onPress={() => setIsRecovering(false)}>
                <Ionicons name="close" size={24} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.modalAlert}>
                Ingresa la respuesta a tu pregunta secreta de seguridad local para poder establecer un nuevo PIN.
              </Text>

              <Text style={styles.modalQuestionLabel}>Pregunta de Seguridad:</Text>
              <Text style={styles.modalQuestionText}>{recoveryQuestionText}</Text>

              <Text style={styles.inputLabel}>Tu Respuesta:</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Escribe tu respuesta de seguridad"
                placeholderTextColor="#64748B"
                autoCapitalize="none"
                autoCorrect={false}
                value={recoveryInputAnswer}
                onChangeText={setRecoveryInputAnswer}
              />

              <Text style={styles.inputLabel}>Crea un Nuevo PIN de 4 dígitos</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Nuevo PIN de 4 números"
                placeholderTextColor="#64748B"
                keyboardType="numeric"
                maxLength={4}
                secureTextEntry
                value={newPinAfterRecovery}
                onChangeText={setNewPinAfterRecovery}
              />

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleRecoveryReset}
                style={styles.submitButton}
              >
                <Text style={styles.submitButtonText}>Verificar y Restablecer PIN</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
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
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 48,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#334155',
  },
  dotFilled: {
    backgroundColor: '#10B981',
    transform: [{ scale: 1.15 }],
  },
  keypadGrid: {
    gap: 16,
    width: '100%',
    maxWidth: 280,
  },
  keypadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  keypadKey: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#1E293B',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  keypadKeyDisabled: {
    backgroundColor: '#0F172A',
    borderColor: '#1E293B',
  },
  keypadKeyText: {
    fontSize: 26,
    fontWeight: '600',
    color: '#F8FAFC',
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
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#1E293B',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#334155',
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#F8FAFC',
  },
  modalAlert: {
    fontSize: 13,
    color: '#F43F5E',
    backgroundColor: '#F43F5E10',
    padding: 10,
    borderRadius: 8,
    lineHeight: 18,
    marginBottom: 16,
  },
  modalQuestionLabel: {
    fontSize: 12,
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  modalQuestionText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#F8FAFC',
    marginVertical: 8,
    backgroundColor: '#0F172A',
    padding: 12,
    borderRadius: 8,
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
});
