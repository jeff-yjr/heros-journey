const STORAGE_KEY = "heros-journey-v3";
const PREVIOUS_KEY = "heros-journey-v2";
const LEGACY_KEY = "local-habit-tracker-v1";
const DAY_MS = 24 * 60 * 60 * 1000;

const statConfig = {
  strength: { label: "Strength", short: "STR", color: "#d36c63" },
  wisdom: { label: "Wisdom", short: "WIS", color: "#a88bdb" },
  vitality: { label: "Vitality", short: "VIT", color: "#62c995" },
  focus: { label: "Focus", short: "FOC", color: "#6ca0d8" },
  spirit: { label: "Spirit", short: "SPI", color: "#db9463" }
};

const difficultyConfig = {
  easy: { label: "Easy", xp: 10, gold: 3 },
  medium: { label: "Medium", xp: 20, gold: 6 },
  hard: { label: "Hard", xp: 35, gold: 10 },
  epic: { label: "Epic", xp: 50, gold: 15 }
};

const state = {
  quests: loadQuests(),
  fitness: loadFitness(),
  filter: "all"
};

const elements = {
  dateLine: document.querySelector("#dateLine"),
  levelBadge: document.querySelector("#levelBadge"),
  heroTitle: document.querySelector("#heroTitle"),
  xpText: document.querySelector("#xpText"),
  xpBar: document.querySelector("#xpBar"),
  goldCount: document.querySelector("#goldCount"),
  powerScore: document.querySelector("#powerScore"),
  statsList: document.querySelector("#statsList"),
  bestStreak: document.querySelector("#bestStreak"),
  weekGrid: document.querySelector("#weekGrid"),
  weeklyPercent: document.querySelector("#weeklyPercent"),
  weeklyMessage: document.querySelector("#weeklyMessage"),
  challengeCount: document.querySelector("#challengeCount"),
  challengeBar: document.querySelector("#challengeBar"),
  dailyChallenge: document.querySelector("#dailyChallenge"),
  questSummary: document.querySelector("#questSummary"),
  questList: document.querySelector("#questList"),
  tabs: document.querySelectorAll(".tab"),
  questDialog: document.querySelector("#questDialog"),
  questForm: document.querySelector("#questForm"),
  questName: document.querySelector("#questName"),
  questStat: document.querySelector("#questStat"),
  questDifficulty: document.querySelector("#questDifficulty"),
  questGoal: document.querySelector("#questGoal"),
  openQuestForm: document.querySelector("#openQuestForm"),
  closeQuestForm: document.querySelector("#closeQuestForm"),
  cancelQuestForm: document.querySelector("#cancelQuestForm"),
  exportJson: document.querySelector("#exportJson"),
  importJson: document.querySelector("#importJson"),
  importFile: document.querySelector("#importFile"),
  toast: document.querySelector("#toast")
};

const fitnessElements = {
  protocolNotice: document.querySelector("#protocolNotice"),
  checkinForm: document.querySelector("#checkinForm"),
  checkinState: document.querySelector("#checkinState"),
  stepsInput: document.querySelector("#stepsInput"),
  sleepInput: document.querySelector("#sleepInput"),
  weightInput: document.querySelector("#weightInput"),
  shoulderInput: document.querySelector("#shoulderInput"),
  todayWorkoutType: document.querySelector("#todayWorkoutType"),
  todayWorkoutTitle: document.querySelector("#todayWorkoutTitle"),
  todayWorkoutDescription: document.querySelector("#todayWorkoutDescription"),
  todayWorkoutMeta: document.querySelector("#todayWorkoutMeta"),
  todayVideoLink: document.querySelector("#todayVideoLink"),
  completeWorkout: document.querySelector("#completeWorkout"),
  trainingMap: document.querySelector("#trainingMap"),
  fitnessWeekProgress: document.querySelector("#fitnessWeekProgress"),
  mealForm: document.querySelector("#mealForm"),
  mealPhoto: document.querySelector("#mealPhoto"),
  mealNote: document.querySelector("#mealNote"),
  photoPreview: document.querySelector("#photoPreview"),
  mealLog: document.querySelector("#mealLog"),
  mealCount: document.querySelector("#mealCount"),
  videoLibrary: document.querySelector(".video-library"),
  workoutDialog: document.querySelector("#workoutDialog"),
  workoutPlayer: document.querySelector("#workoutPlayer"),
  workoutPlayerTitle: document.querySelector("#workoutPlayerTitle"),
  closeWorkoutPlayer: document.querySelector("#closeWorkoutPlayer"),
  youtubeFallback: document.querySelector("#youtubeFallback")
};

