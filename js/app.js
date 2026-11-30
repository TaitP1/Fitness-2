// Core Application Controller, State Management & Event Handling
// Persists all data in localStorage with full offline capability

const STORAGE_KEY = "hypertrophy_functional_fitness_app_v1";

class FitnessApp {
  constructor() {
    this.state = this.loadState();
    this.currentTab = "workout";
    this.selectedExerciseForModal = null;
    this.selectedToolsTab = "plates";
    this.selectedChartMetric = "e1rm"; // "e1rm" or "topWeight"
    this.wakeLockSentinel = null;
    this.wakeLockSupported = ("wakeLock" in navigator);
    this.init();
  }

  getDefaultState() {
    return {
      profile: {
        age: 31,
        gender: "male",
        height: "6ft (72 in)",
        weight: 180,
        daysPerWeek: 4,
        startDate: new Date().toISOString().split("T")[0]
      },
      currentPhaseId: "baseline", // "baseline", "hypertrophy_meso1", "hypertrophy_meso2", "functional_phase"
      currentWeek: 1,
      currentDay: 1,
      wakeLockEnabled: true,
      notificationsEnabled: false,
      preferredReminderTime: "17:00",
      readinessLevel: "optimal", // "optimal" | "moderate" | "low"
      nutritionHabits: {}, // keyed by YYYY-MM-DD -> { protein: bool, creatine: bool, hydration: bool }
      bodyweightHistory: [
        { date: "2026-09-20", weight: 180.0 }
      ],
      prHistory: [
        { id: "pr_init_1", date: "2026-09-21", exerciseId: "belt-squat", weight: 225, reps: 8, rpe: 7.5, e1rm: 298, type: "Baseline E1RM Record" }
      ],
      travelMode: false,
      travelDay: 1,
      expressMode: false,
      focusMode: false,
      expandedCards: {},
      dockMinimized: false,
      strengthTopSetEnabled: true,
      zone2Checked: {},
      baselines: {
        // Pre-populated default realistic baseline calibrations for 180lb athletic male (can be edited/tested anytime)
        "lat-pulldown": { weight: 160, reps: 8, rpe: 7.5, e1rm: 212, date: "2026-09-20" },
        "barbell-row": { weight: 175, reps: 8, rpe: 7.5, e1rm: 232, date: "2026-09-20" },
        "overhead-barbell-press": { weight: 125, reps: 7, rpe: 7.5, e1rm: 162, date: "2026-09-20" },
        "cable-lateral-raise": { weight: 25, reps: 12, rpe: 8.0, e1rm: 38, date: "2026-09-20" },
        "incline-dumbbell-bench": { weight: 70, reps: 8, rpe: 7.5, e1rm: 93, date: "2026-09-20" },
        "face-pulls": { weight: 45, reps: 15, rpe: 8.0, e1rm: 72, date: "2026-09-20" },
        "belt-squat": { weight: 225, reps: 8, rpe: 7.5, e1rm: 298, date: "2026-09-21" },
        "romanian-deadlift": { weight: 225, reps: 8, rpe: 7.5, e1rm: 298, date: "2026-09-21" },
        "bulgarian-split-squat": { weight: 50, reps: 8, rpe: 7.5, e1rm: 66, date: "2026-09-21" },
        "leg-extension": { weight: 150, reps: 12, rpe: 8.0, e1rm: 230, date: "2026-09-21" },
        "standing-calf-raise": { weight: 180, reps: 15, rpe: 8.0, e1rm: 300, date: "2026-09-21" },
        "seated-dumbbell-press": { weight: 65, reps: 8, rpe: 7.5, e1rm: 86, date: "2026-09-22" },
        "chest-supported-tbar-row": { weight: 135, reps: 8, rpe: 7.5, e1rm: 179, date: "2026-09-22" },
        "pull-ups": { weight: 180, reps: 8, rpe: 7.5, e1rm: 238, date: "2026-09-22" },
        "dumbbell-lateral-raise": { weight: 25, reps: 12, rpe: 8.0, e1rm: 38, date: "2026-09-22" },
        "reverse-pec-deck": { weight: 110, reps: 12, rpe: 8.0, e1rm: 169, date: "2026-09-22" },
        "incline-bicep-curl": { weight: 30, reps: 10, rpe: 8.0, e1rm: 43, date: "2026-09-22" },
        "goblet-squat": { weight: 70, reps: 12, rpe: 8.0, e1rm: 107, date: "2026-09-23" },
        "lying-leg-curl": { weight: 110, reps: 10, rpe: 8.0, e1rm: 155, date: "2026-09-23" },
        "straight-arm-pulldown": { weight: 60, reps: 12, rpe: 8.0, e1rm: 92, date: "2026-09-23" },
        "overhead-cable-tricep": { weight: 55, reps: 12, rpe: 8.0, e1rm: 84, date: "2026-09-23" },
        "dumbbell-row": { weight: 75, reps: 10, rpe: 8.0, e1rm: 106, date: "2026-09-23" },
        "cable-seated-row": { weight: 150, reps: 10, rpe: 8.0, e1rm: 212, date: "2026-09-23" },
        "trap-bar-deadlift": { weight: 295, reps: 5, rpe: 7.5, e1rm: 365, date: "2026-09-23" }
      },
      lastLiftedMap: {},
      // Track custom exercise swaps
      substitutions: {},
      // Session logs
      workoutHistory: [
        {
          id: "log_sample_1",
          date: "2026-09-20",
          phaseId: "baseline",
          week: 1,
          day: 1,
          name: "Baseline Upper (Back & Shoulder Calibration)",
          durationMins: 52,
          exercises: [
            {
              exerciseId: "lat-pulldown",
              sets: [
                { setNum: 1, weight: 150, reps: 10, rpe: 7.0, completed: true },
                { setNum: 2, weight: 160, reps: 8, rpe: 7.5, completed: true },
                { setNum: 3, weight: 160, reps: 8, rpe: 7.5, completed: true }
              ]
            },
            {
              exerciseId: "barbell-row",
              sets: [
                { setNum: 1, weight: 165, reps: 8, rpe: 7.0, completed: true },
                { setNum: 2, weight: 175, reps: 8, rpe: 7.5, completed: true },
                { setNum: 3, weight: 175, reps: 8, rpe: 7.5, completed: true }
              ]
            },
            {
              exerciseId: "overhead-barbell-press",
              sets: [
                { setNum: 1, weight: 115, reps: 8, rpe: 7.0, completed: true },
                { setNum: 2, weight: 125, reps: 7, rpe: 7.5, completed: true },
                { setNum: 3, weight: 125, reps: 6, rpe: 8.0, completed: true }
              ]
            },
            {
              exerciseId: "cable-lateral-raise",
              sets: [
                { setNum: 1, weight: 20, reps: 15, rpe: 7.5, completed: true },
                { setNum: 2, weight: 25, reps: 12, rpe: 8.0, completed: true },
                { setNum: 3, weight: 25, reps: 12, rpe: 8.0, completed: true }
              ]
            },
            {
              exerciseId: "incline-dumbbell-bench",
              sets: [
                { setNum: 1, weight: 65, reps: 10, rpe: 7.0, completed: true },
                { setNum: 2, weight: 70, reps: 8, rpe: 7.5, completed: true },
                { setNum: 3, weight: 70, reps: 8, rpe: 7.5, completed: true }
              ]
            },
            {
              exerciseId: "face-pulls",
              sets: [
                { setNum: 1, weight: 40, reps: 15, rpe: 7.5, completed: true },
                { setNum: 2, weight: 45, reps: 15, rpe: 8.0, completed: true },
                { setNum: 3, weight: 45, reps: 15, rpe: 8.0, completed: true }
              ]
            }
          ]
        },
        {
          id: "log_sample_2",
          date: "2026-09-21",
          phaseId: "baseline",
          week: 1,
          day: 2,
          name: "Baseline Lower (Quad & Leg Calibration)",
          durationMins: 58,
          exercises: [
            {
              exerciseId: "belt-squat",
              sets: [
                { setNum: 1, weight: 205, reps: 8, rpe: 7.0, completed: true },
                { setNum: 2, weight: 225, reps: 8, rpe: 7.5, completed: true },
                { setNum: 3, weight: 225, reps: 8, rpe: 7.5, completed: true }
              ]
            },
            {
              exerciseId: "romanian-deadlift",
              sets: [
                { setNum: 1, weight: 205, reps: 10, rpe: 7.0, completed: true },
                { setNum: 2, weight: 225, reps: 8, rpe: 7.5, completed: true },
                { setNum: 3, weight: 225, reps: 8, rpe: 7.5, completed: true }
              ]
            },
            {
              exerciseId: "standing-calf-raise",
              sets: [
                { setNum: 1, weight: 170, reps: 15, rpe: 7.5, completed: true },
                { setNum: 2, weight: 180, reps: 15, rpe: 8.0, completed: true },
                { setNum: 3, weight: 180, reps: 15, rpe: 8.0, completed: true }
              ]
            }
          ]
        }
      ],
      // Current in-progress workout session input data
      currentSession: {
        inProgress: true,
        startTime: Date.now(),
        setsData: {} // keyed by "exerciseId_setIndex" -> { weight, reps, rpe, completed }
      }
    };
  }

