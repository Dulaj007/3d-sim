/**
 * Files the visitor brought along (models and environment maps).
 *
 * The scene only stores the id of a file. The file itself stays here, and a
 * copy goes into IndexedDB so the scene survives a reload. Nothing is uploaded.
 */
export type Asset = { id: string; name: string; blob: Blob };

const assets = new Map<string, Asset & { url: string }>();

export function registerAsset(name: string, blob: Blob, id: string = crypto.randomUUID()): string {
  if (!assets.has(id)) assets.set(id, { id, name, blob, url: URL.createObjectURL(blob) });
  return id;
}

export const getAsset = (id: string) => assets.get(id);
export const assetUrl = (id: string) => assets.get(id)?.url;

/** Frees all files that are not used any more. */
export function keepOnly(ids: Set<string>) {
  for (const [id, { url }] of assets) {
    if (ids.has(id)) continue;
    URL.revokeObjectURL(url);
    assets.delete(id);
  }
}
