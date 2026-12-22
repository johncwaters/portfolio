const ROUNDS = [
  {
    id: "r1",
    heading: "Round 1: Open visual and audio prompt",
    effort: "default effort",
    prompt: "Create an original, memorable visual and auditory interactive experience as a single self-contained HTML file using Canvas 2D or WebGL and the Web Audio API.",
    opus: { src: "/blog/opus-vs-astra-blind-test/r1-alpha.html", title: "Loomsong", size: "52 KB" },
    astra: { src: "/blog/opus-vs-astra-blind-test/r1-beta.html", title: "Vesper", size: "12 KB" },
  },
  {
    id: "r2",
    heading: "Round 2: Gravitational orbital music box",
    effort: "effort: medium",
    prompt: "Create an interactive Gravitational Orbital Music Box where planets orbit a central star, cross radial resonance lines to trigger pitched Web Audio chimes, and let you drag to launch new bodies.",
    opus: { src: "/blog/opus-vs-astra-blind-test/r2-beta.html", title: "Strung Orrery", size: "44 KB" },
    astra: { src: "/blog/opus-vs-astra-blind-test/r2-alpha.html", title: "Vesper", size: "16 KB" },
  },
  {
    id: "r3",
    heading: "Round 3: Neon arena space shooter",
    effort: "effort: medium",
    prompt: "Create a playable top-down neon arena space shooter (Asteroids meets Geometry Wars) with WASD/arrow movement, mouse aim/fire, Space nova, 3+ enemy types, combos, and procedural Web Audio synth music and SFX.",
    opus: { src: "/blog/opus-vs-astra-blind-test/r3-alpha.html", title: "Kessler Bloom", size: "83 KB" },
    astra: { src: "/blog/opus-vs-astra-blind-test/r3-beta.html", title: "Ion Rift", size: "21 KB" },
  },
  {
    id: "r4",
    heading: "Round 4: Musical marble run",
    effort: "effort: medium",
    prompt: "Create an interactive Musical Marble Run / Gravity Pegboard where falling marbles bounce off pegs and angled rails to play velocity-sensitive Web Audio notes, with interactive peg, rail, drop, and erase tools.",
    opus: { src: "/blog/opus-vs-astra-blind-test/r4-beta.html", title: "Pegboard Chimes", size: "50 KB" },
    astra: { src: "/blog/opus-vs-astra-blind-test/r4-alpha.html", title: "Plink", size: "14 KB" },
  },
  {
    id: "r5",
    heading: "Round 5: Arcade Plinko",
    effort: "effort: medium",
    prompt: "Create an exciting, juicy, addictive non-musical Plinko arcade game with multiplier edge jackpots, risk levels, fever or bonus pegs, confetti, screen shake, and procedural Web Audio arcade SFX.",
    opus: { src: "/blog/opus-vs-astra-blind-test/r5-alpha.html", title: "Long Shot Plinko", size: "54 KB" },
    astra: { src: "/blog/opus-vs-astra-blind-test/r5-beta.html", title: "Sunset Rush", size: "17 KB" },
  },
];

const MODEL_NAMES = { opus: "Opus 5.6", astra: "Astra 6.3" };
const roundStates = new Map();
const roundControllers = new Map();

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

function createInitialState(round) {
  const isOpusFirst = Math.random() < 0.5;
  return {
    round,
    slots: isOpusFirst
      ? { A: { model: "opus", ...round.opus }, B: { model: "astra", ...round.astra } }
      : { A: { model: "astra", ...round.astra }, B: { model: "opus", ...round.opus } },
    activeSlot: null,
    favoriteSlot: null,
    opusGuessSlot: null,
    isRevealed: false,
  };
}

function stopOtherFrames(exceptRoundId) {
  for (const [roundId, controller] of roundControllers.entries()) {
    if (roundId === exceptRoundId) continue;
    controller.unloadFrame();
  }
}

