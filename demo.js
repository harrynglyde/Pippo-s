"use strict";

const $ = id => document.getElementById(id);
const screens = [...document.querySelectorAll("[data-view]")];
const homeAvatar = window.BuddyMascot.avatar($("home-sprout"));
const talkAvatar = window.BuddyMascot.avatar($("talk-sprout"));
homeAvatar.setState("listening");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const exchanges = {
  robot: {
    prompt: "Can you name a friendly robot?",
    reply: "Yes! A friendly robot is like a helper that has wheels and lights. Do you have any favorite toys with wheels or lights?",
  },
  count: {
    prompt: "Can you count with me?",
    reply: "Let's count together! One, two, three! Your turn to say four, five, and six!",
  },
  riddle: {
    prompt: "Ask me a riddle.",
    reply: "Here is a riddle! I am round and bouncy, and you can kick me or throw me. What am I? Take a guess!",
  },
};
const voice = new Audio();
voice.preload = "none";
let latestReply = null;
let replyTimer = 0;

function speaking(state, label) {
  talkAvatar.setState(state);
  $("sprout-state").textContent = label;
}

function addMessage(who, text) {
  const bubble = document.createElement("p");
  bubble.className = `message${who === "You" ? " from-user" : ""}`;
  const name = document.createElement("strong");
  name.textContent = who;
  bubble.append(name, document.createTextNode(text));
  const log = $("messages");
  log.append(bubble);
  log.scrollTop = log.scrollHeight;
}

function resetChat() {
  clearTimeout(replyTimer);
  voice.pause();
  latestReply = null;
  $("voice-button").hidden = true;
  $("voice-status").textContent = "";
  $("messages").replaceChildren();
  speaking("listening", "Ready to talk");
  addMessage("Pippo", "Hi! Pick something below and we can talk about it.");
}

for (const button of document.querySelectorAll("[data-prompt]")) {
  button.addEventListener("click", () => {
    const key = button.dataset.prompt;
    const { prompt, reply } = exchanges[key];
    voice.pause();
    clearTimeout(replyTimer);
    latestReply = null;
    $("voice-button").hidden = true;
    $("voice-status").textContent = "";
    addMessage("You", prompt);
    speaking("thinking", "Thinking…");
    replyTimer = window.setTimeout(() => {
      addMessage("Pippo", reply);
      latestReply = key;
      $("voice-button").hidden = false;
      $("voice-button").textContent = "Play reply";
      speaking("listening", "Ready to talk");
    }, reducedMotion ? 0 : 360);
  });
}
$("reset-chat").addEventListener("click", resetChat);
$("voice-button").addEventListener("click", async () => {
  if (!latestReply) return;
  if (!voice.paused) {
    voice.pause();
    return;
  }
  const clip = `assets/voices/${latestReply}.mp3`;
  if (!voice.getAttribute("src")?.endsWith(clip)) voice.src = clip;
  voice.currentTime = 0;
  try {
    await voice.play();
  } catch {
    $("voice-status").textContent = "This recording could not play. The reply is still available in the conversation.";
  }
});
voice.addEventListener("playing", () => {
  $("voice-button").textContent = "Stop reply";
  speaking("speaking", "Playing Pippo’s recording");
});
function voiceStopped() {
  $("voice-button").textContent = "Play reply";
  if (latestReply) speaking("listening", "Ready to talk");
}
voice.addEventListener("pause", voiceStopped);
voice.addEventListener("ended", voiceStopped);
resetChat();

const levels = [
  { range: "1 to 5", rounds: [["🍎", "apple", "apples", 3, [2, 3, 4]], ["⭐", "star", "stars", 5, [4, 3, 5]], ["🍃", "leaf", "leaves", 2, [2, 1, 3]]] },
  { range: "4 to 9", rounds: [["🦋", "butterfly", "butterflies", 6, [6, 7, 5]], ["🌼", "flower", "flowers", 8, [7, 9, 8]], ["🍊", "orange", "oranges", 4, [5, 4, 6]]] },
  { range: "8 to 12", rounds: [["🍓", "strawberry", "strawberries", 10, [9, 10, 11]], ["🐚", "shell", "shells", 12, [10, 11, 12]], ["🚀", "rocket", "rockets", 8, [8, 9, 10]]] },
];
const count = { level: 0, round: 0, tries: 0, stars: 0, answered: false };
const levelDialog = $("level-dialog");

