import { Stack } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PaperProvider } from 'react-native-paper';
import { colors } from '../constants/theme';
import { useEffect } from 'react';
import { pushNotificationService } from '../services/pushNotifications';

const queryClient = new QueryClient();

const theme = {
  colors: {
    primary: colors.primary,
    accent: colors.accent,
    background: colors.background,
    surface: colors.white,
    error: colors.error,
    text: colors.black,
    onSurface: colors.black,
    disabled: colors.gray,
    placeholder: colors.gray,
    backdrop: 'rgba(0, 0, 0, 0.5)',
    notification: colors.teal,
  },
};

export default function RootLayout() {
  useEffect(() => {
    // Initialize push notifications
    pushNotificationService.registerForPushNotifications();
    pushNotificationService.scheduleDailyCheckInReminder();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <PaperProvider theme={theme}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)/login" />
          <Stack.Screen name="(auth)/signup" />
          <Stack.Screen name="(tabs)" />
        </Stack>
      </PaperProvider>
    </QueryClientProvider>
  );
}