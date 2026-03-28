import { useState } from "react";

const GAMES = [
  { id: "catan", name: "Catan", emoji: "🏝️" },
  { id: "poker", name: "Poker", emoji: "🃏" },
  { id: "chess", name: "Chess", emoji: "♟️" },
  { id: "uno", name: "Uno", emoji: "🎴" },
  { id: "dnd", name: "D&D", emoji: "🐉" },
  { id: "magic", name: "MTG", emoji: "⚡" },
  { id: "risk", name: "Risk", emoji: "🌍" },
  { id: "codenames", name: "Codenames", emoji: "🕵️" },
  { id: "ticket", name: "Ticket to Ride", emoji: "🚂" },
  { id: "dominion", name: "Dominion", emoji: "👑" },
  { id: "azul", name: "Azul", emoji: "🔷" },
  { id: "pandemic", name: "Pandemic", emoji: "🧬" },
];

const NEARBY_GAMES = [
  {
    id: 1,
    game: "Catan",
    host: "Alex M.",
    distance: "0.3 mi",
    time: "Tonight 7pm",
    players: 3,
    max: 6,
    emoji: "🏝️",
    price: 10,
    priceDest: "prizePool",
    lat: 37.548,
    lng: -121.989,
    address: "The Nook Café, Fremont",
  },
  {
    id: 2,
    game: "Poker",
    host: "Jordan K.",
    distance: "0.7 mi",
    time: "Fri 8pm",
    players: 4,
    max: 8,
    emoji: "🃏",
    price: 20,
    priceDest: "prizePool",
    lat: 37.543,
    lng: -121.981,
    address: "Jordan's Place, Fremont",
  },
  {
    id: 3,
    game: "Chess",
    host: "Sam R.",
    distance: "1.1 mi",
    time: "Now",
    players: 1,
    max: 2,
    emoji: "♟️",
    price: null,
    priceDest: null,
    lat: 37.551,
    lng: -121.975,
    address: "Central Park, Fremont",
  },
  {
    id: 4,
    game: "MTG Draft",
    host: "Priya S.",
    distance: "2.0 mi",
    time: "Sun 2pm",
    players: 6,
    max: 8,
    emoji: "⚡",
    price: 15,
    priceDest: "toHost",
    lat: 37.557,
    lng: -121.993,
    address: "Priya's Game Room, Fremont",
  },
  {
    id: 5,
    game: "D&D",
    host: "Cole W.",
    distance: "2.3 mi",
    time: "Sat 6pm",
    players: 4,
    max: 6,
    emoji: "🐉",
    price: 5,
    priceDest: "toVenue",
    lat: 37.54,
    lng: -121.971,
    address: "Dragon's Lair LGS, Fremont",
  },
  {
    id: 6,
    game: "Codenames",
    host: "Maya L.",
    distance: "0.9 mi",
    time: "Tomorrow 3pm",
    players: 2,
    max: 8,
    emoji: "🕵️",
    price: null,
    priceDest: null,
    lat: 37.545,
    lng: -121.984,
    address: "Brew & Board, Fremont",
  },
];

const LEADERBOARD = [
  { rank: 1, name: "Marcus T.", wins: 47, games: 52, wr: 90, streak: 8 },
  { rank: 2, name: "Priya S.", wins: 38, games: 45, wr: 84, streak: 3 },
  { rank: 3, name: "Alex M.", wins: 29, games: 38, wr: 76, streak: 1 },
  { rank: 4, name: "Jordan K.", wins: 24, games: 33, wr: 73, streak: 5 },
  { rank: 5, name: "Sam R.", wins: 18, games: 27, wr: 67, streak: 0 },
];

const FRIENDS = [
  {
    name: "Marcus T.",
    status: "Playing Catan now",
    online: true,
    wins: 47,
    avatar: "M",
  },
  {
    name: "Priya S.",
    status: "Last seen 2h ago",
    online: false,
    wins: 38,
    avatar: "P",
  },
  {
    name: "Jordan K.",
    status: "Hosting Poker tonight",
    online: true,
    wins: 24,
    avatar: "J",
  },
];

const PRICE_DEST = {
  prizePool: "💰 Prize Pool",
  toHost: "🏠 Goes to Host",
  toVenue: "🏢 Venue Fee",
};

