// Metrics, Analytics & Progress Visualization Engine
// Uses native high-DPI HTML5 Canvas rendering for 100% offline reliability

const MUSCLE_TO_CATEGORY_MAP = {
  // Back
  "lats": "lats",
  "teres_major": "lats",
  "rhomboids": "lats",
  "mid_traps": "lats",
  "upper_traps": "lats",
  "lower_traps": "lats",
  "erectors": "lats",
  "traps": "lats",

  // Shoulders
  "lateral_delts": "lateral_delts",
  "front_delts": "lateral_delts",
  "rear_delts": "lateral_delts",
  "shoulders": "lateral_delts",
  "external_rotators": "lateral_delts",
  "rotator_cuff": "lateral_delts",

  // Quads
  "quads": "quads",
  "rectus_femoris": "quads",

  // Hamstrings
  "hamstrings": "hamstrings",

  // Glutes & Hips
  "glutes": "glutes",
  "adductors": "glutes",
  "hips": "glutes",

  // Calves - Accurately maps gastrocnemius & soleus
  "calves": "calves",
  "gastrocnemius": "calves",
  "soleus": "calves",
  "tibialis": "calves",

  // Chest
  "chest": "chest",

  // Arms
  "biceps": "biceps",
  "triceps": "biceps",
  "forearms": "biceps",

  // Core
  "abs": "core",
  "obliques": "core",
  "core": "core"
};

