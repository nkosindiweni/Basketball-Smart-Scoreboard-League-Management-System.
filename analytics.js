/* ═══════════════════════════════════════════════
   BBL SUPER SIX — ANALYTICS DASHBOARD
   analytics.js
   ═══════════════════════════════════════════════
   Requires Chart.js (loaded via CDN in index.html)
   Called from app.js when the Analytics panel opens
   ═══════════════════════════════════════════════ */

'use strict';

// Track chart instances so we can destroy & redraw
const _charts = {};

function destroyChart(id) {
  if (_charts[id]) {
    _charts[id].destroy();
    delete _charts[id];
  }
}

/* ─────────────────────────────────────────────────
   COLOUR HELPERS
   ───────────────────────────────────────────────── */
const CHART_COLORS = [
  '#E8580A', '#F5B800', '#22C55E', '#3B82F6',
  '#A855F7', '#EF4444', '#14B8A6', '#F97316',
];

function alpha(hex, a) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${a})`;
}

/* ─────────────────────────────────────────────────
   CHART DEFAULTS
   ───────────────────────────────────────────────── */
function chartDefaults() {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: { color: '#cccccc', font: { family: 'Inter', size: 12 }, padding: 16 }
      },
      tooltip: {
        backgroundColor: '#1A1A1A',
        titleColor: '#E8580A',
        bodyColor: '#cccccc',
        borderColor: '#333',
        borderWidth: 1,
      }
    },
    scales: {
      x: {
        ticks: { color: '#888', font: { family: 'Inter', size: 11 } },
        grid: { color: 'rgba(255,255,255,0.05)' }
      },
      y: {
        ticks: { color: '#888', font: { family: 'Inter', size: 11 } },
        grid: { color: 'rgba(255,255,255,0.05)' }
      }
    }
  };
}

/* ─────────────────────────────────────────────────
   1. TEAM PERFORMANCE — Points For vs Against
   ───────────────────────────────────────────────── */
function renderTeamPerformanceChart() {
  destroyChart('teamPerf');
  const canvas = document.getElementById('chartTeamPerf');
  if (!canvas || !S.leagueTeams.length) return;

  const teams = S.leagueTeams.filter(t => t.played > 0);
  if (!teams.length) { showNoData('chartTeamPerf'); return; }

  const labels = teams.map(t => t.name);
  _charts['teamPerf'] = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Points For',
          data: teams.map(t => t.pf),
          backgroundColor: alpha('#E8580A', 0.85),
          borderColor: '#E8580A',
          borderWidth: 1,
          borderRadius: 4,
        },
        {
          label: 'Points Against',
          data: teams.map(t => t.pa),
          backgroundColor: alpha('#3B82F6', 0.7),
          borderColor: '#3B82F6',
          borderWidth: 1,
          borderRadius: 4,
        },
      ]
    },
    options: {
      ...chartDefaults(),
      plugins: {
        ...chartDefaults().plugins,
        title: { display: false }
      }
    }
  });
}

/* ─────────────────────────────────────────────────
   2. WIN / LOSS DOUGHNUT per team
   ───────────────────────────────────────────────── */
function renderWinLossChart() {
  destroyChart('winLoss');
  const canvas = document.getElementById('chartWinLoss');
  if (!canvas) return;

  const teams = S.leagueTeams.filter(t => t.played > 0);
  if (!teams.length) { showNoData('chartWinLoss'); return; }

  const labels = teams.map(t => t.name);
  const winPct = teams.map(t => t.played > 0 ? Math.round((t.won / t.played) * 100) : 0);

  _charts['winLoss'] = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Win %',
        data: winPct,
        backgroundColor: winPct.map((v, i) => alpha(CHART_COLORS[i % CHART_COLORS.length], 0.85)),
        borderColor:      winPct.map((v, i) => CHART_COLORS[i % CHART_COLORS.length]),
        borderWidth: 1,
        borderRadius: 4,
      }]
    },
    options: {
      ...chartDefaults(),
      scales: {
        ...chartDefaults().scales,
        y: {
          ...chartDefaults().scales.y,
          min: 0, max: 100,
          ticks: {
            ...chartDefaults().scales.y.ticks,
            callback: v => v + '%'
          }
        }
      }
    }
  });
}

/* ─────────────────────────────────────────────────
   3. POINT DIFFERENTIAL — Bar chart
   ───────────────────────────────────────────────── */
function renderPointDiffChart() {
  destroyChart('pointDiff');
  const canvas = document.getElementById('chartPointDiff');
  if (!canvas) return;

  const teams = S.leagueTeams.filter(t => t.played > 0);
  if (!teams.length) { showNoData('chartPointDiff'); return; }

  const labels = teams.map(t => t.name);
  const diffs  = teams.map(t => t.pf - t.pa);

  _charts['pointDiff'] = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Point Differential',
        data: diffs,
        backgroundColor: diffs.map(d => d >= 0 ? alpha('#22C55E', 0.8) : alpha('#EF4444', 0.8)),
        borderColor:      diffs.map(d => d >= 0 ? '#22C55E' : '#EF4444'),
        borderWidth: 1,
        borderRadius: 4,
      }]
    },
    options: chartDefaults()
  });
}

/* ─────────────────────────────────────────────────
   4. SEASON SCORING TREND — from match history
   ───────────────────────────────────────────────── */
function renderScoringTrendChart() {
  destroyChart('scoreTrend');
  const canvas = document.getElementById('chartScoreTrend');
  if (!canvas) return;

  const history = [...S.matchHistory].reverse(); // oldest first
  if (history.length < 2) { showNoData('chartScoreTrend'); return; }

  const labels  = history.map((m, i) => `G${i + 1}: ${m.teamA} v ${m.teamB}`);
  const scoresA = history.map(m => m.scoreA);
  const scoresB = history.map(m => m.scoreB);
  const avgs    = history.map((_, i) => {
    const slice = history.slice(0, i + 1);
    const total = slice.reduce((s, m) => s + m.scoreA + m.scoreB, 0);
    return Math.round(total / (slice.length * 2));
  });

  _charts['scoreTrend'] = new Chart(canvas, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Team A Score',
          data: scoresA,
          borderColor: '#E8580A',
          backgroundColor: alpha('#E8580A', 0.1),
          pointBackgroundColor: '#E8580A',
          tension: 0.3, fill: false, pointRadius: 4,
        },
        {
          label: 'Team B Score',
          data: scoresB,
          borderColor: '#3B82F6',
          backgroundColor: alpha('#3B82F6', 0.1),
          pointBackgroundColor: '#3B82F6',
          tension: 0.3, fill: false, pointRadius: 4,
        },
        {
          label: 'Avg Score',
          data: avgs,
          borderColor: '#888',
          borderDash: [6, 3],
          pointRadius: 0,
          tension: 0.3, fill: false,
        },
      ]
    },
    options: {
      ...chartDefaults(),
      scales: {
        ...chartDefaults().scales,
        x: {
          ...chartDefaults().scales.x,
          ticks: {
            ...chartDefaults().scales.x.ticks,
            maxRotation: 45,
            callback: function(val, idx) {
              const lbl = this.getLabelForValue(val);
              return lbl.length > 12 ? lbl.slice(0, 12) + '…' : lbl;
            }
          }
        }
      }
    }
  });
}

/* ─────────────────────────────────────────────────
   5. TOP SCORERS — Horizontal bar across all history
   ───────────────────────────────────────────────── */
function renderTopScorersChart() {
  destroyChart('topScorers');
  const canvas = document.getElementById('chartTopScorers');
  if (!canvas) return;

  // Aggregate all player stats from match history
  const playerMap = {};
  S.matchHistory.forEach(m => {
    [...(m.playersA || []), ...(m.playersB || [])].forEach(p => {
      const key = p.name;
      if (!playerMap[key]) playerMap[key] = { pts: 0, ast: 0, reb: 0, stl: 0, games: 0 };
      playerMap[key].pts  += p.pts;
      playerMap[key].ast  += p.ast;
      playerMap[key].reb  += p.reb;
      playerMap[key].stl  += p.stl;
      playerMap[key].games++;
    });
  });

  const entries = Object.entries(playerMap)
    .filter(([, v]) => v.pts > 0)
    .sort(([, a], [, b]) => b.pts - a.pts)
    .slice(0, 10);

  if (!entries.length) { showNoData('chartTopScorers'); return; }

  const labels = entries.map(([name]) => name);
  const pts    = entries.map(([, v]) => v.pts);
  const ast    = entries.map(([, v]) => v.ast);
  const reb    = entries.map(([, v]) => v.reb);

  _charts['topScorers'] = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'Points',   data: pts, backgroundColor: alpha('#E8580A', 0.85), borderRadius: 3 },
        { label: 'Assists',  data: ast, backgroundColor: alpha('#22C55E', 0.8),  borderRadius: 3 },
        { label: 'Rebounds', data: reb, backgroundColor: alpha('#3B82F6', 0.8),  borderRadius: 3 },
      ]
    },
    options: {
      ...chartDefaults(),
      indexAxis: 'y',
      scales: {
        x: { ...chartDefaults().scales.x, stacked: false },
        y: { ...chartDefaults().scales.y, stacked: false },
      }
    }
  });
}

/* ─────────────────────────────────────────────────
   SUMMARY STATS CARDS
   ───────────────────────────────────────────────── */
function renderAnalyticsSummary() {
  const el = document.getElementById('analyticsSummary');
  if (!el) return;

  const history = S.matchHistory;
  const totalGames = history.length;
  const totalPts   = history.reduce((s, m) => s + m.scoreA + m.scoreB, 0);
  const avgScore   = totalGames ? Math.round(totalPts / (totalGames * 2)) : 0;
  const highGame   = history.reduce((best, m) => {
    const tot = m.scoreA + m.scoreB;
    return tot > (best?.total || 0) ? { total: tot, label: `${m.teamA} vs ${m.teamB}` } : best;
  }, null);

  // Aggregate all players
  const allPlayers = {};
  history.forEach(m => {
    [...(m.playersA || []), ...(m.playersB || [])].forEach(p => {
      if (!allPlayers[p.name]) allPlayers[p.name] = { pts: 0, games: 0 };
      allPlayers[p.name].pts   += p.pts;
      allPlayers[p.name].games++;
    });
  });
  const topScorer = Object.entries(allPlayers).sort(([,a],[,b]) => b.pts - a.pts)[0];

  el.innerHTML = `
    <div class="analytics-cards">
      <div class="ac-card">
        <div class="ac-num" style="color:var(--orange)">${totalGames}</div>
        <div class="ac-lbl">Matches Played</div>
      </div>
      <div class="ac-card">
        <div class="ac-num" style="color:var(--gold)">${avgScore}</div>
        <div class="ac-lbl">Avg Score / Team</div>
      </div>
      <div class="ac-card">
        <div class="ac-num" style="color:var(--green)">${highGame ? highGame.total : '—'}</div>
        <div class="ac-lbl">Highest Combined Score</div>
        ${highGame ? `<div class="ac-sub">${highGame.label}</div>` : ''}
      </div>
      <div class="ac-card">
        <div class="ac-num" style="color:var(--orange)">${topScorer ? topScorer[1].pts : '—'}</div>
        <div class="ac-lbl">Top Season Scorer</div>
        ${topScorer ? `<div class="ac-sub">${topScorer[0]}</div>` : ''}
      </div>
    </div>`;
}

/* ─────────────────────────────────────────────────
   NO DATA PLACEHOLDER
   ───────────────────────────────────────────────── */
function showNoData(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const parent = canvas.parentElement;
  canvas.style.display = 'none';
  const msg = document.createElement('div');
  msg.className = 'chart-empty';
  msg.textContent = 'No data yet — save some matches first.';
  parent.appendChild(msg);
}

/* ─────────────────────────────────────────────────
   MAIN RENDER — called when Analytics panel opens
   ───────────────────────────────────────────────── */
function renderAnalytics() {
  // Reset any hidden canvases
  document.querySelectorAll('#p-analytics canvas').forEach(c => {
    c.style.display = 'block';
  });
  document.querySelectorAll('.chart-empty').forEach(e => e.remove());

  renderAnalyticsSummary();
  renderTeamPerformanceChart();
  renderWinLossChart();
  renderPointDiffChart();
  renderScoringTrendChart();
  renderTopScorersChart();
}
