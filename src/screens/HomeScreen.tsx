import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Alert,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

// Hooks
import { useDatabase } from '../hooks/useDatabase';
import { useTransactionForm } from '../hooks/useTransactionForm';
import { useReports } from '../hooks/useReports';

// Tabs / Sub-screens
import { RegisterTab } from './RegisterTab';
import { ReportsTab } from './ReportsTab';
import { SettingsTab } from './SettingsTab';

// Services
import { exportDatabaseBackup, importDatabaseBackup } from '../services/backup';

const AppHeader = React.memo(({ logout }: { logout: () => void }) => (
  <View style={styles.appHeader}>
    <View style={styles.appHeaderLogoRow}>
      <Ionicons name="wallet-sharp" size={24} color="#10B981" />
      <Text style={styles.appHeaderTitle}>MiSpend <Text style={styles.betaBadge}>BETA</Text></Text>
    </View>
    <TouchableOpacity style={styles.logoutIcon} onPress={logout} testID="header-logout-button">
      <Ionicons name="lock-closed" size={18} color="#94A3B8" />
    </TouchableOpacity>
  </View>
));

AppHeader.displayName = 'AppHeader';

interface HomeScreenProps {
  onLogout: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ onLogout }) => {
  const [activeTab, setActiveTab] = useState<'registro' | 'reportes' | 'ajustes'>('registro');
  const [successToast, setSuccessToast] = useState<{ visible: boolean; message: string }>({ visible: false, message: '' });

  // Hook de Persistencia y Base de Datos (Authenticated is true here)
  const {
    dbReady,
    accounts,
    categories,
    recentTransactions,
    reportData,
    periodTotals,
    loadAppData,
    loadReportData,
    saveTransaction,
    addCategory,
    removeCategory,
    addAccount,
    removeAccount,
    removeTransaction,
    resetAllData,
    closeDb,
    reopenDb,
  } = useDatabase(true);

  // Hook para Reportes
  const {
    reportAccountIdFilter,
    setReportAccountIdFilter,
    reportDate,
    setReportDate,
    currency,
  } = useReports(reportData, periodTotals);

  // Hook de Formulario de Registro
  const {
    txType,
    calcExpression,
    description,
    selectedCategoryId,
    selectedAccountId,
    setDescription,
    setSelectedCategoryId,
    setSelectedAccountId,
    handleTxTypeChange,
    handlePressKey,
    handlePressBackspace,
    handlePressClear,
    resetForm,
  } = useTransactionForm(categories, accounts);

  // Recargar reportes cuando cambie el filtro de cuenta, fecha o agreguemos transacciones
  useEffect(() => {
    if (dbReady) {
      loadReportData(reportAccountIdFilter, reportDate);
    }
  }, [dbReady, reportAccountIdFilter, reportDate, recentTransactions, loadReportData]);

  // Guardar Transacción en Base de Datos
  const handleSaveTransaction = useCallback(async (desc: string) => {
    if (!selectedCategoryId || !selectedAccountId) {
      Alert.alert('Error', 'Por favor selecciona una categoría y una cuenta.');
      return;
    }

    try {
      const success = await saveTransaction(
        calcExpression,
        txType,
        desc,
        selectedCategoryId,
        selectedAccountId
      );

      if (success) {
        setSuccessToast({
          visible: true,
          message: `${txType === 'gasto' ? 'Gasto' : 'Ingreso'} registrado correctamente.`,
        });
        resetForm();
        setTimeout(() => {
          setSuccessToast({ visible: false, message: '' });
        }, 3000);
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'No se pudo guardar el registro localmente.');
    }
  }, [selectedCategoryId, selectedAccountId, saveTransaction, calcExpression, txType, resetForm]);

  // Importar copia de seguridad local
  const handleImportBackup = useCallback(async () => {
    const success = await importDatabaseBackup(closeDb);
    if (success) {
      await reopenDb();
      await loadAppData();
    } else {
      await reopenDb();
    }
  }, [closeDb, reopenDb, loadAppData]);

  // Restablecer todos los datos locales
  const handleResetData = useCallback(() => {
    Alert.alert(
      '¿Eliminar todos los datos?',
      'Se borrarán de forma permanente todas tus transacciones, cuentas y categorías personalizadas localmente. Esta acción no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar Todo',
          style: 'destructive',
          onPress: async () => {
            try {
              await resetAllData();
              Alert.alert('Datos Limpios', 'Se ha restablecido la aplicación.');
            } catch (err) {
              Alert.alert('Error', 'No se pudieron restablecer los datos.');
            }
          },
        },
      ]
    );
  }, [resetAllData]);

  const toggleTab = useCallback((tab: 'registro' | 'reportes' | 'ajustes') => setActiveTab(tab), []);

  if (!dbReady) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color="#10B981" />
        <Text style={styles.loadingText}>MiSpend: Almacenamiento Seguro...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      
      {successToast.visible && (
        <View style={styles.toastContainer}>
          <View style={styles.toastContent}>
            <View style={styles.toastIconContainer}>
              <Ionicons name="checkmark-circle" size={22} color="#10B981" />
            </View>
            <View style={styles.toastTextContainer}>
              <Text style={styles.toastTitle}>¡Operación Exitosa!</Text>
              <Text style={styles.toastMessage}>{successToast.message}</Text>
            </View>
          </View>
        </View>
      )}
      
      <AppHeader logout={onLogout} />

      <View style={styles.mainContent}>
        {activeTab === 'registro' && (
          <RegisterTab
            categories={categories}
            accounts={accounts}
            selectedAccountId={selectedAccountId}
            onSelectAccount={setSelectedAccountId}
            recentTransactions={recentTransactions}
            txType={txType}
            calcExpression={calcExpression}
            selectedCategoryId={selectedCategoryId}
            onTxTypeChange={handleTxTypeChange}
            onSelectCategory={setSelectedCategoryId}
            onPressKey={handlePressKey}
            onPressBackspace={handlePressBackspace}
            onPressClear={handlePressClear}
            onSaveTransaction={handleSaveTransaction}
          />
        )}

        {activeTab === 'reportes' && (
          <ReportsTab
            reportData={reportData}
            periodTotals={periodTotals}
            accounts={accounts}
            reportAccountIdFilter={reportAccountIdFilter}
            onSelectAccount={setReportAccountIdFilter}
            transactions={recentTransactions}
            reportDate={reportDate}
            onReportDateChange={setReportDate}
            onDeleteTransaction={removeTransaction}
            currency={currency}
          />
        )}

        {activeTab === 'ajustes' && (
          <SettingsTab
            biometricsSupported={false} // Se puede consultar desde el security util o pasar si se desea
            onUpdateBiometricsPreference={async () => {}}
            onExportBackup={async () => { await exportDatabaseBackup(); }}
            onImportBackup={handleImportBackup}
            onResetData={handleResetData}
            categories={categories}
            onCreateCategory={addCategory}
            onDeleteCategory={removeCategory}
            accounts={accounts}
            onCreateAccount={addAccount}
            onDeleteAccount={removeAccount}
          />
        )}
      </View>

      {/* BARRA DE NAVEGACIÓN */}
      <View style={styles.bottomNav}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => toggleTab('registro')}
          style={[styles.navTab, activeTab === 'registro' && styles.navTabActive]}
          testID="nav-tab-registro"
        >
          <Ionicons
            name={activeTab === 'registro' ? 'add-circle' : 'add-circle-outline'}
            size={24}
            color={activeTab === 'registro' ? '#10B981' : '#94A3B8'}
          />
          <Text style={[styles.navTabText, activeTab === 'registro' && styles.navTabTextActive]}>
            Registro
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => toggleTab('reportes')}
          style={[styles.navTab, activeTab === 'reportes' && styles.navTabActive]}
          testID="nav-tab-reportes"
        >
          <Ionicons
            name={activeTab === 'reportes' ? 'pie-chart' : 'pie-chart-outline'}
            size={24}
            color={activeTab === 'reportes' ? '#10B981' : '#94A3B8'}
          />
          <Text style={[styles.navTabText, activeTab === 'reportes' && styles.navTabTextActive]}>
            Reportes
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => toggleTab('ajustes')}
          style={[styles.navTab, activeTab === 'ajustes' && styles.navTabActive]}
          testID="nav-tab-ajustes"
        >
          <Ionicons
            name={activeTab === 'ajustes' ? 'settings' : 'settings-outline'}
            size={24}
            color={activeTab === 'ajustes' ? '#10B981' : '#94A3B8'}
          />
          <Text style={[styles.navTabText, activeTab === 'ajustes' && styles.navTabTextActive]}>
            Ajustes
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#94A3B8',
    fontSize: 14,
    marginTop: 12,
  },
  appHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#1E293B',
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  appHeaderLogoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  appHeaderTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#F8FAFC',
  },
  betaBadge: {
    fontSize: 10,
    color: '#10B981',
    fontWeight: '900',
    backgroundColor: '#10B98120',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  logoutIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#334155',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mainContent: {
    flex: 1,
  },
  bottomNav: {
    flexDirection: 'row',
    height: 64,
    backgroundColor: '#1E293B',
    borderTopWidth: 1,
    borderTopColor: '#334155',
    paddingBottom: Platform.OS === 'ios' ? 12 : 0,
  },
  navTab: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    opacity: 0.6,
  },
  navTabActive: {
    opacity: 1,
  },
  navTabText: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 4,
  },
  navTabTextActive: {
    color: '#10B981',
    fontWeight: '700',
  },
  toastContainer: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 20,
    left: 16,
    right: 16,
    zIndex: 9999,
  },
  toastContent: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    padding: 14,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#10B981',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  toastIconContainer: {
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  toastTextContainer: {
    flex: 1,
  },
  toastTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#F8FAFC',
    marginBottom: 2,
  },
  toastMessage: {
    fontSize: 11,
    color: '#94A3B8',
  },
});
