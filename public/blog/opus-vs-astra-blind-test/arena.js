const ROUNDS = [
  {
    id: "r1", heading: "Round 1: Open visual and audio prompt", effort: "default effort",
    prompt: "Create an original, memorable visual and auditory interactive experience as a single self-contained HTML file using Canvas 2D or WebGL and the Web Audio API.",
    opus: { src: "/blog/opus-vs-astra-blind-test/r1-alpha.html", title: "Loomsong", size: "52 KB" },
    astra: { src: "/blog/opus-vs-astra-blind-test/r1-beta.html", title: "Vesper", size: "12 KB" },
  },
  {
    id: "r2", heading: "Round 2: Gravitational orbital music box", effort: "effort: medium",
    prompt: "Create an interactive Gravitational Orbital Music Box where planets orbit a central star, cross radial resonance lines to trigger pitched Web Audio chimes, and let you drag to launch new bodies.",
    opus: { src: "/blog/opus-vs-astra-blind-test/r2-beta.html", title: "Strung Orrery", size: "44 KB" },
    astra: { src: "/blog/opus-vs-astra-blind-test/r2-alpha.html", title: "Vesper", size: "16 KB" },
  },
  {
    id: "r3", heading: "Round 3: Neon arena space shooter", effort: "effort: medium",
    prompt: "Create a playable top-down neon arena space shooter (Asteroids meets Geometry Wars) with WASD/arrow movement, mouse aim/fire, Space nova, 3+ enemy types, combos, and procedural Web Audio synth music and SFX.",
    opus: { src: "/blog/opus-vs-astra-blind-test/r3-alpha.html", title: "Kessler Bloom", size: "83 KB" },
    astra: { src: "/blog/opus-vs-astra-blind-test/r3-beta.html", title: "Ion Rift", size: "21 KB" },
  },
  {
    id: "r4", heading: "Round 4: Musical marble run", effort: "effort: medium",
    prompt: "Create an interactive Musical Marble Run / Gravity Pegboard where falling marbles bounce off pegs and angled rails to play velocity-sensitive Web Audio notes, with interactive peg, rail, drop, and erase tools.",
    opus: { src: "/blog/opus-vs-astra-blind-test/r4-beta.html", title: "Pegboard Chimes", size: "50 KB" },
    astra: { src: "/blog/opus-vs-astra-blind-test/r4-alpha.html", title: "Plink", size: "14 KB" },
  },
  {
    id: "r5", heading: "Round 5: Arcade Plinko", effort: "effort: medium",
    prompt: "Create an exciting, juicy, addictive non-musical Plinko arcade game with multiplier edge jackpots, risk levels, fever or bonus pegs, confetti, screen shake, and procedural Web Audio arcade SFX.",
    opus: { src: "/blog/opus-vs-astra-blind-test/r5-alpha.html", title: "Long Shot Plinko", size: "54 KB" },
    astra: { src: "/blog/opus-vs-astra-blind-test/r5-beta.html", title: "Sunset Rush", size: "17 KB" },
  },
];

const MODEL_NAMES = { opus: "Opus 5.6", astra: "Astra 6.3" };
const SLOTS = ["A", "B"];
const AUTO_LOAD_RATIO = 0.45;
const IDLE_MESSAGE = "Select Contender A or Contender B to play this round.";
const SEALED_TEXT = "Sealed";
const VERDICTS = {
  unplayed: () => "Guess or reveal to unseal both.",
  correct: (opusSlot) => `Spot on. Contender ${opusSlot} was Opus 5.6.`,
  fooled: (opusSlot) => `Fooled you. Contender ${opusSlot} was Opus 5.6.`,
  revealed: (opusSlot) => `Revealed. Contender ${opusSlot} was Opus 5.6.`,
};

const roundStates = new Map();
const onScreenRoundIds = new Set();
const autoLoadRoundIds = new Set();
let scoreboardUi = null;
let hasTrackedCompletion = false;

