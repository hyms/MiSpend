import React, { useState, useCallback, useEffect } from 'react';
import {
  StyleSheet, View, Text, TouchableOpacity, Modal, TextInput, ScrollView, FlatList, Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useBudgetStore } from '../store/budgetStore';
import { useGoalStore } from '../store/goalStore';
import { colors } from '../constants/colors';
import { CategoryBubbles } from '../components/CategoryBubbles';
import { CalculatorKeyboard } from '../components/CalculatorKeyboard';
import { parseExpression } from '../utils/calculatorEngine';
import { type Categoria, type Cuenta, type TransaccionConDetalles } from '../database/queries';

interface DashboardScreenProps {
  categories: Categoria[];
  accounts: Cuenta[];
  recentTransactions: TransaccionConDetalles[];
  txType: 'gasto' | 'ganancia';
  calcExpression: string;
  selectedCategoryId: number | null;
  selectedAccountId: number | null;
  onTxTypeChange: (type: 'gasto' | 'ganancia') => void;
  onSelectCategory: (id: number | null) => void;
  onSelectAccount: (id: number | null) => void;
  onPressKey: (key: string) => void;
  onPressBackspace: () => void;
  onPressClear: () => void;
  onSaveTransaction: (description: string) => Promise<void>;
  currency: string;
  onStartGoalWizard?: () => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  categories, accounts, recentTransactions, txType, calcExpression,
  selectedCategoryId, selectedAccountId,
  onTxTypeChange, onSelectCategory, onSelectAccount,
  onPressKey, onPressBackspace, onPressClear, onSaveTransaction, currency, onStartGoalWizard,
}) => {
  const [showQuickModal, setShowQuickModal] = useState(false);
  const [localDescription, setLocalDescription] = useState('');

  const goalName = useGoalStore((s) => s.goalName);
  const goalAmount = useGoalStore((s) => s.goalAmount);
  const savedAmount = useGoalStore((s) => s.savedAmount);
  const daysSinceLastConciliation = useGoalStore((s) => s.daysSinceLastConciliation);

  const dailyAvailableSpending = useBudgetStore((s) => s.dailyAvailableSpending);
  const tomorrowForecast = useBudgetStore((s) => s.tomorrowForecast);
  const isInviable = useBudgetStore((s) => s.isInviable);

  const progressPercent = goalAmount > 0 ? Math.min((savedAmount / goalAmount) * 100, 100) : 0;
  const hasActiveGoal = goalAmount > 0;

  const handleQuickSave = useCallback(async () => {
    await onSaveTransaction(localDescription);
    setLocalDescription('');
    useBudgetStore.getState().addExpense(parseExpression(calcExpression));
    setShowQuickModal(false);
    onPressClear();
  }, [onSaveTransaction, localDescription, calcExpression, onPressClear]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Card 1: El Pasado - Progreso */}
      <View style={[styles.card, { borderLeftColor: '#10B981' }]}>
        <View style={styles.cardHeader}>
          <Ionicons name="time-outline" size={18} color="#10B981" />
          <Text style={styles.cardTitle}>{hasActiveGoal ? 'Progreso de Meta' : 'Ahorro Histórico Acumulado'}</Text>
        </View>
        {hasActiveGoal ? (
          <>
            <Text style={styles.goalName}>{goalName}</Text>
            <View style={styles.progressBarBg}>
              <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
            </View>
            <Text style={styles.progressText}>
              {savedAmount.toFixed(2)} / {goalAmount.toFixed(2)} ({progressPercent.toFixed(0)}%)
            </Text>
            {daysSinceLastConciliation > 0 && (
              <Text style={styles.orphanDays}>
                Días huérfanos: {daysSinceLastConciliation}
              </Text>
            )}
          </>
        ) : (
          <>
            <Text style={styles.cardSubtext}>Aún no tienes una meta de ahorro activa.</Text>
            {onStartGoalWizard && (
              <TouchableOpacity style={styles.createGoalButton} onPress={onStartGoalWizard}>
                <Ionicons name="flag-outline" size={16} color="#0F172A" />
                <Text style={styles.createGoalButtonText}>Crear Meta</Text>
              </TouchableOpacity>
            )}
          </>
        )}
      </View>

      {/* Card 2: El Presente - GD Hoy */}
      <View style={[styles.card, { borderLeftColor: isInviable ? '#F43F5E' : '#10B981' }]}>
        <View style={styles.cardHeader}>
          <Ionicons name="today-outline" size={18} color={isInviable ? '#F43F5E' : '#10B981'} />
          <Text style={styles.cardTitle}>Gasto Diario Disponible</Text>
        </View>
        <Text style={[styles.giantNumber, { color: isInviable ? '#F43F5E' : '#10B981' }]}>
          {currency}{dailyAvailableSpending.toFixed(2)}
        </Text>
        {isInviable && (
          <Text style={styles.inviableWarning}>Meta inalcanzable: ajusta tu objetivo</Text>
        )}
      </View>

      {/* Card 3: El Futuro - GD Mañana */}
      <View style={[styles.card, { borderLeftColor: '#3B82F6' }]}>
        <View style={styles.cardHeader}>
          <Ionicons name="trending-up-outline" size={18} color="#3B82F6" />
          <Text style={styles.cardTitle}>Pronóstico Mañana</Text>
        </View>
        <Text style={styles.forecastNumber}>
          {currency}{tomorrowForecast.toFixed(2)}
        </Text>
        <Text style={styles.cardSubtext}>
          {tomorrowForecast >= dailyAvailableSpending
            ? 'Gastando a este ritmo, mañana tendrás más disponible.'
            : 'Reduce gastos para mejorar tu presupuesto de mañana.'}
        </Text>
      </View>

      <View style={styles.recentSection}>
        <Text style={styles.recentSectionTitle}>Últimos Movimientos</Text>
        {recentTransactions.slice(0, 5).map((tx) => (
          <View key={tx.id} style={styles.txRow}>
            <View style={[styles.txIcon, { backgroundColor: tx.categoria_color + '20' }]}>
              <Ionicons name="ellipse" size={12} color={tx.categoria_color} />
            </View>
            <View style={styles.txInfo}>
              <Text style={styles.txDesc}>{tx.descripcion || tx.categoria_nombre}</Text>
              <Text style={styles.txCat}>{tx.categoria_nombre}</Text>
            </View>
            <Text style={[styles.txAmount, { color: tx.tipo === 'gasto' ? '#F43F5E' : '#10B981' }]}>
              {tx.tipo === 'gasto' ? '-' : '+'}{currency}{Number(tx.monto).toFixed(2)}
            </Text>
          </View>
        ))}
      </View>

      {/* Floating Action Buttons */}
      <View style={styles.fabContainer}>
        <TouchableOpacity
          style={[styles.fab, { backgroundColor: '#10B981' }]}
          onPress={() => { onTxTypeChange('ganancia'); setShowQuickModal(true); }}
        >
          <Ionicons name="add" size={24} color="#0F172A" />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.fab, { backgroundColor: '#F43F5E' }]}
          onPress={() => { onTxTypeChange('gasto'); setShowQuickModal(true); }}
        >
          <Ionicons name="remove" size={24} color="#FFF" />
        </TouchableOpacity>
      </View>

      {/* Quick Add Modal */}
      <Modal visible={showQuickModal} transparent animationType="slide" onRequestClose={() => setShowQuickModal(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowQuickModal(false)}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Registro Rápido</Text>
              <TouchableOpacity onPress={() => setShowQuickModal(false)}>
                <Ionicons name="close" size={24} color="#94A3B8" />
              </TouchableOpacity>
            </View>
            <View style={styles.txTypeRow}>
              <TouchableOpacity
                style={[styles.txTypeBtn, txType === 'gasto' && styles.txTypeExpense]}
                onPress={() => onTxTypeChange('gasto')}
              >
                <Text style={[styles.txTypeText, txType === 'gasto' && { color: '#F43F5E' }]}>Gasto</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.txTypeBtn, txType === 'ganancia' && styles.txTypeIncome]}
                onPress={() => onTxTypeChange('ganancia')}
              >
                <Text style={[styles.txTypeText, txType === 'ganancia' && { color: '#10B981' }]}>Ingreso</Text>
              </TouchableOpacity>
            </View>
            <ScrollView>
              <CategoryBubbles
                categories={categories.filter((c) => c.tipo === txType)}
                selectedCategoryId={selectedCategoryId}
                onSelectCategory={onSelectCategory}
              />
              <TextInput
                style={styles.descriptionInput}
                placeholder="Descripción (opcional)"
                placeholderTextColor="#64748B"
                value={localDescription}
                onChangeText={setLocalDescription}
              />
            </ScrollView>
            <CalculatorKeyboard
              expression={calcExpression}
              onPressKey={onPressKey}
              onPressBackspace={onPressBackspace}
              onPressClear={onPressClear}
              onPressEqual={handleQuickSave}
              realtimeValue={parseExpression(calcExpression)}
              currency={currency}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </ScrollView>
  );
};

