import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { ReportPanel } from '../ReportPanel';
import { type ReporteCategoria, type TotalesPeriodo } from '../../database/queries';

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

// Mock de react-native-gifted-charts para simplificar el renderizado en pruebas unitarias
jest.mock('react-native-gifted-charts', () => {
  const React = require('react');
  return {
    PieChart: (props: any) => React.createElement('PieChart', props, props.children),
  };
});

// Mock de @expo/vector-icons
jest.mock('@expo/vector-icons', () => {
  const React = require('react');
  return {
    Ionicons: (props: any) => React.createElement('Text', props, props.name),
  };
});

const mockReportData: ReporteCategoria[] = [
  { categoria_id: 1, categoria_nombre: 'Alimentación', categoria_icono: 'restaurant', categoria_color: '#EF4444', total: 120 },
  { categoria_id: 2, categoria_nombre: 'Transporte', categoria_icono: 'car', categoria_color: '#3B82F6', total: 50 },
];

const mockTotals: TotalesPeriodo = {
  total_gastos: 170,
  total_ganancias: 500,
};

const mockAccounts = [
  { id: 1, nombre: 'Efectivo' },
  { id: 2, nombre: 'Banco' },
];

describe('ReportPanel Component', () => {
  test('debe renderizar el reporte mensual, totales y gráficos correctamente', () => {
    let component: any;
    act(() => {
      component = renderer.create(
        <ReportPanel
          reportData={mockReportData}
          periodTotals={mockTotals}
          accounts={mockAccounts}
          selectedAccountId={null}
          onSelectAccount={jest.fn()}
          currentDate={new Date()}
          onDateChange={jest.fn()}
        />
      );
    });
    const tree = component.toJSON();
    expect(tree).toBeTruthy();
  });

  test('debe renderizar el estado vacío si no hay transacciones en el periodo', () => {
    let component: any;
    act(() => {
      component = renderer.create(
        <ReportPanel
          reportData={[]}
          periodTotals={{ total_gastos: 0, total_ganancias: 0 }}
          accounts={mockAccounts}
          selectedAccountId={null}
          onSelectAccount={jest.fn()}
          currentDate={new Date()}
          onDateChange={jest.fn()}
        />
      );
    });
    const tree = component.toJSON();
    expect(tree).toBeTruthy();
  });

  test('debe llamar a onSelectAccount al cambiar el filtro de cuenta', () => {
    const handleSelectAccount = jest.fn();
    let component: any;
    act(() => {
      component = renderer.create(
        <ReportPanel
          reportData={mockReportData}
          periodTotals={mockTotals}
          accounts={mockAccounts}
          selectedAccountId={null}
          onSelectAccount={handleSelectAccount}
          currentDate={new Date()}
          onDateChange={jest.fn()}
        />
      );
    });

    // Buscar las pestañas de filtro (TouchableOpacity)
    const tabs = component.root.findAllByType('TouchableOpacity');
    
    // Simular presionar el filtro "Banco" (que tiene el id 2)
    const bankTab = tabs.find((t: any) => {
      try {
        const textNode = t.findByType('Text');
        return textNode.props.children === 'Banco';
      } catch {
        return false;
      }
    });

    expect(bankTab).toBeDefined();
    if (bankTab) {
      act(() => {
        bankTab.props.onPress();
      });
      expect(handleSelectAccount).toHaveBeenCalledWith(2);
    }
  });
});
