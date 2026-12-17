/* ============================================================
   quiz.js — déroulement d'une partie (les 3 questions du jour)
   ============================================================ */
(function (global) {
  "use strict";

  var session = null;   // partie en cours
  var timer = null;     // intervalle du chrono
  var tStart = 0;       // début de la question (ms)

  // Raccourcis DOM
  function $(id) { return document.getElementById(id); }

  // ---- Rendu de la grille des joueurs -------------------------------------
  function renderPlayers() {
    var st = Store.state;
    var grid = $("playerGrid");
    var hint = $("noPlayersHint");
    grid.innerHTML = "";
    if (!st.players.length) { hint.hidden = false; return; }
    hint.hidden = true;

    var today = Store.todayKey();
    var done = st.results[today] || {};

    st.players.forEach(function (pl) {
      var card = document.createElement("button");
      card.className = "player-card";
      var played = !!done[pl.id];
      card.innerHTML =
        '<span class="pc-emoji">' + pl.emoji + '</span>' +
        '<span class="pc-name">' + escapeHtml(pl.name) + '</span>' +
        (played
          ? '<span class="pc-badge done">✔ ' + done[pl.id].total + ' pts</span>'
          : '<span class="pc-badge">Jouer</span>');
      card.addEventListener("click", function () {
        if (played) {
          App.toast(pl.name + " a déjà joué aujourd'hui (" + done[pl.id].total + " pts).");
          return;
        }
        start(pl);
      });
      grid.appendChild(card);
    });
  }

  // ---- Démarrer une partie -------------------------------------------------
  function start(player) {
    var qs = Store.dailyQuestions();
    if (qs.length < 1) {
      App.toast("Ajoutez des questions dans 🛠️ Construction d'abord !");
      App.go("build");
      return;
    }
    session = {
      player: player,
      questions: qs,
      index: 0,
      streak: 0,
      items: [],  // {category, question, correct(bool), chosen, points, speedBonus, streakBonus}
      total: 0
    };
    show("play-quiz");
    hide("play-pick");
    hide("play-done");
    renderQuestion();
  }

  // ---- Afficher la question courante --------------------------------------
  function renderQuestion() {
    var cfg = Store.state.config;
    var q = session.questions[session.index];
    $("quizPlayer").innerHTML = session.player.emoji + " " + escapeHtml(session.player.name);
    $("qIndex").textContent = session.index + 1;
    $("qCategory").textContent = q.category || "Culture générale";
    $("qText").textContent = q.question;

    // combo tag
    var combo = $("comboTag");
    if (session.streak >= 1) {
      combo.hidden = false;
      combo.textContent = "🔥 Série de " + session.streak + " — bonus en jeu !";
    } else {
      combo.hidden = true;
    }

    // réponses mélangées
    var choices = Store.shuffledChoices(q, Store.todayKey());
    var box = $("answers");
    box.innerHTML = "";
    choices.forEach(function (choice) {
      var btn = document.createElement("button");
      btn.className = "answer";
      btn.textContent = choice;
      btn.addEventListener("click", function () { answer(btn, choice, q); });
      box.appendChild(btn);
    });

    startTimer(cfg.timerSeconds);
  }

  // ---- Chrono --------------------------------------------------------------
  function startTimer(seconds) {
    stopTimer();
    tStart = Date.now();
    var bar = $("timerBar");
    var total = seconds * 1000;
    bar.style.transition = "none";
    bar.style.width = "100%";
    bar.classList.remove("low");
    // forcer reflow puis lancer l'animation
    void bar.offsetWidth;
    bar.style.transition = "width " + seconds + "s linear";
    bar.style.width = "0%";

    timer = setInterval(function () {
      var elapsed = Date.now() - tStart;
      if (elapsed >= total) {
        stopTimer();
        timeOut();
      } else if (elapsed >= total * 0.66) {
        bar.classList.add("low");
      }
    }, 100);
  }
  function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }

  // ---- Réponse choisie -----------------------------------------------------
  function answer(btn, choice, q) {
    stopTimer();
    var cfg = Store.state.config;
    var elapsed = Date.now() - tStart;
    var total = cfg.timerSeconds * 1000;
    var correct = choice === q.correct;

    // désactive tous les boutons + révèle la bonne réponse
    var btns = $("answers").querySelectorAll(".answer");
    btns.forEach(function (b) {
      b.disabled = true;
      if (b.textContent === q.correct) b.classList.add("is-correct");
    });
    if (!correct) btn.classList.add("is-wrong");

    var points = 0, speedBonus = 0, streakBonus = 0;
    if (correct) {
      points = cfg.pointsBase;
      var frac = Math.max(0, 1 - elapsed / total);
      speedBonus = Math.round(cfg.speedMax * frac);
      session.streak += 1;
      streakBonus = Math.max(0, (session.streak - 1) * cfg.streakStep);
      points += speedBonus + streakBonus;
      flashGain(points, speedBonus, streakBonus);
    } else {
      session.streak = 0;
    }

    session.items.push({
      category: q.category, question: q.question,
      correct: correct, points: points,
      speedBonus: speedBonus, streakBonus: streakBonus
    });
    session.total += points;

    setTimeout(next, correct ? 1100 : 1400);
  }

  function timeOut() {
    var q = session.questions[session.index];
    $("answers").querySelectorAll(".answer").forEach(function (b) {
      b.disabled = true;
      if (b.textContent === q.correct) b.classList.add("is-correct");
    });
    session.streak = 0;
    session.items.push({
      category: q.category, question: q.question,
      correct: false, points: 0, speedBonus: 0, streakBonus: 0
    });
    App.toast("⏱️ Temps écoulé !");
    setTimeout(next, 1400);
  }

  function next() {
    session.index += 1;
    if (session.index >= session.questions.length) return finish();
    renderQuestion();
  }

  // ---- Fin de partie -------------------------------------------------------
  function finish() {
    stopTimer();
    var st = Store.state;
    var today = Store.todayKey();
    if (!st.results[today]) st.results[today] = {};
    st.results[today][session.player.id] = {
      total: session.total,
      items: session.items,
      at: Date.now()
    };
    Store.save();

    var nbGood = session.items.filter(function (i) { return i.correct; }).length;
    $("resultEmoji").textContent = nbGood === 3 ? "🏆" : nbGood >= 1 ? "🎉" : "💪";
    $("resultTitle").textContent =
      nbGood === 3 ? "Sans-faute, " + session.player.name + " !" :
      nbGood >= 1 ? "Bien joué, " + session.player.name + " !" :
      "Ce sera mieux demain, " + session.player.name + " !";
    $("resultPoints").textContent = session.total;

    var ul = $("resultBreakdown");
    ul.innerHTML = "";
    session.items.forEach(function (it, i) {
      var li = document.createElement("li");
      li.className = it.correct ? "ok" : "ko";
      var extra = [];
      if (it.speedBonus) extra.push("+" + it.speedBonus + " rapidité");
      if (it.streakBonus) extra.push("+" + it.streakBonus + " série");
      li.innerHTML =
        '<span class="rb-icon">' + (it.correct ? "✅" : "❌") + "</span>" +
        '<span class="rb-q">Q' + (i + 1) + " · " + escapeHtml(it.category || "") + "</span>" +
        '<span class="rb-pts">' + it.points + " pts" +
        (extra.length ? ' <span class="rb-extra">(' + extra.join(", ") + ")</span>" : "") +
        "</span>";
      ul.appendChild(li);
    });

    show("play-done");
    hide("play-quiz");
  }

  // ---- Petits effets -------------------------------------------------------
  function flashGain(points, speed, streak) {
    var tag = document.createElement("div");
    tag.className = "gain-pop";
    tag.textContent = "+" + points;
    document.querySelector(".quiz-panel").appendChild(tag);
    setTimeout(function () { tag.remove(); }, 1000);
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function show(id) { $(id).hidden = false; }
  function hide(id) { $(id).hidden = true; }

  function backToPick() {
    stopTimer();
    session = null;
    hide("play-done");
    hide("play-quiz");
    show("play-pick");
    renderPlayers();
  }

  // ---- Init ----------------------------------------------------------------
  global.Quiz = {
    render: renderPlayers,
    backToPick: backToPick,
    bind: function () {
      $("backToPlayers").addEventListener("click", backToPick);
      $("goScores").addEventListener("click", function () { App.go("scores"); });
    }
  };
})(window);
