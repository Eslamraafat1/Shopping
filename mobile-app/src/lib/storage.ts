import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/** The session lives in the Keychain or Keystore. A browser keeps it in its own cookie, so nothing is stored there. */
const none = { getItem: () => null, setItem: () => undefined, getItemAsync: async () => null, setItemAsync: async () => undefined, deleteItemAsync: async () => undefined };
export const secure = Platform.OS === 'web' ? none : SecureStore;
