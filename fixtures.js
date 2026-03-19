/* ═══════════════════════════════════════════════
   BBL SUPER SIX — FIXTURES GENERATOR
   fixtures.js
   ═══════════════════════════════════════════════
   Generates round-robin schedules (single or
   double) from the current league teams list.
   ═══════════════════════════════════════════════ */

/**
 * Build a round-robin schedule for `teams`.
 * Uses the "circle method" – one team is fixed,
 * the others rotate each round.
 *
 * @param {string[]} teams
 * @param {'single'|'double'} format
 * @returns {Array<Array<[string, string]>>}  rounds → matches
 */
function buildRoundRobin(teams, format) {
  const list = [...teams];

  // Bye if odd number of teams
  if (list.length % 2 !== 0) list.push('BYE');

  const half   = list.length / 2;
  const rounds = [];
  const rotatable = [...list];

  for (let r = 0; r < list.length - 1; r++) {
    const round = [];
    for (let i = 0; i < half; i++) {
      const home = rotatable[i];
      const away = rotatable[list.length - 1 - i];
      if (home !== 'BYE' && away !== 'BYE') {
        round.push([home, away]);
      }
    }
    rounds.push(round);

    // Rotate: keep index 0 fixed, shift the rest
    rotatable.splice(1, 0, rotatable.pop());
  }

  // Double round-robin: add a reversed copy
  if (format === 'double') {
    const reversed = rounds.map(round =>
      round.map(([h, a]) => [a, h])
    );
    return [...rounds, ...reversed];
  }

  return rounds;
}

/**
 * Generate fixtures and store them in S.fixtures.
 * Called when the operator clicks "Generate Fixtures".
 */
function generateFixtures() {
  const teams = S.leagueTeams.map(t => t.name);

  if (teams.length < 2) {
    alert('Please add at least 2 teams in Setup before generating fixtures.');
    return;
  }

  const startVal = document.getElementById('fxStart').value;
  const gap      = parseInt(document.getElementById('fxGap').value, 10) || 7;
  const venue    = document.getElementById('fxVenue').value.trim() || S.venue || 'Main Arena';
  const format   = document.getElementById('fxFormat').value;

  const startDate = startVal ? new Date(startVal) : new Date();
  const rounds    = buildRoundRobin(teams, format);

  const fixtures = [];
  let currentDate = new Date(startDate);

  rounds.forEach((round, roundIndex) => {
    round.forEach(([home, away]) => {
      fixtures.push({
        id:        Date.now() + Math.random(),   // unique ID
        round:     roundIndex + 1,
        home,
        away,
        date:      currentDate.toISOString().slice(0, 10),
        venue,
        status:    'scheduled',  // 'scheduled' | 'live' | 'completed'
        homeScore: null,
        awayScore: null,
      });
      // Advance date by gap days for each game
      currentDate = new Date(currentDate.getTime() + gap * 86_400_000);
    });
  });

  S.fixtures = fixtures;
  renderFixtures();
  saveState();
}

/**
 * Clear all fixtures after confirmation.
 */
function clearFixtures() {
  if (!confirm('Clear all fixtures? This cannot be undone.')) return;
  S.fixtures = [];
  renderFixtures();
  saveState();
}

/**
 * Render the full fixtures panel into #fixturesContainer.
 */
function renderFixtures() {
  const container = document.getElementById('fixturesContainer');
  if (!container) return;

  if (!S.fixtures.length) {
    container.innerHTML = `
      <div class="empty-state">
        No fixtures generated yet.<br>
        Add teams in Setup, then use the generator above.
      </div>`;
    return;
  }

  // Stats bar
  const total     = S.fixtures.length;
  const completed = S.fixtures.filter(f => f.status === 'completed').length;
  const live      = S.fixtures.filter(f => f.status === 'live').length;
  const remaining = total - completed;

  let html = `<div class="fx-stats-row">
    <div class="fx-stat-box">
      <div class="fx-stat-num" style="color:var(--orange)">${total}</div>
      <div class="fx-stat-lbl">TOTAL</div>
    </div>
    <div class="fx-stat-box">
      <div class="fx-stat-num" style="color:var(--green)">${completed}</div>
      <div class="fx-stat-lbl">COMPLETED</div>
    </div>
    <div class="fx-stat-box">
      <div class="fx-stat-num" style="color:var(--gold)">${remaining}</div>
      <div class="fx-stat-lbl">REMAINING</div>
    </div>
    ${live ? `<div class="fx-stat-box">
      <div class="fx-stat-num" style="color:var(--red)">${live}</div>
      <div class="fx-stat-lbl">LIVE</div>
    </div>` : ''}
  </div>`;

  // Group by round
  const byRound = {};
  S.fixtures.forEach(fx => {
    if (!byRound[fx.round]) byRound[fx.round] = [];
    byRound[fx.round].push(fx);
  });

  Object.keys(byRound)
    .sort((a, b) => Number(a) - Number(b))
    .forEach(round => {
      html += `<div class="round-header">ROUND ${round}</div>`;
      html += `<div style="overflow-x:auto">
        <table class="fixture-table">
          <thead>
            <tr>
              <th style="width:76px">DATE</th>
              <th>HOME</th>
              <th style="width:90px">SCORE</th>
              <th>AWAY</th>
              <th style="width:80px">VENUE</th>
              <th style="width:78px">STATUS</th>
            </tr>
          </thead>
          <tbody>`;

      byRound[round].forEach(fx => {
        const statusClass =
          fx.status === 'completed' ? 'fx-done' :
          fx.status === 'live'      ? 'fx-live' : 'fx-sched';

        html += `<tr>
          <td style="font-size:11px;color:var(--muted)">${fx.date}</td>
          <td style="font-weight:500">${fx.home}</td>
          <td>
            <div class="fx-score-wrap">
              <input
                class="fx-score-input"
                type="number" min="0"
                value="${fx.homeScore !== null ? fx.homeScore : ''}"
                placeholder="0"
                onchange="updateFixtureResult(${fx.id}, 'homeScore', this.value); renderFixtures();"
              >
              <span class="fx-sep">–</span>
              <input
                class="fx-score-input"
                type="number" min="0"
                value="${fx.awayScore !== null ? fx.awayScore : ''}"
                placeholder="0"
                onchange="updateFixtureResult(${fx.id}, 'awayScore', this.value); renderFixtures();"
              >
            </div>
          </td>
          <td style="font-weight:500">${fx.away}</td>
          <td style="font-size:11px;color:var(--muted)">${fx.venue}</td>
          <td>
            <select
              class="fx-status-select"
              onchange="updateFixtureResult(${fx.id}, 'status', this.value); renderFixtures();"
            >
              <option value="scheduled" ${fx.status === 'scheduled' ? 'selected' : ''}>Scheduled</option>
              <option value="live"      ${fx.status === 'live'      ? 'selected' : ''}>Live</option>
              <option value="completed" ${fx.status === 'completed' ? 'selected' : ''}>Completed</option>
            </select>
          </td>
        </tr>`;
      });

      html += `</tbody></table></div>`;
    });

  container.innerHTML = html;
}
