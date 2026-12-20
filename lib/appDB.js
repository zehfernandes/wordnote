import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Localization from "expo-localization";
import { languages } from "../languages";
import { Appearance } from "react-native";

const NOTESKEY = "@notes";
const FIRSTVISITKEY = "@firstLaunch";
const LANGUAGESKEY = "@langs";
const SETTINGSKEY = "@settings";
const TOMBSTONESKEY = "@tombstones"; // { [noteId]: deletedAt }, for sync

export const firstLaunch = async () => {
  try {
    const alreadyLaunch = await AsyncStorage.getItem(FIRSTVISITKEY);
    if (!alreadyLaunch) {
      await Promise.all([
        AsyncStorage.setItem(FIRSTVISITKEY, "true"),
        AsyncStorage.setItem(NOTESKEY, JSON.stringify([])),
        AsyncStorage.setItem(LANGUAGESKEY, JSON.stringify(["en"])),
        AsyncStorage.setItem(
          SETTINGSKEY,
          JSON.stringify({
            userID: makeid(11),
            isFullAppAvailable: true,
            darkMode: Appearance.getColorScheme() === "dark",
          })
        ),
      ]);
    }
  } catch (e) {
    console.log(e);
    return true;
  }
};

export const getAllData = async () => {
  try {
    const notes = await getNotes();
    const keys = notes.map((note) => note.id);
    const values = await AsyncStorage.multiGet(keys);

    values.map((value, i) => {
      if (value[0] == notes[i].id) {
        notes[i].content = value[1];
      }
    });

    return notes;
  } catch (e) {
    console.log(e);
    return [];
  }
};

export const getNotes = async () => {
  try {
    const value = await AsyncStorage.getItem(NOTESKEY);
    if (value !== null) {
      return JSON.parse(value);
    } else {
      return [];
    }
  } catch (e) {
    console.log(e);
  }
};

export const createNewNote = async () => {
  try {
    let list = await getNotes();

    let note = {
      title: "",
      content: "",
      id: makeid(5),
      createAt: Date.now(),
      lastModified: Date.now(),
      lang: "en", // TODO: Add option to set a new default language
    };

    if (list.length > 0) {
      list.push(note);
    } else {
      list = [note];
    }

    const jsonValue = JSON.stringify(list);
    await AsyncStorage.setItem(NOTESKEY, jsonValue);

    return note;
  } catch (e) {
    console.log(e);
  }
};

export const deleteNote = async (id) => {
  try {
    // Read the stored list (not the UI's copy) to keep sync timestamps intact
    const newState = (await getNotes()).filter((item) => item.id !== id);
    const jsonValue = JSON.stringify(newState);
    await AsyncStorage.setItem(NOTESKEY, jsonValue);
    await AsyncStorage.multiRemove([id, wordNotesKey(id)]);
    const tombstones = await getTombstones();
    tombstones[id] = Date.now();
    await AsyncStorage.setItem(TOMBSTONESKEY, JSON.stringify(tombstones));
  } catch (e) {
    console.log(e);
  }
};

// ------------------
// Content
// ------------------
export const updateTitle = async (id, content) => {
  if (content) {
    try {
      const list = await getNotes();
      const index = list.findIndex((item) => item.id === id);

      if (index !== -1) {
        list[index].title = content;
        list[index].lastModified = Date.now();
        const jsonValue = JSON.stringify(list);
        await AsyncStorage.setItem(NOTESKEY, jsonValue);
      }
    } catch (e) {
      console.log(e);
    }
  }
};

export const updateLang = async (id, content) => {
  if (content) {
    try {
      const list = await getNotes();
      const index = list.findIndex((item) => item.id === id);

      if (index !== -1) {
        list[index].lang = content;
        list[index].lastModified = Date.now();
        const jsonValue = JSON.stringify(list);
        await AsyncStorage.setItem(NOTESKEY, jsonValue);
      }
    } catch (e) {
      console.log(e);
    }
  }
};

export const getNoteContent = async (key) => {
  try {
    const value = await AsyncStorage.getItem(key);
    if (value !== null) {
      return value;
    } else {
      return "";
    }
  } catch (e) {
    console.log(e);
  }
};

// @key is the id of the note
// @value is a string
export const updateNoteContent = async (key, value) => {
  try {
    await AsyncStorage.setItem(key, value);
    await touchNote(key);
  } catch (e) {
    console.log(e);
  }
};

// ------------------
// Word notes: per note, { [word]: { text, mode } }
// mode is the last drawer page seen for that word (0 dictionary, 1 note)
// ------------------
const wordNotesKey = (id) => `@wordnotes:${id}`;

export const getWordNotes = async (id) => {
  try {
    const value = await AsyncStorage.getItem(wordNotesKey(id));
    return value ? JSON.parse(value) : {};
  } catch (e) {
    console.log(e);
    return {};
  }
};

