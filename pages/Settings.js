import { useFocusEffect, useTheme } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  Switch,
  TouchableWithoutFeedback,
} from "react-native";

import Chevron from "../assets/icons/Chevron";
import { getSettings, getTranslateTo, updateSettings } from "../lib/appDB";
import { cloud, cloudKind, connectDrive } from "../lib/cloud";
import { sync } from "../lib/sync";
import { isTranslationAvailable } from "../modules/translate";

export default function Settings({
  navigation,
  isDarkMode,
  updateTheme,
  i18n,
}) {
  const { colors, dark } = useTheme();
  const [translateTo, setTranslateTo] = useState(null);
  // iOS: is iCloud signed in. Android: is the Drive switch on.
  const [cloudOn, setCloudOn] = useState(false);

  // Refresh when coming back from the Translate to screen
  useFocusEffect(
    useCallback(() => {
      getSettings().then((s) => {
        setTranslateTo(getTranslateTo(s));
        if (cloudKind === "drive") setCloudOn(!!s.cloudSync);
      });
      if (cloudKind === "icloud") cloud.available().then(setCloudOn);
    }, [])
  );

  const _handleTranslateToPress = () => {
    navigation.navigate("Settings.translateTo");
  };

  const _handleDriveSwitch = async (on) => {
    // Turning on shows Google's account and permission sheet
    if (on && !(await connectDrive())) return;
    setCloudOn(on);
    const settings = await getSettings();
    await updateSettings({ ...settings, cloudSync: on });
    if (on) sync();
  };

  const _handleDarkModePress = async () => {
    updateTheme(!isDarkMode);
  };

  const _handleDictionaryPress = () => {
    navigation.navigate("Settings.languages");
  };

  const _handleAboutPress = () => {
    navigation.navigate("Settings.about");
  };

  return (
    <View
      style={{
        paddingVertical: 20,
        paddingHorizontal: 20,
        flex: 1,
      }}
    >
      <StatusBar style={dark ? "light" : "dark"} />

      <View style={[styles.listItem, { borderBottomColor: colors.border }]}>
        <Text style={[styles.label, { color: colors.text }]}>
          {i18n.t("settings.mode")}
        </Text>
        <View style={styles.rightSide}>
          <Switch
            value={isDarkMode}
            onValueChange={_handleDarkModePress}
            trackColor={{ true: colors.primary }}
          />
        </View>
      </View>

      <TouchableWithoutFeedback onPress={_handleDictionaryPress}>
        <View style={[styles.listItem, { borderBottomColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.text }]}>
            {i18n.t("settings.dict")}
          </Text>
          <View style={styles.rightSide}>
            <Chevron width={20} height={20} fill={colors.text} />
          </View>
        </View>
      </TouchableWithoutFeedback>

      {isTranslationAvailable && (
        <TouchableWithoutFeedback onPress={_handleTranslateToPress}>
          <View style={[styles.listItem, { borderBottomColor: colors.border }]}>
            <Text style={[styles.label, { color: colors.text }]}>
              {i18n.t("settings.translateTo")}
            </Text>
            <View style={styles.rightSide}>
              <Text style={[styles.label, { color: colors.text, opacity: 0.5 }]}>
                {translateTo ? i18n.t(`languages.${translateTo}`) : ""}
              </Text>
              <Chevron width={20} height={20} fill={colors.text} />
            </View>
          </View>
        </TouchableWithoutFeedback>
      )}

      <View style={[styles.listItem, { borderBottomColor: colors.border }]}>
        <Text style={[styles.label, { color: colors.text }]}>
          {i18n.t(cloudKind === "icloud" ? "settings.icloud" : "settings.drive")}
        </Text>
        <View style={styles.rightSide}>
          {cloudKind === "icloud" ? (
            <Text style={[styles.label, { color: colors.text, opacity: 0.5 }]}>
              {i18n.t(cloudOn ? "settings.syncOn" : "settings.icloudOff")}
            </Text>
          ) : (
            <Switch
              value={cloudOn}
              onValueChange={_handleDriveSwitch}
              trackColor={{ true: colors.primary }}
            />
          )}
        </View>
      </View>

      <TouchableWithoutFeedback onPress={_handleAboutPress}>
        <View style={[styles.listItem, { borderBottomWidth: 0 }]}>
          <Text style={[styles.label, { color: colors.text }]}>
            {i18n.t("settings.about")}
          </Text>
          <View style={styles.rightSide}>
            <Chevron width={20} height={20} fill={colors.text} />
          </View>
        </View>
      </TouchableWithoutFeedback>
    </View>
  );
}

const styles = StyleSheet.create({
  listItem: {
    height: 70,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#ccc",
  },
  lastItem: {
    borderBottomWidth: 0,
  },
  rightSide: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  label: {
    fontSize: 16,
  },
  banner: {
    margin: 20,
    position: "absolute",
    bottom: 20,
    width: "100%",
  },
});
