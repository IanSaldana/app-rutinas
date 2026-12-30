import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Alert, Pressable, Text, TextInput, View } from 'react-native';
import { Gesture, GestureDetector, ScrollView } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExerciseVisual } from '@/src/components/ui/ExerciseVisual';
import { DragIcon } from '@/src/components/ui/Icons';
import { StepperRow } from '@/src/components/ui/StepperRow';
import {
  clearDraft,
  getDraft,
  getRoutineWithItems,
  listExercises,
  saveDraft,
  upsertRoutine,
} from '@/src/data/db/repositories';
import { MUSCLE_GROUPS } from '@/src/domain/biblioteca';
import { formatDuration } from '@/src/domain/defaults';
import {
  NEW_ROUTINE_DRAFT_KEY,
  REST_LIMITS,
  ROUND_REST_LIMITS,
  ROUNDS_LIMITS,
  ROUTINE_SWATCHES,
  WORK_LIMITS,
  cloneRoutineToEditor,
  computeRoutineDurationSec,
  createDefaultEditorRoutine,
  dragTargetIndex,
  parseDraft,
  stepValue,
  thumbnailColorKey,
  toItemInputs,
  validateEditorRoutine,
} from '@/src/domain/rutinas';
import type { EditorItem, EditorRoutine } from '@/src/domain/rutinas';
import type { Exercise, IllustrationKey } from '@/src/domain/types';
import { useUiStore } from '@/src/state/uiStore';
import { useTheme } from '@/src/theme/ThemeProvider';
import {
  colors as palette,
  fontStyle,
  fontSize,
  geometry,
  layout,
  motion,
  radii,
  spacing,
  stroke,
  tabular,
} from '@/src/theme/tokens';

const ICON_KEYS: IllustrationKey[] = [
  'sentadilla',
  'salto-tijera',
  'plancha',
  'flexiones',
  'zancada',
  'escalador',
  'puente-gluteos',
];
const CATEGORY_OPTIONS = [null, ...MUSCLE_GROUPS];

type Limits = { min: number; max: number; step: number };

type DragState = { from: number; to: number; height: number };
const NO_DRAG: DragState = { from: -1, to: -1, height: 0 };

function stepTo(current: number, direction: number, limits: Limits): number {
  return stepValue(current, direction * limits.step, limits.min, limits.max);
}

function askToRecover(): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert('Cambios sin guardar', '¿Recuperar el borrador?', [
      { text: 'Recuperar', onPress: () => resolve(true) },
      { text: 'Descartar', style: 'destructive', onPress: () => resolve(false) },
    ]);
  });
}

