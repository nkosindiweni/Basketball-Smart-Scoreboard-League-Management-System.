/* ═══════════════════════════════════════════════
   BBL SUPER SIX — DATABASE / STATE MANAGEMENT
   db.js
   ═══════════════════════════════════════════════
   All data is stored in localStorage under the
   key BBL_DB. Edit DEFAULT_STATE to pre-populate
   teams, sponsors, etc.
   ═══════════════════════════════════════════════ */

const DB_KEY = 'BBL_DB';

/* ── DEFAULT STATE ─────────────────────────────── */
function defaultState() {
  return {
    // Current match
    teamA:   'Lions',
    teamB:   'Tigers',
    league:  'BBL Super Six 2025',
    venue:   'Main Arena',
    scoreA:  0,
    scoreB:  0,
    foulsA:  0,
    foulsB:  0,
    quarter: 1,

    // Clocks
    clockSecs:   600,
    clockRunning: false,
    shotSecs:    24,
    shotRunning: false,

    // Player rosters
    playersA: [],
    playersB: [],
    currentPlayerTeam: 'A',

    // League
    leagueTeams: [
      { name: 'Lions',  played: 0, won: 0, lost: 0, pf: 0, pa: 0 },
      { name: 'Tigers', played: 0, won: 0, lost: 0, pf: 0, pa: 0 },
      { name: 'Hawks',  played: 0, won: 0, lost: 0, pf: 0, pa: 0 },
      { name: 'Sharks', played: 0, won: 0, lost: 0, pf: 0, pa: 0 },
    ],

    // Fixtures
    fixtures: [],

    // History
    matchHistory: [],

    // Sponsors
    sponsors: [
      'MAIN BANK',
      'SPORTS GEAR LTD',
      'LOCAL MOTORS',
      'BBL OFFICIAL',
    ],
  };
}

/* ── LOAD / SAVE ───────────────────────────────── */
function loadState() {
  try {
    const saved = localStorage.getItem(DB_KEY);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.warn('BBL DB: could not load state', e);
  }
  return defaultState();
}

function saveState() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(S));
  } catch (e) {
    console.warn('BBL DB: could not save state', e);
  }
}

/* ── GLOBAL STATE OBJECT ───────────────────────── */
// Accessible by all modules as window.S
window.S = loadState();

/* ── LEAGUE TABLE HELPERS ──────────────────────── */

/**
 * Find or create a team entry in leagueTeams by name.
 */
function findOrCreateTeam(name) {
  let team = S.leagueTeams.find(t => t.name === name);
  if (!team) {
    team = { name, played: 0, won: 0, lost: 0, pf: 0, pa: 0 };
    S.leagueTeams.push(team);
  }
  return team;
}

/**
 * Update league standings after a saved match.
 */
function updateLeagueFromMatch(match) {
  const tA = findOrCreateTeam(match.teamA);
  const tB = findOrCreateTeam(match.teamB);

  tA.played++;
  tB.played++;
  tA.pf += match.scoreA;
  tA.pa += match.scoreB;
  tB.pf += match.scoreB;
  tB.pa += match.scoreA;

  if (match.scoreA > match.scoreB) {
    tA.won++;
    tB.lost++;
  } else if (match.scoreB > match.scoreA) {
    tB.won++;
    tA.lost++;
  }
  // Draw: no win/loss added
}

/**
 * Returns league teams sorted by points, then point diff.
 */
function getSortedLeagueTable() {
  return [...S.leagueTeams].sort((a, b) => {
    const ptsA = a.won * 2;
    const ptsB = b.won * 2;
    if (ptsB !== ptsA) return ptsB - ptsA;
    return (b.pf - b.pa) - (a.pf - a.pa);
  });
}

/**
 * Update the fixture record when a result is entered.
 * Also syncs league table if the match is now complete.
 */
function updateFixtureResult(fixtureId, field, value) {
  const fx = S.fixtures.find(f => f.id === fixtureId);
  if (!fx) return;

  if (field === 'homeScore' || field === 'awayScore') {
    const n = parseInt(value, 10);
    fx[field] = isNaN(n) ? null : n;
  } else {
    fx[field] = value;
  }

  // Auto-mark completed when both scores entered
  if (fx.homeScore !== null && fx.awayScore !== null) {
    fx.status = 'completed';
  }

  saveState();
}
