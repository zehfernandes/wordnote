import { cloud, cloudKind } from "./cloud";
import { mergeRecords } from "./merge";
import {
  applySyncRecords,
  getAllData,
  getSettings,
  getSyncRecords,
} from "./appDB";

// Is sync on? iOS: whenever iCloud is signed in. Android: the Settings switch.
export const syncEnabled = async () => {
  if (cloudKind === "drive" && !(await getSettings()).cloudSync) return false;
  return cloud.available();
};

// Merge local and cloud notebooks, newest `lastModified` wins per notebook
// (deletions travel as tombstones). Returns true when local data changed.
// ponytail: last-write-wins per notebook; editing the same notebook on two
// devices offline keeps only the later one.
let running = null;
let pulledSinceRefresh = false; // a sync without a refresh (e.g. the Settings switch) pulled data
const syncOnce = async () => {
  if (!(await syncEnabled())) return false;

  const remoteText = await cloud.read();
  const remote = remoteText ? JSON.parse(remoteText) : {};
  const local = await getSyncRecords();

  const { merged, pull, push } = mergeRecords(local, remote);

  if (pull.length) {
    await applySyncRecords(pull);
    pulledSinceRefresh = true;
  }
  if (push) await cloud.write(JSON.stringify(merged));
  return pull.length > 0;
};

export const sync = () => {
  // One sync at a time; callers during a run share its result
  running =
    running ||
    syncOnce()
      .catch((e) => {
        console.log("sync", e.message);
        return false;
      })
      .finally(() => (running = null));
  return running;
};

// Sync, and refresh the app's notebook list if something came in
export const syncAndRefresh = async (setGlobalData) => {
  await sync();
  if (!pulledSinceRefresh) return;
  pulledSinceRefresh = false;
  setGlobalData(await getAllData());
};

export const onCloudChange = (cb) => cloud.onChange(cb);
