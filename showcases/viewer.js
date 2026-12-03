"use strict";
const catalogue = JSON.parse(document.getElementById("catalogue").textContent);
const caseSelect = document.getElementById("choose-case");
const sizeSelect = document.getElementById("choose-size");
const draft = document.getElementById("draft");
const result = document.getElementById("result");
const videos = [draft, result];
const play = document.getElementById("both");
const slider = document.getElementById("frame");
const indicator = document.getElementById("counter");
const audio = document.getElementById("sound");
const notice = document.getElementById("notice");
const fps = 24;
let last = 0;
let playing = false;
let sequence = 0;
let animation = 0;

function pause() {
  sequence++;
  playing = false;
  videos.forEach(v => v.pause());
  cancelAnimationFrame(animation);
  play.textContent = "同步播放";
}
function show(n) {
  const current = Math.max(0,Math.min(last,n));
  slider.value = current;
  indicator.value = "第 " + (current+1) + " / " + (last+1) + " 帧";
}
function seek(n) {
  pause();
  show(n);
  for (const video of videos) if (video.readyState) video.currentTime = (+slider.value+.25)/fps;
}
function tick() {
  if (!playing) return;
  show(Math.floor(draft.currentTime*fps));
  if (!result.seeking && !draft.seeking && Math.abs(result.currentTime - draft.currentTime) > 1.5/fps)
    result.currentTime = draft.currentTime;
  animation = requestAnimationFrame(tick);
}
play.addEventListener("click",async () => {
  if (playing) { seek(Math.floor(draft.currentTime*fps)); return; }
  if (+slider.value === last) seek(0);
  const id = ++sequence;
  playing = true;
  play.textContent = "暂停";
  notice.textContent = "";
  try {
    await Promise.all(videos.map(v => v.play()));
    if (id === sequence) tick();
  } catch {
    if (id !== sequence) return;
    pause();
    notice.textContent = "浏览器未能播放两路视频，可使用下方的单片链接。";
  }
});
slider.addEventListener("input",() => seek(+slider.value));
audio.addEventListener("change",() => { draft.muted = !audio.checked; });
videos.forEach(v => v.addEventListener("ended",() => { if (playing) seek(last); }));
function changeVideo() {
  pause();
  const choice = catalogue[caseSelect.selectedIndex];
  const size = sizeSelect.value;
  draft.poster = choice.posters["768p"] || "";
  draft.src = choice.playback["768p"];
  result.poster = choice.posters[size] || "";
  result.src = choice.playback[size];
  document.getElementById("size-label").textContent = size.toUpperCase() + " · IC 输出";
  last = choice.frames-1;
  slider.max = last;
  show(0);
  notice.textContent = "";
}
function changeCase() {
  const choice = catalogue[caseSelect.selectedIndex];
  const preferred = sizeSelect.value;
  sizeSelect.replaceChildren(...choice.sizes.map(s => new Option(s.toUpperCase(),s)));
  if (choice.sizes.includes(preferred)) sizeSelect.value = preferred;
  else if (choice.sizes.includes("2k")) sizeSelect.value = "2k";
  changeVideo();
}
for (const item of catalogue) caseSelect.add(new Option(item.title,item.id));
caseSelect.addEventListener("change",changeCase);
sizeSelect.addEventListener("change",changeVideo);
if (catalogue.length) { document.getElementById("viewer").hidden=false; changeCase(); }
