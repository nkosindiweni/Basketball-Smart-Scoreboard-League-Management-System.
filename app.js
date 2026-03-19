/* ═══════════════════════════════════════════════
   BBL SUPER SIX — MAIN APPLICATION LOGIC
   app.js
   ═══════════════════════════════════════════════
   Handles: clocks, scoring, players, league table,
   history, sponsors, setup, TV display, navigation.

   Depends on:  db.js  (S, saveState, helpers)
                fixtures.js  (generateFixtures, etc.)
   ═══════════════════════════════════════════════ */

'use strict';

/* ── CLOCK INTERVALS ───────────────────────────── */
let clockInterval = null;
let shotInterval  = null;

/* ─────────────────────────────────────────────────
   UTILITIES
   ───────────────────────────────────────────────── */

/** Format seconds as M:SS */
function formatTime(totalSeconds) {
  const m  = Math.floor(totalSeconds / 60);
  const sc = totalSeconds % 60;
  return `${m}:${sc < 10 ? '0' : ''}${sc}`;
}

/* ─────────────────────────────────────────────────
   GAME CLOCK
   ───────────────────────────────────────────────── */

function startClock() {
  if (S.clockRunning) return;
  S.clockRunning = true;
  clockInterval = setInterval(() => {
    if (S.clockSecs > 0) {
      S.clockSecs--;
      updateClockDisplay();
    } else {
      stopClock();
    }
  }, 1000);
}

function stopClock() {
  S.clockRunning = false;
  clearInterval(clockInterval);
  saveState();
}

function resetClock(minutes) {
  stopClock();
  S.clockSecs = (minutes || 10) * 60;
  updateClockDisplay();
}

function updateClockDisplay() {
  const t = formatTime(S.clockSecs);
  document.getElementById('clockDisplay').textContent = t;
  document.getElementById('tvClock').textContent      = t;
}

/* ─────────────────────────────────────────────────
   SHOT CLOCK
   ───────────────────────────────────────────────── */

function startShot() {
  if (S.shotRunning) return;
  S.shotRunning = true;
  shotInterval = setInterval(() => {
    if (S.shotSecs > 0) {
      S.shotSecs--;
      updateShotDisplay();
    } else {
      clearInterval(shotInterval);
      S.shotRunning = false;
      document.getElementById('shotDisplay').classList.add('warning');
    }
  }, 1000);
}

function resetShot() {
  clearInterval(shotInterval);
  S.shotRunning = false;
  S.shotSecs = 24;
  document.getElementById('shotDisplay').classList.remove('warning');
  updateShotDisplay();
}

function updateShotDisplay() {
  document.getElementById('shotDisplay').textContent = S.shotSecs;
  document.getElementById('tvShot').textContent      = S.shotSecs;
  if (S.shotSecs <= 5) {
    document.getElementById('shotDisplay').classList.add('warning');
  } else {
    document.getElementById('shotDisplay').classList.remove('warning');
  }
}

/* ─────────────────────────────────────────────────
   SCORING & FOULS
   ───────────────────────────────────────────────── */

function addScore(team, points) {
  if (team === 'A') S.scoreA = Math.max(0, S.scoreA + points);
  else              S.scoreB = Math.max(0, S.scoreB + points);
  updateScoreDisplay();
  saveState();
}

function addFoul(team, n) {
  if (team === 'A') S.foulsA = Math.max(0, S.foulsA + n);
  else              S.foulsB = Math.max(0, S.foulsB + n);
  updateFoulDisplay();
  saveState();
}

function updateScoreDisplay() {
  document.getElementById('scoreA').textContent  = S.scoreA;
  document.getElementById('scoreB').textContent  = S.scoreB;
  document.getElementById('tvScoreA').textContent = S.scoreA;
  document.getElementById('tvScoreB').textContent = S.scoreB;
}

function updateFoulDisplay() {
  document.getElementById('foulsA').textContent = S.foulsA;
  document.getElementById('foulsB').textContent = S.foulsB;
  renderTVFouls();
}

function renderTVFouls() {
  ['A', 'B'].forEach(t => {
    const count = S['fouls' + t];
    const el    = document.getElementById('tvFouls' + t);
    el.innerHTML = '';
    for (let i = 0; i < 5; i++) {
      const dot = document.createElement('div');
      dot.className = 'tv-fdot' + (i < count ? ' on' : '');
      el.appendChild(dot);
    }
  });
}

/* ─────────────────────────────────────────────────
   QUARTERS
   ───────────────────────────────────────────────── */

