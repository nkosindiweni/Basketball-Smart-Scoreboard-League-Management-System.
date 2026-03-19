# BBL Super Six — Smart Scoreboard & League Management System

Fully offline professional scoreboard, player stats, league table,
fixture generator, analytics dashboard, PDF reports, and native desktop app.

---

## Quick Start (Browser — no install)

1. Open the project folder in VS Code
2. Double-click `index.html` — or right-click → Open with Chrome / Edge
3. Connect laptop to TV via HDMI → press **F11** for full screen
4. Use the **📺 TV Mode** button to show the audience display

No server. No install. No internet required.

---

## Quick Start (Electron Desktop App)

```bash
# 1. Install dependencies (one time only)
npm install

# 2. Launch the app
npm start

# 3. Build a distributable installer
npm run build:win      # → Windows .exe installer
npm run build:mac      # → macOS .dmg
npm run build:linux    # → Linux AppImage + .deb
```

Built installers appear in the `/dist` folder.

---

## File Structure

```
bbl-scoreboard/
├── index.html          ← Main app shell (all panels & TV overlay)
├── style.css           ← Dark theme, layout, chart styles, animations
├── app.js              ← Game logic: clocks, scoring, players, nav
├── db.js               ← State management & localStorage database
├── fixtures.js         ← Round-robin fixture generator
├── analytics.js        ← Chart.js analytics dashboard (5 charts)
├── pdfexport.js        ← jsPDF match report + season report
├── package.json        ← Electron + electron-builder config
├── electron/
│   ├── main.js         ← Electron main process (window, menu, dialogs)
│   ├── preload.js      ← Secure context bridge
│   └── assets/
│       ├── icon.ico    ← Windows icon  (add before building)
│       ├── icon.icns   ← macOS icon    (add before building)
│       └── icon.png    ← Linux icon    (add before building)
└── assets/
    └── logos/          ← Sponsor / team logos (future use)
```

---

## Features

### Scoreboard
- +1 / +2 / +3 scoring for both teams with score correction
- Team foul tracking with + / − controls
- Game clock with start / stop / reset and 8 or 10 minute presets
- 24-second shot clock with red blink warning under 5 seconds
- Quarter selector: Q1 – Q4 + Overtime
- Scrolling sponsor ticker across the top

### Players
- Add players by jersey number and name to either team
- Track per-player: Points, Assists, Rebounds, Steals, Fouls
- Team totals calculated automatically
- MVP badge auto-assigned to the top points scorer
- Export stats to a `.txt` file after the match

### League Table
- Auto-ranked by wins (2 pts each), then point differential as tiebreaker
- Gold / Silver / Bronze rank badges for top 3
- Updates automatically every time you press Save Match

### Fixtures
- Generates a full season schedule from the registered team list
- Single Round Robin or Double Round Robin format
- Set start date, days between games, and default venue
- Enter results directly in the fixture table
- Status per game: Scheduled / Live / Completed
- Summary counters: Total, Completed, Remaining, Live

### Analytics Dashboard  (Chart.js)
Five live charts powered by your season data:
1. Points For vs Against — grouped bar per team
2. Win Percentage — bar chart per team
3. Point Differential — green / red bars
4. Season Scoring Trend — line chart across all matches with rolling average
5. Top 10 Season Scorers — horizontal bar: PTS + AST + REB

Summary cards at the top: matches played, average score per team,
highest-scoring game, and leading season scorer.

### PDF Export  (jsPDF)
Two report types available from the top bar at any time:

**Match Report (📄 Match PDF)**
- Large score box with winner banner
- Full player stats table for both teams
- Team totals row
- MVP highlight bar
- Auto-named: BBL_MatchReport_TeamA_vs_TeamB_YYYY-MM-DD.pdf

**Season Report (📋 Season PDF)**
- Complete league standings table
- All match results in chronological order
- Top 15 season scorers with per-game averages
- Full fixture schedule with results
- Auto-named: BBL_SeasonReport_League_YYYY-MM-DD.pdf

Both PDFs include branded orange page headers, page numbers in the footer,
and alternating row shading throughout all tables.

