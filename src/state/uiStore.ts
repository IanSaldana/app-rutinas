import { create } from 'zustand';

import { DEFAULT_LIBRARY_FILTERS } from '@/src/domain/biblioteca';
import type { LibraryFilters } from '@/src/domain/biblioteca';
import type { EditorItem, EditorRoutine, RoutineSort } from '@/src/domain/rutinas';

type UiState = {
  homeQuery: string;
  homeSort: RoutineSort;
  libraryFilters: LibraryFilters;
  editor: EditorRoutine | null;
  setHomeQuery: (query: string) => void;
  setHomeSort: (sort: RoutineSort) => void;
  setLibraryFilters: (patch: Partial<LibraryFilters>) => void;
  setEditor: (routine: EditorRoutine | null) => void;
  patchEditor: (patch: Partial<EditorRoutine>) => void;
  addExercisesToEditor: (exerciseIds: string[]) => void;
  patchEditorItem: (key: string, patch: Partial<EditorItem>) => void;
  removeEditorItem: (key: string) => void;
  duplicateEditorItem: (key: string) => void;
  moveEditorItem: (from: number, to: number) => void;
};

function makeItemKey(exerciseId: string): string {
  return `${exerciseId}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export const useUiStore = create<UiState>((set) => ({
  homeQuery: '',
  homeSort: 'recent',
  libraryFilters: { ...DEFAULT_LIBRARY_FILTERS },
  editor: null,

  setHomeQuery: (homeQuery) => set({ homeQuery }),
  setHomeSort: (homeSort) => set({ homeSort }),

  setLibraryFilters: (patch) =>
    set((state) => ({ libraryFilters: { ...state.libraryFilters, ...patch } })),

  setEditor: (editor) => set({ editor }),
  patchEditor: (patch) =>
    set((state) => (state.editor ? { editor: { ...state.editor, ...patch } } : state)),

  addExercisesToEditor: (exerciseIds) =>
    set((state) => {
      if (!state.editor || exerciseIds.length === 0) return state;
      const added: EditorItem[] = exerciseIds.map((exerciseId) => ({
        key: makeItemKey(exerciseId),
        exerciseId,
        workSecOverride: null,
        restSecOverride: null,
      }));
      return { editor: { ...state.editor, items: [...state.editor.items, ...added] } };
    }),

  patchEditorItem: (key, patch) =>
    set((state) => {
      if (!state.editor) return state;
      return {
        editor: {
          ...state.editor,
          items: state.editor.items.map((item) =>
            item.key === key ? { ...item, ...patch } : item,
          ),
        },
      };
    }),

  removeEditorItem: (key) =>
    set((state) => {
      if (!state.editor) return state;
      return {
        editor: {
          ...state.editor,
          items: state.editor.items.filter((item) => item.key !== key),
        },
      };
    }),

  duplicateEditorItem: (key) =>
    set((state) => {
      if (!state.editor) return state;
      const index = state.editor.items.findIndex((item) => item.key === key);
      if (index < 0) return state;
      const source = state.editor.items[index];
      const copy: EditorItem = { ...source, key: makeItemKey(source.exerciseId) };
      const items = [...state.editor.items];
      items.splice(index + 1, 0, copy);
      return { editor: { ...state.editor, items } };
    }),

  moveEditorItem: (from, to) =>
    set((state) => {
      if (!state.editor) return state;
      const items = [...state.editor.items];
      if (from < 0 || from >= items.length || to < 0 || to >= items.length) return state;
      const [moved] = items.splice(from, 1);
      items.splice(to, 0, moved);
      return { editor: { ...state.editor, items } };
    }),
}));