function setQuarter(q) {
  S.quarter = q;
  document.querySelectorAll('.qb').forEach(b => b.classList.remove('active'));
  document.getElementById('qb' + q).classList.add('active');

  const labels = ['Q1', 'Q2', 'Q3', 'Q4', 'OT'];
  document.getElementById('tvQuarter').textContent = labels[q - 1] || 'Q' + q;
  saveState();
}

/* ─────────────────────────────────────────────────
   PLAYERS
   ───────────────────────────────────────────────── */

function addPlayer() {
  const num  = document.getElementById('playerNum').value.trim()  || '0';
  const name = document.getElementById('playerName').value.trim();
  if (!name) return;

  const player = { num, name, pts: 0, ast: 0, reb: 0, stl: 0, fouls: 0 };

  if (S.currentPlayerTeam === 'A') S.playersA.push(player);
  else                              S.playersB.push(player);

  document.getElementById('playerName').value = '';
  document.getElementById('playerNum').value  = '';

  renderPlayerTable();
  saveState();
}

function adjustStat(team, index, stat, delta) {
  const roster = team === 'A' ? S.playersA : S.playersB;
  if (stat === 'fouls') {
    roster[index].fouls = Math.min(6, Math.max(0, roster[index].fouls + delta));
  } else {
    roster[index][stat] = Math.max(0, roster[index][stat] + delta);
  }
  renderPlayerTable();
  updateMVP();
  saveState();
}

function removePlayer(team, index) {
  if (team === 'A') S.playersA.splice(index, 1);
  else              S.playersB.splice(index, 1);
  renderPlayerTable();
  saveState();
}

function switchPlayerTeam(team, btn) {
  S.currentPlayerTeam = team;
  document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderPlayerTable();
}

function renderPlayerTable() {
  const team    = S.currentPlayerTeam;
  const players = team === 'A' ? S.playersA : S.playersB;
  const el      = document.getElementById('playerTableContainer');

  if (!players.length) {
    el.innerHTML = '<div class="empty-state">No players added yet.</div>';
    updateMVP();
    return;
  }

  const maxPts = Math.max(...players.map(p => p.pts));

  /* Build stat adjuster cell */
  const sc = (t, i, stat) =>
    `<div class="stat-cell">
       <button class="stat-adj" onclick="adjustStat('${t}',${i},'${stat}',-1)">−</button>
       <span class="stat-val">${players[i][stat]}</span>
       <button class="stat-adj" onclick="adjustStat('${t}',${i},'${stat}',1)">+</button>
     </div>`;

  /* Build foul dots */
  const foulDots = (n) =>
    `<div class="foul-dots">
       ${[...Array(6)].map((_, i) =>
         `<span class="fdot${i < n ? ' on' : ''}"></span>`
       ).join('')}
     </div>`;

  let html = `
    <div style="overflow-x:auto">
    <table class="player-table">
      <thead>
        <tr>
          <th>#</th><th>NAME</th><th>PTS</th><th>AST</th>
          <th>REB</th><th>STL</th><th>FOULS</th><th></th>
        </tr>
      </thead>
      <tbody>`;

  players.forEach((p, i) => {
    const isMVP = players.length > 1 && p.pts === maxPts && p.pts > 0;
    html += `
      <tr>
        <td style="color:var(--orange);font-weight:600">${p.num}</td>
        <td>
          ${p.name}
          ${isMVP ? '<span class="mvp-badge">MVP</span>' : ''}
        </td>
        <td>${sc(team, i, 'pts')}</td>
        <td>${sc(team, i, 'ast')}</td>
        <td>${sc(team, i, 'reb')}</td>
        <td>${sc(team, i, 'stl')}</td>
        <td>
          ${foulDots(p.fouls)}
          <div style="display:flex;gap:3px;margin-top:3px">
            <button class="stat-adj" onclick="adjustStat('${team}',${i},'fouls',-1)">−</button>
            <button class="stat-adj" onclick="adjustStat('${team}',${i},'fouls',1)">+</button>
          </div>
        </td>
        <td>
          <button onclick="removePlayer('${team}',${i})"
            style="background:none;border:none;color:var(--red);cursor:pointer;font-size:14px">
            ✕
          </button>
        </td>
      </tr>`;
  });

  /* Totals row */
  const tot = (k) => players.reduce((s, p) => s + p[k], 0);
  html += `
    <tr style="border-top:1px solid #444">
      <td colspan="2" style="color:var(--orange);font-size:10px;letter-spacing:1px">TEAM TOTAL</td>
      <td style="font-weight:500">${tot('pts')}</td>
      <td style="font-weight:500">${tot('ast')}</td>
      <td style="font-weight:500">${tot('reb')}</td>
      <td style="font-weight:500">${tot('stl')}</td>
      <td></td><td></td>
    </tr>`;

  html += `</tbody></table></div>`;
  el.innerHTML = html;

  updateMVP();
}