### TV Display
- Full-screen overlay for HDMI output to audience TV
- Both team names, live scores, quarter, game clock, shot clock
- Foul indicator dots per team (up to 5)
- Scrolling sponsor banner at the bottom

### Electron Desktop App
- Runs as a native .exe / .dmg / .AppImage — no browser needed
- App icon in the Windows taskbar or macOS dock
- Native app menu with full keyboard shortcuts
- **Data → Export Backup** saves a JSON snapshot of all league data
- **Data → Import Backup** restores from a JSON backup file
- **Data → Clear All Data** with confirmation dialog
- F11 toggles full-screen TV mode
- F12 opens developer tools for debugging
- Single-instance lock — only one copy runs at a time

---

## PDF Export Usage

```
Top bar buttons:
  📄 Match PDF   →  Report for the most recently saved match
  📋 Season PDF  →  Full season report with all data

Analytics panel also has both buttons at the bottom.
```

PDFs save to your browser Downloads folder, or to the OS default
save location when running as an Electron app.

---

## Electron Build Notes

### 1. Add icon files
Place your icons in `electron/assets/`:

| File       | Size    | Platform       |
|------------|---------|----------------|
| icon.ico   | 256×256 | Windows        |
| icon.icns  | 512×512 | macOS          |
| icon.png   | 512×512 | Linux          |

See `electron/assets/README.md` for conversion instructions.

### 2. Install and build

```bash
npm install
npm run build:win    # produces: dist/BBL Super Six Setup 1.0.0.exe
npm run build:mac    # produces: dist/BBL Super Six-1.0.0.dmg
npm run build:linux  # produces: dist/BBL Super Six-1.0.0.AppImage
```

> Building for macOS requires a Mac machine.
> Building for Windows on Linux/Mac is possible with Wine or GitHub Actions CI.

---

## Data Storage & Backup

All data is saved automatically in the browser's localStorage under the key `BBL_DB`.

**Browser — manual backup:**
```javascript
// Open browser console (F12), then:
copy(localStorage.getItem('BBL_DB'))       // copies JSON to clipboard
localStorage.setItem('BBL_DB', '<paste>')  // restore from clipboard
```

**Electron — menu backup:**
- App menu → Data → Export Data Backup → saves `.json` file
- App menu → Data → Import Data Backup → restores from `.json` file

---

## Customisation

| What to change          | File           | Where                          |
|-------------------------|----------------|--------------------------------|
| Default team names      | `db.js`        | `defaultState()` → `leagueTeams` |
| Default sponsors        | `db.js`        | `defaultState()` → `sponsors`  |
| Colour scheme           | `style.css`    | `:root` CSS variables          |
| Clock default time      | `app.js`       | `resetClock()` default value   |
| Chart colours           | `analytics.js` | `CHART_COLORS` array           |
| PDF brand colours       | `pdfexport.js` | `PDF` colour constants object  |
| App name / version      | `package.json` | `name`, `version`, `productName` |

---

## Tech Stack

| Layer      | Technology                            |
|------------|---------------------------------------|
| UI         | HTML5 + CSS3 + Vanilla JavaScript     |
| Charts     | Chart.js 4.4 (CDN)                    |
| PDF        | jsPDF 2.5 (CDN)                       |
| Storage    | Browser localStorage                  |
| Desktop    | Electron 29 + electron-builder 24     |
| Fonts      | Google Fonts — Bebas Neue, Inter      |

---

## Roadmap

| Feature                        | Status        |
|--------------------------------|---------------|
| Chart.js analytics dashboard   | ✅ Included   |
| jsPDF match + season reports   | ✅ Included   |
| Electron desktop .exe app      | ✅ Included   |
| Mobile referee control         | 📱 Planned    |
| OBS live streaming overlay     | 🔴 Planned    |
| Advanced analytics dashboards  | 📈 Planned    |
| Shot replay / video tagging    | 🎥 Planned    |
| Cloud sync & multi-venue       | ☁️  Future    |

---

*BBL Super Six — Professional offline basketball league management.*
