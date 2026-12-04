/* DAILY SCREEN — PWA 登録スクリプト (全ページ共通)
   Service Worker の登録と、対応ブラウザでのインストール導線だけを行う。
   ログイン等は一切不要。 */
(function () {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      // sw.js はサイトルート (/daily-screen/) に置く。ページの階層に依らず絶対パスで登録する
      navigator.serviceWorker.register("/daily-screen/sw.js", { scope: "/daily-screen/" })
        .catch(function (err) { console.warn("SW registration failed:", err); });
    });
  }

  // Android / Chrome 等: インストール可能になったらヘッダーに小さなボタンを出す
  var deferredPrompt = null;
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferredPrompt = e;
    var header = document.querySelector(".site-header .inner");
    if (!header || document.getElementById("pwa-install-btn")) return;
    var btn = document.createElement("button");
    btn.id = "pwa-install-btn";
    btn.type = "button";
    btn.textContent = "アプリとしてインストール";
    btn.style.cssText = "margin-top:12px;padding:8px 16px;background:#141414;color:#f7f1e3;" +
      "border:2px solid #141414;font-weight:700;font-size:.82rem;letter-spacing:.08em;cursor:pointer;";
    btn.addEventListener("click", function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function () {
        deferredPrompt = null;
        btn.remove();
      });
    });
    header.appendChild(btn);
  });
  window.addEventListener("appinstalled", function () {
    var btn = document.getElementById("pwa-install-btn");
    if (btn) btn.remove();
  });
})();
