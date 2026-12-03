"use strict";
const videos = [...document.querySelectorAll("video")];
const master = videos[0];
const linked = document.getElementById("linked");
const timeline = document.getElementById("timeline");
const play = document.getElementById("play");
const audio = document.getElementById("audio-source");
const status = document.getElementById("playback-status");
let controlling = false;
let seeking = false;
const frameCount = Number(document.body.dataset.frames);
const fps = Number(document.body.dataset.fps);
function duration() { return Number.isFinite(master.duration) ? master.duration : frameCount / fps; }
function formatTime(t) { return `${Math.max(0,t || 0).toFixed(2)} s`; }
function refresh() {
  const playing = videos.some(v => !v.paused && !v.ended);
  play.textContent = playing ? "暂停" : "同步播放";
  play.setAttribute("aria-label", playing ? "暂停三段视频" : "同步播放三段视频");
  timeline.max = duration();
  if (!seeking) timeline.value = master.currentTime;
  document.getElementById("current").textContent = formatTime(master.currentTime);
  document.getElementById("duration").textContent = formatTime(duration());
  document.getElementById("frame-label").textContent = `帧 ${Math.min(frameCount, Math.floor(master.currentTime * fps) + 1)} / ${frameCount}`;
}
function setAudio() { videos.forEach(v => { v.muted = audio.value !== v.id; }); }
function pauseAll() { controlling = true; videos.forEach(v => v.pause()); controlling = false; refresh(); }
function seekAll(t) {
  controlling = true;
  videos.forEach(v => { if (v.readyState > 0) v.currentTime = Math.max(0,Math.min(t,v.duration)); });
  controlling = false;
  refresh();
}
async function playAll() {
  if (master.ended || master.currentTime >= duration() - .02) seekAll(0);
  else seekAll(master.currentTime);
  setAudio(); controlling = true;
  const results = await Promise.allSettled(videos.map(v => v.play()));
  controlling = false;
  if (results.some(r => r.status === "rejected")) {
    pauseAll(); status.textContent = "视频尚未全部开始播放，请稍候重试，或使用视频内的播放控件。";
  } else status.textContent = "正在按相同时间位置播放。各模型独立生成，动作不保证逐帧对应。";
  refresh();
}
function syncFrom(source) {
  if (controlling || !linked.checked) return;
  controlling = true;
  for (const target of videos) {
    if (target === source) continue;
    if (target.readyState > 0 && Math.abs(target.currentTime - source.currentTime) > .09) target.currentTime = source.currentTime;
    if (source.paused && !target.paused) target.pause();
    else if (!source.paused && target.paused && !target.ended) target.play().catch(() => { status.textContent = "有视频尚未开始播放，请点击同步播放重试。"; });
  }
  controlling = false;
}
play.addEventListener("click", () => videos.some(v => !v.paused && !v.ended) ? pauseAll() : playAll());
document.getElementById("restart").addEventListener("click", () => { pauseAll(); seekAll(0); playAll(); });
document.getElementById("previous-frame").addEventListener("click", () => { pauseAll(); seekAll(master.currentTime - 1/fps); });
document.getElementById("next-frame").addEventListener("click", () => { pauseAll(); seekAll(master.currentTime + 1/fps); });
timeline.addEventListener("input", () => { seeking = true; seekAll(Number(timeline.value)); });
timeline.addEventListener("change", () => { seeking = false; refresh(); });
audio.addEventListener("change", setAudio);
linked.addEventListener("change", () => { if (linked.checked) syncFrom(master); status.textContent = linked.checked ? "联动已开启。" : "联动已关闭，可分别播放各段视频。"; });
for (const video of videos) {
  for (const event of ["play","pause","seeking"]) video.addEventListener(event, () => { syncFrom(video); refresh(); });
  for (const event of ["ended","loadedmetadata"]) video.addEventListener(event,refresh);
  video.addEventListener("volumechange", () => {
    if (!video.muted) { audio.value = video.id; videos.forEach(other => { if (other !== video) other.muted = true; }); }
    else if (videos.every(v => v.muted)) audio.value = "off";
  });
  video.addEventListener("error", () => { status.textContent = "视频加载失败，请刷新重试或下载 MP4。"; });
}
master.addEventListener("timeupdate", () => { if (linked.checked && !master.paused) syncFrom(master); refresh(); });
setAudio(); refresh();
