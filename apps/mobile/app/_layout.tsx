import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import 'react-native-reanimated'
import { AppProviders } from '@/components/app-providers'
import { colors } from '@/constants/theme'

export default function RootLayout() {
  return (
    <AppProviders>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen
          name="rwa/[id]"
          options={{
            title: 'FairMark Route',
            headerBackTitle: 'Markets',
          }}
        />
        <Stack.Screen
          name="resolve"
          options={{
            title: 'Resolving Shared Ticker',
            presentation: 'modal',
          }}
        />
      </Stack>
      <StatusBar style="light" />
    </AppProviders>
  )
}
