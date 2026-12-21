package com.mahmoud.cam;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;

import androidx.annotation.NonNull;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.PluginMethod;

import java.io.OutputStream;
import android.util.Base64;

@CapacitorPlugin(name = "NativeGallery")
public class NativeGalleryPlugin extends Plugin {
    @PluginMethod
    public void saveMedia(@NonNull PluginCall call) {
        String data = call.getString("data");
        String fileName = call.getString("fileName", "MahmoudCam-media");
        String albumName = call.getString("albumName", "General");
        String type = call.getString("type", "photo");
        String requestedMime = call.getString("mimeType");

        if (data == null || data.isEmpty()) {
            call.reject("Missing media data");
            return;
        }
        try {
            String base64 = data.contains(",") ? data.substring(data.indexOf(',') + 1) : data;
            byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
            boolean video = "video".equals(type);
            String mime = requestedMime == null || requestedMime.isEmpty() ? (video ? "video/mp4" : "image/jpeg") : requestedMime;
            String collectionName = video ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI.toString() : MediaStore.Images.Media.EXTERNAL_CONTENT_URI.toString();
            Uri collection = Uri.parse(collectionName);
            ContentResolver resolver = getContext().getContentResolver();
            ContentValues values = new ContentValues();
            values.put(MediaStore.MediaColumns.DISPLAY_NAME, fileName);
            values.put(MediaStore.MediaColumns.MIME_TYPE, mime);

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                String safeAlbum = albumName.replaceAll("[\\\\/:*?\"<>|]", "_").trim();
                if (safeAlbum.isEmpty()) safeAlbum = "General";
                values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/Mahmoud & Abdulhay/" + safeAlbum);
                values.put(MediaStore.MediaColumns.IS_PENDING, 1);
            }

            Uri uri = resolver.insert(collection, values);
            if (uri == null) {
                call.reject("Android could not create the gallery file");
                return;
            }
            try (OutputStream output = resolver.openOutputStream(uri)) {
                if (output == null) throw new IllegalStateException("Could not open gallery output");
                output.write(bytes);
                output.flush();
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentValues published = new ContentValues();
                published.put(MediaStore.MediaColumns.IS_PENDING, 0);
                resolver.update(uri, published, null, null);
            }
            JSObject result = new JSObject();
            result.put("uri", uri.toString());
            call.resolve(result);
        } catch (Exception error) {
            call.reject("Gallery save failed: " + error.getMessage(), error);
        }
    }
}
