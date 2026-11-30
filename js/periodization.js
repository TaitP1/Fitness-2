// Scientific Periodization Engine & RPE Autoregulation
// Based on Schoenfeld (2016, 2019), Helms (2018), Israetel (RP Hypertrophy Guidelines), and Zourdos (RPE/RIR)

const USER_PROFILE = {
  age: 31,
  gender: "male",
  heightInches: 72, // 6ft
  weightLbs: 180,
  experience: "intermediate",
  daysPerWeek: 4,
  goals: {
    phase1: "Hypertrophy (Back, Shoulders, Legs) - Current to Feb",
    phase2: "Functional Fitness (Athleticism, Power, Conditioning) - March to May"
  }
};

// Helms/Tuchscherer RPE-to-Percentage conversion matrix (% of 1RM)
const RPE_TABLE = {
  10: { 1: 1.00, 2: 0.955, 3: 0.922, 4: 0.892, 5: 0.863, 6: 0.837, 7: 0.811, 8: 0.786, 9: 0.762, 10: 0.739, 12: 0.694, 15: 0.635 },
  9.5: { 1: 0.978, 2: 0.939, 3: 0.907, 4: 0.878, 5: 0.850, 6: 0.824, 7: 0.799, 8: 0.774, 9: 0.751, 10: 0.728, 12: 0.683, 15: 0.625 },
  9: { 1: 0.955, 2: 0.922, 3: 0.892, 4: 0.863, 5: 0.837, 6: 0.811, 7: 0.786, 8: 0.762, 9: 0.739, 10: 0.717, 12: 0.672, 15: 0.615 },
  8.5: { 1: 0.939, 2: 0.907, 3: 0.878, 4: 0.850, 5: 0.824, 6: 0.799, 7: 0.774, 8: 0.751, 9: 0.728, 10: 0.706, 12: 0.661, 15: 0.605 },
  8: { 1: 0.922, 2: 0.892, 3: 0.863, 4: 0.837, 5: 0.811, 6: 0.786, 7: 0.762, 8: 0.739, 9: 0.717, 10: 0.695, 12: 0.650, 15: 0.595 },
  7.5: { 1: 0.907, 2: 0.878, 3: 0.850, 4: 0.824, 5: 0.799, 6: 0.774, 7: 0.751, 8: 0.728, 9: 0.706, 10: 0.684, 12: 0.639, 15: 0.585 },
  7: { 1: 0.892, 2: 0.863, 3: 0.837, 4: 0.811, 5: 0.786, 6: 0.762, 7: 0.739, 8: 0.717, 9: 0.695, 10: 0.673, 12: 0.628, 15: 0.575 },
  6.5: { 1: 0.878, 2: 0.850, 3: 0.824, 4: 0.799, 5: 0.774, 6: 0.751, 7: 0.728, 8: 0.706, 9: 0.684, 10: 0.662, 12: 0.617, 15: 0.565 },
  6: { 1: 0.863, 2: 0.837, 3: 0.811, 4: 0.786, 5: 0.762, 6: 0.739, 7: 0.717, 8: 0.695, 9: 0.673, 10: 0.651, 12: 0.606, 15: 0.555 }
};

// Calculate Estimated 1RM (E1RM) from logged weight, completed reps, and perceived RPE
function calculateE1RM(weight, reps, rpe) {
  if (!weight || weight <= 0 || !reps || reps <= 0) return 0;
  const safeRpe = Math.min(10, Math.max(6, rpe || 8));
  // Reps in Reserve (RIR) = 10 - RPE
  const rir = Math.max(0, 10 - safeRpe);
  const effectiveReps = reps + rir;
  
  // Brzycki formula combined with Wathan average for high accuracy
  // Brzycki: weight * (36 / (37 - reps))
  if (effectiveReps >= 37) return Math.round(weight * 2.0);
  const brzycki = weight * (36 / (37 - effectiveReps));
  const wathan = (100 * weight) / (48.8 + (53.8 * Math.exp(-0.075 * effectiveReps)));
  const avg1RM = (brzycki + wathan) / 2;
  return Math.round(avg1RM * 10) / 10;
}

// Calculate recommended target weight for a given E1RM, target reps, and target RPE
function getOptimalWeight(e1rm, targetReps, targetRPE) {
  if (!e1rm || e1rm <= 0) return 0;
  const closestRpe = Math.min(10, Math.max(6, Math.round(targetRPE * 2) / 2));
  const rpeRow = RPE_TABLE[closestRpe] || RPE_TABLE[8];
  
  // Find percentage based on target reps
  let pct = 0.70;
  if (rpeRow[targetReps]) {
    pct = rpeRow[targetReps];
  } else {
    // Interpolate
    const keys = Object.keys(rpeRow).map(Number).sort((a,b) => a-b);
    if (targetReps <= keys[0]) pct = rpeRow[keys[0]];
    else if (targetReps >= keys[keys.length - 1]) pct = rpeRow[keys[keys.length - 1]];
    else {
      let lower = keys[0], upper = keys[keys.length - 1];
      for (let i = 0; i < keys.length - 1; i++) {
        if (keys[i] <= targetReps && keys[i+1] >= targetReps) {
          lower = keys[i];
          upper = keys[i+1];
          break;
        }
      }
      const ratio = (targetReps - lower) / (upper - lower);
      pct = rpeRow[lower] + ratio * (rpeRow[upper] - rpeRow[lower]);
    }
  }
  
  // Calculate raw target and round to nearest standard 2.5 or 5 lb increment
  const rawTarget = e1rm * pct;
  const rounded = Math.round(rawTarget / 2.5) * 2.5;
  return Math.max(5, rounded);
}

