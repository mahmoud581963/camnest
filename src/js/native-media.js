// Native Android gallery bridge. Browser builds safely fall back to IndexedDB.
function nativeGallery() {
  const cap = globalThis.Capacitor;
  if (!cap) return null;
  return cap?.Plugins?.NativeGallery || cap?.registerPlugin?.('NativeGallery');
}

function dataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function saveToNativeGallery(blob, albumName, type, filename) {
  const gallery = nativeGallery();
  if (!gallery || !albumName || !blob) return false;
  try {
    await gallery.saveMedia({
      data: await dataUrl(blob),
      albumName,
      type,
      mimeType: blob.type || (type === 'video' ? 'video/webm' : 'image/jpeg'),
      fileName: filename,
    });
    return true;
  } catch (error) {
    console.warn('Native gallery save failed; local app copy is still available.', error);
    return false;
  }
}
