import { useState, useEffect, useCallback } from 'react';
import { type SQLiteDatabase } from 'expo-sqlite';
import {
  getCategories,
  createCategory,
  deleteCategory,
  type Categoria,
} from '../database/queries';

export function useCategories(db: SQLiteDatabase | null, isAuthenticated: boolean) {
  const [categories, setCategories] = useState<Categoria[]>([]);

  const loadCategories = useCallback(async () => {
    if (!db) return;
    try {
      const cats = await getCategories(db);
      setCategories(cats);
    } catch (error) {
      console.error('Error cargando categorías:', error);
    }
  }, [db]);

  useEffect(() => {
    if (isAuthenticated && db) {
      loadCategories();
    }
  }, [isAuthenticated, db, loadCategories]);

  const addCategory = useCallback(async (
    nombre: string,
    color: string,
    tipo: 'gasto' | 'ganancia',
    icono: string
  ): Promise<boolean> => {
    if (!db) return false;
    try {
      await db.runAsync(
        'INSERT INTO Categorias (nombre, color, tipo, icono) VALUES (?, ?, ?, ?);',
        [nombre, color, tipo, icono]
      );
      await loadCategories();
      return true;
    } catch (error) {
      console.error('Error agregando categoría:', error);
      return false;
    }
  }, [db, loadCategories]);

  const removeCategory = useCallback(async (id: number): Promise<boolean> => {
    if (!db) return false;
    try {
      await deleteCategory(db, id);
      await loadCategories();
      return true;
    } catch (error) {
      console.error('Error eliminando categoría:', error);
      return false;
    }
  }, [db, loadCategories]);

  const updateCategory = useCallback(async (
    id: number,
    nombre: string,
    color: string,
    tipo: 'gasto' | 'ganancia',
    icono: string
  ): Promise<boolean> => {
    if (!db) return false;
    try {
      await db.runAsync(
        'UPDATE Categorias SET nombre = ?, color = ?, tipo = ?, icono = ? WHERE id = ?;',
        [nombre, color, tipo, icono, id]
      );
      await loadCategories();
      return true;
    } catch (error) {
      console.error('Error editando categoría:', error);
      return false;
    }
  }, [db, loadCategories]);

  return {
    categories,
    loadCategories,
    addCategory,
    removeCategory,
    updateCategory,
  };
}
