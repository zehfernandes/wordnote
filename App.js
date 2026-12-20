import React, { useEffect, useState, useRef, useCallback } from "react";
import { Appearance, AppState } from "react-native";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import * as SystemUI from "expo-system-ui";
import i18n from "./lib/i18n";

import {
  NavigationContainer,
  DarkTheme,
  DefaultTheme,
} from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import {
  firstLaunch,
  getAllData,
  getSettings,
  updateSettings,
  clearData,
} from "./lib/appDB.js";
import { DatabaseInit } from "./lib/dictDB.js";
import { onCloudChange, sync, syncAndRefresh } from "./lib/sync";

import Editor from "./pages/Editor";
import Notes from "./pages/Notes";
import Languages from "./pages/Languages";
import Settings from "./pages/Settings";
import About from "./pages/About";
import TranslateTo from "./pages/TranslateTo";

import { LightThemeTokens, DarkThemeTokens } from "./assets/theme/tokens";
const Stack = createNativeStackNavigator();

const LightAppTheme = generateTheme(false);
const DarkAppTheme = generateTheme(true);

// Keep the splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync();

export default function App() {
  const db = useRef(null);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [globalData, setGlobalData] = useState({});
  const [loadedDatabase, setLoadedDatabase] = useState(false);
  const [loaded] = useFonts({
    "iA Writer Duo": require("./assets/fonts/iAWriterDuoS-Regular.ttf"),
    "iA Writer Duo Bold": require("./assets/fonts/iAWriterDuoS-Bold.ttf"),
    "iA Writer Quattro Italic": require("./assets/fonts/iAWriterQuattroS-Italic.ttf"),
    "iA Writer Quattro": require("./assets/fonts/iAWriterQuattroS-Regular.ttf"),
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Must finish first: it writes the default settings (incl. the system
        // dark mode) that getSettings() reads below.
        await firstLaunch();
        const [data, settings] = await Promise.all([
          getAllData(),
          getSettings(),
        ]);

        db.current = new DatabaseInit();
        await db.current.init();

        setGlobalData(data);
        setLoadedDatabase(true);

        updateTheme(!!settings.darkMode);

        await SplashScreen.hideAsync();
        syncAndRefresh(setGlobalData);
      } catch (e) {
        console.log(e);
        // Alert.alert(e);
      }
    };

    fetchData();
  }, []);

  // Cloud sync: pull when the app comes back, push when it leaves, and pull
  // when iCloud reports a change from another device.
  useEffect(() => {
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") syncAndRefresh(setGlobalData);
      if (state === "background") sync();
    });
    const cloud = onCloudChange(() => syncAndRefresh(setGlobalData));
    return () => {
      appState.remove();
      cloud?.remove();
    };
  }, []);

  // Theme
  const updateTheme = async (newValue) => {
    // Make the native side (keyboard, switches, system bars, the view behind
    // screen transitions) follow the in-app toggle, not the system setting.
    Appearance.setColorScheme(newValue ? "dark" : "light");
    SystemUI.setBackgroundColorAsync(
      (newValue ? DarkAppTheme : LightAppTheme).colors.background
    );

    setIsDarkMode(newValue);

    const settings = await getSettings();
    settings.darkMode = newValue;

    updateSettings(settings);
  };

  if (!loaded || !loadedDatabase) {
    return null;
  }

  const commonProps = {
    globalData,
    setGlobalData,
    i18n,
  };

  return (
    <NavigationContainer theme={isDarkMode ? DarkAppTheme : LightAppTheme}>
      <Stack.Navigator>
        <Stack.Screen
          name="Notes"
          options={{
            title: "",
            headerShadowVisible: false,
          }}
        >
          {(props) => <Notes {...props} {...commonProps} />}
        </Stack.Screen>
        <Stack.Screen
          name="Editor"
          options={{
            title: "",
            headerBackButtonDisplayMode: "minimal",
            headerShadowVisible: false,
          }}
        >
          {(props) => (
            <Editor {...props} {...commonProps} langsDB={db.current} />
          )}
        </Stack.Screen>

        <Stack.Screen
          name="Settings"
          options={{
            title: i18n.t("settings.title"),
            headerShadowVisible: false,
          }}
        >
          {(props) => (
            <Settings
              {...props}
              isDarkMode={isDarkMode}
              updateTheme={updateTheme}
              {...commonProps}
            />
          )}
        </Stack.Screen>
        <Stack.Screen
          name="Settings.languages"
          options={{
            title: i18n.t("languages.title"),
            headerShadowVisible: false,
            presentation: "modal",
          }}
        >
          {(props) => (
            <Languages {...props} {...commonProps} langsDB={db.current} />
          )}
        </Stack.Screen>

        <Stack.Screen
          name="Settings.translateTo"
          options={{
            title: i18n.t("settings.translateTo"),
            headerShadowVisible: false,
            presentation: "modal",
          }}
        >
          {(props) => <TranslateTo {...props} {...commonProps} />}
        </Stack.Screen>

        <Stack.Screen
          name="Settings.about"
          options={{
            title: i18n.t("about.title"),
            headerShadowVisible: false,
            presentation: "modal",
          }}
        >
          {(props) => <About {...props} {...commonProps} />}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>
  );
}

// -----------------
// Helpers
// -----------------
function generateTheme(dark) {
  const theme = dark ? DarkThemeTokens : LightThemeTokens;
  const colorSpread = dark ? DarkTheme : DefaultTheme;

  const MyTheme = {
    ...colorSpread,
    colors: {
      ...colorSpread.colors,
      primary: theme.primary,
      card: theme.surface0,
      background: theme.surface0,
      border: theme.border,
      text: theme.text,
      backgroundLevel2: theme.surface1,
    },
  };

  return MyTheme;
}
