/* ============================================================
   storage.js — état de l'application (localStorage)
   Tout est stocké dans le navigateur de l'appareil.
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
  var DEMO_QUESTIONS = [
    q("Géographie", "Quelle est la capitale de l'Australie ?", "Canberra", ["Sydney", "Melbourne", "Perth"]),
    q("Histoire", "En quelle année a eu lieu la Révolution française ?", "1789", ["1715", "1804", "1848"]),
    q("Sciences", "Quel est l'organe qui produit l'insuline ?", "Le pancréas", ["Le foie", "Les reins", "La rate"]),
    q("Culture", "Qui a peint la Joconde ?", "Léonard de Vinci", ["Michel-Ange", "Raphaël", "Botticelli"]),
    q("Sport", "Combien de joueurs composent une équipe de football sur le terrain ?", "11", ["9", "10", "12"]),
    q("Géographie", "Quel est le plus long fleuve du monde ?", "Le Nil", ["L'Amazone", "Le Mississippi", "Le Yangtsé"]),
    q("Sciences", "Quelle planète est la plus proche du Soleil ?", "Mercure", ["Vénus", "Mars", "La Terre"]),
    q("Culture", "Quel écrivain a créé le personnage de Sherlock Holmes ?", "Arthur Conan Doyle", ["Agatha Christie", "Edgar Poe", "Maurice Leblanc"]),
    q("Histoire", "Quel empereur a fait construire le Colisée de Rome ?", "Vespasien", ["Néron", "Auguste", "César"]),
    q("Divers", "Combien de côtés a un hexagone ?", "6", ["5", "7", "8"]),
    q("Sciences", "Quel gaz les plantes absorbent-elles pour la photosynthèse ?", "Le dioxyde de carbone", ["L'oxygène", "L'azote", "L'hydrogène"]),
    q("Géographie", "Dans quel pays se trouve la ville de Marrakech ?", "Le Maroc", ["L'Algérie", "La Tunisie", "L'Égypte"]),
    q("Culture", "Combien de cordes possède un violon ?", "4", ["5", "6", "3"]),
    q("Sport", "Tous les combien d'années ont lieu les Jeux Olympiques d'été ?", "4 ans", ["2 ans", "3 ans", "5 ans"]),
    q("Divers", "Quelle est la monnaie du Japon ?", "Le yen", ["Le won", "Le yuan", "Le baht"])
  ];

  // ---- Helpers de création -------------------------------------------------
  function p() { return "p" + Math.random().toString(36).slice(2, 9); }
  function q(category, question, correct, wrong) {
    return {
      id: "q" + Math.random().toString(36).slice(2, 9),
      category: category,
      question: question,
      correct: correct,
      wrong: wrong.slice()
    };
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
      // garde-fous
      parsed.config = Object.assign({}, DEFAULT_CONFIG, parsed.config || {});
      parsed.players = parsed.players || [];
      parsed.questions = parsed.questions || [];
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
  // Même tirage pour toute la famille le même jour.
  function dailyQuestions(dateKey) {
    dateKey = dateKey || todayKey();
    var qs = state.questions.slice();
    if (qs.length === 0) return [];
    // graine à partir de la date
    var seed = 0;
    for (var i = 0; i < dateKey.length; i++) seed = (seed * 31 + dateKey.charCodeAt(i)) >>> 0;
    // mélange déterministe (Fisher-Yates avec PRNG mulberry32)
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

  // Mélange l'ordre d'affichage des 4 réponses pour une question donnée
  function shuffledChoices(question, dateKey) {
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

  // ---- API publique --------------------------------------------------------
  global.Store = {
    load: load,
    save: save,
    get state() { return state; },
    defaultState: defaultState,
    demoQuestions: function () { return DEMO_QUESTIONS.map(function (x) { return q(x.category, x.question, x.correct, x.wrong); }); },
    newPlayer: function (name, emoji) { return { id: p(), name: name, emoji: emoji }; },
    newQuestion: q,
    todayKey: todayKey,
    monthKey: monthKey,
    dailyQuestions: dailyQuestions,
    shuffledChoices: shuffledChoices
  };
})(window);
