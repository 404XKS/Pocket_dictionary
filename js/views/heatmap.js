// ─── Vocabulary Heatmap View ───────────────────────────────────────────────────
import { activityStore, streakStore, wordStore } from '../store.js';

export function initHeatmap() {
  const el = document.getElementById('view-heatmap');
  el.innerHTML = `
    <div class="view-header">
      <h1 class="view-title">Activity Heatmap</h1>
      <p class="view-sub">Your learning activity over the past year.</p>
    </div>
    <div id="heatmap-stats" class="heatmap-stats-row"></div>
    <div class="heatmap-wrap card">
      <div class="heatmap-months" id="heatmap-months"></div>
      <div id="heatmap-grid" class="heatmap-grid"></div>
      <div class="heatmap-legend">
        <span class="muted-note">Less</span>
        <div class="legend-cell" data-intensity="0"></div>
        <div class="legend-cell" data-intensity="1"></div>
        <div class="legend-cell" data-intensity="2"></div>
        <div class="legend-cell" data-intensity="3"></div>
        <div class="legend-cell" data-intensity="4"></div>
        <span class="muted-note">More</span>
      </div>
    </div>
    <div id="heatmap-tooltip" class="heatmap-tooltip hidden"></div>
  `;
}

export function activateHeatmap() {
  renderStats();
  renderGrid();
}

function renderStats() {
  const el     = document.getElementById('heatmap-stats');
  const streak = streakStore.get();
  const days   = activityStore.totalActiveDays();
  const searches = activityStore.totalSearches();
  const saved  = wordStore.count();

  // Monthly (current month)
  const activity = activityStore.getAll();
  const now = new Date();
  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
  const monthTotal  = Object.entries(activity)
    .filter(([d]) => d.startsWith(monthPrefix))
    .reduce((s, [, v]) => s + v.total, 0);

  el.innerHTML = `
    <div class="stat-chip"><span class="stat-chip-val">${streak.current}</span><span class="stat-chip-lbl">Current Streak</span></div>
    <div class="stat-chip"><span class="stat-chip-val">${streak.longest}</span><span class="stat-chip-lbl">Longest Streak</span></div>
    <div class="stat-chip"><span class="stat-chip-val">${days}</span><span class="stat-chip-lbl">Active Days</span></div>
    <div class="stat-chip"><span class="stat-chip-val">${monthTotal}</span><span class="stat-chip-lbl">This Month</span></div>
    <div class="stat-chip"><span class="stat-chip-val">${searches}</span><span class="stat-chip-lbl">Total Searches</span></div>
    <div class="stat-chip"><span class="stat-chip-val">${saved}</span><span class="stat-chip-lbl">Words Saved</span></div>
  `;
}

function renderGrid() {
  const gridEl   = document.getElementById('heatmap-grid');
  const monthsEl = document.getElementById('heatmap-months');
  const tooltip  = document.getElementById('heatmap-tooltip');
  const activity = activityStore.getAll();

  // Build 52-week grid (364 days, always ending today)
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const startDay = new Date(today);
  startDay.setDate(today.getDate() - 363); // 52 weeks back

  // Align to Sunday
  const dayOfWeek = startDay.getDay();
  startDay.setDate(startDay.getDate() - dayOfWeek);

  const weeks = [];
  let cursor = new Date(startDay);

  while (cursor <= today || weeks.length < 52) {
    const week = [];
    for (let d = 0; d < 7; d++) {
      week.push(new Date(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(week);
    if (weeks.length >= 53) break;
  }

  // Max activity for intensity scaling
  const values = Object.values(activity).map(d => d.total || 0);
  const maxVal = Math.max(...values, 1);

  gridEl.innerHTML = '';
  monthsEl.innerHTML = '';

  const monthLabels = [];
  let lastMonth = -1;

  weeks.forEach((week, wi) => {
    const col = document.createElement('div');
    col.className = 'heatmap-col';

    week.forEach(day => {
      const dateStr = toDateStr(day);
      const isFuture = day > today;
      const data = activity[dateStr] || { searches: 0, saves: 0, quizzes: 0, total: 0 };
      const intensity = isFuture ? 0 : getIntensity(data.total, maxVal);

      const cell = document.createElement('div');
      cell.className = `heatmap-cell intensity-${intensity}${isFuture ? ' future' : ''}`;
      cell.dataset.date = dateStr;
      cell.dataset.total = data.total || 0;
      cell.dataset.searches = data.searches || 0;
      cell.dataset.saves = data.saves || 0;

      cell.addEventListener('mouseenter', e => {
        tooltip.innerHTML = `
          <strong>${formatDate(day)}</strong><br>
          ${data.total > 0
            ? `Searches: ${data.searches || 0}<br>Words saved: ${data.saves || 0}<br>Total actions: ${data.total}`
            : 'No activity'}`;
        tooltip.classList.remove('hidden');
        positionTooltip(e, tooltip);
      });
      cell.addEventListener('mousemove', e => positionTooltip(e, tooltip));
      cell.addEventListener('mouseleave', () => tooltip.classList.add('hidden'));

      col.append(cell);
    });

    gridEl.append(col);

    // Month label
    const monthOfFirst = week[0].getMonth();
    if (monthOfFirst !== lastMonth && week[0] <= today) {
      monthLabels.push({ wi, label: week[0].toLocaleDateString(undefined, { month: 'short' }) });
      lastMonth = monthOfFirst;
    }
  });

  // Render month labels positioned by column index
  monthLabels.forEach(({ wi, label }) => {
    const span = document.createElement('span');
    span.className = 'month-label';
    span.style.gridColumn = wi + 1;
    span.textContent = label;
    monthsEl.append(span);
  });
}

function getIntensity(total, max) {
  if (!total) return 0;
  const ratio = total / max;
  if (ratio < 0.25) return 1;
  if (ratio < 0.5)  return 2;
  if (ratio < 0.75) return 3;
  return 4;
}

function toDateStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function formatDate(d) {
  return d.toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
}

function positionTooltip(e, tooltip) {
  const rect = document.getElementById('view-heatmap').getBoundingClientRect();
  let x = e.clientX - rect.left + 12;
  let y = e.clientY - rect.top - 40;
  tooltip.style.left = x + 'px';
  tooltip.style.top  = y + 'px';
}
