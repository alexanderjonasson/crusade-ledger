import React from "react";
import { View } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { useFonts, Cinzel_700Bold, Cinzel_900Black } from "@expo-google-fonts/cinzel";
import { ArmyProvider } from "./src/context/ArmyContext";
import FactionsScreen from "./src/screens/FactionsScreen";
import UnitsScreen from "./src/screens/UnitsScreen";
import UnitDetailsScreen from "./src/screens/UnitDetailsScreen";
import ArmyScreen from "./src/screens/ArmyScreen";
import type { RootStackParamList } from "./src/types";

const Stack = createNativeStackNavigator<RootStackParamList>();
const BACKGROUND = "#0f1012";

export default function App() {
  const [fontsLoaded, fontError] = useFonts({ Cinzel_700Bold, Cinzel_900Black });

  // Wait for the heading font so titles don't jump between two fonts.
  // If loading fails the app still starts with the system font.
  if (!fontsLoaded && !fontError) {
    return <View style={{ flex: 1, backgroundColor: BACKGROUND }} />;
  }

  return (
    <SafeAreaProvider>
      <ArmyProvider>
        <SafeAreaView
          style={{ flex: 1, backgroundColor: BACKGROUND }}
          edges={["top", "left", "right"]}>
          <NavigationContainer>
            <Stack.Navigator screenOptions={{ headerShown: false }}>
              <Stack.Screen name="Factions" component={FactionsScreen} />
              <Stack.Screen name="Units" component={UnitsScreen} />
              <Stack.Screen name="UnitDetails" component={UnitDetailsScreen} />
              <Stack.Screen name="Army" component={ArmyScreen} />
            </Stack.Navigator>
          </NavigationContainer>
        </SafeAreaView>
      </ArmyProvider>
    </SafeAreaProvider>
  );
}