const MetricsEngine = {
  // Aggregate stats from workout logs, properly separated into Weekly vs Lifetime
  calculateSummary(logs = [], targetWeek = 1) {
    let totalWorkouts = logs.length;
    let lifetimeTonnage = 0;
    let lifetimeSets = 0;
    let lifetimeReps = 0;

    let weeklyWorkouts = 0;
    let weeklyTonnage = 0;
    let weeklySets = 0;
    let weeklyReps = 0;

    const weeklyMuscleSets = {
      lats: 0,
      lateral_delts: 0,
      quads: 0,
      hamstrings: 0,
      glutes: 0,
      calves: 0,
      chest: 0,
      biceps: 0
    };

    const lift1RMHistory = {}; // e.g. { 'belt-squat': [ { date, e1rm, weight, reps } ] }

    logs.forEach(log => {
      const dateStr = log.date || new Date().toISOString().split("T")[0];
      const isTargetWeek = (log.week === targetWeek || (log.week == null && targetWeek === 1));

      if (isTargetWeek) {
        weeklyWorkouts++;
      }

      if (log.exercises && Array.isArray(log.exercises)) {
        log.exercises.forEach(exLog => {
          const exDef = EXERCISE_DATABASE[exLog.exerciseId];
          const primaryList = exDef ? exDef.primaryMuscles : [];

          // Determine distinct target category buckets for this exercise
          const affectedCategories = new Set();
          primaryList.forEach(m => {
            const cat = MUSCLE_TO_CATEGORY_MAP[m];
            if (cat) affectedCategories.add(cat);
          });

          if (exLog.sets && Array.isArray(exLog.sets)) {
            let maxE1rmInSession = 0;
            let maxWeightInSession = 0;
            let repsAtMaxWeight = 0;
            let rpeAtMaxWeight = 8;

            exLog.sets.forEach(set => {
              if (set.completed) {
                lifetimeSets++;
                const w = parseFloat(set.weight) || 0;
                const r = parseInt(set.reps) || 0;
                const rpe = parseFloat(set.rpe) || 8;
                const load = w * r;

                lifetimeTonnage += load;
                lifetimeReps += r;

                if (isTargetWeek) {
                  weeklySets++;
                  weeklyTonnage += load;
                  weeklyReps += r;

                  // Add 1 set to each affected category for this exercise
                  affectedCategories.forEach(cat => {
                    weeklyMuscleSets[cat] = (weeklyMuscleSets[cat] || 0) + 1;
                  });
                }

                if (w > maxWeightInSession || (w === maxWeightInSession && r > repsAtMaxWeight)) {
                  maxWeightInSession = w;
                  repsAtMaxWeight = r;
                  rpeAtMaxWeight = rpe;
                }

                // E1RM
                const e1rm = calculateE1RM(w, r, rpe);
                if (e1rm > maxE1rmInSession) {
                  maxE1rmInSession = e1rm;
                }
              }
            });

            if (maxE1rmInSession > 0 || maxWeightInSession > 0) {
              if (!lift1RMHistory[exLog.exerciseId]) {
                lift1RMHistory[exLog.exerciseId] = [];
              }
              lift1RMHistory[exLog.exerciseId].push({
                date: dateStr,
                e1rm: maxE1rmInSession,
                topWeight: maxWeightInSession,
                topReps: repsAtMaxWeight,
                topRpe: rpeAtMaxWeight,
                week: log.week || 1
              });
            }
          }
        });
      }
    });

    return {
      totalWorkouts,
      lifetimeTonnage: Math.round(lifetimeTonnage),
      lifetimeSets,
      lifetimeReps,
      weeklyWorkouts,
      weeklyTonnage: Math.round(weeklyTonnage),
      weeklySets,
      weeklyReps,
      weeklyMuscleSets,
      targetWeek,
      lift1RMHistory
    };
  },

  // Draw 1RM or Top-Set Working Weight Strength Line Chart on Canvas
  drawStrengthChart(canvas, historyData = [], liftName = "Exercise Strength", metricMode = "e1rm") {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const width = rect.width || 480;
    const height = rect.height || 220;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(0, 0, width, height);

    const isTopWeight = metricMode === "topWeight";
    const metricLabel = isTopWeight ? "Top-Set Working Weight" : "Estimated 1RM";
    const lineColor = isTopWeight ? "#38bdf8" : "#10b981";
    const gradStart = isTopWeight ? "rgba(56, 189, 248, 0.35)" : "rgba(16, 185, 129, 0.35)";
    const gradEnd = isTopWeight ? "rgba(56, 189, 248, 0.0)" : "rgba(16, 185, 129, 0.0)";

    if (!historyData || historyData.length < 1) {
      ctx.fillStyle = "#94a3b8";
      ctx.font = "13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto";
      ctx.textAlign = "center";
      ctx.fillText(`Log sessions of ${liftName} to view ${metricLabel} trend`, width / 2, height / 2);
      return;
    }

    const padding = { top: 30, right: 30, bottom: 40, left: 50 };
    const chartW = width - padding.left - padding.right;
    const chartH = height - padding.top - padding.bottom;

    const values = historyData.map(d => isTopWeight ? (d.topWeight || d.e1rm || 0) : (d.e1rm || 0));
    let minVal = Math.floor(Math.min(...values) * 0.95);
    let maxVal = Math.ceil(Math.max(...values) * 1.05);
    if (minVal === maxVal) {
      minVal = Math.max(0, minVal - 10);
      maxVal += 10;
    }

    // Grid lines & labels
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 1;
    ctx.fillStyle = "#64748b";
    ctx.font = "10px sans-serif";
    ctx.textAlign = "right";

    const gridSteps = 4;
    for (let i = 0; i <= gridSteps; i++) {
      const y = padding.top + (chartH / gridSteps) * i;
      const val = Math.round(maxVal - ((maxVal - minVal) / gridSteps) * i);
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(width - padding.right, y);
      ctx.stroke();
      ctx.fillText(`${val} lbs`, padding.left - 8, y + 3);
    }

    if (historyData.length === 1) {
      const singleVal = values[0];
      const pX = padding.left + chartW / 2;
      const pY = padding.top + chartH / 2;
      ctx.beginPath();
      ctx.arc(pX, pY, 6, 0, Math.PI * 2);
      ctx.fillStyle = lineColor;
      ctx.fill();
      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${singleVal} lbs (${metricLabel})`, pX, pY - 12);
      ctx.fillText(historyData[0].date, pX, height - 15);
      return;
    }

    // Line & Gradient Fill
    const points = historyData.map((d, idx) => {
      const v = values[idx];
      const x = padding.left + (chartW / (historyData.length - 1)) * idx;
      const y = padding.top + chartH - ((v - minVal) / (maxVal - minVal)) * chartH;
      return { x, y, val: v, date: d.date, reps: d.topReps };
    });

    // Area gradient
    const gradient = ctx.createLinearGradient(0, padding.top, 0, height - padding.bottom);
    gradient.addColorStop(0, gradStart);
    gradient.addColorStop(1, gradEnd);

    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    points.forEach(p => ctx.lineTo(p.x, p.y));
    ctx.lineTo(points[points.length - 1].x, height - padding.bottom);
    ctx.lineTo(points[0].x, height - padding.bottom);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    // Line
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    points.forEach(p => ctx.lineTo(p.x, p.y));
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Data dots & text
    points.forEach((p) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = isTopWeight ? "#10b981" : "#38bdf8";
      ctx.fill();
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Show value above dot
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "bold 9px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${p.val}`, p.x, p.y - 8);

      // Show date at bottom
      ctx.fillStyle = "#94a3b8";
      ctx.font = "9px sans-serif";
      ctx.textAlign = "center";
      const shortDate = p.date.substring(5);
      ctx.fillText(shortDate, p.x, height - 15);
    });

    // Title
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`${liftName} — ${metricLabel}`, padding.left, 20);
  },

  // Compute Calendar & Rolling Streak Data from workoutHistory
  calculateCalendarAndStreak(logs = []) {
    const completedDatesMap = {};
    logs.forEach(log => {
      const d = log.date || new Date().toISOString().split("T")[0];
      if (!completedDatesMap[d]) {
        completedDatesMap[d] = { count: 0, workouts: [], sets: 0 };
      }
      completedDatesMap[d].count++;
      completedDatesMap[d].workouts.push(log.name || `Day ${log.day || 1}`);
      if (log.exercises) {
        log.exercises.forEach(ex => {
          if (ex.sets) {
            completedDatesMap[d].sets += ex.sets.filter(s => s.completed).length;
          }
        });
      }
    });

    const allDatesSorted = Object.keys(completedDatesMap).sort();
    // Build a 28-day calendar window anchored to today (or most recent log date if in sample mode)
    const todayStr = new Date().toISOString().split("T")[0];
    const anchorDate = new Date();
    const recent28Days = [];
    for (let i = 27; i >= 0; i--) {
      const dt = new Date(anchorDate);
      dt.setDate(dt.getDate() - i);
      const iso = dt.toISOString().split("T")[0];
      const monthDay = iso.substring(5); // MM-DD
      const weekday = dt.toLocaleDateString("en-US", { weekday: "short" });
      recent28Days.push({
        dateStr: iso,
        monthDay,
        weekday,
        isToday: iso === todayStr,
        completed: !!completedDatesMap[iso],
        info: completedDatesMap[iso] || null
      });
    }

    return {
      completedDatesMap,
      allDatesSorted,
      totalCompletedDays: allDatesSorted.length,
      recent28Days
    };
  },

  // Draw Muscle Volume vs Scientific Target (10-20 Sets/Week)
  drawMuscleVolumeChart(canvas, weeklyMuscleSets = {}, targetWeek = 1) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const width = rect.width || 480;
    const height = rect.height || 260;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(0, 0, width, height);

    // Target muscle priorities (Back, Delts, Quads, Hamstrings, Glutes, Calves)
    const targetGroups = [
      { key: "lats", label: "Back (Lats/Rows)", targetMin: 14, targetMax: 20 },
      { key: "lateral_delts", label: "Shoulders (Delts)", targetMin: 14, targetMax: 20 },
      { key: "quads", label: "Legs (Quads)", targetMin: 12, targetMax: 18 },
      { key: "hamstrings", label: "Legs (Hamstrings)", targetMin: 10, targetMax: 16 },
      { key: "glutes", label: "Glutes & Hips", targetMin: 10, targetMax: 16 },
      { key: "calves", label: "Calves", targetMin: 10, targetMax: 16 },
      { key: "chest", label: "Chest (Maint)", targetMin: 8, targetMax: 12 },
      { key: "biceps", label: "Arms (Biceps/Tri)", targetMin: 8, targetMax: 12 }
    ];

    const leftPad = width < 400 ? 105 : 130;
    const padding = { top: 35, right: 25, bottom: 25, left: leftPad };
    const chartW = width - padding.left - padding.right;
    const barHeight = 16;
    const barGap = 10;
    const maxSetsScale = 22;

    // Header
    ctx.fillStyle = "#f8fafc";
    ctx.font = width < 400 ? "bold 11px sans-serif" : "bold 12px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`Week ${targetWeek} Muscle Sets vs Science Target (10-20 Sets)`, 14, 20);

    targetGroups.forEach((g, i) => {
      const y = padding.top + i * (barHeight + barGap);
      const currentSets = weeklyMuscleSets[g.key] || 0;

      // Label
      const isPriority = (g.key === "lats" || g.key === "lateral_delts" || g.key === "quads" || g.key === "calves");
      ctx.fillStyle = isPriority ? "#38bdf8" : "#94a3b8";
      ctx.font = isPriority 
        ? (width < 400 ? "bold 10px sans-serif" : "bold 11px sans-serif") 
        : (width < 400 ? "9px sans-serif" : "11px sans-serif");
      ctx.textAlign = "right";
      ctx.fillText(g.label, padding.left - 8, y + 12);

      // Background track
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.roundRect(padding.left, y, chartW, barHeight, 4);
      ctx.fill();

      // Optimal zone highlight (targetMin to targetMax)
      const optX = padding.left + (g.targetMin / maxSetsScale) * chartW;
      const optW = ((g.targetMax - g.targetMin) / maxSetsScale) * chartW;
      ctx.fillStyle = "rgba(16, 185, 129, 0.15)";
      ctx.fillRect(optX, y, optW, barHeight);

      // Current sets fill bar
      const fillW = Math.min(chartW, (currentSets / maxSetsScale) * chartW);
      if (fillW > 0) {
        ctx.fillStyle = currentSets >= g.targetMin ? "#10b981" : (currentSets >= 6 ? "#38bdf8" : "#f59e0b");
        ctx.beginPath();
        ctx.roundRect(padding.left, y, fillW, barHeight, 4);
        ctx.fill();
      }

      // Value text
      ctx.fillStyle = "#f8fafc";
      ctx.font = "10px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`${currentSets} sets`, padding.left + fillW + 6, y + 12);
    });
  }
};
