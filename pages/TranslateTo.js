import { useTheme } from "@react-navigation/native";
import React, { useEffect, useState } from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import CheckIcon from "../assets/icons/Check";
import { getSettings, getTranslateTo, updateSettings } from "../lib/appDB";
import { languageName, translationLanguages } from "../modules/translate";

const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// Every language the device can translate into, named in the device language
export default function TranslateTo({ navigation }) {
  const { colors } = useTheme();
  const [active, setActive] = useState(null);
  const [items, setItems] = useState([]);

  useEffect(() => {
    getSettings().then((s) => setActive(getTranslateTo(s)));
    translationLanguages().then((codes) =>
      setItems(
        codes
          .map((code) => ({ code, name: capitalize(languageName(code)) }))
          .sort((a, b) => a.name.localeCompare(b.name)),
      ),
    );
  }, []);

  const choose = async (code) => {
    setActive(code);
    const settings = await getSettings();
    await updateSettings({ ...settings, translateTo: code });
    navigation.goBack();
  };

  return (
    <FlatList
      data={items}
      keyExtractor={(item) => item.code}
      contentContainerStyle={{ paddingVertical: 20, paddingHorizontal: 20 }}
      renderItem={({ item }) => (
        <TouchableOpacity onPress={() => choose(item.code)}>
          <View style={[styles.item, { borderBottomColor: colors.border }]}>
            <Text style={[styles.label, { color: colors.text }]}>
              {item.name}
            </Text>
            {active === item.code && (
              <CheckIcon width={24} height={24} fill={colors.text} />
            )}
          </View>
        </TouchableOpacity>
      )}
    />
  );
}

const styles = StyleSheet.create({
  item: {
    height: 64,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
  },
  label: { fontSize: 18 },
});
