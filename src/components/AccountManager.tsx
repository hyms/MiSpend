import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  FlatList,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { type Cuenta, AccountType } from '../database/queries';

interface AccountManagerProps {
  visible: boolean;
  onClose: () => void;
  accounts: Cuenta[];
  onCreateAccount: (nombre: string, tipo: AccountType, saldoInicial: number) => Promise<boolean>;
  onDeleteAccount: (id: number) => Promise<boolean>;
}

const TYPE_CONFIG = {
  [AccountType.Efectivo]: { icon: 'cash-outline', color: '#10B981', label: 'Efectivo' },
  [AccountType.Banco]: { icon: 'card-outline', color: '#3B82F6', label: 'Banco' },
} as const;

export const AccountManager: React.FC<AccountManagerProps> = ({
  visible,
  onClose,
  accounts,
  onCreateAccount,
  onDeleteAccount,
}) => {
  const [newAccName, setNewAccName] = useState('');
  const [selectedType, setSelectedType] = useState<AccountType>(AccountType.Efectivo);
  const [initialBalanceStr, setInitialBalanceStr] = useState('');

  const handleAddAccount = async () => {
    if (!newAccName.trim()) {
      Alert.alert('Error', 'Por favor ingresa un nombre para la cuenta.');
      return;
    }

    const parsedBalance = parseFloat(initialBalanceStr);
    const balance = isNaN(parsedBalance) ? 0 : parsedBalance;

    try {
      const success = await onCreateAccount(newAccName.trim(), selectedType, balance);
      if (success) {
        setNewAccName('');
        setInitialBalanceStr('');
        Alert.alert('Éxito', 'Cuenta creada con éxito.');
      }
    } catch (error) {
      console.error('Error al agregar cuenta:', error);
      Alert.alert('Error', 'No se pudo crear la cuenta.');
    }
  };

  const handleDeletePress = (acc: Cuenta) => {
    if (!acc.id) return;

    if (acc.nombre.toLowerCase() === 'efectivo') {
      Alert.alert('Acción Protegida', 'No puedes eliminar la cuenta principal "Efectivo".');
      return;
    }

    Alert.alert(
      'Eliminar Cuenta',
      `¿Estás seguro de que quieres eliminar la cuenta "${acc.nombre}"?\n\nCualquier transacción asociada se reasignará automáticamente a la cuenta "Efectivo" para proteger tus reportes y balance neto.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              const success = await onDeleteAccount(acc.id!);
              if (success) {
                Alert.alert('Éxito', 'Cuenta eliminada de forma segura.');
              }
            } catch (error) {
              console.error('Error al eliminar cuenta:', error);
              Alert.alert('Error', 'No se pudo eliminar la cuenta.');
            }
          },
        },
      ]
    );
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.headerRow}>
            <Text style={styles.title}>Gestionar Cuentas</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeIconButton}>
              <Ionicons name="close" size={24} color="#94A3B8" />
            </TouchableOpacity>
          </View>

          {/* List of current accounts */}
          <View style={styles.listContainer}>
            <Text style={styles.sectionTitle}>Cuentas Existentes</Text>
            <FlatList
              data={accounts}
              keyExtractor={(item) => (item.id ? item.id.toString() : item.nombre)}
              renderItem={({ item }) => {
                const config = TYPE_CONFIG[item.tipo as keyof typeof TYPE_CONFIG] || TYPE_CONFIG.efectivo;
                return (
                  <View style={styles.accountRow}>
                    <View style={styles.accountLeft}>
                      <View style={[styles.iconCircle, { backgroundColor: `${config.color}15` }]}>
                        <Ionicons name={config.icon as any} size={16} color={config.color} />
                      </View>
                      <View>
                        <Text style={styles.accountName}>{item.nombre}</Text>
                        <Text style={styles.accountType}>{config.label}</Text>
                      </View>
                    </View>
                    <View style={styles.accountRight}>
                      <Text style={[styles.accountBalance, item.saldo_actual >= 0 ? styles.gainText : styles.expenseText]}>
                        ${Number(item.saldo_actual).toFixed(2)}
                      </Text>
                      <TouchableOpacity
                        onPress={() => handleDeletePress(item)}
                        style={styles.deleteButton}
                      >
                        <Ionicons name="trash-outline" size={16} color="#F43F5E" />
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              }}
              style={styles.flatList}
              showsVerticalScrollIndicator={false}
            />
          </View>

          {/* Creator Form Section */}
          <View style={styles.creatorSection}>
            <Text style={styles.sectionTitle}>Nueva Cuenta</Text>
            
            <TextInput
              style={styles.textInput}
              placeholder="Nombre de la cuenta (ej. Nómina)"
              placeholderTextColor="#64748B"
              value={newAccName}
              onChangeText={setNewAccName}
              maxLength={20}
            />

            <TextInput
              style={styles.textInput}
              placeholder="Saldo Inicial (ej. 150.00)"
              placeholderTextColor="#64748B"
              keyboardType="numeric"
              value={initialBalanceStr}
              onChangeText={setInitialBalanceStr}
              maxLength={10}
            />

            {/* Type selector chips */}
            <Text style={styles.subSectionTitle}>Tipo de Cuenta:</Text>
            <View style={styles.typeSelectorRow}>
              {(Object.keys(TYPE_CONFIG) as Array<keyof typeof TYPE_CONFIG>).map((type) => {
                const config = TYPE_CONFIG[type];
                const isSelected = selectedType === type;
                return (
                  <TouchableOpacity
                    key={type}
                    onPress={() => setSelectedType(type)}
                    style={[
                      styles.typeChip,
                      isSelected && { borderColor: config.color, backgroundColor: `${config.color}15` },
                    ]}
                  >
                    <Ionicons name={config.icon as any} size={16} color={isSelected ? config.color : '#94A3B8'} />
                    <Text style={[styles.typeChipText, isSelected && { color: config.color, fontWeight: 'bold' }]}>
                      {config.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Submit button */}
            <TouchableOpacity
              onPress={handleAddAccount}
              style={[styles.submitButton, { backgroundColor: TYPE_CONFIG[selectedType].color }]}
            >
              <Ionicons name="add-circle" size={18} color="#0F172A" />
              <Text style={styles.submitButtonText}>Agregar Cuenta</Text>
            </TouchableOpacity>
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
    backgroundColor: '#1E293B',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '85%',
  },
  headerRow: {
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
  closeIconButton: {
    padding: 4,
  },
  listContainer: {
    height: 140,
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#33415550',
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  flatList: {
    flex: 1,
  },
  accountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#0F172A40',
    padding: 10,
    borderRadius: 8,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: '#33415530',
  },
  accountLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  accountName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#E2E8F0',
  },
  accountType: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 1,
  },
  accountRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  accountBalance: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  deleteButton: {
    padding: 4,
  },
  creatorSection: {
    gap: 10,
  },
  textInput: {
    height: 44,
    borderRadius: 10,
    backgroundColor: '#0F172A',
    color: '#F8FAFC',
    paddingHorizontal: 12,
    fontSize: 13,
    borderWidth: 1,
    borderColor: '#334155',
  },
  subSectionTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94A3B8',
    marginTop: 4,
  },
  typeSelectorRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 4,
  },
  typeChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#334155',
  },
  typeChipText: {
    fontSize: 12,
    color: '#94A3B8',
  },
  submitButton: {
    flexDirection: 'row',
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  submitButtonText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#0F172A',
  },
  gainText: {
    color: '#10B981',
  },
  expenseText: {
    color: '#F43F5E',
  },
});
