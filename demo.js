"use strict";

const $ = id => document.getElementById(id);
const screens = [...document.querySelectorAll("[data-view]")];
const avatar = window.BuddyMascot.avatar($("home-sprout"));
const lines = window.PippoDemoVoice;
const voice = $("pippo-voice");
const music = $("music-player");
const musicDialog = $("music-dialog");
const library = { games: "Let’s play!", learning: "Games", family: "Family Games", all: "All games" };
const games = { count: "Counting", pairs: "Memory Match", story: "Make a story" };
let route;
let latestReply;
let playback = 0;
let muted = false;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function button(text, action, className) {
  const node = element("button", text, className);
  node.type = "button";
  node.addEventListener("click", action);
  return node;
}

function speaking(state, label) {
  avatar.setState(state);
  avatar.setLevel(state === "speaking" ? .32 : 0);
  $("sprout-state").textContent = label;
  $("chat-voice-state").textContent = label;
}

function stopVoice() {
  playback += 1;
  voice.pause();
  speaking("listening", "Ready to talk");
}

function playVoice(key) {
  stopVoice();
  $("voice-status").textContent = "";
  if (muted) return;
  const turn = playback;
  voice.src = `assets/voices/${key}.mp3`;
  speaking("thinking", "Getting ready…");
  // Start within the prompt's click to inherit the browser's audio gesture.
  voice.play().catch(() => {
    if (turn !== playback) return;
    speaking("listening", "Ready to talk");
    if (route === "talk") $("voice-status").textContent = "Audio couldn’t start. Try Say it again.";
  });
}

voice.addEventListener("playing", () => {
  if (!voice.paused) speaking("speaking", "Speaking…");
});
voice.addEventListener("ended", () => speaking("listening", "Ready to talk"));

$("sound-toggle").addEventListener("click", () => {
  muted = !muted;
  $("sound-toggle").setAttribute("aria-pressed", String(muted));
  $("sound-toggle").setAttribute("aria-label", muted ? "Unmute Pippo" : "Mute Pippo");
  $("sound-label").textContent = muted ? "Sound off" : "Sound on";
  $("sound-toggle").firstElementChild.textContent = muted ? "🔇" : "🔊";
  music.muted = muted;
  $("voice-button").disabled = muted;
  if (muted) {
    stopVoice();
    $("voice-status").textContent = "";
  }
});

$("music-open").addEventListener("click", () => {
  stopVoice();
  musicDialog.showModal();
});
musicDialog.addEventListener("close", () => music.pause());

function message(who, text) {
  const log = $("messages");
  log.querySelector(".reply-options")?.remove();
  const bubble = element("p", undefined, who === "You" ? "message from-user" : "message");
  bubble.append(element("strong", who), document.createTextNode(text));
  log.append(bubble);
  log.scrollTop = log.scrollHeight;
}

function resetChat() {
  stopVoice();
  latestReply = null;
  $("voice-button").hidden = true;
  $("voice-status").textContent = "";
  $("messages").replaceChildren();
  message("Pippo", lines.greeting);
}

function reply(key) {
  message("Pippo", lines[key]);
  latestReply = key;
  $("voice-button").hidden = false;
  playVoice(key);
}

function replyOptions(options) {
  const log = $("messages");
  const actions = element("div", undefined, "reply-options");
  for (const [label, select] of options) actions.append(button(label, select, "play-chip"));
  log.append(actions);
  log.scrollTop = log.scrollHeight;
}

function quizAnswers() {
  replyOptions(["Elephant", "Rabbit", "Duck"].map(animal => [animal, () => {
    message("You", animal);
    const correct = animal === "Elephant";
    reply(correct ? "quiz-yes" : "quiz-retry");
    if (!correct) quizAnswers();
  }]));
}

