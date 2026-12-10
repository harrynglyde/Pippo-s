"use strict";

const { videos, categories, activities } = window.PippoPreviewData;
const grid = document.getElementById("activity-grid");
const filters = document.getElementById("filters");
const more = document.getElementById("more-activities");
const activityStatus = document.getElementById("activity-status");
const spotlight = ["count", "story", "chess", "memory", "freeze", "handwash"];
let category = "all";
let showAll = false;

function buttonFor(label, pressed, callback) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.setAttribute("aria-pressed", String(pressed));
  button.addEventListener("click", callback);
  return button;
}

function renderActivities() {
  const current = category === "all" ? activities : activities.filter(item => item.category === category);
  const shown = category === "all" && !showAll ? spotlight.map(id => activities.find(item => item.id === id)) : current;
  const fragment = document.createDocumentFragment();
  for (const item of shown) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "activity-card";
    card.dataset.video = item.id;
    card.setAttribute("aria-label", `Watch ${item.title}`);
    const photo = document.createElement("img");
    photo.src = item.image;
    photo.alt = "";
    photo.width = 440;
    photo.height = 250;
    photo.loading = "lazy";
    photo.decoding = "async";
    const footer = document.createElement("span");
    footer.className = "activity-text";
    const title = document.createElement("strong");
    title.textContent = item.title;
    const play = document.createElement("span");
    play.className = "activity-play";
    play.setAttribute("aria-hidden", "true");
    play.textContent = "▶";
    footer.append(title, play);
    card.append(photo, footer);
    fragment.append(card);
  }
  grid.replaceChildren(fragment);
  activityStatus.textContent = `Showing ${shown.length} of ${current.length} activities.`;
  more.hidden = category !== "all";
  more.textContent = showAll ? "Show featured activities" : `See all ${activities.length} activities`;
}

for (const [key, label] of [["all", "All activities"], ...categories]) {
  const button = buttonFor(label, key === category, () => {
    category = key;
    showAll = false;
    for (const option of filters.children) option.setAttribute("aria-pressed", String(option === button));
    renderActivities();
  });
  filters.append(button);
}
more.addEventListener("click", () => {
  showAll = !showAll;
  renderActivities();
  if (showAll) grid.querySelector("button")?.focus();
});
renderActivities();

const views = [
  ["home-light", "Light mode", "Earlier Windows Home screen in light mode"],
  ["home-dark", "Dark mode", "Earlier Windows Home screen in dark mode"],
  ["voice-speaking", "Speaking", "Pippo’s speaking state in an earlier Windows build"],
  ["child-profiles", "Profiles", "Fictional child profiles in an earlier Windows build"],
  ["home-tablet-landscape", "Tablet width", "Earlier Windows layout at tablet width"],
  ["home-phone-portrait", "Phone width", "Earlier Windows layout at phone width"],
];
const viewOptions = document.getElementById("screen-options");
for (const [id, label, description] of views) {
  const button = buttonFor(label, id === views[0][0], () => {
    const image = document.getElementById("screen-image");
    image.src = `media/${id}.webp`;
    image.alt = description;
    document.getElementById("screen-caption").textContent = description;
    for (const option of viewOptions.children) option.setAttribute("aria-pressed", String(option === button));
  });
  viewOptions.append(button);
}

const dialog = document.getElementById("video-dialog");
const chapters = document.getElementById("video-chapters");
const note = dialog.querySelector(".dialog-note");
let player = document.getElementById("feature-video");
let opener = null;

function clock(seconds) {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

function openRecording(key, trigger) {
  const video = videos[key];
  if (!video) return;
  opener = trigger;
  const next = player.cloneNode(false);
  player.pause();
  player.replaceWith(next);
  player = next;
  document.getElementById("video-title").textContent = video.title;
  player.src = `media/${key}.mp4`;
  player.poster = `media/${key}.webp`;
  const captions = player.addTextTrack("captions", "English", "en");
  for (const [start, end, text] of video.cues) captions.addCue(new VTTCue(start, end, text));
  captions.mode = "showing";
  chapters.replaceChildren();
  for (const [at, title] of video.chapters) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = `${clock(at)} ${title}`;
    button.addEventListener("click", () => {
      player.currentTime = at;
      player.play().catch(() => {});
    });
    chapters.append(button);
  }
  chapters.hidden = !video.chapters.length;
  note.textContent = "Earlier Windows recording with Pippo’s previous voice. English captions are on by default.";
  player.addEventListener("error", () => { note.textContent = "This video could not load. Close the player and try again."; }, { once: true });
  dialog.showModal();
  player.play().catch(() => {});
}

document.addEventListener("click", event => {
  const button = event.target.closest("[data-video]");
  if (button) openRecording(button.dataset.video, button);
});
document.getElementById("close-video").addEventListener("click", () => dialog.close());
dialog.addEventListener("close", () => {
  player.pause();
  player.removeAttribute("src");
  player.load();
  opener?.focus();
});
for (const duration of document.querySelectorAll("[data-duration]")) {
  duration.textContent = clock(Math.round(videos[duration.dataset.duration].duration));
}
