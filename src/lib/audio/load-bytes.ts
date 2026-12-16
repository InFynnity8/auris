import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';

/** Native: make sure the bundled asset is on disk, then read its bytes. */
export async function loadAssetBytes(mod: number): Promise<Uint8Array> {
  const asset = Asset.fromModule(mod);
  if (!asset.localUri) await asset.downloadAsync();
  return new File(asset.localUri ?? asset.uri).bytes();
}