const prompts = {
  robot: "Tell me about robots!", riddle: "Ask me a riddle.", count: "Let's play Counting.",
  pairs: "Let's play Memory Match.", story: "Let's make a story!", quiz: "Ask me a quiz question.", joke: "Tell me a joke!",
};
for (const prompt of document.querySelectorAll("[data-prompt]")) {
  prompt.addEventListener("click", () => {
    const key = prompt.dataset.prompt;
    go("talk");
    message("You", prompts[key]);
    reply(key);
    if (Object.hasOwn(games, key)) replyOptions([[`Open ${games[key]}`, () => go(key)]]);
    if (key === "quiz") quizAnswers();
    if (key === "riddle") replyOptions([["Tell me the answer", () => reply("riddle-answer")]]);
  });
}
$("reset-chat").addEventListener("click", resetChat);
$("voice-button").addEventListener("click", () => { if (latestReply) playVoice(latestReply); });
resetChat();

const levels = [
  { range: "1 to 5", rounds: [["🍎", "apples", 3, [2, 3, 4]], ["⭐", "stars", 5, [4, 3, 5]], ["🍃", "leaves", 2, [2, 1, 3]]] },
  { range: "4 to 9", rounds: [["🦋", "butterflies", 6, [6, 7, 5]], ["🌼", "flowers", 8, [7, 9, 8]], ["🍊", "oranges", 4, [5, 4, 6]]] },
  { range: "8 to 12", rounds: [["🍓", "strawberries", 10, [9, 10, 11]], ["🐚", "shells", 12, [10, 11, 12]], ["🚀", "rockets", 8, [8, 9, 10]]] },
];
const count = { level: 0, round: 0, mistakes: 0, stars: 0 };
const levelDialog = $("level-dialog");

function showRound(focus = false) {
  $("count-board").hidden = false;
  $("count-result").hidden = true;
  $("count-next").hidden = true;
  $("count-feedback").textContent = "";
  $("choose-level").textContent = `Level ${count.level + 1}`;
  const rounds = levels[count.level].rounds;
  const [emoji, plural, answer, options] = rounds[count.round];
  $("count-progress").textContent = `Round ${count.round + 1} of ${rounds.length}`;
  $("count-question").textContent = `How many ${plural} are there?`;
  $("count-objects").setAttribute("aria-label", `${answer} ${plural}`);
  $("count-objects").replaceChildren(...Array.from({ length: answer }, () => element("span", emoji)));
  const choices = $("count-answers");
  choices.replaceChildren(...options.map(number => button(number, event => {
    const choice = event.currentTarget;
    if (number !== answer) {
      count.mistakes += 1;
      choice.classList.add("incorrect");
      $("count-feedback").textContent = lines.retry;
      playVoice("retry");
      return;
    }
    if (count.mistakes === 0) count.stars += 1;
    choice.classList.add("correct");
    for (const tile of choices.children) tile.disabled = true;
    $("count-feedback").textContent = `That’s right! There are ${answer} ${plural}.`;
    $("count-next").textContent = count.round + 1 === rounds.length ? "See your result" : "Next";
    $("count-next").hidden = false;
    $("count-next").focus();
    playVoice("correct");
  })));
  if (focus) $("count-question").focus();
}

function startCounting(level = count.level, focus = true) {
  Object.assign(count, { level, round: 0, mistakes: 0, stars: 0 });
  showRound(focus);
}

$("count-next").addEventListener("click", () => {
  const total = levels[count.level].rounds.length;
  if (count.round + 1 === total) {
    $("count-board").hidden = true;
    $("count-result").hidden = false;
    $("count-progress").textContent = "Round complete";
    $("count-score").textContent = `You counted all ${total} groups and earned ${count.stars} of ${total} first-try stars.`;
    $("count-result-title").focus();
    playVoice("complete");
    return;
  }
  stopVoice();
  count.round += 1;
  count.mistakes = 0;
  showRound(true);
});
$("count-replay").addEventListener("click", () => { stopVoice(); startCounting(); });
$("close-levels").addEventListener("click", () => levelDialog.close());
$("choose-level").addEventListener("click", () => {
  $("level-options").replaceChildren(...levels.map(({ range }, index) => {
    const tile = button(`Level ${index + 1}`, () => {
      levelDialog.close();
      stopVoice();
      startCounting(index);
    });
    tile.setAttribute("aria-pressed", String(index === count.level));
    tile.append(element("small", `Numbers ${range}`));
    return tile;
  }));
  levelDialog.showModal();
});
startCounting(0, false);

