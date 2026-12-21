import { useTheme } from "@react-navigation/native";
import React, { useEffect, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import {
  languageName,
  translate,
  translationStatus,
} from "../modules/translate";

// Third drawer page: the current word translated offline (Apple Translation / ML Kit).
// Only works while visible (`active`), so swiping past it never triggers work
// or a download prompt.
export default function TranslationPage({
  word,
  from,
  to,
  active,
  width,
  i18n,
}) {
  const { colors } = useTheme();
  const [state, setState] = useState({ kind: "idle" });
  // Language pair the user asked to download (download is per pair, not per word)
  const [downloadPair, setDownloadPair] = useState(null);
  const pair = `${from}>${to}`;
  const downloadRequested = downloadPair === pair;
  // System name: covers every language the device translates, not only the app's dictionaries
  const name = languageName;

  useEffect(() => {
    if (!active || !word) return;
    let cancelled = false;
    const run = async () => {
      if (from === to) return setState({ kind: "sameLang" });
      // After tapping download, translate() fetches the models
      // (iOS shows Apple's download sheet, Android downloads via ML Kit)
      const status = downloadRequested
        ? "installed"
        : await translationStatus(from, to);
      if (cancelled) return;
      if (status === "supported") return setState({ kind: "download" });
      if (status === "unsupported") return setState({ kind: "unsupported" });

      setState({ kind: "loading" });
      try {
        const text = await translate(word, from, to);
        if (!cancelled) setState({ kind: "done", text });
      } catch {
        if (cancelled) return;
        // Declined or failed download: show the button again, ready to retry
        if (downloadRequested) setDownloadPair(null);
        setState({ kind: downloadRequested ? "download" : "error" });
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [word, from, to, active, downloadRequested]);

  const muted = { color: colors.text, opacity: 0.5 };
  let body = null;
  if (!word) body = null;
  else if (state.kind === "done")
    body = (
      <>
        <Text style={[styles.small, muted]}>
          {name(from)} → {name(to)}
        </Text>
        <Text style={[styles.small, { color: colors.text }]}>{state.text}</Text>
      </>
    );
  else if (
    state.kind === "download" ||
    (state.kind === "loading" && downloadRequested)
  )
    body = (
      <>
        <Text style={[styles.small, { color: colors.text }]}>
          {name(from)} → {name(to)}
        </Text>
        <Text style={[styles.small, muted]}>
          {i18n.t("editor.translationDownloadHint")}
        </Text>
        <TouchableOpacity
          disabled={state.kind === "loading"}
          onPress={() => setDownloadPair(pair)}
          style={[styles.button, { backgroundColor: colors.primary }]}
        >
          <Text style={[styles.small, styles.buttonLabel]}>
            {i18n.t(
              state.kind === "loading"
                ? "editor.translationDownloading"
                : "editor.translationDownloadButton",
            )}
          </Text>
        </TouchableOpacity>
      </>
    );
  else if (state.kind === "sameLang")
    body = (
      <Text style={[styles.small, muted]}>
        {i18n.t("editor.translationSameLang", { lang: name(to) })}
      </Text>
    );
  else if (state.kind === "unsupported")
    body = (
      <Text style={[styles.small, muted]}>
        {i18n.t("editor.translationUnsupported")}
      </Text>
    );
  else if (state.kind === "error")
    body = (
      <Text style={[styles.small, muted]}>
        {i18n.t("editor.translationError")}
      </Text>
    );

  return <View style={[styles.page, { width }]}>{body}</View>;
}

const styles = StyleSheet.create({
  page: {
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  small: {
    fontFamily: "iA Writer Quattro",
    fontSize: 14,
    lineHeight: 20,
  },
  button: {
    alignSelf: "flex-start",
    marginTop: 12,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 999,
  },
  buttonLabel: { color: "#fff" },
});
