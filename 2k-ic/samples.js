"use strict";

function revealSample() {
  const sample = document.getElementById(window.location.hash.slice(1));
  if (sample?.matches("details[name=sample]")) {
    sample.open = true;
    sample.scrollIntoView({ block: "start" });
  }
}
window.addEventListener("hashchange", revealSample);
revealSample();
