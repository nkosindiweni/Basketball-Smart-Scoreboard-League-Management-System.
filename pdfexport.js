/* ═══════════════════════════════════════════════
   BBL SUPER SIX — PDF EXPORT
   pdfexport.js
   ═══════════════════════════════════════════════
   Requires jsPDF (loaded via CDN in index.html)
   Generates two types of PDF:
     1. Post-match report  (exportMatchPDF)
     2. Season report      (exportSeasonPDF)
   ═══════════════════════════════════════════════ */

'use strict';

/* ─────────────────────────────────────────────────
   COLOURS & CONSTANTS
   ───────────────────────────────────────────────── */
const PDF = {
  orange:  [232, 88,  10],
  dark:    [13,  13,  13],
  dgray:   [46,  46,  46],
  mgray:   [100, 100, 100],
  lgray:   [240, 240, 240],
  white:   [255, 255, 255],
  gold:    [245, 184,  0],
  green:   [26,  107,  60],
  red:     [192,  57,  43],
  margin:  14,
  pageW:   210,
  pageH:   297,
  contentW: 182,  // 210 - 2*14
};

/* ─────────────────────────────────────────────────
   HELPERS
   ───────────────────────────────────────────────── */
function newDoc() {
  // jsPDF is loaded globally as window.jsPDF or window.jspdf.jsPDF
  const Ctor = (window.jsPDF) || (window.jspdf && window.jspdf.jsPDF);
  if (!Ctor) { alert('jsPDF not loaded.'); return null; }
  return new Ctor({ orientation: 'portrait', unit: 'mm', format: 'a4' });
}

function setFont(doc, size, style = 'normal', color = PDF.dark) {
  doc.setFontSize(size);
  doc.setFont('helvetica', style);
  doc.setTextColor(...color);
}

function hline(doc, y, color = PDF.lgray, thickness = 0.3) {
  doc.setDrawColor(...color);
  doc.setLineWidth(thickness);
  doc.line(PDF.margin, y, PDF.pageW - PDF.margin, y);
}

function filledRect(doc, x, y, w, h, color) {
  doc.setFillColor(...color);
  doc.rect(x, y, w, h, 'F');
}

function checkNewPage(doc, y, needed = 20) {
  if (y + needed > PDF.pageH - 20) {
    doc.addPage();
    return PDF.margin + 10;
  }
  return y;
}

function pageHeader(doc, subtitle = '') {
  // Orange header bar
  filledRect(doc, 0, 0, PDF.pageW, 18, PDF.orange);
  setFont(doc, 14, 'bold', PDF.white);
  doc.text('BBL SUPER SIX', PDF.margin, 12);
  if (subtitle) {
    setFont(doc, 9, 'normal', PDF.white);
    doc.text(subtitle, PDF.pageW - PDF.margin, 12, { align: 'right' });
  }
  return 24;
}

function pageFooter(doc, pageNum, total) {
  const y = PDF.pageH - 8;
  hline(doc, y - 3, PDF.lgray, 0.3);
  setFont(doc, 8, 'normal', PDF.mgray);
  doc.text(`BBL Super Six  |  Generated ${new Date().toLocaleDateString()}`, PDF.margin, y);
  doc.text(`Page ${pageNum} of ${total}`, PDF.pageW - PDF.margin, y, { align: 'right' });
}

/* ─────────────────────────────────────────────────
   SECTION HEADING
   ───────────────────────────────────────────────── */
function sectionHeading(doc, text, y) {
  y = checkNewPage(doc, y, 14);
  filledRect(doc, PDF.margin, y, PDF.contentW, 8, PDF.dgray);
  setFont(doc, 10, 'bold', PDF.white);
  doc.text(text.toUpperCase(), PDF.margin + 3, y + 5.5);
  return y + 12;
}

/* ─────────────────────────────────────────────────
   TABLE RENDERER
   ───────────────────────────────────────────────── */
function drawTable(doc, y, headers, rows, colWidths) {
  const rowH  = 7;
  const padX  = 2;
  const startX = PDF.margin;

  y = checkNewPage(doc, y, rowH + 4);

  // Header row
  filledRect(doc, startX, y, PDF.contentW, rowH, PDF.dark);
  setFont(doc, 8, 'bold', PDF.white);
  let cx = startX;
  headers.forEach((h, i) => {
    doc.text(h, cx + padX, y + 5);
    cx += colWidths[i];
  });
  y += rowH;

  // Data rows
  rows.forEach((row, ri) => {
    y = checkNewPage(doc, y, rowH + 2);
    const bg = ri % 2 === 0 ? PDF.white : [248, 248, 248];
    filledRect(doc, startX, y, PDF.contentW, rowH, bg);

    // Row border
    doc.setDrawColor(...PDF.lgray);
    doc.setLineWidth(0.2);
    doc.rect(startX, y, PDF.contentW, rowH);

    cx = startX;
    row.forEach((cell, ci) => {
      const isFirst = ci === 0;
      setFont(doc, 8, isFirst ? 'bold' : 'normal', isFirst ? PDF.dark : PDF.mgray);
      doc.text(String(cell ?? ''), cx + padX, y + 5);
      cx += colWidths[ci];
    });
    y += rowH;
  });

  return y + 4;
}