function renderRevealBox(revealBox, state) {
  if (!state.isRevealed) {
    revealBox.hidden = true;
    revealBox.removeAttribute("data-outcome");
    revealBox.textContent = "";
    return;
  }
  const opusSlot = state.slots.A.model === "opus" ? "A" : "B";
  const hasGuess = state.opusGuessSlot !== null;
  const isCorrect = hasGuess && state.opusGuessSlot === opusSlot;
  revealBox.hidden = false;
  revealBox.dataset.outcome = hasGuess ? (isCorrect ? "correct" : "wrong") : "neutral";
  const verdict = hasGuess
    ? (isCorrect ? "Spot on." : `Fooled you: Contender ${opusSlot} was Opus 5.6.`)
    : "Revealed.";
  const entryA = `Contender A: ${MODEL_NAMES[state.slots.A.model]} · ${state.slots.A.title} (${state.slots.A.size})`;
  const entryB = `Contender B: ${MODEL_NAMES[state.slots.B.model]} · ${state.slots.B.title} (${state.slots.B.size})`;
  revealBox.textContent = `${verdict} ${entryA} | ${entryB}`;
}

function updateScoreboard() {
  const container = document.querySelector("[data-scoreboard]");
  if (!container) return;
  let revealedCount = 0;
  let guessedCount = 0;
  let correctCount = 0;
  let opusFavoriteCount = 0;
  let astraFavoriteCount = 0;
  for (const state of roundStates.values()) {
    if (!state.isRevealed) continue;
    revealedCount += 1;
    const opusSlot = state.slots.A.model === "opus" ? "A" : "B";
    if (state.opusGuessSlot !== null) {
      guessedCount += 1;
      if (state.opusGuessSlot === opusSlot) correctCount += 1;
    }
    if (state.favoriteSlot !== null) {
      const pickedModel = state.slots[state.favoriteSlot].model;
      if (pickedModel === "opus") opusFavoriteCount += 1;
      if (pickedModel === "astra") astraFavoriteCount += 1;
    }
  }
  const setStat = (key, value) => {
    const node = container.querySelector(`[data-stat="${key}"]`);
    if (node) node.textContent = value;
  };
  setStat("revealed", `${revealedCount} / ${ROUNDS.length}`);
  setStat("accuracy", guessedCount > 0 ? `${correctCount} / ${guessedCount}` : "-");
  setStat("opus-fav", String(opusFavoriteCount));
  setStat("astra-fav", String(astraFavoriteCount));
}

function buildStageSection(round) {
  const tabs = createElement("div", "arena-tabs");
  const tabA = createButton("Contender A", "arena-btn", false);
  const tabB = createButton("Contender B", "arena-btn", false);
  const stopButton = createButton("Stop", "arena-btn arena-btn-muted arena-spacer");
  tabs.append(tabA, tabB, stopButton);

  const stage = createElement("div", "arena-stage");
  const placeholder = createElement("div", "arena-placeholder");
  placeholder.append(createElement("span", "", "Select Contender A or Contender B to launch this round."));
  const frame = createElement("iframe", "arena-frame");
  frame.title = round.heading;
  frame.hidden = true;
  stage.append(placeholder, frame);
  return { tabs, tabA, tabB, stopButton, stage, placeholder, frame };
}

function buildQuizSection() {
  const quiz = createElement("div", "arena-quiz");
  const favRow = createElement("div", "arena-quiz-row");
  const favA = createButton("Contender A", "arena-btn", false);
  const favB = createButton("Contender B", "arena-btn", false);
  favRow.append(createElement("span", "arena-quiz-label", "Which do you prefer?"), favA, favB);

  const guessRow = createElement("div", "arena-quiz-row");
  const guessA = createButton("Contender A", "arena-btn", false);
  const guessB = createButton("Contender B", "arena-btn", false);
  const revealButton = createButton("Reveal", "arena-btn arena-btn-muted");
  guessRow.append(createElement("span", "arena-quiz-label", "Which is Opus 5.6?"), guessA, guessB, revealButton);

  const revealBox = createElement("div", "arena-reveal");
  revealBox.setAttribute("role", "status");
  revealBox.hidden = true;
  quiz.append(favRow, guessRow, revealBox);
  return { quiz, favA, favB, guessA, guessB, revealButton, revealBox };
}

function buildCardShell(round) {
  const card = createElement("div", "arena-card");
  const head = createElement("div", "arena-head");
  head.append(createElement("p", "arena-title", round.heading), createElement("span", "arena-meta", round.effort));
  const stageUi = buildStageSection(round);
  const quizUi = buildQuizSection();
  const details = createElement("details", "arena-prompt");
  details.append(createElement("summary", "", "Prompt given to both models"), createElement("p", "", round.prompt));
  card.append(head, stageUi.tabs, stageUi.stage, quizUi.quiz, details);
  return { card, stageUi, quizUi };
}

