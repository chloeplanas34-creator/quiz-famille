/* ============================================================
   quiz.js — déroulement d'une partie (les 3 questions du jour)
   Gère les 3 types : QCM, Vrai/Faux, Réponse à taper
   ============================================================ */
(function (global) {
  "use strict";

  var session = null;   // partie en cours
  var timer = null;     // intervalle du chrono
  var tStart = 0;       // début de la question (ms)
  var answered = false; // garde-fou anti double-réponse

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
        if (played) { App.toast(pl.name + " a déjà joué aujourd'hui (" + done[pl.id].total + " pts)."); return; }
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
    session = { player: player, questions: qs, index: 0, streak: 0, items: [], total: 0 };
    show("play-quiz"); hide("play-pick"); hide("play-done");
    renderQuestion();
  }

  // ---- Afficher la question courante --------------------------------------
  function renderQuestion() {
    answered = false;
    var cfg = Store.state.config;
    var q = session.questions[session.index];

    $("quizPlayer").innerHTML = session.player.emoji + " " + escapeHtml(session.player.name);
    $("qIndex").textContent = session.index + 1;
    $("qCategory").textContent = (q.category || "Culture générale") + " · " + Store.typeLabel(q.type);
    $("qText").textContent = q.question;

    // image optionnelle
    var oldImg = $("qImage");
    if (oldImg) oldImg.remove();
    if (q.image) {
      var img = document.createElement("img");
      img.id = "qImage"; img.className = "q-image";
      img.alt = "Illustration de la question";
      img.src = q.image;
      $("qText").insertAdjacentElement("afterend", img);
    }

    var combo = $("comboTag");
    if (session.streak >= 1) { combo.hidden = false; combo.textContent = "🔥 Série de " + session.streak + " — bonus en jeu !"; }
    else { combo.hidden = true; }

    var box = $("answers");
    box.innerHTML = "";
    box.className = "answers type-" + q.type;

    if (q.type === "text") {
      renderTextInput(box, q);
    } else if (q.type === "order") {
      renderOrder(box, q);
    } else {
      var choices = Store.choicesFor(q, Store.todayKey());
      choices.forEach(function (choice) {
        var btn = document.createElement("button");
        btn.className = "answer" + (q.type === "truefalse" ? " tf " + (choice === "Vrai" ? "tf-true" : "tf-false") : "");
        btn.innerHTML = q.type === "truefalse"
          ? '<span class="tf-icon">' + (choice === "Vrai" ? "✓" : "✕") + "</span>" + choice
          : escapeHtml(choice);
        btn.addEventListener("click", function () { answerChoice(btn, choice, q); });
        box.appendChild(btn);
      });
    }

    startTimer(cfg.timerSeconds);
  }

  // ---- Zone de saisie (type "text") ----------------------------------------
  function renderTextInput(box, q) {
    var wrap = document.createElement("form");
    wrap.className = "text-answer";
    wrap.innerHTML =
      '<input type="text" id="textInput" autocomplete="off" autocapitalize="off" ' +
      'autocorrect="off" spellcheck="false" placeholder="Tape ta réponse…" />' +
      '<button type="submit" class="btn btn-primary big">Valider</button>';
    box.appendChild(wrap);
    var input = $("textInput");
    setTimeout(function () { try { input.focus(); } catch (e) {} }, 50);
    wrap.addEventListener("submit", function (e) {
      e.preventDefault();
      if (answered) return;
      submitText(input.value, q);
    });
  }

  // ---- Remettre dans l'ordre (type "order") --------------------------------
  function renderOrder(box, q) {
    var items = Store.orderItems(q, Store.todayKey());
    var chosen = [];
    box.innerHTML =
      '<p class="order-instr">Touche les éléments dans le bon ordre.</p>' +
      '<div class="order-slots" id="orderSlots"></div>' +
      '<div class="order-pool" id="orderPool"></div>' +
      '<div class="row-buttons order-actions">' +
        '<button type="button" class="btn btn-ghost" id="orderReset">↺ Recommencer</button>' +
        '<button type="button" class="btn btn-primary big" id="orderValidate" disabled>Valider</button>' +
      "</div>";

    function draw() {
      var slots = $("orderSlots"); slots.innerHTML = "";
      chosen.forEach(function (it, i) {
        var chip = document.createElement("button");
        chip.type = "button"; chip.className = "order-chip chosen";
        chip.innerHTML = '<span class="ord-num">' + (i + 1) + "</span>" + escapeHtml(it);
        chip.addEventListener("click", function () { if (!answered) { chosen.splice(i, 1); draw(); } });
        slots.appendChild(chip);
      });
      var pool = $("orderPool"); pool.innerHTML = "";
      items.forEach(function (it) {
        if (chosen.indexOf(it) !== -1) return;
        var chip = document.createElement("button");
        chip.type = "button"; chip.className = "order-chip";
        chip.textContent = it;
        chip.addEventListener("click", function () { if (!answered) { chosen.push(it); draw(); } });
        pool.appendChild(chip);
      });
      $("orderValidate").disabled = chosen.length !== items.length;
    }

    $("orderReset").addEventListener("click", function () { if (!answered) { chosen = []; draw(); } });
    $("orderValidate").addEventListener("click", function () { if (!answered) submitOrder(chosen.slice(), q); });
    draw();
  }

  function submitOrder(chosen, q) {
    if (answered) return;
    answered = true; stopTimer();
    var elapsed = Date.now() - tStart;
    var correct = Store.ordersEqual(chosen, q.order);

    var slots = $("orderSlots");
    if (slots) slots.querySelectorAll(".order-chip").forEach(function (chip, i) {
      chip.classList.add(chosen[i] === q.order[i] ? "ok" : "ko");
    });
    var pool = $("orderPool"); if (pool) pool.innerHTML = "";
    ["orderValidate", "orderReset"].forEach(function (id) { var b = $(id); if (b) b.disabled = true; });

    var sol = document.createElement("p");
    sol.className = "text-solution";
    sol.innerHTML = correct ? "✅ Dans le bon ordre !" : "❌ Bon ordre : <b>" + escapeHtml(q.order.join(" → ")) + "</b>";
    $("answers").appendChild(sol);

    applyResult(q, correct, elapsed);
    setTimeout(next, correct ? 1300 : 2100);
  }

  // ---- Chrono --------------------------------------------------------------
  function startTimer(seconds) {
    stopTimer();
    tStart = Date.now();
    var bar = $("timerBar");
    bar.style.transition = "none";
    bar.style.width = "100%";
    bar.classList.remove("low");
    void bar.offsetWidth;
    bar.style.transition = "width " + seconds + "s linear";
    bar.style.width = "0%";
    var total = seconds * 1000;
    timer = setInterval(function () {
      var elapsed = Date.now() - tStart;
      if (elapsed >= total) { stopTimer(); timeOut(); }
      else if (elapsed >= total * 0.66) { bar.classList.add("low"); }
    }, 100);
  }
  function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }

  // ---- Calcul & enregistrement d'un résultat (partagé) ---------------------
  function applyResult(q, correct, elapsed) {
    var cfg = Store.state.config;
    var points = 0, speedBonus = 0, streakBonus = 0;
    if (correct) {
      points = cfg.pointsBase;
      var frac = Math.max(0, 1 - elapsed / (cfg.timerSeconds * 1000));
      speedBonus = Math.round(cfg.speedMax * frac);
      session.streak += 1;
      streakBonus = Math.max(0, (session.streak - 1) * cfg.streakStep);
      points += speedBonus + streakBonus;
      flashGain(points);
    } else {
      session.streak = 0;
    }
    session.items.push({
      category: q.category, question: q.question, type: q.type,
      correct: correct, points: points, speedBonus: speedBonus, streakBonus: streakBonus
    });
    session.total += points;
  }

  // ---- Réponse par bouton (QCM / Vrai-Faux) --------------------------------
  function answerChoice(btn, choice, q) {
    if (answered) return;
    answered = true;
    stopTimer();
    var elapsed = Date.now() - tStart;
    var correct = choice === q.correct;

    $("answers").querySelectorAll(".answer").forEach(function (b) {
      b.disabled = true;
      var txt = b.textContent.replace(/^[✓✕]\s*/, "");
      if (txt === q.correct) b.classList.add("is-correct");
    });
    if (!correct) btn.classList.add("is-wrong");

    applyResult(q, correct, elapsed);
    setTimeout(next, correct ? 1100 : 1500);
  }

  // ---- Réponse tapée (type "text") -----------------------------------------
  function submitText(value, q) {
    if (answered) return;
    answered = true;
    stopTimer();
    var elapsed = Date.now() - tStart;
    var correct = Store.isTextCorrect(value, q);

    var input = $("textInput");
    if (input) { input.disabled = true; input.classList.add(correct ? "is-correct" : "is-wrong"); }
    var sol = document.createElement("p");
    sol.className = "text-solution";
    sol.innerHTML = (correct ? "✅ Bonne réponse !" : "❌ La réponse était : ") +
      (correct ? "" : "<b>" + escapeHtml(q.correct) + "</b>");
    $("answers").appendChild(sol);

    applyResult(q, correct, elapsed);
    setTimeout(next, correct ? 1200 : 1800);
  }

  // ---- Temps écoulé --------------------------------------------------------
  function timeOut() {
    if (answered) return;
    answered = true;
    var q = session.questions[session.index];
    if (q.type === "text") {
      var input = $("textInput");
      if (input) input.disabled = true;
      var sol = document.createElement("p");
      sol.className = "text-solution";
      sol.innerHTML = "⏱️ Temps écoulé — réponse : <b>" + escapeHtml(q.correct) + "</b>";
      $("answers").appendChild(sol);
    } else if (q.type === "order") {
      $("answers").querySelectorAll(".order-chip").forEach(function (b) { b.disabled = true; });
      ["orderValidate", "orderReset"].forEach(function (id) { var b = $(id); if (b) b.disabled = true; });
      var solo = document.createElement("p");
      solo.className = "text-solution";
      solo.innerHTML = "⏱️ Temps écoulé — bon ordre : <b>" + escapeHtml(q.order.join(" → ")) + "</b>";
      $("answers").appendChild(solo);
    } else {
      $("answers").querySelectorAll(".answer").forEach(function (b) {
        b.disabled = true;
        var txt = b.textContent.replace(/^[✓✕]\s*/, "");
        if (txt === q.correct) b.classList.add("is-correct");
      });
      App.toast("⏱️ Temps écoulé !");
    }
    session.streak = 0;
    session.items.push({
      category: q.category, question: q.question, type: q.type,
      correct: false, points: 0, speedBonus: 0, streakBonus: 0
    });
    setTimeout(next, 1600);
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
    st.results[today][session.player.id] = { total: session.total, items: session.items, at: Date.now() };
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

    show("play-done"); hide("play-quiz");
  }

  // ---- Effets --------------------------------------------------------------
  function flashGain(points) {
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
    stopTimer(); session = null;
    hide("play-done"); hide("play-quiz"); show("play-pick");
    renderPlayers();
  }

  global.Quiz = {
    render: renderPlayers,
    backToPick: backToPick,
    bind: function () {
      $("backToPlayers").addEventListener("click", backToPick);
      $("goScores").addEventListener("click", function () { App.go("scores"); });
    }
  };
})(window);
