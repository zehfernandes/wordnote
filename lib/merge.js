// Per notebook, the record with the newest lastModified wins (deletions are
// records too). Returns the cloud document to write, the records to apply
// locally, and whether the cloud copy changed.
export const mergeRecords = (local, remote) => {
  const merged = { ...remote };
  const pull = [];
  let push = false;
  for (const id of new Set([...Object.keys(local), ...Object.keys(remote)])) {
    const l = local[id];
    const r = remote[id];
    if (l && (!r || l.lastModified > r.lastModified)) {
      merged[id] = l;
      push = true;
    } else if (r && (!l || r.lastModified > l.lastModified)) {
      pull.push(r);
    }
  }
  return { merged, pull, push };
};
