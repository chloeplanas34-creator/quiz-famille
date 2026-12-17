/* ============================================================
   storage.js — état de l'application (localStorage)
   Tout est stocké dans le navigateur de l'appareil.
   Types de question : "qcm" | "truefalse" | "text"
   ============================================================ */
(function (global) {
  "use strict";

  var KEY = "quizFamille.v1";

  // ---- Réglages par défaut -------------------------------------------------
  var DEFAULT_CONFIG = {
    gift: "Choisir l'activité du week-end 🎉",
    pointsBase: 5,     // points par bonne réponse
    timerSeconds: 20,  // temps pour répondre
    speedMax: 5,       // bonus rapidité maximum
    streakStep: 2      // bonus ajouté par bonne réponse consécutive
  };

  // ---- Joueurs par défaut --------------------------------------------------
  var DEFAULT_PLAYERS = [
    { id: p(), name: "Maman", emoji: "👩" },
    { id: p(), name: "Papa", emoji: "👨" }
  ];

  // ---- Questions d'exemple (modifiables dans Construction) -----------------
  // q(categorie, question, bonneReponse, opts)
  //   opts.type   : "qcm" (défaut) | "truefalse" | "text"
  //   opts.wrong  : mauvaises réponses (QCM)
  //   opts.accept : autres réponses acceptées (texte)
  var DEMO_QUESTIONS = [
    q("Géographie", "Quelle est la capitale de l'Australie ?", "Canberra", { wrong: ["Sydney", "Melbourne", "Perth"] }),
    q("Histoire", "En quelle année a eu lieu la Révolution française ?", "1789", { wrong: ["1715", "1804", "1848"] }),
    q("Sciences", "Le Soleil est une étoile.", "Vrai", { type: "truefalse" }),
    q("Géographie", "Quelle est la capitale de l'Italie ?", "Rome", { type: "text" }),
    q("Sciences", "Quel organe produit l'insuline ?", "Le pancréas", { wrong: ["Le foie", "Les reins", "La rate"] }),
    q("Nature", "Une araignée est un insecte.", "Faux", { type: "truefalse" }),
    q("Géographie", "Quel est le plus long fleuve du monde ?", "Le Nil", { type: "text", accept: ["Nil"] }),
    q("Culture", "Qui a peint la Joconde ?", "Léonard de Vinci", { wrong: ["Michel-Ange", "Raphaël", "Botticelli"] }),
    q("Culture", "La Grande Muraille de Chine est visible à l'œil nu depuis la Lune.", "Faux", { type: "truefalse" }),
    q("Maths", "Combien font 7 × 8 ?", "56", { type: "text" }),
    q("Sport", "Combien de joueurs composent une équipe de football sur le terrain ?", "11", { wrong: ["9", "10", "12"] }),
    q("Sciences", "L'eau bout à 100 °C au niveau de la mer.", "Vrai", { type: "truefalse" }),
    q("Sciences", "Quelle planète est surnommée la planète rouge ?", "Mars", { type: "text" }),
    q("Divers", "Combien de côtés a un hexagone ?", "6", { wrong: ["5", "7", "8"] }),
    q("Corps humain", "Le corps humain adulte compte 206 os.", "Vrai", { type: "truefalse" }),
    q("Histoire", "Classe ces périodes de la plus ancienne à la plus récente.", "Préhistoire → Antiquité → Moyen Âge → Révolution française",
      { type: "order", order: ["Préhistoire", "Antiquité", "Moyen Âge", "Révolution française"] }),
    q("Géographie", "Classe ces pays du plus petit au plus grand (superficie).", "Belgique → France → Inde → Russie",
      { type: "order", order: ["Belgique", "France", "Inde", "Russie"] }),
    q("Formes", "Combien de côtés a cette figure ?", "5",
      { type: "text", accept: ["cinq"], image: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'><polygon points='60,10 112,48 92,110 28,110 8,48' fill='%236366f1' stroke='%23ffffff' stroke-width='4'/></svg>" }),
    q("Culture", "Quel écrivain a créé Sherlock Holmes ?", "Arthur Conan Doyle", { wrong: ["Agatha Christie", "Edgar Poe", "Maurice Leblanc"] }),
    q("Géographie", "Dans quel pays se trouve la ville de Marrakech ?", "Le Maroc", { wrong: ["L'Algérie", "La Tunisie", "L'Égypte"] }),
    q("Divers", "Quelle est la monnaie du Japon ?", "Le yen", { type: "text", accept: ["yen"] })
  ];

  // ---- Helpers de création -------------------------------------------------
  function p() { return "p" + Math.random().toString(36).slice(2, 9); }

  function q(category, question, correct, opts) {
    opts = opts || {};
    return {
      id: "q" + Math.random().toString(36).slice(2, 9),
      type: opts.type || "qcm",
      category: category,
      question: question,
      correct: correct,
      wrong: (opts.wrong || []).slice(),
      accept: (opts.accept || []).slice(),
      order: (opts.order || []).slice(),   // éléments dans le BON ordre (type "order")
      image: opts.image || ""               // URL ou data-URL d'une image (optionnel)
    };
  }

  // normalise une question (compat anciennes données sans ces champs)
  function normalizeQuestion(x) {
    if (!x.type) x.type = "qcm";
    if (!Array.isArray(x.wrong)) x.wrong = [];
    if (!Array.isArray(x.accept)) x.accept = [];
    if (!Array.isArray(x.order)) x.order = [];
    if (typeof x.image !== "string") x.image = "";
    return x;
  }

  // ---- État par défaut complet ---------------------------------------------
  function defaultState() {
    return {
      config: Object.assign({}, DEFAULT_CONFIG),
      players: DEFAULT_PLAYERS.map(function (x) { return Object.assign({}, x); }),
      questions: DEMO_QUESTIONS.map(function (x) { return Object.assign({}, x); }),
      results: {} // { "YYYY-MM-DD": { playerId: { total, items:[...] } } }
    };
  }

  // ---- Chargement / sauvegarde ---------------------------------------------
  var state = null;

  function load() {
    try {
      var raw = global.localStorage.getItem(KEY);
      if (!raw) { state = defaultState(); save(); return state; }
      var parsed = JSON.parse(raw);
      parsed.config = Object.assign({}, DEFAULT_CONFIG, parsed.config || {});
      parsed.players = parsed.players || [];
      parsed.questions = (parsed.questions || []).map(normalizeQuestion);
      parsed.results = parsed.results || {};
      state = parsed;
    } catch (e) {
      console.warn("État illisible, réinitialisation.", e);
      state = defaultState();
    }
    return state;
  }

  function save() {
    try {
      global.localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      console.error("Impossible d'enregistrer (stockage plein ?)", e);
    }
  }

  // ---- Dates ---------------------------------------------------------------
  function todayKey(d) {
    d = d || new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }
  function monthKey(d) {
    d = d || new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
  }

  // ---- Sélection déterministe des 3 questions du jour ----------------------
  function dailyQuestions(dateKey) {
    dateKey = dateKey || todayKey();
    var qs = state.questions.slice();
    if (qs.length === 0) return [];
    var seed = 0;
    for (var i = 0; i < dateKey.length; i++) seed = (seed * 31 + dateKey.charCodeAt(i)) >>> 0;
    var rand = mulberry32(seed);
    for (var j = qs.length - 1; j > 0; j--) {
      var k = Math.floor(rand() * (j + 1));
      var tmp = qs[j]; qs[j] = qs[k]; qs[k] = tmp;
    }
    return qs.slice(0, Math.min(3, qs.length));
  }

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Choix proposés pour une question (selon son type)
  function choicesFor(question, dateKey) {
    if (question.type === "truefalse") return ["Vrai", "Faux"];
    if (question.type === "text" || question.type === "order") return [];
    // QCM : mélange bonne + mauvaises réponses
    var choices = [question.correct].concat(question.wrong);
    var seed = 0, s = (dateKey || "") + question.id;
    for (var i = 0; i < s.length; i++) seed = (seed * 31 + s.charCodeAt(i)) >>> 0;
    var rand = mulberry32(seed);
    for (var j = choices.length - 1; j > 0; j--) {
      var k = Math.floor(rand() * (j + 1));
      var tmp = choices[j]; choices[j] = choices[k]; choices[k] = tmp;
    }
    return choices;
  }

  // Éléments mélangés pour une question "remettre dans l'ordre"
  function orderItems(question, dateKey) {
    var items = (question.order || []).slice();
    var seed = 0, s = (dateKey || "") + question.id;
    for (var i = 0; i < s.length; i++) seed = (seed * 31 + s.charCodeAt(i)) >>> 0;
    var rand = mulberry32(seed);
    for (var j = items.length - 1; j > 0; j--) {
      var k = Math.floor(rand() * (j + 1));
      var tmp = items[j]; items[j] = items[k]; items[k] = tmp;
    }
    // évite (si possible) de retomber pile sur le bon ordre
    if (items.length > 1 && items.join("¦") === (question.order || []).join("¦")) {
      items.push(items.shift());
    }
    return items;
  }
  function ordersEqual(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  // ---- Comparaison de texte (tolérante) ------------------------------------
  function norm(s) {
    return String(s).toLowerCase().trim()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")   // enlève les accents
      .replace(/[.,;:!?'"()\[\]«»]/g, "")                   // ponctuation
      .replace(/\s+/g, " ");                                 // espaces multiples
  }
  function stripArticle(s) {
    return s.replace(/^(l |le |la |les |un |une |des |du |de |d )/, "").trim();
  }
  function isTextCorrect(input, question) {
    var cand = [question.correct].concat(question.accept || []);
    var set = {};
    cand.forEach(function (c) {
      var n = norm(c);
      set[n] = 1;
      set[stripArticle(n)] = 1;
    });
    var u = norm(input);
    return !!(set[u] || set[stripArticle(u)]);
  }

  // ---- Libellé lisible d'un type -------------------------------------------
  function typeLabel(t) {
    return t === "truefalse" ? "Vrai / Faux"
      : t === "text" ? "Réponse à taper"
      : t === "order" ? "Remettre dans l'ordre"
      : "QCM";
  }

  // ---- API publique --------------------------------------------------------
  global.Store = {
    load: load,
    save: save,
    get state() { return state; },
    defaultState: defaultState,
    demoQuestions: function () {
      return DEMO_QUESTIONS.map(function (x) {
        return q(x.category, x.question, x.correct, { type: x.type, wrong: x.wrong, accept: x.accept, order: x.order, image: x.image });
      });
    },
    newPlayer: function (name, emoji) { return { id: p(), name: name, emoji: emoji }; },
    newQuestion: q,
    todayKey: todayKey,
    monthKey: monthKey,
    dailyQuestions: dailyQuestions,
    choicesFor: choicesFor,
    orderItems: orderItems,
    ordersEqual: ordersEqual,
    isTextCorrect: isTextCorrect,
    typeLabel: typeLabel
  };
})(window);
