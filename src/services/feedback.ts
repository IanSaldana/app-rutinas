import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import type { AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';

import type { Feedback, SoundName } from '@/src/domain/player/feedback';
import { motion } from '@/src/theme/tokens';

const SOURCES: Record<SoundName, number> = {
  countdown: require('../../assets/sounds/countdown.wav'),
  start: require('../../assets/sounds/start.wav'),
  warning: require('../../assets/sounds/warning.wav'),
  rest: require('../../assets/sounds/rest.wav'),
  finish: require('../../assets/sounds/finish.wav'),
  switch: require('../../assets/sounds/switch.wav'),
  sideSwitch: require('../../assets/sounds/side-switch.wav'),
};

const light = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
const medium = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
const heavy = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
const success = () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
const warning = () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);

const HAPTICS: Record<SoundName, (() => Promise<void>)[]> = {
  countdown: [light],
  start: [heavy],
  switch: [heavy, heavy],
  rest: [success],
  warning: [warning],
  sideSwitch: [medium, medium, medium],
  finish: [success, heavy, success],
};

const players = new Map<SoundName, AudioPlayer>();

function playerFor(name: SoundName): AudioPlayer {
  let player = players.get(name);
  if (!player) {
    player = createAudioPlayer(SOURCES[name]);
    players.set(name, player);
  }
  return player;
}

export async function prepareFeedback(): Promise<void> {
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: 'duckOthers',
      shouldPlayInBackground: false,
    });
    (Object.keys(SOURCES) as SoundName[]).forEach(playerFor);
  } catch (error) {
    console.warn('No se pudo preparar el audio', error);
  }
}

async function playSound(name: SoundName) {
  const player = playerFor(name);
  if (player.currentTime > 0) await player.seekTo(0);
  player.play();
}

function vibrate(name: SoundName) {
  HAPTICS[name].forEach((pulse, index) => {
    setTimeout(() => void pulse().catch(() => {}), index * motion.hapticGap);
  });
}

export function emitFeedback({ sound, haptic, speech }: Feedback): void {
  if (sound) playSound(sound).catch((error: unknown) => console.warn('Aviso sin sonido', error));
  if (haptic) vibrate(haptic);
  if (speech) {
    void Speech.stop().then(() =>
      Speech.speak(speech, { language: 'es-ES', useApplicationAudioSession: false }),
    );
  }
}

export function stopSpeech(): void {
  void Speech.stop();
}
