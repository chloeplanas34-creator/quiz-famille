/* ============================================================
   admin.js — Construction : réglages, joueurs, questions, maintenance
   ============================================================ */
(function (global) {
  "use strict";

  var EMOJIS = ["👩", "👨", "👧", "👦", "🧒", "👵", "👴", "🧑", "👱‍♀️", "👱", "🦊", "🐱", "🐶", "🐼", "🦁", "🐸", "🦄", "⭐", "🌈", "🚀"];

  var curType = "qcm";   // type de question sélectionné dans le formulaire
  var curTf = "Vrai";    // bonne réponse choisie pour une question Vrai/Faux
  var curImage = "";     // image (URL ou data-URL) attachée à la question en cours

  function $(id) { return document.getElementById(id); }

  function render() {
    var st = Store.state;
    // réglages
    $("cfgGift").value = st.config.gift;
    $("cfgBase").value = st.config.pointsBase;
    $("cfgTimer").value = st.config.timerSeconds;
    $("cfgSpeed").value = st.config.speedMax;
    $("cfgStreak").value = st.config.streakStep;
    // emoji select
    var sel = $("newPlayerEmoji");
    if (!sel.options.length) {
      EMOJIS.forEach(function (e) {
        var o = document.createElement("option");
        o.value = e; o.textContent = e; sel.appendChild(o);
      });
    }
    renderPlayers();
    renderQuestions();
  }

  // ---- Joueurs -------------------------------------------------------------
  function renderPlayers() {
    var st = Store.state;
    var box = $("playerChips");
    box.innerHTML = "";
    if (!st.players.length) { box.innerHTML = '<p class="hint">Aucun joueur. Ajoutez votre famille ci-dessous.</p>'; return; }
    st.players.forEach(function (p) {
      var chip = document.createElement("div");
      chip.className = "chip";
      chip.innerHTML = '<span>' + p.emoji + " " + escapeHtml(p.name) + "</span>" +
        '<button class="chip-x" title="Supprimer">✕</button>';
      chip.querySelector(".chip-x").addEventListener("click", function () {
        if (confirm("Supprimer " + p.name + " ? Ses scores resteront dans l'historique.")) {
          st.players = st.players.filter(function (x) { return x.id !== p.id; });
          Store.save(); renderPlayers();
        }
      });
      box.appendChild(chip);
    });
  }

  function addPlayer() {
    var name = $("newPlayerName").value.trim();
    var emoji = $("newPlayerEmoji").value || "⭐";
    if (!name) { App.toast("Entrez un prénom."); return; }
    Store.state.players.push(Store.newPlayer(name, emoji));
    Store.save();
    $("newPlayerName").value = "";
    renderPlayers();
    App.toast(name + " ajouté·e 🎉");
  }

  // ---- Questions -----------------------------------------------------------
  function renderQuestions() {
    var st = Store.state;
    $("qCount").textContent = st.questions.length;
    var box = $("qList");
    box.innerHTML = "";
    if (!st.questions.length) { box.innerHTML = '<p class="hint">Aucune question. Ajoutez-en ou rechargez les exemples (Maintenance).</p>'; return; }

    st.questions.slice().reverse().forEach(function (q) {
      var item = document.createElement("div");
      item.className = "q-item";
      item.innerHTML =
        '<div class="q-item-main">' +
          '<span class="q-cat"><span class="q-type q-type-' + q.type + '">' + Store.typeLabel(q.type) + "</span>" +
            escapeHtml(q.category || "—") + "</span>" +
          '<span class="q-txt">' + (q.image ? "🖼️ " : "") + escapeHtml(q.question) + "</span>" +
          '<span class="q-ans">✅ ' + escapeHtml(q.correct) +
            (q.type === "text" && q.accept && q.accept.length ? ' <span class="dim">(ou ' + escapeHtml(q.accept.join(", ")) + ")</span>" : "") +
          "</span>" +
        "</div>" +
        '<button class="chip-x" title="Supprimer">🗑️</button>';
      item.querySelector(".chip-x").addEventListener("click", function () {
        st.questions = st.questions.filter(function (x) { return x.id !== q.id; });
        Store.save(); renderQuestions();
      });
      box.appendChild(item);
    });
  }

  function setType(type) {
    curType = type;
    $("qfType").querySelectorAll(".seg-btn").forEach(function (b) {
      b.classList.toggle("is-active", b.dataset.type === type);
    });
    $("qfSecQcm").hidden = type !== "qcm";
    $("qfSecTf").hidden = type !== "truefalse";
    $("qfSecText").hidden = type !== "text";
    $("qfSecOrder").hidden = type !== "order";
  }

  // ---- Image de la question ------------------------------------------------
  function setImage(dataUrl) {
    curImage = dataUrl || "";
    var prev = $("qfImagePreview");
    if (curImage) { $("qfImageTag").src = curImage; prev.hidden = false; }
    else { $("qfImageTag").removeAttribute("src"); prev.hidden = true; }
  }

  function onImageUrl() {
    var u = $("qfImageUrl").value.trim();
    if (u) setImage(u);
  }

  function onImageFile(ev) {
    var file = ev.target.files && ev.target.files[0];
    ev.target.value = "";
    if (!file) return;
    resizeImage(file, 800, function (dataUrl, err) {
      if (err || !dataUrl) { App.toast("Image illisible."); return; }
      if (dataUrl.length > 1400000) { App.toast("Image trop lourde — choisissez-en une plus petite."); return; }
      $("qfImageUrl").value = "";
      setImage(dataUrl);
      App.toast("Image ajoutée 🖼️");
    });
  }

  // réduit l'image (max N px sur le plus grand côté) -> data-URL JPEG
  function resizeImage(file, maxSize, cb) {
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        var cw = Math.max(1, Math.round(img.width * scale));
        var ch = Math.max(1, Math.round(img.height * scale));
        var canvas = document.createElement("canvas");
        canvas.width = cw; canvas.height = ch;
        try {
          canvas.getContext("2d").drawImage(img, 0, 0, cw, ch);
          cb(canvas.toDataURL("image/jpeg", 0.82));
        } catch (e) { cb(null, e); }
      };
      img.onerror = function (e) { cb(null, e); };
      img.src = reader.result;
    };
    reader.onerror = function (e) { cb(null, e); };
    reader.readAsDataURL(file);
  }

  function setTf(val) {
    curTf = val;
    $("qfTfValue").querySelectorAll(".seg-btn").forEach(function (b) {
      b.classList.toggle("is-active", b.dataset.val === val);
    });
  }

  function addQuestion() {
    var cat = $("qfCategory").value.trim() || "Culture générale";
    var question = $("qfQuestion").value.trim();
    if (!question) { App.toast("Écrivez l'intitulé de la question."); return; }

    var q;
    if (curType === "qcm") {
      var a = $("qfA").value.trim(), b = $("qfB").value.trim(), c = $("qfC").value.trim(), d = $("qfD").value.trim();
      if (!a) { App.toast("La bonne réponse (A) est obligatoire."); return; }
      var wrong = [b, c, d].filter(function (x) { return x; });
      if (wrong.length < 1) { App.toast("Ajoutez au moins une mauvaise réponse."); return; }
      q = Store.newQuestion(cat, question, a, { type: "qcm", wrong: wrong });
    } else if (curType === "truefalse") {
      q = Store.newQuestion(cat, question, curTf, { type: "truefalse" });
    } else if (curType === "order") {
      var ord = $("qfOrder").value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(function (s) { return s; });
      if (ord.length < 2) { App.toast("Donnez au moins 2 éléments à ordonner."); return; }
      q = Store.newQuestion(cat, question, ord.join(" → "), { type: "order", order: ord });
    } else {
      var t = $("qfText").value.trim();
      if (!t) { App.toast("Indiquez la bonne réponse."); return; }
      var accept = $("qfAccept").value.split("|").map(function (s) { return s.trim(); }).filter(function (s) { return s; });
      q = Store.newQuestion(cat, question, t, { type: "text", accept: accept });
    }

    if (!curImage) { var u = $("qfImageUrl").value.trim(); if (u) curImage = u; }
    q.image = curImage;  // image facultative, quel que soit le type

    Store.state.questions.push(q);
    Store.save();
    ["qfQuestion", "qfA", "qfB", "qfC", "qfD", "qfText", "qfAccept", "qfOrder", "qfImageUrl"].forEach(function (id) {
      var el = $(id); if (el) el.value = "";
    });
    setImage("");
    renderQuestions();
    App.toast("Question ajoutée ✅");
  }

  // ---- Réglages ------------------------------------------------------------
  function saveConfig() {
    var c = Store.state.config;
    c.gift = $("cfgGift").value.trim() || c.gift;
    c.pointsBase = clamp(parseInt($("cfgBase").value, 10), 1, 50, 5);
    c.timerSeconds = clamp(parseInt($("cfgTimer").value, 10), 5, 120, 20);
    c.speedMax = clamp(parseInt($("cfgSpeed").value, 10), 0, 20, 5);
    c.streakStep = clamp(parseInt($("cfgStreak").value, 10), 0, 20, 2);
    Store.save();
    App.toast("Réglages enregistrés 👍");
  }
  function clamp(v, min, max, def) {
    if (isNaN(v)) return def;
    return Math.max(min, Math.min(max, v));
  }

  // ---- Maintenance ---------------------------------------------------------
  function seedDemo() {
    if (!confirm("Recharger les questions d'exemple ? Vos questions actuelles seront remplacées.")) return;
    Store.state.questions = Store.demoQuestions();
    Store.save(); renderQuestions();
    App.toast("Questions d'exemple rechargées.");
  }

  function resetToday() {
    if (!confirm("Effacer les parties d'AUJOURD'HUI pour que tout le monde puisse rejouer ?")) return;
    delete Store.state.results[Store.todayKey()];
    Store.save();
    App.toast("Journée réinitialisée.");
  }

  function exportData() {
    var blob = new Blob([JSON.stringify(Store.state, null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "quiz-famille-sauvegarde-" + Store.todayKey() + ".json";
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  }

  function importData(ev) {
    var file = ev.target.files && ev.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(reader.result);
        if (!data || !data.config) throw new Error("format");
        if (!confirm("Remplacer les données actuelles par cette sauvegarde ?")) return;
        localStorage.setItem("quizFamille.v1", JSON.stringify(data));
        Store.load();
        render(); App.refreshAll();
        App.toast("Sauvegarde importée ✅");
      } catch (e) {
        App.toast("Fichier invalide.");
      }
    };
    reader.readAsText(file);
    ev.target.value = "";
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function bind() {
    $("addPlayer").addEventListener("click", addPlayer);
    $("newPlayerName").addEventListener("keydown", function (e) { if (e.key === "Enter") addPlayer(); });
    $("addQuestion").addEventListener("click", addQuestion);
    $("qfType").addEventListener("click", function (e) {
      var b = e.target.closest(".seg-btn"); if (b) setType(b.dataset.type);
    });
    $("qfTfValue").addEventListener("click", function (e) {
      var b = e.target.closest(".seg-btn"); if (b) setTf(b.dataset.val);
    });
    $("qfImageUrl").addEventListener("change", onImageUrl);
    $("qfImageUrl").addEventListener("blur", onImageUrl);
    $("qfImageFile").addEventListener("change", onImageFile);
    $("qfImageClear").addEventListener("click", function () { $("qfImageUrl").value = ""; setImage(""); });
    $("saveConfig").addEventListener("click", saveConfig);
    $("seedDemo").addEventListener("click", seedDemo);
    $("resetToday").addEventListener("click", resetToday);
    $("exportData").addEventListener("click", exportData);
    $("importData").addEventListener("change", importData);
  }

  global.Admin = { render: render, bind: bind };
})(window);
