import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

interface RecoveryScreenProps {
  recoveryQuestionText: string;
  onRecoverPin: (answer: string, newPin: string) => Promise<boolean>;
  onCancel: () => void;
}

export const RecoveryScreen: React.FC<RecoveryScreenProps> = ({
  recoveryQuestionText,
  onRecoverPin,
  onCancel,
}) => {
  const [answer, setAnswer] = useState('');
  const [newPin, setNewPin] = useState('');

  const handleRecover = async () => {
    if (!answer.trim()) {
      Alert.alert('Campo requerido', 'Escribe tu respuesta de recuperación.');
      return;
    }
    if (newPin.length !== 4) {
      Alert.alert('PIN inválido', 'El nuevo PIN debe tener exactamente 4 dígitos.');
      return;
    }

    const success = await onRecoverPin(answer, newPin);
    if (success) {
      Alert.alert(
        'PIN Restablecido',
        'Tu nuevo PIN ha sido configurado con éxito. Ya puedes ingresar.'
      );
    } else {
      Alert.alert('Respuesta Incorrecta', 'La respuesta de seguridad es incorrecta.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <TouchableOpacity onPress={onCancel} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#94A3B8" />
          </TouchableOpacity>
          <Text style={styles.title}>Recuperar Acceso</Text>
        </View>

        <Text style={styles.alertText}>
          Ingresa la respuesta a tu pregunta secreta de seguridad local para poder establecer un nuevo PIN.
        </Text>

        <Text style={styles.label}>Pregunta de Seguridad:</Text>
        <Text style={styles.questionText}>{recoveryQuestionText}</Text>

        <Text style={styles.label}>Tu Respuesta:</Text>
        <TextInput
          style={styles.textInput}
          placeholder="Escribe tu respuesta de seguridad"
          placeholderTextColor="#64748B"
          autoCapitalize="none"
          autoCorrect={false}
          value={answer}
          onChangeText={setAnswer}
          testID="recovery-answer-input"
        />

        <Text style={styles.label}>Crea un Nuevo PIN de 4 dígitos</Text>
        <TextInput
          style={styles.textInput}
          placeholder="Nuevo PIN de 4 números"
          placeholderTextColor="#64748B"
          keyboardType="numeric"
          maxLength={4}
          secureTextEntry
          value={newPin}
          onChangeText={setNewPin}
          testID="recovery-new-pin-input"
        />

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleRecover}
          style={styles.submitButton}
          testID="recovery-submit-button"
        >
          <Text style={styles.submitButtonText}>Verificar y Restablecer PIN</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  scrollContent: {
    padding: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    gap: 12,
  },
  backButton: {
    padding: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#F8FAFC',
  },
  alertText: {
    fontSize: 13,
    color: '#F43F5E',
    backgroundColor: '#F43F5E10',
    padding: 12,
    borderRadius: 8,
    lineHeight: 18,
    marginBottom: 24,
  },
  label: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#94A3B8',
    marginBottom: 6,
    marginTop: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  questionText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#F8FAFC',
    marginVertical: 8,
    backgroundColor: '#1E293B',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  textInput: {
    height: 48,
    borderRadius: 10,
    backgroundColor: '#1E293B',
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
