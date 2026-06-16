import React from 'react';
import { StyleSheet, View, TouchableOpacity, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ReportPanel } from '../components/ReportPanel';
import { TransactionListModal } from '../components/TransactionListModal';
import {
  type ReporteCategoria,
  type TotalesPeriodo,
  type Cuenta,
  type TransaccionConDetalles,
} from '../database/queries';

interface ReportsTabProps {
  reportData: ReporteCategoria[];
  periodTotals: TotalesPeriodo;
  accounts: Cuenta[];
  reportAccountIdFilter: number | null;
  onSelectAccount: (id: number | null) => void;
  transactions: TransaccionConDetalles[];
  reportDate: Date;
  onReportDateChange: (date: Date) => void;
  onDeleteTransaction: (id: number) => Promise<void>;
  currency?: string;
}

export const ReportsTab: React.FC<ReportsTabProps> = React.memo(({
  reportData,
  periodTotals,
  accounts,
  reportAccountIdFilter,
  onSelectAccount,
  transactions,
  reportDate,
  onReportDateChange,
  onDeleteTransaction,
  currency = '$',
}) => {
  const [showModal, setShowModal] = React.useState(false);

  return (
    <View style={styles.container}>
      <ReportPanel
        reportData={reportData}
        periodTotals={periodTotals}
        accounts={accounts}
        selectedAccountId={reportAccountIdFilter}
        onSelectAccount={onSelectAccount}
        currentDate={reportDate}
        onDateChange={onReportDateChange}
        currency={currency}
      />

      {/* Botón flotante para ver listado completo de movimientos */}
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => setShowModal(true)}
        style={styles.historyFloatingButton}
      >
        <Ionicons name="list-sharp" size={18} color="#0F172A" />
        <Text style={styles.historyFloatingButtonText}>Movimientos</Text>
      </TouchableOpacity>

      <TransactionListModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        transactions={transactions}
        onDeleteTransaction={onDeleteTransaction}
        currency={currency}
      />
    </View>
  );
});

ReportsTab.displayName = 'ReportsTab';

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  historyFloatingButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    backgroundColor: '#10B981', // Emerald 500
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
  },
  historyFloatingButtonText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#0F172A',
  },
});
export default ReportsTab;
