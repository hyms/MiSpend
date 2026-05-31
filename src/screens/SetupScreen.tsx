import React, { useState } from 'react';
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

const PREDEFINED_QUESTIONS = [
  '¿Cuál es el nombre de tu primera mascota?',
  '¿En qué ciudad naciste?',
  '¿Cuál era el nombre de tu escuela primaria?',
  '¿Cuál es tu comida favorita?',
];

interface SetupScreenProps {
  onConfigureAccess: (
    pin: string,
    question: string,
    answer: string,
    enableBiometrics: boolean
  ) => Promise<boolean>;
}

export const SetupScreen: React.FC<SetupScreenProps> = ({ onConfigureAccess }) => {
  const [pinSetup, setPinSetup] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [selectedQuestion, setSelectedQuestion] = useState(PREDEFINED_QUESTIONS[0]);
  const [customQuestion, setCustomQuestion] = useState('');
  const [recoveryAnswer, setRecoveryAnswer] = useState('');
  const [biometricsSetupEnabled, setBiometricsSetupEnabled] = useState(false);

  const handleSetupPin = async () => {
    if (pinSetup.length !== 4) {
      Alert.alert('Error', 'El PIN debe ser de exactamente 4 dígitos.');
      return;
    }
    if (pinSetup !== pinConfirm) {
      Alert.alert('Error', 'Los PINs no coinciden.');
      return;
    }
    if (!recoveryAnswer.trim()) {
      Alert.alert('Error', 'Debes escribir una respuesta de seguridad para la recuperación.');
      return;
    }

    const question = selectedQuestion === 'Otra...' ? customQuestion : selectedQuestion;
    if (!question.trim()) {
      Alert.alert('Error', 'Debes especificar una pregunta de seguridad.');
      return;
    }

    const success = await onConfigureAccess(
      pinSetup,
      question,
      recoveryAnswer,
      biometricsSetupEnabled
    );

    if (success) {
      Alert.alert('Configuración Exitosa', '¡Tu acceso seguro se ha configurado localmente!');
    } else {
      Alert.alert('Error', 'No se pudieron guardar los ajustes de seguridad en el almacén seguro.');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
      <View style={styles.authHeader}>
        <View style={styles.logoCircle}>
          <Ionicons name="wallet" size={32} color="#10B981" />
        </View>
        <Text style={styles.authTitle}>Configura tu Acceso</Text>
        <Text style={styles.authSub}>Establece tus credenciales 100% locales</Text>
      </View>

      <View style={styles.authCard}>
        {/* PIN de 4 dígitos */}
        <Text style={styles.inputLabel}>Crea un PIN de 4 dígitos</Text>
        <TextInput
          style={styles.textInput}
          placeholder="Ingresa 4 números"
          placeholderTextColor="#64748B"
          keyboardType="numeric"
          maxLength={4}
          secureTextEntry
          value={pinSetup}
          onChangeText={setPinSetup}
        />

        <Text style={styles.inputLabel}>Confirma tu PIN</Text>
        <TextInput
          style={styles.textInput}
          placeholder="Confirma tus 4 números"
          placeholderTextColor="#64748B"
          keyboardType="numeric"
          maxLength={4}
          secureTextEntry
          value={pinConfirm}
          onChangeText={setPinConfirm}
        />

        {/* Pregunta de recuperación */}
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

        {/* Biometría */}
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
          onPress={handleSetupPin}
          style={styles.submitButton}
        >
          <Text style={styles.submitButtonText}>Registrar Acceso Seguro</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContainer: {
    padding: 20,
    paddingTop: 40,
  },
  authHeader: {
    alignItems: 'center',
    marginBottom: 24,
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
});
