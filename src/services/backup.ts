import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import * as Updates from 'expo-updates';
import { DATABASE_NAME } from '../database/db';
import { Alert } from 'react-native';

// Casteamos FileSystem como any para evitar problemas con definiciones de tipos inconsistentes entre plataformas en el entorno de desarrollo
const fileSystemAny = FileSystem as any;
const DB_PATH = `${fileSystemAny.documentDirectory}SQLite/${DATABASE_NAME}`;

/**
 * Exporta el archivo de base de datos SQLite actual.
 * Lo copia a la carpeta de caché con un nombre fechado y abre el menú de compartir.
 */
export async function exportDatabaseBackup(): Promise<boolean> {
  try {
    // 1. Verificar si el archivo de base de datos existe
    const fileInfo = await FileSystem.getInfoAsync(DB_PATH);
    if (!fileInfo.exists) {
      Alert.alert('Error', 'No se encontró ninguna base de datos local para exportar.');
      return false;
    }

    // 2. Definir un nombre de archivo para el backup con la fecha actual
    const dateStr = new Date().toISOString().split('T')[0];
    const backupFileName = `mispend_backup_${dateStr}.db`;
    const tempBackupPath = `${fileSystemAny.cacheDirectory}${backupFileName}`;

    // 3. Copiar la DB al directorio temporal de caché
    await FileSystem.copyAsync({
      from: DB_PATH,
      to: tempBackupPath,
    });

    // 4. Compartir usando expo-sharing
    const isSharingAvailable = await Sharing.isAvailableAsync();
    if (!isSharingAvailable) {
      Alert.alert('Error', 'La opción de compartir no está disponible en este dispositivo.');
      return false;
    }

    await Sharing.shareAsync(tempBackupPath, {
      mimeType: 'application/x-sqlite3',
      dialogTitle: 'Guardar copia de seguridad de MiSpend',
      UTI: 'public.database', // Para soporte óptimo en iOS
    });

    return true;
  } catch (error) {
    console.error('Error al exportar base de datos:', error);
    Alert.alert('Error', 'No se pudo generar la copia de seguridad.');
    return false;
  }
}

/**
 * Importa un archivo de base de datos SQLite previamente exportado.
 * Permite al usuario seleccionar el archivo, cierra conexiones existentes,
 * sobreescribe el archivo local y retorna verdadero si tuvo éxito.
 */
export async function importDatabaseBackup(closeDbCallback: () => Promise<void>): Promise<boolean> {
  try {
    // 1. Mostrar el selector de documentos
    const result = await DocumentPicker.getDocumentAsync({
      type: '*/*', // Aceptar cualquier tipo para evitar restricciones de extensión en móviles
      copyToCacheDirectory: true,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return false;
    }

    const selectedFile = result.assets[0];

    // Confirmar restauración porque es una acción destructiva
    return new Promise((resolve) => {
      Alert.alert(
        'Confirmar Restauración',
        'Se van a sobrescribir todos tus datos actuales con los de esta copia de seguridad. ¿Deseas continuar?',
        [
          { text: 'Cancelar', onPress: () => resolve(false), style: 'cancel' },
          {
            text: 'Restaurar',
            style: 'destructive',
            onPress: async () => {
              try {
                // A. Cerrar la conexión actual a la base de datos para evitar bloqueos/corrupción
                await closeDbCallback();

                // B. Asegurar que la carpeta SQLite de destino exista
                const sqliteDir = `${fileSystemAny.documentDirectory}SQLite`;
                const dirInfo = await FileSystem.getInfoAsync(sqliteDir);
                if (!dirInfo.exists) {
                  await FileSystem.makeDirectoryAsync(sqliteDir, { intermediates: true });
                }

                // C. Eliminar la base de datos existente si hay alguna
                await FileSystem.deleteAsync(DB_PATH, { idempotent: true });

                // D. Copiar el archivo seleccionado al destino de la base de datos
                await FileSystem.copyAsync({
                  from: selectedFile.uri,
                  to: DB_PATH,
                });

                Alert.alert(
                  'Restauración Completada',
                  'Los datos han sido restaurados exitosamente. La aplicación se reiniciará automáticamente para aplicar los cambios.',
                  [{
                    text: 'OK',
                    onPress: async () => {
                      try {
                        await Updates.reloadAsync();
                      } catch (err) {
                        console.error('Error al reiniciar la aplicación:', err);
                      }
                      resolve(true);
                    }
                  }]
                );
              } catch (err) {
                console.error('Error restaurando base de datos:', err);
                Alert.alert('Error', 'No se pudo restaurar el archivo seleccionado. Asegúrate de que sea un archivo de base de datos válido.');
                resolve(false);
              }
            },
          },
        ]
      );
    });
  } catch (error) {
    console.error('Error al importar copia de seguridad:', error);
    Alert.alert('Error', 'Ocurrió un problema al abrir el selector de archivos.');
    return false;
  }
}
