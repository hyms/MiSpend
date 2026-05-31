import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { CategoryBubbles } from '../CategoryBubbles';
import { type Categoria } from '../../database/queries';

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

const mockCategories: Categoria[] = [
  { id: 1, nombre: 'Alimentación', color: '#EF4444', tipo: 'gasto' },
  { id: 2, nombre: 'Transporte', color: '#3B82F6', tipo: 'gasto' },
];

describe('CategoryBubbles Component', () => {
  test('debe renderizar la lista de categorías correctamente', () => {
    let component: any;
    act(() => {
      component = renderer.create(
        <CategoryBubbles
          categories={mockCategories}
          selectedCategoryId={1}
          onSelectCategory={jest.fn()}
        />
      );
    });
    const tree = component.toJSON();
    expect(tree).toBeTruthy();
  });

  test('debe llamar a onSelectCategory al presionar una burbuja', () => {
    const handleSelect = jest.fn();
    let component: any;
    act(() => {
      component = renderer.create(
        <CategoryBubbles
          categories={mockCategories}
          selectedCategoryId={null}
          onSelectCategory={handleSelect}
        />
      );
    });
    
    // Buscar los elementos TouchableOpacity que representan las burbujas
    const touchables = component.root.findAllByType('TouchableOpacity');
    expect(touchables.length).toBe(2);

    // Simular el clic en la primera categoría
    act(() => {
      touchables[0].props.onPress();
    });

    expect(handleSelect).toHaveBeenCalledWith(1);
  });
});