function showRound(focus = false) {
  $("count-board").hidden = false;
  $("count-result").hidden = true;
  $("count-next").hidden = true;
  $("count-feedback").textContent = "";
  $("choose-level").textContent = `Level ${count.level + 1}`;
  const rounds = levels[count.level].rounds;
  const [emoji, singular, plural, answer, options] = rounds[count.round];
  $("count-progress").textContent = `Round ${count.round + 1} of ${rounds.length}`;
  $("count-question").textContent = `How many ${plural}?`;
  const objects = $("count-objects");
  objects.setAttribute("role", "list");
  objects.setAttribute("aria-label", `${plural} to count`);
  const pictures = Array.from({ length: answer }, () => {
    const picture = document.createElement("span");
    picture.setAttribute("role", "listitem");
    picture.setAttribute("aria-label", singular);
    picture.textContent = emoji;
    return picture;
  });
  objects.replaceChildren(...pictures);
  const choices = $("count-answers");
  choices.replaceChildren();
  for (const number of options) {
    const choice = document.createElement("button");
    choice.type = "button";
    choice.textContent = number;
    choice.addEventListener("click", () => {
      if (count.answered) return;
      count.tries += 1;
      if (number !== answer) {
        choice.classList.add("incorrect");
        $("count-feedback").textContent = "Try again. Count each picture once.";
        return;
      }
      count.answered = true;
      if (count.tries === 1) count.stars += 1;
      choice.classList.remove("incorrect");
      choice.classList.add("correct");
      choices.querySelectorAll("button").forEach(button => { button.disabled = true; });
      $("count-feedback").textContent = `That's right! There are ${answer} ${plural}.`;
      $("count-next").textContent = count.round + 1 === rounds.length ? "See your result" : "Next round";
      $("count-next").hidden = false;
      $("count-next").focus();
    });
    choices.append(choice);
  }
  if (focus) $("count-question").focus();
}

function startCounting(level = count.level, focus = true) {
  Object.assign(count, { level, round: 0, tries: 0, stars: 0, answered: false });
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
    return;
  }
  Object.assign(count, { round: count.round + 1, tries: 0, answered: false });
  showRound(true);
});
$("count-replay").addEventListener("click", () => startCounting());
$("close-levels").addEventListener("click", () => levelDialog.close());
$("choose-level").addEventListener("click", () => {
  const options = $("level-options");
  options.replaceChildren();
  levels.forEach(({ range }, index) => {
    const choice = document.createElement("button");
    choice.type = "button";
    choice.textContent = `Level ${index + 1}`;
    choice.setAttribute("aria-pressed", String(index === count.level));
    const numbers = document.createElement("small");
    numbers.textContent = `Numbers ${range}`;
    choice.append(numbers);
    choice.addEventListener("click", () => {
      levelDialog.close();
      startCounting(index);
    });
    options.append(choice);
  });
  levelDialog.showModal();
});
startCounting(0, false);

const scenes = [
  { question: "Who is in your story?", options: [["🐢", "Turtle", "a curious turtle"], ["🦆", "Duck", "a little duck"], ["🐰", "Bunny", "a brave bunny"]] },
  { question: "Where do they go?", options: [["🌳", "Forest", "a leafy forest"], ["🌊", "Ocean", "the sunny shore"], ["🌙", "Moon", "the moon"]] },
  { question: "How does it end?", options: [["💛", "Help a friend", "helped a new friend find the way home"], ["💃", "Have a dance", "made up a dance and taught it to a friend"], ["🌟", "Find a treasure", "found a shining treasure and shared it with a friend"]] },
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
  $("story-question").textContent = next.question;
  const choices = $("story-options");
  choices.replaceChildren();
  for (const option of next.options) {
    const [emoji, name] = option;
    const button = document.createElement("button");
    button.type = "button";
    const picture = document.createElement("span");
    picture.textContent = emoji;
    picture.setAttribute("aria-hidden", "true");
    button.append(picture, document.createTextNode(name));
    button.addEventListener("click", () => { story.push(option); showStory(true); });
    choices.append(button);
  }
  if (focus) $("story-question").focus();
}

function restartStory() {
  story.length = 0;
  showStory(true);
}
$("story-restart").addEventListener("click", restartStory);
$("story-replay").addEventListener("click", restartStory);
showStory();

function navigate(focus = false) {
  const requested = location.hash.slice(1);
  const route = screens.some(screen => screen.dataset.view === requested) ? requested : "home";
  for (const screen of screens) screen.hidden = screen.dataset.view !== route;
  const category = ["count", "story"].includes(route) ? "games" : route;
  for (const tab of document.querySelectorAll("[data-route]")) {
    if (tab.dataset.route === category) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  }
  if (route !== "talk") voice.pause();
  if (focus) {
    screens.find(screen => screen.dataset.view === route).querySelector("h1").focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }
}
window.addEventListener("hashchange", () => navigate(true));
navigate();