/* ─────────────────────────────────────────────────
   SCORE BOX (big display for match reports)
   ───────────────────────────────────────────────── */
function drawScoreBox(doc, y, teamA, scoreA, teamB, scoreB) {
  const boxH = 28;
  filledRect(doc, PDF.margin, y, PDF.contentW, boxH, [20, 20, 20]);

  // Team A
  setFont(doc, 10, 'bold', [232, 88, 10]);
  doc.text(teamA.toUpperCase(), PDF.margin + 6, y + 10);
  setFont(doc, 28, 'bold', PDF.white);
  doc.text(String(scoreA), PDF.margin + 6, y + 24);

  // VS
  setFont(doc, 9, 'normal', PDF.mgray);
  doc.text('VS', PDF.pageW / 2, y + 16, { align: 'center' });

  // Team B
  setFont(doc, 10, 'bold', [232, 88, 10]);
  doc.text(teamB.toUpperCase(), PDF.pageW - PDF.margin - 6, y + 10, { align: 'right' });
  setFont(doc, 28, 'bold', PDF.white);
  doc.text(String(scoreB), PDF.pageW - PDF.margin - 6, y + 24, { align: 'right' });

  // Winner banner
  const winner = scoreA > scoreB ? teamA : scoreB > scoreA ? teamB : null;
  if (winner) {
    setFont(doc, 8, 'bold', PDF.gold);
    doc.text(`WINNER: ${winner.toUpperCase()}`, PDF.pageW / 2, y + 25, { align: 'center' });
  }

  return y + boxH + 6;
}

/* ─────────────────────────────────────────────────
   1. POST-MATCH REPORT
   ───────────────────────────────────────────────── */
function exportMatchPDF() {
  const doc = newDoc();
  if (!doc) return;

  // If called from history, use most recent match; otherwise use current state
  const useHistory = S.matchHistory.length > 0;
  const match = useHistory ? S.matchHistory[0] : null;

  const teamA   = match ? match.teamA   : S.teamA;
  const teamB   = match ? match.teamB   : S.teamB;
  const scoreA  = match ? match.scoreA  : S.scoreA;
  const scoreB  = match ? match.scoreB  : S.scoreB;
  const playersA = match ? (match.playersA || []) : S.playersA;
  const playersB = match ? (match.playersB || []) : S.playersB;
  const venue   = match ? match.venue   : S.venue;
  const league  = match ? match.league  : S.league;
  const date    = match ? `${match.date} ${match.time}` : new Date().toLocaleString();

  let y = pageHeader(doc, 'MATCH REPORT');

  // Title
  setFont(doc, 16, 'bold', PDF.dark);
  doc.text('Match Report', PDF.margin, y + 2);
  setFont(doc, 9, 'normal', PDF.mgray);
  doc.text(`${league}  |  ${venue}  |  ${date}`, PDF.margin, y + 9);
  y += 16;

  hline(doc, y, PDF.orange, 0.8);
  y += 6;

  // Score box
  y = drawScoreBox(doc, y, teamA, scoreA, teamB, scoreB);

  // Team A stats
  if (playersA.length) {
    y = sectionHeading(doc, `${teamA} — Player Statistics`, y);
    const headers = ['#', 'Player', 'PTS', 'AST', 'REB', 'STL', 'FLS'];
    const rows    = playersA.map(p => [p.num, p.name, p.pts, p.ast, p.reb, p.stl, p.fouls]);
    const totals  = ['', 'TEAM TOTAL',
      playersA.reduce((s,p)=>s+p.pts,0),
      playersA.reduce((s,p)=>s+p.ast,0),
      playersA.reduce((s,p)=>s+p.reb,0),
      playersA.reduce((s,p)=>s+p.stl,0), ''];
    y = drawTable(doc, y, headers, [...rows, totals], [10, 58, 19, 19, 19, 19, 18]);
  }

  // Team B stats
  if (playersB.length) {
    y = sectionHeading(doc, `${teamB} — Player Statistics`, y);
    const headers = ['#', 'Player', 'PTS', 'AST', 'REB', 'STL', 'FLS'];
    const rows    = playersB.map(p => [p.num, p.name, p.pts, p.ast, p.reb, p.stl, p.fouls]);
    const totals  = ['', 'TEAM TOTAL',
      playersB.reduce((s,p)=>s+p.pts,0),
      playersB.reduce((s,p)=>s+p.ast,0),
      playersB.reduce((s,p)=>s+p.reb,0),
      playersB.reduce((s,p)=>s+p.stl,0), ''];
    y = drawTable(doc, y, headers, [...rows, totals], [10, 58, 19, 19, 19, 19, 18]);
  }

  // MVP
  const allPlayers = [...playersA, ...playersB];
  if (allPlayers.length && Math.max(...allPlayers.map(p => p.pts)) > 0) {
    const mvp = [...allPlayers].sort((a, b) => b.pts - a.pts)[0];
    y = checkNewPage(doc, y, 18);
    filledRect(doc, PDF.margin, y, PDF.contentW, 14, [245, 184, 0]);
    setFont(doc, 10, 'bold', PDF.dark);
    doc.text('GAME MVP', PDF.margin + 4, y + 6);
    setFont(doc, 10, 'normal', PDF.dark);
    doc.text(`${mvp.name}  —  #${mvp.num}  |  ${mvp.pts} PTS  ${mvp.ast} AST  ${mvp.reb} REB  ${mvp.stl} STL`, PDF.margin + 4, y + 11);
    y += 18;
  }

  // Add page numbers
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    pageFooter(doc, i, pageCount);
  }

  const fname = `BBL_MatchReport_${teamA}_vs_${teamB}_${new Date().toISOString().slice(0,10)}.pdf`;
  doc.save(fname);
}

