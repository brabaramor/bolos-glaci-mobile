import { Share } from '@capacitor/share';

export async function shareText(title: string, text: string): Promise<void> {
  try {
    await Share.share({ title, text });
  } catch {
    // sem suporte a compartilhamento, nada acontece.
  }
}