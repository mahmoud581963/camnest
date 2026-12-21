// Native Android gallery bridge. In the browser this safely becomes a no-op.
let albumCache = new Map();

function nativeMedia() {
  const cap = globalThis.Capacitor;
  if (!cap?.isNativePlatform?.()) return null;
  return cap?.Plugins?.Media || cap?.registerPlugin?.('Media');
}

function dataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function albumIdentifier(media, name) {
  if (albumCache.has(name)) return albumCache.get(name);
  const { albums = [] } = await media.getAlbums();
  const path = (await media.getAlbumsPath?.())?.path || '';
  let album = albums.find((a) => a.name === name && (!path || String(a.identifier).startsWith(path)));
  if (!album) {
    await media.createAlbum({ name });
    const updated = await media.getAlbums();
    album = updated.albums?.find((a) => a.name === name && (!path || String(a.identifier).startsWith(path))) || updated.albums?.find((a) => a.name === name);
  }
  if (!album?.identifier) throw new Error('Album could not be created');
  albumCache.set(name, album.identifier);
  return album.identifier;
}

export async function saveToNativeGallery(blob, albumName, type, filename) {
  const media = nativeMedia();
  if (!media || !albumName || !blob) return false;
  try {
    const albumIdentifier = await albumIdentifier(media, albumName);
    const path = await dataUrl(blob);
    const opts = { path, albumIdentifier, fileName: filename };
    if (type === 'video') await media.saveVideo(opts);
    else await media.savePhoto(opts);
    return true;
  } catch (error) {
    console.warn('Native gallery save failed; local app copy is still available.', error);
    return false;
  }
}
