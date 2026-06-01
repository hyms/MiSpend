import React from 'react';
import { ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { type Categoria } from '../database/queries';

interface CategoryBubblesProps {
  categories: Categoria[];
  selectedCategoryId: number | null;
  onSelectCategory: (id: number) => void;
}

export const CategoryBubbles: React.FC<CategoryBubblesProps> = React.memo(({
  categories,
  selectedCategoryId,
  onSelectCategory,
}) => {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Categoría</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {categories.map((cat) => {
          const isSelected = selectedCategoryId === cat.id;
          const catColor = cat.color || '#6B7280';

          return (
            <TouchableOpacity
              key={cat.id}
              activeOpacity={0.8}
              onPress={() => cat.id && onSelectCategory(cat.id)}
              style={[
                styles.bubble,
                isSelected && {
                  backgroundColor: `${catColor}15`, // Fondo transparente del color
                  borderColor: catColor,
                  borderWidth: 2,
                },
              ]}
            >
              <View
                style={[
                  styles.iconContainer,
                  { backgroundColor: catColor },
                  isSelected && styles.selectedIconContainer,
                ]}
              >
                <Ionicons name={cat.icono as any || 'cash'} size={14} color="#FFFFFF" />
              </View>
              <Text
                style={[
                  styles.bubbleLabel,
                  isSelected ? { color: '#F8FAFC', fontWeight: 'bold' } : { color: '#94A3B8' },
                ]}
                numberOfLines={1}
              >
                {cat.nombre}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    marginVertical: 12,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#94A3B8', // Slate 400
    marginBottom: 8,
    paddingHorizontal: 16,
  },
  scrollContent: {
    paddingHorizontal: 12,
    gap: 12,
  },
  bubble: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: '#1E293B', // Slate 800
    borderWidth: 1,
    borderColor: '#334155', // Slate 700
    minWidth: 70,
  },
  iconContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  selectedIconContainer: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
    elevation: 2,
  },
  bubbleLabel: {
    fontSize: 10,
    fontWeight: '500',
  },
});
