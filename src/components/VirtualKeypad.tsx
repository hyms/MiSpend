import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface VirtualKeypadProps {
  onKeyPress: (char: string) => void;
  onBackspace: () => void;
  biometricsSupported?: boolean;
  onTriggerBiometrics?: () => void;
}

export const VirtualKeypad: React.FC<VirtualKeypadProps> = React.memo(({
  onKeyPress,
  onBackspace,
  biometricsSupported = false,
  onTriggerBiometrics,
}) => {
  const keypadNumbers = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
  ];

  return (
    <View style={styles.keypadGrid}>
      {keypadNumbers.map((row, rIdx) => (
        <View key={rIdx} style={styles.keypadRow}>
          {row.map((num) => (
            <TouchableOpacity
              key={num}
              activeOpacity={0.7}
              onPress={() => onKeyPress(num)}
              style={styles.keypadKey}
              testID={`keypad-button-${num}`}
            >
              <Text style={styles.keypadKeyText}>{num}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ))}

      <View style={styles.keypadRow}>
        {/* Left Key: Biometrics if provided/supported */}
        {onTriggerBiometrics ? (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={onTriggerBiometrics}
            style={[styles.keypadKey, !biometricsSupported && styles.keypadKeyDisabled]}
            disabled={!biometricsSupported}
            testID="keypad-button-biometrics"
          >
            <Ionicons
              name="finger-print-outline"
              size={28}
              color={biometricsSupported ? '#10B981' : '#334155'}
            />
          </TouchableOpacity>
        ) : (
          <View style={[styles.keypadKey, styles.keypadKeyHidden]} />
        )}

        {/* Center Key: Zero */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => onKeyPress('0')}
          style={styles.keypadKey}
          testID="keypad-button-0"
        >
          <Text style={styles.keypadKeyText}>0</Text>
        </TouchableOpacity>

        {/* Right Key: Backspace */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onBackspace}
          style={styles.keypadKey}
          testID="keypad-button-backspace"
        >
          <Ionicons name="backspace-outline" size={26} color="#94A3B8" />
        </TouchableOpacity>
      </View>
    </View>
  );
});

VirtualKeypad.displayName = 'VirtualKeypad';

const styles = StyleSheet.create({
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
  keypadKeyHidden: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
    borderWidth: 0,
  },
  keypadKeyText: {
    fontSize: 26,
    fontWeight: '600',
    color: '#F8FAFC',
  },
});
