import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { PieChart } from 'react-native-gifted-charts';
import { Ionicons } from '@expo/vector-icons';
import { type ReporteCategoria, type TotalesPeriodo } from '../database/queries';

interface ReportPanelProps {
  reportData: ReporteCategoria[];
  periodTotals: TotalesPeriodo;
  accounts: { id?: number; nombre: string }[];
  selectedAccountId: number | null | undefined;
  onSelectAccount: (id: number | null) => void;
  currentDate: Date;
  onDateChange: (date: Date) => void;
  currency?: string;
}

export const ReportPanel: React.FC<ReportPanelProps> = React.memo(({
  reportData,
  periodTotals,
  accounts,
  selectedAccountId,
  onSelectAccount,
  currentDate,
  onDateChange,
  currency = '$',
}) => {
  const { total_gastos, total_ganancias } = periodTotals;
  const balance = total_ganancias - total_gastos;

  const handlePrevMonth = () => {
    const newDate = new Date(currentDate);
    newDate.setMonth(currentDate.getMonth() - 1);
    onDateChange(newDate);
  };

  const handleNextMonth = () => {
    const newDate = new Date(currentDate);
    newDate.setMonth(currentDate.getMonth() + 1);
    onDateChange(newDate);
  };

  // Formatear datos para PieChart de react-native-gifted-charts
  const pieData = reportData.map((item) => {
    const percentage = total_gastos > 0 ? (item.total / total_gastos) * 100 : 0;
    return {
      value: item.total,
      color: item.categoria_color || '#6B7280',
      text: `${Math.round(percentage)}%`,
      focused: false,
    };
  });

  // Si no hay datos, mostrar un gráfico vacío simulado
  const finalPieData = pieData.length > 0 
    ? pieData 
    : [{ value: 1, color: '#334155', text: '0%' }]; // Un solo sector gris

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* 1. Selector de Período y Cuentas */}
      <View style={styles.filterSection}>
        <View style={styles.dateSelector}>
          <TouchableOpacity onPress={handlePrevMonth}><Ionicons name="chevron-back" size={20} color="#F8FAFC" /></TouchableOpacity>
          <Text style={styles.dateText}>{currentDate.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}</Text>
          <TouchableOpacity onPress={handleNextMonth}><Ionicons name="chevron-forward" size={20} color="#F8FAFC" /></TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Filtrar por Cuenta</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.accountFilterScroll}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => onSelectAccount(null)}
            style={[styles.filterTab, selectedAccountId === null && styles.filterTabActive]}
          >
            <Text style={[styles.filterTabText, selectedAccountId === null && styles.filterTabTextActive]}>
              Todas las Cuentas
            </Text>
          </TouchableOpacity>
          {accounts.map((acc) => {
            const isSelected = selectedAccountId === acc.id;
            return (
              <TouchableOpacity
                key={acc.id}
                activeOpacity={0.8}
                onPress={() => acc.id && onSelectAccount(acc.id)}
                style={[styles.filterTab, isSelected && styles.filterTabActive]}
              >
                <Text style={[styles.filterTabText, isSelected && styles.filterTabTextActive]}>
                  {acc.nombre}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* 2. Resumen de Período */}
      <View style={styles.card}>
        <Text style={styles.cardHeader}>Resumen de este Mes</Text>
        <View style={styles.summaryRow}>
          <View style={styles.summaryCol}>
            <Text style={styles.summaryLabel}>Ingresos</Text>
            <Text style={styles.gainText}>
              +{currency}{total_ganancias.toLocaleString('es-ES', { minimumFractionDigits: 2 })}
            </Text>
          </View>
          <View style={styles.summaryCol}>
            <Text style={styles.summaryLabel}>Gastos</Text>
            <Text style={styles.expenseText}>
              -{currency}{total_gastos.toLocaleString('es-ES', { minimumFractionDigits: 2 })}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.balanceRow}>
          <Text style={styles.balanceLabel}>Balance Neto</Text>
          <Text style={[styles.balanceValue, balance >= 0 ? styles.gainText : styles.expenseText]}>
            {balance >= 0 ? '+' : '-'}{currency}{Math.abs(balance).toLocaleString('es-ES', { minimumFractionDigits: 2 })}
          </Text>
        </View>
      </View>

      {/* 3. Gráfico de Torta / Distribución de Gastos */}
      <View style={styles.chartCard}>
        <Text style={styles.cardHeader}>Distribución de Gastos</Text>
        
        <View style={styles.chartContainer}>
          <PieChart
            data={finalPieData}
            donut
            showText
            textColor="#F8FAFC"
            textSize={10}
            fontWeight="bold"
            radius={85}
            innerRadius={50}
            innerCircleColor="#1E293B" // Slate 800
            centerLabelComponent={() => {
              return (
                <View style={styles.centerLabel}>
                  <Text style={styles.centerLabelTotal}>
                    {currency}{total_gastos.toLocaleString('es-ES', { maximumFractionDigits: 0 })}
                  </Text>
                  <Text style={styles.centerLabelSub}>Gastado</Text>
                </View>
              );
            }}
          />
        </View>

        {/* Leyenda y Desglose */}
        {reportData.length > 0 ? (
          <View style={styles.breakdownList}>
            {reportData.map((item) => {
              const pct = total_gastos > 0 ? (item.total / total_gastos) * 100 : 0;
              return (
                <View key={item.categoria_id} style={styles.breakdownRow}>
                  <View style={styles.categoryInfo}>
                    <View style={[styles.legendDot, { backgroundColor: item.categoria_color }]} />
                    <Ionicons name={item.categoria_icono as any} size={16} color={item.categoria_color} style={styles.categoryIcon} />
                    <Text style={styles.categoryName}>{item.categoria_nombre}</Text>
                  </View>
                  <View style={styles.valueInfo}>
                    <Text style={styles.categoryTotal}>
                      -{currency}{item.total.toLocaleString('es-ES', { minimumFractionDigits: 2 })}
                    </Text>
                    <Text style={styles.categoryPercentage}>{pct.toFixed(1)}%</Text>
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="receipt-outline" size={32} color="#475569" />
            <Text style={styles.emptyText}>Sin gastos registrados en el periodo</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
});

ReportPanel.displayName = 'ReportPanel';

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  dateSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  dateText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#F8FAFC',
  },
  filterSection: {
    marginVertical: 14,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#94A3B8',
    marginBottom: 8,
    paddingHorizontal: 16,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  accountFilterScroll: {
    paddingHorizontal: 12,
    gap: 8,
  },
  filterTab: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
  },
  filterTabActive: {
    backgroundColor: '#10B98120',
    borderColor: '#10B981',
  },
  filterTabText: {
    fontSize: 13,
    color: '#94A3B8',
    fontWeight: '500',
  },
  filterTabTextActive: {
    color: '#10B981',
    fontWeight: '700',
  },
  card: {
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#1E293B', // Slate 800
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 16,
  },
  chartCard: {
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 40,
  },
  cardHeader: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#F8FAFC',
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryCol: {
    flex: 1,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#94A3B8',
    marginBottom: 4,
  },
  gainText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#10B981', // Emerald 500
  },
  expenseText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#F43F5E', // Rose 500
  },
  divider: {
    height: 1,
    backgroundColor: '#334155',
    marginVertical: 12,
  },
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  balanceLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  balanceValue: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  chartContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 12,
  },
  centerLabel: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerLabelTotal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#F8FAFC',
  },
  centerLabelSub: {
    fontSize: 10,
    color: '#94A3B8',
  },
  breakdownList: {
    marginTop: 16,
    gap: 12,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  categoryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 10,
  },
  categoryIcon: {
    marginRight: 8,
  },
  categoryName: {
    fontSize: 14,
    color: '#E2E8F0',
  },
  valueInfo: {
    alignItems: 'flex-end',
  },
  categoryTotal: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  categoryPercentage: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    gap: 8,
  },
  emptyText: {
    color: '#475569',
    fontSize: 13,
  },
});
