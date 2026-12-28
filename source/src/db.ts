import { parse, type State } from "./game.ts";
let db: IDBDatabase;
export async function open(name = "xiaoman-creek") {
  db = await new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(name, 1);
    req.onupgradeneeded = () => req.result.createObjectStore("farm");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
export function read(key: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const r = db.transaction("farm").objectStore("farm").get(key);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
export function prefs(v: unknown) {
  db.transaction("farm", "readwrite").objectStore("farm").put(v, "prefs");
}
export function save(
  base: State | undefined,
  next: State,
  mode: string,
  broken?: unknown,
) {
  const val = parse(next);
  return new Promise<State>((resolve, reject) => {
    const tx = db.transaction("farm", "readwrite"),
      store = tx.objectStore("farm"),
      req = store.get("main");
    let error = "保存失败，请检查可用空间";
    tx.onabort = () => reject(Error(error));
    tx.oncomplete = () => resolve(val);
    req.onsuccess = () => {
      const raw = req.result;
      if (
        base
          ? raw?.revision !== base.revision ||
            raw?.farmId !== base.farmId ||
            raw?.d !== base.d
          : JSON.stringify(raw) !== JSON.stringify(broken)
      ) {
        error = "另一页面已保存，请重载最新档";
        tx.abort();
        return;
      }
      val.revision = (base?.revision ?? 0) + 1;
      if (raw !== undefined) {
        if (base) store.put(raw, "previous");
        if (raw.schemaVersion === 1) store.put(raw, "migration");
        if (mode === "import") store.put(raw, "before");
        if (mode === "sleep") {
          const r = store.get("nights");
          r.onsuccess = () =>
            store.put([raw, ...(r.result || [])].slice(0, 3), "nights");
        }
      }
      store.put(val, "main");
    };
  });
}
