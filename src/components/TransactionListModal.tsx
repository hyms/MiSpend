import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  FlatList,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { type TransaccionConDetalles } from '../database/queries';

const MONTHS_NAMES = [
  { value: 'todos', label: 'Todos' },
  { value: '01', label: 'Ene' },
  { value: '02', label: 'Feb' },
  { value: '03', label: 'Mar' },
  { value: '04', label: 'Abr' },
  { value: '05', label: 'May' },
  { value: '06', label: 'Jun' },
  { value: '07', label: 'Jul' },
  { value: '08', label: 'Ago' },
  { value: '09', label: 'Sep' },
  { value: '10', label: 'Oct' },
  { value: '11', label: 'Nov' },
  { value: '12', label: 'Dic' },
];

const DAYS_LIST = [
  'todos',
  ...Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0')),
];

interface TransactionListModalProps {
  visible: boolean;
  onClose: () => void;
  transactions: TransaccionConDetalles[];
  onDeleteTransaction: (id: number) => Promise<void>;
  currency: string;
}

export const TransactionListModal: React.FC<TransactionListModalProps> = ({
  visible,
  onClose,
  transactions,
  onDeleteTransaction,
  currency,
}) => {
  const currentMonthStr = String(new Date().getMonth() + 1).padStart(2, '0');
  const currentDayStr = String(new Date().getDate()).padStart(2, '0');

  const [typeFilter, setTypeFilter] = useState<'todos' | 'gasto' | 'ganancia'>('todos');
  const [monthFilter, setMonthFilter] = useState<string>(currentMonthStr);
  const [dayFilter, setDayFilter] = useState<string>(currentDayStr);

  // Filtrado reactivo en memoria (SRP y OCP)
  const filteredTxs = useMemo(() => {
    return transactions.filter((t) => {
      // 1. Filtro de tipo
      if (typeFilter !== 'todos' && t.tipo !== typeFilter) {
        return false;
      }

      // Parsear la fecha. Ej: "2026-05-31 15:11:00" o formato ISO completo.
      // t.fecha siempre viene como string.
      const dateStr = t.fecha;
      if (!dateStr) return false;

      // Dividir el string para ser inmune a formatos locales
      const parts = dateStr.split(' ')[0].split('-'); // ["2026", "05", "31"]
      if (parts.length < 3) return false;

      const year = parts[0];
      const month = parts[1]; // "05"
      const day = parts[2];   // "31"

      // 2. Filtro de mes
      if (monthFilter !== 'todos' && month !== monthFilter) {
        return false;
      }

      // 3. Filtro de día
      if (dayFilter !== 'todos' && day !== dayFilter) {
        return false;
      }

      return true;
    });
  }, [transactions, typeFilter, monthFilter, dayFilter]);

  // Cálculos agregados dinámicos del listado filtrado
  const { totalExpenses, totalIncome } = useMemo(() => {
    let exp = 0;
    let inc = 0;
    filteredTxs.forEach((t) => {
      if (t.tipo === 'gasto') {
        exp += Number(t.monto);
      } else if (t.tipo === 'ganancia') {
        inc += Number(t.monto);
      }
    });
    return { totalExpenses: exp, totalIncome: inc };
  }, [filteredTxs]);

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Cabecera */}
          <View style={styles.header}>
            <Text style={styles.title}>Historial de Movimientos</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#94A3B8" />
            </TouchableOpacity>
          </View>

          {/* Sección de Filtros */}
          <View style={styles.filterSection}>
            {/* 1. Selector Tipo (Todos / Gastos / Ingresos) */}
            <Text style={styles.filterLabel}>Tipo de Transacción</Text>
            <View style={styles.typeRow}>
              {([
                { key: 'todos', label: 'Todos' },
                { key: 'gasto', label: 'Gastos' },
                { key: 'ganancia', label: 'Ingresos' },
              ] as const).map((opt) => (
                <TouchableOpacity
                  key={opt.key}
                  onPress={() => setTypeFilter(opt.key)}
                  style={[
                    styles.typeBtn,
                    typeFilter === opt.key && styles.typeBtnActive,
                    typeFilter === opt.key && opt.key === 'gasto' && styles.typeBtnActiveGasto,
                    typeFilter === opt.key && opt.key === 'ganancia' && styles.typeBtnActiveGain,
                  ]}
                >
                  <Text
                    style={[
                      styles.typeBtnText,
                      typeFilter === opt.key && styles.typeBtnTextActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* 2. Selector Mes */}
            <Text style={styles.filterLabel}>Mes</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scrollFilter} contentContainerStyle={styles.scrollContainer}>
              {MONTHS_NAMES.map((m) => (
                <TouchableOpacity
                  key={m.value}
                  onPress={() => setMonthFilter(m.value)}
                  style={[
                    styles.filterChip,
                    monthFilter === m.value && styles.filterChipActive,
                  ]}
                >
                  <Text style={[styles.filterChipText, monthFilter === m.value && styles.filterChipTextActive]}>
                    {m.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* 3. Selector Día */}
            <Text style={styles.filterLabel}>Día del Mes</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scrollFilter} contentContainerStyle={styles.scrollContainer}>
              {DAYS_LIST.map((d) => (
                <TouchableOpacity
                  key={d}
                  onPress={() => setDayFilter(d)}
                  style={[
                    styles.filterChip,
                    dayFilter === d && styles.filterChipActive,
                  ]}
                >
                  <Text style={[styles.filterChipText, dayFilter === d && styles.filterChipTextActive]}>
                    {d === 'todos' ? 'Todos' : d}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Resumen Filtrado Rápido */}
          <View style={styles.summaryCard}>
            <View style={styles.summaryCol}>
              <Text style={styles.summaryLabel}>Ingresos Filtrados</Text>
              <Text style={styles.summaryValueGain}>+{currency}{totalIncome.toFixed(2)}</Text>
            </View>
            <View style={styles.summaryCol}>
              <Text style={styles.summaryLabel}>Gastos Filtrados</Text>
              <Text style={styles.summaryValueExpense}>-{currency}{totalExpenses.toFixed(2)}</Text>
            </View>
          </View>

          {/* Listado de Transacciones */}
          <View style={styles.listContainer}>
            {filteredTxs.length === 0 ? (
              <View style={styles.emptyBox}>
                <Ionicons name="search-outline" size={40} color="#475569" />
                <Text style={styles.emptyText}>Ningún movimiento coincide con los filtros</Text>
              </View>
            ) : (
              <FlatList
                data={filteredTxs}
                keyExtractor={(item) => (item.id ? item.id.toString() : item.fecha)}
                getItemLayout={(data, index) => ({ length: 62, offset: 62 * index, index })}
                renderItem={({ item }) => {
                  const isGain = item.tipo === 'ganancia';
                  const dateObj = new Date(item.fecha.replace(' ', 'T'));
                  const dateFormatted = !isNaN(dateObj.getTime())
                    ? dateObj.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })
                    : item.fecha.split(' ')[0];

                  return (
                    <View style={styles.txRow}>
                      <View style={styles.txLeft}>
                        <View style={[styles.txIconBox, { backgroundColor: `${item.categoria_color || '#64748B'}15` }]}>
                          <Ionicons name={item.categoria_icono as any || 'cash'} size={18} color={item.categoria_color || '#64748B'} />
                        </View>
                        <View style={styles.txTextColumn}>
                          <Text style={styles.txDesc} numberOfLines={1}>
                            {item.descripcion || item.categoria_nombre || 'Sin descripción'}
                          </Text>
                          <Text style={styles.txMeta}>
                            {item.categoria_nombre} • {dateFormatted}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.txRight}>
                        <Text style={[styles.txAmount, isGain ? styles.gainText : styles.expenseText]}>
                          {isGain ? '+' : '-'}{currency}{Number(item.monto).toFixed(2)}
                        </Text>
                        <TouchableOpacity
                          onPress={() => {
                            Alert.alert(
                              'Eliminar Movimiento',
                              '¿Estás seguro de que deseas eliminar este movimiento?',
                              [
                                { text: 'Cancelar', style: 'cancel' },
                                { text: 'Eliminar', style: 'destructive', onPress: () => item.id && onDeleteTransaction(item.id) },
                              ]
                            );
                          }}
                          style={styles.deleteTxBtn}
                        >
                          <Ionicons name="trash-outline" size={16} color="#F43F5E" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                }}
                showsVerticalScrollIndicator={false}
              />
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#0F172A', // Slate 900
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    height: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#F8FAFC',
  },
  closeBtn: {
    padding: 4,
  },
  filterSection: {
    marginBottom: 14,
  },
  filterLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
    marginTop: 8,
  },
  typeRow: {
    flexDirection: 'row',
    backgroundColor: '#1E293B',
    borderRadius: 10,
    padding: 4,
    gap: 4,
  },
  typeBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  typeBtnActive: {
    backgroundColor: '#334155',
  },
  typeBtnActiveGasto: {
    backgroundColor: '#F43F5E15',
    borderWidth: 1,
    borderColor: '#F43F5E30',
  },
  typeBtnActiveGain: {
    backgroundColor: '#10B98115',
    borderWidth: 1,
    borderColor: '#10B98130',
  },
  typeBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94A3B8',
  },
  typeBtnTextActive: {
    color: '#F8FAFC',
    fontWeight: 'bold',
  },
  scrollFilter: {
    flexGrow: 0,
  },
  scrollContainer: {
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
  },
  filterChipActive: {
    backgroundColor: '#10B98120',
    borderColor: '#10B981',
  },
  filterChipText: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '500',
  },
  filterChipTextActive: {
    color: '#10B981',
    fontWeight: 'bold',
  },
  summaryCard: {
    flexDirection: 'row',
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#33415550',
    marginBottom: 14,
  },
  summaryCol: {
    flex: 1,
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 11,
    color: '#94A3B8',
    marginBottom: 4,
  },
  summaryValueGain: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#10B981',
  },
  summaryValueExpense: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#F43F5E',
  },
  listContainer: {
    flex: 1,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 12,
  },
  emptyText: {
    color: '#475569',
    fontSize: 13,
    textAlign: 'center',
  },
  flatList: {
    flex: 1,
  },
  txRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1E293B40',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#33415530',
  },
  txRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  deleteTxBtn: {
    padding: 4,
    backgroundColor: '#F43F5E10',
    borderRadius: 6,
  },
  txLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  txIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  txTextColumn: {
    flex: 1,
  },
  txDesc: {
    fontSize: 13,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  txMeta: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  txAmount: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  gainText: {
    color: '#10B981',
  },
  expenseText: {
    color: '#F43F5E',
  },
});
