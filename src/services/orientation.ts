import * as ScreenOrientation from 'expo-screen-orientation';

export function lockPortrait() {
  return ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
}

export function lockLandscape() {
  ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE).catch(() => {});
  // unlockAsync aquí re-aplica la orientación horizontal mientras iOS aún no ha girado.
  return () => void lockPortrait();
}
