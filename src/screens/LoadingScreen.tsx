import React from 'react';
import { StyleSheet, View, Text, ActivityIndicator } from 'react-native';

export const LoadingScreen: React.FC = () => {
  return (
    <View style={[styles.container, styles.center]}>
      <ActivityIndicator size="large" color="#10B981" />
      <Text style={styles.loadingText}>MiSpend: Almacenamiento Seguro...</Text>
    </View>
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
});
export default LoadingScreen;
