import { useState } from "react";

// ── Mock Data ──────────────────────────────────────────────────────────────────

const SESSIONS = [
  { id: 1, title: "Catan Night", type: "Catan", host: { id: 99, userName: "alex_m" }, location: "The Nook Café, Fremont", startTime: "Tonight 7:00 PM", spotsFilled: 3, spotsAvailable: 6, price: 5, visibility: "PUBLIC", emoji: "🏝️" },
  { id: 2, title: "Friday Poker", type: "Poker", host: { id: 98, userName: "jordan_k" }, location: "Jordan's Place, Fremont", startTime: "Fri 8:00 PM", spotsFilled: 4, spotsAvailable: 8, price: 0, visibility: "PUBLIC", emoji: "🃏" },
  { id: 3, title: "Chess Club", type: "Chess", host: { id: 97, userName: "sam_r" }, location: "Central Park, Fremont", startTime: "Now", spotsFilled: 1, spotsAvailable: 2, price: 0, visibility: "FRIENDS_ONLY", emoji: "♟️" },
  { id: 4, title: "MTG Draft Night", type: "MTG", host: { id: 96, userName: "priya_s" }, location: "Dragon's Lair LGS", startTime: "Sun 2:00 PM", spotsFilled: 6, spotsAvailable: 8, price: 10, visibility: "PUBLIC", emoji: "⚡" },
  { id: 5, title: "D&D Campaign", type: "D&D", host: { id: 95, userName: "cole_w" }, location: "Cole's Place, Fremont", startTime: "Sat 6:00 PM", spotsFilled: 4, spotsAvailable: 6, price: 0, visibility: "FRIENDS_ONLY", emoji: "🐉" },
  { id: 6, title: "Codenames Evening", type: "Codenames", host: { id: 94, userName: "maya_l" }, location: "Brew & Board, Fremont", startTime: "Tomorrow 3:00 PM", spotsFilled: 2, spotsAvailable: 8, price: 0, visibility: "PUBLIC", emoji: "🕵️" },
];

const MOCK_FRIENDS = [
  { friendshipId: 1, friend: { id: 10, userName: "marcus_t", gamesPlayed: 52, wins: 47, winRate: 0.90, currentStreak: 8, bestStreak: 12 } },
  { friendshipId: 2, friend: { id: 11, userName: "priya_s", gamesPlayed: 45, wins: 38, winRate: 0.84, currentStreak: 3, bestStreak: 7 } },
  { friendshipId: 3, friend: { id: 12, userName: "jordan_k", gamesPlayed: 33, wins: 24, winRate: 0.73, currentStreak: 5, bestStreak: 6 } },
];

const MOCK_REQUESTS = [
  { friendshipId: 10, requester: { id: 20, userName: "alex_m", gamesPlayed: 38, wins: 29, winRate: 0.76 } },
  { friendshipId: 11, requester: { id: 21, userName: "maya_l", gamesPlayed: 20, wins: 14, winRate: 0.70 } },
];

const MOCK_SEARCH = [
  { id: 30, userName: "alex_m", gamesPlayed: 38, wins: 29, winRate: 0.76, friendshipStatus: null },
  { id: 31, userName: "sam_r", gamesPlayed: 27, wins: 18, winRate: 0.67, friendshipStatus: "ACCEPTED" },
  { id: 32, userName: "cole_w", gamesPlayed: 22, wins: 14, winRate: 0.64, friendshipStatus: "PENDING_SENT" },
];

const LEADERBOARD = {
  global: [
    { rank: 1, userName: "marcus_t", wins: 47, gamesPlayed: 52, winRate: 90, currentStreak: 8 },
    { rank: 2, userName: "priya_s", wins: 38, gamesPlayed: 45, winRate: 84, currentStreak: 3 },
    { rank: 3, userName: "you", wins: 12, gamesPlayed: 18, winRate: 67, currentStreak: 2, isYou: true },
    { rank: 4, userName: "jordan_k", wins: 24, gamesPlayed: 33, winRate: 73, currentStreak: 5 },
    { rank: 5, userName: "sam_r", wins: 18, gamesPlayed: 27, winRate: 67, currentStreak: 0 },
    { rank: 6, userName: "cole_w", wins: 14, gamesPlayed: 22, winRate: 64, currentStreak: 2 },
  ],
  friends: [
    { rank: 1, userName: "marcus_t", wins: 47, gamesPlayed: 52, winRate: 90, currentStreak: 8 },
    { rank: 2, userName: "priya_s", wins: 38, gamesPlayed: 45, winRate: 84, currentStreak: 3 },
    { rank: 3, userName: "you", wins: 12, gamesPlayed: 18, winRate: 67, currentStreak: 2, isYou: true },
    { rank: 4, userName: "jordan_k", wins: 24, gamesPlayed: 33, winRate: 73, currentStreak: 5 },
  ],
};

const RECENT_GAMES = [
  { game: "Catan", result: "Win", date: "Apr 25", venue: "The Nook Café", emoji: "🏝️" },
  { game: "Poker", result: "Loss", date: "Apr 22", venue: "Jordan's Place", emoji: "🃏" },
  { game: "Chess", result: "Win", date: "Apr 20", venue: "Central Park", emoji: "♟️" },
  { game: "Codenames", result: "Win", date: "Apr 18", venue: "Brew & Board", emoji: "🕵️" },
  { game: "Catan", result: "Loss", date: "Apr 15", venue: "The Nook Café", emoji: "🏝️" },
];

const GAME_BREAKDOWN = [
  { game: "Catan", wins: 6, gamesPlayed: 8, emoji: "🏝️" },
  { game: "Chess", wins: 4, gamesPlayed: 5, emoji: "♟️" },
  { game: "Codenames", wins: 2, gamesPlayed: 5, emoji: "🕵️" },
];

const SESSION_PARTICIPANTS = ["You", "alex_m", "jordan_k"];

// ── Styles ─────────────────────────────────────────────────────────────────────

