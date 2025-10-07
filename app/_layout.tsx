import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { I18nManager } from "react-native";
import { StoreProvider } from "@/contexts/StoreContext";

SplashScreen.preventAutoHideAsync();

I18nManager.allowRTL(true);
I18nManager.forceRTL(true);

const queryClient = new QueryClient();

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerBackTitle: "رجوع" }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen 
        name="admin/login" 
        options={{ 
          title: "تسجيل دخول الإدارة",
          presentation: "modal" 
        }} 
      />
      <Stack.Screen 
        name="admin/dashboard" 
        options={{ 
          title: "لوحة التحكم",
          headerShown: false
        }} 
      />
      <Stack.Screen 
        name="product/[id]" 
        options={{ 
          title: "تفاصيل المنتج",
          headerShown: true
        }} 
      />
      <Stack.Screen 
        name="checkout" 
        options={{ 
          title: "إتمام الطلب",
          presentation: "modal"
        }} 
      />
    </Stack>
  );
}

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <StoreProvider>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <RootLayoutNav />
        </GestureHandlerRootView>
      </StoreProvider>
    </QueryClientProvider>
  );
}
