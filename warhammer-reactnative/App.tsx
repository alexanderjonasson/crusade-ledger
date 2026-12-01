import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { ArmyProvider } from "./src/context/ArmyContext";
import FactionsScreen from "./src/screens/FactionsScreen";
import UnitsScreen from "./src/screens/UnitsScreen";
import UnitDetailsScreen from "./src/screens/UnitDetailsScreen";
import ArmyScreen from "./src/screens/ArmyScreen";
import type { RootStackParamList } from "./src/types";

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  return (
    <SafeAreaProvider>
      <ArmyProvider>
        <SafeAreaView
          style={{ flex: 1, backgroundColor: "#0f1012" }}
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
