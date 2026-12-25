import * as Clipboard from 'expo-clipboard';
import { Platform, Share } from 'react-native';
import { toast } from '@/ui/toast';

/** The phone's share sheet; a browser without one gets a copy. */
export async function shareLink(url: string, copied: string): Promise<void> {
  try { if (Platform.OS === 'web' && !('share' in navigator)) throw new Error('none'); await Share.share(Platform.OS === 'ios' ? { url } : { message: url }); } catch (e) { if ((e as Error).name === 'AbortError') return; await Clipboard.setStringAsync(url); toast(copied); }
}
export async function copyText(text: string, copied: string): Promise<void> { await Clipboard.setStringAsync(text); toast(copied); }
export async function shareText(message: string, copied: string): Promise<void> { try { if (Platform.OS === 'web') throw new Error('none'); await Share.share({ message }); } catch { await copyText(message, copied); } }