// Calculate intelligent progressive overload recommendation for the next week based on logged RPE
function getNextWeekProgression(loggedWeight, loggedReps, loggedRPE, targetReps, targetRPE, exerciseId) {
  if (!loggedWeight || loggedWeight <= 0) return null;

  const exDef = (typeof EXERCISE_DATABASE !== "undefined") ? EXERCISE_DATABASE[exerciseId] : null;
  const isHeavyCompound = exDef ? (exDef.pattern === "Squat" || exDef.pattern === "Hinge" || exDef.id === "belt-squat" || exDef.id === "trap-bar-deadlift" || exDef.id === "barbell-row") : true;

  const rpeVal = parseFloat(loggedRPE) || 8;
  const targetRpeVal = parseFloat(targetRPE) || 8;
  const repsVal = parseInt(loggedReps) || targetReps;

  const rpeDiff = targetRpeVal - rpeVal; // > 0 means easier than expected
  const repsDiff = repsVal - targetReps;

  let incrementLbs = 0;
  let status = "progress"; // "progress", "hold", "deload"
  let advice = "";

  if (rpeDiff >= 1.5 || repsDiff >= 2) {
    // Moved with exceptional speed / reserve
    incrementLbs = isHeavyCompound ? 10 : 5;
    advice = `Exceptional drive! Logged RPE ${rpeVal} was well under target ${targetRpeVal}. Suggest +${incrementLbs} lbs next week (${loggedWeight + incrementLbs} lbs).`;
  } else if (rpeDiff >= 0.5 || repsDiff >= 1) {
    // Solid clean set with reps in reserve
    incrementLbs = isHeavyCompound ? 5 : 2.5;
    advice = `Clean reserve. Logged RPE ${rpeVal} vs target ${targetRpeVal}. Suggest standard progressive overload of +${incrementLbs} lbs (${loggedWeight + incrementLbs} lbs).`;
  } else if (Math.abs(rpeDiff) < 0.5 && repsDiff >= 0) {
    // Exactly on prescription
    incrementLbs = isHeavyCompound ? 5 : 2.5;
    advice = `Hit target effort (RPE ${rpeVal}). Ready for standard +${incrementLbs} lbs progression next week (${loggedWeight + incrementLbs} lbs).`;
  } else if (rpeVal <= targetRpeVal + 0.5) {
    // Hard effort, near limit
    incrementLbs = 0;
    status = "hold";
    advice = `Challenging set (RPE ${rpeVal}). Maintain ${loggedWeight} lbs next week and aim for cleaner cadence before increasing load.`;
  } else {
    // Exceeded RPE target (grinder)
    incrementLbs = -Math.round((loggedWeight * 0.05) / 2.5) * 2.5;
    status = "deload";
    advice = `Overshot target (RPE ${rpeVal}). Back off by 5% (${loggedWeight + incrementLbs} lbs) or add 30s rest to ensure clean technique.`;
  }

  const nextWeight = Math.max(5, loggedWeight + incrementLbs);
  return {
    currentWeight: loggedWeight,
    nextWeight,
    incrementLbs,
    status,
    advice
  };
}

// Parse rep range string (e.g., "8-10", "12-15", "6-8", "8 each") into min/max numbers
function parseRepRange(repsStr) {
  const str = String(repsStr || "8").trim();
  const rangeMatch = str.match(/(\d+)\s*-\s*(\d+)/);
  if (rangeMatch) {
    const minReps = parseInt(rangeMatch[1], 10);
    const maxReps = parseInt(rangeMatch[2], 10);
    return { minReps, maxReps, defaultReps: minReps };
  }
  const singleMatch = str.match(/(\d+)/);
  if (singleMatch) {
    const val = parseInt(singleMatch[1], 10);
    return { minReps: val, maxReps: val, defaultReps: val };
  }
  return { minReps: 8, maxReps: 10, defaultReps: 8 };
}

// Determine whether an exercise gets +5 lbs (lower/compound) or +2.5 lbs (upper/isolation)
function isLowerOrCompoundMovement(exerciseId) {
  const exDef = (typeof EXERCISE_DATABASE !== "undefined") ? EXERCISE_DATABASE[exerciseId] : null;
  if (!exDef) return false;
  if (exDef.focus === "legs") return true;
  if (exDef.pattern === "Squat" || exDef.pattern === "Hinge" || exDef.pattern === "Hinge/Squat Hybrid") return true;
  const heavyCompounds = [
    "belt-squat",
    "romanian-deadlift",
    "trap-bar-deadlift",
    "front-squat",
    "barbell-row",
    "chest-supported-tbar-row",
    "lat-pulldown",
    "pull-ups",
    "goblet-squat",
    "bulgarian-split-squat"
  ];
  return heavyCompounds.includes(exerciseId);
}

// Calculate today's Optimal Target from most recent logged session or baseline
function calculateSessionTargetFromHistory(lastLog, exItem, exerciseId, baselineData) {
  const { minReps, maxReps } = parseRepRange(exItem.reps);
  const targetRpe = parseFloat(exItem.targetRPE) || 8.0;
  const bump = isLowerOrCompoundMovement(exerciseId) ? 5 : 2.5;

  if (lastLog && lastLog.weight > 0) {
    const lastW = parseFloat(lastLog.weight);
    const lastR = parseInt(lastLog.reps) || minReps;
    const lastRpe = parseFloat(lastLog.rpe) || targetRpe;
    const e1rm = calculateE1RM(lastW, lastR, lastRpe);

    // Rule: If user hit top of prescribed rep range at or below target RPE last time, bump weight by +2.5 or +5 lbs
    if (lastR >= maxReps && lastRpe <= targetRpe) {
      const nextW = Math.round((lastW + bump) * 10) / 10;
      return {
        targetWeight: nextW,
        targetReps: minReps,
        e1rm,
        bumpLbs: bump,
        status: "bump",
        reason: `Hit top of rep range (${lastR} reps @ RPE ${lastRpe}) last session → +${bump} lbs bump!`
      };
    } else if (lastRpe > targetRpe + 1.0) {
      const resetW = Math.max(5, Math.round((lastW * 0.95) / 2.5) * 2.5);
      return {
        targetWeight: resetW,
        targetReps: minReps,
        e1rm,
        bumpLbs: resetW - lastW,
        status: "reset",
        reason: `Last session RPE ${lastRpe} overshot target → -5% technical reset`
      };
    } else {
      // Otherwise keep previous weight and aim for +1 rep
      const nextR = Math.min(maxReps + 1, lastR + 1);
      return {
        targetWeight: lastW,
        targetReps: nextR,
        e1rm,
        bumpLbs: 0,
        status: "rep_up",
        reason: `Keep ${lastW} lbs & aim for ${nextR} reps (+1 rep progression target)`
      };
    }
  }

  if (baselineData && baselineData.e1rm > 0) {
    const optW = getOptimalWeight(baselineData.e1rm, minReps, targetRpe);
    return {
      targetWeight: optW,
      targetReps: minReps,
      e1rm: baselineData.e1rm,
      bumpLbs: 0,
      status: "baseline",
      reason: `Calculated from baseline E1RM (${baselineData.e1rm} lbs)`
    };
  }

  return {
    targetWeight: "",
    targetReps: minReps,
    e1rm: 0,
    bumpLbs: 0,
    status: "uncalibrated",
    reason: "No prior log found — log working weight & RPE today to set baseline"
  };
}

