import { useState, useEffect, useCallback } from 'react';
import { type Categoria, type Cuenta } from '../database/queries';

export function useTransactionForm(categories: Categoria[], accounts: Cuenta[]) {
  const [txType, setTxType] = useState<'gasto' | 'ganancia'>('gasto');
  const [calcExpression, setCalcExpression] = useState('');
  const [description, setDescription] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [selectedAccountId, setSelectedAccountId] = useState<number | null>(null);

  // Inicializar cuenta por defecto
  useEffect(() => {
    if (accounts.length > 0 && selectedAccountId === null) {
      setSelectedAccountId(accounts[0].id || null);
    }
  }, [accounts, selectedAccountId]);

  // Inicializar categoría por defecto al cargar o cambiar el tipo de transacción
  useEffect(() => {
    const firstCat = categories.find((c) => c.tipo === txType);
    if (firstCat) {
      setSelectedCategoryId(firstCat.id || null);
    } else {
      setSelectedCategoryId(null);
    }
  }, [categories, txType]);

  const handleTxTypeChange = useCallback((type: 'gasto' | 'ganancia') => {
    setTxType(type);
  }, []);

  const handlePressKey = useCallback((key: string) => {
    setCalcExpression((prev) => {
      // Evitar que empiece con un operador
      if (prev === '' && ['+', '-', '*', '/'].includes(key)) {
        return '';
      }
      // Evitar operadores dobles seguidos
      if (['+', '-', '*', '/'].includes(key) && ['+', '-', '*', '/'].includes(prev.slice(-1))) {
        return prev.slice(0, -1) + key;
      }
      return prev + key;
    });
  }, []);

  const handlePressBackspace = useCallback(() => {
    setCalcExpression((prev) => prev.slice(0, -1));
  }, []);

  const handlePressClear = useCallback(() => {
    setCalcExpression('');
  }, []);

  const resetForm = useCallback(() => {
    setCalcExpression('');
    setDescription('');
  }, []);

  return {
    txType,
    calcExpression,
    description,
    selectedCategoryId,
    selectedAccountId,
    setCalcExpression,
    setDescription,
    setSelectedCategoryId,
    setSelectedAccountId,
    handleTxTypeChange,
    handlePressKey,
    handlePressBackspace,
    handlePressClear,
    resetForm,
  };
}