const css = `
@import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&display=swap');
*{box-sizing:border-box;margin:0;padding:0}
:root{
  --bg:#f4f1ec;--bg2:#ece8e1;--surface:#ffffff;--surface2:#f8f5f0;
  --border:#dbd6cc;--border2:#c5bfb4;
  --accent:#2d6a4f;--accent-lt:#d4eadc;--accent2:#1b4332;
  --amber:#b45309;--amber-lt:#fef3c7;
  --red:#dc2626;--red-lt:#fee2e2;
  --text:#1c1a17;--text2:#4a4540;--muted:#8a8278;
}
body{background:var(--bg);color:var(--text);font-family:'DM Sans',sans-serif;min-height:100vh;overflow-x:hidden}
.app{display:flex;flex-direction:column;min-height:100vh;max-width:430px;margin:0 auto;background:var(--bg);position:relative}

/* Auth */
.auth-screen{flex:1;display:flex;flex-direction:column;padding:0 24px 40px;animation:fadeUp .4s ease}
.auth-top{padding:60px 0 40px;text-align:center}
.auth-logo{font-family:'DM Serif Display',serif;font-size:42px;color:var(--accent2);letter-spacing:-1px}
.auth-tagline{font-size:14px;color:var(--muted);margin-top:6px}
.auth-card{background:var(--surface);border:1.5px solid var(--border);border-radius:20px;padding:24px 20px}
.auth-title{font-family:'DM Serif Display',serif;font-size:24px;color:var(--accent2);margin-bottom:4px}
.auth-sub{font-size:13px;color:var(--muted);margin-bottom:20px}
.field-label{font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:1px;margin-bottom:6px}
.field-input{width:100%;background:var(--surface2);border:1.5px solid var(--border);border-radius:11px;padding:12px 14px;color:var(--text);font-family:'DM Sans',sans-serif;font-size:14px;outline:none;transition:border-color .2s;margin-bottom:14px}
.field-input:focus{border-color:var(--accent);background:var(--surface)}
.btn{width:100%;border:none;border-radius:13px;padding:14px;font-family:'DM Sans',sans-serif;font-size:15px;font-weight:700;cursor:pointer;transition:opacity .2s,transform .1s}
.btn:active{transform:scale(.98)}
.btn:disabled{opacity:.35;cursor:not-allowed}
.btn-green{background:var(--accent);color:#fff}
.btn-green:hover{opacity:.88}
.btn-outline{background:var(--surface);color:var(--text);border:1.5px solid var(--border)}
.btn-outline:hover{background:var(--bg2)}
.btn-sm{width:auto;padding:7px 16px;font-size:13px;border-radius:9px}
.auth-switch{text-align:center;margin-top:16px;font-size:13px;color:var(--muted)}
.auth-switch span{color:var(--accent);font-weight:700;cursor:pointer}

/* Layout */
.header{padding:16px 20px 0;display:flex;align-items:center;justify-content:space-between}
.logo{font-family:'DM Serif Display',serif;font-size:26px;color:var(--accent2);letter-spacing:-.5px}
.avatar-btn{width:36px;height:36px;border-radius:50%;background:var(--accent);border:none;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px;cursor:pointer;color:#fff;flex-shrink:0}
.screen{flex:1;padding:0 0 90px;animation:fadeUp .3s ease}
.screen-hdr{padding:14px 20px 10px}
.screen-title{font-family:'DM Serif Display',serif;font-size:28px;color:var(--accent2)}
.screen-sub{color:var(--muted);font-size:13px;margin-top:3px}

/* Active session banner */
.active-banner{margin:10px 16px 0;background:var(--accent2);border-radius:14px;padding:12px 14px;display:flex;align-items:center;gap:10px;cursor:pointer}
.active-banner-dot{width:8px;height:8px;border-radius:50%;background:#4ade80;flex-shrink:0;box-shadow:0 0 0 3px rgba(74,222,128,.25)}
.active-banner-text{flex:1;color:#fff;font-size:13px;font-weight:600}
.active-banner-sub{font-size:11px;color:rgba(255,255,255,.6);font-weight:400;margin-top:1px}
.active-banner-arrow{color:rgba(255,255,255,.5);font-size:14px}

/* Search & Filter */
.search-row{padding:10px 16px 10px;display:flex;gap:8px}
.search-wrap{flex:1;position:relative}
.search-icon{position:absolute;left:11px;top:50%;transform:translateY(-50%);color:var(--muted);font-size:14px}
.search-input{width:100%;background:var(--surface);border:1.5px solid var(--border);border-radius:11px;padding:10px 12px 10px 33px;font-family:'DM Sans',sans-serif;font-size:14px;color:var(--text);outline:none;transition:border-color .2s}
.search-input:focus{border-color:var(--accent)}
.filter-btn{background:var(--surface);border:1.5px solid var(--border);border-radius:11px;padding:0 14px;font-size:18px;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all .15s;position:relative;min-width:44px}
.filter-btn.on{background:var(--accent-lt);border-color:var(--accent)}
.filter-dot{position:absolute;top:6px;right:6px;width:7px;height:7px;border-radius:50%;background:var(--accent)}

/* Section label */
.sec-label{padding:0 20px 8px;font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:1px}

/* Game cards */
.g-list{padding:0 16px;display:flex;flex-direction:column;gap:9px}
.g-card{background:var(--surface);border:1.5px solid var(--border);border-radius:16px;padding:13px 14px;cursor:pointer;transition:all .15s;box-shadow:0 1px 4px rgba(0,0,0,.04)}
.g-card:hover{border-color:var(--accent);box-shadow:0 3px 12px rgba(45,106,79,.1)}
.g-card.blocked{opacity:.55;cursor:default}
.g-top{display:flex;align-items:flex-start;gap:11px}
.g-emoji{font-size:26px;min-width:32px;text-align:center;line-height:1.1}
.g-info{flex:1}
.g-name{font-weight:700;font-size:15px;color:var(--text)}
.g-sub{font-size:12px;color:var(--muted);margin-top:2px}
.g-right{text-align:right;flex-shrink:0}
.g-time{font-size:11px;color:var(--muted)}
.vis-badge{font-size:9px;font-weight:700;padding:2px 6px;border-radius:5px;display:inline-block;margin-top:3px}
.vis-badge.public{background:var(--accent-lt);color:var(--accent)}
.vis-badge.friends{background:var(--amber-lt);color:var(--amber)}
.g-bot{margin-top:10px;padding-top:10px;border-top:1px solid var(--bg2);display:flex;align-items:center;justify-content:space-between;gap:8px}
.pips{display:flex;gap:3px;align-items:center}
.pip{width:13px;height:13px;border-radius:50%}
.pip.on{background:var(--accent)}
.pip.off{background:var(--bg2);border:1.5px solid var(--border)}
.pip-lbl{font-size:11px;color:var(--muted);margin-left:4px}
.price-tag{border-radius:7px;padding:3px 9px;font-size:12px;font-weight:700}
.price-tag.paid{background:var(--amber-lt);color:var(--amber)}
.price-tag.free{background:var(--accent-lt);color:var(--accent)}
.reserve-btn{background:var(--accent);border:none;border-radius:8px;padding:5px 13px;color:#fff;font-size:12px;font-weight:700;cursor:pointer;font-family:'DM Sans',sans-serif}
.reserve-btn:hover{opacity:.85}
.reserve-btn.full{background:var(--bg2);color:var(--muted);cursor:default}

/* Filter sheet */
.modal-overlay{position:fixed;inset:0;background:rgba(28,26,23,.38);backdrop-filter:blur(4px);z-index:100;display:flex;align-items:flex-end;animation:fadeIn .2s ease}
.modal{background:var(--surface);border-top:1.5px solid var(--border);border-radius:24px 24px 0 0;padding:20px 22px 40px;width:100%;max-height:90vh;overflow-y:auto;animation:slideUp .3s ease}
.m-handle{width:36px;height:4px;background:var(--border2);border-radius:2px;margin:0 auto 18px}
.m-title{font-family:'DM Serif Display',serif;font-size:22px;color:var(--accent2);margin-bottom:2px}
.m-sub{font-size:13px;color:var(--muted);margin-bottom:16px}
.m-title-row{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px}
.m-reset{font-size:13px;color:var(--accent);font-weight:600;cursor:pointer;background:none;border:none;font-family:'DM Sans',sans-serif}
.filter-section{margin-bottom:20px}
.filter-section-label{font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.8px;margin-bottom:9px}
.chip-row{display:flex;flex-wrap:wrap;gap:7px}
.chip{border:1.5px solid var(--border);border-radius:20px;padding:6px 14px;font-size:13px;font-weight:600;cursor:pointer;color:var(--text2);background:var(--surface);font-family:'DM Sans',sans-serif;transition:all .15s}
.chip.on{background:var(--accent-lt);border-color:var(--accent);color:var(--accent)}
.toggle-row{display:flex;align-items:center;justify-content:space-between}
.toggle-sub{font-size:12px;color:var(--muted);margin-top:2px}
.toggle{width:44px;height:26px;border-radius:13px;border:none;cursor:pointer;position:relative;transition:background .2s;flex-shrink:0}
.toggle.on{background:var(--accent)}
.toggle.off{background:var(--border2)}
.toggle-knob{position:absolute;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:left .2s;box-shadow:0 1px 3px rgba(0,0,0,.2)}
.toggle.on .toggle-knob{left:21px}
.toggle.off .toggle-knob{left:3px}

/* Dropdown */
.dropdown{display:flex;align-items:center;justify-content:space-between;background:var(--surface2);border:1.5px solid var(--border);border-radius:11px;padding:10px 13px;cursor:pointer;transition:border-color .2s}
.dropdown.open{border-color:var(--accent);border-bottom-left-radius:0;border-bottom-right-radius:0}
.dropdown-text{font-size:14px;color:var(--text);font-family:'DM Sans',sans-serif}
.dropdown-arrow{font-size:12px;color:var(--muted)}
.dropdown-menu{background:var(--surface);border:1.5px solid var(--accent);border-top:none;border-bottom-left-radius:11px;border-bottom-right-radius:11px;overflow:hidden}
.dropdown-item{display:flex;align-items:center;justify-content:space-between;padding:11px 13px;cursor:pointer;font-size:14px;color:var(--text2);font-family:'DM Sans',sans-serif;transition:background .1s}
.dropdown-item:hover{background:var(--surface2)}
.dropdown-item:not(:last-child){border-bottom:1px solid var(--border)}
.dropdown-item.sel{color:var(--accent);font-weight:600}

/* Game detail sheet */
.detail-header{display:flex;align-items:flex-start;gap:12px;margin-bottom:16px}
.detail-emoji{font-size:36px}
.detail-title{font-family:'DM Serif Display',serif;font-size:22px;color:var(--accent2)}
.detail-meta{font-size:13px;color:var(--muted);margin-top:3px}
.detail-row{display:flex;align-items:center;gap:8px;margin-bottom:10px;font-size:13px;color:var(--text2)}
.detail-row-icon{font-size:15px;width:20px;text-align:center}
.detail-divider{height:1px;background:var(--border);margin:14px 0}
.spots-bar-wrap{margin-bottom:16px}
.spots-bar-top{display:flex;justify-content:space-between;font-size:12px;color:var(--muted);margin-bottom:6px}
.spots-bar{height:6px;background:var(--bg2);border-radius:3px;overflow:hidden}
.spots-bar-fill{height:100%;background:var(--accent);border-radius:3px;transition:width .3s}

/* Active session card */
.active-card{margin:0 16px;background:var(--surface);border:1.5px solid var(--border);border-radius:18px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,.06)}
.active-card-top{padding:14px 16px;display:flex;align-items:flex-start;gap:12px}
.active-card-emoji{font-size:28px}
.active-card-info{flex:1}
.active-card-title{font-weight:700;font-size:16px;color:var(--text)}
.active-card-sub{font-size:12px;color:var(--muted);margin-top:2px}
.active-card-role{font-size:11px;font-weight:700;padding:2px 8px;border-radius:5px;display:inline-block;margin-top:5px}
.role-host{background:var(--amber-lt);color:var(--amber)}
.role-player{background:var(--accent-lt);color:var(--accent)}
.status-pill{font-size:11px;font-weight:700;padding:4px 10px;border-radius:6px}
.status-open{background:var(--accent-lt);color:var(--accent)}
.status-inprogress{background:#fef3c7;color:#d97706}
.status-closed{background:var(--red-lt);color:var(--red)}
.active-card-actions{padding:0 12px 12px;display:flex;gap:8px;flex-wrap:wrap}
.action-btn{flex:1;border:none;border-radius:10px;padding:9px 12px;font-family:'DM Sans',sans-serif;font-size:13px;font-weight:700;cursor:pointer;min-width:80px;text-align:center}
.action-btn-primary{background:var(--accent);color:#fff}
.action-btn-primary:hover{opacity:.88}
.action-btn-danger{background:var(--red-lt);color:var(--red);border:1.5px solid var(--red)}
.action-btn-outline{background:var(--surface2);color:var(--text2);border:1.5px solid var(--border)}

/* Host modal */
.vis-opts{display:flex;flex-direction:column;gap:7px;margin-bottom:14px}
.vis-opt{border:1.5px solid var(--border);border-radius:11px;padding:11px 13px;cursor:pointer;display:flex;align-items:center;gap:10px;transition:all .15s;background:var(--surface2)}
.vis-opt:hover{border-color:var(--accent)}
.vis-opt.sel{border-color:var(--accent);background:var(--accent-lt)}
.vis-opt-icon{font-size:18px}
.vis-opt-label{font-size:13px;font-weight:600;color:var(--text)}
.vis-opt.sel .vis-opt-label{color:var(--accent)}
.vis-opt-sub{font-size:11px;color:var(--muted);margin-top:1px}

/* In-game screens */
.game-screen{position:fixed;inset:0;background:var(--bg);z-index:200;max-width:430px;margin:0 auto;display:flex;flex-direction:column;animation:fadeUp .3s ease;overflow-y:auto}
.game-screen-header{display:flex;align-items:center;justify-content:space-between;padding:52px 20px 14px;background:var(--surface);border-bottom:1.5px solid var(--border)}
.back-btn{background:none;border:none;cursor:pointer;font-size:14px;color:var(--accent);font-weight:600;font-family:'DM Sans',sans-serif;display:flex;align-items:center;gap:4px;padding:6px 0}
.game-screen-title{font-family:'DM Serif Display',serif;font-size:20px;color:var(--accent2)}
.game-screen-body{padding:20px;flex:1}
.participant-list{display:flex;flex-direction:column;gap:8px;margin-bottom:16px}
.participant-row{background:var(--surface);border:1.5px solid var(--border);border-radius:12px;padding:12px 14px;display:flex;align-items:center;gap:10px}
.participant-avatar{width:34px;height:34px;border-radius:50%;background:var(--accent);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;color:#fff;flex-shrink:0}
.participant-name{flex:1;font-weight:600;font-size:14px;color:var(--text)}
.participant-badge{font-size:10px;font-weight:700;padding:2px 7px;border-radius:5px}
.badge-host{background:var(--amber-lt);color:var(--amber)}
.badge-you{background:var(--accent-lt);color:var(--accent)}

/* Log result / confirm */
.winner-opt{background:var(--surface2);border:1.5px solid var(--border);border-radius:12px;padding:13px 14px;cursor:pointer;display:flex;align-items:center;gap:11px;transition:all .15s;margin-bottom:8px}
.winner-opt:hover{border-color:var(--accent)}
.winner-opt.sel{border-color:var(--accent);background:var(--accent-lt)}
.winner-avatar{width:34px;height:34px;border-radius:50%;background:var(--accent);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;color:#fff;flex-shrink:0}
.confirm-result-box{background:var(--surface);border:1.5px solid var(--border);border-radius:14px;padding:16px;text-align:center;margin-bottom:16px}
.confirm-result-emoji{font-size:40px;margin-bottom:8px}
.confirm-result-label{font-family:'DM Serif Display',serif;font-size:20px;color:var(--accent2)}
.confirm-result-sub{font-size:13px;color:var(--muted);margin-top:4px}
.confirm-btns{display:flex;gap:9px;margin-bottom:12px}
.confirm-btn-accept{flex:1;background:var(--accent);color:#fff;border:none;border-radius:11px;padding:13px;font-family:'DM Sans',sans-serif;font-weight:700;font-size:14px;cursor:pointer}
.confirm-btn-dispute{flex:1;background:var(--red-lt);color:var(--red);border:1.5px solid var(--red);border-radius:11px;padding:13px;font-family:'DM Sans',sans-serif;font-weight:700;font-size:14px;cursor:pointer}
.result-status-row{background:var(--surface);border:1.5px solid var(--border);border-radius:12px;padding:13px 14px;display:flex;align-items:center;gap:10px;margin-bottom:8px}
.result-status-icon{font-size:18px;width:24px;text-align:center}

/* Game over screen */
.game-over{position:fixed;inset:0;background:var(--accent2);z-index:300;max-width:430px;margin:0 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:40px 24px;animation:fadeIn .4s ease}
.game-over.loss{background:#1a0a0a}
.game-over-trophy{font-size:80px;margin-bottom:20px}
.game-over-label{font-family:'DM Serif Display',serif;font-size:48px;color:#fff;margin-bottom:8px}
.game-over-sub{font-size:15px;color:rgba(255,255,255,.6);margin-bottom:40px;text-align:center}
.game-over-stats{display:flex;gap:16px;margin-bottom:40px}
.game-over-stat{background:rgba(255,255,255,.1);border-radius:14px;padding:16px 20px;text-align:center;min-width:90px}
.game-over-stat-n{font-family:'DM Serif Display',serif;font-size:28px;color:#fff}
.game-over-stat-l{font-size:10px;font-weight:700;text-transform:uppercase;color:rgba(255,255,255,.5);margin-top:3px;letter-spacing:.5px}
.game-over-btn{background:#fff;color:var(--accent2);border:none;border-radius:13px;padding:14px 40px;font-family:'DM Sans',sans-serif;font-weight:700;font-size:15px;cursor:pointer}

/* Friends screen */
.friends-tabs{display:flex;border-bottom:1.5px solid var(--border);margin:0 20px}
.friends-tab{flex:1;padding:10px 0;font-size:14px;font-weight:600;color:var(--muted);text-align:center;cursor:pointer;border-bottom:2.5px solid transparent;margin-bottom:-1.5px;transition:all .15s;display:flex;align-items:center;justify-content:center;gap:6px;background:none;border-left:none;border-right:none;border-top:none;font-family:'DM Sans',sans-serif}
.friends-tab.on{color:var(--accent);border-bottom-color:var(--accent)}
.friends-badge{background:var(--accent);color:#fff;border-radius:10px;font-size:10px;font-weight:700;padding:1px 6px;min-width:16px;text-align:center}
.f-list{padding:14px 16px;display:flex;flex-direction:column;gap:9px}
.f-card{background:var(--surface);border:1.5px solid var(--border);border-radius:14px;padding:13px 14px;display:flex;align-items:center;gap:11px;cursor:pointer;transition:all .15s}
.f-card:hover{background:var(--surface2)}
.f-avatar{width:42px;height:42px;border-radius:50%;background:var(--accent);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:16px;color:#fff;flex-shrink:0}
.f-name{font-weight:700;font-size:14px;color:var(--text)}
.f-sub{font-size:12px;color:var(--muted);margin-top:2px}
.f-arrow{font-size:14px;color:var(--muted);margin-left:auto}
.req-card{background:var(--surface);border:1.5px solid var(--border);border-radius:14px;padding:13px 14px;display:flex;align-items:center;gap:11px}
.req-btns{display:flex;gap:7px;margin-left:auto}
.req-btn{width:34px;height:34px;border-radius:50%;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:16px}
.req-btn-accept{background:var(--accent);color:#fff}
.req-btn-decline{background:var(--surface2);border:1.5px solid var(--border);color:var(--red)}
.status-pill-search{border-radius:16px;padding:5px 11px;font-size:12px;font-weight:700;display:flex;align-items:center;gap:4px;flex-shrink:0}
.status-add{background:var(--accent);color:#fff;cursor:pointer;border:none;font-family:'DM Sans',sans-serif;border-radius:16px;padding:5px 11px;font-size:12px;font-weight:700}
.status-friends{background:var(--accent-lt);color:var(--accent)}
.status-pending{background:var(--surface2);color:var(--muted);border:1px solid var(--border)}

/* Friend profile sub-screen */
.fp-hero{padding:24px 20px 18px;background:var(--surface);border-bottom:1.5px solid var(--border);text-align:center}
.fp-avatar{width:78px;height:78px;border-radius:50%;background:var(--accent);display:flex;align-items:center;justify-content:center;font-family:'DM Serif Display',serif;font-size:34px;color:#fff;margin:0 auto 12px;border:3px solid var(--border)}
.fp-name{font-family:'DM Serif Display',serif;font-size:26px;color:var(--accent2)}
.fp-status{display:flex;align-items:center;justify-content:center;gap:5px;margin-top:5px;font-size:13px;color:var(--accent);font-weight:600}
.fp-dot{width:8px;height:8px;border-radius:50%;background:var(--accent)}
.fp-stats-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;padding:16px 20px}
.stat-box{background:var(--surface);border:1.5px solid var(--border);border-radius:14px;padding:13px 10px;text-align:center}
.stat-box.accent{background:var(--accent-lt);border-color:var(--accent)}
.stat-n{font-family:'DM Serif Display',serif;font-size:28px;color:var(--accent)}
.stat-l{font-size:10px;color:var(--muted);font-weight:700;text-transform:uppercase;letter-spacing:.5px;margin-top:2px}
.invite-btn{margin:0 20px;background:var(--accent);border:none;border-radius:13px;padding:14px;color:#fff;font-family:'DM Sans',sans-serif;font-weight:700;font-size:15px;cursor:pointer;width:calc(100% - 40px);display:flex;align-items:center;justify-content:center;gap:8px}

/* Leaderboard */
.lb-tabs{display:flex;padding:0 16px 14px;gap:8px}
.lb-tab{background:var(--surface);border:1.5px solid var(--border);border-radius:22px;padding:7px 16px;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap;color:var(--muted);transition:all .15s;font-family:'DM Sans',sans-serif}
.lb-tab.on{background:var(--accent-lt);border-color:var(--accent);color:var(--accent)}
.lb-list{padding:0 16px;display:flex;flex-direction:column;gap:8px}
.lb-card{background:var(--surface);border:1.5px solid var(--border);border-radius:14px;padding:13px 14px;display:flex;align-items:center;gap:11px}
.lb-card.r1{border-color:#f59e0b;background:linear-gradient(135deg,#fffbeb,var(--surface))}
.lb-card.you{border-color:var(--accent);background:var(--accent-lt)}
.lb-avatar{width:36px;height:36px;border-radius:50%;background:var(--accent);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px;color:#fff;flex-shrink:0}
.lb-avatar.you{background:var(--amber)}
.lb-name{font-weight:700;font-size:14px;color:var(--text)}
.lb-sub{font-size:11px;color:var(--muted)}
.lb-wr{font-family:'DM Serif Display',serif;font-size:22px;color:var(--accent);text-align:right}
.you-badge{background:var(--amber-lt);color:var(--amber);border-radius:6px;padding:2px 7px;font-size:10px;font-weight:700;margin-left:5px}
.streak{background:var(--amber-lt);color:var(--amber);border-radius:6px;padding:2px 7px;font-size:10px;font-weight:700}

/* Profile */
.p-hero{padding:20px 20px 16px;text-align:center}
.p-avatar{width:78px;height:78px;border-radius:50%;background:var(--accent);display:flex;align-items:center;justify-content:center;font-family:'DM Serif Display',serif;font-size:34px;color:#fff;margin:0 auto 12px;border:3px solid var(--border)}
.p-name{font-family:'DM Serif Display',serif;font-size:26px;color:var(--accent2)}
.p-handle{font-size:13px;color:var(--muted)}
.p-stats-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;padding:0 20px 12px}
.p-section{padding:0 20px 16px}
.p-section-title{font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:1px;margin-bottom:9px}
.breakdown-row{display:flex;justify-content:space-between;align-items:center;padding:9px 0;border-bottom:1px solid var(--bg2);font-size:13px}
.breakdown-row:last-child{border-bottom:none}
.recent-item{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--bg2)}
.recent-item:last-child{border-bottom:none}
.recent-result{font-size:12px;font-weight:700;padding:2px 8px;border-radius:6px}
.recent-result.win{background:var(--accent-lt);color:var(--accent)}
.recent-result.loss{background:var(--red-lt);color:var(--red)}
.p-divider{height:1px;background:var(--border);margin:2px 20px 14px}
.card-inner{background:var(--surface);border:1.5px solid var(--border);border-radius:14px;padding:4px 14px}

/* Bottom nav */
.bottom-nav{position:fixed;bottom:0;left:50%;transform:translateX(-50%);width:100%;max-width:430px;background:rgba(244,241,236,.94);backdrop-filter:blur(14px);border-top:1.5px solid var(--border);display:grid;grid-template-columns:repeat(5,1fr);padding:10px 0 20px;z-index:50}
.nav-btn{display:flex;flex-direction:column;align-items:center;gap:3px;background:none;border:none;cursor:pointer;color:var(--muted);transition:color .15s;padding:4px;font-family:'DM Sans',sans-serif}
.nav-btn.on{color:var(--accent)}
.nav-icon{font-size:20px}
.nav-lbl{font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.5px}

/* Toast */
.toast{position:fixed;top:16px;left:50%;transform:translateX(-50%);background:var(--accent2);color:#fff;border-radius:12px;padding:10px 20px;font-weight:700;font-size:13px;z-index:500;white-space:nowrap;box-shadow:0 4px 20px rgba(0,0,0,.15);animation:toastIn .3s ease}

/* Empty state */
.empty-state{display:flex;flex-direction:column;align-items:center;padding:48px 24px;gap:12px;text-align:center}
.empty-icon{font-size:40px}
.empty-text{font-size:14px;color:var(--muted);max-width:240px;line-height:1.5}

/* No active game state */
.no-game{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:40px 24px;text-align:center}
.no-game-icon{font-size:56px;margin-bottom:16px}
.no-game-title{font-family:'DM Serif Display',serif;font-size:26px;color:var(--accent2);margin-bottom:8px}
.no-game-sub{font-size:14px;color:var(--muted);margin-bottom:28px;line-height:1.5}

.mt8{margin-top:8px}.mt12{margin-top:12px}.mt16{margin-top:16px}
@keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
@keyframes fadeIn{from{opacity:0}to{opacity:1}}
@keyframes slideUp{from{transform:translateY(100%)}to{transform:translateY(0)}}
@keyframes toastIn{from{opacity:0;transform:translateX(-50%) translateY(-8px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}
`;

