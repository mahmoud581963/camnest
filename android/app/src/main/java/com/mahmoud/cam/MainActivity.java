package com.mahmoud.cam;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(NativeGalleryPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
