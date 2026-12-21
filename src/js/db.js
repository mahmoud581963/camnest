// IndexedDB wrapper for photos/videos.
const NAME = 'camnest';
const STORE = 'media';
let dbp;

function open() {
  return (dbp ??= new Promise((resolve, reject) => {
    const r = indexedDB.open(NAME, 1);
    r.onupgradeneeded = () => {
      const s = r.result.createObjectStore(STORE, { keyPath: 'id' });
      s.createIndex('created', 'created');
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  }));
}

async function tx(mode, fn) {
  const d = await open();
  return new Promise((resolve, reject) => {
    const t = d.transaction(STORE, mode);
    const out = fn(t.objectStore(STORE));
    t.oncomplete = () => resolve(out?.result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}

const uid = () => globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2);

export async function add(item) {
  item.id ??= uid();
  item.created ??= Date.now();
  await tx('readwrite', (s) => s.put(item));
  return item;
}
export const get = (id) => tx('readonly', (s) => s.get(id));
export async function all() {
  return ((await tx('readonly', (s) => s.getAll())) || []).sort((a, b) => b.created - a.created);
}
export const remove = (ids) => tx('readwrite', (s) => { [].concat(ids).forEach((i) => s.delete(i)); });
export async function update(id, patch) {
  const it = await get(id);
  if (!it) return null;
  Object.assign(it, patch);
  await tx('readwrite', (s) => s.put(it));
  return it;
}
export const clear = () => tx('readwrite', (s) => s.clear());