const {
  bg, surface, border, accent, danger, forecast, warning,
  text, textSecondary, textMuted, textDim,
} = colors;

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 120 },
  card: { backgroundColor: surface, borderRadius: 14, padding: 20, marginBottom: 14, borderWidth: 1, borderColor: border, borderLeftWidth: 4 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  cardTitle: { fontSize: 13, fontWeight: 'bold', color: textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  cardSubtext: { fontSize: 13, color: textMuted, lineHeight: 18 },
  goalName: { fontSize: 16, fontWeight: '600', color: text, marginBottom: 8 },
  progressBarBg: { height: 8, backgroundColor: border, borderRadius: 4, overflow: 'hidden', marginBottom: 8 },
  progressBarFill: { height: '100%', backgroundColor: accent, borderRadius: 4 },
  progressText: { fontSize: 13, color: textSecondary },
  orphanDays: { fontSize: 12, color: warning, marginTop: 4 },
  giantNumber: { fontSize: 48, fontWeight: '900', textAlign: 'center', marginVertical: 8 },
  inviableWarning: { fontSize: 12, color: danger, textAlign: 'center', marginTop: 4 },
  forecastNumber: { fontSize: 32, fontWeight: '800', color: forecast, textAlign: 'center', marginVertical: 8 },
  recentSection: { marginTop: 8 },
  recentSectionTitle: { fontSize: 13, fontWeight: 'bold', color: textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 },
  txRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: border + '30' },
  txIcon: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  txInfo: { flex: 1, marginLeft: 10 },
  txDesc: { fontSize: 14, color: text },
  txCat: { fontSize: 11, color: textMuted, marginTop: 2 },
  txAmount: { fontSize: 14, fontWeight: 'bold' },
  fabContainer: { position: 'absolute', bottom: 24, right: 16, gap: 12, alignItems: 'center' },
  fab: {
    width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6, elevation: 8,
  },
  modalOverlay: { flex: 1, backgroundColor: bg + 'D9', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '85%', borderWidth: 1, borderColor: border + '50' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  modalTitle: { fontSize: 16, fontWeight: 'bold', color: text },
  txTypeRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  txTypeBtn: { flex: 1, padding: 10, borderRadius: 8, backgroundColor: bg, alignItems: 'center', borderWidth: 1, borderColor: border },
  txTypeExpense: { borderColor: danger, backgroundColor: danger + '10' },
  txTypeIncome: { borderColor: accent, backgroundColor: accent + '10' },
  txTypeText: { fontSize: 13, fontWeight: '600', color: textSecondary },
  createGoalButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 12, height: 40, backgroundColor: accent, borderRadius: 8, paddingHorizontal: 16 },
  createGoalButtonText: { fontSize: 13, fontWeight: 'bold', color: bg },
  descriptionInput: {
    height: 44, borderRadius: 10, backgroundColor: bg, color: text, paddingHorizontal: 14,
    fontSize: 14, borderWidth: 1, borderColor: border, marginTop: 10, marginBottom: 10,
  },
});
