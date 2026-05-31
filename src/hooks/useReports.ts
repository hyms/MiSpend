import { useState, useEffect, useCallback, useMemo } from 'react';
import * as SecureStore from 'expo-secure-store';
import { type ReporteCategoria, type TotalesPeriodo } from '../database/queries';

export function useReports(reportData: ReporteCategoria[], periodTotals: TotalesPeriodo) {
  const [reportAccountIdFilter, setReportAccountIdFilter] = useState<number | null>(null);
  const [reportDate, setReportDate] = useState(new Date());
  const [currency, setCurrency] = useState('$');

  // Cargar moneda preferida desde SecureStore de forma reactiva
  useEffect(() => {
    SecureStore.getItemAsync('mispend_currency')
      .then((val) => {
        if (val) {
          setCurrency(val);
        }
      })
      .catch((err) => {
        console.error('Error cargando moneda en reporte:', err);
      });
  }, []);

  const handlePrevMonth = useCallback(() => {
    setReportDate((prevDate) => {
      const newDate = new Date(prevDate);
      newDate.setMonth(prevDate.getMonth() - 1);
      return newDate;
    });
  }, []);

  const handleNextMonth = useCallback(() => {
    setReportDate((prevDate) => {
      const newDate = new Date(prevDate);
      newDate.setMonth(prevDate.getMonth() + 1);
      return newDate;
    });
  }, []);

  const formatAmount = useCallback((amount: number) => {
    const formatted = amount.toLocaleString('es-ES', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    // Se concatena de forma limpia la moneda preferida
    return `${currency}${formatted}`;
  }, [currency]);

  // Formatear datos para PieChart de react-native-gifted-charts
  const pieData = useMemo(() => {
    const totalGastos = periodTotals.total_gastos;
    const mapped = reportData.map((item) => {
      const percentage = totalGastos > 0 ? (item.total / totalGastos) * 100 : 0;
      return {
        value: item.total,
        color: item.categoria_color || '#6B7280',
        text: `${Math.round(percentage)}%`,
        focused: false,
      };
    });

    return mapped;
  }, [reportData, periodTotals.total_gastos]);

  const finalPieData = useMemo(() => {
    return pieData.length > 0
      ? pieData
      : [{ value: 1, color: '#334155', text: '0%' }];
  }, [pieData]);

  const balance = useMemo(() => {
    return periodTotals.total_ganancias - periodTotals.total_gastos;
  }, [periodTotals]);

  return {
    reportAccountIdFilter,
    setReportAccountIdFilter,
    reportDate,
    setReportDate,
    currency,
    handlePrevMonth,
    handleNextMonth,
    formatAmount,
    pieData,
    finalPieData,
    balance,
  };
}
export default useReports;