// ── Helpers ────────────────────────────────────────────────────────────────────

function pct(n) { return Math.round(n * 100); }
function initial(name) { return (name || "?")[0].toUpperCase(); }

// ── App ────────────────────────────────────────────────────────────────────────

export default function Juvlo() {
  // Navigation
  const [phase, setPhase] = useState("auth"); // auth | app
  const [tab, setTab] = useState("home");
  const [subScreen, setSubScreen] = useState(null); // null | game-detail | log-result | confirm-result | result-status | game-over | friend-profile

  // Auth
  const [authMode, setAuthMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signupUsername, setSignupUsername] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [myUsername] = useState("you");

  // Home
  const [homeSearch, setHomeSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [filterVisibility, setFilterVisibility] = useState("all");
  const [filterPrice, setFilterPrice] = useState("any");
  const [filterAvailable, setFilterAvailable] = useState(false);
  const [filterType, setFilterType] = useState("");
  const [visDropOpen, setVisDropOpen] = useState(false);
  const [selectedSession, setSelectedSession] = useState(null);

  // Active session state
  const [activeSession, setActiveSession] = useState(null);
  // activeSession shape: { role: 'host'|'player', session: { id, title, type, emoji, location, startTime, price, spotsAvailable, spotsFilled, status, host, participants, gameResult } }

  // Host modal
  const [showHostModal, setShowHostModal] = useState(false);
  const [hostTitle, setHostTitle] = useState("");
  const [hostType, setHostType] = useState("");
  const [hostLocation, setHostLocation] = useState("");
  const [hostSpots, setHostSpots] = useState("6");
  const [hostPrice, setHostPrice] = useState("");
  const [hostVisibility, setHostVisibility] = useState("PUBLIC");

  // Friends
  const [friendsTab, setFriendsTab] = useState("friends");
  const [friendSearch, setFriendSearch] = useState("");
  const [friends, setFriends] = useState(MOCK_FRIENDS);
  const [requests, setRequests] = useState(MOCK_REQUESTS);
  const [sentIds, setSentIds] = useState(new Set());
  const [viewingFriend, setViewingFriend] = useState(null);

  // Ranks
  const [lbMode, setLbMode] = useState("global");

  // Game flow
  const [selectedWinner, setSelectedWinner] = useState(null);
  const [myRecord, setMyRecord] = useState(null); // { result, confirmed, disputed }

  // Toast
  const [toast, setToast] = useState(null);
  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2600); };

  // ── Derived ────────────────────────────────────────────────────────────────

  const filtersActive = filterVisibility !== "all" || filterPrice !== "any" || filterAvailable || filterType.trim();

  const filteredSessions = SESSIONS.filter((s) => {
    if (homeSearch.trim() && !s.title.toLowerCase().includes(homeSearch.toLowerCase()) && !s.host.userName.toLowerCase().includes(homeSearch.toLowerCase())) return false;
    if (filterVisibility === "public" && s.visibility !== "PUBLIC") return false;
    if (filterVisibility === "friends_only" && s.visibility !== "FRIENDS_ONLY") return false;
    if (filterPrice === "free" && s.price > 0) return false;
    if (filterPrice === "paid" && s.price === 0) return false;
    if (filterAvailable && s.spotsFilled >= s.spotsAvailable) return false;
    if (filterType.trim() && !s.type.toLowerCase().includes(filterType.toLowerCase())) return false;
    return true;
  });

  // ── Handlers ───────────────────────────────────────────────────────────────

  const handleSignIn = () => { if (!email || !password) return; setPhase("app"); };
  const handleSignUp = () => { if (!email || !password || !signupUsername || !firstName) return; setPhase("app"); };

  const handleJoin = (session) => {
    setActiveSession({
      role: "player",
      session: {
        ...session,
        status: "OPEN",
        host: session.host,
        participants: [
          { profileId: 1, userName: myUsername },
          { profileId: session.host.id, userName: session.host.userName },
        ],
        gameResult: null,
      },
    });
    setSelectedSession(null);
    showToast("✅ Spot reserved!");
  };

  const handleHostSubmit = () => {
    if (!hostTitle || !hostType || !hostLocation) return;
    setActiveSession({
      role: "host",
      session: {
        id: 99,
        title: hostTitle,
        type: hostType,
        emoji: "🎲",
        location: hostLocation,
        startTime: "Tonight",
        price: parseFloat(hostPrice) || 0,
        spotsAvailable: parseInt(hostSpots) || 6,
        spotsFilled: 1,
        status: "OPEN",
        host: { id: 1, userName: myUsername },
        participants: [{ profileId: 1, userName: myUsername }],
        gameResult: null,
        visibility: hostVisibility,
      },
    });
    setShowHostModal(false);
    setHostTitle(""); setHostType(""); setHostLocation(""); setHostSpots("6"); setHostPrice(""); setHostVisibility("PUBLIC");
    showToast("🎲 Game is live!");
  };

  const handleStartGame = () => {
    setActiveSession((prev) => ({ ...prev, session: { ...prev.session, status: "INPROGRESS" } }));
    showToast("🎮 Game started!");
  };

  const handleEndGame = () => {
    setActiveSession((prev) => ({ ...prev, session: { ...prev.session, status: "CLOSED" } }));
    setSubScreen("log-result");
  };

  const handleLogWinner = () => {
    if (!selectedWinner) return;
    setActiveSession((prev) => ({
      ...prev,
      session: {
        ...prev.session,
        gameResult: { winnerId: 1, winnerName: selectedWinner, confirmedByAll: false, confirmed: 0, total: 3 },
      },
    }));
    setSubScreen("result-status");
  };

  const handleConfirmResult = () => {
    setMyRecord({ result: "WIN", confirmed: true, disputed: false });
    setSubScreen("game-over");
  };

  const handleDisputeResult = () => {
    setMyRecord({ result: "WIN", confirmed: false, disputed: true });
    showToast("⚠️ Dispute submitted");
    setSubScreen(null);
  };

  const handleGameOver = () => {
    setActiveSession(null);
    setSubScreen(null);
    setSelectedWinner(null);
    setMyRecord(null);
    setTab("home");
  };

  const handleCancelGame = () => {
    setActiveSession(null);
    showToast("Game cancelled");
  };

  const handleLeaveGame = () => {
    setActiveSession(null);
    showToast("You left the game");
  };

  const handleAcceptRequest = (friendshipId) => {
    const req = requests.find((r) => r.friendshipId === friendshipId);
    if (req) {
      setFriends((prev) => [...prev, { friendshipId, friend: { ...req.requester, currentStreak: 0, bestStreak: 0 } }]);
      setRequests((prev) => prev.filter((r) => r.friendshipId !== friendshipId));
    }
  };

  const handleDeclineRequest = (friendshipId) => {
    setRequests((prev) => prev.filter((r) => r.friendshipId !== friendshipId));
  };

  const handleRemoveFriend = (friendshipId) => {
    setFriends((prev) => prev.filter((f) => f.friendshipId !== friendshipId));
    setSubScreen(null);
    setViewingFriend(null);
    showToast("Friend removed");
  };

  const handleSendRequest = (profileId) => {
    setSentIds((prev) => new Set(prev).add(profileId));
    showToast("Friend request sent!");
  };

  const resetFilters = () => {
    setFilterVisibility("all");
    setFilterPrice("any");
    setFilterAvailable(false);
    setFilterType("");
    setVisDropOpen(false);
  };

  // ── Game Detail Sub-Screen ────────────────────────────────────────────────

  if (subScreen === "game-over") {
    const isWin = activeSession?.role === "host" && selectedWinner === myUsername;
    return (
      <>
        <style>{css}</style>
        <div className={`game-over${isWin ? "" : " loss"}`}>
          <div className="game-over-trophy">{isWin ? "🏆" : "😔"}</div>
          <div className="game-over-label">{isWin ? "You Win!" : "You Lose"}</div>
          <div className="game-over-sub">{activeSession?.session.title || "Great game everyone!"}</div>
          <div className="game-over-stats">
            <div className="game-over-stat">
              <div className="game-over-stat-n">12</div>
              <div className="game-over-stat-l">Total Wins</div>
            </div>
            <div className="game-over-stat">
              <div className="game-over-stat-n">67%</div>
              <div className="game-over-stat-l">Win Rate</div>
            </div>
            <div className="game-over-stat">
              <div className="game-over-stat-n">🔥3</div>
              <div className="game-over-stat-l">Streak</div>
            </div>
          </div>
          <button className="game-over-btn" onClick={handleGameOver}>Back to Home</button>
        </div>
      </>
    );
  }

  if (subScreen === "game-detail") {
    const s = activeSession?.session;
    const isHost = activeSession?.role === "host";
    return (
      <>
        <style>{css}</style>
        <div className="game-screen">
          <div className="game-screen-header">
            <button className="back-btn" onClick={() => setSubScreen(null)}>← Back</button>
            <div className="game-screen-title">{s?.title}</div>
            <div style={{ width: 60 }} />
          </div>
          <div className="game-screen-body">
            <div style={{ display: "flex", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
              <span className={`status-pill status-${s?.status?.toLowerCase()}`}>
                {s?.status === "OPEN" ? "Open" : s?.status === "INPROGRESS" ? "In Progress" : "Closed"}
              </span>
              <span className={`active-card-role ${isHost ? "role-host" : "role-player"}`}>
                {isHost ? "Hosting" : "Player"}
              </span>
            </div>

            <div className="detail-row"><span className="detail-row-icon">📍</span>{s?.location}</div>
            <div className="detail-row"><span className="detail-row-icon">🕐</span>{s?.startTime}</div>
            <div className="detail-row"><span className="detail-row-icon">💰</span>{s?.price > 0 ? `$${s.price}/person` : "Free"}</div>

            <div className="detail-divider" />
            <div className="sec-label" style={{ padding: "0 0 10px" }}>Players ({s?.participants?.length}/{s?.spotsAvailable})</div>

            <div className="participant-list">
              {(s?.participants || []).map((p, i) => (
                <div key={i} className="participant-row">
                  <div className="participant-avatar">{initial(p.userName)}</div>
                  <div className="participant-name">{p.userName}</div>
                  {p.userName === s?.host?.userName && <span className="participant-badge badge-host">Host</span>}
                  {p.userName === myUsername && <span className="participant-badge badge-you">You</span>}
                  {isHost && p.userName !== myUsername && (
                    <button onClick={() => showToast(`Kicked ${p.userName}`)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 12, color: "var(--red)", fontWeight: 700, fontFamily: "DM Sans,sans-serif" }}>Kick</button>
                  )}
                </div>
              ))}
            </div>

            <div className="detail-divider" />

            {isHost && s?.status === "OPEN" && (
              <div style={{ display: "flex", gap: 9 }}>
                <button className="action-btn action-btn-primary" style={{ flex: 1 }} onClick={() => { handleStartGame(); setSubScreen(null); }}>▶ Start Game</button>
                <button className="action-btn action-btn-danger" style={{ flex: 1 }} onClick={() => { handleCancelGame(); setSubScreen(null); }}>Cancel</button>
              </div>
            )}
            {isHost && s?.status === "INPROGRESS" && (
              <button className="action-btn action-btn-danger" style={{ width: "100%" }} onClick={handleEndGame}>End Game</button>
            )}
            {!isHost && (s?.status === "OPEN" || s?.status === "INPROGRESS") && (
              <button className="action-btn action-btn-outline" style={{ width: "100%" }} onClick={() => { handleLeaveGame(); setSubScreen(null); }}>Leave Game</button>
            )}
          </div>
        </div>
      </>
    );
  }

  if (subScreen === "log-result") {
    return (
      <>
        <style>{css}</style>
        <div className="game-screen">
          <div className="game-screen-header">
            <div style={{ width: 60 }} />
            <div className="game-screen-title">Log Result</div>
            <div style={{ width: 60 }} />
          </div>
          <div className="game-screen-body">
            <div className="m-sub">Who won {activeSession?.session.title}?</div>
            {SESSION_PARTICIPANTS.map((p) => (
              <div key={p} className={`winner-opt${selectedWinner === p ? " sel" : ""}`} onClick={() => setSelectedWinner(p)}>
                <div className="winner-avatar">{initial(p)}</div>
                <span style={{ fontWeight: 600, fontSize: 14, color: "var(--text)", flex: 1 }}>{p}</span>
                {selectedWinner === p && <span style={{ color: "var(--accent)", fontSize: 18 }}>✓</span>}
              </div>
            ))}
            <button className="btn btn-green mt16" disabled={!selectedWinner} onClick={handleLogWinner}>
              🏆 Log Winner
            </button>
          </div>
        </div>
      </>
    );
  }

  if (subScreen === "result-status") {
    return (
      <>
        <style>{css}</style>
        <div className="game-screen">
          <div className="game-screen-header">
            <div style={{ width: 60 }} />
            <div className="game-screen-title">Result Status</div>
            <div style={{ width: 60 }} />
          </div>
          <div className="game-screen-body">
            <div className="confirm-result-box">
              <div className="confirm-result-emoji">🏆</div>
              <div className="confirm-result-label">{selectedWinner} wins!</div>
              <div className="confirm-result-sub">Waiting for all players to confirm</div>
            </div>
            <div className="sec-label" style={{ padding: "0 0 10px" }}>Confirmations (0/{SESSION_PARTICIPANTS.length})</div>
            {SESSION_PARTICIPANTS.map((p) => (
              <div key={p} className="result-status-row">
                <span className="result-status-icon">⏳</span>
                <div style={{ flex: 1, fontWeight: 600, fontSize: 14 }}>{p}</div>
                <span style={{ fontSize: 12, color: "var(--muted)" }}>Pending</span>
              </div>
            ))}
            <button className="btn btn-green mt16" onClick={() => setSubScreen("game-over")}>
              Continue (Demo)
            </button>
          </div>
        </div>
      </>
    );
  }

  if (subScreen === "confirm-result") {
    return (
      <>
        <style>{css}</style>
        <div className="game-screen">
          <div className="game-screen-header">
            <div style={{ width: 60 }} />
            <div className="game-screen-title">Confirm Result</div>
            <div style={{ width: 60 }} />
          </div>
          <div className="game-screen-body">
            <div className="confirm-result-box">
              <div className="confirm-result-emoji">🏆</div>
              <div className="confirm-result-label">alex_m wins!</div>
              <div className="confirm-result-sub">{activeSession?.session.title}</div>
            </div>
            <div className="m-sub" style={{ marginBottom: 14 }}>Do you agree with this result?</div>
            <div className="confirm-btns">
              <button className="confirm-btn-accept" onClick={handleConfirmResult}>✓ Confirm</button>
              <button className="confirm-btn-dispute" onClick={handleDisputeResult}>✗ Dispute</button>
            </div>
          </div>
        </div>
      </>
    );
  }

  if (subScreen === "friend-profile" && viewingFriend) {
    const f = viewingFriend.friend;
    return (
      <>
        <style>{css}</style>
        <div className="game-screen">
          <div className="game-screen-header">
            <button className="back-btn" onClick={() => { setSubScreen(null); setViewingFriend(null); }}>← Back</button>
            <div className="game-screen-title">Profile</div>
            <button onClick={() => { if (window.confirm(`Remove ${f.userName}?`)) handleRemoveFriend(viewingFriend.friendshipId); }} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "var(--muted)" }}>⋯</button>
          </div>
          <div className="fp-hero">
            <div className="fp-avatar">{initial(f.userName)}</div>
            <div className="fp-name">{f.userName}</div>
            <div className="fp-status"><div className="fp-dot" /> Friends</div>
          </div>
          <div className="fp-stats-grid">
            <div className="stat-box accent"><div className="stat-n">{f.wins}</div><div className="stat-l">Wins</div></div>
            <div className="stat-box"><div className="stat-n">{f.gamesPlayed}</div><div className="stat-l">Games</div></div>
            <div className="stat-box"><div className="stat-n">{pct(f.winRate)}%</div><div className="stat-l">Win Rate</div></div>
          </div>
          <div className="fp-stats-grid" style={{ paddingTop: 0 }}>
            <div className="stat-box"><div className="stat-n">{f.bestStreak}</div><div className="stat-l">Best Streak</div></div>
            <div className="stat-box"><div className="stat-n">{f.currentStreak > 0 ? `🔥${f.currentStreak}` : "0"}</div><div className="stat-l">Current</div></div>
          </div>
          <button className="invite-btn mt8" onClick={() => showToast("Game invites coming soon!")}>
            🎮 Invite to Game
          </button>
        </div>
      </>
    );
  }

  // ── Auth ───────────────────────────────────────────────────────────────────

  if (phase === "auth") {
    return (
      <>
        <style>{css}</style>
        <div className="app">
          <div className="auth-screen">
            <div className="auth-top">
              <div className="auth-logo">Juvlo</div>
              <div className="auth-tagline">Discover, host, and join local board game nights</div>
            </div>
            <div className="auth-card">
              {authMode === "login" ? (
                <>
                  <div className="auth-title">Welcome back</div>
                  <div className="auth-sub">Sign in to your account</div>
                  <div className="field-label">Email</div>
                  <input className="field-input" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
                  <div className="field-label">Password</div>
                  <input className="field-input" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
                  <button className="btn btn-green" disabled={!email || !password} onClick={handleSignIn}>Sign In →</button>
                </>
              ) : (
                <>
                  <div className="auth-title">Create account</div>
                  <div className="auth-sub">Join Juvlo for free</div>
                  <div style={{ display: "flex", gap: 10 }}>
                    <div style={{ flex: 1 }}>
                      <div className="field-label">First Name</div>
                      <input className="field-input" placeholder="Alex" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div className="field-label">Last Name</div>
                      <input className="field-input" placeholder="Kim" value={lastName} onChange={(e) => setLastName(e.target.value)} />
                    </div>
                  </div>
                  <div className="field-label">Username</div>
                  <input className="field-input" placeholder="alex_k" value={signupUsername} onChange={(e) => setSignupUsername(e.target.value)} />
                  <div className="field-label">Email</div>
                  <input className="field-input" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
                  <div className="field-label">Password</div>
                  <input className="field-input" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
                  <button className="btn btn-green" disabled={!email || !password || !signupUsername || !firstName} onClick={handleSignUp}>Create Account →</button>
                </>
              )}
            </div>
            <div className="auth-switch">
              {authMode === "login" ? (
                <>Don't have an account? <span onClick={() => setAuthMode("signup")}>Sign up</span></>
              ) : (
                <>Already have an account? <span onClick={() => setAuthMode("login")}>Sign in</span></>
              )}
            </div>
          </div>
        </div>
      </>
    );
  }

  // ── Main App ───────────────────────────────────────────────────────────────

  return (
    <>
      <style>{css}</style>
      <div className="app">
        {toast && <div className="toast">{toast}</div>}

        <div className="header">
          <div className="logo">Juvlo</div>
          <button className="avatar-btn" onClick={() => setTab("profile")}>Y</button>
        </div>

        {/* ── HOME ── */}
        {tab === "home" && (
          <div className="screen">
            <div className="screen-hdr">
              <div className="screen-title">Upcoming Games</div>
              <div className="screen-sub">📍 Fremont, CA · {filteredSessions.length} open</div>
            </div>

            {activeSession && (
              <div className="active-banner" onClick={() => setSubScreen("game-detail")}>
                <div className="active-banner-dot" />
                <div style={{ flex: 1 }}>
                  <div className="active-banner-text">
                    {activeSession.role === "host" ? "You're hosting" : "You're in a game"} — {activeSession.session.title}
                  </div>
                  <div className="active-banner-sub">
                    {activeSession.session.status === "OPEN" ? "Waiting to start" : activeSession.session.status === "INPROGRESS" ? "Game in progress" : "Game ended"}
                  </div>
                </div>
                <div className="active-banner-arrow">›</div>
              </div>
            )}

            <div className="search-row">
              <div className="search-wrap">
                <span className="search-icon">🔍</span>
                <input className="search-input" placeholder="Search games or hosts…" value={homeSearch} onChange={(e) => setHomeSearch(e.target.value)} />
              </div>
              <button className={`filter-btn${filtersActive ? " on" : ""}`} onClick={() => setShowFilters(true)}>
                ⚙
                {filtersActive && <div className="filter-dot" />}
              </button>
            </div>

            <div className="sec-label">Open Games</div>
            <div className="g-list">
              {filteredSessions.length === 0 && (
                <div className="empty-state">
                  <div className="empty-icon">🎲</div>
                  <div className="empty-text">No games match your filters.</div>
                </div>
              )}
              {filteredSessions.map((s) => {
                const isFull = s.spotsFilled >= s.spotsAvailable;
                const blocked = activeSession !== null;
                return (
                  <div key={s.id} className={`g-card${blocked ? " blocked" : ""}`} onClick={() => !blocked && !isFull && setSelectedSession(s)}>
                    <div className="g-top">
                      <div className="g-emoji">{s.emoji}</div>
                      <div className="g-info">
                        <div className="g-name">{s.title}</div>
                        <div className="g-sub">By {s.host.userName} · {s.location}</div>
                      </div>
                      <div className="g-right">
                        <div className="g-time">{s.startTime}</div>
                        <div className={`vis-badge ${s.visibility === "PUBLIC" ? "public" : "friends"}`}>
                          {s.visibility === "PUBLIC" ? "Public" : "Friends"}
                        </div>
                      </div>
                    </div>
                    <div className="g-bot">
                      <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                        <div className="pips">
                          {Array.from({ length: Math.min(s.spotsAvailable, 8) }).map((_, i) => (
                            <div key={i} className={`pip ${i < s.spotsFilled ? "on" : "off"}`} />
                          ))}
                        </div>
                        <span className="pip-lbl">{s.spotsFilled}/{s.spotsAvailable}</span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div className={`price-tag ${s.price > 0 ? "paid" : "free"}`}>
                          {s.price > 0 ? `$${s.price}/person` : "Free"}
                        </div>
                        <button
                          className={`reserve-btn${isFull ? " full" : ""}`}
                          disabled={blocked || isFull}
                          onClick={(e) => { e.stopPropagation(); if (!blocked && !isFull) setSelectedSession(s); }}>
                          {isFull ? "Full" : "Reserve"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── GAMES ── */}
        {tab === "games" && (
          <div className="screen">
            <div className="screen-hdr">
              <div className="screen-title">Games</div>
              <div className="screen-sub">
                {activeSession ? (activeSession.role === "host" ? "You are hosting a game" : "You are in a game") : "Host or join a game"}
              </div>
            </div>

            {activeSession ? (
              <div style={{ padding: "8px 0" }}>
                <div className="active-card">
                  <div className="active-card-top">
                    <div className="active-card-emoji">{activeSession.session.emoji || "🎲"}</div>
                    <div className="active-card-info">
                      <div className="active-card-title">{activeSession.session.title}</div>
                      <div className="active-card-sub">{activeSession.session.location} · {activeSession.session.startTime}</div>
                      <div style={{ display: "flex", gap: 6, marginTop: 6, alignItems: "center" }}>
                        <span className={`active-card-role ${activeSession.role === "host" ? "role-host" : "role-player"}`}>
                          {activeSession.role === "host" ? "Hosting" : "Player"}
                        </span>
                        <span className={`status-pill status-${activeSession.session.status.toLowerCase()}`}>
                          {activeSession.session.status === "OPEN" ? "Open" : activeSession.session.status === "INPROGRESS" ? "In Progress" : "Closed"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div style={{ padding: "0 16px 10px" }}>
                    <div className="spots-bar-wrap">
                      <div className="spots-bar-top">
                        <span>Players</span>
                        <span>{activeSession.session.spotsFilled}/{activeSession.session.spotsAvailable}</span>
                      </div>
                      <div className="spots-bar">
                        <div className="spots-bar-fill" style={{ width: `${(activeSession.session.spotsFilled / activeSession.session.spotsAvailable) * 100}%` }} />
                      </div>
                    </div>
                  </div>

                  <div className="active-card-actions">
                    <button className="action-btn action-btn-outline" onClick={() => setSubScreen("game-detail")}>View Details</button>
                    {activeSession.role === "host" && activeSession.session.status === "OPEN" && (
                      <>
                        <button className="action-btn action-btn-primary" onClick={handleStartGame}>▶ Start</button>
                        <button className="action-btn action-btn-danger" onClick={handleCancelGame}>Cancel</button>
                      </>
                    )}
                    {activeSession.role === "host" && activeSession.session.status === "INPROGRESS" && (
                      <button className="action-btn action-btn-danger" onClick={() => { handleEndGame(); }}>End Game</button>
                    )}
                    {activeSession.role === "host" && activeSession.session.status === "CLOSED" && (
                      <button className="action-btn action-btn-primary" onClick={() => setSubScreen("log-result")}>Log Result</button>
                    )}
                    {activeSession.role === "player" && activeSession.session.status === "CLOSED" && (
                      <button className="action-btn action-btn-primary" onClick={() => setSubScreen("confirm-result")}>Confirm Result</button>
                    )}
                    {activeSession.role === "player" && activeSession.session.status !== "CLOSED" && (
                      <button className="action-btn action-btn-danger" onClick={handleLeaveGame}>Leave</button>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="no-game">
                <div className="no-game-icon">🎲</div>
                <div className="no-game-title">No Active Game</div>
                <div className="no-game-sub">Host a game and invite your friends, or browse open games on the Home tab.</div>
                <button className="btn btn-green" style={{ width: "auto", padding: "12px 32px" }} onClick={() => setShowHostModal(true)}>
                  + Host a Game
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── FRIENDS ── */}
        {tab === "friends" && (
          <div className="screen">
            <div className="screen-hdr">
              <div className="screen-title">Friends</div>
            </div>

            <div className="search-row">
              <div className="search-wrap">
                <span className="search-icon">🔍</span>
                <input className="search-input" placeholder="Search by username…" value={friendSearch} onChange={(e) => setFriendSearch(e.target.value)} />
              </div>
            </div>

            {friendSearch.trim().length >= 2 ? (
              /* Search results */
              <div className="f-list">
                {MOCK_SEARCH.map((p) => {
                  const isSent = sentIds.has(p.id);
                  return (
                    <div key={p.id} className="f-card" style={{ cursor: "default" }}>
                      <div className="f-avatar">{initial(p.userName)}</div>
                      <div style={{ flex: 1 }}>
                        <div className="f-name">{p.userName}</div>
                        <div className="f-sub">{p.gamesPlayed} games · {pct(p.winRate)}% win rate</div>
                      </div>
                      {p.friendshipStatus === "ACCEPTED" ? (
                        <span className="status-pill-search status-friends">✓ Friends</span>
                      ) : p.friendshipStatus === "PENDING_SENT" || isSent ? (
                        <span className="status-pill-search status-pending">⏳ Pending</span>
                      ) : (
                        <button className="status-add" onClick={() => handleSendRequest(p.id)}>+ Add</button>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Friends & Requests tabs */
              <>
                <div className="friends-tabs">
                  <button className={`friends-tab${friendsTab === "friends" ? " on" : ""}`} onClick={() => setFriendsTab("friends")}>
                    Friends
                  </button>
                  <button className={`friends-tab${friendsTab === "requests" ? " on" : ""}`} onClick={() => setFriendsTab("requests")}>
                    Requests
                    {requests.length > 0 && <span className="friends-badge">{requests.length}</span>}
                  </button>
                </div>

                {friendsTab === "friends" && (
                  <div className="f-list">
                    {friends.length === 0 && (
                      <div className="empty-state">
                        <div className="empty-icon">👥</div>
                        <div className="empty-text">No friends yet — search by username to add someone.</div>
                      </div>
                    )}
                    {friends.map(({ friendshipId, friend: f }) => (
                      <div key={friendshipId} className="f-card" onClick={() => { setViewingFriend({ friendshipId, friend: f }); setSubScreen("friend-profile"); }}>
                        <div className="f-avatar">{initial(f.userName)}</div>
                        <div style={{ flex: 1 }}>
                          <div className="f-name">{f.userName}</div>
                          <div className="f-sub">{f.gamesPlayed} games · {pct(f.winRate)}% win rate</div>
                        </div>
                        <div className="f-arrow">›</div>
                      </div>
                    ))}
                  </div>
                )}

                {friendsTab === "requests" && (
                  <div className="f-list">
                    {requests.length === 0 && (
                      <div className="empty-state">
                        <div className="empty-icon">📬</div>
                        <div className="empty-text">No pending friend requests.</div>
                      </div>
                    )}
                    {requests.map((req) => (
                      <div key={req.friendshipId} className="req-card">
                        <div className="f-avatar">{initial(req.requester.userName)}</div>
                        <div style={{ flex: 1 }}>
                          <div className="f-name">{req.requester.userName}</div>
                          <div className="f-sub">{req.requester.gamesPlayed} games · {pct(req.requester.winRate)}% win rate</div>
                        </div>
                        <div className="req-btns">
                          <button className="req-btn req-btn-accept" onClick={() => handleAcceptRequest(req.friendshipId)}>✓</button>
                          <button className="req-btn req-btn-decline" onClick={() => handleDeclineRequest(req.friendshipId)}>✕</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ── RANKS ── */}
        {tab === "ranks" && (
          <div className="screen">
            <div className="screen-hdr">
              <div className="screen-title">Leaderboard</div>
              <div className="screen-sub">
                {lbMode === "global" ? "All players · All time" : "Your friend group"}
              </div>
            </div>
            <div className="lb-tabs">
              <button className={`lb-tab${lbMode === "global" ? " on" : ""}`} onClick={() => setLbMode("global")}>🌍 Global</button>
              <button className={`lb-tab${lbMode === "friends" ? " on" : ""}`} onClick={() => setLbMode("friends")}>👥 Friends</button>
            </div>
            <div className="lb-list">
              {LEADERBOARD[lbMode].map((p) => (
                <div key={p.rank + p.userName} className={`lb-card${p.rank === 1 ? " r1" : ""}${p.isYou ? " you" : ""}`}>
                  <div style={{ fontSize: 18, minWidth: 22, textAlign: "center" }}>
                    {p.rank === 1 ? "🥇" : p.rank === 2 ? "🥈" : p.rank === 3 ? "🥉" : <span style={{ fontFamily: "DM Serif Display,serif", color: "var(--muted)", fontSize: 18 }}>{p.rank}</span>}
                  </div>
                  <div className={`lb-avatar${p.isYou ? " you" : ""}`}>{initial(p.userName)}</div>
                  <div style={{ flex: 1 }}>
                    <div className="lb-name">
                      {p.userName}
                      {p.isYou && <span className="you-badge">You</span>}
                    </div>
                    <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 3, flexWrap: "wrap" }}>
                      <span className="lb-sub">{p.wins}W · {p.gamesPlayed} games</span>
                      {p.currentStreak > 0 && <span className="streak">🔥 {p.currentStreak}</span>}
                    </div>
                  </div>
                  <div>
                    <div className="lb-wr">{p.winRate}%</div>
                    <div style={{ fontSize: 10, color: "var(--muted)", textAlign: "right" }}>win rate</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── PROFILE ── */}
        {tab === "profile" && (
          <div className="screen">
            <div className="p-hero">
              <div className="p-avatar">Y</div>
              <div className="p-name">Your Name</div>
              <div className="p-handle">@you · Fremont, CA</div>
            </div>

            <div className="p-stats-grid">
              <div className="stat-box accent"><div className="stat-n">12</div><div className="stat-l">Wins</div></div>
              <div className="stat-box"><div className="stat-n">18</div><div className="stat-l">Games</div></div>
              <div className="stat-box"><div className="stat-n">67%</div><div className="stat-l">Win Rate</div></div>
            </div>
            <div className="p-stats-grid" style={{ paddingTop: 0 }}>
              <div className="stat-box"><div className="stat-n">4</div><div className="stat-l">Best Streak</div></div>
              <div className="stat-box"><div className="stat-n">🔥2</div><div className="stat-l">Current</div></div>
            </div>

            <div className="p-divider" />

            <div className="p-section">
              <div className="p-section-title">Game Breakdown</div>
              <div className="card-inner">
                {GAME_BREAKDOWN.map((g) => (
                  <div key={g.game} className="breakdown-row">
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontSize: 18 }}>{g.emoji}</span>
                      <span style={{ fontWeight: 600, fontSize: 14 }}>{g.game}</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontSize: 12, color: "var(--muted)" }}>{g.wins}W / {g.gamesPlayed}</span>
                      <span style={{ fontWeight: 700, color: "var(--accent)", fontSize: 13 }}>{Math.round(g.wins / g.gamesPlayed * 100)}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-section">
              <div className="p-section-title">Recent Games</div>
              <div className="card-inner">
                {RECENT_GAMES.map((g, i) => (
                  <div key={i} className="recent-item">
                    <span style={{ fontSize: 22, width: 32, textAlign: "center" }}>{g.emoji}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{g.game}</div>
                      <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 1 }}>{g.venue} · {g.date}</div>
                    </div>
                    <span className={`recent-result ${g.result === "Win" ? "win" : "loss"}`}>{g.result}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-section">
              <button className="btn btn-outline" onClick={() => { setPhase("auth"); setActiveSession(null); setTab("home"); }}>Sign Out</button>
            </div>
          </div>
        )}

        {/* Bottom Nav */}
        <div className="bottom-nav">
          {[
            { id: "home", icon: "🗺️", label: "Home" },
            { id: "ranks", icon: "🏆", label: "Ranks" },
            { id: "games", icon: "🎲", label: "Games" },
            { id: "friends", icon: "👥", label: "Friends" },
            { id: "profile", icon: "👤", label: "Profile" },
          ].map((n) => (
            <button key={n.id} className={`nav-btn${tab === n.id ? " on" : ""}`} onClick={() => setTab(n.id)}>
              <span className="nav-icon">{n.icon}</span>
              <span className="nav-lbl">{n.label}</span>
            </button>
          ))}
        </div>

        {/* ── FILTER SHEET ── */}
        {showFilters && (
          <div className="modal-overlay" onClick={() => setShowFilters(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="m-handle" />
              <div className="m-title-row">
                <div className="m-title">Filters</div>
                <button className="m-reset" onClick={resetFilters}>Reset</button>
              </div>

              {/* Visibility */}
              <div className="filter-section">
                <div className="filter-section-label">Visibility</div>
                <div className={`dropdown${visDropOpen ? " open" : ""}`} onClick={() => setVisDropOpen((v) => !v)}>
                  <span className="dropdown-text">
                    {filterVisibility === "all" ? "All Games" : filterVisibility === "public" ? "Public" : "Friends Only"}
                  </span>
                  <span className="dropdown-arrow">{visDropOpen ? "▲" : "▼"}</span>
                </div>
                {visDropOpen && (
                  <div className="dropdown-menu">
                    {[{ val: "all", label: "All Games" }, { val: "public", label: "Public" }, { val: "friends_only", label: "Friends Only" }].map((opt) => (
                      <div key={opt.val} className={`dropdown-item${filterVisibility === opt.val ? " sel" : ""}`} onClick={() => { setFilterVisibility(opt.val); setVisDropOpen(false); }}>
                        {opt.label}
                        {filterVisibility === opt.val && <span>✓</span>}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Price */}
              <div className="filter-section">
                <div className="filter-section-label">Price</div>
                <div className="chip-row">
                  {[["any", "Any"], ["free", "Free"], ["paid", "Paid"]].map(([val, label]) => (
                    <button key={val} className={`chip${filterPrice === val ? " on" : ""}`} onClick={() => setFilterPrice(val)}>{label}</button>
                  ))}
                </div>
              </div>

              {/* Game Type */}
              <div className="filter-section">
                <div className="filter-section-label">Game Type</div>
                <input className="field-input" placeholder="e.g. Catan, Poker, Chess…" value={filterType} onChange={(e) => setFilterType(e.target.value)} style={{ marginBottom: 0 }} />
              </div>

              {/* Availability */}
              <div className="filter-section">
                <div className="toggle-row">
                  <div>
                    <div className="filter-section-label" style={{ marginBottom: 2 }}>Availability</div>
                    <div className="toggle-sub">Only show games with open spots</div>
                  </div>
                  <button className={`toggle${filterAvailable ? " on" : " off"}`} onClick={() => setFilterAvailable((v) => !v)}>
                    <div className="toggle-knob" />
                  </button>
                </div>
              </div>

              <button className="btn btn-green" onClick={() => setShowFilters(false)}>Apply Filters</button>
            </div>
          </div>
        )}

        {/* ── GAME DETAIL SHEET ── */}
        {selectedSession && (
          <div className="modal-overlay" onClick={() => setSelectedSession(null)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="m-handle" />
              <div className="detail-header">
                <div className="detail-emoji">{selectedSession.emoji}</div>
                <div>
                  <div className="detail-title">{selectedSession.title}</div>
                  <div className="detail-meta">Hosted by {selectedSession.host.userName}</div>
                </div>
              </div>

              <div className="detail-row"><span className="detail-row-icon">📍</span>{selectedSession.location}</div>
              <div className="detail-row"><span className="detail-row-icon">🕐</span>{selectedSession.startTime}</div>
              <div className="detail-row">
                <span className="detail-row-icon">💰</span>
                {selectedSession.price > 0 ? `$${selectedSession.price}/person` : "Free"}
              </div>
              <div className="detail-row">
                <span className="detail-row-icon">👁</span>
                <span className={`vis-badge ${selectedSession.visibility === "PUBLIC" ? "public" : "friends"}`}>
                  {selectedSession.visibility === "PUBLIC" ? "Public" : "Friends Only"}
                </span>
              </div>

              <div className="detail-divider" />

              <div className="spots-bar-wrap">
                <div className="spots-bar-top">
                  <span>{selectedSession.spotsFilled} / {selectedSession.spotsAvailable} players</span>
                  <span>{selectedSession.spotsAvailable - selectedSession.spotsFilled} spots left</span>
                </div>
                <div className="spots-bar">
                  <div className="spots-bar-fill" style={{ width: `${(selectedSession.spotsFilled / selectedSession.spotsAvailable) * 100}%` }} />
                </div>
              </div>

              <button className="btn btn-green" onClick={() => handleJoin(selectedSession)}>
                {selectedSession.price > 0 ? `Reserve for $${selectedSession.price}` : "Reserve Spot"}
              </button>
              <button className="btn btn-outline mt8" onClick={() => setSelectedSession(null)}>Cancel</button>
            </div>
          </div>
        )}

        {/* ── HOST MODAL ── */}
        {showHostModal && (
          <div className="modal-overlay" onClick={() => setShowHostModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="m-handle" />
              <div className="m-title">Host a Game</div>
              <div className="m-sub">Fill in the details and go live</div>

              <div className="field-label">Title</div>
              <input className="field-input" placeholder="e.g. Friday Catan Night" value={hostTitle} onChange={(e) => setHostTitle(e.target.value)} />

              <div className="field-label">Game Type</div>
              <input className="field-input" placeholder="e.g. Catan, Poker, Chess" value={hostType} onChange={(e) => setHostType(e.target.value)} />

              <div className="field-label">Location</div>
              <input className="field-input" placeholder="Address or venue name" value={hostLocation} onChange={(e) => setHostLocation(e.target.value)} />

              <div style={{ display: "flex", gap: 10 }}>
                <div style={{ flex: 1 }}>
                  <div className="field-label">Max Players</div>
                  <input className="field-input" type="number" min="2" max="20" value={hostSpots} onChange={(e) => setHostSpots(e.target.value)} />
                </div>
                <div style={{ flex: 1 }}>
                  <div className="field-label">Entry Fee ($)</div>
                  <input className="field-input" type="number" min="0" max="10" placeholder="0 = Free" value={hostPrice} onChange={(e) => setHostPrice(e.target.value)} />
                </div>
              </div>

              <div className="field-label">Who can see this game?</div>
              <div className="vis-opts">
                {[
                  { val: "PUBLIC", icon: "🌍", label: "Public", sub: "Anyone can find and join" },
                  { val: "FRIENDS_ONLY", icon: "👥", label: "Friends Only", sub: "Only your friends can see it" },
                  { val: "INVITE_ONLY", icon: "🔒", label: "Invite Only", sub: "Only players you invite" },
                ].map((opt) => (
                  <div key={opt.val} className={`vis-opt${hostVisibility === opt.val ? " sel" : ""}`} onClick={() => setHostVisibility(opt.val)}>
                    <span className="vis-opt-icon">{opt.icon}</span>
                    <div style={{ flex: 1 }}>
                      <div className="vis-opt-label">{opt.label}</div>
                      <div className="vis-opt-sub">{opt.sub}</div>
                    </div>
                    {hostVisibility === opt.val && <span style={{ color: "var(--accent)", fontSize: 16 }}>✓</span>}
                  </div>
                ))}
              </div>

              <button className="btn btn-green" disabled={!hostTitle || !hostType || !hostLocation} onClick={hostSubmit}>
                🎲 Post Game
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );

  function hostSubmit() { handleHostSubmit(); }
}
