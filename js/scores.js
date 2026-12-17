/* ============================================================
   scores.js — classement mensuel, cadeau, historique
   ============================================================ */
(function (global) {
  "use strict";

  function $(id) { return document.getElementById(id); }

  function render() {
    var st = Store.state;
    renderGift();
    renderLeaderboard(st);
    renderHistory(st);
  }

  function renderGift() {
    var st = Store.state;
    $("giftName").textContent = st.config.gift || "À définir dans Construction";
    var d = new Date();
    var mois = d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
    $("giftPeriod").textContent = "Pour le·la champion·ne de " + mois;
  }

  // Totaux du mois en cours, par joueur
  function monthlyTotals(st) {
    var mk = Store.monthKey();
    var totals = {};
    st.players.forEach(function (p) { totals[p.id] = { player: p, points: 0, days: 0, good: 0 }; });
    Object.keys(st.results).forEach(function (dateKey) {
      if (dateKey.slice(0, 7) !== mk) return;
      var day = st.results[dateKey];
      Object.keys(day).forEach(function (pid) {
        if (!totals[pid]) return; // joueur supprimé
        var r = day[pid];
        totals[pid].points += r.total;
        totals[pid].days += 1;
        totals[pid].good += (r.items || []).filter(function (i) { return i.correct; }).length;
      });
    });
    return Object.keys(totals).map(function (k) { return totals[k]; })
      .sort(function (a, b) { return b.points - a.points; });
  }

  function renderLeaderboard(st) {
    var rows = monthlyTotals(st);
    var box = $("leaderboard");
    var hint = $("noScoresHint");
    box.innerHTML = "";

    var anyPoints = rows.some(function (r) { return r.points > 0; });
    if (!rows.length || !anyPoints) { hint.hidden = false; }
    else { hint.hidden = true; }

    var max = Math.max(1, rows[0] ? rows[0].points : 1);
    var medals = ["🥇", "🥈", "🥉"];

    rows.forEach(function (r, i) {
      var leading = i === 0 && r.points > 0;
      var row = document.createElement("div");
      row.className = "lb-row" + (leading ? " leader" : "");
      var pct = Math.round((r.points / max) * 100);
      row.innerHTML =
        '<div class="lb-rank">' + (medals[i] || (i + 1)) + "</div>" +
        '<div class="lb-main">' +
          '<div class="lb-name">' + r.player.emoji + " " + escapeHtml(r.player.name) +
            (leading ? ' <span class="lb-crown">👑</span>' : "") + "</div>" +
          '<div class="lb-bar"><span style="width:' + pct + '%"></span></div>' +
          '<div class="lb-meta">' + r.days + " jour(s) · " + r.good + " bonne(s) réponse(s)</div>" +
        "</div>" +
        '<div class="lb-points">' + r.points + '<span class="dim"> pts</span></div>';
      box.appendChild(row);
    });
  }

  function renderHistory(st) {
    var box = $("history");
    box.innerHTML = "";
    var dates = Object.keys(st.results).sort().reverse().slice(0, 7);
    if (!dates.length) { box.innerHTML = '<p class="hint">Aucune partie enregistrée pour le moment.</p>'; return; }

    var byId = {};
    st.players.forEach(function (p) { byId[p.id] = p; });

    dates.forEach(function (dk) {
      var day = st.results[dk];
      var label = new Date(dk + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
      var block = document.createElement("div");
      block.className = "hist-day";
      var inner = '<div class="hist-date">' + label + "</div><div class=\"hist-players\">";
      Object.keys(day).forEach(function (pid) {
        var p = byId[pid];
        if (!p) return;
        inner += '<span class="hist-chip">' + p.emoji + " " + escapeHtml(p.name) + " · " + day[pid].total + " pts</span>";
      });
      inner += "</div>";
      block.innerHTML = inner;
      box.appendChild(block);
    });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  global.Scores = { render: render };
})(window);
