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
const detail = document.getElementById("detail");
const viewer = document.getElementById("viewer");
const focusPoints = {center:[50,50], tl:[25,25], tr:[75,25], bl:[25,75], br:[75,75]};
const outputWidths = {"1080p":1920,"2k":2560,"4k":3840};
const fps = 24;
let last = 0;
let playing = false;
let sequence = 0;
let animation = 0;
let pendingFrame = null;

function saveView() {
  if (!location.protocol.startsWith("http")) return;
  const url = new URL(location.href);
  url.searchParams.set("case",caseSelect.value);
  url.searchParams.set("size",sizeSelect.value);
  if (+slider.value) url.searchParams.set("frame",1 + Number(slider.value));
  else url.searchParams.delete("frame");
  if (detail.value === "fit") url.searchParams.delete("detail");
  else url.searchParams.set("detail",detail.value);
  history.replaceState(null,"",url);
}

function setDetail() {
  const point = focusPoints[detail.value];
  const viewportWidth = viewer.querySelector(".viewport").clientWidth;
  const pixels = Math.max(viewportWidth,outputWidths[sizeSelect.value] / window.devicePixelRatio);
  viewer.classList.toggle("detail",Boolean(point));
  if (point) {
    viewer.style.setProperty("--detail-width",pixels+"px");
    viewer.style.setProperty("--focus-x",point[0]+"%");
    viewer.style.setProperty("--focus-y",point[1]+"%");
  }
}
detail.addEventListener("change",() => { setDetail(); saveView(); });
window.addEventListener("resize",setDetail);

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
  pendingFrame=Number(slider.value);
  for (const video of videos) if (video.readyState) video.currentTime = (pendingFrame+.25)/fps;
  saveView();
}
for (const video of videos) video.addEventListener("loadedmetadata",() => {
  if (pendingFrame !== null) video.currentTime=(pendingFrame+.25)/fps;
});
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
  pendingFrame=null;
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
  setDetail();
  saveView();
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
if (catalogue.length) {
  viewer.hidden=false;
  const params = new URLSearchParams(location.search);
  const selected = catalogue.find(c => c.id === params.get("case"));
  if (selected) caseSelect.value=selected.id;
  changeCase();
  if (catalogue[caseSelect.selectedIndex].sizes.includes(params.get("size"))) {
    sizeSelect.value=params.get("size");
    changeVideo();
  }
  if (Object.hasOwn(focusPoints,params.get("detail"))) {
    detail.value=params.get("detail");
    setDetail();
  }
  const frame=Number(params.get("frame"));
  if (Number.isInteger(frame) && frame>=1) seek(frame-1);
  else saveView();
}
