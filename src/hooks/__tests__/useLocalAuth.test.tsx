import React from 'react';
import renderer, { act } from 'react-test-renderer';
import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';
import { useLocalAuth, AuthState } from '../useLocalAuth';

// Mock de expo-secure-store
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
}));

// Mock de expo-local-authentication
jest.mock('expo-local-authentication', () => ({
  hasHardwareAsync: jest.fn().mockResolvedValue(false),
  isEnrolledAsync: jest.fn().mockResolvedValue(false),
  authenticateAsync: jest.fn(),
}));

// Componente helper para capturar el estado del Hook
interface CapturedAuth {
  current?: ReturnType<typeof useLocalAuth>;
}

const TestComponent = ({ onCapture }: { onCapture: (auth: ReturnType<typeof useLocalAuth>) => void }) => {
  const auth = useLocalAuth(true);
  onCapture(auth);
  return null;
};

describe('useLocalAuth Custom Hook State Machine', () => {
  const mockGetItem = SecureStore.getItemAsync as jest.Mock;
  const mockSetItem = SecureStore.setItemAsync as jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const renderHookHelper = () => {
    const hookVal: CapturedAuth = {};
    let component: any;

    act(() => {
      component = renderer.create(
        <TestComponent
          onCapture={(auth) => {
            hookVal.current = auth;
          }}
        />
      );
    });

    return { hookVal, component };
  };

  test('debe inicializarse en LOADING y pasar a SETUP_PIN si no hay clave guardada', async () => {
    mockGetItem.mockResolvedValue(null);

    const { hookVal } = renderHookHelper();

    // En el primer render, debe estar en LOADING
    expect(hookVal.current?.authState).toBe('LOADING');

    // Esperar a que se resuelvan las promesas de inicialización en el useEffect
    await act(async () => {
      await Promise.resolve(); // Permite que se ejecuten las tareas en cola
    });

    expect(hookVal.current?.authState).toBe('SETUP_PIN');
  });

  test('debe transicionar correctamente a CONFIRM_PIN al introducir 4 dígitos usando el manejador handleKeyPress', async () => {
    mockGetItem.mockResolvedValue(null);

    const { hookVal } = renderHookHelper();

    // Inicializar a SETUP_PIN
    await act(async () => {
      await Promise.resolve();
    });
    expect(hookVal.current?.authState).toBe('SETUP_PIN');

    // Introducir los primeros 3 dígitos
    await act(async () => {
      await hookVal.current?.handleKeyPress('1');
      await hookVal.current?.handleKeyPress('2');
      await hookVal.current?.handleKeyPress('3');
    });

    expect(hookVal.current?.authState).toBe('SETUP_PIN');
    expect(hookVal.current?.inputPin).toBe('123');

    // Introducir el cuarto dígito para transicionar
    await act(async () => {
      await hookVal.current?.handleKeyPress('4');
    });

    expect(hookVal.current?.authState).toBe('CONFIRM_PIN');
    expect(hookVal.current?.pin).toBe('1234');
    expect(hookVal.current?.inputPin).toBe('');
  });

  test('debe autorizar exitosamente al validar un PIN correcto', async () => {
    // Simular PIN configurado en '4321'
    mockGetItem.mockImplementation((key) => {
      if (key === 'mispend_secure_pin') return Promise.resolve('4321');
      return Promise.resolve(null);
    });

    const { hookVal } = renderHookHelper();

    // Inicializar a CHALLENGE_PIN
    await act(async () => {
      await Promise.resolve();
    });
    expect(hookVal.current?.authState).toBe('CHALLENGE_PIN');

    // Introducir PIN incorrecto primero
    await act(async () => {
      await hookVal.current?.handleKeyPress('1');
      await hookVal.current?.handleKeyPress('1');
      await hookVal.current?.handleKeyPress('1');
      await hookVal.current?.handleKeyPress('1');
    });

    // Se mantiene en CHALLENGE_PIN porque el PIN fue incorrecto
    expect(hookVal.current?.authState).toBe('CHALLENGE_PIN');
    expect(hookVal.current?.inputPin).toBe('');

    // Introducir PIN correcto
    await act(async () => {
      await hookVal.current?.handleKeyPress('4');
      await hookVal.current?.handleKeyPress('3');
      await hookVal.current?.handleKeyPress('2');
      await hookVal.current?.handleKeyPress('1');
    });

    // Esperar a que se resuelva la promesa de verificación del PIN
    await act(async () => {
      await Promise.resolve();
    });

    expect(hookVal.current?.authState).toBe('AUTHORIZED');
  });
});