const workoutPlan = [
  { day: 1, short: "MON", type: "Strength", title: "30-min beginner low impact", detail: "Team Body Project follow-along", duration: "30 min", key: true, videoId: "gC_L9qAHVJ8" },
  { day: 2, short: "TUE", type: "Recovery", title: "Brisk walk", detail: "Comfortably challenging pace", duration: "25–30 min", key: false },
  { day: 3, short: "WED", type: "Run window", title: "Easy 6 km run", detail: "Run today or Thursday around 6 pm", duration: "Easy pace", key: true },
  { day: 4, short: "THU", type: "Run window", title: "Easy 6 km run", detail: "Use if you did not run Wednesday", duration: "Easy pace", key: true },
  { day: 5, short: "FRI", type: "Strength", title: "30-min beginner low impact", detail: "Team Body Project follow-along", duration: "30 min", key: true, videoId: "gC_L9qAHVJ8" },
  { day: 6, short: "SAT", type: "Optional cardio", title: "20-min low-impact cardio", detail: "Juice & Toya, or take a brisk walk", duration: "20 min", key: true, videoId: "HGjODSbiVPc" },
  { day: 0, short: "SUN", type: "Recovery", title: "Rest or relaxed movement", detail: "Walk or easy breaststroke", duration: "Optional", key: false }
];

function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateFromKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

function addDays(date, amount) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount, 12);
}

function createQuest(name, goal = "daily", stat = "focus", difficulty = "medium", completions = []) {
  return {
    id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    name,
    goal,
    stat,
    difficulty,
    completions
  };
}

function starterQuests() {
  return [
    createQuest("Sleep before midnight", "daily", "vitality", "medium"),
    createQuest("Read for 20 minutes", "daily", "wisdom", "medium"),
    createQuest("Plan tomorrow's top priorities", "weekdays", "focus", "easy"),
    createQuest("Move your body for 30 minutes", "daily", "strength", "hard")
  ];
}

function loadQuests() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.quests)) return normalizeQuests(saved.quests);

    const previous = JSON.parse(localStorage.getItem(PREVIOUS_KEY));
    if (previous && Array.isArray(previous.quests)) return normalizeQuests(previous.quests);

    const legacy = JSON.parse(localStorage.getItem(LEGACY_KEY));
    if (Array.isArray(legacy)) return normalizeQuests(legacy);
  } catch {
    return starterQuests();
  }
  return starterQuests();
}

function loadFitness() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && saved.fitness) {
      return {
        checkins: saved.fitness.checkins && typeof saved.fitness.checkins === "object" ? saved.fitness.checkins : {},
        workouts: Array.isArray(saved.fitness.workouts) ? saved.fitness.workouts.filter(isDateKey) : [],
        meals: saved.fitness.meals && typeof saved.fitness.meals === "object" ? saved.fitness.meals : {}
      };
    }
  } catch {
    // Start with a clean fitness log if local data is malformed.
  }
  return { checkins: {}, workouts: [], meals: {} };
}