/* ─────────────────────────────────────────────────
   2. SEASON REPORT
   ───────────────────────────────────────────────── */
function exportSeasonPDF() {
  const doc = newDoc();
  if (!doc) return;

  let y = pageHeader(doc, 'SEASON REPORT');

  // Title block
  setFont(doc, 18, 'bold', PDF.dark);
  doc.text('Season Report', PDF.margin, y + 2);
  setFont(doc, 9, 'normal', PDF.mgray);
  doc.text(`${S.league}  |  Generated ${new Date().toLocaleDateString()}`, PDF.margin, y + 10);
  y += 18;
  hline(doc, y, PDF.orange, 0.8);
  y += 8;

  // ── LEAGUE TABLE ──
  y = sectionHeading(doc, 'League Standings', y);
  const sorted = getSortedLeagueTable();
  const ltHeaders = ['Rank', 'Team', 'Played', 'Won', 'Lost', 'PF', 'PA', 'Diff', 'Pts'];
  const ltRows = sorted.map((t, i) => [
    i + 1, t.name, t.played, t.won, t.lost, t.pf, t.pa,
    (t.pf - t.pa > 0 ? '+' : '') + (t.pf - t.pa), t.won * 2
  ]);
  y = drawTable(doc, y, ltHeaders, ltRows, [12, 46, 18, 14, 14, 16, 16, 16, 16]);
  y += 4;

  // ── RESULTS SUMMARY ──
  if (S.matchHistory.length) {
    y = sectionHeading(doc, 'Match Results', y);
    const rHeaders = ['Date', 'Home', 'Score', 'Away', 'Venue'];
    const rRows = S.matchHistory.map(m => [
      m.date, m.teamA, `${m.scoreA} – ${m.scoreB}`, m.teamB, m.venue
    ]);
    y = drawTable(doc, y, rHeaders, rRows, [28, 44, 26, 44, 40]);
  }

  // ── SEASON TOP SCORERS ──
  const playerMap = {};
  S.matchHistory.forEach(m => {
    [...(m.playersA || []), ...(m.playersB || [])].forEach(p => {
      if (!playerMap[p.name]) playerMap[p.name] = { pts: 0, ast: 0, reb: 0, stl: 0, games: 0 };
      playerMap[p.name].pts   += p.pts;
      playerMap[p.name].ast   += p.ast;
      playerMap[p.name].reb   += p.reb;
      playerMap[p.name].stl   += p.stl;
      playerMap[p.name].games++;
    });
  });

  const topPlayers = Object.entries(playerMap)
    .filter(([, v]) => v.pts > 0)
    .sort(([, a], [, b]) => b.pts - a.pts)
    .slice(0, 15);

  if (topPlayers.length) {
    y = sectionHeading(doc, 'Season Top Scorers', y);
    const sHeaders = ['Rank', 'Player', 'Games', 'Total PTS', 'Total AST', 'Total REB', 'Avg PTS'];
    const sRows = topPlayers.map(([name, v], i) => [
      i + 1, name, v.games, v.pts, v.ast, v.reb,
      (v.pts / v.games).toFixed(1)
    ]);
    y = drawTable(doc, y, sHeaders, sRows, [14, 50, 18, 20, 20, 20, 20]);
  }

  // ── FIXTURE LIST ──
  if (S.fixtures.length) {
    y = sectionHeading(doc, 'Fixture Schedule', y);
    const fHeaders = ['Rd', 'Date', 'Home', 'Score', 'Away', 'Status'];
    const fRows = S.fixtures.map(fx => [
      fx.round, fx.date, fx.home,
      fx.homeScore !== null ? `${fx.homeScore}–${fx.awayScore}` : 'TBD',
      fx.away,
      fx.status.charAt(0).toUpperCase() + fx.status.slice(1)
    ]);
    y = drawTable(doc, y, fHeaders, fRows, [12, 26, 38, 20, 38, 22]);
  }

  // Page numbers
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    pageFooter(doc, i, pageCount);
  }

  doc.save(`BBL_SeasonReport_${S.league.replace(/\s+/g,'_')}_${new Date().toISOString().slice(0,10)}.pdf`);
}