// Travel / Busy-Week Mode: 2-Day Full-Body / Hotel-Gym (Dumbbell & Bodyweight) Fallback Routine (35-45 Mins)
const TRAVEL_BUSY_WORKOUTS = [
  {
    day: 1,
    name: "Travel Day 1: Full-Body A (Hotel/DB Squat, Pull & Delts)",
    focus: "Quads, Lats, Lateral Delts & Core (35-45 Min Express)",
    warmup: [
      { name: "World's Greatest Stretch & Thoracic Openers", prescription: "5 reps/side", note: "Full-body mobility in 90 seconds" },
      { name: "Scapular Push-Ups & Arm Circles", prescription: "15 reps", note: "Shoulder girdle activation" },
      { name: "Bodyweight Squat Prying Hold", prescription: "45 sec", note: "Hip and ankle opener" }
    ],
    exercises: [
      { exerciseId: "goblet-squat", sets: 3, reps: "10-12", targetRPE: 8.0, rest: 60, supersetGroup: "A1", note: "Dumbbell or Kettlebell Goblet Squat; 3s negative." },
      { exerciseId: "pull-ups", sets: 3, reps: "8-10", targetRPE: 8.0, rest: 60, supersetGroup: "A2", note: "Pair with Goblet Squat (or swap to Single-Arm DB Row)." },
      { exerciseId: "bulgarian-split-squat", sets: 3, reps: "10 each", targetRPE: 8.5, rest: 60, supersetGroup: "B1", note: "High quad & glute stimulus with moderate hotel dumbbells." },
      { exerciseId: "seated-dumbbell-press", sets: 3, reps: "10-12", targetRPE: 8.5, rest: 60, supersetGroup: "B2", note: "Full ROM down to shoulders." },
      { exerciseId: "dumbbell-lateral-raise", sets: 3, reps: "15", targetRPE: 9.0, rest: 45, supersetGroup: "C1", note: "Strict lateral delt caps; short rest." },
      { exerciseId: "standing-calf-raise", sets: 3, reps: "15-20", targetRPE: 9.0, rest: 45, supersetGroup: "C2", note: "Single-leg DB calf raise on step with 2s bottom stretch." }
    ]
  },
  {
    day: 2,
    name: "Travel Day 2: Full-Body B (Hotel/DB Hinge, Row, Chest & Arms)",
    focus: "Hamstrings, Upper Back, Chest & Arms (35-45 Min Express)",
    warmup: [
      { name: "Cat-Cow & Thoracic Spine Rotations", prescription: "8 reps", note: "Spinal fluidity" },
      { name: "Single-Leg RDL Reach (Bodyweight)", prescription: "8 reps/side", note: "Hamstring & glute hinge activation" },
      { name: "Band / Towel Dislocates & Pull-Aparts", prescription: "15 reps", note: "Rear delt & posture primer" }
    ],
    exercises: [
      { exerciseId: "romanian-deadlift", sets: 3, reps: "10-12", targetRPE: 8.0, rest: 60, supersetGroup: "A1", note: "Dumbbell or Barbell RDL; pause 1s in deep hamstring stretch." },
      { exerciseId: "incline-dumbbell-bench", sets: 3, reps: "10-12", targetRPE: 8.0, rest: 60, supersetGroup: "A2", note: "Deep pectoral stretch; pair with RDL." },
      { exerciseId: "dumbbell-row", sets: 3, reps: "10-12", targetRPE: 8.5, rest: 60, supersetGroup: "B1", note: "Brace hand on bench; drive elbow toward hip." },
      { exerciseId: "dumbbell-lateral-raise", sets: 3, reps: "15", targetRPE: 9.0, rest: 45, supersetGroup: "B2", note: "High-rep metabolic deltoid work." },
      { exerciseId: "incline-bicep-curl", sets: 3, reps: "12-15", targetRPE: 8.5, rest: 45, supersetGroup: "C1", note: "Lengthened bicep curl." },
      { exerciseId: "farmers-carry", sets: 3, reps: "45 sec walk", targetRPE: 8.5, rest: 45, supersetGroup: "C2", note: "Heavy dumbbell carry for traps, grip, and core." }
    ]
  }
];

// Winter Zone 2 / Aerobic Base Conditioning Finisher Options (15-20 Mins)
const ZONE2_FINISHER_PROTOCOLS = [
  {
    id: "incline_walk",
    name: "Incline Treadmill Walk (Zone 2 Nasal Breathing)",
    durationMins: 15,
    hrTarget: "130-145 BPM",
    prescription: "12-15% Incline @ 3.0-3.3 mph for 15-20 mins",
    note: "Zero eccentric joint impact; builds mitochondrial density and capillary beds for Spring Functional Phase."
  },
  {
    id: "stationary_bike",
    name: "Stationary / Echo Bike Steady State",
    durationMins: 20,
    hrTarget: "130-145 BPM",
    prescription: "75-85 RPM steady cadence for 15-20 mins",
    note: "Flushes lower-body metabolites and enhances cardiac stroke volume without interfering with hypertrophy."
  },
  {
    id: "rower_zone2",
    name: "Rowing Ergometer Aerobic Base",
    durationMins: 15,
    hrTarget: "135-145 BPM",
    prescription: "20-22 strokes/min, damper 4-5 for 15 mins",
    note: "Low-impact posterior chain & upper back aerobic conditioning."
  }
];

