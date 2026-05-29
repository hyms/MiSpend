import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View, Alert, TouchableOpacity, SafeAreaView } from 'react-native';
import { AuthService } from './src/services/authService';

type AuthState = 'LOADING' | 'CHALLENGE_PIN' | 'AUTHORIZED';

export default function App() {
  const [authState, setAuthState] = useState<AuthState>('LOADING');
  const [pin, setPin] = useState<string>('');

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    // Si no hay PIN configurado, podrías redirigir a un flujo de registro aquí
    const hasHardware = await AuthService.isBiometricAvailable();
    if (hasHardware) {
      const success = await AuthService.authenticateBiometric();
      if (success) {
        setAuthState('AUTHORIZED');
        return;
      }
    }
    setAuthState('CHALLENGE_PIN');
  };

  const handlePinPress = (digit: string | number) => {
    if (typeof digit === 'number') {
      if (pin.length < 4) {
        const newPin = pin + digit.toString();
        setPin(newPin);
        if (newPin.length === 4) verifyPin(newPin);
      }
    } else if (digit === '⌫') {
      setPin(pin.slice(0, -1));
    } else if (digit === '⚡') {
      checkAuth();
    }
  };

  const verifyPin = async (inputPin: string) => {
    const isValid = await AuthService.verifyPin(inputPin);
    if (isValid) {
      setAuthState('AUTHORIZED');
    } else {
      Alert.alert('Acceso Denegado', 'El PIN es incorrecto.');
      setPin('');
    }
  };

  if (authState === 'LOADING') {
    return (
      <View style={styles.container}>
        <Text style={styles.text}>Cargando seguridad...</Text>
      </View>
    );
  }

  if (authState === 'AUTHORIZED') {
    return (
      <View style={styles.container}>
        <Text style={styles.text}>Bienvenido a MiSpend</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>MiSpend</Text>
      <Text style={styles.subtitle}>Ingrese su PIN</Text>
      
      <View style={styles.pinContainer}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={[styles.circle, pin.length > i && styles.circleFilled]} />
        ))}
      </View>

      <View style={styles.keypad}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, '⚡', 0, '⌫'].map((btn, i) => (
          <TouchableOpacity 
            key={i} 
            style={styles.key} 
            onPress={() => handlePinPress(btn)}
          >
            <Text style={styles.keyText}>{btn}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <StatusBar style="light" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: '#F8FAFC', fontSize: 32, fontWeight: 'bold', marginBottom: 8 },
  subtitle: { color: '#94A3B8', fontSize: 16, marginBottom: 40 },
  text: { color: '#F8FAFC', fontSize: 18 },
  pinContainer: { flexDirection: 'row', gap: 20, marginBottom: 60 },
  circle: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#10B981' },
  circleFilled: { backgroundColor: '#10B981' },
  keypad: { flexDirection: 'row', flexWrap: 'wrap', width: 240, gap: 15 },
  key: { width: 70, height: 70, backgroundColor: '#1E293B', justifyContent: 'center', alignItems: 'center', borderRadius: 35 },
  keyText: { color: '#F8FAFC', fontSize: 24, fontWeight: '600' },
});