function updateMVP() {
  const all = [...S.playersA, ...S.playersB];
  const el  = document.getElementById('mvpDisplay');

  if (!all.length || Math.max(...all.map(p => p.pts)) === 0) {
    el.innerHTML = '<span class="muted-text">Stats will show MVP after players score.</span>';
    return;
  }

  const sorted = [...all].sort((a, b) => b.pts - a.pts);
  const mvp    = sorted[0];

  el.innerHTML = `
    <div style="display:flex;align-items:center;gap:12px">
      <div style="width:42px;height:42px;border-radius:50%;background:var(--gold);
                  display:flex;align-items:center;justify-content:center;
                  font-family:var(--font-display);font-size:20px;color:#000">
        ${mvp.num}
      </div>
      <div>
        <div style="font-family:var(--font-display);font-size:18px;letter-spacing:1px">
          ${mvp.name} <span class="mvp-badge">MVP</span>
        </div>
        <div class="muted-text" style="margin-top:2px">
          ${mvp.pts} PTS · ${mvp.ast} AST · ${mvp.reb} REB · ${mvp.stl} STL
        </div>
      </div>
    </div>
    ${sorted.length > 1
      ? `<div class="muted-text" style="margin-top:8px">
           2nd: ${sorted[1].name} — ${sorted[1].pts} PTS
           ${sorted.length > 2 ? ` &nbsp;|&nbsp; 3rd: ${sorted[2].name} — ${sorted[2].pts} PTS` : ''}
         </div>`
      : ''}`;
}

function clearStats() {
  if (!confirm('Clear all player stats for this match?')) return;
  [...S.playersA, ...S.playersB].forEach(p => {
    p.pts = p.ast = p.reb = p.stl = p.fouls = 0;
  });
  renderPlayerTable();
  saveState();
}

function exportStats() {
  const all = [...S.playersA, ...S.playersB];
  if (!all.length) { alert('No player stats to export.'); return; }

  const date = new Date().toLocaleDateString();
  const lines = [
    `=== ${S.league} ===`,
    `Match: ${S.teamA} ${S.scoreA} – ${S.scoreB} ${S.teamB}`,
    `Date: ${date}   Venue: ${S.venue}`,
    '',
    `--- ${S.teamA} Players ---`,
    'Name\t#\tPTS\tAST\tREB\tSTL\tFOULS',
    ...S.playersA.map(p => `${p.name}\t${p.num}\t${p.pts}\t${p.ast}\t${p.reb}\t${p.stl}\t${p.fouls}`),
    '',
    `--- ${S.teamB} Players ---`,
    'Name\t#\tPTS\tAST\tREB\tSTL\tFOULS',
    ...S.playersB.map(p => `${p.name}\t${p.num}\t${p.pts}\t${p.ast}\t${p.reb}\t${p.stl}\t${p.fouls}`),
  ];

  const mvp = [...all].sort((a, b) => b.pts - a.pts)[0];
  lines.push('', `MVP: ${mvp.name} — ${mvp.pts} PTS, ${mvp.ast} AST, ${mvp.reb} REB`);

  const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
  const a    = document.createElement('a');
  a.href     = URL.createObjectURL(blob);
  a.download = `BBL_Stats_${S.teamA}_vs_${S.teamB}_${date.replace(/\//g, '-')}.txt`;
  a.click();
}

/* ─────────────────────────────────────────────────
   LEAGUE TABLE
   ───────────────────────────────────────────────── */

function renderLeagueTable() {
  const teams = getSortedLeagueTable();
  const tbody = document.getElementById('leagueTableBody');

  tbody.innerHTML = teams.map((t, i) => {
    const pts  = t.won * 2;
    const diff = t.pf - t.pa;
    const rankClass = i < 3 ? ` rank-${i + 1}` : '';

    return `
      <tr>
        <td><div class="rank-badge${rankClass}">${i + 1}</div></td>
        <td style="font-weight:500">${t.name}</td>
        <td>${t.played}</td>
        <td>${t.won}</td>
        <td>${t.lost}</td>
        <td>${t.pf}</td>
        <td>${t.pa}</td>
        <td style="color:${diff > 0 ? 'var(--green)' : diff < 0 ? 'var(--red)' : 'var(--muted)'}">
          ${diff > 0 ? '+' : ''}${diff}
        </td>
        <td style="font-weight:500;color:var(--orange)">${pts}</td>
      </tr>`;
  }).join('');
}

