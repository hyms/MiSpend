import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { AccountManager } from '../AccountManager';
import { type Cuenta, AccountType } from '../../database/queries';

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

// Mock de @expo/vector-icons para evitar carga asíncrona de fonts en tests
jest.mock('@expo/vector-icons', () => {
  const React = require('react');
  return {
    Ionicons: (props: any) => React.createElement('Text', props, props.name),
  };
});

// ...
const mockAccounts: Cuenta[] = [
  { id: 1, nombre: 'Efectivo', tipo: AccountType.Efectivo, saldo_inicial: 0.0, saldo_actual: 120.0 },
  { id: 2, nombre: 'Ahorros Banco', tipo: AccountType.Banco, saldo_inicial: 500.0, saldo_actual: 500.0 },
];

describe('AccountManager Component', () => {
  it('renders correctly', () => {
    let component: any;
    act(() => {
      component = renderer.create(
        <AccountManager
          visible={true}
          onClose={jest.fn()}
          accounts={mockAccounts}
          onCreateAccount={jest.fn().mockResolvedValue(true)}
          onDeleteAccount={jest.fn().mockResolvedValue(true)}
        />
      );
    });
    const tree = component.toJSON();
    expect(tree).toBeTruthy();
  });
});
