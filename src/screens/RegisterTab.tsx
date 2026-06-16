import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  Modal,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CategoryBubbles } from '../components/CategoryBubbles';
import { CalculatorKeyboard } from '../components/CalculatorKeyboard';
import { parseExpression } from '../utils/calculatorEngine';
import { type Categoria, type Cuenta, type TransaccionConDetalles } from '../database/queries';

interface RegisterTabProps {
  categories: Categoria[];
  accounts: Cuenta[];
  selectedAccountId: number | null;
  onSelectAccount: (id: number | null) => void;
  recentTransactions: TransaccionConDetalles[];
  txType: 'gasto' | 'ganancia';
  calcExpression: string;
  onTxTypeChange: (type: 'gasto' | 'ganancia') => void;
  onSelectCategory: (id: number | null) => void;
  selectedCategoryId: number | null;
  onSaveTransaction: (description: string) => Promise<void>;
  onPressKey: (key: string) => void;
  onPressBackspace: () => void;
  onPressClear: () => void;
  currency: string;
}

export const RegisterTab: React.FC<RegisterTabProps> = ({
  categories,
  accounts,
  selectedAccountId,
  onSelectAccount,
  recentTransactions,
  txType,
  calcExpression,
  onTxTypeChange,
  onSelectCategory,
  selectedCategoryId,
  onSaveTransaction,
  onPressKey,
  onPressBackspace,
  onPressClear,
  currency,
}) => {
  const [localDescription, setLocalDescription] = React.useState('');
  const [showAccountSelector, setShowAccountSelector] = React.useState(false);
  const filteredCategories = categories.filter((c) => c.tipo === txType);

  const selectedAccount = accounts.find((acc) => acc.id === selectedAccountId);
  const selectedAccountName = selectedAccount ? selectedAccount.nombre : 'Efectivo';
  const selectedAccountType = selectedAccount ? selectedAccount.tipo : 'efectivo';

  return (
    <View style={styles.container}>
      {/* Selector de tipo Gasto / Ingreso */}
      <View style={styles.registerTabs}>
        <TouchableOpacity
          style={[
            styles.registerTabButton,
            txType === 'gasto' && styles.registerTabButtonExpense,
          ]}
          onPress={() => onTxTypeChange('gasto')}
        >
          <Text style={[styles.registerTabButtonText, txType === 'gasto' && styles.registerTabButtonTextActive]}>
            Gasto
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.registerTabButton,
            txType === 'ganancia' && styles.registerTabButtonGain,
          ]}
          onPress={() => onTxTypeChange('ganancia')}
        >
          <Text style={[styles.registerTabButtonText, txType === 'ganancia' && styles.registerTabButtonTextActive]}>
            Ingreso
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.formContainer} keyboardShouldPersistTaps="handled">
        {/* Burbujas de Categorías */}
        <CategoryBubbles
          categories={filteredCategories}
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={(id) => onSelectCategory(id)}
        />

        {/* Input de Descripción */}
        <View style={styles.formGroup}>
          <Text style={styles.inputLabel}>Descripción (Opcional)</Text>
          <TextInput
            style={styles.descriptionInput}
            placeholder="Ej. Almuerzo, Supermercado, Sueldo..."
            placeholderTextColor="#64748B"
            value={localDescription}
            onChangeText={setLocalDescription}
          />
        </View>

        {/* Indicador de Cuenta (con selector interactivo) */}
        <TouchableOpacity
          style={styles.accountIndicator}
          activeOpacity={0.7}
          onPress={() => setShowAccountSelector(true)}
        >
          <View style={styles.accountIndicatorLeft}>
            <Ionicons name={selectedAccountType === 'banco' ? 'card-outline' : 'cash-outline'} size={18} color="#94A3B8" />
            <Text style={styles.accountIndicatorText}>
              Cuenta origen: <Text style={styles.accountName}>{selectedAccountName}</Text>
            </Text>
          </View>
          <Ionicons name="chevron-down" size={16} color="#94A3B8" />
        </TouchableOpacity>
      </ScrollView>

      {/* Teclado Calculadora */}
      <CalculatorKeyboard
        expression={calcExpression}
        onPressKey={onPressKey}
        onPressBackspace={onPressBackspace}
        onPressClear={onPressClear}
        onPressEqual={async () => {
          await onSaveTransaction(localDescription);
          setLocalDescription('');
        }}
        realtimeValue={parseExpression(calcExpression)}
        currency={currency}
      />

      {/* Modal de Selección de Cuenta Origen */}
      <Modal
        visible={showAccountSelector}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAccountSelector(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowAccountSelector(false)}
        >
          <View style={styles.modalContent}>
            <View style={styles.headerRow}>
              <Text style={styles.modalTitle}>Seleccionar Cuenta Origen</Text>
              <TouchableOpacity onPress={() => setShowAccountSelector(false)} style={styles.closeIconButton}>
                <Ionicons name="close" size={24} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <FlatList
              data={accounts}
              keyExtractor={(item) => (item.id ? item.id.toString() : item.nombre)}
              getItemLayout={(data, index) => ({ length: 62, offset: 62 * index, index })}
              renderItem={({ item }) => {
                const isSelected = item.id === selectedAccountId;
                const isBank = item.tipo === 'banco';
                return (
                  <TouchableOpacity
                    style={[
                      styles.accountRow,
                      isSelected && styles.accountRowSelected,
                    ]}
                    onPress={() => {
                      onSelectAccount(item.id || null);
                      setShowAccountSelector(false);
                    }}
                  >
                    <View style={styles.accountLeft}>
                      <View style={[
                        styles.iconCircle,
                        { backgroundColor: isBank ? '#3B82F620' : '#10B98120' }
                      ]}>
                        <Ionicons
                          name={isBank ? 'card-outline' : 'cash-outline'}
                          size={16}
                          color={isBank ? '#3B82F6' : '#10B981'}
                        />
                      </View>
                      <View>
                        <Text style={[styles.accountRowName, isSelected && styles.accountRowNameSelected]}>
                          {item.nombre}
                        </Text>
                        <Text style={styles.accountRowType}>
                          {isBank ? 'Banco / Tarjeta' : 'Efectivo'}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.accountRight}>
                      <Text style={[styles.accountBalance, item.saldo_actual >= 0 ? styles.gainText : styles.expenseText]}>
                        {currency}{Number(item.saldo_actual).toFixed(2)}
                      </Text>
                      {isSelected && (
                        <Ionicons name="checkmark-circle" size={18} color="#10B981" style={{ marginLeft: 8 }} />
                      )}
                    </View>
                  </TouchableOpacity>
                );
              }}
              style={styles.flatList}
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>No hay cuentas registradas</Text>
                </View>
              }
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  registerTabs: {
    flexDirection: 'row',
    padding: 12,
    gap: 12,
  },
  registerTabButton: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#1E293B',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  registerTabButtonExpense: {
    backgroundColor: '#F43F5E15',
    borderColor: '#F43F5E',
  },
  registerTabButtonGain: {
    backgroundColor: '#10B98115',
    borderColor: '#10B981',
  },
  registerTabButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#94A3B8',
  },
  registerTabButtonTextActive: {
    fontWeight: 'bold',
    color: '#F8FAFC',
  },
  formContainer: {
    flex: 1,
  },
  formGroup: {
    paddingHorizontal: 16,
    marginVertical: 10,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#94A3B8',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  descriptionInput: {
    height: 48,
    borderRadius: 10,
    backgroundColor: '#1E293B',
    color: '#F8FAFC',
    paddingHorizontal: 14,
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#334155',
  },
  accountIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1E293B',
    marginHorizontal: 16,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#334155',
    marginVertical: 10,
  },
  accountIndicatorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  accountIndicatorText: {
    fontSize: 13,
    color: '#94A3B8',
  },
  accountName: {
    color: '#10B981',
    fontWeight: '600',
  },
  recentMiniList: {
    marginHorizontal: 16,
    marginVertical: 16,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#1E293B70',
    borderWidth: 1,
    borderColor: '#33415550',
  },
  miniListTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  miniTxRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#33415530',
  },
  miniTxLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  miniTxIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  miniTxDesc: {
    color: '#E2E8F0',
    fontSize: 13,
    flex: 1,
  },
  miniTxAmount: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  gainText: {
    color: '#10B981',
  },
  expenseText: {
    color: '#F43F5E',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#1E293B',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '75%',
    borderWidth: 1,
    borderColor: '#33415550',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#F8FAFC',
  },
  closeIconButton: {
    padding: 4,
  },
  flatList: {
    marginBottom: 16,
  },
  accountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#0F172A40',
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#33415530',
  },
  accountRowSelected: {
    borderColor: '#10B981',
    backgroundColor: '#10B98108',
  },
  accountLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  accountRowName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#E2E8F0',
  },
  accountRowNameSelected: {
    color: '#10B981',
  },
  accountRowType: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  accountRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  accountBalance: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  emptyContainer: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptyText: {
    color: '#64748B',
    fontSize: 13,
  },
});