/* ─────────────────────────────────────────────────
   MATCH HISTORY
   ───────────────────────────────────────────────── */

function saveMatch() {
  const now  = new Date();
  const date = now.toLocaleDateString('en-ZA', { day: '2-digit', month: 'short', year: 'numeric' });
  const time = now.toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' });

  const match = {
    date, time,
    teamA:  S.teamA,
    teamB:  S.teamB,
    scoreA: S.scoreA,
    scoreB: S.scoreB,
    foulsA: S.foulsA,
    foulsB: S.foulsB,
    quarter: 'Q' + S.quarter,
    venue:  S.venue,
    league: S.league,
    playersA: JSON.parse(JSON.stringify(S.playersA)),
    playersB: JSON.parse(JSON.stringify(S.playersB)),
  };

  S.matchHistory.unshift(match);
  updateLeagueFromMatch(match);
  renderHistory();
  renderLeagueTable();
  saveState();
  alert('Match saved! League table updated.');
}

function renderHistory() {
  const el = document.getElementById('historyContainer');

  if (!S.matchHistory.length) {
    el.innerHTML = '<div class="empty-state">No matches saved yet.<br>Complete a game and tap Save Match.</div>';
    return;
  }

  el.innerHTML = S.matchHistory.map((m, i) => {
    const allPlayers = [...(m.playersA || []), ...(m.playersB || [])];
    const topScorers = [...allPlayers]
      .sort((a, b) => b.pts - a.pts)
      .slice(0, 3)
      .map(p => `${p.name} ${p.pts}pts`)
      .join(' · ');

    const winner =
      m.scoreA > m.scoreB ? `WIN: ${m.teamA}` :
      m.scoreB > m.scoreA ? `WIN: ${m.teamB}` : 'DRAW';

    return `
      <div class="history-item">
        <div class="history-header">
          <div class="history-matchup">${m.teamA} vs ${m.teamB}</div>
          <div class="history-score">${m.scoreA} – ${m.scoreB}</div>
        </div>
        <div class="history-meta">
          <span>📅 ${m.date} ${m.time}</span>
          <span>📍 ${m.venue}</span>
          <span>🏆 ${m.league}</span>
          <span>${m.quarter}</span>
          <span style="color:var(--green)">${winner}</span>
        </div>
        ${topScorers
          ? `<div class="muted-text" style="margin-top:5px">Top: ${topScorers}</div>`
          : ''}
        <button
          onclick="deleteMatch(${i})"
          style="background:none;border:none;color:var(--red);font-size:11px;cursor:pointer;margin-top:6px">
          Remove
        </button>
      </div>`;
  }).join('');
}

function deleteMatch(index) {
  if (!confirm('Delete this match record?')) return;
  S.matchHistory.splice(index, 1);
  renderHistory();
  saveState();
}

function clearHistory() {
  if (!confirm('Clear all match history? This cannot be undone.')) return;
  S.matchHistory = [];
  renderHistory();
  saveState();
}

function clearLeague() {
  if (!confirm('Reset all league standings?')) return;
  S.leagueTeams.forEach(t => {
    t.played = t.won = t.lost = t.pf = t.pa = 0;
  });
  renderLeagueTable();
  saveState();
}

/* ─────────────────────────────────────────────────
   SPONSORS
   ───────────────────────────────────────────────── */

function renderSponsors() {
  const sponsors = S.sponsors.length ? S.sponsors : ['BBL SUPER SIX'];

  // Double the list so the animation loops seamlessly
  const doubled = [...sponsors, ...sponsors];
  const makeItem = (cls) =>
    doubled.map(s => `<span class="${cls}">★ ${s}</span>`).join('');

  document.getElementById('sponsorTrack').innerHTML =
    makeItem('sponsor-item');

  document.getElementById('tvSponsorTrack').innerHTML =
    makeItem('tv-sponsor-item');

  renderSponsorList();
}

function addSponsor() {
  const val = document.getElementById('sponsorInput').value.trim().toUpperCase();
  if (!val) return;
  S.sponsors.push(val);
  document.getElementById('sponsorInput').value = '';
  renderSponsors();
  saveState();
}

function removeSponsor(index) {
  S.sponsors.splice(index, 1);
  renderSponsors();
  saveState();
}

function renderSponsorList() {
  const el = document.getElementById('sponsorList');
  if (!el) return;
  el.innerHTML = S.sponsors.map((s, i) => `
    <div class="tag">
      <span>${s}</span>
      <button class="remove-btn" onclick="removeSponsor(${i})">✕</button>
    </div>`).join('');
}

/* ─────────────────────────────────────────────────
   LEAGUE TEAMS (setup)
   ───────────────────────────────────────────────── */

