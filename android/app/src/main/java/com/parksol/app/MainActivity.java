package com.parksol.app;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

import android.content.Intent;
import android.net.Uri;
import android.net.http.SslError;
import android.os.Bundle;
import android.webkit.SslErrorHandler;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import java.net.URISyntaxException;

public class MainActivity extends BridgeActivity {

    private int navigationDepth = 0;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        WebView webView = this.getBridge().getWebView();

        // Enable modern TLS / mixed content on older Android versions
        WebSettings settings = webView.getSettings();
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        settings.setDomStorageEnabled(true);
        settings.setJavaScriptEnabled(true);

        // Override WebViewClient after bridge is ready so SSL errors are bypassed
        webView.post(() -> webView.setWebViewClient(new BridgeWebViewClient(getBridge()) {
            @Override
            public void onReceivedSslError(WebView view, SslErrorHandler handler, SslError error) {
                handler.proceed();
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                
                // Check for non-standard schemes (intent://, geo:, tel:, mailto:, etc)
                if (!url.startsWith("http://") && !url.startsWith("https://")) {
                    try {
                        Intent intent = Intent.parseUri(url, Intent.URI_INTENT_SCHEME);
                        intent.addCategory(Intent.CATEGORY_BROWSABLE);
                        intent.setComponent(null);
                        intent.setSelector(null);

                        if (intent.resolveActivity(view.getContext().getPackageManager()) != null) {
                            view.getContext().startActivity(intent);
                            return true; // We handled it
                        } else {
                            // Try to find a fallback URL if provided in the intent
                            String fallbackUrl = intent.getStringExtra("browser_fallback_url");
                            if (fallbackUrl != null) {
                                view.loadUrl(fallbackUrl);
                                return true;
                            }
                        }
                    } catch (URISyntaxException e) {
                        // Invalid URI format
                    } catch (Exception e) {
                        // No activity found or other error
                    }
                }
                
                // Let the bridge handle it if we didn't
                return super.shouldOverrideUrlLoading(view, request);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                // Inject a navigation tracker into every page
                view.evaluateJavascript(
                    "if (!window.__parknetBackHandler) {" +
                    "  window.__parknetBackHandler = true;" +
                    "  window.__navDepth = 0;" +
                    "  var origPush = history.pushState;" +
                    "  history.pushState = function() {" +
                    "    window.__navDepth++;" +
                    "    return origPush.apply(this, arguments);" +
                    "  };" +
                    "  window.addEventListener('popstate', function() {" +
                    "    window.__navDepth = Math.max(0, window.__navDepth - 1);" +
                    "  });" +
                    "}", null);
            }
        }));
    }

    @Override
    public void onBackPressed() {
        WebView webView = this.getBridge().getWebView();
        if (webView == null) {
            super.onBackPressed();
            return;
        }

        // Check if we can go back using JS (works with Next.js client routing)
        webView.evaluateJavascript(
            "(function() {" +
            "  var depth = window.__navDepth || 0;" +
            "  var path = window.location.pathname;" +
            "  if (depth > 0 || (path !== '/' && path !== '')) {" +
            "    window.history.back();" +
            "    return 'back';" +
            "  }" +
            "  return 'exit';" +
            "})()",
            result -> {
                // result comes as "\"back\"" or "\"exit\""
                if (result == null || result.contains("exit")) {
                    runOnUiThread(() -> {
                        // Move app to background instead of destroying it
                        moveTaskToBack(true);
                    });
                }
            }
        );
    }
}