export function EditorScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const routeId = typeof params.id === 'string' ? params.id : undefined;
  const draftKey = routeId ?? NEW_ROUTINE_DRAFT_KEY;
  const { colors } = useTheme();
  const editor = useUiStore((state) => state.editor);
  const setEditor = useUiStore((state) => state.setEditor);
  const patchEditor = useUiStore((state) => state.patchEditor);
  const moveEditorItem = useUiStore((state) => state.moveEditorItem);

  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [ready, setReady] = useState(false);
  const [expandedItem, setExpandedItem] = useState<string | null>(null);
  const [showStyle, setShowStyle] = useState(false);
  const [dragging, setDragging] = useState(false);
  const baseline = useRef('');
  const tracking = useRef(false);
  const scrollGesture = Gesture.Native();
  const drag = useSharedValue<DragState>(NO_DRAG);

  useFocusEffect(
    useCallback(() => {
      void listExercises(db).then(setExercises);
    }, [db]),
  );

  const persistDraft = useCallback(async () => {
    const current = useUiStore.getState().editor;
    if (!current || !tracking.current) return;
    const json = JSON.stringify(current);
    if (json === baseline.current) {
      await clearDraft(db, draftKey);
      return;
    }
    await saveDraft(db, { routineId: draftKey, draftJson: json, updatedAt: new Date().toISOString() });
  }, [db, draftKey]);

  useEffect(() => {
    let active = true;
    void (async () => {
      const stored = routeId ? await getRoutineWithItems(db, routeId) : null;
      if (routeId && !stored) {
        Alert.alert('Rutina no encontrada', undefined, [{ text: 'Aceptar', onPress: () => router.back() }]);
        return;
      }
      const initial: EditorRoutine = stored
        ? cloneRoutineToEditor(stored)
        : createDefaultEditorRoutine(`rutina-${Date.now()}`);
      const draft = await getDraft(db, draftKey);
      const recovered = draft ? parseDraft(draft.draftJson) : null;
      let next = initial;
      if (recovered) {
        if (await askToRecover()) next = recovered;
        else await clearDraft(db, draftKey);
      }
      if (!active) return;
      baseline.current = JSON.stringify(initial);
      tracking.current = true;
      setEditor(next);
      setReady(true);
    })().catch((error) => {
      console.warn('No se pudo abrir el editor', error);
      if (active) {
        Alert.alert('No se pudo abrir la rutina', undefined, [{ text: 'Aceptar', onPress: () => router.back() }]);
      }
    });
    return () => {
      active = false;
      void persistDraft();
      tracking.current = false;
      setEditor(null);
    };
  }, [db, draftKey, persistDraft, routeId, router, setEditor]);

  useEffect(() => {
    if (!ready || !editor) return;
    const timer = setTimeout(() => void persistDraft(), layout.draftDebounceMs);
    return () => clearTimeout(timer);
  }, [editor, persistDraft, ready]);

  const cancel = async () => {
    const discard = async () => {
      tracking.current = false;
      await clearDraft(db, draftKey);
      router.back();
    };
    if (!editor || JSON.stringify(editor) === baseline.current) {
      await discard();
      return;
    }
    Alert.alert('¿Descartar los cambios?', 'Los cambios de esta rutina no se guardarán.', [
      { text: 'Seguir editando', style: 'cancel' },
      { text: 'Descartar', style: 'destructive', onPress: () => void discard() },
    ]);
  };

  const save = async () => {
    if (!editor) return;
    const errors = validateEditorRoutine(editor);
    if (errors.length > 0) {
      Alert.alert('Revisa la rutina', errors.join('\n'));
      return;
    }
    tracking.current = false;
    try {
      await upsertRoutine(
        db,
        {
          id: editor.id,
          name: editor.name.trim(),
          color: editor.color,
          imageUri: editor.imageUri,
          iconKey: editor.iconKey,
          category: editor.category,
          workSec: editor.workSec,
          restSec: editor.restSec,
          rounds: editor.rounds,
          restBetweenRoundsSec: editor.restBetweenRoundsSec,
          favorite: editor.favorite,
          musicService: null,
          musicPlaylist: null,
          lastStartedAt: null,
        },
        toItemInputs(editor.items),
      );
    } catch {
      tracking.current = true;
      Alert.alert('No se pudo guardar', 'Vuelve a intentarlo.');
      return;
    }
    await clearDraft(db, draftKey);
    router.back();
  };

  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
  const durationSec = editor ? computeRoutineDurationSec(editor) : 0;
  const addExercises = () => router.push('/seleccion-ejercicios');

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={['top']}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingHorizontal: layout.screenPadding,
          paddingTop: layout.contentTop,
        }}
      >
        <Pressable
          onPress={() => void cancel()}
          accessibilityRole="button"
          style={{ minHeight: geometry.touchMin, justifyContent: 'center' }}
        >
          <Text style={[fontStyle(fontSize.base), { color: colors.ink }]}>Cancelar</Text>
        </Pressable>
        <Pressable
          onPress={() => void save()}
          accessibilityRole="button"
          style={{
            minHeight: geometry.touchMin,
            paddingHorizontal: spacing[20],
            borderRadius: radii.pill,
            backgroundColor: colors.ink,
            justifyContent: 'center',
          }}
        >
          <Text style={[fontStyle(fontSize.base, 700), { color: colors.surface }]}>Guardar</Text>
        </Pressable>
      </View>

      <GestureDetector gesture={scrollGesture}>
      <ScrollView
        style={{ flex: 1 }}
        scrollEnabled={!dragging}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{
          paddingHorizontal: layout.screenPadding,
          paddingTop: spacing[8],
          paddingBottom: spacing[20],
          gap: spacing[14],
        }}
      >
        {editor && (
          <>
            <View>
              <Text style={[fontStyle(fontSize.sm), { color: colors.inkSoft }]}>Nombre de la rutina</Text>
              <TextInput
                value={editor.name}
                onChangeText={(name) => patchEditor({ name })}
                placeholder="Ej. Cuerpo completo"
                placeholderTextColor={colors.inkSoft}
                accessibilityLabel="Nombre de la rutina"
                style={[
                  fontStyle(layout.editorNameFontSize, 700),
                  {
                    color: colors.ink,
                    borderBottomWidth: stroke.input,
                    borderBottomColor: colors.ink,
                    paddingTop: spacing[6],
                    paddingBottom: spacing[8],
                  },
                ]}
              />
              <Pressable
                onPress={() => setShowStyle((value) => !value)}
                accessibilityRole="button"
                accessibilityState={{ expanded: showStyle }}
                style={{
                  minHeight: geometry.touchMin,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Text style={[fontStyle(fontSize.sm), { color: colors.inkSoft }]}>
                  Apariencia · {editor.category ?? 'Sin categoría'}
                </Text>
                <Text style={[fontStyle(fontSize.sm, 700), { color: colors.ink }]}>
                  {showStyle ? 'Ocultar' : 'Cambiar'}
                </Text>
              </Pressable>
              {showStyle && (
                <View style={{ gap: spacing[8] }}>
                  <View style={{ flexDirection: 'row', gap: spacing[8] }}>
                    {ROUTINE_SWATCHES.map((key, index) => {
                      const active = thumbnailColorKey(editor.color) === key;
                      return (
                        <Pressable
                          key={key}
                          onPress={() => patchEditor({ color: palette[key] })}
                          accessibilityRole="button"
                          accessibilityLabel={`Color ${index + 1} de ${ROUTINE_SWATCHES.length}`}
                          accessibilityState={{ selected: active }}
                          style={{
                            width: geometry.touchMin,
                            height: geometry.touchMin,
                            borderRadius: radii.md,
                            backgroundColor: palette[key],
                            borderWidth: active ? stroke.focus : stroke.divider,
                            borderColor: active ? colors.ink : colors.border,
                          }}
                        />
                      );
                    })}
                  </View>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing[6] }}>
                    {ICON_KEYS.map((key) => (
                      <Pressable
                        key={key}
                        onPress={() => patchEditor({ iconKey: key })}
                        accessibilityRole="button"
                        accessibilityLabel={`Ilustración ${key.replace('-', ' ')}`}
                        accessibilityState={{ selected: editor.iconKey === key }}
                        style={{
                          borderRadius: radii.field,
                          borderWidth: stroke.focus,
                          borderColor: editor.iconKey === key ? colors.ink : 'transparent',
                        }}
                      >
                        <ExerciseVisual
                          imageUri={null}
                          illustrationKey={key}
                          backgroundKey={thumbnailColorKey(editor.color)}
                          size={layout.editorIconPreview}
                          radius="lg"
                        />
                      </Pressable>
                    ))}
                  </ScrollView>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing[6] }}>
                    {CATEGORY_OPTIONS.map((category) => {
                      const active = editor.category === category;
                      return (
                        <Pressable
                          key={category ?? 'none'}
                          onPress={() => patchEditor({ category })}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                          style={{
                            minHeight: layout.chipHeight,
                            paddingHorizontal: spacing[14],
                            borderRadius: radii.pill,
                            backgroundColor: active ? colors.ink : colors.borderSoft,
                            justifyContent: 'center',
                          }}
                        >
                          <Text style={[fontStyle(fontSize.sm, 600), { color: active ? colors.surface : colors.ink }]}>
                            {category ?? 'Sin categoría'}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>
              )}
            </View>

            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: radii.card,
                paddingLeft: spacing[18],
                paddingRight: spacing[8],
                paddingVertical: spacing[6],
              }}
            >
              <StepperRow
                label="Trabajo"
                displayValue={formatDuration(editor.workSec)}
                onDecrease={() => patchEditor({ workSec: stepTo(editor.workSec, -1, WORK_LIMITS) })}
                onIncrease={() => patchEditor({ workSec: stepTo(editor.workSec, 1, WORK_LIMITS) })}
              />
              <StepperRow
                label="Descanso"
                displayValue={formatDuration(editor.restSec)}
                onDecrease={() => patchEditor({ restSec: stepTo(editor.restSec, -1, REST_LIMITS) })}
                onIncrease={() => patchEditor({ restSec: stepTo(editor.restSec, 1, REST_LIMITS) })}
              />
              <StepperRow
                label="Vueltas"
                displayValue={`${editor.rounds}`}
                onDecrease={() => patchEditor({ rounds: stepTo(editor.rounds, -1, ROUNDS_LIMITS) })}
                onIncrease={() => patchEditor({ rounds: stepTo(editor.rounds, 1, ROUNDS_LIMITS) })}
              />
              <StepperRow
                label="Descanso entre vueltas"
                displayValue={formatDuration(editor.restBetweenRoundsSec)}
                onDecrease={() =>
                  patchEditor({
                    restBetweenRoundsSec: stepTo(editor.restBetweenRoundsSec, -1, ROUND_REST_LIMITS),
                  })
                }
                onIncrease={() =>
                  patchEditor({
                    restBetweenRoundsSec: stepTo(editor.restBetweenRoundsSec, 1, ROUND_REST_LIMITS),
                  })
                }
              />
            </View>

            <View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={[fontStyle(fontSize.xl, 700), { color: colors.ink }]}>Ejercicios</Text>
                <Pressable
                  onPress={addExercises}
                  accessibilityRole="button"
                  accessibilityLabel="Agregar ejercicios"
                  style={{ minHeight: geometry.touchMin, justifyContent: 'center', paddingLeft: spacing[16] }}
                >
                  <Text style={[fontStyle(fontSize.base, 700), { color: colors.ink }]}>Agregar</Text>
                </Pressable>
              </View>

              {editor.items.map((item, index) => (
                <EditorItemRow
                  key={item.key}
                  scrollGesture={scrollGesture}
                  item={item}
                  index={index}
                  count={editor.items.length}
                  exercise={byId.get(item.exerciseId)}
                  workSec={editor.workSec}
                  restSec={editor.restSec}
                  expanded={expandedItem === item.key}
                  onToggleExpand={() => setExpandedItem((current) => (current === item.key ? null : item.key))}
                  onDragStart={() => {
                    setExpandedItem(null);
                    setDragging(true);
                  }}
                  onDragEnd={() => setDragging(false)}
                  onMove={moveEditorItem}
                  onPatch={(patch) => useUiStore.getState().patchEditorItem(item.key, patch)}
                  onDuplicate={() => useUiStore.getState().duplicateEditorItem(item.key)}
                  onRemove={() => useUiStore.getState().removeEditorItem(item.key)}
                  drag={drag}
                />
              ))}

              {editor.items.length === 0 && (
                <Pressable
                  onPress={addExercises}
                  accessibilityRole="button"
                  style={{
                    minHeight: geometry.buttonHeight,
                    borderRadius: radii.cta,
                    backgroundColor: colors.surface,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={[fontStyle(fontSize.base, 600), { color: colors.ink }]}>
                    Añade ejercicios a tu rutina
                  </Text>
                </Pressable>
              )}
            </View>
          </>
        )}
      </ScrollView>
      </GestureDetector>

      <SafeAreaView edges={['bottom']} style={{ backgroundColor: colors.brand }}>
        <View
          accessible
          style={{
            paddingHorizontal: layout.screenPadding,
            paddingVertical: spacing[14],
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Text style={[fontStyle(fontSize.base), { color: colors.onBrandMuted }]}>Duración total</Text>
          <Text style={[fontStyle(fontSize.stat, 700), tabular, { color: colors.onBrand }]}>
            {formatDuration(durationSec)}
          </Text>
        </View>
      </SafeAreaView>
    </SafeAreaView>
  );
}

function EditorItemRow({
  scrollGesture,
  item,
  index,
  count,
  exercise,
  workSec,
  restSec,
  expanded,
  onToggleExpand,
  onDragStart,
  onDragEnd,
  onMove,
  onPatch,
  onDuplicate,
  onRemove,
  drag,
}: {
  drag: SharedValue<DragState>;
  scrollGesture: ReturnType<typeof Gesture.Native>;
  item: EditorItem;
  index: number;
  count: number;
  exercise: Exercise | undefined;
  workSec: number;
  restSec: number;
  expanded: boolean;
  onToggleExpand: () => void;
  onDragStart: () => void;
  onDragEnd: () => void;
  onMove: (from: number, to: number) => void;
  onPatch: (patch: Partial<EditorItem>) => void;
  onDuplicate: () => void;
  onRemove: () => void;
}) {
  const { colors, reducedMotion } = useTheme();
  const dragY = useSharedValue(0);
  const lifted = useSharedValue(0);
  const swipeX = useSharedValue(0);
  const [revealed, setRevealed] = useState(false);
  const [rowHeight, setRowHeight] = useState<number>(layout.editorRowHeight);
  const name = exercise?.name ?? 'Ejercicio';
  const itemWork = item.workSecOverride ?? workSec;
  const itemRest = item.restSecOverride ?? restSec;

  const moveTo = (translationY: number) => {
    const target = dragTargetIndex(index, translationY, rowHeight, count);
    if (target !== index) {
      onMove(index, target);
      AccessibilityInfo.announceForAccessibility(`${name}, posición ${target + 1} de ${count}`);
    }
  };

  const hover = (translationY: number) => {
    const to = dragTargetIndex(index, translationY, rowHeight, count);
    if (to === drag.value.to && drag.value.from === index) return;
    if (drag.value.from === index) void Haptics.selectionAsync();
    drag.value = { from: index, to, height: rowHeight };
  };

  const drop = (translationY: number) => {
    drag.value = NO_DRAG;
    moveTo(translationY);
  };

  const closeSwipe = () => {
    setRevealed(false);
    swipeX.value = withSpring(0);
  };

  const dragGesture = Gesture.Pan()
    .blocksExternalGesture(scrollGesture)
    .onStart(() => {
      lifted.value = 1;
      runOnJS(onDragStart)();
      runOnJS(hover)(0);
    })
    .onUpdate((event) => {
      dragY.value = event.translationY;
      runOnJS(hover)(event.translationY);
    })
    .onEnd((event) => {
      runOnJS(drop)(event.translationY);
    })
    .onFinalize(() => {
      lifted.value = 0;
      dragY.value = 0;
      drag.value = NO_DRAG;
      runOnJS(onDragEnd)();
    });

  const swipeGesture = Gesture.Pan()
    .activeOffsetX([-layout.dragActivation, layout.dragActivation])
    .failOffsetY([-layout.dragActivation, layout.dragActivation])
    .onUpdate((event) => {
      const start = revealed ? -layout.editorSwipeActionWidth : 0;
      swipeX.value = Math.max(-layout.editorSwipeActionWidth, Math.min(0, start + event.translationX));
    })
    .onEnd((event) => {
      const shouldReveal = revealed
        ? event.translationX < layout.editorSwipeThreshold
        : event.translationX < -layout.editorSwipeThreshold;
      swipeX.value = withSpring(shouldReveal ? -layout.editorSwipeActionWidth : 0);
      runOnJS(setRevealed)(shouldReveal);
    });

  const dragStyle = useAnimatedStyle(() => {
    const { from, to, height } = drag.value;
    if (from === index) {
      return {
        zIndex: 1,
        transform: [{ translateY: dragY.value }, { scale: reducedMotion ? 1 : layout.liftedScale }],
      };
    }
    let shift = 0;
    if (from >= 0 && index > from && index <= to) shift = -height;
    if (from >= 0 && index < from && index >= to) shift = height;
    return {
      zIndex: lifted.value,
      transform: [
        { translateY: from < 0 || reducedMotion ? shift : withTiming(shift, { duration: motion.fast }) },
        { scale: 1 },
      ],
    };
  });
  const swipeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: swipeX.value }] }));

  return (
    <Animated.View style={dragStyle}>
      <View
        onLayout={(event) => {
          if (!expanded) setRowHeight(event.nativeEvent.layout.height);
        }}
        style={{ borderTopWidth: stroke.divider, borderTopColor: colors.border, overflow: 'hidden' }}
      >
        <View>
          <View
            accessibilityElementsHidden={!revealed}
            importantForAccessibility={revealed ? 'auto' : 'no-hide-descendants'}
            style={{
              position: 'absolute',
              right: 0,
              top: 0,
              bottom: 0,
              width: layout.editorSwipeActionWidth,
              flexDirection: 'row',
            }}
          >
            <Pressable
              onPress={() => {
                closeSwipe();
                onDuplicate();
              }}
              accessibilityRole="button"
              accessibilityLabel={`Duplicar ${name}`}
              style={{ flex: 1, backgroundColor: colors.sky, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={[fontStyle(fontSize.xs, 700), { color: colors.onAccent }]}>Duplicar</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                closeSwipe();
                onRemove();
              }}
              accessibilityRole="button"
              accessibilityLabel={`Quitar ${name}`}
              style={{ flex: 1, backgroundColor: colors.amber, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={[fontStyle(fontSize.xs, 700), { color: colors.onAccent }]}>Quitar</Text>
            </Pressable>
          </View>
          <GestureDetector gesture={swipeGesture}>
            <Animated.View
              style={[
                swipeStyle,
                {
                  minHeight: layout.editorRowHeight,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing[12],
                  backgroundColor: colors.canvas,
                },
              ]}
            >
              <GestureDetector gesture={dragGesture}>
                <View
                  accessible
                  accessibilityRole="adjustable"
                  accessibilityLabel={`Reordenar ${name}, posición ${index + 1} de ${count}`}
                  accessibilityActions={[
                    { name: 'increment', label: 'Subir' },
                    { name: 'decrement', label: 'Bajar' },
                  ]}
                  onAccessibilityAction={(event) => {
                    const direction = event.nativeEvent.actionName === 'increment' ? -1 : 1;
                    moveTo(direction * rowHeight);
                  }}
                  style={{
                    width: geometry.touchMin,
                    height: layout.editorRowHeight,
                    marginRight: -spacing[10],
                    justifyContent: 'center',
                  }}
                >
                  <DragIcon color={colors.inkSoft} />
                </View>
              </GestureDetector>
              <ExerciseVisual
                imageUri={exercise?.imageUri ?? null}
                illustrationKey={exercise?.illustrationKey ?? 'sentadilla'}
                backgroundKey="amberMid"
                size={layout.editorRowThumb}
                radius="md"
              />
              <Pressable
                onPress={onToggleExpand}
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                accessibilityLabel={`${name}, trabajo ${formatDuration(itemWork)}, descanso ${formatDuration(itemRest)}`}
                style={{
                  flex: 1,
                  minHeight: geometry.touchMin,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing[12],
                }}
              >
                <Text style={[fontStyle(fontSize.base, 600), { flex: 1, color: colors.ink }]} numberOfLines={2}>
                  {name}
                </Text>
                <Text style={[fontStyle(fontSize.md), tabular, { color: colors.inkSoft }]}>
                  {formatDuration(itemWork)}
                </Text>
              </Pressable>
            </Animated.View>
          </GestureDetector>
        </View>
        {expanded && (
          <View style={{ paddingBottom: spacing[10] }}>
            <StepperRow
              label="Trabajo de este ejercicio"
              displayValue={formatDuration(itemWork)}
              onDecrease={() => onPatch({ workSecOverride: stepTo(itemWork, -1, WORK_LIMITS) })}
              onIncrease={() => onPatch({ workSecOverride: stepTo(itemWork, 1, WORK_LIMITS) })}
            />
            <StepperRow
              label="Descanso de este ejercicio"
              displayValue={formatDuration(itemRest)}
              onDecrease={() => onPatch({ restSecOverride: stepTo(itemRest, -1, REST_LIMITS) })}
              onIncrease={() => onPatch({ restSecOverride: stepTo(itemRest, 1, REST_LIMITS) })}
            />
            <View style={{ flexDirection: 'row', gap: spacing[8] }}>
              <Pressable
                onPress={onDuplicate}
                accessibilityRole="button"
                style={{
                  flex: 1,
                  minHeight: geometry.touchMin,
                  borderRadius: radii.pill,
                  backgroundColor: colors.borderSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={[fontStyle(fontSize.sm, 600), { color: colors.ink }]}>Duplicar</Text>
              </Pressable>
              <Pressable
                onPress={onRemove}
                accessibilityRole="button"
                style={{
                  flex: 1,
                  minHeight: geometry.touchMin,
                  borderRadius: radii.pill,
                  backgroundColor: colors.amberSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={[fontStyle(fontSize.sm, 600), { color: colors.ink }]}>Quitar</Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </Animated.View>
  );
}