function normalizeQuests(value) {
  if (!Array.isArray(value)) throw new Error("Save data must contain a quest list.");
  const stats = Object.keys(statConfig);
  const difficulties = Object.keys(difficultyConfig);

  return value.map((quest, index) => {
    if (!quest || typeof quest !== "object") throw new Error(`Quest ${index + 1} is invalid.`);
    const name = typeof quest.name === "string" ? quest.name.trim() : "";
    if (!name) throw new Error(`Quest ${index + 1} needs a name.`);
    return {
      id: typeof quest.id === "string" && quest.id ? quest.id : createQuest(name).id,
      name,
      goal: ["daily", "weekdays", "weekends"].includes(quest.goal) ? quest.goal : "daily",
      stat: stats.includes(quest.stat) ? quest.stat : inferStat(name),
      difficulty: difficulties.includes(quest.difficulty) ? quest.difficulty : "medium",
      completions: Array.isArray(quest.completions)
        ? [...new Set(quest.completions.filter(isDateKey))].sort()
        : []
    };
  });
}

function inferStat(name) {
  const text = name.toLowerCase();
  if (/sleep|water|health|meditat|walk/.test(text)) return "vitality";
  if (/read|learn|study|book/.test(text)) return "wisdom";
  if (/run|gym|workout|exercise|move/.test(text)) return "strength";
  if (/plan|work|write|focus/.test(text)) return "focus";
  return "spirit";
}

function isDateKey(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 3, quests: state.quests, fitness: state.fitness }));
}

function isScheduledOn(quest, date) {
  const day = date.getDay();
  if (quest.goal === "weekdays") return day >= 1 && day <= 5;
  if (quest.goal === "weekends") return day === 0 || day === 6;
  return true;
}

function isDoneToday(quest) {
  return quest.completions.includes(localDateKey());
}

