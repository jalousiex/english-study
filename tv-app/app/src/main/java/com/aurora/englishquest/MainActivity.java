package com.aurora.englishquest;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.util.Log;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * 英语冒险岛 · 电视端容器
 *
 * 适配对象：腾讯极光盒子5Pro（RK3588S-D / Android 12 / 蓝牙语音遥控器 / 8K 输出）
 *
 * 设计要点：
 *  1. 全屏沉浸 + 强制横屏 + 屏幕常亮，符合 10-foot 电视体验；
 *  2. 不依赖触屏：dispatchKeyEvent 把 D-pad / OK / 返回 / 菜单 / 语音键
 *     直接转成 JS 调用，绕开不同 WebView 版本对 KeyEvent 派发的差异；
 *  3. 朗读：网页优先播在线真人词典音频，本类提供高质量系统 TTS 兜底
 *     （自动挑选更优引擎、AudioAttributes 走媒体通道、支持慢速与例句）；
 *  4. 语音识别：蓝牙语音遥控器的麦克风由系统独占，App 只能拿到「识别后的文字」，
 *     因此通过 SpeechRecognizer / 系统语音助手 / 隐藏输入框上屏 三条通道把文本
 *     回传给网页评分；
 *  5. 页面、词库、音效、进度全部在 assets 内，断网也能玩。
 */
public class MainActivity extends Activity {

    private static final String TAG = "EnglishQuestTV";
    private static final String GAME_URL = "file:///android_asset/index.html";
    private static final int REQ_RECORD_AUDIO = 1001;
    private static final int REQ_RECOGNIZE = 2001;

    private WebView web;
    private TextToSpeech tts;
    private volatile boolean ttsReady = false;

    private SpeechRecognizer sr;
    private String pendingLang = "en-US";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
        hideSystemBars();

        web = new WebView(this);
        setContentView(web);
        configureWebView();

