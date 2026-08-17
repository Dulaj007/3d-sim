import { Asset, getAsset, registerAsset } from "./assets";
import { usedAssets } from "./project";
import type { SceneDocument, View } from "./types";

type Saved = { scene: SceneDocument; view: View };

const open = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("threejs-layout", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("scene");
      request.result.createObjectStore("assets");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const result = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

/** Keeps the scene and its files in this browser. */
export async function saveScene(saved: Saved): Promise<void> {
  const db = await open();
  const transaction = db.transaction(["scene", "assets"], "readwrite");
  const store = transaction.objectStore("assets");
  const used = usedAssets(saved.scene);
  const stored = new Set((await result(store.getAllKeys())).map(String));

  // Files never change, so only new ones are written
  for (const id of used) {
    const asset = getAsset(id);
    if (asset && !stored.has(id)) store.put({ id, name: asset.name, blob: asset.blob } satisfies Asset, id);
  }
  for (const id of stored) if (!used.has(id)) store.delete(id);
  transaction.objectStore("scene").put(saved, "current");

  await new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
  db.close();
}

export async function loadScene(): Promise<Saved | null> {
  const db = await open();
  const transaction = db.transaction(["scene", "assets"], "readonly");
  const [saved, files] = await Promise.all([
    result<Saved | undefined>(transaction.objectStore("scene").get("current")),
    result<Asset[]>(transaction.objectStore("assets").getAll()),
  ]);
  db.close();
  if (!saved?.scene.objects.length) return null;
  files.forEach(({ id, name, blob }) => registerAsset(name, blob, id));
  return saved;
}
