import React, { useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CalculatorButton } from './CalculatorButton';

interface CalculatorKeyboardProps {
  expression: string;
  onPressKey: (key: string) => void;
  onPressBackspace: () => void;
  onPressClear: () => void;
  onPressEqual: () => void;
  realtimeValue: number;
  currency?: string;
}

export const CalculatorKeyboard: React.FC<CalculatorKeyboardProps> = React.memo(({
  expression,
  onPressKey,
  onPressBackspace,
  onPressClear,
  onPressEqual,
  realtimeValue,
  currency = '$',
}) => {
  const buttons = [
    ['7', '8', '9', '/'],
    ['4', '5', '6', '*'],
    ['1', '2', '3', '-'],
    ['C', '0', '.', '+'],
  ];

  const handlePress = useCallback((char: string) => {
    if (char === 'C') onPressClear();
    else onPressKey(char);
  }, [onPressClear, onPressKey]);

  return (
    <View style={styles.container}>
      <View style={styles.displayArea}>
        <Text style={styles.expressionText} numberOfLines={1} adjustsFontSizeToFit>
          {expression || '0'}
        </Text>
        {expression.length > 0 && (
          <Text style={styles.previewText}>
            = {currency}{realtimeValue.toLocaleString('es-ES', { minimumFractionDigits: 2 })}
          </Text>
        )}
      </View>

      <View style={styles.grid}>
        {buttons.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.row}>
            {row.map((char) => (
              <CalculatorButton
                key={char}
                char={char}
                onPress={handlePress}
                style={[
                  ['+', '-', '*', '/'].includes(char) && styles.operatorButton,
                  char === 'C' && styles.clearButton,
                ]}
                textStyle={[
                  ['+', '-', '*', '/'].includes(char) && styles.operatorButtonText,
                  char === 'C' && styles.clearButtonText,
                ]}
              />
            ))}
          </View>
        ))}

        <View style={styles.row}>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={onPressBackspace}
            style={[styles.actionButton]}
          >
            <Ionicons name="backspace-outline" size={24} color="#94A3B8" />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.7}
            onPress={onPressEqual}
            style={[styles.submitButton]}
          >
            <Ionicons name="checkmark-done" size={24} color="#0F172A" />
            <Text style={styles.submitButtonText}>Listo</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#0F172A',
    paddingBottom: 10,
    borderTopWidth: 1,
    borderColor: '#334155',
  },
  displayArea: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'flex-end',
  },
  expressionText: {
    fontSize: 22,
    color: '#F8FAFC',
    fontWeight: 'bold',
  },
  previewText: {
    fontSize: 13,
    color: '#10B981',
    marginTop: 2,
  },
  grid: {
    paddingHorizontal: 8,
  },
  row: {
    flexDirection: 'row',
    height: 44,
  },
  operatorButton: {
    backgroundColor: '#334155',
  },
  operatorButtonText: {
    color: '#10B981',
  },
  clearButton: {
    backgroundColor: '#F43F5E20',
  },
  clearButtonText: {
    color: '#F43F5E',
  },
  actionButton: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    margin: 4,
    backgroundColor: '#1E293B',
    borderRadius: 8,
  },
  submitButton: {
    flex: 3,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    margin: 4,
    backgroundColor: '#10B981',
    borderRadius: 8,
    gap: 8,
  },
  submitButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0F172A',
  },
});
