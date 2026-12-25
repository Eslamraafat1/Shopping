import '@expo/metro-runtime';
// Installs the loader for the lazy bundles below; without it a production web build cannot fetch them.
import 'expo';
import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';

// Skia draws through CanvasKit in the browser, and it must be there before any screen is loaded.
void LoadSkiaWeb({ locateFile: (file: string) => `/${file}` }).then(() => import('expo-router/entry'));
