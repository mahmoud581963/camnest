// IndexedDB wrapper for photos/videos and user folders.
const NAME = 'camnest';
const MEDIA = 'media';
const FOLDERS = 'folders';
let dbp;

function open() {
  return (dbp ??= new Promise((resolve, reject) => {
    const r = indexedDB.open(NAME, 2);
    r.onupgradeneeded = () => {
      const d = r.result;
      const s = d.objectStoreNames.contains(MEDIA) ? r.transaction.objectStore(MEDIA) : d.createObjectStore(MEDIA, { keyPath: 'id' });
      if (!s.indexNames.contains('created')) s.createIndex('created', 'created');
      if (!s.indexNames.contains('folderId')) s.createIndex('folderId', 'folderId');
      if (!d.objectStoreNames.contains(FOLDERS)) {
        const f = d.createObjectStore(FOLDERS, { keyPath: 'id' });
        f.createIndex('created', 'created');
      }
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  }));
}

async function tx(store, mode, fn) {
  const d = await open();
  return new Promise((resolve, reject) => {
    const t = d.transaction(store, mode);
    const out = fn(t.objectStore(store));
    t.oncomplete = () => resolve(out?.result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}

const uid = () => globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2);

export async function add(item) {
  item.id ??= uid();
  item.created ??= Date.now();
  await tx(MEDIA, 'readwrite', (s) => s.put(item));
  return item;
}
export const get = (id) => tx(MEDIA, 'readonly', (s) => s.get(id));
export async function all() {
  return ((await tx(MEDIA, 'readonly', (s) => s.getAll())) || []).sort((a, b) => b.created - a.created);
}
export const remove = (ids) => tx(MEDIA, 'readwrite', (s) => { [].concat(ids).forEach((i) => s.delete(i)); });
export async function update(id, patch) {
  const it = await get(id);
  if (!it) return null;
  Object.assign(it, patch);
  await tx(MEDIA, 'readwrite', (s) => s.put(it));
  return it;
}
export const clear = () => tx(MEDIA, 'readwrite', (s) => s.clear());

export async function addFolder(name) {
  const folder = { id: uid(), name: name.trim(), created: Date.now() };
  await tx(FOLDERS, 'readwrite', (s) => s.put(folder));
  return folder;
}
export const getFolder = (id) => tx(FOLDERS, 'readonly', (s) => s.get(id));
export async function allFolders() {
  return ((await tx(FOLDERS, 'readonly', (s) => s.getAll())) || []).sort((a, b) => a.created - b.created);
}
export const removeFolder = (id) => tx(FOLDERS, 'readwrite', (s) => s.delete(id));
export async function folderMedia(folderId) {
  return (await all()).filter((item) => item.folderId === folderId);
}
