import { Asset } from 'expo-asset';

/** Web: assets are served over HTTP by the bundler / static host. */
export async function loadAssetBytes(mod: number): Promise<Uint8Array> {
  const res = await fetch(Asset.fromModule(mod).uri);
  if (!res.ok) throw new Error(`Failed to load sample (${res.status})`);
  return new Uint8Array(await res.arrayBuffer());
}
