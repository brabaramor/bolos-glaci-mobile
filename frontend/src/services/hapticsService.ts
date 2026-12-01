import { Haptics } from '@capacitor/haptics';

export async function vibrateOnSuccess(): Promise<void> {
  try {
    await Haptics.vibrate({ duration: 500 });
  } catch {
    // sem suporte a vibração, nada acontece.
  }
}