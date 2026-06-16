import React, { useState } from 'react';
import {
  StyleSheet, View, Text, TouchableOpacity, TextInput, ScrollView, FlatList, Alert,
} from 'react-native';
import { colors } from '../constants/colors';
import { Ionicons } from '@expo/vector-icons';
import { useBudgetStore } from '../store/budgetStore';
import { useGoalStore } from '../store/goalStore';
import { type UserProfile } from '../engine/types';
import { type SQLiteDatabase } from 'expo-sqlite';
import { createGoal, createFixedExpense } from '../database/queries';

interface GoalWizardScreenProps {
  db: SQLiteDatabase | null;
  currency: string;
  onComplete: () => void;
  onCancel: () => void;
}

type Step = 1 | 2 | 3;

const SAVINGS_PRESETS = [
  { label: 'Conservador', percent: 10, icon: 'shield-outline' as const },
  { label: 'Moderado', percent: 20, icon: 'trending-up-outline' as const },
  { label: 'Agresivo', percent: 35, icon: 'rocket-outline' as const },
];

export const GoalWizardScreen: React.FC<GoalWizardScreenProps> = ({ db, currency, onComplete, onCancel }) => {
  const [step, setStep] = useState<Step>(1);
  const [profile, setProfileState] = useState<UserProfile>('SALARIED');
  const [income, setIncome] = useState('');
  const [fixedExpenses, setFixedExpenses] = useState('');
  const [fixedExpenseName, setFixedExpenseName] = useState('');
  const [fixedExpenseAmount, setFixedExpenseAmount] = useState('');
  const [fixedExpensesList, setFixedExpensesList] = useState<{ name: string; amount: number }[]>([]);
  const [goalName, setGoalName] = useState('');
  const [goalAmount, setGoalAmount] = useState('');
  const [savingsMonths, setSavingsMonths] = useState('3');

  const totalFixed = fixedExpensesList.reduce((sum, f) => sum + f.amount, 0);

  const handleAddFixedExpense = () => {
    const amount = parseFloat(fixedExpenseAmount);
    if (!fixedExpenseName || isNaN(amount) || amount <= 0) {
      Alert.alert('Error', 'Ingresa un nombre y monto válido.');
      return;
    }
    setFixedExpensesList((prev) => [...prev, { name: fixedExpenseName, amount }]);
    setFixedExpenseName('');
    setFixedExpenseAmount('');
  };

  const handleCreateGoal = async (presetPercent?: number) => {
    const incomeNum = parseFloat(income);
    const fixedNum = parseFloat(fixedExpenses) || totalFixed;
    const months = parseInt(savingsMonths, 10);

    if (isNaN(incomeNum) || incomeNum <= 0) {
      Alert.alert('Error', 'Ingresa un ingreso válido.');
      return;
    }

    let mo = parseFloat(goalAmount);
    if (presetPercent) {
      mo = incomeNum * (presetPercent / 100);
    }
    if (isNaN(mo) || mo <= 0) {
      Alert.alert('Error', 'Ingresa un monto de ahorro válido.');
      return;
    }

    const daysRemaining = months * 30;
    const now = new Date().toISOString();
    const endDate = new Date(Date.now() + daysRemaining * 86400000).toISOString();

    if (db) {
      try {
        const goalId = await createGoal(db, {
          nombre: goalName || 'Mi Meta',
          monto_objetivo: mo,
          monto_ahorrado: 0,
          perfil: profile,
          fecha_inicio: now,
          fecha_limite: endDate,
          ingreso_estimado_mensual: incomeNum,
          activa: 1,
          moneda: currency,
        });

        for (const expense of fixedExpensesList) {
          await createFixedExpense(db, {
            nombre: expense.name,
            monto: expense.amount,
            periodicidad: 'mensual',
            dia_vencimiento: null,
            cuenta_id: null,
            presupuesto_id: goalId,
          });
        }

        useGoalStore.getState().setActiveGoal({
          id: goalId,
          name: goalName || 'Mi Meta',
          amount: mo,
          saved: 0,
          start: now,
          end: endDate,
          profile,
          income: incomeNum,
          fixedExpenses: fixedNum,
          currency,
        });

        useBudgetStore.getState().hydrateFromGoal({
          profile,
          income: incomeNum,
          fixedExpenses: fixedNum,
          savingsGoal: mo,
          timeRemainingDays: daysRemaining,
        });
      } catch (error) {
        console.error('Error guardando meta en DB:', error);
        Alert.alert('Error', 'No se pudo guardar la meta.');
        return;
      }
    } else {
      useBudgetStore.getState().updateAll({
        profile,
        income: incomeNum,
        fixedExpenses: fixedNum,
        savingsGoal: mo,
        timeRemainingDays: daysRemaining,
      });

      useGoalStore.getState().setActiveGoal({
        id: Date.now(),
        name: goalName || 'Mi Meta',
        amount: mo,
        saved: 0,
        start: now,
        end: endDate,
        profile,
        income: incomeNum,
        fixedExpenses: fixedNum,
        currency,
      });
    }

    onComplete();
  };

  const handleCancelWizard = () => {
    onCancel();
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleCancelWizard}>
          <Ionicons name="close" size={24} color="#94A3B8" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Crear Meta de Ahorro</Text>
        <View />
      </View>

      {/* Step Indicator */}
      <View style={styles.stepIndicator}>
        {([1, 2, 3] as Step[]).map((s) => (
          <View key={s} style={styles.stepRow}>
            <View style={[styles.stepDot, step >= s && styles.stepDotActive]}>
              <Text style={[styles.stepDotText, step >= s && styles.stepDotTextActive]}>{s}</Text>
            </View>
            {s < 3 && <View style={[styles.stepLine, step > s && styles.stepLineActive]} />}
          </View>
        ))}
      </View>

      <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
        {/* Step 1: Profile + Income */}
        {step === 1 && (
          <>
            <Text style={styles.stepTitle}>Tu Perfil Financiero</Text>
            <Text style={styles.stepSubtitle}>Selecciona tu tipo de ingreso y completa los datos base.</Text>

            <Text style={styles.label}>Tipo de ingreso</Text>
            <View style={styles.profileRow}>
              <TouchableOpacity
                style={[styles.profileCard, profile === 'SALARIED' && styles.profileCardActive]}
                onPress={() => setProfileState('SALARIED')}
              >
                <Ionicons name="calendar-outline" size={22} color={profile === 'SALARIED' ? '#10B981' : '#94A3B8'} />
                <Text style={[styles.profileLabel, profile === 'SALARIED' && { color: '#10B981' }]}>Asalariado</Text>
                <Text style={styles.profileDesc}>Ingreso fijo mensual</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.profileCard, profile === 'INDEPENDENT' && styles.profileCardActive]}
                onPress={() => setProfileState('INDEPENDENT')}
              >
                <Ionicons name="flash-outline" size={22} color={profile === 'INDEPENDENT' ? '#10B981' : '#94A3B8'} />
                <Text style={[styles.profileLabel, profile === 'INDEPENDENT' && { color: '#10B981' }]}>Independiente</Text>
                <Text style={styles.profileDesc}>Ingreso variable</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Ingreso mensual estimado</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej. 3000"
              placeholderTextColor="#64748B"
              keyboardType="decimal-pad"
              value={income}
              onChangeText={setIncome}
            />

            <Text style={styles.label}>Gastos fijos mensuales</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej. 1200"
              placeholderTextColor="#64748B"
              keyboardType="decimal-pad"
              value={fixedExpenses}
              onChangeText={setFixedExpenses}
            />

            <TouchableOpacity style={styles.nextButton} onPress={() => setStep(2)}>
              <Text style={styles.nextButtonText}>Siguiente: Gastos Fijos</Text>
              <Ionicons name="arrow-forward" size={18} color="#0F172A" />
            </TouchableOpacity>
          </>
        )}

        {/* Step 2: Fixed Expenses */}
        {step === 2 && (
          <>
            <Text style={styles.stepTitle}>Gastos Fijos Recurrentes</Text>
            <Text style={styles.stepSubtitle}>Registra gastos recurrentes para un cálculo más preciso.</Text>

            <View style={styles.fixedForm}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="Nombre (ej. Netflix)"
                placeholderTextColor="#64748B"
                value={fixedExpenseName}
                onChangeText={setFixedExpenseName}
              />
              <TextInput
                style={[styles.input, { flex: 0, width: 80 }]}
                placeholder="Monto"
                placeholderTextColor="#64748B"
                keyboardType="decimal-pad"
                value={fixedExpenseAmount}
                onChangeText={setFixedExpenseAmount}
              />
              <TouchableOpacity style={styles.addButton} onPress={handleAddFixedExpense}>
                <Ionicons name="add" size={20} color="#FFF" />
              </TouchableOpacity>
            </View>

            {fixedExpensesList.map((f, i) => (
              <View key={i} style={styles.fixedItem}>
                <Text style={styles.fixedName}>{f.name}</Text>
                <Text style={styles.fixedAmount}>{currency}{f.amount.toFixed(2)}</Text>
              </View>
            ))}

            <View style={styles.buttonRow}>
              <TouchableOpacity style={styles.backButton} onPress={() => setStep(1)}>
                <Ionicons name="arrow-back" size={18} color="#94A3B8" />
                <Text style={styles.backButtonText}>Atrás</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.nextButton} onPress={() => setStep(3)}>
                <Text style={styles.nextButtonText}>Siguiente: Ahorro</Text>
                <Ionicons name="arrow-forward" size={18} color="#0F172A" />
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* Step 3: Savings Presets */}
        {step === 3 && (
          <>
            <Text style={styles.stepTitle}>Meta de Ahorro</Text>
            <Text style={styles.stepSubtitle}>Elige cuánto quieres ahorrar. Te proponemos estas opciones:</Text>

            <Text style={styles.label}>Nombre de la meta</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej. Fondo de emergencia"
              placeholderTextColor="#64748B"
              value={goalName}
              onChangeText={setGoalName}
            />

            <Text style={styles.label}>Plazo (meses)</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej. 3"
              placeholderTextColor="#64748B"
              keyboardType="number-pad"
              value={savingsMonths}
              onChangeText={setSavingsMonths}
            />

            {SAVINGS_PRESETS.map((preset) => {
              const amount = income ? parseFloat(income) * (preset.percent / 100) : 0;
              return (
                <TouchableOpacity
                  key={preset.label}
                  style={styles.presetCard}
                  onPress={() => handleCreateGoal(preset.percent)}
                >
                  <Ionicons name={preset.icon} size={22} color="#10B981" />
                  <View style={styles.presetInfo}>
                    <Text style={styles.presetLabel}>{preset.label}</Text>
                    <Text style={styles.presetPercent}>{preset.percent}% de tus ingresos</Text>
                  </View>
                  <Text style={styles.presetAmount}>{currency}{amount.toFixed(2)}</Text>
                </TouchableOpacity>
              );
            })}

            <View style={styles.divider} />
            <Text style={styles.label}>O ingresa un monto personalizado</Text>
            <TextInput
              style={styles.input}
              placeholder="Monto objetivo"
              placeholderTextColor="#64748B"
              keyboardType="decimal-pad"
              value={goalAmount}
              onChangeText={setGoalAmount}
            />
            <TouchableOpacity style={[styles.nextButton, { marginTop: 8 }]} onPress={() => handleCreateGoal()}>
              <Text style={styles.nextButtonText}>Crear Meta</Text>
              <Ionicons name="checkmark" size={18} color="#0F172A" />
            </TouchableOpacity>

            <View style={styles.buttonRow}>
              <TouchableOpacity style={styles.backButton} onPress={() => setStep(2)}>
                <Ionicons name="arrow-back" size={18} color="#94A3B8" />
                <Text style={styles.backButtonText}>Atrás</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
};

const {
  bg, surface, border, accent, text, textSecondary, textMuted, textDim
} = colors;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: surface, borderBottomWidth: 1, borderBottomColor: border },
  headerTitle: { fontSize: 16, fontWeight: 'bold', color: text },
  stepIndicator: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 20, gap: 0 },
  stepRow: { flexDirection: 'row', alignItems: 'center' },
  stepDot: { width: 32, height: 32, borderRadius: 16, backgroundColor: border, justifyContent: 'center', alignItems: 'center' },
  stepDotActive: { backgroundColor: accent },
  stepDotText: { fontSize: 14, fontWeight: 'bold', color: textMuted },
  stepDotTextActive: { color: bg },
  stepLine: { width: 40, height: 2, backgroundColor: border, marginHorizontal: 4 },
  stepLineActive: { backgroundColor: accent },
  body: { flex: 1 },
  bodyContent: { padding: 20, paddingBottom: 40 },
  stepTitle: { fontSize: 20, fontWeight: 'bold', color: text, marginBottom: 6 },
  stepSubtitle: { fontSize: 13, color: textSecondary, marginBottom: 20, lineHeight: 18 },
  label: { fontSize: 12, fontWeight: 'bold', color: textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8, marginTop: 14 },
  input: { height: 48, borderRadius: 10, backgroundColor: surface, color: text, paddingHorizontal: 14, fontSize: 14, borderWidth: 1, borderColor: border, marginBottom: 8 },
  profileRow: { flexDirection: 'row', gap: 12 },
  profileCard: { flex: 1, backgroundColor: surface, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: border, alignItems: 'center', gap: 6 },
  profileCardActive: { borderColor: accent, backgroundColor: accent + '08' },
  profileLabel: { fontSize: 14, fontWeight: '600', color: textSecondary },
  profileDesc: { fontSize: 11, color: textMuted, textAlign: 'center' },
  fixedForm: { flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 12 },
  addButton: { width: 44, height: 44, borderRadius: 10, backgroundColor: accent, justifyContent: 'center', alignItems: 'center' },
  fixedItem: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: surface, padding: 12, borderRadius: 8, marginBottom: 6, borderWidth: 1, borderColor: border },
  fixedName: { color: text, fontSize: 14 },
  fixedAmount: { color: accent, fontSize: 14, fontWeight: '600' },
  buttonRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20 },
  nextButton: { flexDirection: 'row', height: 48, backgroundColor: accent, borderRadius: 10, justifyContent: 'center', alignItems: 'center', gap: 8 },
  nextButtonText: { fontSize: 14, fontWeight: 'bold', color: bg },
  backButton: { flexDirection: 'row', height: 48, borderRadius: 10, justifyContent: 'center', alignItems: 'center', gap: 6 },
  backButtonText: { fontSize: 14, color: textSecondary },
  divider: { height: 1, backgroundColor: border, marginVertical: 16 },
  presetCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: surface, padding: 16, borderRadius: 12, marginBottom: 10, borderWidth: 1, borderColor: border },
  presetInfo: { flex: 1, marginLeft: 12 },
  presetLabel: { fontSize: 14, fontWeight: '600', color: text },
  presetPercent: { fontSize: 12, color: textMuted, marginTop: 2 },
  presetAmount: { fontSize: 16, fontWeight: 'bold', color: accent },
});
