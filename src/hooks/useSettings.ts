import { useState, useEffect, useCallback } from 'react';
import { Alert } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { verifyPin } from '../utils/security';

export function useSettings() {
  const [showPinModal, setShowPinModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [currency, setCurrency] = useState('$');

  // Cargar moneda preferida desde almacenamiento seguro al inicializar
  useEffect(() => {
    SecureStore.getItemAsync('mispend_currency')
      .then((val) => {
        if (val) {
          setCurrency(val);
        }
      })
      .catch((err) => {
        console.error('Error cargando moneda preferida:', err);
      });
  }, []);

  const updateCurrency = useCallback(async (sym: string) => {
    try {
      setCurrency(sym);
      await SecureStore.setItemAsync('mispend_currency', sym);
    } catch (err) {
      console.error('Error guardando moneda preferida:', err);
      Alert.alert('Error', 'No se pudo guardar la configuración de moneda.');
    }
  }, []);

  const handleSavePin = useCallback(async (): Promise<boolean> => {
    if (newPin.length !== 4) {
      Alert.alert('Error', 'El nuevo PIN debe tener 4 dígitos.');
      return false;
    }

    try {
      const isValid = await verifyPin(currentPin);
      if (!isValid) {
        Alert.alert('Error', 'PIN actual incorrecto.');
        return false;
      }

      await SecureStore.setItemAsync('mispend_secure_pin', newPin);
      Alert.alert('Éxito', 'PIN de acceso actualizado correctamente.');
      setShowPinModal(false);
      setCurrentPin('');
      setNewPin('');
      return true;
    } catch (err) {
      console.error('Error actualizando PIN:', err);
      Alert.alert('Error', 'No se pudo actualizar el PIN.');
      return false;
    }
  }, [currentPin, newPin]);

  return {
    showPinModal,
    setShowPinModal,
    showCategoryModal,
    setShowCategoryModal,
    showAccountModal,
    setShowAccountModal,
    currentPin,
    setCurrentPin,
    newPin,
    setNewPin,
    currency,
    updateCurrency,
    handleSavePin,
  };
}
export default useSettings;
