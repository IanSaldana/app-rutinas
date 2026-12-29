import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Alert } from 'react-native';

import { buildRoutineExport, routineExportFileName } from '@/src/domain/rutinas';
import type { Exercise, RoutineWithItems } from '@/src/domain/types';

export async function shareRoutine(routine: RoutineWithItems, exercises: Exercise[]): Promise<void> {
  try {
    const file = new File(Paths.cache, routineExportFileName(routine.name));
    file.create({ overwrite: true });
    await file.write(JSON.stringify(buildRoutineExport(routine, exercises), null, 2));
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(file.uri, {
        mimeType: 'application/json',
        dialogTitle: routine.name,
      });
    } else {
      Alert.alert('Rutina exportada', file.uri);
    }
  } catch {
    Alert.alert('No se pudo exportar', 'Vuelve a intentarlo.');
  }
}
