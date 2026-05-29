import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';

// Mocked imports
const mockedSecureStore = jest.mocked(SecureStore);
const mockedLocalAuth = jest.mocked(LocalAuthentication);

// Dummy service logic placeholders to test against
const authService = {
  checkPin: async (input: string, storedHash: string): Promise<boolean> => input === storedHash,
  authenticateBiometric: async (): Promise<boolean> => {
    const result = await mockedLocalAuth.authenticateAsync();
    return result.success;
  }
};

describe('AuthService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('Caso 1: Autenticación Exitosa por PIN', async () => {
    mockedSecureStore.getItemAsync.mockResolvedValue('1234');
    const result = await authService.checkPin('1234', '1234');
    expect(result).toBe(true);
  });

  it('Caso 2: PIN Erróneo', async () => {
    mockedSecureStore.getItemAsync.mockResolvedValue('1234');
    const result = await authService.checkPin('9999', '1234');
    expect(result).toBe(false);
  });

  it('Caso 3: Biometría Exitosa', async () => {
    mockedLocalAuth.authenticateAsync.mockResolvedValue({ success: true } as any);
    const result = await authService.authenticateBiometric();
    expect(result).toBe(true);
  });

  it('Caso 4: Biometría Falla', async () => {
    mockedLocalAuth.authenticateAsync.mockResolvedValue({ success: false } as any);
    const result = await authService.authenticateBiometric();
    expect(result).toBe(false);
  });
});

