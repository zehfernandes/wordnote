import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

// One JSON document with every notebook, stored in the platform's own cloud:
// iOS: iCloud key-value storage (automatic, follows the Apple ID).
// Android: a file in the user's Google Drive app data folder (opt-in switch).
const native = requireOptionalNativeModule("CloudStore");
const FILE = "wordnote.json";
const DRIVE = "https://www.googleapis.com/drive/v3/files";
const UPLOAD = "https://www.googleapis.com/upload/drive/v3/files";

export const cloudKind = Platform.OS === "ios" ? "icloud" : "drive";

// iOS -------------------------------------------------------------------
const icloud = {
  available: async () => !!native?.isAvailable(),
  read: () => native.read(),
  write: (value) => native.write(value),
  onChange: (cb) => native?.addListener("onChange", cb),
};

// Android ---------------------------------------------------------------
// Asks for Drive access; interactive shows Google's account/consent sheet.
export const connectDrive = async () => !!(await native?.getToken(true));

const driveFetch = async (url, options = {}) => {
  const token = await native?.getToken(false);
  if (!token) throw new Error("Drive not authorized");
  const res = await fetch(url, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, ...options.headers },
  });
  if (!res.ok) throw new Error(`Drive ${res.status}`);
  return res;
};

let fileId = null;
const findFile = async () => {
  if (fileId) return fileId;
  const q = encodeURIComponent(`name='${FILE}'`);
  const res = await driveFetch(
    `${DRIVE}?spaces=appDataFolder&q=${q}&fields=files(id)`
  );
  fileId = (await res.json()).files[0]?.id ?? null;
  return fileId;
};

const drive = {
  available: async () => !!native,
  read: async () => {
    const id = await findFile();
    if (!id) return null;
    return (await driveFetch(`${DRIVE}/${id}?alt=media`)).text();
  },
  write: async (value) => {
    const id = await findFile();
    if (id) {
      await driveFetch(`${UPLOAD}/${id}?uploadType=media`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: value,
      });
      return;
    }
    const boundary = "wordnote";
    const body =
      `--${boundary}\r\nContent-Type: application/json\r\n\r\n` +
      JSON.stringify({ name: FILE, parents: ["appDataFolder"] }) +
      `\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${value}\r\n--${boundary}--`;
    const res = await driveFetch(`${UPLOAD}?uploadType=multipart&fields=id`, {
      method: "POST",
      headers: { "Content-Type": `multipart/related; boundary=${boundary}` },
      body,
    });
    fileId = (await res.json()).id;
  },
  onChange: () => null, // Drive has no push here: we sync on open/foreground
};

export const cloud = cloudKind === "icloud" ? icloud : drive;
