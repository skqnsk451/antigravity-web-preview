(function () {
  "use strict";

  var STORAGE_KEY = "antigravity-dark-clock-prefs-v1";
  var WEEKDAYS = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];
  var VALID_ACCENTS = ["cyan", "emerald", "amber", "violet"];

  var state = {
    is24Hour: true,
    showSeconds: true,
    accent: "cyan"
  };

  function loadPrefs() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return;
      }
      var parsed = JSON.parse(raw);
      if (typeof parsed.is24Hour === "boolean") {
        state.is24Hour = parsed.is24Hour;
      }
      if (typeof parsed.showSeconds === "boolean") {
        state.showSeconds = parsed.showSeconds;
      }
      if (typeof parsed.accent === "string" && VALID_ACCENTS.indexOf(parsed.accent) !== -1) {
        state.accent = parsed.accent;
      }
    } catch (err) {
      // Ignore storage access errors in restricted browsers
    }
  }

  function savePrefs() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      // Ignore storage access errors in restricted browsers
    }
  }

  function pad2(num) {
    return num < 10 ? "0" + num : String(num);
  }

  function formatOffset(offsetMinutesWest) {
    var totalMinutesEast = -offsetMinutesWest;
    var sign = totalMinutesEast >= 0 ? "+" : "-";
    var abs = Math.abs(totalMinutesEast);
    var hours = Math.floor(abs / 60);
    var mins = abs % 60;
    if (mins === 0) {
      return "UTC" + sign + hours;
    }
    return "UTC" + sign + hours + ":" + pad2(mins);
  }

  function getTimezoneText(date) {
    var offsetText = formatOffset(date.getTimezoneOffset());
    var tzName = "";
    try {
      if (window.Intl && typeof Intl.DateTimeFormat === "function") {
        var resolved = Intl.DateTimeFormat().resolvedOptions();
        if (resolved && resolved.timeZone) {
          tzName = resolved.timeZone;
        }
      }
    } catch (err) {
      tzName = "";
    }
    if (tzName === "Asia/Seoul") {
      return "KST (" + offsetText + ")";
    }
    return tzName ? tzName + " (" + offsetText + ")" : offsetText;
  }

  var hoursEl = document.getElementById("hours-display");
  var minutesEl = document.getElementById("minutes-display");
  var secondsEl = document.getElementById("seconds-display");
  var secondsWrapEl = document.getElementById("seconds-wrap");
  var periodEl = document.getElementById("period-display");
  var dateEl = document.getElementById("date-display");
  var tzEl = document.getElementById("timezone-label");
  var colonHmEl = document.getElementById("colon-hm");
  var colonMsEl = document.getElementById("colon-ms");
  var progressEl = document.getElementById("second-progress");

  var formatBtn = document.getElementById("toggle-format");
  var secondsBtn = document.getElementById("toggle-seconds");
  var fullscreenBtn = document.getElementById("toggle-fullscreen");
  var fullscreenLabelEl = document.getElementById("fullscreen-label");
  var swatchButtons = document.querySelectorAll(".swatch");

  var lastSecondKey = "";
  var lastDateKey = "";

  function applyControlsUI() {
    document.body.setAttribute("data-accent", state.accent);

    formatBtn.textContent = state.is24Hour ? "24시간제" : "12시간제";
    formatBtn.setAttribute("aria-pressed", state.is24Hour ? "true" : "false");
    formatBtn.classList.toggle("is-active", !state.is24Hour);

    secondsBtn.textContent = state.showSeconds ? "초 표시 ON" : "초 표시 OFF";
    secondsBtn.setAttribute("aria-pressed", state.showSeconds ? "true" : "false");
    secondsBtn.classList.toggle("is-active", state.showSeconds);

    secondsWrapEl.hidden = !state.showSeconds;

    for (var i = 0; i < swatchButtons.length; i += 1) {
      var btn = swatchButtons[i];
      var isSelected = btn.getAttribute("data-accent") === state.accent;
      btn.setAttribute("aria-pressed", isSelected ? "true" : "false");
    }
  }

  function updateClock() {
    var now = new Date();
    var sec = now.getSeconds();
    var ms = now.getMilliseconds();
    var rawHours = now.getHours();
    var mins = now.getMinutes();

    var dateKey = now.getFullYear() + "-" + now.getMonth() + "-" + now.getDate();
    if (dateKey !== lastDateKey) {
      lastDateKey = dateKey;
      var year = now.getFullYear();
      var month = now.getMonth() + 1;
      var day = now.getDate();
      var weekday = WEEKDAYS[now.getDay()];
      dateEl.textContent = year + "년 " + month + "월 " + day + "일 " + weekday;
      tzEl.textContent = getTimezoneText(now);
    }

    var secondKey = rawHours + ":" + mins + ":" + sec + ":" + (state.is24Hour ? "24" : "12");
    if (secondKey !== lastSecondKey) {
      lastSecondKey = secondKey;
      var displayHours = rawHours;
      if (state.is24Hour) {
        periodEl.hidden = true;
      } else {
        periodEl.hidden = false;
        periodEl.textContent = rawHours >= 12 ? "오후" : "오전";
        displayHours = rawHours % 12;
        if (displayHours === 0) {
          displayHours = 12;
        }
      }

      hoursEl.textContent = pad2(displayHours);
      minutesEl.textContent = pad2(mins);
      secondsEl.textContent = pad2(sec);
    }

    var colonDim = ms >= 500;
    colonHmEl.classList.toggle("dim", colonDim);
    colonMsEl.classList.toggle("dim", colonDim);

    var ratio = (sec + ms / 1000) / 60;
    progressEl.style.transform = "scaleX(" + ratio.toFixed(4) + ")";

    if (typeof window.requestAnimationFrame === "function") {
      window.requestAnimationFrame(updateClock);
    }
  }

  function updateFullscreenUI() {
    var active = Boolean(document.fullscreenElement);
    fullscreenBtn.setAttribute("aria-pressed", active ? "true" : "false");
    fullscreenBtn.classList.toggle("is-active", active);
    fullscreenLabelEl.textContent = active ? "화면 복귀" : "전체화면";
  }

  function toggleFormat() {
    state.is24Hour = !state.is24Hour;
    lastSecondKey = "";
    applyControlsUI();
    savePrefs();
  }

  function toggleSeconds() {
    state.showSeconds = !state.showSeconds;
    applyControlsUI();
    savePrefs();
  }

  function toggleFullscreen() {
    if (!document.documentElement.requestFullscreen) {
      return;
    }
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(function () {
        // Ignore fullscreen rejection
      });
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(function () {
        // Ignore fullscreen exit rejection
      });
    }
  }

  formatBtn.addEventListener("click", toggleFormat);
  secondsBtn.addEventListener("click", toggleSeconds);

  if (!document.documentElement.requestFullscreen) {
    fullscreenBtn.hidden = true;
  } else {
    fullscreenBtn.addEventListener("click", toggleFullscreen);
    document.addEventListener("fullscreenchange", updateFullscreenUI);
  }

  for (var i = 0; i < swatchButtons.length; i += 1) {
    swatchButtons[i].addEventListener("click", function (event) {
      var chosen = event.currentTarget.getAttribute("data-accent");
      if (VALID_ACCENTS.indexOf(chosen) !== -1) {
        state.accent = chosen;
        applyControlsUI();
        savePrefs();
      }
    });
  }

  document.addEventListener("keydown", function (event) {
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    var target = event.target;
    if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
      return;
    }
    var key = event.key ? event.key.toLowerCase() : "";
    if (key === "h") {
      toggleFormat();
    } else if (key === "s") {
      toggleSeconds();
    } else if (key === "f") {
      toggleFullscreen();
    }
  });

  loadPrefs();
  applyControlsUI();
  updateFullscreenUI();
  updateClock();

  if (typeof window.requestAnimationFrame !== "function") {
    window.setInterval(updateClock, 250);
  }
})();