// Master Periodization Schedule
const PERIODIZATION_SCHEDULE = {
  // BASELINE WEEK (Week 1)
  baseline: {
    id: "baseline",
    phase: "baseline",
    name: "Baseline Calibration Week (Week 1)",
    tagline: "Calibration & Neuromuscular Baseline Establishment",
    description: "Perform moderate 6-10 rep sets at RPE 7-8 to establish accurate starting 1RMs, joint readiness, and movement baselines without accumulating excessive fatigue.",
    weeks: [1],
    targetRPE: 7.5,
    workouts: [
      {
        day: 1,
        name: "Baseline Upper (Back & Shoulder Calibration)",
        focus: "Back & Shoulders",
        warmup: [
          { name: "Thoracic Spine Extensions (Roller / Bench)", prescription: "10 reps", note: "Enhances thoracic extension for overhead pressing and pulldowns" },
          { name: "Band Pull-Aparts & Overhead Dislocates", prescription: "15 reps", note: "Warms up rear delts, rotator cuff, and serratus anterior" },
          { name: "Scapular Pull-Ups / Dead Hang Stretch", prescription: "45 sec", note: "Decompresses spine and activates lower lats" },
          { name: "Cable External Rotations / Face Pull Primer", prescription: "15 reps (light)", note: "Primes infraspinatus and shoulder stability" }
        ],
        exercises: [
          { exerciseId: "lat-pulldown", sets: 3, reps: "8-10", targetRPE: 7.5, rest: 90, note: "Find comfortable 8-10 rep weight with 2 solid reps in reserve." },
          { exerciseId: "barbell-row", sets: 3, reps: "8", targetRPE: 7.5, rest: 120, note: "Strict form, no torso heave." },
          { exerciseId: "overhead-barbell-press", sets: 3, reps: "6-8", targetRPE: 7.5, rest: 120, note: "Record clean standing overhead press." },
          { exerciseId: "cable-lateral-raise", sets: 3, reps: "12-15", targetRPE: 8.0, rest: 75, note: "Control eccentric." },
          { exerciseId: "incline-dumbbell-bench", sets: 3, reps: "8-10", targetRPE: 7.5, rest: 90, note: "Chest maintenance volume." },
          { exerciseId: "face-pulls", sets: 3, reps: "15", targetRPE: 8.0, rest: 60, note: "Rotator cuff and rear delt priming." }
        ]
      },
      {
        day: 2,
        name: "Baseline Lower (Quad & Leg Calibration)",
        focus: "Quads & Glutes",
        warmup: [
          { name: "90/90 Hip Flow & Joint Mobilization", prescription: "60 sec", note: "Opens hip internal/external rotation for deep squatting" },
          { name: "Deep Goblet Squat Prying Stretch", prescription: "45 sec", note: "Improves adductor mobility and upright torso positioning" },
          { name: "Wall Ankle Dorsiflexion Mobilization", prescription: "10 reps/side", note: "Enables knee tracking past toes without heel lift" },
          { name: "Glute Bridges & Banded Clamshells", prescription: "15 reps", note: "Fires gluteus medius and maximus stabilizers" },
          { name: "Bodyweight Belt Squat Groove", prescription: "10 smooth reps", note: "Neural groove check with 3s tempo" }
        ],
        exercises: [
          { exerciseId: "belt-squat", sets: 3, reps: "8-10", targetRPE: 7.5, rest: 120, note: "Zero spinal compression. Calibrate quad baseline depth." },
          { exerciseId: "romanian-deadlift", sets: 3, reps: "8-10", targetRPE: 7.5, rest: 120, note: "Deep hamstring stretch hinge." },
          { exerciseId: "bulgarian-split-squat", sets: 3, reps: "8 each", targetRPE: 7.5, rest: 90, note: "Unilateral stability baseline." },
          { exerciseId: "leg-extension", sets: 3, reps: "12-15", targetRPE: 8.0, rest: 75, note: "Isolated quad baseline." },
          { exerciseId: "standing-calf-raise", sets: 3, reps: "12-15", targetRPE: 8.0, rest: 60, note: "Full stretch pause." }
        ]
      },
      {
        day: 3,
        name: "Baseline Upper (Shoulder Width & Lat Density)",
        focus: "Shoulders & Back",
        warmup: [
          { name: "Band Dislocates & Y-T-W Raises", prescription: "12 reps each", note: "Activates mid-lower traps and deltoid heads" },
          { name: "Scapular Push-ups & Band Rows", prescription: "15 reps", note: "Warms up protraction/retraction rhythm" },
          { name: "Dead Hang Lat Stretch", prescription: "45 sec", note: "Lengthens latissimus dorsi" }
        ],
        exercises: [
          { exerciseId: "seated-dumbbell-press", sets: 3, reps: "8-10", targetRPE: 7.5, rest: 90, note: "Clean shoulder volume." },
          { exerciseId: "chest-supported-tbar-row", sets: 3, reps: "8-10", targetRPE: 7.5, rest: 90, note: "Mid-back thickness." },
          { exerciseId: "pull-ups", sets: 3, reps: "6-10", targetRPE: 7.5, rest: 120, note: "Bodyweight or slight assisted/weighted." },
          { exerciseId: "dumbbell-lateral-raise", sets: 3, reps: "12-15", targetRPE: 8.0, rest: 60, note: "Strict lateral delts." },
          { exerciseId: "reverse-pec-deck", sets: 3, reps: "12-15", targetRPE: 8.0, rest: 60, note: "Rear delt isolation." },
          { exerciseId: "incline-bicep-curl", sets: 3, reps: "10-12", targetRPE: 8.0, rest: 60, note: "Arm balance." }
        ]
      },
      {
        day: 4,
        name: "Baseline Lower (Posterior Chain & Leg Volume)",
        focus: "Hamstrings, Glutes & Legs",
        warmup: [
          { name: "Single-Leg Romanian Deadlift Reach (Bodyweight)", prescription: "8 reps/side", note: "Primes posterior chain hamstring hinge and hip balance" },
          { name: "90/90 Hip Flow Stretch", prescription: "45 sec", note: "Hip capsule mobility" },
          { name: "Calf & Ankle Dorsiflexion Stretch", prescription: "30 sec/side", note: "Prepares gastrocnemius and Achilles tendon" }
        ],
        exercises: [
          { exerciseId: "belt-squat", sets: 3, reps: "10-12", targetRPE: 7.5, rest: 120, note: "Smooth controlled knee flexion, zero spinal stress." },
          { exerciseId: "lying-leg-curl", sets: 3, reps: "10-12", targetRPE: 8.0, rest: 75, note: "Hamstring knee-flexion baseline." },
          { exerciseId: "barbell-row", sets: 3, reps: "10", targetRPE: 7.5, rest: 90, note: "Bonus back frequency set." },
          { exerciseId: "overhead-cable-tricep", sets: 3, reps: "12-15", targetRPE: 8.0, rest: 60, note: "Triceps overhead stretch." },
          { exerciseId: "standing-calf-raise", sets: 3, reps: "15", targetRPE: 8.0, rest: 60, note: "Calf density." }
        ]
      }
    ]
  },

  // PHASE 1: HYPERTROPHY (NOW - FEBRUARY)
  // MESOCYCLE 1: ACCUMULATION (WEEKS 2 - 6)
  hypertrophy_meso1: {
    id: "hypertrophy_meso1",
    phase: "hypertrophy",
    name: "Hypertrophy Mesocycle 1: Volume Accumulation",
    tagline: "Phase 1 (Now - Feb): Mechanical Tension & Muscle Growth",
    description: "High mechanical tension in the 8-12 rep range with Back, Shoulder, and Leg volume scaling progressively from RPE 7.5 to RPE 8.5. 16-18 direct sets/week for target muscles.",
    weeks: [2, 3, 4, 5, 6],
    targetRPE: 8.0,
    workouts: [
      {
        day: 1,
        name: "Upper A: Back Width & Deltoid Cap",
        focus: "Lats, Lateral Delts & Upper Back",
        warmup: [
          { name: "Thoracic Foam Roller Extensions", prescription: "10 reps", note: "Enhances thoracic extension for vertical pulling and pressing" },
          { name: "Band Pull-Aparts & Dislocates", prescription: "15 reps", note: "Warms up rear delts and rotator cuff" },
          { name: "Scapular Pull-ups (Dead Hang)", prescription: "45 sec", note: "Primes lats and scapular depression" }
        ],
        exercises: [
          { exerciseId: "lat-pulldown", sets: 4, reps: "8-10", targetRPE: 8.0, rest: 90, note: "Lengthened pause: 1s stretch at top." },
          { exerciseId: "overhead-barbell-press", sets: 4, reps: "6-8", targetRPE: 8.0, rest: 120, note: "Explosive concentric, 2s negative." },
          { exerciseId: "chest-supported-tbar-row", sets: 3, reps: "10-12", targetRPE: 8.5, rest: 90, note: "Upper back retraction squeeze." },
          { exerciseId: "cable-lateral-raise", sets: 4, reps: "12-15", targetRPE: 8.5, rest: 60, note: "Constant tension, lead with elbows." },
          { exerciseId: "incline-dumbbell-bench", sets: 3, reps: "8-10", targetRPE: 8.0, rest: 90, note: "Pectoral maintenance volume." },
          { exerciseId: "face-pulls", sets: 3, reps: "15-20", targetRPE: 8.5, rest: 60, note: "Posterior cuff health." }
        ]
      },
      {
        day: 2,
        name: "Lower A: Quad Dominance & Hip Hypertrophy",
        focus: "Quads, Glutes & Calves",
        warmup: [
          { name: "90/90 Hip Flow Stretch", prescription: "60 sec", note: "Opens hip capsule and rotation" },
          { name: "Deep Goblet Squat Prying Stretch", prescription: "45 sec", note: "Adductor mobility and knee flexion" },
          { name: "Wall Ankle Dorsiflexion Mobilization", prescription: "10 reps/side", note: "Ankle mobility for deep squatting" },
          { name: "Glute Bridges & Clamshells", prescription: "15 reps", note: "Glute activation" }
        ],
        exercises: [
          { exerciseId: "belt-squat", sets: 4, reps: "8-10", targetRPE: 8.0, rest: 120, note: "Drive through mid-foot, full quad overload without lumbar stress." },
          { exerciseId: "romanian-deadlift", sets: 3, reps: "8-10", targetRPE: 8.0, rest: 120, note: "Hips back, full hamstring loaded stretch." },
          { exerciseId: "bulgarian-split-squat", sets: 3, reps: "10 each", targetRPE: 8.5, rest: 90, note: "Deep quad stretch on descent." },
          { exerciseId: "leg-extension", sets: 3, reps: "12-15", targetRPE: 9.0, rest: 60, note: "Last set: lengthened partials (bottom half 5 reps)." },
          { exerciseId: "standing-calf-raise", sets: 4, reps: "12-15", targetRPE: 8.5, rest: 60, note: "2s pause at bottom stretch." }
        ]
      },
      {
        day: 3,
        name: "Upper B: Back Thickness & 3D Shoulders",
        focus: "Rhomboids, Delts & Back Thickness",
        warmup: [
          { name: "Band Y-T-W Raises", prescription: "10 reps each", note: "Deltoid and trap activation" },
          { name: "Scapular Push-ups", prescription: "12 reps", note: "Serratus anterior activation" },
          { name: "Dead Hang Lat Stretch", prescription: "45 sec", note: "Shoulder joint decompression" }
        ],
        exercises: [
          { exerciseId: "barbell-row", sets: 4, reps: "8-10", targetRPE: 8.0, rest: 120, note: "Squeeze shoulder blades together." },
          { exerciseId: "seated-dumbbell-press", sets: 4, reps: "8-10", targetRPE: 8.5, rest: 90, note: "Full ROM down to clavicles." },
          { exerciseId: "pull-ups", sets: 3, reps: "8-10", targetRPE: 8.5, rest: 90, note: "Controlled eccentric." },
          { exerciseId: "dumbbell-lateral-raise", sets: 4, reps: "12-15", targetRPE: 9.0, rest: 60, note: "Superset with next exercise if desired." },
          { exerciseId: "reverse-pec-deck", sets: 4, reps: "15", targetRPE: 9.0, rest: 60, note: "Rear delt capped look." },
          { exerciseId: "incline-bicep-curl", sets: 3, reps: "10-12", targetRPE: 8.5, rest: 60, note: "Peak bicep stretch." }
        ]
      },
      {
        day: 4,
        name: "Lower B: Posterior Chain & Leg Density",
        focus: "Hamstrings, Glutes & Leg Hypertrophy",
        warmup: [
          { name: "Single-Leg RDL Reach (Unloaded)", prescription: "8 reps/side", note: "Hamstring hinge mechanics" },
          { name: "Deep Squat Hold / Prying", prescription: "45 sec", note: "Grooves deep knee flexion" },
          { name: "Ankle Dorsiflexion Wall Taps", prescription: "10 reps/side", note: "Calf and soleus prep" }
        ],
        exercises: [
          { exerciseId: "belt-squat", sets: 4, reps: "10-12", targetRPE: 8.5, rest: 120, note: "3s eccentric descent, high quad metabolic tension." },
          { exerciseId: "lying-leg-curl", sets: 4, reps: "10-12", targetRPE: 9.0, rest: 75, note: "3s eccentric, slow negative." },
          { exerciseId: "straight-arm-pulldown", sets: 3, reps: "12-15", targetRPE: 8.5, rest: 60, note: "Lat isolation & metabolic stress." },
          { exerciseId: "overhead-cable-tricep", sets: 3, reps: "12-15", targetRPE: 8.5, rest: 60, note: "Triceps long head." },
          { exerciseId: "standing-calf-raise", sets: 4, reps: "15-20", targetRPE: 9.0, rest: 60, note: "Burnout calf dropset on final set." }
        ]
      }
    ]
  },

  // MESOCYCLE 2: METABOLIC STRESS & LENGTHENED PARTIALS (WEEKS 8 - 14)
  hypertrophy_meso2: {
    id: "hypertrophy_meso2",
    phase: "hypertrophy",
    name: "Hypertrophy Mesocycle 2: Lengthened Tension & Muscle Damage",
    tagline: "Phase 1 (Now - Feb): Peak Hypertrophy Stimulus",
    description: "Leverages cutting-edge 2024-2026 sports science on stretch-mediated hypertrophy and lengthened muscle tension. RPE pushes to 8.5 - 9.5 with high volume and drop-sets.",
    weeks: [8, 9, 10, 11, 12, 13, 14],
    targetRPE: 9.0,
    workouts: [
      {
        day: 1,
        name: "Upper A (Lengthened Stretch Bias - Back & Delts)",
        focus: "Lats & Lateral Delts",
        warmup: [
          { name: "Thoracic Foam Roller Extensions", prescription: "10 reps", note: "Upper spine mobility for full lat overhead stretch" },
          { name: "Band Pull-Aparts & Dislocates", prescription: "15 reps", note: "Rotator cuff and rear delt activation" },
          { name: "Dead Hang Lat Stretch", prescription: "45 sec", note: "Deep latissimus lengthening" }
        ],
        exercises: [
          { exerciseId: "lat-pulldown", sets: 4, reps: "10-12", targetRPE: 9.0, rest: 90, hasStrengthTopSet: true, supersetGroup: "A1", note: "Include 3 lengthened partials at end of final 2 sets." },
          { exerciseId: "overhead-barbell-press", sets: 4, reps: "6-8", targetRPE: 8.5, rest: 120, hasStrengthTopSet: true, supersetGroup: "A2", note: "Top set 1x3-5 @ RPE 8, then hypertrophy back-off sets." },
          { exerciseId: "chest-supported-tbar-row", sets: 4, reps: "8-10", targetRPE: 8.5, rest: 90, hasStrengthTopSet: true, supersetGroup: "B1", note: "Full shoulder protraction stretch." },
          { exerciseId: "incline-dumbbell-bench", sets: 3, reps: "8-10", targetRPE: 8.5, rest: 90, supersetGroup: "B2", note: "Deep pec stretch; antagonist pair with T-Bar Row." },
          { exerciseId: "cable-lateral-raise", sets: 5, reps: "12-15", targetRPE: 9.0, rest: 60, supersetGroup: "C1", note: "Set pulley at wrist height for max stretch torque." },
          { exerciseId: "face-pulls", sets: 4, reps: "15-20", targetRPE: 9.0, rest: 60, supersetGroup: "C2", note: "2-second rear delt peak hold." }
        ]
      },
      {
        day: 2,
        name: "Lower A (Deep Squat & Quad Overload)",
        focus: "Quads & Glutes",
        warmup: [
          { name: "90/90 Hip Flow Stretch", prescription: "60 sec", note: "Hip capsule internal and external rotation" },
          { name: "Deep Goblet Squat Prying Stretch", prescription: "45 sec", note: "Adductor opening and knee flexion" },
          { name: "Wall Ankle Dorsiflexion Mobilization", prescription: "10 reps/side", note: "Restores ankle glide for deep squats" },
          { name: "Glute Bridges & Banded Clamshells", prescription: "15 reps", note: "Glute firing prior to loading" }
        ],
        exercises: [
          { exerciseId: "belt-squat", sets: 4, reps: "8-10", targetRPE: 9.0, rest: 120, hasStrengthTopSet: true, supersetGroup: "A1", note: "Deep knee flexion to parallel or below. 3 lengthened partials on last set." },
          { exerciseId: "romanian-deadlift", sets: 4, reps: "8-10", targetRPE: 8.5, rest: 120, hasStrengthTopSet: true, supersetGroup: "A2", note: "Pause 1s at maximum hamstring stretch." },
          { exerciseId: "bulgarian-split-squat", sets: 3, reps: "10-12 each", targetRPE: 9.0, rest: 90, supersetGroup: "B1", note: "Glute and quad burn." },
          { exerciseId: "leg-extension", sets: 4, reps: "12-15", targetRPE: 9.5, rest: 60, supersetGroup: "B2", note: "Dropset on final set: drop weight 30% and rep to failure." },
          { exerciseId: "standing-calf-raise", sets: 4, reps: "12-15", targetRPE: 9.0, rest: 60, supersetGroup: "C1", note: "Deep loaded stretch." }
        ]
      },
      {
        day: 3,
        name: "Upper B (Back Width, Traps & 3D Delts)",
        focus: "Upper Back & Shoulders",
        warmup: [
          { name: "Band Y-T-W Raises", prescription: "10 reps each", note: "Deltoid and lower trap activation" },
          { name: "Scapular Push-ups", prescription: "15 reps", note: "Serratus anterior activation" },
          { name: "Passive Dead Hang", prescription: "45 sec", note: "Joint decompression" }
        ],
        exercises: [
          { exerciseId: "pull-ups", sets: 4, reps: "8-10", targetRPE: 9.0, rest: 90, hasStrengthTopSet: true, supersetGroup: "A1", note: "Weighted if bodyweight exceeds 10 reps." },
          { exerciseId: "seated-dumbbell-press", sets: 4, reps: "8-10", targetRPE: 9.0, rest: 90, hasStrengthTopSet: true, supersetGroup: "A2", note: "Elbows slightly tucked in scapular plane." },
          { exerciseId: "cable-seated-row", sets: 4, reps: "10-12", targetRPE: 8.5, rest: 90, hasStrengthTopSet: true, supersetGroup: "B1", note: "Neutral grip drive to hips." },
          { exerciseId: "dumbbell-lateral-raise", sets: 4, reps: "15", targetRPE: 9.5, rest: 60, supersetGroup: "B2", note: "Myo-rep style: 15 reps + 4 breath rest + 4 reps + 4 reps." },
          { exerciseId: "reverse-pec-deck", sets: 4, reps: "12-15", targetRPE: 9.0, rest: 60, supersetGroup: "C1", note: "Posterior deltoid isolator." },
          { exerciseId: "incline-bicep-curl", sets: 3, reps: "10-12", targetRPE: 8.5, rest: 60, supersetGroup: "C2", note: "Supinated curl." }
        ]
      },
      {
        day: 4,
        name: "Lower B (Hamstring & Posterior Chain Focus)",
        focus: "Hamstrings & Leg Mass",
        warmup: [
          { name: "Single-Leg Hinge Reach (Unloaded)", prescription: "8 reps/side", note: "Hamstring hinge neural groove" },
          { name: "Deep Squat Hold / Prying", prescription: "45 sec", note: "Grooves upright posture" },
          { name: "Ankle Dorsiflexion Wall Taps", prescription: "10 reps/side", note: "Calf and soleus prep" }
        ],
        exercises: [
          { exerciseId: "belt-squat", sets: 4, reps: "8-10", targetRPE: 8.5, rest: 120, hasStrengthTopSet: true, supersetGroup: "A1", note: "Solid quad drive, deep parallel depth." },
          { exerciseId: "lying-leg-curl", sets: 4, reps: "10-12", targetRPE: 9.5, rest: 75, supersetGroup: "A2", note: "Slow 3s eccentric on each rep." },
          { exerciseId: "goblet-squat", sets: 3, reps: "12-15", targetRPE: 8.5, rest: 90, supersetGroup: "B1", note: "Dumbbell goblet squat for quad pump & metabolite burnout." },
          { exerciseId: "straight-arm-pulldown", sets: 4, reps: "12-15", targetRPE: 9.0, rest: 60, supersetGroup: "B2", note: "Lat stretch and pump." },
          { exerciseId: "standing-calf-raise", sets: 4, reps: "15-20", targetRPE: 9.0, rest: 60, supersetGroup: "C1", note: "Full ankle dorsiflexion stretch." }
        ]
      }
    ]
  },

  // PHASE 2: FUNCTIONAL FITNESS (MARCH - MAY)
  functional_phase: {
    id: "functional_phase",
    phase: "functional",
    name: "Functional Fitness: Power, Athleticism & Conditioning",
    tagline: "Phase 2 (March - May): Multi-Planar Performance & Work Capacity",
    description: "Dynamic transition from pure hypertrophy to functional athletic capacity. Integrates tri-planar power, loaded carries, rotational strength, and high-intensity interval conditioning (EMOM & Tabata).",
    weeks: [21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32],
    targetRPE: 8.5,
    workouts: [
      {
        day: 1,
        name: "Functional Day 1: Explosive Power & Posterior Hinge",
        focus: "Triple Extension, Traps & Posterior Chain",
        warmup: [
          { name: "Cat-Cow & Thoracic Rotations", prescription: "8 reps each", note: "Spine mobilization in all planes" },
          { name: "World's Greatest Stretch", prescription: "5 reps/side", note: "Hip flexor, thoracic spine, and hamstring dynamic flow" },
          { name: "Band Pull-Aparts & Glute Bridges", prescription: "15 reps", note: "Posterior chain primer" }
        ],
        exercises: [
          { exerciseId: "trap-bar-deadlift", sets: 4, reps: "5-6", targetRPE: 8.0, rest: 120, note: "Max velocity concentric push off the floor." },
          { exerciseId: "push-press", sets: 4, reps: "5-6", targetRPE: 8.0, rest: 90, note: "Explosive hip drive into overhead lockout." },
          { exerciseId: "kettlebell-swings", sets: 4, reps: "15-20", targetRPE: 8.5, rest: 60, note: "Violent hip snap, glute contraction." },
          { exerciseId: "pull-ups", sets: 3, reps: "8-10", targetRPE: 8.5, rest: 90, note: "Strict athletic vertical pull." },
          { exerciseId: "farmers-carry", sets: 4, reps: "40 yards", targetRPE: 8.5, rest: 90, note: "Heavy load, proud posture, rapid footsteps." }
        ],
        intervalMetcon: {
          type: "EMOM",
          durationMins: 10,
          description: "Minute 1: 15 Kettlebell Swings | Minute 2: 10 Push-ups / Slams"
        }
      },
      {
        day: 2,
        name: "Functional Day 2: Multi-Planar Strength & Core Rotation",
        focus: "Anterior Core, Quads & Transverse Power",
        warmup: [
          { name: "Cossack Squats (Bodyweight)", prescription: "6 reps/side", note: "Frontal plane adductor and hip mobility" },
          { name: "Medicine Ball Halos & Core Bracing", prescription: "8 reps each way", note: "Shoulder and core stability" },
          { name: "Inchworm Walkouts to Plank", prescription: "5 reps", note: "Anterior core and hamstring dynamic prep" }
        ],
        exercises: [
          { exerciseId: "front-squat", sets: 4, reps: "6", targetRPE: 8.0, rest: 120, note: "Upright thoracic spine, rock-solid core brace." },
          { exerciseId: "medicine-ball-slam", sets: 4, reps: "10 each side", targetRPE: 8.5, rest: 60, note: "Rotational acceleration and floor slam." },
          { exerciseId: "bulgarian-split-squat", sets: 3, reps: "8 each", targetRPE: 8.0, rest: 90, note: "Unilateral stability and hip balance." },
          { exerciseId: "overhead-barbell-press", sets: 3, reps: "6-8", targetRPE: 8.0, rest: 90, note: "Standing vertical pressing strength." },
          { exerciseId: "suitcase-carry", sets: 3, reps: "30 yards/side", targetRPE: 8.5, rest: 60, note: "Anti-lateral flexion; zero pelvic tilt." }
        ],
        intervalMetcon: {
          type: "Tabata",
          durationMins: 4,
          description: "8 Rounds: 20s Rotational Med Ball Slams / 10s Rest"
        }
      },
      {
        day: 3,
        name: "Functional Day 3: Unilateral Power & Rotational Durability",
        focus: "Rotational Core, Hip Stability & Shoulders",
        warmup: [
          { name: "Unloaded Turkish Get-Up Flow", prescription: "2 each side", note: "Shoulder stability and multi-planar hip sequencing" },
          { name: "Lateral Band Walks", prescription: "15 steps each way", note: "Glute medius and hip stabilization" },
          { name: "Light Kettlebell Windmills", prescription: "5 reps/side", note: "Thoracic and hamstring rotational mobility" }
        ],
        exercises: [
          { exerciseId: "turkish-get-up", sets: 3, reps: "3 each side", targetRPE: 8.0, rest: 90, note: "Continuous shoulder packing and eye on kettlebell." },
          { exerciseId: "box-jumps", sets: 4, reps: "5 jumps", targetRPE: 7.5, rest: 75, note: "Soft landing, step down deliberately." },
          { exerciseId: "barbell-row", sets: 4, reps: "8", targetRPE: 8.0, rest: 90, note: "Athletic hinge and row." },
          { exerciseId: "pallof-press", sets: 3, reps: "10 (2s hold)", targetRPE: 8.0, rest: 45, note: "Resist cable rotation without twisting." },
          { exerciseId: "cable-lateral-raise", sets: 3, reps: "15", targetRPE: 8.5, rest: 60, note: "Maintain deltoid capped volume." }
        ],
        intervalMetcon: {
          type: "AMRAP",
          durationMins: 12,
          description: "12-Min AMRAP: 8 Box Jumps + 12 DB Thrusters + 40m Farmer's Walk"
        }
      },
      {
        day: 4,
        name: "Functional Day 4: High Work Capacity & Engine Building",
        focus: "Conditioning, Full-Body Synergy & Mobility",
        warmup: [
          { name: "Jumping Jacks & High Knees", prescription: "45 sec", note: "Heart rate and blood flow elevation" },
          { name: "Bodyweight Thruster / Squat-to-Press Flow", prescription: "10 smooth reps", note: "Neural pathway groove" },
          { name: "Deep Squat Prying & Ankle Circles", prescription: "45 sec", note: "Joint lubrication" }
        ],
        exercises: [
          { exerciseId: "thrusters", sets: 4, reps: "8-10", targetRPE: 8.5, rest: 90, note: "Deep squat into explosive push press." },
          { exerciseId: "trap-bar-deadlift", sets: 3, reps: "8", targetRPE: 8.0, rest: 90, note: "Moderate weight, fast crisp reps." },
          { exerciseId: "lat-pulldown", sets: 4, reps: "10-12", targetRPE: 8.5, rest: 75, note: "Vertical pulling endurance." },
          { exerciseId: "farmers-carry", sets: 4, reps: "50 yards", targetRPE: 9.0, rest: 90, note: "Heavy challenge carry." },
          { exerciseId: "face-pulls", sets: 3, reps: "20", targetRPE: 8.0, rest: 60, note: "Postural reset and shoulder durability." }
        ],
        intervalMetcon: {
          type: "Intervals",
          durationMins: 15,
          description: "3 Rounds: 1 min Thrusters, 1 min Kettlebell Swings, 1 min Rest"
        }
      }
    ]
  }
};