function currentStreak(quest) {
  const completed = new Set(quest.completions);
  let cursor = new Date();
  let streak = 0;

  for (let i = 0; i < 730; i += 1) {
    if (!isScheduledOn(quest, cursor)) {
      cursor = addDays(cursor, -1);
      continue;
    }
    if (!completed.has(localDateKey(cursor))) break;
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

function progression() {
  const stats = Object.fromEntries(Object.keys(statConfig).map(key => [key, 0]));
  let xp = 0;
  let gold = 0;

  state.quests.forEach(quest => {
    const reward = difficultyConfig[quest.difficulty];
    const count = quest.completions.length;
    xp += count * reward.xp;
    gold += count * reward.gold;
    stats[quest.stat] += count * reward.xp;
  });

  const completedByDay = new Map();
  state.quests.forEach(quest => {
    quest.completions.forEach(key => completedByDay.set(key, (completedByDay.get(key) || 0) + 1));
  });
  completedByDay.forEach(count => {
    if (count >= 3) gold += 25;
  });

  const level = Math.floor(xp / 100) + 1;
  return { xp, gold, level, levelXp: xp % 100, stats };
}

function titleForLevel(level) {
  if (level >= 20) return "Legend of the Everyday Realm";
  if (level >= 15) return "Champion of Consistency";
  if (level >= 10) return "Master of Momentum";
  if (level >= 5) return "Adventurer of Good Habits";
  return "Novice of New Beginnings";
}

function renderHero() {
  const progress = progression();
  const best = Math.max(0, ...state.quests.map(currentStreak));
  elements.levelBadge.textContent = `LVL ${progress.level}`;
  elements.heroTitle.textContent = titleForLevel(progress.level);
  elements.xpText.textContent = `${progress.levelXp} / 100 XP`;
  elements.xpBar.style.width = `${progress.levelXp}%`;
  elements.goldCount.textContent = progress.gold.toLocaleString();
  elements.bestStreak.textContent = `${best} day streak`;

  let power = 0;
  elements.statsList.innerHTML = Object.entries(statConfig).map(([key, config]) => {
    const points = progress.stats[key];
    const level = Math.floor(points / 100) + 1;
    const withinLevel = points % 100;
    power += level;
    return `
      <div class="stat-row" style="--stat-color:${config.color}">
        <span class="stat-icon">${config.short}</span>
        <div class="stat-copy">
          <span>${config.label}</span>
          <strong>${withinLevel}/100</strong>
          <div class="stat-track"><span style="width:${withinLevel}%"></span></div>
        </div>
        <span class="stat-level">Lv ${level}</span>
      </div>
    `;
  }).join("");
  elements.powerScore.textContent = `${power} PWR`;
}

function renderWeek() {
  const now = new Date();
  const mondayOffset = (now.getDay() + 6) % 7;
  const monday = addDays(now, -mondayOffset);
  let completed = 0;
  let scheduled = 0;

  const days = Array.from({ length: 7 }, (_, index) => addDays(monday, index));
  elements.weekGrid.innerHTML = days.map(date => {
    const key = localDateKey(date);
    const due = state.quests.filter(quest => isScheduledOn(quest, date));
    const done = due.filter(quest => quest.completions.includes(key)).length;
    if (key <= localDateKey(now)) {
      completed += done;
      scheduled += due.length;
    }
    const classes = [
      done > 0 ? "done" : "",
      key === localDateKey(now) ? "today" : ""
    ].filter(Boolean).join(" ");
    return `
      <div class="week-day ${classes}" title="${done} of ${due.length} quests">
        <span>${new Intl.DateTimeFormat(undefined, { weekday: "narrow" }).format(date)}</span>
        <div class="week-dot">${done ? "&#10003;" : date.getDate()}</div>
      </div>
    `;
  }).join("");

  const percent = scheduled ? Math.round((completed / scheduled) * 100) : 0;
  elements.weeklyPercent.textContent = `${percent}%`;
  elements.weeklyMessage.textContent = percent >= 80
    ? "A heroic week. Your consistency is becoming a superpower."
    : percent >= 40
      ? "Momentum is building. Keep choosing the next small win."
      : "Every quest begins with one deliberate step.";
}

function renderChallenge() {
  const count = state.quests.filter(isDoneToday).length;
  const challengeProgress = Math.min(count, 3);
  elements.challengeCount.textContent = count >= 3 ? "Complete!" : `${challengeProgress} / 3`;
  elements.challengeBar.style.width = `${(challengeProgress / 3) * 100}%`;
  elements.dailyChallenge.classList.toggle("complete", count >= 3);
}

function renderQuests() {
  const today = new Date();
  const scheduled = state.quests.filter(quest => isScheduledOn(quest, today));
  const filtered = scheduled.filter(quest => {
    if (state.filter === "open") return !isDoneToday(quest);
    if (state.filter === "done") return isDoneToday(quest);
    return true;
  });

  elements.tabs.forEach(tab => tab.classList.toggle("active", tab.dataset.filter === state.filter));
  const completed = scheduled.filter(isDoneToday).length;
  elements.questSummary.textContent = `${completed} of ${scheduled.length} complete`;

  if (!filtered.length) {
    elements.questList.innerHTML = `
      <div class="empty">
        <strong>${scheduled.length ? "No quests in this view" : "Your quest board is waiting"}</strong>
        <p>${scheduled.length ? "Try another filter or accept a new quest." : "Create a quest and turn one intention into action."}</p>
      </div>
    `;
    return;
  }

  elements.questList.innerHTML = filtered.map(quest => {
    const done = isDoneToday(quest);
    const stat = statConfig[quest.stat];
    const difficulty = difficultyConfig[quest.difficulty];
    const streak = currentStreak(quest);
    return `
      <article class="quest ${done ? "completed" : ""}" style="--quest-color:${stat.color}" data-quest="${quest.id}">
        <button class="quest-check ${done ? "done" : ""}" type="button" data-toggle="${quest.id}" aria-label="${done ? "Uncomplete" : "Complete"} ${escapeHtml(quest.name)}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${done ? "m5 12 4 4L19 6" : "M7 12h10"}"/></svg>
        </button>
        <div>
          <strong class="quest-name">${escapeHtml(quest.name)}</strong>
          <div class="quest-meta">
            <span class="quest-tag stat">${stat.label}</span>
            <span class="quest-tag">${difficulty.label}</span>
            <span class="quest-streak">${streak ? `${streak} day streak` : labelForGoal(quest.goal)}</span>
          </div>
        </div>
        <div class="quest-rewards">
          <span class="reward xp">+${difficulty.xp} XP</span>
          <span class="reward"><span class="coin small"></span> ${difficulty.gold}</span>
        </div>
        <button class="quest-menu" type="button" data-delete="${quest.id}" title="Delete quest" aria-label="Delete ${escapeHtml(quest.name)}">...</button>
      </article>
    `;
  }).join("");
}

function render() {
  renderHero();
  renderWeek();
  renderChallenge();
  renderQuests();
  renderFitness();
}

function planForDate(date = new Date()) {
  return workoutPlan.find(item => item.day === date.getDay());
}

function isWorkoutComplete(key = localDateKey()) {
  return state.fitness.workouts.includes(key);
}

function renderFitness() {
  renderTodayWorkout();
  renderTrainingMap();
  renderCheckin();
  renderMeals();
}

function renderTodayWorkout() {
  const plan = planForDate();
  const complete = isWorkoutComplete();
  fitnessElements.todayWorkoutType.textContent = plan.type;
  fitnessElements.todayWorkoutTitle.textContent = plan.title;
  fitnessElements.todayWorkoutDescription.textContent = plan.detail;
  fitnessElements.todayWorkoutMeta.innerHTML = `
    <span>${plan.duration}</span>
    <span>Quiet / low impact</span>
    <span>Beginner pace</span>
  `;
  fitnessElements.todayVideoLink.hidden = !plan.videoId;
  fitnessElements.todayVideoLink.dataset.videoId = plan.videoId || "";
  fitnessElements.todayVideoLink.dataset.videoTitle = plan.title;
  fitnessElements.completeWorkout.textContent = complete ? "Completed today" : "Mark complete";
  fitnessElements.completeWorkout.classList.toggle("done", complete);
  document.querySelector("#todayWorkout").classList.toggle("completed", complete);
}

function startOfCurrentWeek() {
  const now = new Date();
  return addDays(now, -((now.getDay() + 6) % 7));
}

function keyForWeekday(day) {
  const monday = startOfCurrentWeek();
  const offset = day === 0 ? 6 : day - 1;
  return localDateKey(addDays(monday, offset));
}

function runCompletedThisWeek() {
  return [keyForWeekday(3), keyForWeekday(4)].some(isWorkoutComplete);
}

function renderTrainingMap() {
  const today = localDateKey();
  let keySessions = 0;
  const countedRun = runCompletedThisWeek();

  fitnessElements.trainingMap.innerHTML = workoutPlan.map(plan => {
    const key = keyForWeekday(plan.day);
    const done = plan.day === 3 || plan.day === 4 ? countedRun : isWorkoutComplete(key);
    const isToday = key === today;
    if (plan.key && done && plan.day !== 4) keySessions += 1;
    const action = plan.videoId
      ? `<button type="button" data-map-video="${plan.videoId}" data-video-title="${escapeHtml(plan.title)}">Watch here</button>`
      : "";
    return `
      <article class="training-day ${done ? "done" : ""} ${isToday ? "today" : ""}">
        <div class="day-stamp">${plan.short}</div>
        <div class="training-copy">
          <span>${plan.type}</span>
          <strong>${plan.title}</strong>
          <small>${plan.detail}</small>
        </div>
        <div class="training-tail">
          <span>${done ? "Complete" : plan.duration}</span>
          ${action}
        </div>
      </article>
    `;
  }).join("");
  fitnessElements.fitnessWeekProgress.textContent = `${Math.min(keySessions, 4)} of 4 key sessions`;
}

function renderCheckin() {
  const checkin = state.fitness.checkins[localDateKey()] || {};
  fitnessElements.stepsInput.value = checkin.steps ?? "";
  fitnessElements.sleepInput.value = checkin.sleep ?? "";
  fitnessElements.weightInput.value = checkin.weight ?? "";
  fitnessElements.shoulderInput.querySelectorAll("button").forEach(button => {
    button.classList.toggle("active", button.dataset.value === checkin.shoulder);
  });
  fitnessElements.checkinState.textContent = checkin.savedAt ? "Saved" : "Not logged";
  fitnessElements.checkinState.classList.toggle("saved", Boolean(checkin.savedAt));
}

function mealsToday() {
  return state.fitness.meals[localDateKey()] || [];
}

function renderMeals() {
  const meals = mealsToday();
  fitnessElements.mealCount.textContent = `${meals.length} meal${meals.length === 1 ? "" : "s"} logged`;
  if (!meals.length) {
    fitnessElements.mealLog.innerHTML = `<div class="empty-meals">No meals logged yet. A quick photo is enough.</div>`;
    return;
  }
  fitnessElements.mealLog.innerHTML = meals.map(meal => `
    <article class="meal-entry">
      ${meal.image ? `<img src="${meal.image}" alt="Logged meal">` : `<div class="meal-placeholder">No photo</div>`}
      <div>
        <strong>${escapeHtml(meal.note || "Meal logged")}</strong>
        <span>${new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(meal.createdAt))}</span>
      </div>
      <button type="button" data-delete-meal="${meal.id}" aria-label="Delete meal">x</button>
    </article>
  `).join("");
}

function compressImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Photo could not be read."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("Photo format is not supported."));
      image.onload = () => {
        const maxSide = 900;
        const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.68));
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function youtubeEmbedUrl(videoId) {
  const params = new URLSearchParams({
    autoplay: "1",
    playsinline: "1",
    rel: "0"
  });
  if (window.location.protocol === "http:" || window.location.protocol === "https:") {
    params.set("origin", window.location.origin);
  }
  return `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?${params}`;
}

function openWorkoutPlayer(videoId, title) {
  if (!videoId) return;
  fitnessElements.workoutPlayerTitle.textContent = title || "Workout video";
  fitnessElements.youtubeFallback.href = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
  if (window.location.protocol === "file:") {
    const localUrl = new URL("http://127.0.0.1:4173");
    localUrl.searchParams.set("video", videoId);
    localUrl.searchParams.set("title", title || "Workout video");
    fitnessElements.workoutPlayer.innerHTML = `
      <div class="file-player-notice">
        <strong>YouTube cannot play inside a file:// page</strong>
        <p>Start <code>Start Hero's Journey.command</code>, then open the workout through the local web address.</p>
        <a href="${localUrl}">Open working in-app player</a>
      </div>
    `;
    fitnessElements.workoutDialog.showModal();
    return;
  }
  fitnessElements.workoutPlayer.innerHTML = `
    <iframe
      src="${youtubeEmbedUrl(videoId)}"
      title="${escapeHtml(title || "Workout video")}"
      referrerpolicy="strict-origin-when-cross-origin"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      allowfullscreen>
    </iframe>
  `;
  fitnessElements.workoutDialog.showModal();
}

function closeWorkoutPlayer() {
  fitnessElements.workoutDialog.close();
  fitnessElements.workoutPlayer.innerHTML = "";
}

function initializeProtocolMode() {
  const isFileMode = window.location.protocol === "file:";
  fitnessElements.protocolNotice.hidden = !isFileMode;

  if (!isFileMode) {
    const params = new URLSearchParams(window.location.search);
    const videoId = params.get("video");
    if (videoId && /^[\w-]{11}$/.test(videoId)) {
      openWorkoutPlayer(videoId, params.get("title") || "Workout video");
      window.history.replaceState({}, "", window.location.pathname);
    }
  }
}

function labelForGoal(goal) {
  return { daily: "Every day", weekdays: "Weekdays", weekends: "Weekends" }[goal] || "Every day";
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[char]));
}

