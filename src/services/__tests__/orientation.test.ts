import { beforeEach, describe, expect, it, vi } from 'vitest';

import { lockLandscape } from '@/src/services/orientation';

const native = vi.hoisted(() => ({
  lockAsync: vi.fn(),
  unlockAsync: vi.fn(),
}));

vi.mock('expo-screen-orientation', () => ({
  ...native,
  OrientationLock: { PORTRAIT_UP: 'portrait', LANDSCAPE: 'landscape' },
}));

describe('orientación del reproductor', () => {
  beforeEach(() => {
    native.lockAsync.mockReset().mockResolvedValue(undefined);
    native.unlockAsync.mockReset().mockResolvedValue(undefined);
  });

  it('al salir deja la app bloqueada en vertical', async () => {
    lockLandscape()();
    await new Promise((resolve) => setTimeout(resolve));

    expect(native.lockAsync.mock.calls).toEqual([['landscape'], ['portrait']]);
    expect(native.unlockAsync).not.toHaveBeenCalled();
  });

  it('vuelve a vertical aunque falle el bloqueo horizontal', async () => {
    native.lockAsync.mockRejectedValueOnce(new Error('rechazado'));

    lockLandscape()();
    await new Promise((resolve) => setTimeout(resolve));

    expect(native.lockAsync).toHaveBeenLastCalledWith('portrait');
  });
});
