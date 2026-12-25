import '@expo/metro-runtime';
import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';

// Skia draws through CanvasKit in the browser, and it must be there before any screen is loaded.
void LoadSkiaWeb({ locateFile: (file: string) => `/${file}` }).then(() => import('expo-router/entry'));