let toastTimer;
function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elements.toast.classList.remove("show"), 2600);
}

function openQuestDialog() {
  elements.questDialog.showModal();
  setTimeout(() => elements.questName.focus(), 0);
}

function closeQuestDialog() {
  elements.questDialog.close();
  elements.questForm.reset();
  elements.questDifficulty.value = "medium";
}

function exportSave() {
  const payload = JSON.stringify({
    version: 3,
    exportedAt: new Date().toISOString(),
    quests: state.quests,
    fitness: state.fitness
  }, null, 2);
  const blob = new Blob([payload], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `heros-journey-${localDateKey()}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast("Adventure save exported.");
}

function importSave(file) {
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    try {
      const parsed = JSON.parse(reader.result);
      state.quests = normalizeQuests(Array.isArray(parsed) ? parsed : parsed.quests);
      if (!Array.isArray(parsed) && parsed.fitness) {
        state.fitness = {
          checkins: parsed.fitness.checkins || {},
          workouts: Array.isArray(parsed.fitness.workouts) ? parsed.fitness.workouts.filter(isDateKey) : [],
          meals: parsed.fitness.meals || {}
        };
      }
      save();
      render();
      showToast("Save imported. Your journey continues.");
    } catch (error) {
      showToast(error.message || "That save could not be imported.");
    } finally {
      elements.importFile.value = "";
    }
  });
  reader.addEventListener("error", () => showToast("The selected file could not be read."));
  reader.readAsText(file);
}

elements.dateLine.textContent = new Intl.DateTimeFormat(undefined, {
  weekday: "long", month: "short", day: "numeric"
}).format(new Date());

elements.openQuestForm.addEventListener("click", openQuestDialog);
elements.closeQuestForm.addEventListener("click", closeQuestDialog);
elements.cancelQuestForm.addEventListener("click", closeQuestDialog);
elements.questDialog.addEventListener("click", event => {
  if (event.target === elements.questDialog) closeQuestDialog();
});

elements.questForm.addEventListener("submit", event => {
  event.preventDefault();
  const name = elements.questName.value.trim();
  if (!name) return;
  state.quests.unshift(createQuest(
    name,
    elements.questGoal.value,
    elements.questStat.value,
    elements.questDifficulty.value
  ));
  save();
  render();
  closeQuestDialog();
  showToast("New quest accepted.");
});

elements.questList.addEventListener("click", event => {
  const toggle = event.target.closest("[data-toggle]");
  if (toggle) {
    const quest = state.quests.find(item => item.id === toggle.dataset.toggle);
    if (!quest) return;
    const today = localDateKey();
    const wasDone = quest.completions.includes(today);
    quest.completions = wasDone
      ? quest.completions.filter(key => key !== today)
      : [...quest.completions, today].sort();
    save();
    render();
    if (!wasDone) {
      const reward = difficultyConfig[quest.difficulty];
      showToast(`Quest complete: +${reward.xp} XP and +${reward.gold} gold`);
    }
    return;
  }

  const deleteButton = event.target.closest("[data-delete]");
  if (deleteButton) {
    const quest = state.quests.find(item => item.id === deleteButton.dataset.delete);
    if (!quest || !window.confirm(`Retire "${quest.name}" from your quest log?`)) return;
    state.quests = state.quests.filter(item => item.id !== quest.id);
    save();
    render();
    showToast("Quest retired.");
  }
});

elements.tabs.forEach(tab => {
  tab.addEventListener("click", () => {
    state.filter = tab.dataset.filter;
    renderQuests();
  });
});

elements.exportJson.addEventListener("click", exportSave);
elements.importJson.addEventListener("click", () => elements.importFile.click());
elements.importFile.addEventListener("change", () => {
  const file = elements.importFile.files[0];
  if (file) importSave(file);
});

fitnessElements.shoulderInput.addEventListener("click", event => {
  const button = event.target.closest("[data-value]");
  if (!button) return;
  fitnessElements.shoulderInput.querySelectorAll("button").forEach(item => item.classList.remove("active"));
  button.classList.add("active");
});

fitnessElements.checkinForm.addEventListener("submit", event => {
  event.preventDefault();
  const selectedShoulder = fitnessElements.shoulderInput.querySelector(".active");
  state.fitness.checkins[localDateKey()] = {
    steps: fitnessElements.stepsInput.value ? Number(fitnessElements.stepsInput.value) : null,
    sleep: fitnessElements.sleepInput.value ? Number(fitnessElements.sleepInput.value) : null,
    weight: fitnessElements.weightInput.value ? Number(fitnessElements.weightInput.value) : null,
    shoulder: selectedShoulder?.dataset.value || null,
    savedAt: new Date().toISOString()
  };
  save();
  renderCheckin();
  showToast("Daily check-in saved.");
});

fitnessElements.completeWorkout.addEventListener("click", () => {
  const today = localDateKey();
  const wasComplete = isWorkoutComplete(today);
  state.fitness.workouts = wasComplete
    ? state.fitness.workouts.filter(key => key !== today)
    : [...state.fitness.workouts, today].sort();
  save();
  renderFitness();
  showToast(wasComplete ? "Workout reopened." : "Training complete. Foundation strengthened.");
});

fitnessElements.todayVideoLink.addEventListener("click", () => {
  openWorkoutPlayer(
    fitnessElements.todayVideoLink.dataset.videoId,
    fitnessElements.todayVideoLink.dataset.videoTitle
  );
});

fitnessElements.videoLibrary.addEventListener("click", event => {
  const trigger = event.target.closest("[data-video-id]");
  if (!trigger) return;
  openWorkoutPlayer(trigger.dataset.videoId, trigger.dataset.videoTitle);
});

fitnessElements.trainingMap.addEventListener("click", event => {
  const trigger = event.target.closest("[data-map-video]");
  if (!trigger) return;
  openWorkoutPlayer(trigger.dataset.mapVideo, trigger.dataset.videoTitle);
});

fitnessElements.closeWorkoutPlayer.addEventListener("click", closeWorkoutPlayer);
fitnessElements.workoutDialog.addEventListener("click", event => {
  if (event.target === fitnessElements.workoutDialog) closeWorkoutPlayer();
});
fitnessElements.workoutDialog.addEventListener("close", () => {
  fitnessElements.workoutPlayer.innerHTML = "";
});

fitnessElements.mealPhoto.addEventListener("change", async () => {
  const file = fitnessElements.mealPhoto.files[0];
  if (!file) {
    fitnessElements.photoPreview.hidden = true;
    return;
  }
  try {
    const image = await compressImage(file);
    fitnessElements.photoPreview.dataset.image = image;
    fitnessElements.photoPreview.innerHTML = `<img src="${image}" alt="Meal ready to log"><span>Photo ready</span>`;
    fitnessElements.photoPreview.hidden = false;
  } catch (error) {
    fitnessElements.mealPhoto.value = "";
    showToast(error.message);
  }
});

fitnessElements.mealForm.addEventListener("submit", event => {
  event.preventDefault();
  const note = fitnessElements.mealNote.value.trim();
  const image = fitnessElements.photoPreview.dataset.image || "";
  if (!note && !image) {
    showToast("Add a meal photo or a short description.");
    return;
  }
  const key = localDateKey();
  const meal = {
    id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    note,
    image,
    createdAt: new Date().toISOString()
  };
  state.fitness.meals[key] = [...(state.fitness.meals[key] || []), meal];
  try {
    save();
  } catch {
    state.fitness.meals[key] = state.fitness.meals[key].filter(item => item.id !== meal.id);
    showToast("Device storage is full. Export your save or log this meal without a photo.");
    return;
  }
  fitnessElements.mealForm.reset();
  fitnessElements.photoPreview.hidden = true;
  fitnessElements.photoPreview.innerHTML = "";
  delete fitnessElements.photoPreview.dataset.image;
  renderMeals();
  showToast("Meal added to today's log.");
});

fitnessElements.mealLog.addEventListener("click", event => {
  const button = event.target.closest("[data-delete-meal]");
  if (!button) return;
  const key = localDateKey();
  state.fitness.meals[key] = mealsToday().filter(meal => meal.id !== button.dataset.deleteMeal);
  save();
  renderMeals();
  showToast("Meal removed.");
});

render();
initializeProtocolMode();
