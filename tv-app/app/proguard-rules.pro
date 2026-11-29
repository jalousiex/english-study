# JavascriptInterface 方法必须保留，否则 release 包会被混淆掉导致无发音
-keepclassmembers class com.aurora.englishquest.MainActivity$Bridge {
    public *;
}
-keepattributes JavascriptInterface
-keepattributes *Annotation*
