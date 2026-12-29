package es.laplaceta.banco;

import android.app.Activity;
import android.app.KeyguardManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.os.SystemClock;
import android.view.Gravity;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.nfc.NdefMessage;
import android.nfc.NdefRecord;
import android.nfc.NfcAdapter;
import android.nfc.Tag;
import android.nfc.tech.Ndef;
import android.provider.Settings;
import android.view.Window;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.view.View;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {

    private static final String HOME = BuildConfig.APP_URL;
    private static final String UA_MARK = " BancoPlacetaApp/" + BuildConfig.VERSION_NAME;
    private static final int REQ_FILE = 78;
    private android.webkit.ValueCallback<Uri[]> fileCallback;
    private android.app.AlertDialog updateDialog;

    private static final int REQ_UNLOCK = 77;
    private static final long LOCK_AFTER_MS = 60_000;

    private WebView web;
    private String homeHost;
    private FrameLayout root;
    private LinearLayout lockView;
    private KeyguardManager km;
    private boolean locked = false;
    private boolean wantRead = false; // «Cobrar con NFC»: lectura de etiquetas y tarjetas virtuales
    private boolean updateOffered = false;
    private static final int BRAND = 0xFF4B0096;
    private volatile boolean trusted = false; // la página actual es nuestro backend (no PlacetaID ni otra)
    private long leftAt = -1; // -1 = arranque en frío

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        // Banca: sin capturas de pantalla ni vista previa en "recientes".
        getWindow().setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE);

        homeHost = Uri.parse(HOME).getHost();

        web = new WebView(this);
        web.setLayoutParams(new FrameLayout.LayoutParams(-1, -1));
        web.setBackgroundColor(BRAND);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        km = (KeyguardManager) getSystemService(KEYGUARD_SERVICE);
        root = new FrameLayout(this);
        root.addView(web);
        buildLockView();
        root.addView(lockView);
        setContentView(root);
        applyInsets();
        applyBars(BRAND, true);
        // Atrás (gesto o botón) en Android 13 o superior.
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, () -> { if (!locked && web.canGoBack()) web.goBack(); else finish(); });

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setTextZoom(100);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setUserAgentString(s.getUserAgentString() + UA_MARK);

        CookieManager cm = CookieManager.getInstance();
        cm.setAcceptCookie(true);
        cm.setAcceptThirdPartyCookies(web, false);

        web.addJavascriptInterface(new Bridge(), "PlacetaApp");
        s.setSupportMultipleWindows(true);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        web.setWebChromeClient(new WebChromeClient() {
            // window.open / target="_blank": se abre en esta misma ventana, nunca en el navegador.
            @Override
            public boolean onCreateWindow(WebView v, boolean isDialog, boolean isUserGesture, android.os.Message resultMsg) {
                WebView tmp = new WebView(MainActivity.this);
                tmp.setWebViewClient(new WebViewClient() {
                    @Override
                    public boolean shouldOverrideUrlLoading(WebView t, WebResourceRequest r) {
                        Uri u = r.getUrl();
                        if (stayInApp(web, u, false, isUserGesture)) web.loadUrl(u.toString());
                        return true;
                    }
                });
                ((WebView.WebViewTransport) resultMsg.obj).setWebView(tmp);
                resultMsg.sendToTarget();
                return true;
            }

            // Selector de archivos (subida del logo). Solo en páginas de nuestro backend.
            @Override
            public boolean onShowFileChooser(WebView v, android.webkit.ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (!trusted) return false;
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = cb;
                try {
                    startActivityForResult(params.createIntent(), REQ_FILE);
                } catch (Exception e) {
                    fileCallback = null;
                    return false;
                }
                return true;
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageStarted(WebView v, String url, android.graphics.Bitmap f) {
                String h = Uri.parse(url).getHost();
                trusted = h != null && h.equals(homeHost);
                applyBars(BRAND, true); // azul de acceso hasta que la app fije su tema
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !stayInApp(v, r.getUrl(), r.isRedirect(), r.hasGesture());
            }

            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) showOffline();
            }
        });

        if (b != null) web.restoreState(b); else web.loadUrl(HOME);
    }

    /**
     * Todo el acceso con PlacetaID ocurre dentro de la app. Solo se sale a otra app (Chrome, correo, teléfono…) cuando la persona
     * toca un enlace a un sitio ajeno desde una página nuestra. Las redirecciones, y cualquier paso del inicio de sesión
     * (PlacetaID, proveedores de identidad), se quedan en la app: así la sesión se abre aquí y no en el navegador.
     */
    private boolean stayInApp(WebView v, Uri u, boolean redirect, boolean gesture) {
        String sch = u.getScheme(), host = u.getHost();
        if ("mailto".equals(sch) || "tel".equals(sch) || "sms".equals(sch)) { openExternal(u); return false; }
        if (!"https".equals(sch) || host == null) return false; // intent:, market:, http: … no se abren
        if (isAllowed(u)) return true;
        if (redirect || !gesture || !trusted) return true; // flujo de acceso (PlacetaID y proveedores): se queda en la app
        openExternal(u); // enlace pulsado en nuestra web hacia un sitio ajeno
        return false;
    }

    private void openExternal(Uri u) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
    }

    /** Dentro de la app: tu backend y PlacetaID. Todo lo demás se abre fuera. */
    private boolean isAllowed(Uri u) {
        String sch = u.getScheme(), host = u.getHost();
        if (sch == null || host == null) return false;
        if (!"https".equals(sch)) return false;
        if (host.equals(homeHost) || host.equals(BuildConfig.LOGIN_HOST)) return true;
        // Transición de dominios: se admiten también los anteriores para que el acceso no se rompa durante el cambio.
        if (host.equals("bancoplaceta27.vercel.app") || host.equals("placetaid-web-plan2027.vercel.app")
                || host.equals("banco.laplaceta.org") || host.equals("id27.laplaceta.org")) return true;
        // Web pública del Grupo (textos legales, ayuda, contacto): se queda dentro de la app.
        if (host.equals("laplaceta.org") || host.equals("www.laplaceta.org")) return true;
        return false;
    }

    private void showOffline() {
        String html = "<html><head><meta name='viewport' content='width=device-width,initial-scale=1'></head>"
                + "<body style='font-family:sans-serif;background:#F7F6FB;color:#4B0096;display:flex;"
                + "flex-direction:column;align-items:center;justify-content:center;height:100vh;margin:0;padding:24px;text-align:center'>"
                + "<h2>Sin conexión</h2><p>No se ha podido conectar con el banco. Revisa tu internet.</p>"
                + "<a href='" + HOME + "' style='margin-top:16px;background:#4B0096;color:#fff;padding:14px 28px;"
                + "border-radius:12px;text-decoration:none;font-weight:700'>Reintentar</a></body></html>";
        web.loadDataWithBaseURL(HOME, html, "text/html", "utf-8", null);
    }

    // ---- Bloqueo con el PIN / patrón / huella del móvil (mientras haya una sesión abierta) ----
    private void buildLockView() {
        lockView = new LinearLayout(this);
        lockView.setOrientation(LinearLayout.VERTICAL);
        lockView.setGravity(Gravity.CENTER);
        lockView.setBackgroundColor(BRAND);
        lockView.setPadding(64, 64, 64, 64);
        lockView.setVisibility(View.GONE);
        lockView.setClickable(true);
        TextView t = new TextView(this);
        t.setText("Banco de La Placeta");
        t.setTextColor(Color.WHITE);
        t.setTextSize(26);
        t.setTypeface(Typeface.DEFAULT_BOLD);
        t.setGravity(Gravity.CENTER);
        TextView s = new TextView(this);
        s.setText("App bloqueada. Confirma que eres tú para continuar.");
        s.setTextColor(0xCCFFFFFF);
        s.setTextSize(16);
        s.setGravity(Gravity.CENTER);
        s.setPadding(0, 24, 0, 48);
        Button b = new Button(this);
        b.setText("Desbloquear");
        b.setAllCaps(false);
        b.setOnClickListener(v -> authenticate());
        lockView.addView(t);
        lockView.addView(s);
        lockView.addView(b);
    }

    private boolean hasRemembered() {
        String c = CookieManager.getInstance().getCookie(HOME);
        return c != null && c.contains("sess=");
    }

    private boolean shouldLock() {
        if (!hasRemembered()) return false;
        if (km == null || !km.isDeviceSecure()) return false;
        return leftAt < 0 || SystemClock.elapsedRealtime() - leftAt > LOCK_AFTER_MS;
    }

    private void lock() {
        locked = true;
        lockView.setVisibility(View.VISIBLE);
        web.setVisibility(View.INVISIBLE);
        authenticate();
    }

    private void unlock() {
        locked = false;
        lockView.setVisibility(View.GONE);
        web.setVisibility(View.VISIBLE);
        leftAt = SystemClock.elapsedRealtime();
    }

    private void authenticate() {
        Intent i = km == null ? null : km.createConfirmDeviceCredentialIntent("Banco La Placeta", "Confirma que eres tú");
        if (i == null) { unlock(); return; }
        try { startActivityForResult(i, REQ_UNLOCK); } catch (Exception e) { unlock(); }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == REQ_UNLOCK && res == RESULT_OK) unlock();
        if (req == REQ_FILE && fileCallback != null) {
            fileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
            fileCallback = null;
        }
    }

    private void applyBars(int color, boolean lightIcons) {
        runOnUiThread(() -> {
            Window w = getWindow();
            if (root != null) root.setBackgroundColor(color); // fondo tras las barras en Android 15+
            w.setStatusBarColor(color);
            w.setNavigationBarColor(color);
            View dv = w.getDecorView();
            int f = dv.getSystemUiVisibility();
            if (Build.VERSION.SDK_INT >= 23) f = lightIcons ? (f & ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR) : (f | View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
            if (Build.VERSION.SDK_INT >= 26) f = lightIcons ? (f & ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR) : (f | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
            dv.setSystemUiVisibility(f);
            web.setBackgroundColor(color);
        });
    }

    /** Puente JS ↔ nativo. Solo responde si la página actual es tu backend. */
    private class Bridge {
        @JavascriptInterface
        public void setBars(boolean dark) {
            if (!trusted) return;
            applyBars(dark ? 0xFF000000 : 0xFFFFFFFF, dark);
        }

        /** none | off | nohce | ready */
        @JavascriptInterface
        public String nfcState() {
            if (!trusted) return "none";
            NfcAdapter a = NfcAdapter.getDefaultAdapter(MainActivity.this);
            if (a == null) return "none";
            if (!a.isEnabled()) return "off";
            if (!getPackageManager().hasSystemFeature(PackageManager.FEATURE_NFC_HOST_CARD_EMULATION)) return "nohce";
            return "ready";
        }

        @JavascriptInterface
        public void nfcArm(String token, int seconds) {
            if (!trusted || locked) return;
            NfcPayService.arm(token, seconds);
            NfcPayService.onRead = () -> runOnUiThread(() ->
                    web.evaluateJavascript("window.dispatchEvent(new Event('pz-nfc-read'))", null));
        }

        /** Lector NFC nativo para «Cobrar con NFC»: lee etiquetas NDEF (Placeta Tap) y tarjetas virtuales. Avisa con el evento `pz-nfc-tag`. */
        @JavascriptInterface
        public void nfcRead(boolean on) {
            if (!trusted || locked) return;
            wantRead = on;
            runOnUiThread(() -> {
                if (!on) { stopReader(); return; }
                NfcAdapter a = NfcAdapter.getDefaultAdapter(MainActivity.this);
                if (a == null || !a.isEnabled()) {
                    Toast.makeText(MainActivity.this, "Activa el NFC del móvil para cobrar.", Toast.LENGTH_LONG).show();
                    return;
                }
                startReader();
            });
        }

        @JavascriptInterface
        public void nfcDisarm() {
            NfcPayService.disarm();
        }

        @JavascriptInterface
        public void nfcSettings() {
            if (!trusted) return;
            try {
                startActivity(new Intent(Settings.ACTION_NFC_SETTINGS));
            } catch (Exception ignored) {
            }
        }

        /** Guardado de CSV/extractos (los enlaces blob: no funcionan en un WebView). */
        @JavascriptInterface
        public void saveFile(String name, String text, String mime) {
            if (!trusted) return;
            try {
                String safe = name == null ? "archivo.csv" : name.replaceAll("[^A-Za-z0-9._-]", "_");
                byte[] data = text.getBytes(StandardCharsets.UTF_8);
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.Downloads.DISPLAY_NAME, safe);
                    v.put(MediaStore.Downloads.MIME_TYPE, mime == null ? "text/csv" : mime.split(";")[0]);
                    v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                    Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    try (OutputStream o = getContentResolver().openOutputStream(uri)) {
                        o.write(data);
                    }
                } else {
                    File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                    try (OutputStream o = new FileOutputStream(new File(dir, safe))) {
                        o.write(data);
                    }
                }
                toast("Guardado en Descargas: " + safe);
            } catch (Exception e) {
                toast("No se ha podido guardar el archivo");
            }
        }
    }

    private void toast(final String m) {
        runOnUiThread(() -> Toast.makeText(MainActivity.this, m, Toast.LENGTH_LONG).show());
    }

    // Desde Android 15 la app dibuja de borde a borde: se deja hueco para barras, muesca y teclado.
    @SuppressWarnings("deprecation")
    private void applyInsets() {
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        else return; // versiones anteriores ya respetan las barras
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            android.graphics.Insets i = insets.getInsets(android.view.WindowInsets.Type.systemBars()
                    | android.view.WindowInsets.Type.displayCutout() | android.view.WindowInsets.Type.ime());
            v.setPadding(i.left, i.top, i.right, i.bottom);
            return android.view.WindowInsets.CONSUMED;
        });
    }

    // ---- Actualizaciones: el servidor indica la versión mínima y la última publicada ----
    private void checkUpdate() {
        new Thread(() -> {
            java.net.HttpURLConnection c = null;
            try {
                c = (java.net.HttpURLConnection) new java.net.URL(HOME + "/api/app/version").openConnection();
                c.setConnectTimeout(5000);
                c.setReadTimeout(5000);
                c.setInstanceFollowRedirects(false);
                if (c.getResponseCode() != 200) return;
                java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
                try (java.io.InputStream in = c.getInputStream()) {
                    byte[] buf = new byte[512];
                    for (int n; out.size() < 4096 && (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
                }
                org.json.JSONObject j = new org.json.JSONObject(out.toString("UTF-8"));
                boolean required = BuildConfig.VERSION_CODE < j.optInt("minimo", 0);
                boolean available = BuildConfig.VERSION_CODE < j.optInt("ultima", 0);
                if (required || (available && !updateOffered)) runOnUiThread(() -> showUpdate(required));
            } catch (Exception ignored) { // sin conexión: no se molesta
            } finally {
                if (c != null) c.disconnect();
            }
        }).start();
    }

    private void showUpdate(boolean required) {
        if (isFinishing() || isDestroyed() || (updateDialog != null && updateDialog.isShowing())) return;
        updateOffered = true;
        android.app.AlertDialog.Builder d = new android.app.AlertDialog.Builder(this)
                .setTitle(required ? "Actualiza la app" : "Hay una versión nueva")
                .setMessage(required ? "Para seguir usando el banco necesitas la última versión." : "Actualiza para tener las últimas mejoras.")
                .setCancelable(!required)
                .setPositiveButton("Actualizar", (x, w) -> openStore());
        if (!required) d.setNegativeButton("Ahora no", null);
        updateDialog = d.show();
    }

    private void openStore() {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + getPackageName())));
        } catch (Exception e) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=" + getPackageName())));
            } catch (Exception ignored) {
                toast("Abre Google Play para actualizar");
            }
        }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    private void startReader() {
        try {
            NfcAdapter a = NfcAdapter.getDefaultAdapter(this);
            if (a == null || !a.isEnabled()) return;
            a.enableReaderMode(this, this::onTag,
                    NfcAdapter.FLAG_READER_NFC_A | NfcAdapter.FLAG_READER_NFC_B | NfcAdapter.FLAG_READER_NFC_F | NfcAdapter.FLAG_READER_NFC_V, null);
        } catch (Exception ignored) {
        }
    }

    private void stopReader() {
        try {
            NfcAdapter a = NfcAdapter.getDefaultAdapter(this);
            if (a != null) a.disableReaderMode(this);
        } catch (Exception ignored) {
        }
    }

    /** Una etiqueta o tarjeta virtual se ha acercado: se lee su mensaje NDEF y se entrega a la página. */
    private void onTag(Tag tag) {
        String raw = "";
        try {
            Ndef nd = Ndef.get(tag);
            if (nd != null) {
                nd.connect();
                try {
                    NdefMessage m = nd.getNdefMessage();
                    if (m != null) raw = textOf(m);
                } finally {
                    try { nd.close(); } catch (Exception ignored) { }
                }
            }
        } catch (Exception ignored) {
        }
        StringBuilder id = new StringBuilder();
        byte[] b = tag.getId();
        if (b != null) for (int i = 0; i < b.length; i++) id.append(i > 0 ? ":" : "").append(String.format("%02x", b[i] & 0xFF));
        final String js = "window.dispatchEvent(new CustomEvent('pz-nfc-tag',{detail:{raw:" + JSONObject.quote(raw) + ",serial:" + JSONObject.quote(id.toString()) + "}}))";
        runOnUiThread(() -> { if (wantRead && trusted && !locked) web.evaluateJavascript(js, null); });
    }

    private static String textOf(NdefMessage m) {
        for (NdefRecord r : m.getRecords()) {
            byte[] p = r.getPayload();
            if (p == null || p.length == 0) continue;
            short tnf = r.getTnf();
            if (tnf == NdefRecord.TNF_MIME_MEDIA) return new String(p, StandardCharsets.UTF_8);
            if (tnf == NdefRecord.TNF_WELL_KNOWN) {
                if (java.util.Arrays.equals(r.getType(), NdefRecord.RTD_URI)) {
                    Uri u = r.toUri();
                    if (u != null) return u.toString();
                } else if (java.util.Arrays.equals(r.getType(), NdefRecord.RTD_TEXT)) {
                    int lang = p[0] & 0x3F;
                    if (p.length > lang + 1) return new String(p, lang + 1, p.length - lang - 1, StandardCharsets.UTF_8);
                }
            }
        }
        return "";
    }

    @Override
    protected void onPause() {
        super.onPause();
        stopReader();
        CookieManager.getInstance().flush();
        web.onPause();
        NfcPayService.disarm(); // el token NFC solo vale con la app abierta
        if (!locked) leftAt = SystemClock.elapsedRealtime();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        if (wantRead && !locked) startReader();
        if (!locked && shouldLock()) lock();
        checkUpdate();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