const css = `
@import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&display=swap');
*{box-sizing:border-box;margin:0;padding:0}
:root{
  --bg:#f4f1ec;--bg2:#ece8e1;--surface:#ffffff;--surface2:#f8f5f0;
  --border:#dbd6cc;--border2:#c5bfb4;
  --accent:#2d6a4f;--accent-lt:#d4eadc;--accent2:#1b4332;
  --amber:#b45309;--amber-lt:#fef3c7;
  --red:#dc2626;--text:#1c1a17;--text2:#4a4540;--muted:#8a8278;
}
body{background:var(--bg);color:var(--text);font-family:'DM Sans',sans-serif;min-height:100vh;overflow-x:hidden}
.app{display:flex;flex-direction:column;min-height:100vh;max-width:430px;margin:0 auto;background:var(--bg);position:relative}
.header{padding:18px 20px 0;display:flex;align-items:center;justify-content:space-between}
.logo{font-family:'DM Serif Display',serif;font-size:26px;color:var(--accent2);letter-spacing:-.5px}
.logo em{font-style:italic;color:var(--amber)}
.avatar-btn{width:36px;height:36px;border-radius:50%;background:var(--accent);border:none;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;cursor:pointer;color:#fff;flex-shrink:0}
.onboard{flex:1;display:flex;flex-direction:column;padding:36px 24px;animation:fadeUp .4s ease}
.onboard-emoji{font-size:60px;margin-bottom:16px;display:block;text-align:center}
.onboard-title{font-family:'DM Serif Display',serif;font-size:36px;color:var(--accent2);margin-bottom:10px;text-align:center;line-height:1.1}
.onboard-title em{font-style:italic;color:var(--amber)}
.onboard-sub{color:var(--muted);font-size:15px;line-height:1.5;text-align:center;margin-bottom:32px}
.field-label{font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:1px;margin-bottom:7px}
.field-input{width:100%;background:var(--surface);border:1.5px solid var(--border);border-radius:12px;padding:13px 15px;color:var(--text);font-family:'DM Sans',sans-serif;font-size:15px;outline:none;transition:border-color .2s;margin-bottom:16px}
.field-input:focus{border-color:var(--accent)}
select.field-input{cursor:pointer}
.games-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;margin-bottom:8px}
.game-chip{background:var(--surface);border:1.5px solid var(--border);border-radius:12px;padding:12px 8px;text-align:center;cursor:pointer;transition:all .15s;user-select:none}
.game-chip:hover{border-color:var(--accent);background:var(--accent-lt)}
.game-chip.sel{border-color:var(--accent);background:var(--accent-lt)}
.game-chip-emoji{font-size:22px;margin-bottom:4px}
.game-chip-name{font-size:10px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.3px}
.game-chip.sel .game-chip-name{color:var(--accent)}
.btn{width:100%;border:none;border-radius:13px;padding:15px;font-family:'DM Sans',sans-serif;font-size:15px;font-weight:700;cursor:pointer;transition:opacity .2s,transform .1s}
.btn:active{transform:scale(.98)}
.btn:disabled{opacity:.35;cursor:not-allowed}
.btn-green{background:var(--accent);color:#fff}
.btn-green:hover{opacity:.88}
.btn-outline{background:var(--surface);color:var(--text);border:1.5px solid var(--border)}
.btn-outline:hover{background:var(--bg2)}
.screen{flex:1;padding:0 0 90px;animation:fadeUp .3s ease}
.screen-hdr{padding:16px 20px 12px}
.screen-title{font-family:'DM Serif Display',serif;font-size:28px;color:var(--accent2)}
.screen-sub{color:var(--muted);font-size:13px;margin-top:3px}
.search-row{padding:0 20px 12px;display:flex;gap:8px}
.search-wrap{flex:1;position:relative}
.search-icon{position:absolute;left:12px;top:50%;transform:translateY(-50%);font-size:15px;color:var(--muted)}
.search-input{width:100%;background:var(--surface);border:1.5px solid var(--border);border-radius:11px;padding:10px 12px 10px 35px;font-family:'DM Sans',sans-serif;font-size:14px;color:var(--text);outline:none;transition:border-color .2s}
.search-input:focus{border-color:var(--accent)}
.filter-btn{background:var(--surface);border:1.5px solid var(--border);border-radius:11px;padding:10px 14px;font-size:13px;cursor:pointer;white-space:nowrap;color:var(--text2);font-family:'DM Sans',sans-serif;font-weight:700;transition:all .15s}
.filter-btn.on{background:var(--accent-lt);border-color:var(--accent);color:var(--accent)}
.map-wrap{margin:0 20px 14px;height:196px;background:var(--surface);border-radius:18px;border:1.5px solid var(--border);overflow:hidden;position:relative;box-shadow:0 2px 10px rgba(0,0,0,.06)}
.map-wrap svg{position:absolute;inset:0;width:100%;height:100%}
.map-pin{position:absolute;transform:translate(-50%,-100%);cursor:pointer;transition:transform .15s;z-index:5}
.map-pin:hover{transform:translate(-50%,-100%) scale(1.15)}
.pin-bubble{background:var(--surface);border:2px solid var(--accent);border-radius:20px;padding:3px 9px;font-size:12px;font-weight:700;display:flex;align-items:center;gap:4px;box-shadow:0 2px 8px rgba(0,0,0,.1);white-space:nowrap;color:var(--accent2)}
.pin-bubble.free{border-color:var(--muted);color:var(--muted)}
.pin-tail{width:2px;height:6px;background:var(--accent);margin:0 auto}
.pin-tail.free{background:var(--muted)}
.you-dot{position:absolute;width:13px;height:13px;background:var(--accent);border-radius:50%;border:2.5px solid #fff;box-shadow:0 0 0 5px rgba(45,106,79,.18);transform:translate(-50%,-50%);z-index:6}
.sec-label{padding:0 20px 9px;font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:1px}
.g-list{padding:0 16px;display:flex;flex-direction:column;gap:9px}
.g-card{background:var(--surface);border:1.5px solid var(--border);border-radius:16px;padding:13px 14px;cursor:pointer;transition:all .15s;box-shadow:0 1px 4px rgba(0,0,0,.04)}
.g-card:hover{border-color:var(--accent);box-shadow:0 3px 12px rgba(45,106,79,.1)}
.g-top{display:flex;align-items:flex-start;gap:11px}
.g-emoji{font-size:26px;min-width:34px;text-align:center;line-height:1}
.g-info{flex:1}
.g-name{font-weight:700;font-size:15px;color:var(--text)}
.g-sub{font-size:12px;color:var(--muted);margin-top:2px}
.g-right{text-align:right;flex-shrink:0}
.g-dist{font-size:12px;color:var(--accent);font-weight:700}
.g-time{font-size:11px;color:var(--muted);margin-top:2px}
.g-bot{margin-top:10px;padding-top:10px;border-top:1px solid var(--bg2);display:flex;align-items:center;justify-content:space-between;gap:8px}
.pips{display:flex;gap:3px;align-items:center}
.pip{width:15px;height:15px;border-radius:50%}
.pip.on{background:var(--accent)}
.pip.off{background:var(--bg2);border:1.5px solid var(--border)}
.pip-lbl{font-size:11px;color:var(--muted);margin-left:4px}
.price-tag{border-radius:8px;padding:3px 10px;font-size:12px;font-weight:700}
.price-tag.paid{background:var(--amber-lt);color:var(--amber)}
.price-tag.free{background:var(--accent-lt);color:var(--accent)}
.join-btn{background:var(--accent);border:none;border-radius:8px;padding:5px 13px;color:#fff;font-size:12px;font-weight:700;cursor:pointer;font-family:'DM Sans',sans-serif}
.join-btn:hover{opacity:.85}
.modal-overlay{position:fixed;inset:0;background:rgba(28,26,23,.38);backdrop-filter:blur(3px);z-index:100;display:flex;align-items:flex-end;animation:fadeIn .2s ease}
.modal{background:var(--surface);border-top:1.5px solid var(--border);border-radius:24px 24px 0 0;padding:22px 22px 48px;width:100%;max-height:90vh;overflow-y:auto;animation:slideUp .3s ease}
.m-handle{width:36px;height:4px;background:var(--border2);border-radius:2px;margin:0 auto 20px}
.m-title{font-family:'DM Serif Display',serif;font-size:24px;color:var(--accent2);margin-bottom:3px}
.m-sub{font-size:13px;color:var(--muted);margin-bottom:18px}
.confirm-box{display:flex;gap:13px;align-items:center;background:var(--surface2);border:1.5px solid var(--border);border-radius:14px;padding:13px;margin-bottom:16px}
.confirm-emoji{font-size:30px}
.confirm-name{font-weight:700;font-size:15px}
.confirm-meta{font-size:12px;color:var(--muted);margin-top:2px}
.spots-row{display:flex;align-items:center;justify-content:space-between;background:var(--surface2);border:1.5px solid var(--border);border-radius:13px;padding:14px 15px;margin-bottom:12px}
.spots-lbl{font-size:14px;font-weight:600}
.spots-sub{font-size:11px;color:var(--muted);margin-top:2px}
.qty{display:flex;align-items:center;gap:14px}
.qty-btn{width:32px;height:32px;border-radius:50%;background:var(--bg2);border:1.5px solid var(--border);font-size:18px;cursor:pointer;display:flex;align-items:center;justify-content:center;color:var(--text);font-weight:700;transition:all .15s}
.qty-btn:hover{background:var(--accent-lt);border-color:var(--accent)}
.qty-n{font-family:'DM Serif Display',serif;font-size:24px;color:var(--accent2);min-width:26px;text-align:center}
.breakdown{background:var(--surface2);border:1.5px solid var(--border);border-radius:13px;padding:13px 15px;margin-bottom:16px}
.b-row{display:flex;justify-content:space-between;font-size:13px;color:var(--text2);padding:3px 0}
.b-row.tot{font-weight:700;font-size:15px;color:var(--text);border-top:1px solid var(--border);margin-top:8px;padding-top:10px}
.dest-tag{display:inline-flex;align-items:center;gap:5px;background:var(--amber-lt);color:var(--amber);border-radius:8px;padding:4px 11px;font-size:12px;font-weight:700;margin-bottom:14px}
.free-note{background:var(--accent-lt);border-radius:12px;padding:11px 13px;margin-bottom:14px;font-size:13px;color:var(--accent);font-weight:600}
.card-row{display:flex;gap:8px}
.card-row .field-input{margin-bottom:0;flex:1}
.success-wrap{text-align:center;padding:36px 20px}
.success-emoji{font-size:60px;margin-bottom:14px;display:block}
.success-title{font-family:'DM Serif Display',serif;font-size:26px;color:var(--accent2);margin-bottom:8px}
.success-sub{font-size:14px;color:var(--muted);margin-bottom:24px;line-height:1.55}
.payout-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:16px}
.payout-opt{border:1.5px solid var(--border);border-radius:12px;padding:11px 8px;text-align:center;cursor:pointer;transition:all .15s;background:var(--surface2)}
.payout-opt:hover{border-color:var(--accent)}
.payout-opt.sel{border-color:var(--accent);background:var(--accent-lt)}
.payout-opt-icon{font-size:20px;margin-bottom:4px}
.payout-opt-label{font-size:10px;font-weight:700;color:var(--muted);text-transform:uppercase}
.payout-opt.sel .payout-opt-label{color:var(--accent)}
.lb-list{padding:0 16px;display:flex;flex-direction:column;gap:8px}
.lb-card{background:var(--surface);border:1.5px solid var(--border);border-radius:14px;padding:13px 14px;display:flex;align-items:center;gap:11px;transition:background .15s}
.lb-card:hover{background:var(--surface2)}
.lb-card.r1{border-color:#f59e0b;background:linear-gradient(135deg,#fffbeb,var(--surface))}
.lb-avatar{width:36px;height:36px;border-radius:50%;background:var(--accent);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px;color:#fff;flex-shrink:0}
.lb-name{font-weight:700;font-size:14px;flex:1}
.lb-sub{font-size:11px;color:var(--muted)}
.lb-wr{font-family:'DM Serif Display',serif;font-size:22px;color:var(--accent);text-align:right}
.streak{background:var(--amber-lt);color:var(--amber);border-radius:6px;padding:2px 7px;font-size:10px;font-weight:700}
.friends-list{padding:0 16px;display:flex;flex-direction:column;gap:9px}
.f-card{background:var(--surface);border:1.5px solid var(--border);border-radius:14px;padding:13px 14px;display:flex;align-items:center;gap:11px}
.f-avatar{width:42px;height:42px;border-radius:50%;background:var(--accent);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:16px;color:#fff;position:relative;flex-shrink:0}
.online-dot{position:absolute;bottom:1px;right:1px;width:10px;height:10px;border-radius:50%;background:#22c55e;border:2px solid var(--surface)}
.f-name{font-weight:700;font-size:14px}
.f-status{font-size:12px;color:var(--muted);margin-top:2px}
.f-wins{margin-left:auto;text-align:right}
.f-wins-n{font-family:'DM Serif Display',serif;font-size:22px;color:var(--accent)}
.f-wins-l{font-size:10px;color:var(--muted)}
.profile-hero{padding:20px 20px 20px;text-align:center}
.p-avatar{width:78px;height:78px;border-radius:50%;background:var(--accent);display:flex;align-items:center;justify-content:center;font-family:'DM Serif Display',serif;font-size:34px;color:#fff;margin:0 auto 12px;border:3px solid var(--border)}
.p-name{font-family:'DM Serif Display',serif;font-size:26px;color:var(--accent2)}
.p-handle{font-size:13px;color:var(--muted)}
.p-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;padding:0 20px 20px}
.stat-box{background:var(--surface);border:1.5px solid var(--border);border-radius:14px;padding:13px 10px;text-align:center}
.stat-n{font-family:'DM Serif Display',serif;font-size:28px;color:var(--accent)}
.stat-l{font-size:10px;color:var(--muted);font-weight:700;text-transform:uppercase;letter-spacing:.5px}
.p-games-lbl{padding:0 20px 9px;font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:1px}
.p-games-row{padding:0 20px;display:flex;flex-wrap:wrap;gap:7px}
.game-tag{background:var(--accent-lt);border:1.5px solid var(--accent);border-radius:8px;padding:4px 10px;font-size:12px;font-weight:700;color:var(--accent)}
.winner-list{display:flex;flex-direction:column;gap:8px;margin-bottom:16px}
.w-opt{background:var(--surface2);border:1.5px solid var(--border);border-radius:12px;padding:13px 14px;cursor:pointer;display:flex;align-items:center;gap:11px;transition:all .15s}
.w-opt:hover{border-color:var(--accent)}
.w-opt.sel{border-color:var(--accent);background:var(--accent-lt)}
.w-avatar{width:32px;height:32px;border-radius:50%;background:var(--accent);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;color:#fff;flex-shrink:0}
.bottom-nav{position:fixed;bottom:0;left:50%;transform:translateX(-50%);width:100%;max-width:430px;background:rgba(244,241,236,.94);backdrop-filter:blur(14px);border-top:1.5px solid var(--border);display:grid;grid-template-columns:repeat(5,1fr);padding:10px 0 20px;z-index:50}
.nav-btn{display:flex;flex-direction:column;align-items:center;gap:3px;background:none;border:none;cursor:pointer;color:var(--muted);transition:color .15s;padding:4px}
.nav-btn.on{color:var(--accent)}
.nav-icon{font-size:20px}
.nav-lbl{font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.5px}
.fab{position:fixed;bottom:90px;right:calc(50% - 215px + 18px);width:50px;height:50px;background:var(--accent);border:none;border-radius:50%;color:#fff;font-size:22px;cursor:pointer;box-shadow:0 4px 16px rgba(45,106,79,.3);z-index:49;display:flex;align-items:center;justify-content:center;transition:transform .15s}
.fab:hover{transform:scale(1.08)}
.toast{position:fixed;top:16px;left:50%;transform:translateX(-50%);background:var(--accent2);color:#fff;border-radius:12px;padding:10px 20px;font-weight:700;font-size:13px;z-index:200;animation:toastIn .3s ease,toastOut .3s ease 2.2s forwards;white-space:nowrap;box-shadow:0 4px 20px rgba(0,0,0,.15)}
.mt8{margin-top:8px}.mt12{margin-top:12px}.mt16{margin-top:16px}
@keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
@keyframes fadeIn{from{opacity:0}to{opacity:1}}
@keyframes slideUp{from{transform:translateY(100%)}to{transform:translateY(0)}}
@keyframes toastIn{from{opacity:0;transform:translateX(-50%) translateY(-8px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}
@keyframes toastOut{from{opacity:1}to{opacity:0}}
`;