const pairPictures = [["🍎", "Apple"], ["🌻", "Sunflower"], ["🚀", "Rocket"], ["🐢", "Turtle"], ["🌈", "Rainbow"], ["🦋", "Butterfly"]];
const memory = { cards: [], open: [], matched: new Set(), scores: [0, 0], turn: 0, twoPlayers: false, timer: 0 };

function paintPairs() {
  const complete = memory.matched.size === memory.cards.length;
  const heading = $("pair-turn");
  if (memory.twoPlayers) {
    heading.textContent = `Player 1: ${memory.scores[0]} · Player 2: ${memory.scores[1]}`;
    if (!complete) heading.textContent += ` · Player ${memory.turn + 1}’s turn`;
  } else {
    heading.textContent = `${memory.matched.size / 2} of ${memory.cards.length / 2} pairs found`;
  }
  [...$("pair-board").children].forEach((card, index) => {
    const matched = memory.matched.has(index);
    const open = matched || memory.open.includes(index);
    const [emoji, label] = memory.cards[index];
    card.textContent = open ? emoji : "🌱";
    card.classList.toggle("flipped", open);
    card.classList.toggle("matched", matched);
    const detail = matched ? `${label}, matched` : open ? label : "face down";
    card.setAttribute("aria-label", `Card ${index + 1}, ${detail}`);
    card.setAttribute("aria-disabled", String(open || memory.open.length === 2));
  });
}

function pickPair(index) {
  if (memory.open.length === 2 || memory.open.includes(index) || memory.matched.has(index)) return;
  memory.open.push(index);
  if (memory.open.length === 2) {
    const [first, second] = memory.open;
    if (memory.cards[first] === memory.cards[second]) {
      memory.matched.add(first);
      memory.matched.add(second);
      memory.scores[memory.turn] += 1;
      memory.open = [];
      const done = memory.matched.size === memory.cards.length;
      $("pair-feedback").textContent = done ? "You matched every pair!" : lines.match;
      playVoice(done ? "complete" : "match");
    } else {
      $("pair-feedback").textContent = "Different cards. Try another pair.";
      memory.timer = window.setTimeout(() => {
        memory.open = [];
        if (memory.twoPlayers) memory.turn = 1 - memory.turn;
        paintPairs();
      }, 950);
    }
  }
  paintPairs();
}

function startPairs() {
  clearTimeout(memory.timer);
  const pictures = pairPictures.slice(0, $("pair-difficulty").value === "easy" ? 4 : 6);
  const cards = [...pictures, ...pictures];
  for (let i = cards.length - 1; i > 0; i -= 1) {
    const pick = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[pick]] = [cards[pick], cards[i]];
  }
  Object.assign(memory, { cards, open: [], matched: new Set(), scores: [0, 0], turn: 0 });
  $("pair-feedback").textContent = "Turn over two cards.";
  $("pair-board").replaceChildren(...cards.map((_, index) => button("", () => pickPair(index))));
  paintPairs();
}

$("pair-player").addEventListener("click", () => {
  memory.twoPlayers = !memory.twoPlayers;
  $("pair-player").setAttribute("aria-pressed", String(memory.twoPlayers));
  $("pair-player").textContent = memory.twoPlayers ? "Play on my own" : "Play with a friend";
  startPairs();
});
$("pair-difficulty").addEventListener("change", startPairs);
$("pair-reset").addEventListener("click", startPairs);
startPairs();

