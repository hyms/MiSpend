import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Switch,
  Modal,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSettings } from '../hooks/useSettings';
import { CategoryManager } from '../components/CategoryManager';
import { AccountManager } from '../components/AccountManager';
import { type Categoria, type Cuenta, AccountType } from '../database/queries';

interface SettingsTabProps {
  biometricsSupported: boolean;
  onUpdateBiometricsPreference: (val: boolean) => Promise<void>;
  onExportBackup: () => Promise<void>;
  onImportBackup: () => Promise<void>;
  onResetData: () => void;
  categories: Categoria[];
  onCreateCategory: (nombre: string, color: string, tipo: 'gasto' | 'ganancia', icono: string) => Promise<boolean>;
  onDeleteCategory: (id: number) => Promise<boolean>;
  accounts: Cuenta[];
  onCreateAccount: (nombre: string, tipo: AccountType, saldoInicial: number) => Promise<boolean>;
  onDeleteAccount: (id: number) => Promise<boolean>;
}

export const SettingsTab: React.FC<SettingsTabProps> = React.memo(({
  biometricsSupported,
  onUpdateBiometricsPreference,
  onExportBackup,
  onImportBackup,
  onResetData,
  categories,
  onCreateCategory,
  onDeleteCategory,
  accounts,
  onCreateAccount,
  onDeleteAccount,
}) => {
  const {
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
  } = useSettings();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.ajustesContainer}>
      <Text style={styles.ajustesTitle}>Ajustes Beta</Text>

      {/* Seguridad */}
      <View style={styles.ajustesCard}>
        <Text style={styles.ajustesCardHeader}>Seguridad Local</Text>
        
        <TouchableOpacity style={styles.menuItem} onPress={() => setShowPinModal(true)}>
          <Text style={styles.menuItemText}>Cambiar PIN de acceso</Text>
          <Ionicons name="chevron-forward" size={20} color="#64748B" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={() => setShowCategoryModal(true)}>
          <Text style={styles.menuItemText}>Gestionar Categorías</Text>
          <Ionicons name="chevron-forward" size={20} color="#64748B" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={() => setShowAccountModal(true)}>
          <Text style={styles.menuItemText}>Gestionar Cuentas</Text>
          <Ionicons name="chevron-forward" size={20} color="#64748B" />
        </TouchableOpacity>

        <View style={styles.switchRow}>
          <View style={styles.switchLabelArea}>
            <Text style={styles.switchLabel}>Biometría de Arranque</Text>
            <Text style={styles.switchSubLabel}>Identificarse con huella o cara al abrir la app</Text>
          </View>
          <Switch
            value={biometricsSupported}
            onValueChange={onUpdateBiometricsPreference}
            trackColor={{ false: '#334155', true: '#10B981' }}
            thumbColor="#F8FAFC"
          />
        </View>
      </View>

      {/* Moneda */}
      <View style={styles.ajustesCard}>
        <Text style={styles.ajustesCardHeader}>Configuración de Moneda</Text>
        <View style={styles.currencyRow}>
          {['$', 'Bs.', '€', 'S/.'].map((sym) => (
            <TouchableOpacity
              key={sym}
              onPress={() => updateCurrency(sym)}
              style={[styles.currencyChip, currency === sym && styles.currencyChipActive]}
            >
              <Text style={currency === sym ? styles.chipTextActive : styles.chipText}>{sym}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Copias de seguridad */}
      <View style={styles.ajustesCard}>
        <Text style={styles.ajustesCardHeader}>Respaldos e Importación</Text>
        <Text style={styles.ajustesCardInfo}>
          MiSpend guarda todos los datos de forma 100% privada dentro de tu teléfono. Puedes hacer copias para guardarlas en tu nube o transferir tu saldo a otro teléfono.
        </Text>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={onExportBackup}
          style={styles.backupButton}
        >
          <Ionicons name="cloud-upload" size={20} color="#0F172A" />
          <Text style={styles.backupButtonText}>Exportar Copia de Seguridad</Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={onImportBackup}
          style={[styles.backupButton, styles.restoreButton]}
        >
          <Ionicons name="cloud-download" size={20} color="#10B981" />
          <Text style={[styles.backupButtonText, styles.restoreButtonText]}>Restaurar Copia de Seguridad</Text>
        </TouchableOpacity>
      </View>

      {/* Datos */}
      <View style={styles.ajustesCard}>
        <Text style={styles.ajustesCardHeader}>Gestión de Almacenamiento</Text>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={onResetData}
          style={styles.dangerButton}
        >
          <Ionicons name="trash-bin-outline" size={18} color="#F43F5E" />
          <Text style={styles.dangerButtonText}>Borrar Todos los Datos Locales</Text>
        </TouchableOpacity>
      </View>

      {/* Créditos */}
      <View style={styles.creditsBox}>
        <Ionicons name="shield-checkmark" size={32} color="#475569" />
        <Text style={styles.creditsText}>MiSpend v1.0.0 (Beta local)</Text>
        <Text style={styles.creditsSub}>Seguridad militar, privacidad absoluta.</Text>
      </View>

      {/* Modal Cambio PIN */}
      <Modal visible={showPinModal} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Cambiar PIN</Text>
            
            <Text style={styles.inputLabel}>PIN Actual</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Ingresa tu PIN actual"
              placeholderTextColor="#64748B"
              keyboardType="numeric"
              maxLength={4}
              secureTextEntry
              value={currentPin}
              onChangeText={setCurrentPin}
            />
            
            <Text style={styles.inputLabel}>Nuevo PIN</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Ingresa tu nuevo PIN de 4 dígitos"
              placeholderTextColor="#64748B"
              keyboardType="numeric"
              maxLength={4}
              secureTextEntry
              value={newPin}
              onChangeText={setNewPin}
            />
            
            <View style={styles.buttonRow}>
              <TouchableOpacity onPress={() => setShowPinModal(false)}><Text style={{ color: '#94A3B8' }}>Cancelar</Text></TouchableOpacity>
              <TouchableOpacity onPress={handleSavePin}><Text style={{ color: '#10B981', fontWeight: 'bold' }}>Guardar</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <CategoryManager
        visible={showCategoryModal}
        onClose={() => setShowCategoryModal(false)}
        categories={categories}
        onCreateCategory={onCreateCategory}
        onDeleteCategory={onDeleteCategory}
      />
      <AccountManager
        visible={showAccountModal}
        onClose={() => setShowAccountModal(false)}
        accounts={accounts}
        onCreateAccount={onCreateAccount}
        onDeleteAccount={onDeleteAccount}
        currency={currency}
      />
    </ScrollView>
  );
});