function addLeagueTeam() {
  const val = document.getElementById('leagueTeamInput').value.trim();
  if (!val) return;
  if (!S.leagueTeams.find(t => t.name.toLowerCase() === val.toLowerCase())) {
    S.leagueTeams.push({ name: val, played: 0, won: 0, lost: 0, pf: 0, pa: 0 });
  }
  document.getElementById('leagueTeamInput').value = '';
  renderLeagueTeamList();
  renderLeagueTable();
  saveState();
}

function removeLeagueTeam(index) {
  if (!confirm('Remove this team from the league?')) return;
  S.leagueTeams.splice(index, 1);
  renderLeagueTeamList();
  renderLeagueTable();
  saveState();
}

function renderLeagueTeamList() {
  const el = document.getElementById('leagueTeamList');
  if (!el) return;
  el.innerHTML = S.leagueTeams.map((t, i) => `
    <div class="tag">
      <span>${t.name}</span>
      <button class="remove-btn" onclick="removeLeagueTeam(${i})">✕</button>
    </div>`).join('');
}

/* ─────────────────────────────────────────────────
   SETUP / SETTINGS
   ───────────────────────────────────────────────── */

function updateTeamNames() {
  const a = document.getElementById('setupTeamA').value || 'Team A';
  const b = document.getElementById('setupTeamB').value || 'Team B';

  document.getElementById('teamNameA').textContent = a.toUpperCase();
  document.getElementById('teamNameB').textContent = b.toUpperCase();
  document.getElementById('tvTeamA').textContent   = a.toUpperCase();
  document.getElementById('tvTeamB').textContent   = b.toUpperCase();
  document.getElementById('tabTeamA').textContent  = a.toUpperCase();
  document.getElementById('tabTeamB').textContent  = b.toUpperCase();
}

function applySetup() {
  S.teamA  = document.getElementById('setupTeamA').value || 'Lions';
  S.teamB  = document.getElementById('setupTeamB').value || 'Tigers';
  S.league = document.getElementById('setupLeague').value || 'BBL Super Six';
  S.venue  = document.getElementById('setupVenue').value  || 'Main Arena';

  document.getElementById('tvLeagueName').textContent = S.league.toUpperCase();
  updateTeamNames();
  saveState();
  alert('Settings applied!');
}

function resetMatch() {
  if (!confirm('Reset match scores, fouls and clock?')) return;
  S.scoreA = S.scoreB = S.foulsA = S.foulsB = 0;
  S.quarter = 1;
  S.clockSecs = 600;
  S.clockRunning = false;
  updateScoreDisplay();
  updateFoulDisplay();
  updateClockDisplay();
  setQuarter(1);
  saveState();
}

/* ─────────────────────────────────────────────────
   TV DISPLAY
   ───────────────────────────────────────────────── */

function openTV() {
  document.getElementById('tvOverlay').classList.add('active');
}

function closeTV() {
  document.getElementById('tvOverlay').classList.remove('active');
}

/* ─────────────────────────────────────────────────
   NAVIGATION
   ───────────────────────────────────────────────── */

function showPanel(id, btn) {
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nb').forEach(b => b.classList.remove('active'));

  document.getElementById('p-' + id).classList.add('active');
  btn.classList.add('active');

  if (id === 'players')   renderPlayerTable();
  if (id === 'league')    renderLeagueTable();
  if (id === 'fixtures')  renderFixtures();
  if (id === 'history')   renderHistory();
  if (id === 'analytics') renderAnalytics();
  if (id === 'setup')   { renderSponsorList(); renderLeagueTeamList(); }
}

/* ─────────────────────────────────────────────────
   INITIALISE
   ───────────────────────────────────────────────── */

function init() {
  // Restore setup fields
  document.getElementById('setupTeamA').value = S.teamA;
  document.getElementById('setupTeamB').value = S.teamB;
  document.getElementById('setupLeague').value = S.league;
  document.getElementById('setupVenue').value  = S.venue;

  // Restore fixture defaults
  document.getElementById('fxStart').value = new Date().toISOString().slice(0, 10);
  document.getElementById('fxVenue').value = S.venue;

  // Sync all displays
  updateTeamNames();
  updateScoreDisplay();
  updateFoulDisplay();
  updateClockDisplay();
  updateShotDisplay();
  setQuarter(S.quarter);

  document.getElementById('tvLeagueName').textContent = S.league.toUpperCase();

  renderSponsors();
  renderLeagueTable();
  renderHistory();
  renderFixtures();
  renderPlayerTable();
  renderTVFouls();
}

// Run on page load
window.addEventListener('DOMContentLoaded', init);