  loadState() {
    const defaults = this.getDefaultState();
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const merged = Object.assign({}, defaults, parsed);
        // Merge default baselines so any newly added exercises have fallback baselines without overwriting user's saved baselines
        merged.baselines = Object.assign({}, defaults.baselines, parsed.baselines || {});
        merged.lastLiftedMap = Object.assign({}, parsed.lastLiftedMap || {});
        merged.zone2Checked = Object.assign({}, parsed.zone2Checked || {});
        return merged;
      }
    } catch (e) {
      console.warn("Could not load state, using defaults:", e);
    }
    return defaults;
  }

  // Look up the most recent logged entry for an exercise across all saved workouts in localStorage
  getLastLoggedExerciseData(exerciseId) {
    const history = this.state.workoutHistory || [];
    for (let i = history.length - 1; i >= 0; i--) {
      const log = history[i];
      if (log && Array.isArray(log.exercises)) {
        const exEntry = log.exercises.find(e => e.exerciseId === exerciseId);
        if (exEntry && Array.isArray(exEntry.sets)) {
          const validSets = exEntry.sets.filter(s => s.completed && parseFloat(s.weight) > 0);
          if (validSets.length > 0) {
            // Find top working set (highest weight, or highest reps at top weight)
            const topSet = validSets.reduce((best, curr) => {
              const bw = parseFloat(best.weight) || 0;
              const cw = parseFloat(curr.weight) || 0;
              if (cw > bw) return curr;
              if (cw === bw && (parseInt(curr.reps) || 0) > (parseInt(best.reps) || 0)) return curr;
              return best;
            }, validSets[0]);

            return {
              weight: parseFloat(topSet.weight),
              reps: parseInt(topSet.reps) || 8,
              rpe: parseFloat(topSet.rpe) || 8.0,
              date: log.date || "Recent",
              workoutName: log.name || "",
              source: "history"
            };
          }
        }
      }
    }

    // Fallback to lastLiftedMap if logged earlier in current session/day
    if (this.state.lastLiftedMap && this.state.lastLiftedMap[exerciseId]) {
      const lm = this.state.lastLiftedMap[exerciseId];
      return {
        weight: parseFloat(lm.weight),
        reps: parseInt(lm.reps) || 8,
        rpe: parseFloat(lm.rpe) || 8.0,
        date: lm.date || "Recent",
        source: "recent"
      };
    }

    // Fallback to calibrated baseline
    const base = this.state.baselines && this.state.baselines[exerciseId];
    if (base && base.weight > 0) {
      return {
        weight: parseFloat(base.weight),
        reps: parseInt(base.reps) || 8,
        rpe: parseFloat(base.rpe) || 7.5,
        date: base.date || "Baseline",
        source: "baseline"
      };
    }

    return null;
  }

  // ==========================================
  // SCREEN WAKE LOCK API MANAGEMENT
  // ==========================================
  async requestWakeLock(silent = true) {
    if (!this.state.wakeLockEnabled) {
      this.updateWakeLockUI();
      return;
    }
    if (!("wakeLock" in navigator)) {
      this.wakeLockSupported = false;
      this.updateWakeLockUI();
      if (!silent) {
        this.showToast("Screen Wake Lock Enabled (Browser fallback mode)", "info");
      }
      return;
    }
    try {
      if (this.wakeLockSentinel && !this.wakeLockSentinel.released) {
        this.updateWakeLockUI();
        return;
      }
      this.wakeLockSentinel = await navigator.wakeLock.request("screen");
      this.wakeLockSentinel.addEventListener("release", () => {
        this.updateWakeLockUI();
      });
      this.updateWakeLockUI();
      if (!silent) {
        this.showToast("☀️ Screen Awake ON — Phone screen will stay on during workouts", "success");
      }
    } catch (err) {
      this.updateWakeLockUI();
      if (!silent) {
        this.showToast("☀️ Screen Awake Armed (Will lock active on next tap)", "info");
      }
    }
  }

  async releaseWakeLock() {
    try {
      if (this.wakeLockSentinel) {
        await this.wakeLockSentinel.release();
        this.wakeLockSentinel = null;
      }
    } catch (e) {
      // ignore release errors
    }
    this.updateWakeLockUI();
  }

  async toggleWakeLock() {
    this.state.wakeLockEnabled = !this.state.wakeLockEnabled;
    this.saveState();
    if (this.state.wakeLockEnabled) {
      await this.requestWakeLock(false);
    } else {
      await this.releaseWakeLock();
      this.showToast("🌙 Screen Awake OFF — Normal phone auto-lock restored", "info");
    }
  }

  getWakeLockButtonLabel() {
    if (!this.state.wakeLockEnabled) {
      return "🌙 Screen Awake: OFF";
    }
    const isLocked = this.wakeLockSentinel && !this.wakeLockSentinel.released;
    if (!("wakeLock" in navigator)) {
      return "☀️ Screen Awake: ON";
    }
    return isLocked ? "☀️ Screen Awake: ON" : "☀️ Screen Awake: ON";
  }

  updateWakeLockUI() {
    const btn = document.getElementById("wakeLockToggleBtn");
    if (btn) {
      btn.innerHTML = this.getWakeLockButtonLabel();
      btn.classList.toggle("btn-awake-on", !!this.state.wakeLockEnabled);
    }
  }

  // ==========================================
  // SERVICE WORKER & LOCK-SCREEN NOTIFICATIONS
  // ==========================================
  async registerServiceWorker() {
    if ("serviceWorker" in navigator) {
      try {
        this.swRegistration = await navigator.serviceWorker.register("./sw.js");
      } catch (e) {
        // Service worker registration optional on file:// protocol
      }
    }
  }

  getNotificationButtonLabel() {
    if (!("Notification" in window)) {
      return "🔕 Alerts: N/A";
    }
    if (this.state.notificationsEnabled && Notification.permission === "granted") {
      return "🔔 Alerts: ON";
    }
    return "🔕 Enable Alerts";
  }

  updateNotificationsUI() {
    const btn = document.getElementById("notifToggleBtn");
    if (btn) {
      const isOn = !!(this.state.notificationsEnabled && ("Notification" in window) && Notification.permission === "granted");
      btn.innerHTML = this.getNotificationButtonLabel();
      btn.classList.toggle("btn-awake-on", isOn);
    }
  }

  async toggleNotifications() {
    if (!("Notification" in window)) {
      this.showToast("Browser notifications not available — use 'Add to Calendar (.ics)' for lock-screen alarms!", "info");
      return;
    }

    if (this.state.notificationsEnabled && Notification.permission === "granted") {
      this.state.notificationsEnabled = false;
      this.saveState();
      this.updateNotificationsUI();
      this.showToast("🔕 Lock-Screen Push/Timer Notifications turned OFF", "info");
      return;
    }

    try {
      const perm = await Notification.requestPermission();
      if (perm === "granted") {
        this.state.notificationsEnabled = true;
        this.saveState();
        this.updateNotificationsUI();
        this.sendLockScreenNotification(
          "🔔 ApexFit Lock-Screen Alerts Active!",
          `Rest timers, PR celebrations & ${this.state.preferredReminderTime || "17:00"} workout accountability alerts are enabled.`,
          "apexfit-welcome"
        );
        this.showToast("🔔 Lock-Screen Notifications ON!", "success");
      } else {
        this.state.notificationsEnabled = false;
        this.saveState();
        this.updateNotificationsUI();
        this.showToast("Notification permission denied by browser settings.", "info");
      }
    } catch (e) {
      this.showToast("Could not request notification permission in this context.", "info");
    }
  }

  async sendLockScreenNotification(title, body, tag = "apexfit-alert") {
    if (!this.state.notificationsEnabled || !("Notification" in window) || Notification.permission !== "granted") {
      return;
    }
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({
          type: "SHOW_NOTIFICATION",
          title,
          body,
          tag
        });
        return;
      }
      if (this.swRegistration && this.swRegistration.showNotification) {
        await this.swRegistration.showNotification(title, {
          body,
          icon: "./icons/icon-192.png",
          badge: "./icons/icon-192.png",
          tag,
          renotify: true
        });
        return;
      }
      new Notification(title, { body, icon: "./icons/icon-192.png", tag });
    } catch (e) {
      // Fallback if notification constructor restricted
    }
  }

  saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (e) {
      console.error("Failed to save state:", e);
    }
  }

  init() {
    this.registerServiceWorker();
    this.renderApp();
    this.bindGlobalEvents();
    this.setupTimerListeners();
    if (this.state.wakeLockEnabled) {
      this.requestWakeLock(true);
    }
  }

  setupTimerListeners() {
    timerManager.onTick(timer => {
      this.updateTimerDock(timer);
    });

    timerManager.onComplete((finishedTimer) => {
      const label = finishedTimer && finishedTimer.exerciseName
        ? `${finishedTimer.exerciseName} — Begin Next Set!`
        : (finishedTimer && finishedTimer.title ? `${finishedTimer.title} Complete!` : "Rest Period Complete! Begin Next Set.");
      this.showToast(`⏱️ ${label}`, "success");
      this.sendLockScreenNotification("⏱️ ApexFit Timer Complete!", label, "apexfit-timer");
      this.updateTimerDock(null);
    });
  }

  showToast(msg, type = "info") {
    const toast = document.createElement("div");
    toast.className = `app-toast toast-${type}`;
    toast.textContent = msg;
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.classList.add("toast-fade");
      setTimeout(() => toast.remove(), 400);
    }, 2800);
  }

  bindGlobalEvents() {
    // iOS Safari Audio, Haptic & Wake Lock unlock on first touch/click
    const unlockMediaAndWakeLock = () => {
      timerManager.initAudio();
      if (this.state.wakeLockEnabled) {
        this.requestWakeLock(true);
      }
      window.removeEventListener("touchstart", unlockMediaAndWakeLock);
      window.removeEventListener("pointerdown", unlockMediaAndWakeLock);
    };
    window.addEventListener("touchstart", unlockMediaAndWakeLock, { passive: true });
    window.addEventListener("pointerdown", unlockMediaAndWakeLock, { passive: true });

    // Re-acquire Screen Wake Lock when returning to the browser tab
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && this.state.wakeLockEnabled) {
        this.requestWakeLock(true);
      }
    });

    // Navigation Tabs
    document.addEventListener("click", e => {
      const tabBtn = e.target.closest("[data-tab]");
      if (tabBtn) {
        timerManager.triggerHaptic(20);
        const targetTab = tabBtn.getAttribute("data-tab");
        this.switchTab(targetTab);
      }

      // Close modal
      if (e.target.closest(".modal-close-btn") || e.target.classList.contains("modal-overlay")) {
        this.closeModal();
      }

      // Quick rest timer buttons
      const restBtn = e.target.closest("[data-quick-rest]");
      if (restBtn) {
        timerManager.triggerHaptic(40);
        const sec = parseInt(restBtn.getAttribute("data-quick-rest")) || 90;
        const exName = restBtn.getAttribute("data-exercise-name") || "Rest Timer";
        timerManager.startRestTimer(sec, exName);
        this.showToast(`Rest Timer started: ${sec}s`);
      }
    });

    // Handle ESC key to close modal
    document.addEventListener("keydown", e => {
      if (e.key === "Escape") this.closeModal();
    });

    // Orientation change & resize listener for responsive iPhone retina charts
    window.addEventListener("resize", () => {
      if (this.currentTab === "metrics") {
        const selectedWeek = this.selectedMetricsWeek || this.state.currentWeek || 1;
        const volCanvas = document.getElementById("muscleVolumeCanvas");
        if (volCanvas) {
          const summary = MetricsEngine.calculateSummary(this.state.workoutHistory, selectedWeek);
          MetricsEngine.drawMuscleVolumeChart(volCanvas, summary.weeklyMuscleSets, selectedWeek);
        }
        this.updateStrengthChart();
      }
    });
  }

  switchTab(tabName) {
    this.currentTab = tabName;
    document.querySelectorAll(".nav-tab-btn").forEach(btn => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tabName);
    });
    if ((tabName === "workout" || tabName === "timers") && this.state.wakeLockEnabled) {
      this.requestWakeLock(true);
    }
    this.renderCurrentTabContent();
  }

  renderApp() {
    const root = document.getElementById("app-root");
    if (!root) return;

    const notifActive = !!(this.state.notificationsEnabled && ("Notification" in window) && Notification.permission === "granted");

    root.innerHTML = `
      <header class="app-header">
        <div class="header-main-row">
          <div class="header-left">
            <div class="app-logo">
              <span class="logo-icon">⚡</span>
              <div class="logo-text">
                <span class="logo-title">APEX HYPERTROPHY</span>
                <span class="logo-sub">Science Progression Engine</span>
              </div>
            </div>
          </div>

          <div class="header-center">
            <div class="athlete-badge">
              <span class="badge-dot"></span>
              <strong>31y Male</strong> • 6ft • ${this.state.profile.weight || 180} lbs
            </div>
          </div>

          <div class="header-right">
            <button id="notifToggleBtn" class="header-btn ${notifActive ? "btn-awake-on" : ""}" title="Enable Lock-Screen Timer &amp; Workout Accountability Notifications">
              ${this.getNotificationButtonLabel()}
            </button>
            <button id="wakeLockToggleBtn" class="header-btn ${this.state.wakeLockEnabled ? "btn-awake-on" : ""}" title="Keep Phone Screen Awake during workouts">
              ${this.getWakeLockButtonLabel()}
            </button>
            <button id="soundToggleBtn" class="header-btn" title="Toggle Beep Audio">
              ${timerManager.soundEnabled ? "🔊 Sound On" : "🔇 Sound Off"}
            </button>
            <div class="phase-selector-wrapper">
              <select id="phaseDropdown" class="phase-dropdown">
                <option value="baseline" ${this.state.currentPhaseId === "baseline" ? "selected" : ""}>Week 1: Baseline Calibration</option>
                <option value="hypertrophy_meso1" ${this.state.currentPhaseId === "hypertrophy_meso1" ? "selected" : ""}>Hypertrophy Meso 1 (Volume Accumulation)</option>
                <option value="hypertrophy_meso2" ${this.state.currentPhaseId === "hypertrophy_meso2" ? "selected" : ""}>Hypertrophy Meso 2 (Dec-Feb Strength &amp; Stretch)</option>
                <option value="functional_phase" ${this.state.currentPhaseId === "functional_phase" ? "selected" : ""}>Phase 2: Functional Fitness (March - May)</option>
              </select>
            </div>
          </div>
        </div>
      </header>

      <!-- Main Navigation Tabs -->
      <nav class="app-nav-tabs">
        <button class="nav-tab-btn ${this.currentTab === "workout" ? "active" : ""}" data-tab="workout">
          <span class="tab-icon">🏋️‍♂️</span> Today's Workout
        </button>
        <button class="nav-tab-btn ${this.currentTab === "periodization" ? "active" : ""}" data-tab="periodization">
          <span class="tab-icon">📅</span> Periodization Schedule
        </button>
        <button class="nav-tab-btn ${this.currentTab === "metrics" ? "active" : ""}" data-tab="metrics">
          <span class="tab-icon">📊</span> Metrics &amp; Progress
        </button>
        <button class="nav-tab-btn ${this.currentTab === "timers" ? "active" : ""}" data-tab="timers">
          <span class="tab-icon">⏱️</span> Interval Timers
        </button>
        <button class="nav-tab-btn ${this.currentTab === "tools" ? "active" : ""}" data-tab="tools">
          <span class="tab-icon">🛠️</span> Smart Tools
        </button>
      </nav>

      <!-- Tab Content Area -->
      <main id="tabContent" class="main-content-container">
        <!-- Injected via renderCurrentTabContent() -->
      </main>

      <!-- Persistent Floating Rest Timer Dock -->
      <div id="timerDock" class="timer-dock hidden">
        <!-- Rendered dynamically -->
      </div>

      <!-- Exercise Detail & Anatomy Modal -->
      <div id="exerciseModal" class="modal-overlay hidden">
        <div class="modal-window">
          <!-- Rendered dynamically -->
        </div>
      </div>
    `;

    // Bind header events
    const notifBtn = document.getElementById("notifToggleBtn");
    if (notifBtn) {
      notifBtn.addEventListener("click", () => {
        this.toggleNotifications();
      });
    }

    const wakeBtn = document.getElementById("wakeLockToggleBtn");
    if (wakeBtn) {
      wakeBtn.addEventListener("click", () => {
        this.toggleWakeLock();
      });
    }

    const soundBtn = document.getElementById("soundToggleBtn");
    if (soundBtn) {
      soundBtn.addEventListener("click", () => {
        timerManager.soundEnabled = !timerManager.soundEnabled;
        soundBtn.innerHTML = timerManager.soundEnabled ? "🔊 Sound On" : "🔇 Sound Off";
        timerManager.playBeep("tick");
      });
    }

    const phaseDropdown = document.getElementById("phaseDropdown");
    if (phaseDropdown) {
      phaseDropdown.addEventListener("change", (e) => {
        this.state.currentPhaseId = e.target.value;
        this.saveState();
        this.renderCurrentTabContent();
        this.showToast(`Switched to: ${PERIODIZATION_SCHEDULE[e.target.value].name}`);
      });
    }

    this.renderCurrentTabContent();
  }

  renderCurrentTabContent() {
    const container = document.getElementById("tabContent");
    if (!container) return;

    if (this.currentTab === "workout") {
      this.renderWorkoutTab(container);
    } else if (this.currentTab === "periodization") {
      this.renderPeriodizationTab(container);
    } else if (this.currentTab === "metrics") {
      this.renderMetricsTab(container);
    } else if (this.currentTab === "timers") {
      this.renderTimersTab(container);
    } else if (this.currentTab === "tools") {
      this.renderToolsTab(container);
    }
  }

  // ==========================================
  // TAB 1: TODAY'S WORKOUT VIEW
  // ==========================================
  renderWorkoutTab(container) {
    const currentPhase = PERIODIZATION_SCHEDULE[this.state.currentPhaseId] || PERIODIZATION_SCHEDULE.baseline;
    const isTravelMode = !!this.state.travelMode;
    const isExpressMode = !!this.state.expressMode;
    const isMeso2 = this.state.currentPhaseId === "hypertrophy_meso2";
    const useStrengthTopSet = !!this.state.strengthTopSetEnabled && (isMeso2 || this.state.forceStrengthTopSet);

    const activeWorkoutsList = isTravelMode ? TRAVEL_BUSY_WORKOUTS : currentPhase.workouts;
    const activeDayNum = isTravelMode ? (this.state.travelDay || 1) : (this.state.currentDay || 1);
    const dayIndex = Math.min(Math.max(1, activeDayNum), activeWorkoutsList.length) - 1;
    const currentWorkout = activeWorkoutsList[dayIndex];

    // Rolling 4-Day Rotation / Travel Day Selector Bar
    let daysHtml = "";
    activeWorkoutsList.forEach((w, idx) => {
      const isSelected = (idx + 1) === (dayIndex + 1);
      daysHtml += `
        <button class="day-selector-btn ${isSelected ? "active" : ""}" onclick="app.setDay(${idx + 1})">
          <span class="day-num">${isTravelMode ? `Travel Day ${idx + 1}` : `Rotation Day ${idx + 1}`}${isSelected ? " • UP NEXT" : ""}</span>
          <span class="day-title">${w.name.split(":")[0]}</span>
        </button>
      `;
    });

    // Rolling 4-Day Queue & Mode Toggles Bar
    const nextDayInRotation = activeDayNum < activeWorkoutsList.length ? activeDayNum + 1 : 1;
    const todayIso = new Date().toISOString().split("T")[0];
    const todayNutr = (this.state.nutritionHabits && this.state.nutritionHabits[todayIso]) || { protein: false, creatine: false, hydration: false };
    const readiness = this.state.readinessLevel || "optimal";
    const rpeOffset = readiness === "moderate" ? -0.5 : (readiness === "low" ? -1.0 : 0);
    const loadMultiplier = readiness === "low" ? 0.95 : 1.0;

    // Last trained date for Accountability Streak Shield
    const hist = this.state.workoutHistory || [];
    const lastWorkoutDate = hist.length > 0 ? hist[hist.length - 1].date : "None";
    const prefTime = this.state.preferredReminderTime || "17:00";

    const modeToolbarHtml = `
      <div class="workout-modes-toolbar">
        <div class="rolling-queue-pill">
          <span class="queue-icon">🔄</span>
          <span><strong>Rolling Rotation:</strong> Cycle #${this.state.currentWeek} • Day ${dayIndex + 1} → Day ${nextDayInRotation} • <strong>Last Trained:</strong> ${lastWorkoutDate}</span>
        </div>
        <div class="mode-toggles-group">
          <button class="btn-mode-toggle ${isTravelMode ? "mode-active-amber" : ""}" onclick="app.toggleTravelMode()">
            ✈️ ${isTravelMode ? "Travel / Hotel Mode: ON (2-Day)" : "Travel / Busy-Week Mode"}
          </button>
          <button class="btn-mode-toggle ${isExpressMode ? "mode-active-cyan" : ""}" onclick="app.toggleExpressMode()">
            ⚡ ${isExpressMode ? "Express Superset Mode: ON (45m)" : "Express / Superset Mode"}
          </button>
          <button class="btn-mode-toggle ${(isMeso2 ? this.state.strengthTopSetEnabled : this.state.forceStrengthTopSet) ? "mode-active-emerald" : ""}" onclick="app.toggleStrengthTopSet()">
            🏋️ ${(isMeso2 ? this.state.strengthTopSetEnabled : this.state.forceStrengthTopSet) ? "Winter Top-Set (1x3-5 @ RPE 8): ON" : "Add 1x3-5 Strength Top-Set"}
          </button>
          <button class="btn-mode-toggle ${this.state.focusMode ? "mode-active-emerald" : ""}" onclick="app.toggleFocusMode()" title="Auto-collapse completed exercises into a single line so you focus on one movement at a time">
            🎯 ${this.state.focusMode ? "Focus Mode: ON" : "Focus Mode (Collapse Done)"}
          </button>
          <button class="btn-mode-toggle" onclick="app.shiftScheduleForward()" title="Shift today's workout forward by 1 day without breaking your rotation">
            ⏭️ Roll Forward 1 Day
          </button>
          <button class="btn-mode-toggle btn-ics-export" onclick="app.exportCalendarICS()" title="Export upcoming workout rotation with Lock-Screen Alarms (.ics)">
            📅 Lock-Screen Calendar (.ics)
          </button>
        </div>
      </div>

      <!-- Pre-Workout Readiness, Accountability Alarm Time & Daily Hypertrophy Nutrition Bar -->
      <div class="readiness-nutrition-bar">
        <div class="rn-col">
          <div class="rn-label">⚡ 10-Sec Readiness Check-In (Autoregulates Today's RPE &amp; Load):</div>
          <div class="readiness-pills">
            <button class="btn-readiness ${readiness === "optimal" ? "active-opt" : ""}" onclick="app.setReadinessLevel('optimal')">
              🟢 100% Optimal
            </button>
            <button class="btn-readiness ${readiness === "moderate" ? "active-mod" : ""}" onclick="app.setReadinessLevel('moderate')">
              🟡 Moderate Fatigue (-0.5 RPE)
            </button>
            <button class="btn-readiness ${readiness === "low" ? "active-low" : ""}" onclick="app.setReadinessLevel('low')">
              🔴 Low Sleep / Sore (-1 RPE &amp; -5% Load)
            </button>
          </div>
        </div>

        <div class="rn-col">
          <div class="rn-label">🥩 Daily Hypertrophy Recovery &amp; Bodyweight (6ft • ${this.state.profile.weight || 180} lbs):</div>
          <div class="nutrition-habits-row">
            <label class="habit-chip ${todayNutr.protein ? "chip-done" : ""}">
              <input type="checkbox" ${todayNutr.protein ? "checked" : ""} onchange="app.toggleNutritionHabit('protein', this.checked)">
              🥩 180g+ Protein
            </label>
            <label class="habit-chip ${todayNutr.creatine ? "chip-done" : ""}">
              <input type="checkbox" ${todayNutr.creatine ? "checked" : ""} onchange="app.toggleNutritionHabit('creatine', this.checked)">
              ⚡ 5g Creatine
            </label>
            <label class="habit-chip ${todayNutr.hydration ? "chip-done" : ""}">
              <input type="checkbox" ${todayNutr.hydration ? "checked" : ""} onchange="app.toggleNutritionHabit('hydration', this.checked)">
              💧 3L+ Hydration
            </label>
            <div class="bw-quick-log">
              <input type="number" step="0.2" id="quickBwInput" class="bw-input" value="${this.state.profile.weight || 180}" placeholder="lbs">
              <button type="button" class="btn-bw-save" onclick="app.logBodyweightEntry()">⚖️ Log BW</button>
            </div>
            <div class="reminder-time-box" title="Preferred time for .ics Lock-Screen Alarms">
              <span>🔔 Alarm:</span>
              <select class="reminder-time-select" onchange="app.setPreferredReminderTime(this.value)">
                <option value="06:00" ${prefTime === "06:00" ? "selected" : ""}>6:00 AM</option>
                <option value="12:00" ${prefTime === "12:00" ? "selected" : ""}>12:00 PM</option>
                <option value="17:00" ${prefTime === "17:00" ? "selected" : ""}>5:00 PM</option>
                <option value="18:30" ${prefTime === "18:30" ? "selected" : ""}>6:30 PM</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    `;

    // Daily Dynamic Warm-Up Section
    let warmupHtml = "";
    if (currentWorkout.warmup && currentWorkout.warmup.length > 0) {
      warmupHtml = `
        <div class="workout-warmup-card">
          <div class="warmup-card-header">
            <div class="warmup-title-group">
              <span class="warmup-badge">Daily Movement Prep</span>
              <h3>🔥 Dynamic Warm-Up Routine</h3>
            </div>
            <button class="btn-warmup-timer" onclick="timerManager.startRestTimer(300, 'Dynamic Warm-Up (5 min)')">
              ⏱️ Start 5-Min Warmup Timer
            </button>
          </div>
          <p class="warmup-desc">Complete these active mobility drills to lubricate joints and potentiate neuromuscular firing before heavy loading:</p>
          <div class="warmup-drills-grid">
            ${currentWorkout.warmup.map((drill, dIdx) => `
              <div class="warmup-drill-item" id="drill_${dayIndex}_${dIdx}">
                <input type="checkbox" id="chk_drill_${dayIndex}_${dIdx}" class="warmup-chk" onchange="this.parentElement.classList.toggle('drill-done', this.checked)">
                <label for="chk_drill_${dayIndex}_${dIdx}" class="warmup-drill-label">
                  <div class="drill-name-row">
                    <strong class="drill-name">${drill.name}</strong>
                    <span class="drill-presc">${drill.prescription}</span>
                  </div>
                  <span class="drill-note">${drill.note}</span>
                </label>
              </div>
            `).join("")}
          </div>
        </div>
      `;
    }

    const supersetLetters = ["A", "B", "C", "D"];
    let exercisesHtml = "";
    currentWorkout.exercises.forEach((exItem, exIdx) => {
      const modePrefix = isTravelMode ? "travel" : this.state.currentPhaseId;
      const subKey = `${modePrefix}_d${dayIndex + 1}_${exIdx}`;
      const originalExId = exItem.exerciseId;
      const effectiveExId = (this.state.substitutions && this.state.substitutions[subKey]) ? this.state.substitutions[subKey] : originalExId;
      const isSwapped = (effectiveExId !== originalExId);

      const exDef = EXERCISE_DATABASE[effectiveExId] || EXERCISE_DATABASE[originalExId];
      if (!exDef) return;

      // Apply Readiness Autoregulation to target RPE
      const adjustedTargetRPE = Math.max(6.5, Math.round((exItem.targetRPE + rpeOffset) * 2) / 2);

      // Look up most recent logged session across ALL workoutHistory in localStorage + baseline fallback
      const lastLog = this.getLastLoggedExerciseData(effectiveExId);
      const baselineData = this.state.baselines[effectiveExId];
      const autoTarget = calculateSessionTargetFromHistory(lastLog, Object.assign({}, exItem, { targetRPE: adjustedTargetRPE }), effectiveExId, baselineData);
      const rawTargetWeight = autoTarget.targetWeight;
      const targetWeight = rawTargetWeight ? Math.max(5, Math.round((rawTargetWeight * loadMultiplier) / 2.5) * 2.5) : "";
      const targetReps = autoTarget.targetReps;

      // Determine Superset Pairing if Express Mode or Travel Mode is active
      const supersetPairLabel = exItem.supersetGroup || `${supersetLetters[Math.floor(exIdx / 2)] || "D"}${(exIdx % 2) + 1}`;
      const showSupersetBadge = isExpressMode || isTravelMode;

      // Trim rest period in Express Mode or Travel Mode (~33% faster to finish in 40-45 mins)
      const baseRest = exItem.rest || exDef.defaultRest || 90;
      const effectiveRest = (isExpressMode && !isTravelMode) ? Math.max(45, Math.round((baseRest * 0.67) / 15) * 15) : baseRest;
      const effectiveSetsCount = (isExpressMode && !isTravelMode && exItem.sets > 3) ? 3 : exItem.sets;

      // Determine if this exercise gets a Winter Strength Top-Set (1x 3-5 @ RPE 8.0)
      const isPrimaryCompound = exItem.hasStrengthTopSet || isLowerOrCompoundMovement(effectiveExId);
      const hasTopSetOnCard = useStrengthTopSet && isPrimaryCompound && exIdx < 3;
      const topSetWeight = (autoTarget.e1rm > 0) ? getOptimalWeight(autoTarget.e1rm, 4, 8.0) : (targetWeight ? Math.round((parseFloat(targetWeight) * 1.1) / 2.5) * 2.5 : "");

      // Last Session reference line
      const lastSessionLineHtml = lastLog ? `
        <div class="last-session-ref-line">
          <span class="last-ref-pill">🕒 Last (${lastLog.source === "history" ? lastLog.date : "Baseline"}): <strong>${lastLog.weight} lbs × ${lastLog.reps} @ RPE ${lastLog.rpe}</strong></span>
          <span class="last-ref-reason">${autoTarget.reason}${readiness !== "optimal" ? ` (Readiness: ${readiness.toUpperCase()})` : ""}</span>
        </div>
      ` : `
        <div class="last-session-ref-line">
          <span class="last-ref-pill">🕒 Last Session: <em>No prior log — enter working weight today to calibrate</em></span>
        </div>
      `;

      let e1rmDisplay = "";
      if (targetWeight && autoTarget.e1rm > 0) {
        e1rmDisplay = `
          <div class="calc-target-badge">
            <span class="badge-icon">🎯</span>
            <span>Optimal Target: <strong>${targetWeight} lbs × ${targetReps} reps</strong> (Prescribed: ${exItem.reps} @ RPE ${adjustedTargetRPE})</span>
            <small class="e1rm-ref">E1RM: ${autoTarget.e1rm} lbs</small>
          </div>
        `;
      } else {
        e1rmDisplay = `
          <div class="calc-target-badge baseline-alert">
            <span>⚙️ Calibration Mode: Log working weight &amp; RPE today to auto-calculate future targets</span>
          </div>
        `;
      }

      // Check for completed sets in current session to calculate live next-session feedback
      const completedSets = [];
      for (let s = 1; s <= effectiveSetsCount; s++) {
        const setKey = `${effectiveExId}_${s}`;
        const sData = this.state.currentSession.setsData[setKey];
        if (sData && sData.completed && sData.weight > 0) {
          completedSets.push(sData);
        }
      }

      let progressionHtml = "";
      if (completedSets.length > 0) {
        const bestSet = completedSets.reduce((prev, curr) => (parseFloat(curr.weight) > parseFloat(prev.weight) ? curr : prev), completedSets[0]);
        const prog = getNextWeekProgression(bestSet.weight, bestSet.reps, bestSet.rpe, parseInt(exItem.reps) || 8, adjustedTargetRPE, effectiveExId);
        if (prog) {
          progressionHtml = `
            <div class="progression-feedback-card ${prog.status}">
              <div class="prog-feedback-top">
                <span class="prog-status-badge ${prog.status}">
                  ${prog.status === "progress" ? "🚀 Next Session Target: " + prog.nextWeight + " lbs (+" + prog.incrementLbs + " lbs)" : (prog.status === "hold" ? "⚖️ Consolidate: " + prog.nextWeight + " lbs" : "🔄 Technical Reset: " + prog.nextWeight + " lbs")}
                </span>
              </div>
              <p class="prog-advice-text">${prog.advice}</p>
            </div>
          `;
        }
      }

      // Sets table rows
      let setsRows = "";
      for (let s = 1; s <= effectiveSetsCount; s++) {
        const setKey = `${effectiveExId}_${s}`;
        const isStrengthTopSetRow = (hasTopSetOnCard && s === 1);
        const defaultRowWeight = isStrengthTopSetRow ? (topSetWeight || targetWeight) : (targetWeight || (lastLog ? lastLog.weight : ""));
        const defaultRowReps = isStrengthTopSetRow ? 4 : (targetReps || parseInt(exItem.reps) || 8);
        const defaultRowRpe = isStrengthTopSetRow ? 8.0 : adjustedTargetRPE;
        const rowPrescLabel = isStrengthTopSetRow
          ? `<span class="topset-pill">🔥 Top Set: 3-5 @ RPE 8</span>`
          : `${exItem.reps} reps @ RPE ${adjustedTargetRPE}`;

        const rawSaved = this.state.currentSession.setsData[setKey] || {};
        const savedSet = {
          weight: (rawSaved.weight !== undefined && rawSaved.weight !== null && rawSaved.weight !== "") ? rawSaved.weight : defaultRowWeight,
          reps: (rawSaved.reps !== undefined && rawSaved.reps !== null && rawSaved.reps !== "") ? rawSaved.reps : defaultRowReps,
          rpe: (rawSaved.rpe !== undefined && rawSaved.rpe !== null && rawSaved.rpe !== "") ? rawSaved.rpe : defaultRowRpe,
          completed: !!rawSaved.completed,
          isPR: !!rawSaved.isPR
        };

        setsRows += `
          <tr class="set-row ${savedSet.completed ? "set-completed" : ""} ${isStrengthTopSetRow ? "row-strength-topset" : ""}" id="row_${setKey}">
            <td class="col-setnum">
              <span class="set-label-desktop">${isStrengthTopSetRow ? "Top 1" : `Set ${s}`}</span>
              <span class="set-label-mobile">${isStrengthTopSetRow ? "T1" : `S${s}`}</span>
              <span class="set-sub-target">${isStrengthTopSetRow ? "3-5 @ 8" : `${exItem.reps} @ ${adjustedTargetRPE}`}</span>
              ${savedSet.isPR ? `<span class="pr-row-badge" title="New Personal Record!">🏆 PR</span>` : ""}
            </td>
            <td class="col-target">${rowPrescLabel}</td>
            <td class="col-input col-weight">
              <div class="weight-input-wrapper">
                <input type="number" step="2.5" class="set-input set-weight-input" id="weight_${setKey}" 
                  value="${savedSet.weight !== undefined && savedSet.weight !== null ? savedSet.weight : ""}" placeholder="lbs"
                  onchange="app.updateSet('${setKey}', 'weight', this.value, ${autoTarget.e1rm || 0}, ${defaultRowReps}, ${defaultRowRpe})">
                <div class="weight-quick-btns">
                  <button type="button" class="btn-w-adj" onclick="app.adjustSetWeight('${setKey}', -5, ${autoTarget.e1rm || 0}, ${defaultRowReps}, ${defaultRowRpe})">-5</button>
                  <button type="button" class="btn-w-adj" onclick="app.adjustSetWeight('${setKey}', -2.5, ${autoTarget.e1rm || 0}, ${defaultRowReps}, ${defaultRowRpe})">-2.5</button>
                  <button type="button" class="btn-w-adj" onclick="app.adjustSetWeight('${setKey}', 2.5, ${autoTarget.e1rm || 0}, ${defaultRowReps}, ${defaultRowRpe})">+2.5</button>
                  <button type="button" class="btn-w-adj" onclick="app.adjustSetWeight('${setKey}', 5, ${autoTarget.e1rm || 0}, ${defaultRowReps}, ${defaultRowRpe})">+5</button>
                </div>
              </div>
            </td>
            <td class="col-input col-reps">
              <input type="number" class="set-input set-reps-input" id="reps_${setKey}" 
                value="${savedSet.reps !== undefined && savedSet.reps !== null ? savedSet.reps : defaultRowReps}" placeholder="reps"
                onchange="app.updateSet('${setKey}', 'reps', this.value, ${autoTarget.e1rm || 0}, ${defaultRowReps}, ${defaultRowRpe})">
            </td>
            <td class="col-input col-rpe">
              <select class="set-input set-rpe-select" id="rpe_${setKey}"
                onchange="app.updateSet('${setKey}', 'rpe', this.value, ${autoTarget.e1rm || 0}, ${defaultRowReps}, ${defaultRowRpe})">
                ${[6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map(r => `
                  <option value="${r}" ${parseFloat(savedSet.rpe) === r ? "selected" : ""}>${r}</option>
                `).join("")}
              </select>
            </td>
            <td class="col-action">
              <button class="set-check-btn ${savedSet.completed ? "btn-checked" : ""}" 
                onclick="app.toggleSetComplete('${setKey}', '${effectiveExId}', ${effectiveRest})">
                <span class="btn-text-desktop">${savedSet.completed ? (savedSet.isPR ? "🏆 PR!" : "✓ Done") : "Log &amp; Rest"}</span>
                <span class="btn-text-mobile">${savedSet.completed ? (savedSet.isPR ? "🏆" : "✓") : "Log"}</span>
              </button>
            </td>
          </tr>
        `;
      }

      const inlineMusclesHtml = `
        <div class="inline-muscle-chips">
          ${(exDef.primaryMuscles || []).map(m => `<span class="m-chip m-chip-pri">🎯 ${AnatomyVisualizer.muscleLabels[m] ? AnatomyVisualizer.muscleLabels[m].split(" (")[0] : m}</span>`).join("")}
          ${(exDef.secondaryMuscles || []).slice(0, 2).map(m => `<span class="m-chip m-chip-sec">${AnatomyVisualizer.muscleLabels[m] ? AnatomyVisualizer.muscleLabels[m].split(" (")[0] : m}</span>`).join("")}
        </div>
      `;

      const allSetsDoneForEx = (completedSets.length >= effectiveSetsCount && effectiveSetsCount > 0);
      const cardCollapseKey = `${modePrefix}_d${dayIndex + 1}_${effectiveExId}`;
      const manualExpandState = this.state.expandedCards && this.state.expandedCards[cardCollapseKey];
      const isCardCollapsed = manualExpandState !== undefined
        ? (manualExpandState === "collapsed")
        : (this.state.focusMode && allSetsDoneForEx);

      const bestCompletedSummary = completedSets.length > 0
        ? ` • Top: ${completedSets[completedSets.length - 1].weight} lbs × ${completedSets[completedSets.length - 1].reps}`
        : "";

      exercisesHtml += `
        <div class="exercise-card ${showSupersetBadge ? "card-superset-active" : ""} ${allSetsDoneForEx ? "card-all-done" : ""} ${isCardCollapsed ? "card-collapsed" : ""}" id="excard_${effectiveExId}">
          <div class="exercise-card-header">
            <div class="ex-header-info">
              <div class="ex-pattern-tag">
                ${showSupersetBadge ? `<span class="superset-badge">⚡ SUPERSET ${supersetPairLabel}</span> ` : ""}
                ${exDef.pattern} • Focus: ${exDef.focus.toUpperCase()}
                ${allSetsDoneForEx ? `<span class="done-card-pill">✓ ${completedSets.length}/${effectiveSetsCount} Sets Logged${bestCompletedSummary}</span>` : ""}
              </div>
              <h3 class="ex-name" onclick="app.openExerciseModal('${effectiveExId}', '${subKey}')">${exDef.name}</h3>
              <div class="ex-tempo-rest">
                <span class="tempo-tag">Tempo: ${exDef.tempo}</span>
                <span class="rest-tag">Rest: ${effectiveRest}s</span>
                ${hasTopSetOnCard ? `<span class="topset-tag">🏋️ 1x3-5 Top-Set + Back-Offs</span>` : `<span class="science-tag">${exDef.category === "hypertrophy" ? "High Tension Hypertrophy" : "Functional Power"}</span>`}
              </div>
              ${inlineMusclesHtml}
            </div>
            <div class="ex-header-actions">
              <button class="btn-guide" onclick="app.openExerciseModal('${effectiveExId}', '${subKey}')">
                🔍 Form Guide &amp; Muscles
              </button>
              <button class="btn-swap-exercise" onclick="app.openExerciseModal('${effectiveExId}', '${subKey}')">
                🔁 Swap
              </button>
              <button class="btn-quick-rest" data-quick-rest="${effectiveRest}" data-exercise-name="${exDef.name}">
                ⏱️ ${effectiveRest}s Rest
              </button>
              <button class="btn-card-collapse" onclick="app.toggleCardCollapse('${cardCollapseKey}', ${isCardCollapsed})" title="Collapse or Expand Exercise Card">
                ${isCardCollapsed ? "▼ Expand" : "▲"}
              </button>
            </div>
          </div>

          <div class="exercise-card-Collapsible-body ${isCardCollapsed ? "hidden" : ""}">
            ${isSwapped ? `
              <div class="swapped-notice-bar">
                <span>Substituted from original: <strong>${EXERCISE_DATABASE[originalExId] ? EXERCISE_DATABASE[originalExId].name : originalExId}</strong></span>
                <button class="btn-undo-swap" onclick="app.resetSubstitution('${subKey}')">↩️ Reset to Original</button>
              </div>
            ` : ""}

            ${lastSessionLineHtml}
            ${e1rmDisplay}
            ${progressionHtml}

            <div class="sets-table-wrapper">
              <table class="sets-table">
                <thead>
                  <tr>
                    <th class="col-setnum">Set</th>
                    <th class="col-target">Prescription</th>
                    <th class="col-weight">Weight (lbs)</th>
                    <th class="col-reps">Reps</th>
                    <th class="col-rpe">RPE</th>
                    <th class="col-action">Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${setsRows}
                </tbody>
              </table>
            </div>

            <div class="exercise-coaching-tip">
              <strong>Key Cue:</strong> ${exDef.cues[0]}
            </div>
          </div>
        </div>
      `;
    });

    // Optional MetCon for functional fitness
    let metconHtml = "";
    if (currentWorkout.intervalMetcon) {
      const mc = currentWorkout.intervalMetcon;
      metconHtml = `
        <div class="functional-metcon-card">
          <div class="metcon-badge">Functional Conditioning MetCon (${mc.type})</div>
          <h3>${mc.durationMins}-Minute ${mc.type} Finisher</h3>
          <p>${mc.description}</p>
          <button class="btn-launch-metcon" onclick="app.launchMetcon('${mc.type}', ${mc.durationMins})">
            🚀 Launch ${mc.type} Interval Timer
          </button>
        </div>
      `;
    }

    // Optional 15-20 Minute Winter Zone 2 / Conditioning Finisher Checklist
    let zone2FinisherHtml = "";
    if (this.state.currentPhaseId !== "functional_phase" && typeof ZONE2_FINISHER_PROTOCOLS !== "undefined") {
      zone2FinisherHtml = `
        <div class="zone2-finisher-card">
          <div class="warmup-card-header">
            <div class="warmup-title-group">
              <span class="zone2-badge">Winter Aerobic Base Builder (Optional)</span>
              <h3>🫁 15–20 Min Zone 2 / Conditioning Finisher</h3>
            </div>
            <div class="zone2-timer-btns">
              <button class="btn-zone2-timer" onclick="timerManager.startRestTimer(900, 'Zone 2 Aerobic Finisher (15 min)')">
                ⏱️ 15-Min Zone 2 Timer
              </button>
              <button class="btn-zone2-timer" onclick="timerManager.startRestTimer(1200, 'Zone 2 Aerobic Finisher (20 min)')">
                ⏱️ 20-Min Zone 2 Timer
              </button>
            </div>
          </div>
          <p class="warmup-desc">Builds mitochondrial density, capillary beds, and cardiac output during Winter Hypertrophy so your aerobic engine is primed for the March–May Functional Fitness Phase:</p>
          <div class="warmup-drills-grid">
            ${ZONE2_FINISHER_PROTOCOLS.map((z, zIdx) => {
              const zKey = `${this.state.currentWeek}_d${dayIndex + 1}_${z.id}`;
              const isDone = !!(this.state.zone2Checked && this.state.zone2Checked[zKey]);
              return `
                <div class="warmup-drill-item ${isDone ? "drill-done" : ""}" id="z2_${zIdx}">
                  <input type="checkbox" id="chk_z2_${zIdx}" class="warmup-chk" ${isDone ? "checked" : ""}
                    onchange="app.toggleZone2Checklist('${zKey}', this.checked)">
                  <label for="chk_z2_${zIdx}" class="warmup-drill-label">
                    <div class="drill-name-row">
                      <strong class="drill-name">${z.name}</strong>
                      <span class="drill-presc">${z.hrTarget}</span>
                    </div>
                    <span class="drill-note"><strong>${z.prescription}</strong> — ${z.note}</span>
                  </label>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="workout-view-header">
        <div class="view-title-block">
          <div class="phase-breadcrumb">
            <span class="phase-tag">${isTravelMode ? "✈️ Travel / Hotel-Gym Full-Body" : currentPhase.name}</span>
            <span class="week-tag">Cycle #${this.state.currentWeek}</span>
            ${isExpressMode ? `<span class="week-tag" style="background: rgba(6, 182, 212, 0.2); color: #38bdf8;">⚡ 45-Min Express</span>` : ""}
          </div>
          <h2 class="workout-heading">${currentWorkout.name}</h2>
          <p class="workout-desc">${isTravelMode ? "High-efficiency 35–45 minute Dumbbell & Bodyweight routine designed to preserve muscle mass and strength while traveling or on a busy schedule." : currentPhase.description}</p>
        </div>

        <div class="workout-controls-top">
          <button class="btn-finish-workout" onclick="app.completeWorkoutSession()">
            🏁 Finish &amp; Advance Rotation
          </button>
        </div>
      </div>

      ${modeToolbarHtml}

      <!-- Rolling Days Selector Bar -->
      <div class="days-selector-bar" style="${isTravelMode ? "grid-template-columns: repeat(2, 1fr);" : ""}">
        ${daysHtml}
      </div>

      ${warmupHtml}

      ${metconHtml}

      <!-- Exercise Cards List -->
      <div class="exercise-cards-list">
        ${exercisesHtml}
      </div>

      ${zone2FinisherHtml}

      <div class="workout-footer-actions">
        <button class="btn-finish-workout-large" onclick="app.completeWorkoutSession()">
          ✓ Complete Workout &amp; Advance Rolling Rotation
        </button>
      </div>
    `;
  }

  setDay(dayNum) {
    if (this.state.travelMode) {
      this.state.travelDay = dayNum;
    } else {
      this.state.currentDay = dayNum;
    }
    this.saveState();
    this.renderCurrentTabContent();
  }

  toggleTravelMode() {
    this.state.travelMode = !this.state.travelMode;
    this.saveState();
    this.renderCurrentTabContent();
    this.showToast(this.state.travelMode ? "✈️ Switched to 2-Day Travel / Hotel-Gym Mode (35-45m)" : "🏋️ Returned to Standard 4-Day Split", "info");
  }

  toggleExpressMode() {
    this.state.expressMode = !this.state.expressMode;
    this.saveState();
    this.renderCurrentTabContent();
    this.showToast(this.state.expressMode ? "⚡ Express / Superset Mode ON — Non-competing lifts paired & rest trimmed" : "Standard Rest & Set Volume restored", "info");
  }

  toggleStrengthTopSet() {
    if (this.state.currentPhaseId === "hypertrophy_meso2") {
      this.state.strengthTopSetEnabled = !this.state.strengthTopSetEnabled;
    } else {
      this.state.forceStrengthTopSet = !this.state.forceStrengthTopSet;
      this.state.strengthTopSetEnabled = this.state.forceStrengthTopSet;
    }
    this.saveState();
    this.renderCurrentTabContent();
    const active = (this.state.currentPhaseId === "hypertrophy_meso2") ? this.state.strengthTopSetEnabled : this.state.forceStrengthTopSet;
    this.showToast(active ? "🏋️ Strength Top-Set (1x 3-5 @ RPE 8.0) enabled on primary compounds" : "Strength Top-Set disabled", "info");
  }

  shiftScheduleForward() {
    timerManager.triggerHaptic(30);
    this.showToast(`⏭️ Schedule rolled forward! Day ${this.state.currentDay} stays queued as your next workout with zero penalty.`, "success");
  }

  toggleFocusMode() {
    this.state.focusMode = !this.state.focusMode;
    this.state.expandedCards = {};
    this.saveState();
    this.renderCurrentTabContent();
    this.showToast(this.state.focusMode ? "🎯 Focus Mode ON — Completed exercises auto-collapse into a compact summary" : "Focus Mode OFF — All cards expanded", "info");
  }

  toggleCardCollapse(cardKey, currentlyCollapsed) {
    if (!this.state.expandedCards) this.state.expandedCards = {};
    this.state.expandedCards[cardKey] = currentlyCollapsed ? "expanded" : "collapsed";
    this.saveState();
    this.renderCurrentTabContent();
  }

  toggleDockMinimize() {
    this.state.dockMinimized = !this.state.dockMinimized;
    this.saveState();
    this.updateTimerDock(timerManager.activeTimer);
  }

  toggleZone2Checklist(zKey, checked) {
    if (!this.state.zone2Checked) this.state.zone2Checked = {};
    this.state.zone2Checked[zKey] = checked;
    this.saveState();
    this.renderCurrentTabContent();
    if (checked) {
      this.showToast("🫁 Zone 2 Aerobic Finisher logged!", "success");
    }
  }

  setReadinessLevel(level) {
    this.state.readinessLevel = level;
    this.saveState();
    this.renderCurrentTabContent();
    if (level === "optimal") {
      this.showToast("🟢 100% Optimal Readiness — Standard prescribed RPE & target loads active.", "success");
    } else if (level === "moderate") {
      this.showToast("🟡 Moderate Fatigue — Autoregulated target RPE adjusted by -0.5 for today.", "info");
    } else {
      this.showToast("🔴 Low Sleep / Sore — Auto-deloaded target RPE (-1.0) & working weights (-5%) for safe recovery.", "info");
    }
  }

  toggleNutritionHabit(habitKey, checked) {
    const todayIso = new Date().toISOString().split("T")[0];
    if (!this.state.nutritionHabits) this.state.nutritionHabits = {};
    if (!this.state.nutritionHabits[todayIso]) {
      this.state.nutritionHabits[todayIso] = { protein: false, creatine: false, hydration: false };
    }
    this.state.nutritionHabits[todayIso][habitKey] = checked;
    this.saveState();
    this.renderCurrentTabContent();
    if (checked) {
      timerManager.triggerHaptic(25);
      const labels = {
        protein: "🥩 180g+ Protein goal hit for today!",
        creatine: "⚡ 5g Creatine Monohydrate logged!",
        hydration: "💧 3L+ Hydration & Electrolytes logged!"
      };
      this.showToast(labels[habitKey] || "Daily recovery habit logged!", "success");
    }
  }

  logBodyweightEntry() {
    const input = document.getElementById("quickBwInput");
    const val = parseFloat(input ? input.value : 0);
    if (!val || val < 80 || val > 400) {
      this.showToast("Please enter a valid bodyweight (lbs).", "info");
      return;
    }
    const todayIso = new Date().toISOString().split("T")[0];
    this.state.profile.weight = val;
    if (!Array.isArray(this.state.bodyweightHistory)) {
      this.state.bodyweightHistory = [];
    }
    const existingIdx = this.state.bodyweightHistory.findIndex(b => b.date === todayIso);
    if (existingIdx >= 0) {
      this.state.bodyweightHistory[existingIdx].weight = val;
    } else {
      this.state.bodyweightHistory.push({ date: todayIso, weight: val });
    }
    this.saveState();
    this.renderApp();
    this.showToast(`⚖️ Bodyweight logged: ${val} lbs (${todayIso})`, "success");
  }

  setPreferredReminderTime(timeVal) {
    this.state.preferredReminderTime = timeVal || "17:00";
    this.saveState();
    this.showToast(`🔔 Workout reminder time set to ${this.state.preferredReminderTime}. Click 'Lock-Screen Calendar (.ics)' to sync to phone.`, "info");
  }

  // Export upcoming rolling workouts to a phone/desktop calendar (.ics) file with Lock-Screen Alarms (VALARM)
  exportCalendarICS() {
    const currentPhase = PERIODIZATION_SCHEDULE[this.state.currentPhaseId] || PERIODIZATION_SCHEDULE.baseline;
    const workouts = this.state.travelMode ? TRAVEL_BUSY_WORKOUTS : currentPhase.workouts;
    const startDayIdx = (this.state.travelMode ? (this.state.travelDay || 1) : (this.state.currentDay || 1)) - 1;
    const prefTime = this.state.preferredReminderTime || "17:00";
    const [prefHour, prefMin] = prefTime.split(":").map(n => parseInt(n, 10) || 0);

    const formatICSDate = (dateObj) => {
      return dateObj.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    };

    let icsLines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Apex Hypertrophy & Functional Fitness//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH"
    ];

    // Schedule next 4 sessions across upcoming days (e.g., today, +1d, +3d, +4d)
    const dayOffsets = [0, 1, 3, 4];
    for (let i = 0; i < 4; i++) {
      const wIdx = (startDayIdx + i) % workouts.length;
      const w = workouts[wIdx];
      const startDt = new Date();
      startDt.setDate(startDt.getDate() + dayOffsets[i]);
      startDt.setHours(prefHour || 17, prefMin || 0, 0, 0);
      const endDt = new Date(startDt.getTime() + (this.state.expressMode || this.state.travelMode ? 45 : 60) * 60000);

      const exSummaryList = w.exercises.map(ex => {
        const def = EXERCISE_DATABASE[ex.exerciseId];
        const last = this.getLastLoggedExerciseData(ex.exerciseId);
        const t = calculateSessionTargetFromHistory(last, ex, ex.exerciseId, this.state.baselines[ex.exerciseId]);
        const wStr = t.targetWeight ? `${t.targetWeight} lbs` : "Calibrate";
        return `${def ? def.name : ex.exerciseId}: ${ex.sets}x${ex.reps} @ RPE ${ex.targetRPE} (Target: ${wStr})`;
      }).join("\\n");

      icsLines.push(
        "BEGIN:VEVENT",
        `UID:apexfit_${Date.now()}_${i}@apexfitness.local`,
        `DTSTAMP:${formatICSDate(new Date())}`,
        `DTSTART:${formatICSDate(startDt)}`,
        `DTEND:${formatICSDate(endDt)}`,
        `SUMMARY:🏋️ ApexFit: ${w.name}`,
        `URL:https://taitp1.github.io/Fitness-2/`,
        `DESCRIPTION:Focus: ${w.focus}\\nApp Link: https://taitp1.github.io/Fitness-2/\\n\\nPrescribed Movements:\\n${exSummaryList}`,
        "BEGIN:VALARM",
        "TRIGGER:-PT120M",
        "ACTION:DISPLAY",
        `DESCRIPTION:⚡ ApexFit Accountability Heads-Up: ${w.name} in 2 hours — hydrate & fuel up!`,
        "END:VALARM",
        "BEGIN:VALARM",
        "TRIGGER:-PT15M",
        "ACTION:DISPLAY",
        `DESCRIPTION:🏋️ Time to Train: ${w.name} starts in 15 mins! Tap event to open ApexFit.`,
        "END:VALARM",
        "END:VEVENT"
      );
    }

    icsLines.push("END:VCALENDAR");
    const icsContent = icsLines.join("\r\n");
    const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `apex_workout_alarms_cycle${this.state.currentWeek}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    this.showToast("📅 Calendar with 2hr & 15m Lock-Screen Alarms (.ics) exported!", "success");
  }

  adjustSetWeight(setKey, delta, e1rm = 0, fallbackReps = 8, fallbackRpe = 8.0) {
    timerManager.triggerHaptic(15);
    const wEl = document.getElementById(`weight_${setKey}`);
    let curr = wEl ? parseFloat(wEl.value) : 0;
    if (isNaN(curr)) curr = 0;
    const nextVal = Math.max(0, Math.round((curr + delta) * 10) / 10);
    if (wEl) {
      wEl.value = nextVal;
    }
    this.updateSet(setKey, "weight", nextVal, e1rm, fallbackReps, fallbackRpe);
  }

  updateSet(setKey, field, value, e1rm = 0, fallbackReps = 8, fallbackRpe = 8.0) {
    if (!this.state.currentSession.setsData[setKey]) {
      this.state.currentSession.setsData[setKey] = {};
    }
    const wEl = document.getElementById(`weight_${setKey}`);
    const rEl = document.getElementById(`reps_${setKey}`);
    const rpeEl = document.getElementById(`rpe_${setKey}`);

    // Preserve all three fields (weight, reps, rpe) so changing weight never blanks out reps or RPE
    if (wEl && wEl.value !== "") {
      this.state.currentSession.setsData[setKey].weight = parseFloat(wEl.value);
    }
    if (rEl && rEl.value !== "") {
      this.state.currentSession.setsData[setKey].reps = parseInt(rEl.value, 10);
    } else if (!this.state.currentSession.setsData[setKey].reps) {
      this.state.currentSession.setsData[setKey].reps = fallbackReps;
      if (rEl) rEl.value = fallbackReps;
    }
    if (rpeEl && rpeEl.value !== "") {
      this.state.currentSession.setsData[setKey].rpe = parseFloat(rpeEl.value);
    } else if (!this.state.currentSession.setsData[setKey].rpe) {
      this.state.currentSession.setsData[setKey].rpe = fallbackRpe;
      if (rpeEl) rpeEl.value = fallbackRpe;
    }

    this.state.currentSession.setsData[setKey][field] = value;

    // If user changed weight and we have an E1RM, dynamically adjust the suggested reps at their target RPE
    if (field === "weight" && e1rm > 0 && parseFloat(value) > 0) {
      const newW = parseFloat(value);
      const targetRpe = parseFloat(this.state.currentSession.setsData[setKey].rpe) || fallbackRpe || 8.0;
      const rir = Math.max(0, 10 - targetRpe);
      // Inverse Brzycki: effectiveReps = 37 - (36 * weight / e1rm)
      const estEffReps = Math.round(37 - (36 * newW) / e1rm);
      const estTargetReps = Math.max(1, Math.min(25, estEffReps - Math.round(rir)));
      if (rEl && estTargetReps >= 1 && estTargetReps <= 25) {
        rEl.value = estTargetReps;
        this.state.currentSession.setsData[setKey].reps = estTargetReps;
      }
    }

    this.saveState();
  }

  toggleSetComplete(setKey, exerciseId, restSeconds) {
    if (!this.state.currentSession.setsData[setKey]) {
      this.state.currentSession.setsData[setKey] = {};
    }
    const current = !!this.state.currentSession.setsData[setKey].completed;
    const nextState = !current;
    this.state.currentSession.setsData[setKey].completed = nextState;

    // Pull input values from DOM
    const wEl = document.getElementById(`weight_${setKey}`);
    const rEl = document.getElementById(`reps_${setKey}`);
    const rpeEl = document.getElementById(`rpe_${setKey}`);

    const w = parseFloat(wEl ? wEl.value : 0) || 0;
    const r = parseInt(rEl ? rEl.value : 0) || 0;
    const rpe = parseFloat(rpeEl ? rpeEl.value : 8) || 8;

    this.state.currentSession.setsData[setKey].weight = w;
    this.state.currentSession.setsData[setKey].reps = r;
    this.state.currentSession.setsData[setKey].rpe = rpe;

    const exDef = EXERCISE_DATABASE[exerciseId];
    const exName = exDef ? exDef.name : "Exercise";

    // If completed, check for Personal Record (PR), trigger rest timer & update history/baseline
    if (nextState) {
      let achievedPR = false;
      let prTypeLabel = "";

      if (w > 0 && r > 0) {
        const todayStr = new Date().toISOString().split("T")[0];
        const newE1rm = calculateE1RM(w, r, rpe);
        const existingBaseline = this.state.baselines[exerciseId];
        const prevBestE1rm = existingBaseline ? (parseFloat(existingBaseline.e1rm) || 0) : 0;
        const prevBestWeight = existingBaseline ? (parseFloat(existingBaseline.weight) || 0) : 0;

        if (prevBestE1rm > 0 && (newE1rm > prevBestE1rm || w > prevBestWeight)) {
          achievedPR = true;
          prTypeLabel = (w > prevBestWeight && newE1rm > prevBestE1rm)
            ? "Weight & E1RM PR"
            : (w > prevBestWeight ? "Top Weight PR" : "Estimated 1RM PR");

          this.state.currentSession.setsData[setKey].isPR = true;
          if (!Array.isArray(this.state.prHistory)) this.state.prHistory = [];
          this.state.prHistory.unshift({
            id: "pr_" + Date.now(),
            date: todayStr,
            exerciseId,
            weight: w,
            reps: r,
            rpe,
            e1rm: newE1rm,
            type: prTypeLabel
          });
        }

        if (!this.state.lastLiftedMap) this.state.lastLiftedMap = {};
        this.state.lastLiftedMap[exerciseId] = {
          weight: w,
          reps: r,
          rpe: rpe,
          e1rm: newE1rm,
          date: todayStr
        };

        if (!existingBaseline || newE1rm >= existingBaseline.e1rm) {
          this.state.baselines[exerciseId] = {
            weight: w,
            reps: r,
            rpe: rpe,
            e1rm: newE1rm,
            date: todayStr
          };
        }

        if (achievedPR) {
          timerManager.playBeep("pr");
          this.showToast(`🏆 NEW ${prTypeLabel} on ${exName}: ${w} lbs × ${r} (E1RM: ${newE1rm} lbs)!`, "success");
          this.sendLockScreenNotification("🏆 NEW PERSONAL RECORD!", `${exName}: ${w} lbs × ${r} reps (${prTypeLabel})`, "apexfit-pr");
        } else {
          timerManager.triggerHaptic([60, 40, 60]);
          this.showToast(`Set logged! ${restSeconds || 90}s rest started.`, "success");
        }
      }

      timerManager.startRestTimer(restSeconds || 90, exName);
    } else {
      this.state.currentSession.setsData[setKey].isPR = false;
      timerManager.triggerHaptic(30);
    }

    this.saveState();
    this.renderCurrentTabContent();
  }

  completeWorkoutSession() {
    const currentPhase = PERIODIZATION_SCHEDULE[this.state.currentPhaseId] || PERIODIZATION_SCHEDULE.baseline;
    const isTravelMode = !!this.state.travelMode;
    const activeWorkoutsList = isTravelMode ? TRAVEL_BUSY_WORKOUTS : currentPhase.workouts;
    const activeDayNum = isTravelMode ? (this.state.travelDay || 1) : (this.state.currentDay || 1);
    const dayIndex = Math.min(Math.max(1, activeDayNum), activeWorkoutsList.length) - 1;
    const currentWorkout = activeWorkoutsList[dayIndex];

    const loggedExercises = [];
    let completedSetsCount = 0;
    const todayStr = new Date().toISOString().split("T")[0];

    currentWorkout.exercises.forEach((exItem, exIdx) => {
      const modePrefix = isTravelMode ? "travel" : this.state.currentPhaseId;
      const subKey = `${modePrefix}_d${dayIndex + 1}_${exIdx}`;
      const effectiveExId = (this.state.substitutions && this.state.substitutions[subKey]) ? this.state.substitutions[subKey] : exItem.exerciseId;

      const setsArr = [];
      for (let s = 1; s <= exItem.sets; s++) {
        const setKey = `${effectiveExId}_${s}`;
        const sData = this.state.currentSession.setsData[setKey];
        if (sData && sData.completed) {
          completedSetsCount++;
          const w = parseFloat(sData.weight) || 0;
          const r = parseInt(sData.reps) || 0;
          const rpe = parseFloat(sData.rpe) || 8;
          setsArr.push({
            setNum: s,
            weight: w,
            reps: r,
            rpe: rpe,
            completed: true
          });
          if (w > 0 && r > 0) {
            const e1rm = calculateE1RM(w, r, rpe);
            if (!this.state.lastLiftedMap) this.state.lastLiftedMap = {};
            this.state.lastLiftedMap[effectiveExId] = { weight: w, reps: r, rpe, e1rm, date: todayStr };
            if (!this.state.baselines[effectiveExId] || e1rm >= this.state.baselines[effectiveExId].e1rm) {
              this.state.baselines[effectiveExId] = { weight: w, reps: r, rpe, e1rm, date: todayStr };
            }
          }
        }
      }
      if (setsArr.length > 0) {
        loggedExercises.push({
          exerciseId: effectiveExId,
          sets: setsArr
        });
      }
    });

    if (completedSetsCount === 0) {
      alert("Please log and complete at least one set before saving this workout.");
      return;
    }

    const logEntry = {
      id: "log_" + Date.now(),
      date: todayStr,
      phaseId: isTravelMode ? "travel_mode" : this.state.currentPhaseId,
      week: this.state.currentWeek,
      day: dayIndex + 1,
      name: currentWorkout.name,
      durationMins: Math.max(25, Math.round((Date.now() - (this.state.currentSession.startTime || Date.now())) / 60000)),
      exercises: loggedExercises
    };

    this.state.workoutHistory.push(logEntry);
    this.state.currentSession = {
      inProgress: false,
      startTime: Date.now(),
      setsData: {}
    };

    // Advance Rolling Rotation
    if (isTravelMode) {
      this.state.travelDay = (this.state.travelDay === 1) ? 2 : 1;
    } else {
      if (this.state.currentDay < 4) {
        this.state.currentDay++;
      } else {
        this.state.currentDay = 1;
        this.state.currentWeek++;
      }
    }

    this.saveState();
    this.sendLockScreenNotification(
      "🏁 Workout Complete!",
      `${currentWorkout.name} logged! Up next in rotation: Day ${this.state.currentDay}.`,
      "apexfit-complete"
    );
    this.showToast("Workout saved! Rolling rotation & auto-progression targets updated.", "success");
    this.switchTab("metrics");
  }

  // ==========================================
  // TAB 2: PERIODIZATION ROADMAP VIEW
  // ==========================================
  renderPeriodizationTab(container) {
    const phases = [
      {
        key: "baseline",
        title: "Baseline Calibration Week (Week 1)",
        tag: "Calibration & Neuromuscular Baseline",
        duration: "1 Week (Current)",
        desc: "Establishes starting strength baselines, joint integrity, and RPE profile without fatigue masking. Crucial benchmark for all subsequent algorithm targets."
      },
      {
        key: "hypertrophy_meso1",
        title: "Hypertrophy Mesocycle 1 (Now - Nov/Dec)",
        tag: "Volume Accumulation & Mechanical Tension",
        duration: "5 Weeks (Weeks 2 - 6)",
        desc: "14-18 sets per week prioritized specifically for Back, Shoulders, and Legs. Progressive overload with RPE ramping from 7.5 to 8.5."
      },
      {
        key: "hypertrophy_meso2",
        title: "Hypertrophy Mesocycle 2 (Dec - Feb)",
        tag: "Stretch-Mediated Tension & Lengthened Partials",
        duration: "7 Weeks (Weeks 8 - 14)",
        desc: "Based on 2024-2026 sports science research: prioritizes lengthened-position loading, high volume, and controlled metabolic fatigue. RPE 8.5 - 9.5."
      },
      {
        key: "functional_phase",
        title: "Functional Fitness Phase (March - May)",
        tag: "Multi-Planar Athleticism, Power & Engine",
        duration: "12 Weeks (March 1 - May 31)",
        desc: "Converts muscle mass into explosive athletic power and tri-planar resilience. Features Trap Bar Deadlifts, Push Presses, Kettlebell Swings, Farmer's Carries, EMOMs, and Tabata conditioning."
      }
    ];

    let cardsHtml = "";
    phases.forEach(p => {
      const isCurrent = this.state.currentPhaseId === p.key;
      const phaseData = PERIODIZATION_SCHEDULE[p.key];

      cardsHtml += `
        <div class="periodization-card ${isCurrent ? "active-phase-card" : ""}">
          <div class="phase-card-top">
            <span class="phase-pill ${isCurrent ? "pill-active" : ""}">${p.tag}</span>
            <span class="phase-duration-badge">${p.duration}</span>
          </div>
          <h3 class="phase-card-title">${p.title}</h3>
          <p class="phase-card-desc">${p.desc}</p>

          <div class="phase-workouts-preview">
            <h4>4-Day Weekly Split:</h4>
            <ul>
              ${phaseData.workouts.map((w, idx) => `
                <li><strong>Day ${idx + 1}:</strong> ${w.name} (${w.focus})</li>
              `).join("")}
            </ul>
          </div>

          <div class="phase-card-actions">
            ${isCurrent ? `
              <span class="current-phase-status">✓ Currently Active Program</span>
            ` : `
              <button class="btn-activate-phase" onclick="app.activatePhase('${p.key}')">
                Switch to this Phase
              </button>
            `}
          </div>
        </div>
      `;
    });

    container.innerHTML = `
      <div class="periodization-overview-header">
        <h2>Scientific Periodization Roadmap</h2>
        <p>
          Customized for a <strong>31-year-old male (6ft, 180 lbs)</strong> training <strong>4 days per week</strong>. 
          Structured with progressive volume accumulation, deliberate resensitization deloads, and a seamless spring transition to functional conditioning.
        </p>
      </div>

      <div class="periodization-grid">
        ${cardsHtml}
      </div>
    `;
  }

  activatePhase(phaseKey) {
    this.state.currentPhaseId = phaseKey;
    this.saveState();
    this.showToast(`Switched active phase to ${PERIODIZATION_SCHEDULE[phaseKey].name}`, "success");
    this.switchTab("workout");
  }

  // ==========================================
  // TAB 3: METRICS & ANALYTICS VIEW
  // ==========================================
  renderMetricsTab(container) {
    const selectedWeek = this.selectedMetricsWeek || this.state.currentWeek || 1;
    const summary = MetricsEngine.calculateSummary(this.state.workoutHistory, selectedWeek);
    const calData = MetricsEngine.calculateCalendarAndStreak(this.state.workoutHistory);
    const activeLiftId = this.selectedStrengthLiftId || "belt-squat";
    const chartMode = this.selectedChartMetric || "e1rm";

    // Available weeks/cycles to filter
    const weekOptions = [1, 2, 3, 4, 5, 6];

    // All exercises for dropdown
    const allExerciseKeys = Object.keys(EXERCISE_DATABASE);

    container.innerHTML = `
      <div class="metrics-header">
        <h2>Progress, Calendar Streak &amp; Performance Metrics</h2>
        <p>Rolling 4-day cycle tracking, top-set working weight &amp; E1RM trends, and muscle group volume vs scientific recommendations.</p>
      </div>

      <!-- Week Filter -->
      <div class="metrics-week-selector">
        <span class="metrics-week-label">Volume Filter:</span>
        ${weekOptions.map(w => `
          <button class="btn-week-toggle ${w === selectedWeek ? "active" : ""}" onclick="app.setMetricsWeek(${w})">
            Cycle #${w} ${w === this.state.currentWeek ? "(Current)" : ""}
          </button>
        `).join("")}
      </div>

      <!-- KPI Summary Cards -->
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-val">${summary.weeklyWorkouts} <small>/ 4</small></div>
          <div class="kpi-label">Cycle #${selectedWeek} Workouts</div>
          <div style="font-size: 10px; color: var(--text-dim); margin-top: 2px;">Total Sessions: ${summary.totalWorkouts}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-val">${summary.weeklyTonnage.toLocaleString()} <small>lbs</small></div>
          <div class="kpi-label">Cycle #${selectedWeek} Volume Load</div>
          <div style="font-size: 10px; color: var(--text-dim); margin-top: 2px;">Lifetime: ${summary.lifetimeTonnage.toLocaleString()} lbs</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-val">${summary.weeklySets}</div>
          <div class="kpi-label">Cycle #${selectedWeek} Work Sets</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-val">${calData.totalCompletedDays} <small>days</small></div>
          <div class="kpi-label">Logged Training Days</div>
          <div style="font-size: 10px; color: var(--accent-emerald); margin-top: 2px;">Next: Day ${this.state.currentDay} of 4</div>
        </div>
      </div>

      <!-- Workout Calendar & Rolling Streak Section -->
      <div class="calendar-streak-card">
        <div class="calendar-streak-header">
          <div>
            <h3>📅 Completed Workout Dates &amp; Rolling 4-Day Consistency</h3>
            <p class="chart-sub">Missed days shift forward seamlessly without breaking your 4-day rotation.</p>
          </div>
          <button class="btn-mode-toggle btn-ics-export" onclick="app.exportCalendarICS()">
            📅 Export Schedule + Lock-Screen Alarms (.ics)
          </button>
        </div>

        <div class="completed-dates-pills">
          <span class="dates-label">Logged Dates:</span>
          ${calData.allDatesSorted.length > 0 ? calData.allDatesSorted.map(dt => {
            const info = calData.completedDatesMap[dt];
            return `<span class="completed-date-pill" title="${info.workouts.join(", ")}">✓ ${dt} (${info.sets} sets)</span>`;
          }).join("") : `<span class="text-dim">No workouts logged yet</span>`}
        </div>

        <div class="calendar-28day-grid">
          ${calData.recent28Days.map(day => `
            <div class="cal-day-cell ${day.completed ? "cal-day-done" : ""} ${day.isToday ? "cal-day-today" : ""}" title="${day.dateStr}${day.info ? ": " + day.info.workouts.join(", ") : ""}">
              <span class="cal-wkday">${day.weekday}</span>
              <span class="cal-mday">${day.monthDay}</span>
              <span class="cal-status">${day.completed ? "✓" : (day.isToday ? "•" : "")}</span>
            </div>
          `).join("")}
        </div>
      </div>

      <!-- Interactive Full-Body Weekly Muscle Heatmap + PR Trophy Feed -->
      <div class="pr-trophy-section">
        <div class="pr-trophy-col">
          <h3>🔥 Cycle #${selectedWeek} Full-Body Muscle Volume Heatmap</h3>
          <p class="chart-sub" style="margin-bottom: 10px;">Shaded dynamically from your logged work sets in Cycle #${selectedWeek}:</p>
          ${AnatomyVisualizer.renderWeeklyHeatmap(summary.weeklyMuscleSets)}
        </div>

        <div class="pr-trophy-col">
          <h3>🏆 Personal Records (PR) Trophy Feed</h3>
          <div class="pr-pills-list" style="margin-bottom: 16px;">
            ${(this.state.prHistory && this.state.prHistory.length > 0) ? this.state.prHistory.slice(0, 5).map(pr => {
              const def = EXERCISE_DATABASE[pr.exerciseId];
              return `
                <div class="pr-feed-item">
                  <span class="pr-trophy-icon">🏆</span>
                  <div class="pr-feed-details">
                    <strong>${def ? def.name : pr.exerciseId}: ${pr.weight} lbs × ${pr.reps}</strong>
                    <span>${pr.type} • E1RM: ${pr.e1rm} lbs • ${pr.date}</span>
                  </div>
                </div>
              `;
            }).join("") : `<p class="text-dim">Beat a baseline weight or E1RM during your workout to earn PR trophies!</p>`}
          </div>

          <h3>⚖️ Bodyweight &amp; Lean Mass Trend (Target: +0.25–0.5 lb/wk)</h3>
          <div class="pr-pills-list">
            ${(this.state.bodyweightHistory && this.state.bodyweightHistory.length > 0) ? this.state.bodyweightHistory.slice(-4).reverse().map(bw => `
              <div class="pr-feed-item">
                <span class="pr-trophy-icon">⚖️</span>
                <div class="pr-feed-details">
                  <strong>${bw.weight} lbs</strong>
                  <span>Logged on ${bw.date} (6ft • 31y Male)</span>
                </div>
              </div>
            `).join("") : `<p class="text-dim">Log your bodyweight on Today's Workout to track lean mass gain.</p>`}
          </div>
        </div>
      </div>

      <!-- Charts Section -->
      <div class="charts-row">
        <div class="chart-box">
          <div class="chart-header">
            <h3>Cycle #${selectedWeek} Muscle Volume vs Science Target (10-20 Sets)</h3>
            <span class="chart-sub">Back, Shoulders, Legs &amp; Calves prioritized</span>
          </div>
          <div class="canvas-wrapper">
            <canvas id="muscleVolumeCanvas" style="width: 100%; height: 260px;"></canvas>
          </div>
        </div>

        <div class="chart-box">
          <div class="chart-header" style="flex-wrap: wrap; gap: 8px;">
            <h3>Strength Progression Tracker</h3>
            <div class="chart-controls-group">
              <div class="metric-mode-toggle">
                <button class="btn-chart-mode ${chartMode === "e1rm" ? "active" : ""}" onclick="app.setStrengthChartMetric('e1rm')">📈 E1RM</button>
                <button class="btn-chart-mode ${chartMode === "topWeight" ? "active" : ""}" onclick="app.setStrengthChartMetric('topWeight')">🏋️ Top Weight</button>
              </div>
              <select id="liftSelect" class="chart-dropdown" onchange="app.onSelectStrengthLift(this.value)">
                ${allExerciseKeys.map(k => {
                  const ex = EXERCISE_DATABASE[k];
                  return `<option value="${k}" ${k === activeLiftId ? "selected" : ""}>${ex.name}</option>`;
                }).join("")}
              </select>
            </div>
          </div>
          <div class="canvas-wrapper">
            <canvas id="strengthTrendCanvas" style="width: 100%; height: 260px;"></canvas>
          </div>
        </div>
      </div>

      <!-- Calibrated Baselines & Latest Lifted Table -->
      <div class="baselines-section">
        <h3>Calibrated Movement Baselines, Last Lifted &amp; E1RMs</h3>
        <div class="baselines-table-wrapper">
          <table class="baselines-table">
            <thead>
              <tr>
                <th>Exercise</th>
                <th>Focus</th>
                <th>Latest / Calibrated Weight</th>
                <th>Reps</th>
                <th>RPE</th>
                <th>Calculated E1RM</th>
                <th>Last Logged</th>
              </tr>
            </thead>
            <tbody>
              ${Object.keys(this.state.baselines).map(exId => {
                const def = EXERCISE_DATABASE[exId];
                if (!def) return "";
                const last = this.getLastLoggedExerciseData(exId) || this.state.baselines[exId];
                const e1rm = calculateE1RM(last.weight, last.reps, last.rpe);
                return `
                  <tr>
                    <td><strong>${def.name}</strong></td>
                    <td><span class="focus-pill">${def.focus.toUpperCase()}</span></td>
                    <td>${last.weight} lbs</td>
                    <td>${last.reps}</td>
                    <td>RPE ${last.rpe}</td>
                    <td><strong class="text-emerald">${e1rm} lbs</strong></td>
                    <td>${last.date || "Cycle 1"}</td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    // Render charts
    setTimeout(() => {
      const volCanvas = document.getElementById("muscleVolumeCanvas");
      if (volCanvas) {
        MetricsEngine.drawMuscleVolumeChart(volCanvas, summary.weeklyMuscleSets, selectedWeek);
      }
      this.updateStrengthChart();
    }, 50);
  }

  setMetricsWeek(weekNum) {
    this.selectedMetricsWeek = parseInt(weekNum);
    this.renderCurrentTabContent();
  }

  setStrengthChartMetric(mode) {
    this.selectedChartMetric = mode;
    this.renderCurrentTabContent();
  }

  onSelectStrengthLift(liftId) {
    this.selectedStrengthLiftId = liftId;
    this.updateStrengthChart();
  }

  updateStrengthChart() {
    const select = document.getElementById("liftSelect");
    const liftId = select ? select.value : (this.selectedStrengthLiftId || "belt-squat");
    this.selectedStrengthLiftId = liftId;
    const canvas = document.getElementById("strengthTrendCanvas");
    if (!canvas) return;

    const selectedWeek = this.selectedMetricsWeek || this.state.currentWeek || 1;
    const summary = MetricsEngine.calculateSummary(this.state.workoutHistory, selectedWeek);
    let history = summary.lift1RMHistory[liftId] ? [...summary.lift1RMHistory[liftId]] : [];

    // Ensure baseline is included as first point if present
    const base = this.state.baselines[liftId];
    if (base && (!history.length || history[0].date !== base.date)) {
      history = [{
        date: base.date || "2026-09-20",
        e1rm: base.e1rm,
        topWeight: base.weight,
        topReps: base.reps
      }, ...history];
    }

    const exDef = EXERCISE_DATABASE[liftId];
    MetricsEngine.drawStrengthChart(canvas, history, exDef ? exDef.name : liftId, this.selectedChartMetric || "e1rm");
  }

  // ==========================================
  // TAB 4: FREQUENT INTERVAL TIMERS
  // ==========================================
  renderTimersTab(container) {
    container.innerHTML = `
      <div class="timers-view-header">
        <h2>Interactive Interval &amp; Rest Timers</h2>
        <p>Acoustic alerts at frequent milestones (30s, 15s, and 3-2-1 countdown) with Web Audio synthesis.</p>
      </div>

      <div class="timers-grid">
        <!-- Quick Rest Timer Card -->
        <div class="timer-card">
          <div class="timer-card-icon">⏱️</div>
          <h3>Smart Rest Period Timer</h3>
          <p>Preset or custom countdown for hypertrophy work sets.</p>
          <div class="quick-timer-buttons">
            <button class="btn-timer-preset" onclick="timerManager.startRestTimer(45, 'Quick Rest')">45s</button>
            <button class="btn-timer-preset" onclick="timerManager.startRestTimer(60, 'Isolation Rest')">60s</button>
            <button class="btn-timer-preset" onclick="timerManager.startRestTimer(90, 'Hypertrophy Rest')">90s</button>
            <button class="btn-timer-preset" onclick="timerManager.startRestTimer(120, 'Compound Rest')">120s</button>
            <button class="btn-timer-preset" onclick="timerManager.startRestTimer(180, 'Heavy Squat Rest')">180s</button>
          </div>
          <div class="custom-timer-row">
            <input type="number" id="customRestInput" class="custom-timer-input" value="90" min="10" max="600" step="5">
            <button class="btn-custom-start" onclick="app.startCustomRest()">Start Custom Rest</button>
          </div>
        </div>

        <!-- EMOM Timer Card -->
        <div class="timer-card">
          <div class="timer-card-icon">⚡</div>
          <h3>EMOM Interval Timer</h3>
          <p>Every Minute on the Minute countdown with acoustic beeps before each round.</p>
          <div class="timer-config-row">
            <label>Total Minutes:</label>
            <input type="number" id="emomMinutesInput" class="custom-timer-input" value="10" min="1" max="60">
          </div>
          <button class="btn-launch-protocol" onclick="app.launchEMOM()">
            Start EMOM Protocol
          </button>
        </div>

        <!-- Tabata / HIIT Timer Card -->
        <div class="timer-card">
          <div class="timer-card-icon">🔥</div>
          <h3>Tabata / HIIT Interval Engine</h3>
          <p>20s explosive work / 10s recovery intervals across 8 rounds.</p>
          <div class="timer-config-row">
            <label>Work Sec:</label>
            <input type="number" id="tabataWorkInput" class="custom-timer-input" value="20" min="5" max="120">
            <label>Rest Sec:</label>
            <input type="number" id="tabataRestInput" class="custom-timer-input" value="10" min="5" max="60">
            <label>Rounds:</label>
            <input type="number" id="tabataRoundsInput" class="custom-timer-input" value="8" min="1" max="30">
          </div>
          <button class="btn-launch-protocol" onclick="app.launchTabata()">
            Start Tabata Protocol
          </button>
        </div>

        <!-- AMRAP Timer Card -->
        <div class="timer-card">
          <div class="timer-card-icon">🔄</div>
          <h3>AMRAP Countdown Clock</h3>
          <p>As Many Rounds As Possible with interactive round counter.</p>
          <div class="timer-config-row">
            <label>Duration (Mins):</label>
            <input type="number" id="amrapMinsInput" class="custom-timer-input" value="12" min="1" max="60">
          </div>
          <button class="btn-launch-protocol" onclick="app.launchAMRAP()">
            Start AMRAP Clock
          </button>
        </div>
      </div>
    `;
  }

  startCustomRest() {
    const input = document.getElementById("customRestInput");
    const sec = parseInt(input ? input.value : 90) || 90;
    timerManager.startRestTimer(sec, "Custom Rest Period");
    this.showToast(`Rest timer started: ${sec}s`);
  }

  launchEMOM() {
    const input = document.getElementById("emomMinutesInput");
    const mins = parseInt(input ? input.value : 10) || 10;
    timerManager.startEMOM(mins, `${mins}-Minute EMOM`);
    this.showToast(`EMOM Started: ${mins} minutes`);
  }

  launchTabata() {
    const w = parseInt(document.getElementById("tabataWorkInput").value) || 20;
    const r = parseInt(document.getElementById("tabataRestInput").value) || 10;
    const rounds = parseInt(document.getElementById("tabataRoundsInput").value) || 8;
    timerManager.startTabata(w, r, rounds, "Tabata Interval Protocol");
    this.showToast(`Tabata Started: ${rounds} rounds (${w}s / ${r}s)`);
  }

  launchAMRAP() {
    const mins = parseInt(document.getElementById("amrapMinsInput").value) || 12;
    timerManager.startAMRAP(mins, `${mins}-Minute AMRAP`);
    this.showToast(`AMRAP Started: ${mins} minutes`);
  }

  launchMetcon(type, durationMins) {
    if (type === "EMOM") {
      timerManager.startEMOM(durationMins, `Conditioning EMOM`);
    } else if (type === "Tabata") {
      timerManager.startTabata(20, 10, 8, "Conditioning Tabata");
    } else if (type === "AMRAP") {
      timerManager.startAMRAP(durationMins, "Conditioning AMRAP");
    } else {
      timerManager.startRestTimer(durationMins * 60, "Conditioning Circuit");
    }
    this.showToast(`Launched ${type} Interval!`);
  }

  // ==========================================
  // TAB 5: SMART TOOLS (PLATE CALC, WARMUP, ETC.)
  // ==========================================
  renderToolsTab(container) {
    container.innerHTML = `
      <div class="tools-view-header">
        <h2>Smart Lifting &amp; Programming Tools</h2>
        <div class="tools-subtabs">
          <button class="tool-subtab-btn ${this.selectedToolsTab === "plates" ? "active" : ""}" onclick="app.setToolsSubtab('plates')">
            🏋️ Olympic Plate Calculator
          </button>
          <button class="tool-subtab-btn ${this.selectedToolsTab === "warmup" ? "active" : ""}" onclick="app.setToolsSubtab('warmup')">
            🔥 Ramp-Up Warm-Up Generator
          </button>
          <button class="tool-subtab-btn ${this.selectedToolsTab === "rpe" ? "active" : ""}" onclick="app.setToolsSubtab('rpe')">
            📐 1RM &amp; RPE Matrix
          </button>
          <button class="tool-subtab-btn ${this.selectedToolsTab === "export" ? "active" : ""}" onclick="app.setToolsSubtab('export')">
            💾 Export / Import Data
          </button>
        </div>
      </div>

      <div id="toolSubtabContent" class="tool-subtab-content">
        <!-- Rendered based on selectedToolsTab -->
      </div>
    `;

    this.renderSelectedToolSubtab();
  }

  setToolsSubtab(tab) {
    this.selectedToolsTab = tab;
    this.renderToolsTab(document.getElementById("tabContent"));
  }

  renderSelectedToolSubtab() {
    const container = document.getElementById("toolSubtabContent");
    if (!container) return;

    if (this.selectedToolsTab === "plates") {
      const defaultWeight = 225;
      const res = FitnessTools.calculatePlates(defaultWeight, 45);
      container.innerHTML = `
        <div class="tool-panel">
          <h3>Olympic Barbell Plate Calculator</h3>
          <p>Calculates exact plates per side for standard Olympic bar (45 lbs).</p>
          <div class="plate-input-row">
            <label>Target Total Weight (lbs):</label>
            <input type="number" id="plateTargetInput" value="${defaultWeight}" step="2.5" min="45" max="1000"
              oninput="app.updatePlateCalcVisual()">
            <label>Bar Weight:</label>
            <select id="plateBarWeight" onchange="app.updatePlateCalcVisual()">
              <option value="45" selected>45 lbs (Standard Olympic)</option>
              <option value="35">35 lbs (Technique Bar)</option>
            </select>
          </div>
          <div id="plateVisualContainer">
            ${FitnessTools.renderBarbellVisual(res)}
          </div>
        </div>
      `;
    } else if (this.selectedToolsTab === "warmup") {
      const defaultWorking = 225;
      const warmupSets = FitnessTools.generateWarmUpSets(defaultWorking);
      container.innerHTML = `
        <div class="tool-panel">
          <h3>Evidence-Based Ramp-Up Warm-Up Generator</h3>
          <p>Scientific ramp-up sets potentiate the nervous system and warm up joint synovial fluid without accumulating premature metabolic fatigue.</p>
          <div class="plate-input-row">
            <label>Working Set Weight (lbs):</label>
            <input type="number" id="warmupTargetInput" value="${defaultWorking}" step="5" min="45" max="800"
              oninput="app.updateWarmupVisual()">
          </div>
          <div id="warmupSetsContainer">
            ${this.renderWarmupTable(warmupSets)}
          </div>
        </div>
      `;
    } else if (this.selectedToolsTab === "rpe") {
      container.innerHTML = `
        <div class="tool-panel">
          <h3>1RM &amp; RPE Autoregulation Reference Matrix</h3>
          <p>Estimates 1RM from any logged weight &amp; reps, and projects loads across RPE targets.</p>
          <div class="plate-input-row">
            <label>Test Weight (lbs):</label>
            <input type="number" id="rpeTestWeight" value="200" step="5" min="20" oninput="app.updateRpeMatrix()">
            <label>Reps Completed:</label>
            <input type="number" id="rpeTestReps" value="8" min="1" max="20" oninput="app.updateRpeMatrix()">
            <label>Perceived RPE:</label>
            <select id="rpeTestVal" onchange="app.updateRpeMatrix()">
              <option value="7">7 (3 reps in reserve)</option>
              <option value="7.5">7.5 (2-3 reps in reserve)</option>
              <option value="8" selected>8 (2 solid reps in reserve)</option>
              <option value="8.5">8.5 (1-2 reps in reserve)</option>
              <option value="9">9 (1 rep in reserve)</option>
              <option value="9.5">9.5 (Maybe 1 rep)</option>
              <option value="10">10 (Absolute max effort)</option>
            </select>
          </div>
          <div id="rpeMatrixContainer">
            ${this.renderRpeMatrixTable(200, 8, 8)}
          </div>
        </div>
      `;
    } else if (this.selectedToolsTab === "export") {
      container.innerHTML = `
        <div class="tool-panel">
          <h3>Data Export &amp; Backup</h3>
          <p>Your workout history and baselines are saved in local browser storage. You can export or import your data anytime.</p>
          <div class="export-actions">
            <button class="btn-custom-start" onclick="app.exportData()">📥 Export Data (JSON Download)</button>
            <div class="import-block">
              <label>Import Data (Select JSON file):</label>
              <input type="file" id="importFileInput" accept=".json" onchange="app.importData(event)">
            </div>
            <button class="btn-danger-reset" onclick="app.resetAllData()">⚠️ Reset to Default Research Program</button>
          </div>
        </div>
      `;
    }
  }

  updatePlateCalcVisual() {
    const target = parseFloat(document.getElementById("plateTargetInput").value) || 45;
    const bar = parseFloat(document.getElementById("plateBarWeight").value) || 45;
    const res = FitnessTools.calculatePlates(target, bar);
    const container = document.getElementById("plateVisualContainer");
    if (container) container.innerHTML = FitnessTools.renderBarbellVisual(res);
  }

  updateWarmupVisual() {
    const target = parseFloat(document.getElementById("warmupTargetInput").value) || 45;
    const sets = FitnessTools.generateWarmUpSets(target);
    const container = document.getElementById("warmupSetsContainer");
    if (container) container.innerHTML = this.renderWarmupTable(sets);
  }

  renderWarmupTable(sets) {
    return `
      <div class="warmup-table-wrapper">
        <table class="sets-table">
          <thead>
            <tr>
              <th>Ramp Set</th>
              <th>Weight</th>
              <th>Reps</th>
              <th>Rest</th>
              <th>Objective</th>
            </tr>
          </thead>
          <tbody>
            ${sets.map(s => `
              <tr>
                <td><strong>Set ${s.set}</strong></td>
                <td><strong class="text-emerald">${s.weight} lbs</strong></td>
                <td>${s.reps} reps</td>
                <td>${s.restSec}s</td>
                <td>${s.note}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  updateRpeMatrix() {
    const w = parseFloat(document.getElementById("rpeTestWeight").value) || 0;
    const r = parseInt(document.getElementById("rpeTestReps").value) || 0;
    const rpe = parseFloat(document.getElementById("rpeTestVal").value) || 8;
    const container = document.getElementById("rpeMatrixContainer");
    if (container) container.innerHTML = this.renderRpeMatrixTable(w, r, rpe);
  }

  renderRpeMatrixTable(w, r, rpe) {
    const e1rm = calculateE1RM(w, r, rpe);
    if (!e1rm) return "<p>Enter valid weight and reps.</p>";

    return `
      <div class="rpe-results-box">
        <h4>Estimated 1RM: <strong class="text-emerald">${e1rm} lbs</strong></h4>
        <p>Recommended working loads across different rep and RPE targets:</p>
        <table class="sets-table">
          <thead>
            <tr>
              <th>Target Reps</th>
              <th>RPE 7.0 (3 RIR)</th>
              <th>RPE 8.0 (2 RIR)</th>
              <th>RPE 8.5 (1-2 RIR)</th>
              <th>RPE 9.0 (1 RIR)</th>
            </tr>
          </thead>
          <tbody>
            ${[5, 6, 8, 10, 12, 15].map(rep => `
              <tr>
                <td><strong>${rep} Reps</strong></td>
                <td>${getOptimalWeight(e1rm, rep, 7.0)} lbs</td>
                <td><strong>${getOptimalWeight(e1rm, rep, 8.0)} lbs</strong></td>
                <td>${getOptimalWeight(e1rm, rep, 8.5)} lbs</td>
                <td>${getOptimalWeight(e1rm, rep, 9.0)} lbs</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  exportData() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(this.state, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `fitness_program_backup_${new Date().toISOString().split("T")[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    this.showToast("Data exported successfully!");
  }

  importData(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        this.state = parsed;
        this.saveState();
        this.renderApp();
        this.showToast("Data imported successfully!", "success");
      } catch (err) {
        alert("Invalid JSON file.");
      }
    };
    reader.readAsText(file);
  }

  resetAllData() {
    if (confirm("Reset all logs and baselines to the default science program?")) {
      this.state = this.getDefaultState();
      this.saveState();
      this.renderApp();
      this.showToast("Program reset to default.", "info");
    }
  }

  // ==========================================
  // EXERCISE MODAL (ANATOMY & BIOMECHANICAL FORM)
  // ==========================================
  openExerciseModal(exerciseId, subKey = null) {
    const exDef = EXERCISE_DATABASE[exerciseId];
    if (!exDef) return;

    this.selectedExerciseForModal = exerciseId;
    const modal = document.getElementById("exerciseModal");
    const windowEl = modal.querySelector(".modal-window");

    const anatomySvg = AnatomyVisualizer.renderAnatomyDiagram(exDef.primaryMuscles, exDef.secondaryMuscles);
    const biomechSvg = AnatomyVisualizer.renderExerciseGraphic(exDef.graphicType);
    const subs = FitnessTools.getSubstitutions(exerciseId);

    windowEl.innerHTML = `
      <div class="modal-header">
        <div class="modal-title-group">
          <span class="modal-pattern-tag">${exDef.pattern} • ${exDef.category.toUpperCase()}</span>
          <h2>${exDef.name}</h2>
        </div>
        <button class="modal-close-btn">&times;</button>
      </div>

      <div class="modal-body">
        <div class="modal-visuals-row">
          <!-- Anatomical Muscle Highlight -->
          <div class="visual-col">
            <h4 class="visual-col-heading">Muscles Targeted</h4>
            ${anatomySvg}
          </div>

          <!-- Biomechanical Form Graphic -->
          <div class="visual-col">
            <h4 class="visual-col-heading">Biomechanical Execution</h4>
            ${biomechSvg}
            <div class="tempo-guideline">
              <strong>Recommended Tempo:</strong> ${exDef.tempo} (3s eccentric stretch)
            </div>
          </div>
        </div>

        <!-- Evidence-Based Cues -->
        <div class="modal-cues-section">
          <h4>Research-Backed Coaching Cues</h4>
          <ul class="cues-list">
            ${exDef.cues.map(c => `<li>${c}</li>`).join("")}
          </ul>
        </div>

        <!-- Alternative Substitutions -->
        ${subs.length > 0 ? `
          <div class="modal-subs-section">
            <h4>Biomechanically Equivalent Substitutions</h4>
            <p class="subs-help-text" style="font-size: 12px; color: #94a3b8; margin-bottom: 10px;">
              ${subKey ? "Tap an alternative below to swap this movement in today's workout:" : "Evidence-based alternatives matching this movement pattern:"}
            </p>
            <div class="subs-buttons-list">
              ${subs.map(s => `
                ${subKey ? `
                  <button class="btn-sub-exercise" onclick="app.applySubstitution('${subKey}', '${s.id}')">
                    🔁 Swap to ${s.name} for Today
                  </button>
                ` : `
                  <button class="btn-sub-exercise" onclick="app.openExerciseModal('${s.id}')">
                    � View ${s.name}
                  </button>
                `}
              `).join("")}
            </div>
          </div>
        ` : ""}
      </div>
    `;

    modal.classList.remove("hidden");
  }

  applySubstitution(subKey, newExerciseId) {
    if (!this.state.substitutions) this.state.substitutions = {};
    this.state.substitutions[subKey] = newExerciseId;
    this.saveState();
    this.closeModal();
    const newEx = EXERCISE_DATABASE[newExerciseId];
    this.showToast(`Swapped to ${newEx ? newEx.name : newExerciseId}! Workout updated.`, "success");
    this.renderCurrentTabContent();
  }

  resetSubstitution(subKey) {
    if (this.state.substitutions && this.state.substitutions[subKey]) {
      delete this.state.substitutions[subKey];
      this.saveState();
      this.showToast("Reset to original prescribed exercise.", "info");
      this.renderCurrentTabContent();
    }
  }

  closeModal() {
    const modal = document.getElementById("exerciseModal");
    if (modal) modal.classList.add("hidden");
  }

  // ==========================================
  // FLOATING REST TIMER DOCK
  // ==========================================
  updateTimerDock(timer) {
    const dock = document.getElementById("timerDock");
    if (!dock) return;

    if (!timer || timer.status === "stopped") {
      dock.classList.add("hidden");
      return;
    }

    dock.classList.remove("hidden");

    let timerContent = "";
    if (timer.type === "rest") {
      const pct = Math.max(0, Math.min(100, ((timer.totalSeconds - timer.remaining) / timer.totalSeconds) * 100));
      const radius = 18;
      const circumference = 2 * Math.PI * radius;
      const dashOffset = circumference - (pct / 100) * circumference;
      const isMin = !!this.state.dockMinimized;

      dock.classList.toggle("dock-minimized-pill", isMin);

      timerContent = `
        <div class="dock-top-edge-bar"><div class="dock-top-edge-fill" style="width: ${pct}%"></div></div>
        <div class="dock-info">
          <div class="timer-ring-wrapper" onclick="app.toggleDockMinimize()" title="Tap ring to minimize/expand dock">
            <svg class="timer-ring-svg" width="44" height="44" viewBox="0 0 44 44">
              <circle class="timer-ring-bg" cx="22" cy="22" r="${radius}" fill="none" stroke="#1e293b" stroke-width="4" />
              <circle class="timer-ring-fg" cx="22" cy="22" r="${radius}" fill="none" stroke="#10b981" stroke-width="4"
                stroke-dasharray="${circumference.toFixed(1)}" stroke-dashoffset="${dashOffset.toFixed(1)}" stroke-linecap="round"
                transform="rotate(-90 22 22)" />
            </svg>
            <span class="timer-ring-center">⏱️</span>
          </div>
          <div class="dock-labels">
            ${!isMin ? `<span class="dock-title">Rest: ${timer.exerciseName || "Between Sets"}</span>` : ""}
            <span class="dock-time">${timerManager.formatTime(timer.remaining)}</span>
          </div>
        </div>
        ${!isMin ? `
          <div class="dock-progress-bar">
            <div class="dock-progress-fill" style="width: ${pct}%"></div>
          </div>
        ` : ""}
        <div class="dock-controls">
          <button class="btn-dock-action" onclick="timerManager.addTime(30)">+30s</button>
          ${!isMin ? `<button class="btn-dock-action" onclick="timerManager.pauseResumeTimer()">${timer.status === "running" ? "Pause" : "Resume"}</button>` : ""}
          <button class="btn-dock-action" onclick="app.toggleDockMinimize()" title="${isMin ? "Expand Timer" : "Minimize to Compact Pill"}">${isMin ? "⤢" : "—"}</button>
          <button class="btn-dock-dismiss" onclick="timerManager.stopTimer()">✕</button>
        </div>
      `;
    } else if (timer.type === "emom") {
      timerContent = `
        <div class="dock-info">
          <span class="dock-icon">⚡</span>
          <div class="dock-labels">
            <span class="dock-title">${timer.title} (Minute ${timer.currentMinute} / ${timer.totalMinutes})</span>
            <span class="dock-time">${timerManager.formatTime(timer.remainingInMinute)}</span>
          </div>
        </div>
        <div class="dock-controls">
          <button class="btn-dock-dismiss" onclick="timerManager.stopTimer()">✕ Stop</button>
        </div>
      `;
    } else if (timer.type === "tabata") {
      const isWork = timer.phase === "work";
      timerContent = `
        <div class="dock-info ${isWork ? "dock-tabata-work" : "dock-tabata-rest"}">
          <span class="dock-icon">${isWork ? "🔥" : "💤"}</span>
          <div class="dock-labels">
            <span class="dock-title">${isWork ? "WORK" : "REST"} (Round ${timer.currentRound} / ${timer.totalRounds})</span>
            <span class="dock-time">${timer.phaseRemaining}s</span>
          </div>
        </div>
        <div class="dock-controls">
          <button class="btn-dock-dismiss" onclick="timerManager.stopTimer()">✕ Stop</button>
        </div>
      `;
    } else if (timer.type === "amrap") {
      timerContent = `
        <div class="dock-info">
          <span class="dock-icon">🔄</span>
          <div class="dock-labels">
            <span class="dock-title">${timer.title} - Rounds: ${timer.roundsCompleted}</span>
            <span class="dock-time">${timerManager.formatTime(timer.remaining)}</span>
          </div>
        </div>
        <div class="dock-controls">
          <button class="btn-dock-action btn-add-round" onclick="timerManager.incrementAMRAPRound()">+1 Round</button>
          <button class="btn-dock-dismiss" onclick="timerManager.stopTimer()">✕ Stop</button>
        </div>
      `;
    }

    dock.innerHTML = timerContent;
  }
}

// Instantiate global app
let app;
window.addEventListener("DOMContentLoaded", () => {
  app = new FitnessApp();
});