SettingsTab.displayName = 'SettingsTab';

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  ajustesContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  ajustesTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#F8FAFC',
    marginBottom: 16,
  },
  ajustesCard: {
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  ajustesCardHeader: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#F8FAFC',
    marginBottom: 12,
  },
  ajustesCardInfo: {
    fontSize: 12,
    color: '#94A3B8',
    lineHeight: 18,
    marginBottom: 16,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  switchLabelArea: {
    flex: 1,
    marginRight: 10,
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  switchSubLabel: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  backupButton: {
    flexDirection: 'row',
    height: 48,
    backgroundColor: '#10B981',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  backupButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0F172A',
  },
  restoreButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#10B981',
  },
  restoreButtonText: {
    color: '#10B981',
  },
  dangerButton: {
    flexDirection: 'row',
    height: 44,
    backgroundColor: '#F43F5E10',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#F43F5E30',
  },
  dangerButtonText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#F43F5E',
  },
  creditsBox: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
    gap: 6,
  },
  creditsText: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '600',
  },
  creditsSub: {
    fontSize: 11,
    color: '#475569',
  },
  menuItem: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12 },
  menuItemText: { color: '#F8FAFC', fontSize: 14 },
  currencyRow: { flexDirection: 'row', gap: 10 },
  currencyChip: { padding: 10, borderRadius: 8, backgroundColor: '#334155', minWidth: 50, alignItems: 'center' },
  currencyChipActive: { backgroundColor: '#10B981' },
  chipText: { color: '#94A3B8' },
  chipTextActive: { color: '#0F172A', fontWeight: 'bold' },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { backgroundColor: '#1E293B', padding: 20, borderRadius: 12, width: '80%' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#F8FAFC', marginBottom: 15 },
  inputLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#94A3B8',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  textInput: { backgroundColor: '#0F172A', padding: 12, borderRadius: 8, color: '#F8FAFC', marginBottom: 12 },
  buttonRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 15 },
});