function track(event, properties) {
  window.dispatchEvent(new CustomEvent("blog:track", { detail: { event, properties } }));
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function createButton(label, className, isPressed) {
  const button = createElement("button", className, label);
  button.type = "button";
  if (isPressed !== undefined) button.setAttribute("aria-pressed", String(isPressed));
  return button;
}

function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

function createSlotSwitch(groupLabel, onSelect) {
  const group = createElement("div", "arena-switch");
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", groupLabel);
  const buttons = SLOTS.map((slot) => {
    const button = createButton(`Contender ${slot}`, "arena-switch-option", false);
    button.addEventListener("click", () => onSelect(slot));
    return button;
  });
  group.append(...buttons);
  const sync = (selectedSlot, isDisabled) => {
    buttons.forEach((button, index) => {
      button.setAttribute("aria-pressed", String(SLOTS[index] === selectedSlot));
      button.disabled = isDisabled;
    });
  };
  return { group, sync };
}

function createInitialState(round) {
  const isOpusFirst = Math.random() < 0.5;
  const opus = { model: "opus", ...round.opus };
  const astra = { model: "astra", ...round.astra };
  return {
    round,
    slots: isOpusFirst ? { A: opus, B: astra } : { A: astra, B: opus },
    activeSlot: null,
    favoriteSlot: null,
    opusGuessSlot: null,
    isRevealed: false,
    hasInteracted: false,
  };
}

function findOpusSlot(state) {
  return state.slots.A.model === "opus" ? "A" : "B";
}

function findFavoriteModel(state) {
  return state.favoriteSlot === null ? null : state.slots[state.favoriteSlot].model;
}

function findOutcome(state) {
  if (!state.isRevealed) return "unplayed";
  if (state.opusGuessSlot === null) return "revealed";
  return state.opusGuessSlot === findOpusSlot(state) ? "correct" : "fooled";
}

function countScores() {
  const revealedStates = [...roundStates.values()].filter((state) => state.isRevealed);
  const countOutcome = (outcome) => revealedStates.filter((state) => findOutcome(state) === outcome).length;
  const countFavorites = (model) => revealedStates.filter((state) => findFavoriteModel(state) === model).length;
  return {
    revealedCount: revealedStates.length,
    guessedCount: countOutcome("correct") + countOutcome("fooled"),
    correctCount: countOutcome("correct"),
    opusFavorites: countFavorites("opus"),
    astraFavorites: countFavorites("astra"),
  };
}

function trackCompletion() {
  const scores = countScores();
  if (hasTrackedCompletion || scores.revealedCount < ROUNDS.length) return;
  hasTrackedCompletion = true;
  track("blind_test_completed", {
    total_rounds: ROUNDS.length,
    guessed_count: scores.guessedCount,
    correct_count: scores.correctCount,
    opus_favorites: scores.opusFavorites,
    astra_favorites: scores.astraFavorites,
  });
}

function autoLoadLatestRound() {
  const isLoaded = (state) => state.activeSlot !== null;
  const onScreenStates = [...onScreenRoundIds].map((roundId) => roundStates.get(roundId));
  if (onScreenStates.some((state) => isLoaded(state) && state.hasInteracted)) return;
  const latestFirst = [...autoLoadRoundIds].reverse().map((roundId) => roundStates.get(roundId));
  const target = latestFirst.find((state) => isLoaded(state) || !state.hasInteracted);
  if (target && !isLoaded(target)) loadSlot(target, "A");
}

function handleVisibility(entries) {
  for (const entry of entries) {
    const roundId = entry.target.dataset.round;
    onScreenRoundIds[entry.isIntersecting ? "add" : "delete"](roundId);
    autoLoadRoundIds[entry.intersectionRatio >= AUTO_LOAD_RATIO ? "add" : "delete"](roundId);
  }
  autoLoadLatestRound();
}

function describeFavoriteLead({ opusFavorites, astraFavorites }) {
  if (opusFavorites + astraFavorites === 0) return "No revealed favorites yet.";
  if (opusFavorites === astraFavorites) return "Dead even on favorites.";
  const leader = opusFavorites > astraFavorites ? "opus" : "astra";
  return `${MODEL_NAMES[leader]} leads your favorites by ${Math.abs(opusFavorites - astraFavorites)}.`;
}

function updateScoreboard() {
  if (!scoreboardUi) return;
  const scores = countScores();
  const { statValues, splitBar, splitStatus, pipsByRoundId } = scoreboardUi;
  setText(statValues.revealed, `${scores.revealedCount}/${ROUNDS.length}`);
  setText(statValues.accuracy, `${scores.correctCount}/${scores.guessedCount}`);
  setText(statValues.opusFavorites, String(scores.opusFavorites));
  setText(statValues.astraFavorites, String(scores.astraFavorites));
  splitBar.style.setProperty("--opus-share", String(scores.opusFavorites));
  splitBar.style.setProperty("--astra-share", String(scores.astraFavorites));
  setText(splitStatus, describeFavoriteLead(scores));
  for (const [roundId, pip] of pipsByRoundId) {
    const state = roundStates.get(roundId);
    if (!state) continue;
    const outcome = findOutcome(state);
    pip.element.dataset.outcome = outcome;
    setText(pip.label, outcome);
  }
}

function buildHead(round) {
  const [badge, title] = round.heading.split(": ");
  const head = createElement("div", "arena-head");
  head.append(createElement("span", "arena-badge", badge), createElement("span", "arena-title", title));
  head.append(createElement("span", "arena-meta", round.effort));
  return head;
}

function buildStageSection(state) {
  const toolbar = createElement("div", "arena-toolbar");
  const contenderSwitch = createSlotSwitch("Contender on stage", (slot) => loadSlot(state, slot));
  const stopButton = createButton("Stop", "arena-btn arena-btn-quiet");
  stopButton.addEventListener("click", () => unloadFrame(state));
  toolbar.append(contenderSwitch.group, stopButton);
  const stage = createElement("div", "arena-stage");
  const status = createElement("div", "arena-stage-status", IDLE_MESSAGE);
  status.setAttribute("role", "status");
  stage.append(status);
  return { toolbar, contenderSwitch, stage, status };
}

function buildQuestion(className, question, ...controls) {
  const section = createElement("div", `arena-question ${className}`);
  const controlRow = createElement("div", "arena-question-controls");
  controlRow.append(...controls);
  section.append(createElement("span", "arena-question-label", question), controlRow);
  return section;
}

function buildRevealRow(slot) {
  const row = createElement("div", "arena-reveal-row");
  row.append(createElement("span", "arena-slot-badge", slot));
  const values = {};
  for (const [key, label] of [["model", "Model"], ["title", "Title"], ["size", "Size"]]) {
    const chip = createElement("span", "arena-chip");
    values[key] = createElement("span", "arena-chip-value", SEALED_TEXT);
    chip.append(createElement("span", "arena-chip-label", label), values[key]);
    row.append(chip);
  }
  return { row, values };
}

function buildQuizSection(state) {
  const quiz = createElement("div", "arena-quiz");
  const favoriteSwitch = createSlotSwitch("Which do you prefer?", (slot) => pickFavorite(state, slot));
  const guessSwitch = createSlotSwitch("Which is Opus 5.6?", (slot) => submitGuess(state, slot));
  const revealButton = createButton("Reveal", "arena-btn arena-btn-quiet");
  revealButton.addEventListener("click", () => revealRound(state));
  quiz.append(
    buildQuestion("arena-question-favorite", "Which do you prefer?", favoriteSwitch.group),
    buildQuestion("arena-question-guess", "Which is Opus 5.6?", guessSwitch.group, revealButton),
  );

  const banner = createElement("div", "arena-reveal");
  const verdict = createElement("div", "arena-verdict");
  verdict.setAttribute("role", "status");
  const revealRows = { A: buildRevealRow("A"), B: buildRevealRow("B") };
  banner.append(verdict, revealRows.A.row, revealRows.B.row);
  return { quiz, banner, verdict, revealRows, favoriteSwitch, guessSwitch, revealButton };
}

function buildCard(state) {
  const { round } = state;
  const card = createElement("div", "arena-card");
  card.dataset.round = round.id;
  card.addEventListener("click", () => { state.hasInteracted = true; }, true);
  const stageUi = buildStageSection(state);
  const quizUi = buildQuizSection(state);
  const details = createElement("details", "arena-prompt");
  details.append(createElement("summary", "", "Prompt given to both models"), createElement("p", "", round.prompt));
  card.append(buildHead(round), stageUi.toolbar, stageUi.stage, quizUi.quiz, quizUi.banner, details);
  return { card, ...stageUi, ...quizUi };
}

function syncCard(state) {
  const { ui } = state;
  const outcome = findOutcome(state);
  ui.card.dataset.outcome = outcome;
  ui.contenderSwitch.sync(state.activeSlot, false);
  ui.favoriteSwitch.sync(state.favoriteSlot, false);
  ui.guessSwitch.sync(state.opusGuessSlot, state.isRevealed);
  ui.revealButton.disabled = state.isRevealed;
  setText(ui.verdict, VERDICTS[outcome](findOpusSlot(state)));
  for (const slot of SLOTS) {
    const { row, values } = ui.revealRows[slot];
    const contender = state.slots[slot];
    row.dataset.model = state.isRevealed ? contender.model : "sealed";
    setText(values.model, state.isRevealed ? MODEL_NAMES[contender.model] : SEALED_TEXT);
    setText(values.title, state.isRevealed ? contender.title : SEALED_TEXT);
    setText(values.size, state.isRevealed ? contender.size : SEALED_TEXT);
  }
  updateScoreboard();
}

function createFrame(state, slot) {
  const frame = createElement("iframe", "arena-frame");
  frame.title = `${state.round.heading}, Contender ${slot}`;
  frame.src = state.slots[slot].src;
  const markInteracted = () => { state.hasInteracted = true; };
  frame.addEventListener("load", () => {
    if (!frame.isConnected || !frame.contentWindow) return;
    try {
      frame.contentWindow.addEventListener("pointerdown", markInteracted, true);
      frame.contentWindow.addEventListener("keydown", markInteracted, true);
    } catch {
      setText(state.ui.status, `Could not load Contender ${slot}. Your guesses are saved; try again.`);
      return;
    }
    frame.dataset.loaded = "true";
    setText(state.ui.status, `Contender ${slot} is ready.`);
  });
  return frame;
}

function loadSlot(state, slot) {
  if (state.activeSlot === slot) return;
  for (const loadedState of roundStates.values()) unloadFrame(loadedState);
  state.activeSlot = slot;
  setText(state.ui.status, `Loading Contender ${slot}...`);
  state.ui.stage.append(createFrame(state, slot));
  syncCard(state);
}

function unloadFrame(state) {
  if (state.activeSlot === null) return;
  state.ui.stage.querySelector("iframe").remove();
  state.activeSlot = null;
  setText(state.ui.status, IDLE_MESSAGE);
  syncCard(state);
}

function pickFavorite(state, slot) {
  if (state.favoriteSlot === slot) return;
  state.favoriteSlot = slot;
  const { model, title } = state.slots[slot];
  track("blind_test_favorite", { round_id: state.round.id, favorite_model: model, favorite_title: title, slot });
  syncCard(state);
}

function submitGuess(state, slot) {
  if (state.isRevealed) return;
  state.opusGuessSlot = slot;
  state.isRevealed = true;
  const opusSlot = findOpusSlot(state);
  track("blind_test_guess", {
    round_id: state.round.id,
    guessed_slot: slot,
    actual_opus_slot: opusSlot,
    is_correct: slot === opusSlot,
    favorite_model: findFavoriteModel(state),
  });
  syncCard(state);
  trackCompletion();
}

function revealRound(state) {
  if (state.isRevealed) return;
  state.isRevealed = true;
  track("blind_test_reveal", { round_id: state.round.id, had_guess: state.opusGuessSlot !== null });
  syncCard(state);
  trackCompletion();
}

function resetAllRounds() {
  for (const state of roundStates.values()) {
    unloadFrame(state);
    Object.assign(state, createInitialState(state.round));
    syncCard(state);
  }
  hasTrackedCompletion = false;
}

function mountRound(figure, round, visibilityObserver) {
  const state = createInitialState(round);
  roundStates.set(round.id, state);
  state.ui = buildCard(state);
  figure.replaceChildren(state.ui.card);
  syncCard(state);
  visibilityObserver?.observe(state.ui.card);
}

function buildStats() {
  const grid = createElement("div", "arena-score-grid");
  const statValues = {};
  const stats = [
    ["revealed", "Rounds revealed"],
    ["accuracy", "Opus guesses right"],
    ["opusFavorites", "Preferred Opus 5.6"],
    ["astraFavorites", "Preferred Astra 6.3"],
  ];
  for (const [key, label] of stats) {
    const stat = createElement("div", "arena-stat");
    stat.dataset.stat = key;
    statValues[key] = createElement("span", "arena-stat-value");
    stat.append(createElement("span", "arena-stat-label", label), statValues[key]);
    grid.append(stat);
  }
  return { grid, statValues };
}

function buildSplitBar() {
  const split = createElement("div", "arena-split");
  const splitBar = createElement("div", "arena-split-bar");
  splitBar.append(createElement("span", "arena-split-opus"), createElement("span", "arena-split-astra"));
  const splitStatus = createElement("div", "arena-split-status");
  splitStatus.setAttribute("role", "status");
  const [opusLabel, astraLabel] = Object.values(MODEL_NAMES).map((name) => createElement("span", "", name));
  split.append(opusLabel, splitBar, astraLabel, splitStatus);
  return { split, splitBar, splitStatus };
}

function buildPips() {
  const strip = createElement("div", "arena-pips");
  strip.setAttribute("role", "list");
  strip.setAttribute("aria-label", "Round results");
  const pipsByRoundId = new Map();
  ROUNDS.forEach((round, index) => {
    const element = createElement("div", "arena-pip");
    element.setAttribute("role", "listitem");
    const label = createElement("span", "arena-pip-label");
    element.append(createElement("span", "arena-pip-round", `R${index + 1}`), label);
    pipsByRoundId.set(round.id, { element, label });
    strip.append(element);
  });
  return { strip, pipsByRoundId };
}

function mountScoreboard() {
  const container = document.querySelector("[data-scoreboard]");
  if (!container) return;
  const box = createElement("div", "arena-scoreboard");
  const head = createElement("div", "arena-head");
  head.append(createElement("span", "arena-title", "Blind test results"));
  const { grid, statValues } = buildStats();
  const { split, splitBar, splitStatus } = buildSplitBar();
  const { strip, pipsByRoundId } = buildPips();
  const actions = createElement("div", "arena-score-actions");
  const revealAllButton = createButton("Reveal all", "arena-btn");
  const reshuffleButton = createButton("Shuffle and retry", "arena-btn arena-btn-quiet");
  revealAllButton.addEventListener("click", () => {
    for (const state of roundStates.values()) revealRound(state);
  });
  reshuffleButton.addEventListener("click", resetAllRounds);
  actions.append(revealAllButton, reshuffleButton);
  box.append(head, strip, grid, split, actions);
  container.replaceChildren(box);
  scoreboardUi = { statValues, splitBar, splitStatus, pipsByRoundId };
  updateScoreboard();
}

function createVisibilityObserver() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  return new IntersectionObserver(handleVisibility, { threshold: [0, AUTO_LOAD_RATIO] });
}

const visibilityObserver = createVisibilityObserver();
for (const round of ROUNDS) {
  const figure = document.querySelector(`[data-chart="matchup-${round.id}"]`);
  if (figure) mountRound(figure, round, visibilityObserver);
}
mountScoreboard();