function mountRound(figure, round) {
  const state = createInitialState(round);
  roundStates.set(round.id, state);
  figure.textContent = "";
  const { card, stageUi, quizUi } = buildCardShell(round);
  figure.append(card);

  const syncUi = () => {
    stageUi.tabA.setAttribute("aria-pressed", String(state.activeSlot === "A"));
    stageUi.tabB.setAttribute("aria-pressed", String(state.activeSlot === "B"));
    quizUi.favA.setAttribute("aria-pressed", String(state.favoriteSlot === "A"));
    quizUi.favB.setAttribute("aria-pressed", String(state.favoriteSlot === "B"));
    quizUi.guessA.setAttribute("aria-pressed", String(state.opusGuessSlot === "A"));
    quizUi.guessB.setAttribute("aria-pressed", String(state.opusGuessSlot === "B"));
    quizUi.guessA.disabled = state.isRevealed;
    quizUi.guessB.disabled = state.isRevealed;
    renderRevealBox(quizUi.revealBox, state);
    updateScoreboard();
  };

  const loadSlot = (slot) => {
    stopOtherFrames(round.id);
    state.activeSlot = slot;
    stageUi.placeholder.hidden = true;
    stageUi.frame.hidden = false;
    stageUi.frame.src = state.slots[slot].src;
    syncUi();
  };

  const unloadFrame = () => {
    if (state.activeSlot === null) return;
    state.activeSlot = null;
    stageUi.frame.src = "about:blank";
    stageUi.frame.hidden = true;
    stageUi.placeholder.hidden = false;
    syncUi();
  };

  const submitGuess = (slot) => {
    if (state.isRevealed) return;
    state.opusGuessSlot = slot;
    state.isRevealed = true;
    syncUi();
  };

  stageUi.tabA.addEventListener("click", () => loadSlot("A"));
  stageUi.tabB.addEventListener("click", () => loadSlot("B"));
  stageUi.stopButton.addEventListener("click", unloadFrame);
  quizUi.favA.addEventListener("click", () => { state.favoriteSlot = "A"; syncUi(); });
  quizUi.favB.addEventListener("click", () => { state.favoriteSlot = "B"; syncUi(); });
  quizUi.guessA.addEventListener("click", () => submitGuess("A"));
  quizUi.guessB.addEventListener("click", () => submitGuess("B"));
  quizUi.revealButton.addEventListener("click", () => { state.isRevealed = true; syncUi(); });

  roundControllers.set(round.id, {
    unloadFrame,
    reveal: () => { state.isRevealed = true; syncUi(); },
    reset: () => mountRound(figure, round),
  });
}

function mountScoreboard() {
  const container = document.querySelector("[data-scoreboard]");
  if (!container) return;
  container.textContent = "";
  const box = createElement("div", "arena-scoreboard");
  const grid = createElement("div", "arena-score-grid");
  const stats = [
    ["revealed", "Rounds revealed", `0 / ${ROUNDS.length}`],
    ["accuracy", "Opus guesses right", "-"],
    ["opus-fav", "Preferred Opus 5.6", "0"],
    ["astra-fav", "Preferred Astra 6.3", "0"],
  ];
  for (const [key, label, initial] of stats) {
    const stat = createElement("div", "arena-stat");
    const valueNode = createElement("span", "arena-stat-value", initial);
    valueNode.dataset.stat = key;
    stat.append(createElement("span", "arena-stat-label", label), valueNode);
    grid.append(stat);
  }
  const actions = createElement("div", "arena-score-actions");
  const revealAll = createButton("Reveal all", "arena-btn");
  const reshuffle = createButton("Shuffle and retry", "arena-btn arena-btn-muted");
  revealAll.addEventListener("click", () => {
    for (const controller of roundControllers.values()) controller.reveal();
  });
  reshuffle.addEventListener("click", () => {
    for (const controller of roundControllers.values()) controller.reset();
    updateScoreboard();
  });
  actions.append(revealAll, reshuffle);
  box.append(grid, actions);
  container.append(box);
}

for (const round of ROUNDS) {
  const figure = document.querySelector(`[data-chart="matchup-${round.id}"]`);
  if (figure) mountRound(figure, round);
}
mountScoreboard();
updateScoreboard();
