import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  FlatList,
  TextInput,
  Alert,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { type Categoria } from '../database/queries';

interface CategoryManagerProps {
  visible: boolean;
  onClose: () => void;
  categories: Categoria[];
  onCreateCategory: (nombre: string, color: string, tipo: 'gasto' | 'ganancia', icono: string) => Promise<boolean>;
  onDeleteCategory: (id: number) => Promise<boolean>;
}

const COLOR_PALETTE = [
  '#F43F5E', // Rose (Gastos)
  '#10B981', // Emerald (Ganancias)
  '#3B82F6', // Blue
  '#F59E0B', // Amber
  '#8B5CF6', // Violet
  '#F97316', // Orange
  '#EC4899', // Pink
  '#06B6D4', // Cyan
];

const ICON_LIST = [
  'restaurant',
  'car',
  'construct',
  'game-controller',
  'cash',
  'cart',
  'heart',
  'school',
  'gift',
  'airplane',
  'home',
  'ellipsis-horizontal',
];

export const CategoryManager: React.FC<CategoryManagerProps> = ({
  visible,
  onClose,
  categories,
  onCreateCategory,
  onDeleteCategory,
}) => {
  const [filterType, setFilterType] = useState<'gasto' | 'ganancia'>('gasto');
  const [newCatName, setNewCatName] = useState('');
  const [selectedColor, setSelectedColor] = useState(COLOR_PALETTE[0]);
  const [selectedIcon, setSelectedIcon] = useState(ICON_LIST[0]);

  const filteredCategories = categories.filter((c) => c.tipo === filterType);

  const handleAddCategory = async () => {
    if (!newCatName.trim()) {
      Alert.alert('Error', 'Por favor ingresa un nombre para la categoría.');
      return;
    }

    try {
      const success = await onCreateCategory(
        newCatName.trim(),
        selectedColor,
        filterType,
        selectedIcon
      );
      if (success) {
        setNewCatName('');
        Alert.alert('Éxito', 'Categoría agregada correctamente.');
      }
    } catch (error) {
      console.error('Error al agregar categoría:', error);
      Alert.alert('Error', 'No se pudo crear la categoría.');
    }
  };

  const handleDeletePress = (cat: Categoria) => {
    if (!cat.id) return;
    
    // Evitar eliminar categorías por defecto críticas
    const lowerName = cat.nombre.toLowerCase();
    if (lowerName === 'otros' || lowerName === 'otros gastos' || lowerName === 'otros ingresos') {
      Alert.alert('Acción Protegida', 'No puedes eliminar las categorías por defecto del sistema.');
      return;
    }

    Alert.alert(
      'Eliminar Categoría',
      `¿Estás seguro de que quieres eliminar "${cat.nombre}"?\n\nCualquier transacción asociada se reasignará automáticamente a la categoría "Otros" correspondiente para proteger tus reportes históricos.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              const success = await onDeleteCategory(cat.id!);
              if (success) {
                Alert.alert('Éxito', 'Categoría eliminada.');
              }
            } catch (error) {
              console.error('Error al eliminar categoría:', error);
              Alert.alert('Error', 'No se pudo eliminar la categoría.');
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
            <Text style={styles.title}>Gestionar Categorías</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeIconButton}>
              <Ionicons name="close" size={24} color="#94A3B8" />
            </TouchableOpacity>
          </View>

          {/* Segment Filter (Gasto / Ingreso) */}
          <View style={styles.segmentRow}>
            <TouchableOpacity
              style={[
                styles.segmentButton,
                filterType === 'gasto' && styles.segmentButtonActiveGasto,
              ]}
              onPress={() => setFilterType('gasto')}
            >
              <Text
                style={[
                  styles.segmentText,
                  filterType === 'gasto' && styles.segmentTextActive,
                ]}
              >
                Gastos
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.segmentButton,
                filterType === 'ganancia' && styles.segmentButtonActiveGanancia,
              ]}
              onPress={() => setFilterType('ganancia')}
            >
              <Text
                style={[
                  styles.segmentText,
                  filterType === 'ganancia' && styles.segmentTextActive,
                ]}
              >
                Ingresos
              </Text>
            </TouchableOpacity>
          </View>

          {/* List of current categories */}
          <View style={styles.listContainer}>
            <Text style={styles.sectionTitle}>Categorías Existentes</Text>
            {filteredCategories.length === 0 ? (
              <Text style={styles.emptyText}>No hay categorías personalizadas creadas.</Text>
            ) : (
              <FlatList
                data={filteredCategories}
                keyExtractor={(item) => (item.id ? item.id.toString() : item.nombre)}
                renderItem={({ item }) => (
                  <View style={styles.categoryRow}>
                    <View style={styles.categoryLeft}>
                      <View style={[styles.iconCircle, { backgroundColor: item.color }]}>
                        <Ionicons name={item.icono as any || 'cash'} size={16} color="#FFFFFF" />
                      </View>
                      <Text style={styles.categoryName}>{item.nombre}</Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => handleDeletePress(item)}
                      style={styles.deleteButton}
                    >
                      <Ionicons name="trash-outline" size={18} color="#F43F5E" />
                    </TouchableOpacity>
                  </View>
                )}
                style={styles.flatList}
                showsVerticalScrollIndicator={false}
              />
            )}
          </View>

          {/* Creator Form Section */}
          <View style={styles.creatorSection}>
            <Text style={styles.sectionTitle}>Nueva Categoría</Text>
            
            <TextInput
              style={styles.textInput}
              placeholder="Nombre (ej. Suscripciones)"
              placeholderTextColor="#64748B"
              value={newCatName}
              onChangeText={setNewCatName}
              maxLength={20}
            />

            {/* Color Palette Selector */}
            <Text style={styles.subSectionTitle}>Selecciona Color:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scrollRow} contentContainerStyle={styles.scrollContainer}>
              {COLOR_PALETTE.map((color) => (
                <TouchableOpacity
                  key={color}
                  onPress={() => setSelectedColor(color)}
                  style={[
                    styles.colorOption,
                    { backgroundColor: color },
                    selectedColor === color && styles.colorOptionSelected,
                  ]}
                />
              ))}
            </ScrollView>

            {/* Icon Selector */}
            <Text style={styles.subSectionTitle}>Selecciona Icono:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scrollRow} contentContainerStyle={styles.scrollContainer}>
              {ICON_LIST.map((icon) => (
                <TouchableOpacity
                  key={icon}
                  onPress={() => setSelectedIcon(icon)}
                  style={[
                    styles.iconOption,
                    selectedIcon === icon && { borderColor: selectedColor, backgroundColor: `${selectedColor}20` },
                  ]}
                >
                  <Ionicons name={icon as any} size={20} color={selectedIcon === icon ? selectedColor : '#94A3B8'} />
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Submit button */}
            <TouchableOpacity onPress={handleAddCategory} style={[styles.submitButton, { backgroundColor: selectedColor }]}>
              <Ionicons name="add-circle" size={18} color="#0F172A" />
              <Text style={styles.submitButtonText}>Agregar Categoría</Text>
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
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: '#0F172A',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
  },
  segmentButtonActiveGasto: {
    backgroundColor: '#F43F5E15',
    borderWidth: 1,
    borderColor: '#F43F5E30',
  },
  segmentButtonActiveGanancia: {
    backgroundColor: '#10B98115',
    borderWidth: 1,
    borderColor: '#10B98130',
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  segmentTextActive: {
    color: '#F8FAFC',
    fontWeight: 'bold',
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
  emptyText: {
    color: '#64748B',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 20,
  },
  flatList: {
    flex: 1,
  },
  categoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#0F172A40',
    padding: 8,
    borderRadius: 8,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: '#33415530',
  },
  categoryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryName: {
    fontSize: 13,
    fontWeight: '500',
    color: '#E2E8F0',
  },
  deleteButton: {
    padding: 6,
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
  scrollRow: {
    flexGrow: 0,
    marginBottom: 4,
  },
  scrollContainer: {
    gap: 10,
    paddingVertical: 4,
  },
  colorOption: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorOptionSelected: {
    borderColor: '#FFFFFF',
    transform: [{ scale: 1.1 }],
  },
  iconOption: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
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
});
