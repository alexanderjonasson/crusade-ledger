import React from "react";
import { View } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { useFonts, Cinzel_700Bold, Cinzel_900Black } from "@expo-google-fonts/cinzel";
import { ArmyProvider } from "./src/context/ArmyContext";
import { AuthProvider } from "./src/auth/AuthContext";
import FactionsScreen from "./src/screens/FactionsScreen";
import UnitsScreen from "./src/screens/UnitsScreen";
import UnitDetailsScreen from "./src/screens/UnitDetailsScreen";
import ArmyScreen from "./src/screens/ArmyScreen";
import AccountScreen from "./src/screens/AccountScreen";
import type { RootStackParamList } from "./src/types";

const Stack = createNativeStackNavigator<RootStackParamList>();
const BACKGROUND = "#0f1012";
const APP_TITLE = "Warhammer 40K Army Builder";

export default function App() {
  const [fontsLoaded, fontError] = useFonts({ Cinzel_700Bold, Cinzel_900Black });

  // Wait for the heading font so titles don't jump between two fonts.
  // If loading fails the app still starts with the system font.
  if (!fontsLoaded && !fontError) {
    return <View style={{ flex: 1, backgroundColor: BACKGROUND }} />;
  }

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <ArmyProvider>
          <SafeAreaView
            style={{ flex: 1, backgroundColor: BACKGROUND }}
            edges={["top", "left", "right"]}>
            <NavigationContainer
              documentTitle={{
                // Browser tab title, e.g. "Tyranids · Army Builder"
                formatter: (options, route) =>
                  route?.name === "Factions" || !options?.title
                    ? APP_TITLE
                    : `${options.title} · Army Builder`,
              }}>
              <Stack.Navigator screenOptions={{ headerShown: false }}>
                <Stack.Screen name="Factions" component={FactionsScreen} />
                <Stack.Screen
                  name="Units"
                  component={UnitsScreen}
                  options={({ route }) => ({ title: route.params?.faction ?? "All Units" })}
                />
                <Stack.Screen
                  name="UnitDetails"
                  component={UnitDetailsScreen}
                  options={({ route }) => ({ title: route.params.name })}
                />
                <Stack.Screen name="Army" component={ArmyScreen} options={{ title: "Your Army" }} />
                <Stack.Screen name="Account" component={AccountScreen} options={{ title: "My Armies" }} />
              </Stack.Navigator>
            </NavigationContainer>
          </SafeAreaView>
        </ArmyProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
