import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { TransactionListModal } from '../TransactionListModal';
import { type TransaccionConDetalles } from '../../database/queries';

// Mock limpio de react-native para evitar problemas de compatibilidad en Jest con React 19
jest.mock('react-native', () => {
  const React = require('react');
  return {
    View: (props: any) => React.createElement('View', props, props.children),
    Text: (props: any) => React.createElement('Text', props, props.children),
    TouchableOpacity: (props: any) => React.createElement('TouchableOpacity', props, props.children),
    ScrollView: (props: any) => React.createElement('ScrollView', props, props.children),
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
      select: (obj: any) => obj.ios ?? obj.default,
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

const mockTransactions: TransaccionConDetalles[] = [
  {
    id: 1,
    monto: 15.5,
    tipo: 'gasto',
    descripcion: 'Almuerzo',
    categoria_id: 1,
    cuenta_origen_id: 1,
    cuenta_destino_id: null,
    fecha: '2026-05-31 12:00:00',
    foto_path: null,
    categoria_nombre: 'Alimentación',
    categoria_color: '#EF4444',
    categoria_icono: 'restaurant',
  },
  {
    id: 2,
    monto: 1000.0,
    tipo: 'ganancia',
    descripcion: 'Sueldo',
    categoria_id: 2,
    cuenta_origen_id: 1,
    cuenta_destino_id: null,
    fecha: '2026-05-01 09:00:00',
    foto_path: null,
    categoria_nombre: 'Sueldo',
    categoria_color: '#10B981',
    categoria_icono: 'cash',
  },
  {
    id: 3,
    monto: 5.0,
    tipo: 'gasto',
    descripcion: 'Bus',
    categoria_id: 3,
    cuenta_origen_id: 1,
    cuenta_destino_id: null,
    fecha: '2026-04-15 15:30:00',
    foto_path: null,
    categoria_nombre: 'Transporte',
    categoria_color: '#3B82F6',
    categoria_icono: 'car',
  },
];

describe('TransactionListModal Component', () => {
  test('debe renderizar correctamente si visible es true', () => {
    let component: any;
    act(() => {
      component = renderer.create(
        <TransactionListModal
          visible={true}
          onClose={jest.fn()}
          transactions={mockTransactions}
          onDeleteTransaction={jest.fn().mockResolvedValue(undefined)}
        />
      );
    });
    const tree = component.toJSON();
    expect(tree).toBeTruthy();
  });

  test('no debe renderizar nada si visible es false', () => {
    let component: any;
    act(() => {
      component = renderer.create(
        <TransactionListModal
          visible={false}
          onClose={jest.fn()}
          transactions={mockTransactions}
          onDeleteTransaction={jest.fn().mockResolvedValue(undefined)}
        />
      );
    });
    const tree = component.toJSON();
    expect(tree).toBeNull();
  });
});