const scenes = [
  { cue: "story-who", options: [["🐢", "Turtle", "a curious turtle"], ["🦆", "Duck", "a little duck"], ["🐰", "Bunny", "a brave bunny"]] },
  { cue: "story-where", options: [["🌳", "Forest", "a leafy forest"], ["🌊", "Ocean", "the sunny shore"], ["🌙", "Moon", "the moon"]] },
  { cue: "story-end", options: [["💛", "Help a friend", "helped a new friend find the way home"], ["💃", "Have a dance", "made up a dance and taught it to a friend"], ["🌟", "Find a treasure", "found a shining treasure and shared it with a friend"]] },
];
const story = [];

function showStory(focus = false) {
  const next = scenes[story.length];
  $("story-board").hidden = !next;
  $("story-result").hidden = Boolean(next);
  if (!next) {
    const [hero, place, ending] = story;
    $("story-progress").textContent = "Story complete";
    $("story-title").textContent = `${hero[1]} visits the ${place[1].toLowerCase()}`;
    $("story-text").textContent = `One morning, ${hero[2]} set off for ${place[2]}. Along the way, they ${ending[2]}. They went home with a new story to tell.`;
    $("story-ending-icons").textContent = story.map(option => option[0]).join(" ");
    if (focus) $("story-title").focus();
    return;
  }
  $("story-progress").textContent = `Choice ${story.length + 1} of ${scenes.length}`;
  $("story-picks").textContent = story.map(option => option[0]).join(" ");
  $("story-question").textContent = lines[next.cue];
  $("story-options").replaceChildren(...next.options.map(option => {
    const [emoji, name] = option;
    const tile = button(name, () => {
      story.push(option);
      showStory(true);
      playVoice(scenes[story.length]?.cue || "complete");
    });
    const picture = element("span", emoji);
    picture.setAttribute("aria-hidden", "true");
    tile.prepend(picture);
    return tile;
  }));
  if (focus) $("story-question").focus();
}

function restartStory() {
  story.length = 0;
  showStory(true);
  playVoice("story-who");
}
$("story-restart").addEventListener("click", restartStory);
$("story-replay").addEventListener("click", restartStory);
showStory();

function navigate(focus = false) {
  const requested = location.hash.slice(1);
  const view = Object.hasOwn(library, requested) ? "games" : requested;
  const active = screens.find(screen => screen.dataset.view === view) || screens[0];
  const next = active.dataset.view === "games" ? requested : active.dataset.view;
  if (route === next) return;
  route = next;
  stopVoice();
  $("voice-status").textContent = "";
  if (musicDialog.open) musicDialog.close();
  $("demo-shell").dataset.routeView = active.dataset.view;
  for (const screen of screens) screen.hidden = screen !== active && !(route === "talk" && screen.dataset.view === "home");
  if (active.dataset.view === "games") {
    $("library-title").textContent = library[route];
    $("all-games").hidden = route !== "games";
    const back = active.querySelector(".game-back");
    back.href = route === "games" ? "#home" : "#games";
    back.textContent = route === "games" ? "‹ Home" : "‹ Categories";
    for (const card of active.querySelectorAll("[data-library]")) {
      card.hidden = route === "all" ? card.dataset.library === "categories"
        : card.dataset.library !== (route === "games" ? "categories" : route);
    }
  }
  if (focus) {
    (active.querySelector("h1") || active.querySelector(".talk-action")).focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }
}

function go(where) {
  location.hash = where;
  navigate(true);
}

function useLocalLink(link, action) {
  link.addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    action();
  });
}

for (const link of document.querySelectorAll("[data-intro]")) {
  useLocalLink(link, () => {
    const game = link.dataset.intro;
    go(game);
    playVoice(game);
  });
}
for (const action of document.querySelectorAll('a[href="#talk"]')) {
  useLocalLink(action, () => {
    const fresh = route !== "talk" && !latestReply;
    go("talk");
    if (fresh) {
      latestReply = "greeting";
      $("voice-button").hidden = false;
      playVoice("greeting");
    }
  });
}
window.addEventListener("hashchange", () => navigate(true));
navigate();
