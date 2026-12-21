import { useTheme } from "@react-navigation/native";
import React, { useEffect, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import {
  languageName,
  translate,
  translationStatus,
} from "../modules/translate";

// Translations already made, per pair and word: coming back to a word is instant
const cache = new Map();

// Third drawer page: the current word translated offline (Apple Translation / ML Kit).
// Translates as soon as a word is picked when the language pair is installed,
// so the result is ready before the user swipes here. The download prompt only
// shows while the page is visible (`active`).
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
  const key = `${pair}|${word}`;
  const downloadRequested = downloadPair === pair;
  // System name: covers every language the device translates, not only the app's dictionaries
  const name = languageName;

  useEffect(() => {
    if (!word || !to) return;
    if (from === to || cache.has(key)) return;
    let cancelled = false;
    const run = async () => {
      // After tapping download, translate() fetches the models
      // (iOS shows Apple's download sheet, Android downloads via ML Kit)
      const status = downloadRequested
        ? "installed"
        : await translationStatus(from, to);
      if (cancelled) return;
      if (status === "unsupported") return setState({ kind: "unsupported" });
      if (status === "supported") {
        if (active) setState({ kind: "download" });
        return;
      }

      if (downloadRequested) setState({ kind: "loading" });
      try {
        const text = await translate(word, from, to);
        cache.set(key, text);
        if (!cancelled) setState({ kind: "done", key, text });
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
  }, [word, from, to, key, active, downloadRequested]);

  const muted = { color: colors.text, opacity: 0.5 };
  let body = null;
  // Known without waiting: same language, or translated before
  const cached = cache.get(key);
  const kind =
    from === to ? "sameLang" : cached !== undefined ? "done" : state.kind;
  const text = cached ?? state.text;
  if (!word) body = null;
  else if (kind === "done" && (cached !== undefined || state.key === key))
    body = (
      <>
        <Text style={[styles.small, muted]}>
          {name(from)} → {name(to)}
        </Text>
        <Text style={[styles.small, { color: colors.text }]}>{text}</Text>
      </>
    );
  else if (kind === "download" || (kind === "loading" && downloadRequested))
    body = (
      <>
        <Text style={[styles.small, { color: colors.text }]}>
          {name(from)} → {name(to)}
        </Text>
        <Text style={[styles.small, muted]}>
          {i18n.t("editor.translationDownloadHint")}
        </Text>
        <TouchableOpacity
          disabled={kind === "loading"}
          onPress={() => setDownloadPair(pair)}
          style={[styles.button, { backgroundColor: colors.primary }]}
        >
          <Text style={[styles.small, styles.buttonLabel]}>
            {i18n.t(
              kind === "loading"
                ? "editor.translationDownloading"
                : "editor.translationDownloadButton",
            )}
          </Text>
        </TouchableOpacity>
      </>
    );
  else if (kind === "sameLang")
    body = (
      <Text style={[styles.small, muted]}>
        {i18n.t("editor.translationSameLang", { lang: name(to) })}
      </Text>
    );
  else if (kind === "unsupported")
    body = (
      <Text style={[styles.small, muted]}>
        {i18n.t("editor.translationUnsupported")}
      </Text>
    );
  else if (kind === "error")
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
