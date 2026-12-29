/* Offline support. Kept separate so a mistake in another file can't stop
   a corrected version from reaching the phone. */
(function () {
  "use strict";
  if (!("serviceWorker" in navigator) || !location.protocol.startsWith("http")) return;
  let last = 0;
  function checkForUpdates() {
    if (document.hidden || Date.now() - last < 60000) return;
    last = Date.now();
    navigator.serviceWorker.ready
      .then((reg) => reg.active && reg.active.postMessage("refresh"))
      .catch(() => {});
  }
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").then(checkForUpdates).catch(() => {});
  });
  document.addEventListener("visibilitychange", checkForUpdates);
})();