function FakeMap({ games, onPin }) {
  const minLat = 37.538,
    maxLat = 37.56,
    minLng = -121.997,
    maxLng = -121.968;
  const tx = (lng) => ((lng - minLng) / (maxLng - minLng)) * 100;
  const ty = (lat) => (1 - (lat - minLat) / (maxLat - minLat)) * 100;
  return (
    <div className="map-wrap">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <rect width="100" height="100" fill="#ede8e0" />
        <rect x="5" y="60" width="18" height="14" fill="#c8dfc8" rx="1" />
        <rect x="68" y="10" width="22" height="18" fill="#c8dfc8" rx="1" />
        <rect x="80" y="62" width="20" height="10" fill="#b8d4e8" rx="2" />
        {[
          [10, 8, 18, 10],
          [32, 8, 16, 10],
          [55, 8, 12, 10],
          [10, 22, 14, 12],
          [28, 22, 20, 12],
          [52, 22, 14, 12],
          [70, 30, 12, 10],
          [8, 38, 22, 10],
          [34, 38, 14, 10],
          [52, 36, 14, 10],
          [70, 42, 14, 10],
          [8, 52, 16, 8],
          [28, 52, 20, 8],
          [52, 50, 14, 8],
          [8, 64, 14, 12],
          [26, 66, 18, 10],
          [48, 64, 18, 10],
          [8, 80, 20, 12],
          [32, 80, 18, 12],
          [54, 78, 12, 12],
          [70, 76, 18, 12],
        ].map(([x, y, w, h], i) => (
          <rect
            key={i}
            x={x}
            y={y}
            width={w}
            height={h}
            fill="#ddd8d0"
            rx="1"
          />
        ))}
        {[18, 32, 46, 60, 74, 88].map((y, i) => (
          <rect key={i} x="0" y={y} width="100" height="2.5" fill="#e8e3dc" />
        ))}
        {[20, 38, 54, 70, 85].map((x, i) => (
          <rect key={i} x={x} y="0" width="2.5" height="100" fill="#e8e3dc" />
        ))}
        <text x="6" y="69" fontSize="3" fill="#9a9488" fontFamily="sans-serif">
          Niles Park
        </text>
        <text
          x="69"
          y="19"
          fontSize="2.8"
          fill="#9a9488"
          fontFamily="sans-serif"
        >
          Central Park
        </text>
        <text
          x="81"
          y="68"
          fontSize="2.5"
          fill="#7aadcc"
          fontFamily="sans-serif"
        >
          Lake
        </text>
      </svg>
      <div
        className="you-dot"
        style={{ left: `${tx(-121.982)}%`, top: `${ty(37.549)}%` }}
      />
      {games.map((g) => (
        <div
          key={g.id}
          className="map-pin"
          style={{ left: `${tx(g.lng)}%`, top: `${ty(g.lat)}%` }}
          onClick={() => onPin(g)}
        >
          <div className={`pin-bubble${g.price ? "" : " free"}`}>
            {g.emoji} {g.price ? `$${g.price}` : "Free"}
          </div>
          <div className={`pin-tail${g.price ? "" : " free"}`} />
        </div>
      ))}
    </div>
  );
}

