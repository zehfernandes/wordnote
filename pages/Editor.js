import { StatusBar } from "expo-status-bar";
import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
import {
  StyleSheet,
  View,
  TextInput,
  ScrollView,
  Text,
  Platform,
  Dimensions,
  useWindowDimensions,
  TouchableWithoutFeedback,
} from "react-native";

import { useKeepAwake } from "expo-keep-awake";
import { useTheme, CommonActions } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useKeyboard } from "@react-native-community/hooks";

import PartOfSpeech from "../components/PartOfSpeech";
import Meaning from "../components/Meaning";
import TranslationPage from "../components/TranslationPage";
import { isTranslationAvailable } from "../modules/translate";
import BookIcon from "../assets/icons/Book";
import LanguageIcon from "../assets/icons/Language";
import ExportIcon from "../assets/icons/Export";

import {
  getNoteContent,
  updateNoteContent,
  updateTitle,
  updateLang,
  getWordNotes,
  updateWordNotes,
  getSettings,
  getTranslateTo,
} from "../lib/appDB";

export default function Editor({
  navigation,
  route,
  langsDB,
  globalData,
  setGlobalData,
  i18n,
}) {
  const scrollParentInput = useRef(null);
  const scrollParentResult = useRef(null);
  const noteInput = useRef(null);
  const wordNoteInput = useRef(null);
  const pager = useRef(null);
  const noteID = useRef(null);
  const db = useRef(null);

  const defaultTitle = i18n.t("editor.defaultTitle");

  const [result, setResult] = useState(null);
  const [noteContent, setNoteContent] = useState("");
  // Refs, not state: focus/selection/change events fire in the same tick and
  // must see each other's latest values
  const latestContent = useRef("");
  const cursorPos = useRef({ start: 0, end: 0 });
  const [title, setTitle] = useState("");
  const [currentWord, setCurrentWord] = useState(null);
  const [wordNotes, setWordNotes] = useState(null); // null until loaded
  const [page, setPage] = useState(0);
  const [translateTo, setTranslateTo] = useState(null);
  // dictionary, note, and translation where the OS supports it
  const pageCount = isTranslationAvailable ? 3 : 2;

  // Lang
  let langFromNote = globalData.filter((item) => item.id === noteID.current)[0]
    ?.lang;
  const [lang, setLang] = useState(langFromNote ? langFromNote : "en");

  // Hooks
  useKeepAwake();
  const keyboard = useKeyboard();
  const insets = useSafeAreaInsets();
  const windowWidth = useWindowDimensions().width;
  const { colors, dark } = useTheme();

  // --------------------------------------
  // Cycle
  // --------------------------------------
  useEffect(() => {
    if (route.params?.id) {
      noteID.current = route.params.id;
    }

    if (route.params?.title) {
      setTitle(route.params.title);
    }

    const fetchData = async () => {
      let c = await getNoteContent(noteID.current);
      setNoteContent(c);
      latestContent.current = c;
      // iOS puts the cursor at the end of loaded text without a selection event
      cursorPos.current = { start: c.length, end: c.length };
      setWordNotes(await getWordNotes(noteID.current));
      setTranslateTo(getTranslateTo(await getSettings()));
    };

    fetchData();
  }, [route.params?.id]);

  useEffect(() => {
    if (route.params?.title) {
      setTitle(route.params.title);
    }
  }, [route.params.title]);

  // Open the drawer on the last page used for this word
  const wordNotesLoaded = wordNotes !== null;
  useEffect(() => {
    if (!wordNotesLoaded) return;
    const mode = Math.min(wordNotes[currentWord]?.mode ?? 0, pageCount - 1);
    pager.current?.scrollTo({ x: mode * windowWidth, animated: false });
    setPage(mode);
  }, [currentWord, wordNotesLoaded]);

  // Save global state in the editor to keep the methods in the same file
  useEffect(() => {
    if (route.params?.lang) {
      // console.log("CHANGE DB LANG", route.params.lang);
      db.current = langsDB.getDatabase(route.params.lang);

      setLang(route.params.lang);
    }

    if (route.params?.updateFromModal) {
      // console.log("Update from modal");
      updateLang(noteID.current, route.params.lang);
      updateGlobalState();

      noteInput.current.blur();
      setResult(null);
    }
  }, [route.params.lang]);

  // --------------------------------------
  // Header

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View
          style={{
            flexDirection: "row",
            width: 30,
            justifyContent: "space-between",
          }}
        >
          <TouchableWithoutFeedback
            onPress={() => {
              navigation.navigate("Settings.languages", { lang });
            }}
          >
            <View
              style={{
                width: 30,
                height: 30,
              }}
            >
              <LanguageIcon width={24} height={24} fill={colors.primary} />
            </View>
          </TouchableWithoutFeedback>

          {/* <TouchableWithoutFeedback>
            <View style={{ width: 30, height: 30 }}>
              <ExportIcon width={24} height={24} fill={colors.primary} />
            </View>
          </TouchableWithoutFeedback> */}
        </View>
      ),
    });
  }, [navigation, lang]);

  // --------------------------------------
  // Core Functions
  // --------------------------------------
  function parseResult(c) {
    let obj = JSON.parse(c);

    if (obj.length <= 0) {
      setResult(null);
      return;
    }

    let meanings = JSON.parse(obj[0].meanings);
    let phonetics = JSON.parse(obj[0].phonetics);

    // Sort to noun first than verb
    // TODO: Adapt to other languages
    meanings.sort((a, b) => a.partOfSpeech.localeCompare(b.partOfSpeech));

    return meanings.map((o, i) => {
      return (
        <View key={obj[0].word + i}>
          <PartOfSpeech
            key={o.partOfSpeech + i}
            type={o.partOfSpeech}
            phonetics={phonetics}
            first={i === 0}
          />

          {o.definitions.map((m, i2) => {
            return (
              <Meaning
                key={obj[0].word + i + i2}
                number={i2 + 1}
                content={m.definition}
              />
            );
          })}
        </View>
      );
    });
  }

  // Find a way to do it more smoothly, less ifs.
  function getWordPerLine(content, cursor) {
    let word = "";
    for (let pos = 0; pos < content.length; pos++) {
      let crossTheCursor = cursor.end - 1 <= pos;
      word += content[pos];

      // Clean the construction
      if (content[pos] === "\n") {
        if (!crossTheCursor) {
          word = "";
        }
      }

      // Middle of the word
      if (content[pos] === "\n" && crossTheCursor) {
        return word.trim().toLowerCase().replace("- ", "");
      }

      //End of line
      if (content.length === pos + 1) {
        return word.trim().toLowerCase().replace("- ", "");
      }
    }
  }

  // Query DB
  function findWord(word) {
    if (!word) return null;

    let q = word.toLowerCase();
    setCurrentWord(q);
    if (!db.current) return null;

    const rows = db.current.getAllSync("select * from words WHERE word=?", q);
    setResult(JSON.stringify(rows));
  }

  // Events
  // --------------------------
  const onChangeNoteText = (value) => {
    setNoteContent(value);
    latestContent.current = value;

    let query = getWordPerLine(value, cursorPos.current);
    findWord(query);
    updateNoteContent(noteID.current, value);

    //TODO: Check performance
    updateGlobalState();
  };

  const onNoteSelectionChage = (event) => {
    let sel = event.nativeEvent.selection;

    cursorPos.current = sel;
    let query = getWordPerLine(latestContent.current, sel);
    findWord(query);
  };

  const onTitleChange = (value) => {
    setTitle(value);
  };

  // Method called at input onblur
  const sendTitleUpdate = () => {
    updateGlobalState();
    updateTitle(noteID.current, title, noteContent);

    noteInput.current.focus();
  };

  const onFocusTitle = () => {
    setResult(null);
  };

  const onFocusNote = () => {
    let query = getWordPerLine(latestContent.current, cursorPos.current);
    findWord(query);
  };

  const saveWordNote = (patch) => {
    if (!currentWord || wordNotes === null) return;
    const next = {
      ...wordNotes,
      [currentWord]: { ...wordNotes[currentWord], ...patch },
    };
    setWordNotes(next);
    updateWordNotes(noteID.current, next);
  };

  const onPageChange = (event) => {
    const p = Math.round(event.nativeEvent.contentOffset.x / windowWidth);
    setPage(p);
    if (p !== (wordNotes?.[currentWord]?.mode ?? 0)) saveWordNote({ mode: p });

    // Don't keep typing into a page that is off screen
    if (p === 0 && wordNoteInput.current?.isFocused())
      noteInput.current.focus();
  };

  const updateGlobalState = () => {
    const index = globalData.findIndex((item) => item.id === noteID.current);

    if (index !== -1) {
      let newState = [...globalData];
      newState[index].title = title;
      newState[index].content = noteContent;
      newState[index].lastModified = Date.now();

      if (route.params?.lang) {
        newState[index].lang = route.params.lang;
      }

      setGlobalData(newState);
    }
  };

  if (!noteID) {
    return null;
  }

  // Android draws edge-to-edge: the screen runs under the navigation bar and
  // is not resized for the keyboard, and its keyboardHeight excludes that bar.
  // (iOS: keyboardHeight covers the home indicator and the panel sits under it.)
  // keyboardShown, because keyboardHeight keeps its last value after a dismiss.
  const navInset = Platform.OS === "android" ? insets.bottom : 0;
  // What the keyboard covers, measured from the screen bottom (on Android that includes the nav bar).
  // Not insets.bottom: on Android it also counts the keyboard, and lags a frame behind it.
  const keyboardSpace = keyboard.keyboardShown
    ? Dimensions.get("screen").height - keyboard.coordinates.end.screenY
    : 0;
  const panelInset = keyboard.keyboardShown ? 0 : navInset;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar style={dark ? "light" : "dark"} />

      <ScrollView
        keyboardDismissMode="none"
        keyboardShouldPersistTaps="always"
        ref={scrollParentInput}
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1 }}
        persistentScrollbar={true}
        removeClippedSubviews={true}
      >
        {/* ####### Title ##### */}
        <TextInput
          selectTextOnFocus={false}
          contextMenuHidden={true}
          autoCorrect={false}
          spellCheck={false}
          selectionColor={colors.primary}
          onChangeText={onTitleChange}
          onBlur={sendTitleUpdate}
          onFocus={onFocusTitle}
          placeholder={`# ${defaultTitle}`}
          placeholderTextColor={dark ? "#ffffff40" : "#00000040"}
          style={[styles.input, styles.title, { color: colors.text }]}
          returnKeyType="default"
        >
          <Text>{title}</Text>
        </TextInput>

        {/* ####### Note ##### */}
        <TextInput
          // onScroll={(event) => console.log(event)}
          ref={noteInput}
          style={[
            styles.input,
            {
              color: colors.text,
              flexGrow: 1,
              paddingBottom: Platform.OS === "android" ? 200 : 0,
            },
          ]}
          multiline
          scrollEnabled={false}
          //autoFocus={true}
          selectionColor={colors.primary}
          autoCorrect={false}
          autoCapitalize="none"
          selectTextOnFocus={false}
          contextMenuHidden={false}
          spellCheck={false}
          textAlignVertical="top"
          onChangeText={onChangeNoteText}
          onSelectionChange={onNoteSelectionChage}
          onFocus={onFocusNote}
          keyboardAppearance={dark ? "dark" : "light"}
        >
          <Text>{noteContent}</Text>
        </TextInput>
      </ScrollView>

      {/* ####### Drawer: dictionary | note ##### */}
      <View
        style={[
          styles.resultContainer,
          {
            height: PANEL_HEIGHT + panelInset,
            backgroundColor: colors.backgroundLevel2,
          },
        ]}
      >
        <View style={styles.dots}>
          {[...Array(pageCount).keys()].map((i) => (
            <View
              key={i}
              style={[
                styles.dot,
                {
                  backgroundColor: colors.text,
                  opacity: page === i ? 0.5 : 0.15,
                },
              ]}
            />
          ))}
        </View>

        {/* Native paging scroll + nested vertical scroll: the OS locks each
            gesture to one axis, so swiping never fights the vertical scroll */}
        <ScrollView
          ref={pager}
          horizontal
          pagingEnabled
          directionalLockEnabled
          showsHorizontalScrollIndicator={false}
          keyboardDismissMode="none"
          keyboardShouldPersistTaps="always"
          onMomentumScrollEnd={onPageChange}
        >
          <ScrollView
            ref={scrollParentResult}
            contentContainerStyle={[
              styles.resultContent,
              { paddingBottom: 30 + panelInset },
            ]}
            persistentScrollbar={true}
            keyboardDismissMode="none"
            keyboardShouldPersistTaps="always"
            style={{ width: windowWidth }}
            onContentSizeChange={() => {
              scrollParentResult.current.scrollTo({
                x: 0,
                y: 0,
                animated: false,
              });
            }}
          >
            {result ? (
              parseResult(result)
            ) : (
              <BookIcon
                style={{
                  alignSelf: "center",
                  justifySelf: "center",
                  marginTop: 150 / 2 - 30,
                }}
              />
            )}
          </ScrollView>

          <TextInput
            ref={wordNoteInput}
            style={[
              styles.wordNote,
              {
                width: windowWidth,
                color: colors.text,
                paddingBottom: 16 + panelInset,
              },
            ]}
            multiline
            editable={!!currentWord}
            value={wordNotes?.[currentWord]?.text ?? ""}
            onChangeText={(text) => saveWordNote({ text })}
            placeholder={
              currentWord
                ? i18n.t("editor.wordNotePlaceholder", { word: currentWord })
                : ""
            }
            placeholderTextColor={dark ? "#ffffff40" : "#00000040"}
            selectionColor={colors.primary}
            textAlignVertical="top"
            keyboardAppearance={dark ? "dark" : "light"}
          />

          {isTranslationAvailable && (
            <TranslationPage
              word={currentWord}
              from={lang}
              to={translateTo}
              active={page === 2 && !!translateTo}
              width={windowWidth}
              i18n={i18n}
            />
          )}
        </ScrollView>
      </View>
      {/* Behind the keyboard: panel color, so the translucent iOS keyboard matches the panel above it. */}
      <View
        style={{
          height: keyboardSpace,
          backgroundColor: colors.backgroundLevel2,
        }}
      />
    </View>
  );
}

const PANEL_HEIGHT = 165;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  input: {
    paddingHorizontal: 10,
    fontSize: 18,
    lineHeight: 36,
    fontFamily: "iA Writer Duo",
  },
  title: {
    fontFamily: "iA Writer Duo Bold",
    fontSize: 24,
    height: 42,
    letterSpacing: -0.5,
  },
  resultContainer: {
    borderTopRightRadius: 24,
    borderTopLeftRadius: 24,
    backgroundColor: "#E6E6E6",
    overflow: "hidden",
  },
  resultContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
    flexGrow: 1,
  },
  dots: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 4,
    paddingTop: 8,
    paddingBottom: 4,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  wordNote: {
    paddingHorizontal: 16,
    paddingTop: 4,
    fontFamily: "iA Writer Quattro",
    fontSize: 14,
    lineHeight: 20,
  },
});