export const updateWordNotes = async (id, value) => {
  try {
    await AsyncStorage.setItem(wordNotesKey(id), JSON.stringify(value));
    await touchNote(id);
  } catch (e) {
    console.log(e);
  }
};

// ------------------
// Lang
// ------------------
export const getOfflineLangs = async () => {
  try {
    const value = await AsyncStorage.getItem(LANGUAGESKEY);
    if (value !== null) {
      return JSON.parse(value);
    } else {
      return [];
    }
  } catch (e) {
    console.log(e);
  }
};

export const deleteLang = async (value) => {
  try {
    let langs = await getOfflineLangs();
    const newState = langs.filter((item) => item !== value);
    const jsonValue = JSON.stringify(newState);
    await AsyncStorage.setItem(LANGUAGESKEY, jsonValue);
  } catch (e) {
    console.log(e);
  }
};

export const addOfflineLang = async (value) => {
  try {
    let langs = await getOfflineLangs();

    langs.push(value);

    const jsonValue = JSON.stringify(langs);
    await AsyncStorage.setItem(LANGUAGESKEY, jsonValue);

    return langs;
  } catch (e) {
    console.log(e);
  }
};

// --------------------
// Settings
// --------------------
export const getSettings = async (value) => {
  try {
    const value = await AsyncStorage.getItem(SETTINGSKEY);
    if (value !== null) {
      return JSON.parse(value);
    } else {
      return {};
    }
  } catch (e) {
    console.log(e);
    return {};
  }
};

export const updateSettings = async (value) => {
  try {
    const jsonValue = JSON.stringify(value);
    await AsyncStorage.setItem(SETTINGSKEY, jsonValue);
  } catch (e) {
    console.log(e);
  }
};

// Language words are translated into: the user's pick, else the device
// language if the app has it, else English
export const getTranslateTo = (settings) => {
  if (settings?.translateTo) return settings.translateTo;
  const device = Localization.getLocales()[0]?.languageCode;
  return languages.some((l) => l.code === device) ? device : "en";
};

// --------------------
// Sync (lib/sync.js): one record per notebook, newest lastModified wins
// --------------------
const touchNote = async (id) => {
  const list = await getNotes();
  const note = list.find((item) => item.id === id);
  if (!note) return;
  note.lastModified = Date.now();
  await AsyncStorage.setItem(NOTESKEY, JSON.stringify(list));
};

const getTombstones = async () => {
  const value = await AsyncStorage.getItem(TOMBSTONESKEY);
  return value ? JSON.parse(value) : {};
};

// { [id]: { id, title, lang, createAt, lastModified, content, wordNotes } }
// or { id, deleted: true, lastModified } for deleted notebooks
export const getSyncRecords = async () => {
  const notes = await getNotes();
  const keys = notes.flatMap((n) => [n.id, wordNotesKey(n.id)]);
  const values = Object.fromEntries(await AsyncStorage.multiGet(keys));
  const records = {};
  for (const [id, deletedAt] of Object.entries(await getTombstones())) {
    records[id] = { id, deleted: true, lastModified: deletedAt };
  }
  for (const n of notes) {
    records[n.id] = {
      ...n,
      content: values[n.id] ?? "",
      wordNotes: JSON.parse(values[wordNotesKey(n.id)] ?? "{}"),
    };
  }
  return records;
};

// Write records that came from the cloud into local storage
export const applySyncRecords = async (records) => {
  let list = await getNotes();
  const tombstones = await getTombstones();
  for (const { content, wordNotes, ...meta } of records) {
    list = list.filter((n) => n.id !== meta.id);
    if (meta.deleted) {
      tombstones[meta.id] = meta.lastModified;
      await AsyncStorage.multiRemove([meta.id, wordNotesKey(meta.id)]);
    } else {
      delete tombstones[meta.id];
      list.push(meta);
      await AsyncStorage.multiSet([
        [meta.id, content ?? ""],
        [wordNotesKey(meta.id), JSON.stringify(wordNotes ?? {})],
      ]);
    }
  }
  list.sort((a, b) => a.createAt - b.createAt);
  await AsyncStorage.multiSet([
    [NOTESKEY, JSON.stringify(list)],
    [TOMBSTONESKEY, JSON.stringify(tombstones)],
  ]);
};

// --------------------
// Helper
// --------------------
export const clearData = async () => {
  try {
    await AsyncStorage.clear();
  } catch (e) {
    console.log(e);
  }
};

const makeid = (length) => {
  var result = [];
  var characters =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  var charactersLength = characters.length;
  for (var i = 0; i < length; i++) {
    result.push(
      characters.charAt(Math.floor(Math.random() * charactersLength))
    );
  }
  return result.join("");
};
