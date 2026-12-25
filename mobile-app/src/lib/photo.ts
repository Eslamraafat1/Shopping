import { File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Platform } from 'react-native';

/** Shrinks a photo on the phone. The copy stays in the app's own folder until it has been sent. */
export async function preparePhoto(uri: string, max = 1400): Promise<string> {
  const c = ImageManipulator.manipulate(uri), first = await c.renderAsync();
  const small = Math.max(first.width, first.height) > max ? await ImageManipulator.manipulate(uri).resize(first.width > first.height ? { width: max } : { height: max }).renderAsync() : first;
  const out = await small.saveAsync({ format: SaveFormat.JPEG, compress: 0.72, base64: Platform.OS === 'web' });
  if (Platform.OS === 'web') return `data:image/jpeg;base64,${out.base64 ?? ''}`;
  const kept = new File(Paths.document, `photo-${Date.now()}.jpg`);
  await new File(out.uri).move(kept);
  return kept.uri;
}
export async function photoBase64(uri: string): Promise<string> { return uri.startsWith('data:') ? uri.slice(uri.indexOf(',') + 1) : new File(uri).base64(); }
export function discardPhoto(uri: string | undefined): void {
  if (!uri || uri.startsWith('data:')) return;
  try { new File(uri).delete(); } catch { /* already gone */ }
}
