package com.fifthsongs.winter;

import android.app.Activity;
import android.os.Bundle;
import android.os.Build;
import android.graphics.Insets;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.*;
import java.io.IOException;
import java.util.Collections;

public final class GameActivity extends Activity {
    private static final String ROOT = "https://winter.example/";
    private static final String START = ROOT+"index.html";
    private WebView game;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        game = new WebView(this);
        game.setBackgroundColor(0xff17263d);
        game.setLongClickable(false);
        game.setHapticFeedbackEnabled(false);
        game.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true); settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setTextZoom(100);
        settings.setSupportZoom(false);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        game.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest req) {
                return !START.equals(req.getUrl().toString());
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest req) {
                String url=req.getUrl().toString();
                if(url.startsWith(ROOT)) {
                    String file=url.substring(ROOT.length());
                    boolean html="index.html".equals(file);
                    if(html || file.matches("[a-z]+[.]png")){
                        try{
                            return new WebResourceResponse(html?"text/html":"image/png",html?"utf-8":null,
                                200,"OK",Collections.singletonMap("Cache-Control","no-store"),getAssets().open(file));
                        }catch(IOException ignored){}
                    }
                }
                return new WebResourceResponse("text/plain","utf-8",404,"Not Found",null,null);
            }
        });
        setContentView(game);
        if(Build.VERSION.SDK_INT>=30) {
            game.setOnApplyWindowInsetsListener((v,insets)->{
                Insets pad=insets.getInsets(WindowInsets.Type.displayCutout());
                v.setPadding(pad.left,pad.top,pad.right,pad.bottom);
                return insets;
            });
        }
        immersive();
        game.loadUrl(START);
    }
    private void immersive(){
        if(Build.VERSION.SDK_INT>=30){
            WindowInsetsController ctl=getWindow().getInsetsController();
            if(ctl!=null){
                ctl.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                ctl.hide(WindowInsets.Type.systemBars());
            }
        }else{
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN |
              View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }
    @Override public void onWindowFocusChanged(boolean focused){
        super.onWindowFocusChanged(focused);
        if(focused)immersive();
    }
    @Override public void onBackPressed(){
        game.evaluateJavascript("typeof gameBack==='function' && gameBack()", value->{
            if(!"true".equals(value))finish();
        });
    }
    @Override protected void onPause(){
        game.evaluateJavascript("if(typeof persist==='function'){stop();persist()}",null);
        game.onPause();super.onPause();
    }
    @Override protected void onResume(){super.onResume();game.onResume();}
    @Override protected void onDestroy(){game.destroy();super.onDestroy();}
}

