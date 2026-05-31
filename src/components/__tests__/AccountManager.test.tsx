import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { AccountManager } from '../AccountManager';
import { type Cuenta, AccountType } from '../../database/queries';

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
