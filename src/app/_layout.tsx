import '../../global.css';

import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { SideMenuHost } from '@/components/side-menu';

import { useDatabaseReady } from '@/db/use-database-ready';
import { useTheme } from '@/theme/theme';

export { ErrorBoundary } from 'expo-router';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const theme = useTheme();
  const databaseReady = useDatabaseReady();
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  // A missing font is cosmetic, so it should not keep the app from opening.
  const ready = databaseReady && (fontsLoaded || fontError !== null);

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(theme.colors.bg);
  }, [theme]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {/* NativeWind's theme variables only work on its own wrapped View. */}
      <View style={[{ flex: 1, backgroundColor: theme.colors.bg }, theme.vars]}>
        <StatusBar style={theme.isDark ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: theme.colors.bg },
          }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="add" options={{ presentation: 'modal' }} />
          <Stack.Screen name="transaction/[id]" options={{ presentation: 'modal' }} />
          <Stack.Screen name="budget/edit" options={{ presentation: 'modal' }} />
          <Stack.Screen name="loan/edit" options={{ presentation: 'modal' }} />
          <Stack.Screen name="goal/edit" options={{ presentation: 'modal' }} />
          <Stack.Screen name="favorites" options={{ presentation: 'modal' }} />
        </Stack>
        <SideMenuHost />
      </View>
    </GestureHandlerRootView>
  );
}
