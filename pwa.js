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

/* DAILY SCREEN — お気に入り機能 (全ページ共通)
   号ページ・特集ページ・トップのカードに ★ ボタンを自動で付け、
   保存した項目を favorites.html でまとめて見られるようにする。
   保存先はこの端末の localStorage のみ（サーバー送信なし）。
   対象: ニュース/動画記事、チュートリアル、特集、号カード */
(function () {
  var KEY = "daily-screen-favorites-v1";

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function save(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
  }
  function isFav(id) {
    return load().some(function (x) { return x.id === id; });
  }
  function toggle(item) {
    var list = load();
    var idx = -1;
    for (var i = 0; i < list.length; i++) if (list[i].id === item.id) idx = i;
    if (idx >= 0) list.splice(idx, 1);
    else { item.savedAt = new Date().toISOString(); list.unshift(item); }
    save(list);
    refreshUI();
    return idx < 0;
  }
  function removeById(id) {
    save(load().filter(function (x) { return x.id !== id; }));
    refreshUI();
  }

  /* pwa.js 自身の場所からサイトルート相対の接頭辞 ("" または "../") を得る */
  function basePrefix() {
    var s = document.querySelector('script[src$="pwa.js"]');
    if (s) {
      var src = s.getAttribute("src") || "";
      return src.replace(/pwa\.js$/, "");
    }
    return /(\/issues\/|\/articles\/)/.test(location.pathname) ? "../" : "";
  }
  function thumbPath(img) {
    if (!img) return "";
    try { return new URL(img.src, location.href).pathname; } catch (e) { return ""; }
  }
  function text(el) { return el ? (el.textContent || "").replace(/\s+/g, " ").trim() : ""; }
  function issueDate() {
    var m = location.pathname.match(/(\d{4})-(\d{2})-(\d{2})\.html/);
    if (m) return m[1] + "-" + m[2] + "-" + m[3];
    var meta = text(document.querySelector(".article-meta"));
    var m2 = meta.match(/(\d{4})[.\/](\d{1,2})[.\/](\d{1,2})/);
    if (m2) return m2[1] + "-" + ("0" + m2[2]).slice(-2) + "-" + ("0" + m2[3]).slice(-2);
    return "";
  }

  function makeButton(item) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ds-fav-btn";
    btn.setAttribute("data-fav-id", item.id);
    btn.setAttribute("aria-label", "お気に入りに追加/削除: " + item.title);
    btn.addEventListener("click", function (e) {
      e.preventDefault(); e.stopPropagation();
      toggle(item);
    });
    return btn;
  }
  function paintButton(btn) {
    var on = isFav(btn.getAttribute("data-fav-id"));
    btn.classList.toggle("is-active", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.innerHTML = on ? "★ お気に入り済み" : "☆ お気に入り";
  }
  function makeBar(item) {
    var bar = document.createElement("div");
    bar.className = "ds-fav-bar";
    bar.appendChild(makeButton(item));
    return bar;
  }

  function scanNewsItems(date) {
    document.querySelectorAll(".news-item").forEach(function (node) {
      var a = node.querySelector("h3 a");
      if (!a || node.querySelector(".ds-fav-bar")) return;
      var section = node.closest("section");
      var kicker = section ? text(section.querySelector(".kicker")) : "";
      var type = kicker.indexOf("チュートリアル") >= 0 ? "チュートリアル" : "ニュース";
      var itemDate = date;
      if (!itemDate) {
        var dm = kicker.match(/(\d{4})\.(\d{2})\.(\d{2})/);
        if (dm) itemDate = dm[1] + "-" + dm[2] + "-" + dm[3];
      }
      var meta = text(node.querySelector(".news-meta"));
      var paras = node.querySelectorAll("p");
      var excerpt = "";
      for (var i = 0; i < paras.length; i++) {
        if (!paras[i].classList.contains("news-meta")) { excerpt = text(paras[i]); break; }
      }
      var item = {
        id: "link:" + a.href,
        title: text(a),
        url: a.href,
        type: type,
        source: meta.split("｜")[0].trim(),
        date: itemDate,
        excerpt: excerpt.slice(0, 180),
        thumb: thumbPath(node.querySelector("img")),
        issueUrl: location.href.split("#")[0],
        issueLabel: itemDate ? itemDate.replace(/-/g, ".") + "号" : ""
      };
      node.insertBefore(makeBar(item), node.firstChild);
    });
  }

  function scanFeatures(date) {
    document.querySelectorAll("section.feature").forEach(function (sec) {
      var kicker = text(sec.querySelector(".kicker"));
      if (kicker.indexOf("チュートリアル") >= 0) return; /* 中の個別項目で扱う */
      var titleEl = sec.querySelector(".feature-title");
      if (!titleEl || sec.querySelector(".ds-fav-bar")) return;
      var title = (text(titleEl) + " " + text(sec.querySelector(".feature-subtitle"))).trim();
      var item = {
        id: "feature:" + location.pathname + ":" + title,
        title: title,
        url: location.href.split("#")[0],
        type: "特集",
        source: "DAILY SCREEN 特集",
        date: date,
        excerpt: text(sec.querySelector(".lead")).slice(0, 180),
        thumb: thumbPath(sec.querySelector(".hero img, figure img")),
        issueUrl: location.href.split("#")[0],
        issueLabel: date ? date.replace(/-/g, ".") + "号" : ""
      };
      var hero = sec.querySelector(".hero");
      sec.insertBefore(makeBar(item), hero || sec.firstChild);
    });
  }

  function scanArticlePage(date) {
    if (!/\/articles\//.test(location.pathname)) return;
    if (document.querySelector(".news-item, section.feature, .ds-fav-bar")) return;
    var h1 = document.querySelector(".article-head h1");
    if (!h1) return;
    var title = (text(h1) + " " + text(document.querySelector(".article-head .subtitle"))).trim();
    var item = {
      id: "article:" + location.pathname,
      title: title,
      url: location.href.split("#")[0],
      type: "特集",
      source: "DAILY SCREEN 特集",
      date: date,
      excerpt: text(document.querySelector(".lead")).slice(0, 180),
      thumb: thumbPath(document.querySelector(".hero img")),
      issueUrl: location.href.split("#")[0],
      issueLabel: ""
    };
    var head = document.querySelector(".article-head");
    if (head) head.appendChild(makeBar(item));
  }

  function scanCards() {
    document.querySelectorAll("a.card").forEach(function (card) {
      if (card.querySelector(".ds-fav-btn")) return;
      var h2 = card.querySelector("h2");
      if (!h2) return;
      var time = card.querySelector("time");
      var heads = [];
      card.querySelectorAll(".headlines li").forEach(function (li) { heads.push(text(li)); });
      var item = {
        id: "card:" + card.href,
        title: text(h2),
        url: card.href,
        type: card.classList.contains("card-issue") ? "号" : "特集",
        source: "DAILY SCREEN",
        date: time ? (time.getAttribute("datetime") || "") : "",
        excerpt: (heads.join(" ／ ") || text(card.querySelector("p"))).slice(0, 180),
        thumb: thumbPath(card.querySelector("img.thumb")),
        issueUrl: card.href,
        issueLabel: ""
      };
      card.appendChild(makeButton(item));
    });
  }

  function injectHeaderNav() {
    var inner = document.querySelector(".site-header .inner");
    if (!inner || inner.querySelector(".ds-fav-nav")) return;
    var nav = document.createElement("div");
    nav.className = "ds-fav-nav";
    var a = document.createElement("a");
    a.href = basePrefix() + "favorites.html";
    a.innerHTML = "★ お気に入り <span class=\"ds-fav-count\" id=\"ds-fav-count\">0</span>";
    nav.appendChild(a);
    inner.appendChild(nav);
  }

  /* ---------- お気に入り一覧ページ (favorites.html) ---------- */
  var favState = { filter: "すべて", q: "" };
  function renderFavoritesPage() {
    var listEl = document.getElementById("ds-fav-list");
    if (!listEl) return;
    var list = load().filter(function (x) {
      if (favState.filter !== "すべて" && x.type !== favState.filter) return false;
      if (favState.q) {
        var hay = (x.title + " " + (x.source || "") + " " + (x.excerpt || "")).toLowerCase();
        if (hay.indexOf(favState.q.toLowerCase()) < 0) return false;
      }
      return true;
    });
    var summary = document.getElementById("ds-fav-summary");
    if (summary) summary.textContent = "保存済み " + load().length + " 件" + (list.length !== load().length ? "（表示 " + list.length + " 件）" : "");
    var clearBtn = document.getElementById("ds-fav-clear");
    if (clearBtn) clearBtn.style.display = load().length ? "" : "none";
    listEl.innerHTML = "";
    if (!list.length) {
      var empty = document.createElement("div");
      empty.className = "ds-fav-empty";
      empty.innerHTML = load().length
        ? "<p>条件に合うお気に入りはありません。</p>"
        : "<p>まだお気に入りがありません。</p><p>号ページのニュース・特集・チュートリアル、またはトップの号カードで「☆ お気に入り」を押すと、ここにまとまります。</p>";
      listEl.appendChild(empty);
      return;
    }
    list.forEach(function (x) {
      var card = document.createElement("div");
      card.className = "ds-fav-card";
      if (x.thumb) {
        var img = document.createElement("img");
        img.className = "thumb"; img.src = x.thumb; img.alt = "";
        card.appendChild(img);
      }
      var body = document.createElement("div");
      body.className = "ds-fav-card-body";
      var meta = document.createElement("div");
      meta.className = "card-meta";
      var badge = document.createElement("span");
      badge.className = "corner"; badge.textContent = x.type || "記事";
      meta.appendChild(badge);
      if (x.date) { var t = document.createElement("time"); t.textContent = x.date.replace(/-/g, "."); meta.appendChild(t); }
      if (x.source) { var s = document.createElement("span"); s.textContent = x.source; meta.appendChild(s); }
      body.appendChild(meta);
      var h = document.createElement("h2");
      var link = document.createElement("a");
      link.href = x.url; link.textContent = x.title;
      if (/^https?:/.test(x.url) && x.type !== "特集" && x.type !== "号") { link.target = "_blank"; link.rel = "noopener"; }
      h.appendChild(link); body.appendChild(h);
      if (x.excerpt) { var p = document.createElement("p"); p.textContent = x.excerpt; body.appendChild(p); }
      var actions = document.createElement("div");
      actions.className = "ds-fav-actions";
      if (x.issueUrl && x.issueUrl !== x.url) {
        var back = document.createElement("a");
        back.href = x.issueUrl;
        back.textContent = (x.issueLabel ? x.issueLabel + "で見る" : "号ページで見る");
        actions.appendChild(back);
      }
      var del = document.createElement("button");
      del.type = "button"; del.className = "ds-fav-remove"; del.textContent = "★ 解除する";
      del.addEventListener("click", function () { removeById(x.id); });
      actions.appendChild(del);
      body.appendChild(actions);
      card.appendChild(body);
      listEl.appendChild(card);
    });
  }
  function initFavoritesPage() {
    if (!document.getElementById("ds-fav-list")) return;
    document.querySelectorAll(".ds-fav-chip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        document.querySelectorAll(".ds-fav-chip").forEach(function (c) { c.classList.remove("is-active"); });
        chip.classList.add("is-active");
        favState.filter = chip.getAttribute("data-filter") || "すべて";
        renderFavoritesPage();
      });
    });
    var search = document.getElementById("ds-fav-search");
    if (search) search.addEventListener("input", function () { favState.q = search.value; renderFavoritesPage(); });
    var clear = document.getElementById("ds-fav-clear");
    if (clear) clear.addEventListener("click", function () {
      if (!load().length) return;
      if (window.confirm("お気に入りをすべて削除します。よろしいですか？")) { save([]); refreshUI(); }
    });
    renderFavoritesPage();
  }

  function refreshUI() {
    document.querySelectorAll(".ds-fav-btn").forEach(paintButton);
    var count = document.getElementById("ds-fav-count");
    if (count) count.textContent = String(load().length);
    renderFavoritesPage();
  }
  window.addEventListener("storage", function (e) { if (e.key === KEY) refreshUI(); });

  document.addEventListener("DOMContentLoaded", function () {
    var date = issueDate();
    injectHeaderNav();
    scanNewsItems(date);
    scanFeatures(date);
    scanArticlePage(date);
    scanCards();
    initFavoritesPage();
    refreshUI();
  });
})();