export default function LvlUp() {
  const [phase, setPhase] = useState("welcome");
  const [tab, setTab] = useState("discover");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [selGames, setSelGames] = useState([]);
  const [search, setSearch] = useState("");
  const [filterSoon, setFilterSoon] = useState(false);
  const [showHost, setShowHost] = useState(false);
  const [showWinner, setShowWinner] = useState(null);
  const [confirmG, setConfirmG] = useState(null);
  const [joinStep, setJoinStep] = useState("confirm");
  const [spots, setSpots] = useState(1);
  const [joined, setJoined] = useState([]);
  const [selWinner, setSelWinner] = useState(null);
  const [toast, setToast] = useState(null);
  const [hostGame, setHostGame] = useState("");
  const [hostTime, setHostTime] = useState("");
  const [hostSpots, setHostSpots] = useState("6");
  const [hostPrice, setHostPrice] = useState("");
  const [hostPayout, setHostPayout] = useState("prizePool");

  const showToast = (m) => {
    setToast(m);
    setTimeout(() => setToast(null), 2600);
  };
  const toggleGame = (id) =>
    setSelGames((g) =>
      g.includes(id) ? g.filter((x) => x !== id) : [...g, id]
    );
  const openJoin = (g) => {
    if (joined.includes(g.id)) return;
    setConfirmG(g);
    setSpots(1);
    setJoinStep("confirm");
  };
  const closeConfirm = () => setConfirmG(null);
  const completePay = () => {
    setJoined((j) => [...j, confirmG.id]);
    setJoinStep("success");
  };
  const hostSubmit = () => {
    setShowHost(false);
    showToast("🎉 Game posted! Players can find you.");
    setHostGame("");
    setHostTime("");
    setHostSpots("6");
    setHostPrice("");
    setHostPayout("prizePool");
  };
  const logWinner = () => {
    if (!selWinner) return;
    showToast(`🏆 ${selWinner} wins!`);
    setShowWinner(null);
    setSelWinner(null);
  };

  const SOON = ["Now", "Tonight 7pm", "Tomorrow 3pm"];
  const filtered = NEARBY_GAMES.filter((g) => {
    const ms =
      !search ||
      g.game.toLowerCase().includes(search.toLowerCase()) ||
      g.host.toLowerCase().includes(search.toLowerCase());
    const mf = !filterSoon || SOON.includes(g.time);
    return ms && mf;
  });

  const players = ["You", "Alex M.", "Jordan K.", "Sam R."];
  const total = confirmG?.price ? confirmG.price * spots + 0.99 : 0;

  return (
    <>
      <style>{css}</style>
      <div className="app">
        {toast && <div className="toast">{toast}</div>}

        {phase === "welcome" && (
          <div className="onboard">
            <div style={{ flex: 0.3 }} />
            <span className="onboard-emoji">♟️</span>
            <div className="onboard-title">
              Lvl<em>Up</em>
            </div>
            <div className="onboard-sub">
              Find board game nights near you. Reserve your spot. Track your
              wins.
            </div>
            <div style={{ flex: 1 }} />
            <button
              className="btn btn-green"
              onClick={() => setPhase("profile")}
            >
              Get Started →
            </button>
            <div
              style={{
                marginTop: 12,
                textAlign: "center",
                fontSize: 13,
                color: "var(--muted)",
              }}
            >
              Have an account?{" "}
              <span
                style={{
                  color: "var(--accent)",
                  cursor: "pointer",
                  fontWeight: 700,
                }}
                onClick={() => setPhase("app")}
              >
                Sign in
              </span>
            </div>
          </div>
        )}

        {phase === "profile" && (
          <div className="onboard">
            <div style={{ marginBottom: 28 }}>
              <div
                className="onboard-title"
                style={{ textAlign: "left", fontSize: 30 }}
              >
                Create Profile
              </div>
              <div
                className="onboard-sub"
                style={{ textAlign: "left", margin: 0 }}
              >
                Tell us who you are
              </div>
            </div>
            <div className="field-label">Your Name</div>
            <input
              className="field-input"
              placeholder="e.g. Marcus Torres"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <div className="field-label">Username</div>
            <input
              className="field-input"
              placeholder="e.g. @marcus_plays"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
            <div style={{ flex: 1 }} />
            <button
              className="btn btn-green"
              disabled={!name || !username}
              onClick={() => setPhase("games")}
            >
              Continue →
            </button>
          </div>
        )}

        {phase === "games" && (
          <div className="onboard">
            <div style={{ marginBottom: 20 }}>
              <div
                className="onboard-title"
                style={{ textAlign: "left", fontSize: 30 }}
              >
                What do you play?
              </div>
              <div
                className="onboard-sub"
                style={{ textAlign: "left", margin: 0 }}
              >
                Pick your games — update anytime.
              </div>
            </div>
            <div className="games-grid">
              {GAMES.map((g) => (
                <div
                  key={g.id}
                  className={`game-chip${
                    selGames.includes(g.id) ? " sel" : ""
                  }`}
                  onClick={() => toggleGame(g.id)}
                >
                  <div className="game-chip-emoji">{g.emoji}</div>
                  <div className="game-chip-name">{g.name}</div>
                </div>
              ))}
            </div>
            <div style={{ flex: 1 }} />
            <button
              className="btn btn-green mt16"
              disabled={selGames.length === 0}
              onClick={() => setPhase("app")}
            >
              Find Games ({selGames.length} selected) →
            </button>
          </div>
        )}

        {phase === "app" && (
          <>
            <div className="header">
              <div className="logo">
                Lvl<em>Up</em>
              </div>
              <div className="avatar-btn" onClick={() => setTab("profile")}>
                {name ? name[0].toUpperCase() : "Y"}
              </div>
            </div>

            <button className="fab" onClick={() => setShowHost(true)}>
              ＋
            </button>

            {tab === "discover" && (
              <div className="screen">
                <div className="screen-hdr">
                  <div className="screen-title">Nearby Games</div>
                  <div className="screen-sub">
                    📍 Fremont, CA · {filtered.length} open
                  </div>
                </div>
                <div className="search-row">
                  <div className="search-wrap">
                    <span className="search-icon">🔍</span>
                    <input
                      className="search-input"
                      placeholder="Search game or host…"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                  <button
                    className={`filter-btn${filterSoon ? " on" : ""}`}
                    onClick={() => setFilterSoon((f) => !f)}
                  >
                    ⚡ Soon
                  </button>
                </div>
                <FakeMap games={filtered} onPin={openJoin} />
                <div className="sec-label">Open Games</div>
                <div className="g-list">
                  {filtered.length === 0 && (
                    <div
                      style={{
                        textAlign: "center",
                        padding: "20px 0",
                        color: "var(--muted)",
                        fontSize: 14,
                      }}
                    >
                      No games match your search.
                    </div>
                  )}
                  {filtered.map((g) => {
                    const isJoined = joined.includes(g.id);
                    const isFull = g.players >= g.max;
                    return (
                      <div
                        key={g.id}
                        className="g-card"
                        onClick={() => !isJoined && !isFull && openJoin(g)}
                      >
                        <div className="g-top">
                          <div className="g-emoji">{g.emoji}</div>
                          <div className="g-info">
                            <div className="g-name">{g.game}</div>
                            <div className="g-sub">
                              By {g.host} · {g.address}
                            </div>
                          </div>
                          <div className="g-right">
                            <div className="g-dist">{g.distance}</div>
                            <div className="g-time">{g.time}</div>
                          </div>
                        </div>
                        <div className="g-bot">
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 5,
                            }}
                          >
                            <div className="pips">
                              {Array.from({ length: g.max }).map((_, i) => (
                                <div
                                  key={i}
                                  className={`pip ${
                                    i < g.players ? "on" : "off"
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="pip-lbl">
                              {g.players}/{g.max}
                            </span>
                          </div>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 8,
                            }}
                          >
                            <div
                              className={`price-tag ${
                                g.price ? "paid" : "free"
                              }`}
                            >
                              {g.price ? `$${g.price}/person` : "Free"}
                            </div>
                            {isJoined ? (
                              <span
                                style={{
                                  fontSize: 11,
                                  color: "var(--accent)",
                                  fontWeight: 700,
                                }}
                              >
                                ✓ Reserved
                              </span>
                            ) : isFull ? (
                              <span
                                style={{
                                  fontSize: 11,
                                  color: "var(--muted)",
                                  fontWeight: 700,
                                }}
                              >
                                Full
                              </span>
                            ) : (
                              <button
                                className="join-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openJoin(g);
                                }}
                              >
                                Reserve
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === "leaderboard" && (
              <div className="screen">
                <div className="screen-hdr">
                  <div className="screen-title">Leaderboard</div>
                  <div className="screen-sub">All-time · All games</div>
                </div>
                <div className="lb-list">
                  {LEADERBOARD.map((p) => (
                    <div
                      key={p.rank}
                      className={`lb-card${p.rank === 1 ? " r1" : ""}`}
                    >
                      <div
                        style={{
                          fontSize: 18,
                          minWidth: 22,
                          textAlign: "center",
                        }}
                      >
                        {["🥇", "🥈", "🥉"][p.rank - 1] || (
                          <span
                            style={{
                              fontFamily: "DM Serif Display,serif",
                              color: "var(--muted)",
                              fontSize: 18,
                            }}
                          >
                            {p.rank}
                          </span>
                        )}
                      </div>
                      <div className="lb-avatar">{p.name[0]}</div>
                      <div style={{ flex: 1 }}>
                        <div className="lb-name">{p.name}</div>
                        <div
                          style={{
                            display: "flex",
                            gap: 6,
                            alignItems: "center",
                            marginTop: 2,
                          }}
                        >
                          <span className="lb-sub">
                            {p.wins}W · {p.games} games
                          </span>
                          {p.streak > 0 && (
                            <span className="streak">🔥 {p.streak}</span>
                          )}
                        </div>
                      </div>
                      <div>
                        <div className="lb-wr">{p.wr}%</div>
                        <div
                          style={{
                            fontSize: 10,
                            color: "var(--muted)",
                            textAlign: "right",
                          }}
                        >
                          win rate
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div style={{ padding: "20px 16px 0" }}>
                  <div className="sec-label" style={{ padding: "0 0 9px" }}>
                    Log a Result
                  </div>
                  <div className="g-list" style={{ padding: 0 }}>
                    {NEARBY_GAMES.slice(0, 3).map((g) => (
                      <div
                        key={g.id}
                        className="g-card"
                        onClick={() => {
                          setShowWinner(g);
                          setSelWinner(null);
                        }}
                      >
                        <div className="g-top">
                          <div className="g-emoji">{g.emoji}</div>
                          <div className="g-info">
                            <div className="g-name">{g.game}</div>
                            <div className="g-sub">
                              {g.time} · {g.players}/{g.max} players
                            </div>
                          </div>
                          <span
                            style={{
                              color: "var(--accent)",
                              fontSize: 13,
                              fontWeight: 700,
                            }}
                          >
                            Log →
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === "friends" && (
              <div className="screen">
                <div className="screen-hdr">
                  <div className="screen-title">Friends</div>
                  <div className="screen-sub">
                    {FRIENDS.filter((f) => f.online).length} online now
                  </div>
                </div>
                <div className="friends-list">
                  {FRIENDS.map((f) => (
                    <div key={f.name} className="f-card">
                      <div className="f-avatar">
                        {f.avatar}
                        {f.online && <div className="online-dot" />}
                      </div>
                      <div>
                        <div className="f-name">{f.name}</div>
                        <div className="f-status">{f.status}</div>
                      </div>
                      <div className="f-wins">
                        <div className="f-wins-n">{f.wins}</div>
                        <div className="f-wins-l">WINS</div>
                      </div>
                    </div>
                  ))}
                  <button className="btn btn-outline mt8">+ Add Friends</button>
                </div>
              </div>
            )}

            {tab === "profile" && (
              <div className="screen">
                <div className="profile-hero">
                  <div className="p-avatar">
                    {name ? name[0].toUpperCase() : "Y"}
                  </div>
                  <div className="p-name">{name || "Your Name"}</div>
                  <div className="p-handle">
                    {username || "@username"} · Fremont, CA
                  </div>
                </div>
                <div className="p-stats">
                  <div className="stat-box">
                    <div className="stat-n">12</div>
                    <div className="stat-l">Wins</div>
                  </div>
                  <div className="stat-box">
                    <div className="stat-n">18</div>
                    <div className="stat-l">Games</div>
                  </div>
                  <div className="stat-box">
                    <div className="stat-n">67%</div>
                    <div className="stat-l">Win Rate</div>
                  </div>
                </div>
                <div className="p-games-lbl">Your Games</div>
                <div className="p-games-row">
                  {(selGames.length > 0
                    ? GAMES.filter((g) => selGames.includes(g.id))
                    : GAMES.slice(0, 4)
                  ).map((g) => (
                    <div key={g.id} className="game-tag">
                      {g.emoji} {g.name}
                    </div>
                  ))}
                </div>
                <div style={{ padding: "22px 20px 0" }}>
                  <button
                    className="btn btn-outline"
                    onClick={() => {
                      setPhase("welcome");
                      setJoined([]);
                    }}
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            )}

            <div className="bottom-nav">
              {[
                { id: "discover", icon: "🗺️", label: "Discover" },
                { id: "leaderboard", icon: "🏆", label: "Ranks" },
                {
                  id: "host",
                  icon: "🎲",
                  label: "Host",
                  action: () => setShowHost(true),
                },
                { id: "friends", icon: "👥", label: "Friends" },
                { id: "profile", icon: "👤", label: "Profile" },
              ].map((n) => (
                <button
                  key={n.id}
                  className={`nav-btn${tab === n.id ? " on" : ""}`}
                  onClick={() => (n.action ? n.action() : setTab(n.id))}
                >
                  <span className="nav-icon">{n.icon}</span>
                  <span className="nav-lbl">{n.label}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {/* ── CONFIRM + PAY ── */}
        {confirmG && (
          <div className="modal-overlay" onClick={closeConfirm}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="m-handle" />

              {joinStep === "confirm" && (
                <>
                  <div className="m-title">Reserve a Spot</div>
                  <div className="m-sub">{confirmG.address}</div>
                  <div className="confirm-box">
                    <div className="confirm-emoji">{confirmG.emoji}</div>
                    <div>
                      <div className="confirm-name">{confirmG.game}</div>
                      <div className="confirm-meta">
                        Hosted by {confirmG.host} · {confirmG.time}
                      </div>
                      <div className="confirm-meta">
                        {confirmG.players}/{confirmG.max} players ·{" "}
                        {confirmG.max - confirmG.players} spots left
                      </div>
                    </div>
                  </div>
                  <div className="spots-row">
                    <div>
                      <div className="spots-lbl">How many spots?</div>
                      <div className="spots-sub">
                        Reserve for yourself + friends
                      </div>
                    </div>
                    <div className="qty">
                      <button
                        className="qty-btn"
                        onClick={() => setSpots((s) => Math.max(1, s - 1))}
                      >
                        −
                      </button>
                      <div className="qty-n">{spots}</div>
                      <button
                        className="qty-btn"
                        onClick={() =>
                          setSpots((s) =>
                            Math.min(confirmG.max - confirmG.players, s + 1)
                          )
                        }
                      >
                        +
                      </button>
                    </div>
                  </div>
                  {confirmG.price ? (
                    <>
                      <div className="dest-tag">
                        {PRICE_DEST[confirmG.priceDest]}
                      </div>
                      <div className="breakdown">
                        <div className="b-row">
                          <span>Entry fee × {spots}</span>
                          <span>
                            ${confirmG.price} × {spots} = $
                            {confirmG.price * spots}
                          </span>
                        </div>
                        <div className="b-row">
                          <span>Platform fee</span>
                          <span>$0.99</span>
                        </div>
                        <div className="b-row tot">
                          <span>Total due today</span>
                          <span>${total.toFixed(2)}</span>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="free-note">
                      🎉 This game is free — your reservation holds your spot.
                    </div>
                  )}
                  <button
                    className="btn btn-green"
                    onClick={() =>
                      confirmG.price ? setJoinStep("pay") : completePay()
                    }
                  >
                    {confirmG.price
                      ? `Pay $${total.toFixed(2)} & Reserve →`
                      : "Confirm Reservation"}
                  </button>
                  <button
                    className="btn btn-outline mt8"
                    onClick={closeConfirm}
                  >
                    Cancel
                  </button>
                </>
              )}

              {joinStep === "pay" && (
                <>
                  <div className="m-title">Payment</div>
                  <div className="m-sub">
                    {spots} spot{spots > 1 ? "s" : ""} · {confirmG.game}
                  </div>
                  <div className="dest-tag" style={{ marginBottom: 14 }}>
                    {PRICE_DEST[confirmG.priceDest]}
                  </div>
                  <div className="field-label">Card Number</div>
                  <input
                    className="field-input"
                    placeholder="1234 5678 9012 3456"
                    maxLength={19}
                  />
                  <div className="card-row">
                    <div style={{ flex: 1 }}>
                      <div className="field-label">Expiry</div>
                      <input className="field-input" placeholder="MM/YY" />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div className="field-label">CVV</div>
                      <input className="field-input" placeholder="···" />
                    </div>
                  </div>
                  <div className="field-label">Name on Card</div>
                  <input className="field-input" placeholder="Full name" />
                  <div className="breakdown">
                    <div className="b-row">
                      <span>
                        {confirmG.game} × {spots} spot{spots > 1 ? "s" : ""}
                      </span>
                      <span>${(confirmG.price * spots).toFixed(2)}</span>
                    </div>
                    <div className="b-row">
                      <span>Platform fee</span>
                      <span>$0.99</span>
                    </div>
                    <div className="b-row tot">
                      <span>Total</span>
                      <span>${total.toFixed(2)}</span>
                    </div>
                  </div>
                  <button className="btn btn-green" onClick={completePay}>
                    🔒 Pay ${total.toFixed(2)}
                  </button>
                  <button
                    className="btn btn-outline mt8"
                    onClick={() => setJoinStep("confirm")}
                  >
                    ← Back
                  </button>
                  <div
                    style={{
                      textAlign: "center",
                      marginTop: 12,
                      fontSize: 11,
                      color: "var(--muted)",
                    }}
                  >
                    🔒 256-bit encryption · Cancel 24h before for full refund
                  </div>
                </>
              )}

              {joinStep === "success" && (
                <div className="success-wrap">
                  <span className="success-emoji">🎉</span>
                  <div
                    className="m-title"
                    style={{
                      textAlign: "center",
                      fontSize: 26,
                      marginBottom: 8,
                    }}
                  >
                    You're in!
                  </div>
                  <div
                    style={{
                      fontSize: 14,
                      color: "var(--muted)",
                      marginBottom: 20,
                      lineHeight: 1.55,
                    }}
                  >
                    {spots > 1
                      ? `${spots} spots reserved`
                      : "Your spot is confirmed"}{" "}
                    for <strong>{confirmG.game}</strong> hosted by{" "}
                    {confirmG.host}.<br />
                    <br />
                    {confirmG.time} · {confirmG.address}
                  </div>
                  {confirmG.price && (
                    <div
                      className="dest-tag"
                      style={{ marginBottom: 20, fontSize: 13 }}
                    >
                      {PRICE_DEST[confirmG.priceDest]} · ${total.toFixed(2)}{" "}
                      paid
                    </div>
                  )}
                  <button className="btn btn-green" onClick={closeConfirm}>
                    Done ✓
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── HOST MODAL ── */}
        {showHost && (
          <div className="modal-overlay" onClick={() => setShowHost(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="m-handle" />
              <div className="m-title">Host a Game</div>
              <div className="m-sub">Fill in the details and go live</div>
              <div className="field-label">Game</div>
              <select
                className="field-input"
                value={hostGame}
                onChange={(e) => setHostGame(e.target.value)}
              >
                <option value="">Select a game…</option>
                {GAMES.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.emoji} {g.name}
                  </option>
                ))}
              </select>
              <div className="field-label">Date & Time</div>
              <input
                className="field-input"
                type="datetime-local"
                value={hostTime}
                onChange={(e) => setHostTime(e.target.value)}
              />
              <div className="field-label">Max Players</div>
              <input
                className="field-input"
                type="number"
                min="2"
                max="20"
                value={hostSpots}
                onChange={(e) => setHostSpots(e.target.value)}
              />
              <div className="field-label">Entry Fee (optional)</div>
              <input
                className="field-input"
                type="number"
                min="0"
                placeholder="Leave blank for free"
                value={hostPrice}
                onChange={(e) => setHostPrice(e.target.value)}
                style={{ marginBottom: hostPrice ? 12 : 16 }}
              />
              {hostPrice && (
                <>
                  <div className="field-label" style={{ marginBottom: 8 }}>
                    Where does the money go?
                  </div>
                  <div className="payout-grid">
                    {[
                      { id: "prizePool", icon: "💰", label: "Prize Pool" },
                      { id: "toHost", icon: "🏠", label: "Host" },
                      { id: "toVenue", icon: "🏢", label: "Venue" },
                    ].map((o) => (
                      <div
                        key={o.id}
                        className={`payout-opt${
                          hostPayout === o.id ? " sel" : ""
                        }`}
                        onClick={() => setHostPayout(o.id)}
                      >
                        <div className="payout-opt-icon">{o.icon}</div>
                        <div className="payout-opt-label">{o.label}</div>
                      </div>
                    ))}
                  </div>
                </>
              )}
              <button
                className="btn btn-green"
                disabled={!hostGame || !hostTime}
                onClick={hostSubmit}
              >
                Post Game 🎲
              </button>
            </div>
          </div>
        )}

        {/* ── LOG WINNER ── */}
        {showWinner && (
          <div className="modal-overlay" onClick={() => setShowWinner(null)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="m-handle" />
              <div className="m-title">Who won?</div>
              <div className="m-sub">
                {showWinner.emoji} {showWinner.game} · {showWinner.time}
              </div>
              <div className="winner-list">
                {players.map((p) => (
                  <div
                    key={p}
                    className={`w-opt${selWinner === p ? " sel" : ""}`}
                    onClick={() => setSelWinner(p)}
                  >
                    <div className="w-avatar">{p[0]}</div>
                    <span style={{ fontWeight: 600 }}>{p}</span>
                    {selWinner === p && (
                      <span
                        style={{ marginLeft: "auto", color: "var(--accent)" }}
                      >
                        ✓
                      </span>
                    )}
                  </div>
                ))}
              </div>
              <button
                className="btn btn-green"
                disabled={!selWinner}
                onClick={logWinner}
              >
                🏆 Log Winner
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
