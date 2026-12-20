import { useTheme } from "@react-navigation/native";
import React, { useEffect, useState } from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import CheckIcon from "../assets/icons/Check";
import { languages } from "../languages";
import { getSettings, getTranslateTo, updateSettings } from "../lib/appDB";

// Same list pattern as the Dictionaries screen: flag, name, check on the active one.
export default function TranslateTo({ navigation, i18n }) {
  const { colors } = useTheme();
  const [active, setActive] = useState(null);

  useEffect(() => {
    getSettings().then((s) => setActive(getTranslateTo(s)));
  }, []);

  const choose = async (code) => {
    setActive(code);
    const settings = await getSettings();
    await updateSettings({ ...settings, translateTo: code });
    navigation.goBack();
  };

  return (
    <View style={{ paddingVertical: 20, paddingHorizontal: 20 }}>
      {languages.map((lang) => (
        <TouchableOpacity key={lang.code} onPress={() => choose(lang.code)}>
          <View style={[styles.item, { borderBottomColor: colors.border }]}>
            <View style={styles.row}>
              <Image source={lang.flag} style={styles.flag} />
              <Text style={[styles.label, { color: colors.text }]}>
                {i18n.t(`languages.${lang.code}`)}
              </Text>
            </View>
            {active === lang.code && (
              <CheckIcon width={24} height={24} fill={colors.text} />
            )}
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  item: {
    height: 80,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
  },
  row: { flex: 1, flexDirection: "row", alignItems: "center" },
  flag: { width: 48, height: 42, marginTop: 8, marginRight: 5 },
  label: { fontSize: 18, marginBottom: 5 },
});
