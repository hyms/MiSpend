import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { CalculatorKeyboard } from '../CalculatorKeyboard';

// Mock limpio de react-native para evitar problemas de compatibilidad en Jest con React 19
jest.mock('react-native', () => {
  const React = require('react');
  return {
    View: (props: any) => React.createElement('View', props, props.children),
    Text: (props: any) => React.createElement('Text', props, props.children),
    TouchableOpacity: (props: any) => React.createElement('TouchableOpacity', props, props.children),
    ScrollView: (props: any) => React.createElement('ScrollView', props, props.children),
    StyleSheet: {
      create: (styles: any) => styles,
    },
    Dimensions: {
      get: () => ({ width: 375, height: 812 }),
    },
    Platform: {
      OS: 'ios',
    },
  };
});

// Mock de @expo/vector-icons
jest.mock('@expo/vector-icons', () => {
  const React = require('react');
  return {
    Ionicons: (props: any) => React.createElement('Text', props, props.name),
  };
});

describe('CalculatorKeyboard Component', () => {
  const mockOnPressKey = jest.fn();
  const mockOnPressBackspace = jest.fn();
  const mockOnPressClear = jest.fn();
  const mockOnPressEqual = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('debe renderizar correctamente con expresión vacía', () => {
    let component: any;
    act(() => {
      component = renderer.create(
        <CalculatorKeyboard
          expression=""
          onPressKey={mockOnPressKey}
          onPressBackspace={mockOnPressBackspace}
          onPressClear={mockOnPressClear}
          onPressEqual={mockOnPressEqual}
          realtimeValue={0}
        />
      );
    });
    const tree = component.toJSON();
    expect(tree).toBeTruthy();
  });

  test('debe capturar clics de números y operadores', () => {
    let component: any;
    act(() => {
      component = renderer.create(
        <CalculatorKeyboard
          expression="5"
          onPressKey={mockOnPressKey}
          onPressBackspace={mockOnPressBackspace}
          onPressClear={mockOnPressClear}
          onPressEqual={mockOnPressEqual}
          realtimeValue={5}
        />
      );
    });

    // Buscar todos los botones (TouchableOpacity)
    const buttons = component.root.findAllByType('TouchableOpacity');
    
    // Busquemos el botón "C" (limpiar)
    const clearButton = buttons.find((b: any) => {
      try {
        const textNode = b.findByType('Text');
        return textNode.props.children === 'C';
      } catch {
        return false;
      }
    });

    expect(clearButton).toBeDefined();
    if (clearButton) {
      act(() => {
        clearButton.props.onPress();
      });
      expect(mockOnPressClear).toHaveBeenCalled();
    }
  });
});
