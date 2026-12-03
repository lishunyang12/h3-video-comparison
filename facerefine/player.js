"use strict";

const direct = document.getElementById("direct");
const refined = document.getElementById("refined");
const crop = document.getElementById("crop-video");
const pair = [direct, refined];
const play = document.getElementById("play-pair");
const timeline = document.getElementById("position");
const frameLabel = document.getElementById("frame");
const sound = document.getElementById("sound");
const statusMessage = document.getElementById("status");
const lastFrame = Number(timeline.max);
const fps = 24;
let selected = 0;
let playing = false;
let animation = 0;
let action = 0;

function display(frame) {
  selected = Math.max(0, Math.min(lastFrame, frame));
  timeline.value = selected;
  frameLabel.textContent = '第 ' + (selected + 1) + ' / ' + (lastFrame + 1) + ' 帧';
  timeline.setAttribute("aria-valuetext", frameLabel.textContent);
}

function stopPair() {
  action++;
  playing = false;
  cancelAnimationFrame(animation);
  pair.forEach(video => video.pause());
  play.textContent = "同步播放";
}

function setFrame(frame) {
  stopPair();
  display(frame);
  // Seek into the frame so a rounded timestamp cannot land on its predecessor.
  pair.forEach(video => { video.currentTime = (selected + 0.25) / fps; });
}

function tick() {
  if (!playing) return;
  display(Math.floor(direct.currentTime * fps));
  if (!refined.seeking && !direct.seeking && Math.abs(refined.currentTime - direct.currentTime) > 1.5 / fps) {
    refined.currentTime = direct.currentTime;
  }
  animation = requestAnimationFrame(tick);
}

async function playPair() {
  if (selected === lastFrame) setFrame(0);
  crop.pause();
  const request = ++action;
  playing = true;
  play.textContent = "暂停";
  statusMessage.hidden = true;
  try {
    await Promise.all(pair.map(video => video.play()));
    if (request === action) tick();
  } catch {
    if (request !== action) return;
    stopPair();
    statusMessage.hidden = false;
    statusMessage.textContent = "浏览器未能同时播放两段视频。可以重试，或下载两侧的原始 MP4。";
  }
}

play.addEventListener("click", () => {
  if (playing) setFrame(Math.floor(direct.currentTime * fps));
  else playPair();
});
timeline.addEventListener("input", () => setFrame(Number(timeline.value)));
document.getElementById("prev").addEventListener("click", () => setFrame(selected - 1));
document.getElementById("next").addEventListener("click", () => setFrame(selected + 1));
sound.addEventListener("change", () => { direct.muted = !sound.checked; });
crop.addEventListener("play", () => { if (playing) setFrame(Math.floor(direct.currentTime * fps)); });
for (const video of pair) {
  video.addEventListener("ended", () => { if (playing) setFrame(lastFrame); });
}
function enableControls() {
  if (!pair.every(video => video.readyState >= HTMLMediaElement.HAVE_METADATA)) return;
  pair.forEach(video => { video.controls = false; });
  document.getElementById("transport").hidden = false;
}
pair.forEach(video => video.addEventListener("loadedmetadata", enableControls));
display(0);
enableControls();
