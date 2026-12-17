/* ============================================================
   app.js — navigation entre les vues + initialisation
   ============================================================ */
(function (global) {
  "use strict";

  function $(id) { return document.getElementById(id); }
  var toastTimer = null;

  function go(view) {
    document.querySelectorAll(".tab").forEach(function (t) {
      t.classList.toggle("is-active", t.dataset.view === view);
    });
    document.querySelectorAll(".view").forEach(function (v) {
      v.classList.toggle("is-active", v.id === "view-" + view);
    });
    if (view === "play") { Quiz.backToPick(); }
    if (view === "scores") { Scores.render(); }
    if (view === "build") { Admin.render(); }
    global.scrollTo(0, 0);
  }

  function refreshAll() {
    Quiz.render();
    Scores.render();
    Admin.render();
  }

  function toast(msg) {
    var el = $("toast");
    el.textContent = msg;
    el.hidden = false;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove("show");
      setTimeout(function () { el.hidden = true; }, 300);
    }, 2400);
  }

  function setTodayLabel() {
    var d = new Date();
    $("todayLabel").textContent = "Défi du " +
      d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  }

  function init() {
    Store.load();
    setTodayLabel();

    document.querySelectorAll(".tab").forEach(function (t) {
      t.addEventListener("click", function () { go(t.dataset.view); });
    });

    Quiz.bind();
    Admin.bind();

    Quiz.render();
    go("play");
  }

  global.App = { go: go, toast: toast, refreshAll: refreshAll };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