        initTts();
        web.loadUrl(GAME_URL);
    }

    /* ---------------- WebView ---------------- */
    @SuppressLint("SetJavaScriptEnabled")
    private void configureWebView() {
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);              // localStorage：最高分 / 错词本 / 设置
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setMediaPlaybackRequiresUserGesture(false); // Web Audio / 在线音频可直接播放
        s.setTextZoom(100);                          // 禁止系统字体缩放破坏固定画布
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            // 允许 file:// 页面加载在线真人发音音频
            s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        }

        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0
                && Build.VERSION.SDK_INT >= Build.VERSION_CODES.KITKAT) {
            WebView.setWebContentsDebuggingEnabled(true);
        }

        web.setBackgroundColor(0xFF04061A);
        web.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setHorizontalScrollbarOverlay(false);
        web.setLongClickable(false);
        web.setOnLongClickListener(v -> true);      // 屏蔽长按选择菜单
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, String url) {
                // 站内 file:// 自己处理；在线音频由 <audio> 加载，不走页面跳转
                return !url.startsWith("file:///android_asset/");
            }
        });
        web.setWebChromeClient(new WebChromeClient());

        Bridge bridge = new Bridge();
        web.addJavascriptInterface(bridge, "AndroidTTS");
        web.addJavascriptInterface(bridge, "AndroidApp");
        web.requestFocus(View.FOCUS_DOWN);
    }

    /* ==========================================================
       高质量系统 TTS（在线真人音频失败时的兜底）
       ========================================================== */
    private void initTts() {
        String engine = pickBestEngine();
        TextToSpeech.OnInitListener listener = status -> {
            if (status != TextToSpeech.SUCCESS || tts == null) {
                Log.w(TAG, "TTS 初始化失败");
                return;
            }
            int r = tts.setLanguage(Locale.US);
            ttsReady = (r != TextToSpeech.LANG_MISSING_DATA
                    && r != TextToSpeech.LANG_NOT_SUPPORTED);
            if (ttsReady) {
                tts.setPitch(1.0f);
                Log.i(TAG, "英文 TTS 就绪，引擎：" + (engine == null ? "系统默认" : engine));
            } else {
                Log.w(TAG, "系统缺少英文语音数据，可在 设置→系统→语言与输入法 中安装");
            }
        };
        try {
            tts = (engine == null)
                    ? new TextToSpeech(getApplicationContext(), listener)
                    : new TextToSpeech(getApplicationContext(), listener, engine);
        } catch (Exception e) {
            Log.w(TAG, "指定 TTS 引擎失败，回退系统默认", e);
            tts = new TextToSpeech(getApplicationContext(), listener);
        }
    }

    /** 在已安装引擎中挑一个更可能是高音质的（讯飞/Google/百度/思必驰等） */
    private String pickBestEngine() {
        TextToSpeech probe = null;
        try {
            probe = new TextToSpeech(getApplicationContext(), null);
            List<TextToSpeech.EngineInfo> engines = probe.getEngines();
            if (engines == null || engines.isEmpty()) return null;
            String[] prefer = {"google", "iflytek", "xfyun", "baidu", "aispeech", "sogou", "nuance"};
            for (String p : prefer) {
                for (TextToSpeech.EngineInfo e : engines) {
                    if (e.name != null && e.name.toLowerCase(Locale.ROOT).contains(p)) return e.name;
                }
            }
        } catch (Exception e) {
            Log.w(TAG, "枚举 TTS 引擎失败，使用系统默认", e);
        } finally {
            if (probe != null) { try { probe.shutdown(); } catch (Exception ignored) {} }
        }
        return null;
    }

    private void doSpeak(String text, int slow) {
        if (text == null || text.isEmpty() || !ttsReady || tts == null) return;
        tts.setSpeechRate(slow == 1 ? 0.62f : 0.92f);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            AudioAttributes aa = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                    .build();
            tts.setAudioAttributes(aa);
            Bundle p = new Bundle();
            p.putInt(TextToSpeech.KEY_PARAM_STREAM, AudioManager.STREAM_MUSIC);
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, p, "eq_utterance");
        } else {
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, null);
        }
    }

    /* ==========================================================
       语音识别：把「识别后的文字」回传给网页评分
       ========================================================== */
    private Intent buildRecognizerIntent(String lang) {
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, lang);
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5);
        i.putExtra(RecognizerIntent.EXTRA_PROMPT, "请读出屏幕上的英文单词");
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 1200L);
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS, 1200L);
        return i;
    }

    private void startListening(String lang) {
        pendingLang = (lang == null || lang.isEmpty()) ? "en-US" : lang;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
                && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_RECORD_AUDIO);
            sendVoiceStatus("need_permission");
            return;
        }

        Intent intent = buildRecognizerIntent(pendingLang);
        if (!SpeechRecognizer.isRecognitionAvailable(this)) {
            // 没有语音识别服务：尝试拉起系统语音助手界面
            try {
                startActivityForResult(intent, REQ_RECOGNIZE);
                sendVoiceStatus("listening");
            } catch (Exception e) {
                Log.w(TAG, "系统语音识别不可用", e);
                sendVoiceStatus("unavailable");
            }
            return;
        }

        try {
            if (sr == null) {
                sr = SpeechRecognizer.createSpeechRecognizer(this);
                sr.setRecognitionListener(recognitionListener);
            }
            sr.startListening(intent);
            sendVoiceStatus("listening");
        } catch (Exception e) {
            Log.w(TAG, "启动 SpeechRecognizer 失败", e);
            sendVoiceStatus("unavailable");
        }
    }

    private final RecognitionListener recognitionListener = new RecognitionListener() {
        @Override public void onReadyForSpeech(Bundle params) { sendVoiceStatus("listening"); }
        @Override public void onBeginningOfSpeech() { sendVoiceStatus("listening"); }
        @Override public void onRmsChanged(float rmsdB) { }
        @Override public void onBufferReceived(byte[] buffer) { }
        @Override public void onEndOfSpeech() { sendVoiceStatus("thinking"); }
        @Override public void onError(int error) {
            String[] names = {"", "network_timeout", "network", "audio", "server",
                    "client", "speech_timeout", "no_match", "recognizer_busy", "insufficient_permissions"};
            String code = (error >= 1 && error < names.length) ? names[error] : "unknown";
            sendVoiceStatus("error:" + code);
        }
        @Override public void onResults(Bundle results) {
            ArrayList<String> list = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
            if (list != null && !list.isEmpty()) sendVoiceResult(list);
            else sendVoiceStatus("error:empty");
        }
        @Override public void onPartialResults(Bundle partialResults) { }
        @Override public void onEvent(int eventType, Bundle params) { }
    };

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_RECOGNIZE && resultCode == RESULT_OK && data != null) {
            ArrayList<String> list = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (list != null && !list.isEmpty()) sendVoiceResult(list);
            else sendVoiceStatus("error:empty");
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(requestCode, permissions, results);
        if (requestCode == REQ_RECORD_AUDIO) {
            if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) {
                sendVoiceStatus("permission_ok");
            } else {
                sendVoiceStatus("permission_denied");
            }
        }
    }

    private void sendVoiceResult(ArrayList<String> list) {
        JSONArray arr = new JSONArray();
        for (String s : list) arr.put(s);
        final String js = arr.toString();
        runOnUiThread(() -> evalJs("window.__voiceResult&&window.__voiceResult(" + js + ")"));
    }

    private void sendVoiceStatus(String status) {
        final String js = "window.__voiceStatus&&window.__voiceStatus(" + JSONObject.quote(status) + ")";
        runOnUiThread(() -> evalJs(js));
    }

    private void evalJs(String js) {
        if (web != null) web.evaluateJavascript(js, null);
    }

    /** 暴露给网页的原生能力 */
    private class Bridge {
        @JavascriptInterface
        public void speak(final String text, final int slow) {
            runOnUiThread(() -> doSpeak(text, slow));
        }

        @JavascriptInterface
        public void startVoice(final String lang) {
            runOnUiThread(() -> startListening(lang));
        }

        @JavascriptInterface
        public void stopVoice() {
            runOnUiThread(() -> { if (sr != null) { try { sr.stopListening(); } catch (Exception ignored) {} } });
        }

        @JavascriptInterface
        public boolean voiceAvailable() {
            return SpeechRecognizer.isRecognitionAvailable(MainActivity.this);
        }

        @JavascriptInterface
        public void exit() { runOnUiThread(MainActivity.this::finish); }

        @JavascriptInterface
        public void onReady() { Log.i(TAG, "游戏页面已加载完成"); }
    }

    /* ==========================================================
       遥控器按键：直接转发到 window.__remoteKey(key)
       消费掉事件，避免 WebView 自带空间导航造成双跳
       ========================================================== */
    @Override
    public boolean dispatchKeyEvent(KeyEvent ev) {
        String key = mapKey(ev.getKeyCode());
        if (key == null || web == null) return super.dispatchKeyEvent(ev);
        if (ev.getAction() == KeyEvent.ACTION_DOWN && ev.getRepeatCount() == 0) {
            sendRemoteKey(key);       // 语音键也会转成 "VOICE"，由网页决定是否开麦
        }
        return true;
    }

    private String mapKey(int code) {
        switch (code) {
            case KeyEvent.KEYCODE_DPAD_UP:       return "UP";
            case KeyEvent.KEYCODE_DPAD_DOWN:     return "DOWN";
            case KeyEvent.KEYCODE_DPAD_LEFT:     return "LEFT";
            case KeyEvent.KEYCODE_DPAD_RIGHT:    return "RIGHT";
            case KeyEvent.KEYCODE_DPAD_CENTER:
            case KeyEvent.KEYCODE_ENTER:
            case KeyEvent.KEYCODE_NUMPAD_ENTER:
            case KeyEvent.KEYCODE_SPACE:
            case KeyEvent.KEYCODE_BUTTON_A:      return "OK";
            case KeyEvent.KEYCODE_BACK:
            case KeyEvent.KEYCODE_BUTTON_B:
            case KeyEvent.KEYCODE_ESCAPE:        return "BACK";
            case KeyEvent.KEYCODE_MENU:
            case KeyEvent.KEYCODE_BUTTON_Y:      return "MENU";
            case KeyEvent.KEYCODE_DEL:           return "DEL";
            // 蓝牙语音遥控器的语音键，不同厂商上报的键码不同，常见的都接住
            case KeyEvent.KEYCODE_VOICE_ASSIST:
            case KeyEvent.KEYCODE_ASSIST:
            case KeyEvent.KEYCODE_SEARCH:        return "VOICE";
            default: break;
        }
        if (code >= KeyEvent.KEYCODE_1 && code <= KeyEvent.KEYCODE_4) {
            return String.valueOf(code - KeyEvent.KEYCODE_1 + 1);
        }
        if (code >= KeyEvent.KEYCODE_A && code <= KeyEvent.KEYCODE_Z) {
            return String.valueOf((char) ('A' + code - KeyEvent.KEYCODE_A));
        }
        return null;
    }

    private void sendRemoteKey(String key) {
        evalJs("window.__remoteKey && window.__remoteKey('" + key + "')");
    }

    @Override
    public void onBackPressed() { sendRemoteKey("BACK"); }

    /* ---------------- 生命周期 ---------------- */
    private void hideSystemBars() {
        View d = getWindow().getDecorView();
        int flags = View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY;
        d.setSystemUiVisibility(flags);
        d.setOnSystemUiVisibilityChangeListener(v -> hideSystemBars());
    }

    @Override public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBars();
    }

    @Override protected void onResume() {
        super.onResume();
        if (web != null) web.resumeTimers();
    }

    @Override protected void onPause() {
        if (web != null) web.pauseTimers();
        if (tts != null) tts.stop();
        if (sr != null) { try { sr.cancel(); } catch (Exception ignored) {} }
        super.onPause();
    }

    @Override protected void onDestroy() {
        if (tts != null) { tts.stop(); tts.shutdown(); tts = null; }
        if (sr != null) { try { sr.destroy(); } catch (Exception ignored) {} sr = null; }
        if (web != null) { web.destroy(); web = null; }
        super.onDestroy();
    }
}
