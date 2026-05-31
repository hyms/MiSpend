import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { CategoryManager } from '../CategoryManager';
import { type Categoria } from '../../database/queries';

// Mock limpio de react-native para evitar problemas de compatibilidad en Jest con React 19
jest.mock('react-native', () => {
  const React = require('react');
  return {
    View: (props: any) => React.createElement('View', props, props.children),
    Text: (props: any) => React.createElement('Text', props, props.children),
    TouchableOpacity: (props: any) => React.createElement('TouchableOpacity', props, props.children),
    ScrollView: (props: any) => React.createElement('ScrollView', props, props.children),
    TextInput: (props: any) => React.createElement('TextInput', props, props.children),
    FlatList: (props: any) => React.createElement('FlatList', props, props.data.map((item: any) => {
      const child = props.renderItem({ item });
      return React.cloneElement(child, { key: props.keyExtractor(item) });
    })),
    Modal: (props: any) => React.createElement('Modal', props, props.children),
    StyleSheet: {
      create: (styles: any) => styles,
    },
    Platform: {
      OS: 'ios',
    },
    Alert: {
      alert: jest.fn(),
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
  { id: 1, nombre: 'Alimentación', color: '#EF4444', tipo: 'gasto', icono: 'restaurant' },
  { id: 2, nombre: 'Transporte', color: '#3B82F6', tipo: 'gasto', icono: 'car' },
];

describe('CategoryManager Component', () => {
  it('renders correctly', () => {
    let component: any;
    act(() => {
      component = renderer.create(
        <CategoryManager
          visible={true}
          onClose={jest.fn()}
          categories={mockCategories}
          onCreateCategory={jest.fn().mockResolvedValue(true)}
          onDeleteCategory={jest.fn().mockResolvedValue(true)}
        />
      );
    });
    const tree = component.toJSON();
    expect(tree).toBeTruthy();
  });
});
