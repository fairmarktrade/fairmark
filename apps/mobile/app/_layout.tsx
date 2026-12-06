import { useFonts } from 'expo-font'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import 'react-native-reanimated'
import { AppProviders } from '@/components/app-providers'
import { colors, fonts } from '@/constants/theme'

void SplashScreen.preventAutoHideAsync().catch(() => {})
SplashScreen.setOptions({ duration: 320, fade: true })

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    [fonts.display]: require('../assets/fonts/SpaceGrotesk-Bold.ttf'),
    [fonts.displayMed]: require('../assets/fonts/SpaceGrotesk-Medium.ttf'),
    [fonts.sans]: require('../assets/fonts/PlusJakartaSans-Regular.ttf'),
    [fonts.sansMed]: require('../assets/fonts/PlusJakartaSans-Medium.ttf'),
    [fonts.sansSemi]: require('../assets/fonts/PlusJakartaSans-SemiBold.ttf'),
    [fonts.sansBold]: require('../assets/fonts/PlusJakartaSans-Bold.ttf'),
    [fonts.mono]: require('../assets/fonts/JetBrainsMono-Medium.ttf'),
    [fonts.monoBold]: require('../assets/fonts/JetBrainsMono-Bold.ttf'),
  })

  useEffect(() => {
    if (!fontsLoaded && !fontError) return
    const timer = setTimeout(() => {
      void SplashScreen.hideAsync().catch(() => {})
    }, 550)
    return () => clearTimeout(timer)
  }, [fontsLoaded, fontError])

  if (!fontsLoaded && !fontError) return null

  return (
    <AppProviders>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          headerTitleStyle: { fontFamily: fonts.display, fontSize: 16 },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen
          name="rwa/[id]"
          options={{
            title: 'FairMark Route',
            headerBackTitle: 'Back',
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
