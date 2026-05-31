import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';

interface CalculatorButtonProps {
  char: string;
  onPress: (char: string) => void;
  style?: any;
  textStyle?: any;
}

export const CalculatorButton: React.FC<CalculatorButtonProps> = React.memo(({ char, onPress, style, textStyle }) => {
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => onPress(char)}
      style={[styles.button, style]}
    >
      <Text style={[styles.buttonText, textStyle]}>
        {char === '*' ? '×' : char === '/' ? '÷' : char}
      </Text>
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  button: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    margin: 4,
    backgroundColor: '#1E293B',
    borderRadius: 8,
  },
  buttonText: {
    fontSize: 18,
    color: '#F8FAFC',
    fontWeight: '600',
  },
});
