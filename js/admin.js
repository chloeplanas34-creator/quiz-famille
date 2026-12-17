/* ============================================================
   admin.js — Construction : réglages, joueurs, questions, maintenance
   ============================================================ */
(function (global) {
  "use strict";

  var EMOJIS = ["👩", "👨", "👧", "👦", "🧒", "👵", "👴", "🧑", "👱‍♀️", "👱", "🦊", "🐱", "🐶", "🐼", "🦁", "🐸", "🦄", "⭐", "🌈", "🚀"];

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
          '<span class="q-cat">' + escapeHtml(q.category || "—") + "</span>" +
          '<span class="q-txt">' + escapeHtml(q.question) + "</span>" +
          '<span class="q-ans">✅ ' + escapeHtml(q.correct) + "</span>" +
        "</div>" +
        '<button class="chip-x" title="Supprimer">🗑️</button>';
      item.querySelector(".chip-x").addEventListener("click", function () {
        st.questions = st.questions.filter(function (x) { return x.id !== q.id; });
        Store.save(); renderQuestions();
      });
      box.appendChild(item);
    });
  }

  function addQuestion() {
    var cat = $("qfCategory").value.trim() || "Culture générale";
    var question = $("qfQuestion").value.trim();
    var a = $("qfA").value.trim();
    var b = $("qfB").value.trim();
    var c = $("qfC").value.trim();
    var d = $("qfD").value.trim();
    if (!question) { App.toast("Écrivez l'intitulé de la question."); return; }
    if (!a) { App.toast("La bonne réponse (A) est obligatoire."); return; }
    var wrong = [b, c, d].filter(function (x) { return x; });
    if (wrong.length < 1) { App.toast("Ajoutez au moins une mauvaise réponse."); return; }

    Store.state.questions.push(Store.newQuestion(cat, question, a, wrong));
    Store.save();
    ["qfQuestion", "qfA", "qfB", "qfC", "qfD"].forEach(function (id) { $(id).value = ""; });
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
    $("saveConfig").addEventListener("click", saveConfig);
    $("seedDemo").addEventListener("click", seedDemo);
    $("resetToday").addEventListener("click", resetToday);
    $("exportData").addEventListener("click", exportData);
    $("importData").addEventListener("change", importData);
  }

  global.Admin = { render: render, bind: bind };
})(window);
