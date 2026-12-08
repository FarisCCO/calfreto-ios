import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Users,
  Bot,
  Trophy,
  Sparkles,
  RotateCcw,
  BookOpen,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Crown,
  ArrowRight,
  Smartphone,
  Play,
  SlidersHorizontal,
  X,
  Plus,
  Minus,
  Shuffle,
  Info,
  Fan,
  LayoutGrid,
  ChevronUp,
  Flame,
  ShieldCheck,
  Wifi,
  Copy,
  Check,
  LogIn,
  Volume2,
  VolumeX,
  UserCheck,
  Award,
  Medal,
  Edit3,
  Mic,
  Send,
  MessageSquare,
  Square,
  RefreshCw,
  LogOut
} from 'lucide-react';
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
  collection,
  addDoc,
  query,
  orderBy,
  limit
} from 'firebase/firestore';

const MANUAL_FIREBASE_CONFIG = {
  apiKey: "AIzaSyDZzDbTDMieAMFPHaEWAK4kBQWn0i-cLco",
  authDomain: "calfreto-941a4.firebaseapp.com",
  projectId: "calfreto-941a4",
  storageBucket: "calfreto-941a4.firebasestorage.app",
  messagingSenderId: "1047154662115",
  appId: "1:1047154662115:web:8bb23ba27ac6bc0f5c43d6",
  measurementId: "G-V97CP20CSL"
};

function getFirebaseRuntime() {
  try {
    const cfg = MANUAL_FIREBASE_CONFIG;
    if (!cfg || !cfg.apiKey) return null;
    const app = getApps().length ? getApps()[0] : initializeApp(cfg);
    return {
      app,
      auth: getAuth(app),
      db: getFirestore(app),
      appId: cfg.projectId || 'calfreto-default'
    };
  } catch {
    return null;
  }
}

const FIREBASE_ENV = getFirebaseRuntime();

async function ensureFirebaseAuthenticated() {
  if (!FIREBASE_ENV) return null;
  if (FIREBASE_ENV.auth.currentUser) return FIREBASE_ENV.auth.currentUser;
  try {
    const cred = await signInAnonymously(FIREBASE_ENV.auth);
    return cred.user;
  } catch {
    return new Promise((resolve) => {
      const unsub = onAuthStateChanged(FIREBASE_ENV.auth, (u) => {
        if (u) {
          unsub();
          resolve(u);
        }
      });
    });
  }
}

// ============================================================================
// SHARED SINGLETON AUDIO ENGINE (UNLOCKS RELIABLY ON IOS SAFARI & DESKTOP)
// ============================================================================

let sharedAudioCtx = null;

function getUnlockedAudioContext() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function playTurnNotificationChime() {
  try {
    const ctx = getUnlockedAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const taps = [
      { delay: 0.0, centerFreq: 1350, bodyFreq: 210 },
      { delay: 0.13, centerFreq: 1550, bodyFreq: 245 }
    ];

    taps.forEach(({ delay, centerFreq, bodyFreq }) => {
      const t = now + delay;

      const bufLen = Math.floor(ctx.sampleRate * 0.035);
      const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.22));
      }

      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(centerFreq, t);
      filter.Q.setValueAtTime(3.2, t);

      const tapGain = ctx.createGain();
      tapGain.gain.setValueAtTime(0.001, t);
      tapGain.gain.linearRampToValueAtTime(0.75, t + 0.002);
      tapGain.gain.exponentialRampToValueAtTime(0.001, t + 0.032);

      noise.connect(filter);
      filter.connect(tapGain);
      tapGain.connect(ctx.destination);
      noise.start(t);
      noise.stop(t + 0.036);

      const bodyOsc = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      bodyOsc.type = 'sine';
      bodyOsc.frequency.setValueAtTime(bodyFreq, t);
      bodyOsc.frequency.exponentialRampToValueAtTime(110, t + 0.04);

      bodyGain.gain.setValueAtTime(0.001, t);
      bodyGain.gain.linearRampToValueAtTime(0.32, t + 0.003);
      bodyGain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);

      bodyOsc.connect(bodyGain);
      bodyGain.connect(ctx.destination);
      bodyOsc.start(t);
      bodyOsc.stop(t + 0.05);
    });
  } catch {
    // Ignore autoplay restrictions
  }
}

function playMultiDiscardWowSound(cardCount = 3) {
  try {
    const ctx = getUnlockedAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (cardCount === 3) {
      const notes = [587.33, 622.25, 739.99, 783.99, 880.0, 1174.66];
      notes.forEach((freq, idx) => {
        const startTime = now + idx * 0.055;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.exponentialRampToValueAtTime(0.24, startTime + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.42);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startTime);
        osc.stop(startTime + 0.45);
      });
    } else if (cardCount === 4) {
      const bassOsc = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bassOsc.type = 'sine';
      bassOsc.frequency.setValueAtTime(146.83, now);
      bassOsc.frequency.exponentialRampToValueAtTime(73.42, now + 0.35);
      bassGain.gain.setValueAtTime(0.001, now);
      bassGain.gain.linearRampToValueAtTime(0.3, now + 0.02);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      bassOsc.connect(bassGain);
      bassGain.connect(ctx.destination);
      bassOsc.start(now);
      bassOsc.stop(now + 0.4);

      const bigNotes = [587.33, 739.99, 880.0, 1174.66, 1479.98];
      bigNotes.forEach((freq, idx) => {
        const startTime = now + idx * 0.065;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2200, startTime);

        osc.frequency.setValueAtTime(freq, startTime);
        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.exponentialRampToValueAtTime(0.2, startTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.52);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startTime);
        osc.stop(startTime + 0.55);
      });
    } else {
      const subOsc = ctx.createOscillator();
      const subGain = ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(164.81, now);
      subOsc.frequency.exponentialRampToValueAtTime(55.0, now + 0.5);
      subGain.gain.setValueAtTime(0.001, now);
      subGain.gain.linearRampToValueAtTime(0.35, now + 0.02);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      subOsc.connect(subGain);
      subGain.connect(ctx.destination);
      subOsc.start(now);
      subOsc.stop(now + 0.58);

      const megaNotes = [659.25, 830.61, 987.77, 1318.51, 1661.22, 1975.53];
      megaNotes.forEach((freq, idx) => {
        const startTime = now + idx * 0.05;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, startTime);
        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.exponentialRampToValueAtTime(0.25, startTime + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.65);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startTime);
        osc.stop(startTime + 0.68);
      });
    }
  } catch {
    // Ignore audio restrictions
  }
}

function playCalfretoCallSound(isSafeCall) {
  try {
    const ctx = getUnlockedAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (isSafeCall) {
      const chord = [523.25, 659.25, 783.99, 1046.5];
      chord.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.06);
        gain.gain.setValueAtTime(0.001, now + i * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.22, now + i * 0.06 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.65);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.06);
        osc.stop(now + i * 0.06 + 0.7);
      });

      const bufferSize = Math.floor(ctx.sampleRate * 1.4);
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(1150, now);
      bandpass.Q.setValueAtTime(0.85, now);

      const applauseGain = ctx.createGain();
      applauseGain.gain.setValueAtTime(0.001, now + 0.05);
      applauseGain.gain.linearRampToValueAtTime(0.22, now + 0.35);
      applauseGain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);

      noise.connect(bandpass);
      bandpass.connect(applauseGain);
      applauseGain.connect(ctx.destination);
      noise.start(now + 0.05);
      noise.stop(now + 1.45);
    } else {
      const booSteps = [
        { freq: 293.66, time: 0.0, dur: 0.28 },
        { freq: 277.18, time: 0.3, dur: 0.28 },
        { freq: 261.63, time: 0.6, dur: 0.28 },
        { freq: 246.94, time: 0.9, dur: 0.75, slideTo: 185.0 }
      ];

      booSteps.forEach((step) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(step.freq, now + step.time);
        if (step.slideTo) {
          osc.frequency.exponentialRampToValueAtTime(step.slideTo, now + step.time + step.dur);
        }

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(750, now + step.time);

        gain.gain.setValueAtTime(0.001, now + step.time);
        gain.gain.exponentialRampToValueAtTime(0.22, now + step.time + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + step.time + step.dur);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + step.time);
        osc.stop(now + step.time + step.dur + 0.04);
      });
    }
  } catch {
    // Ignore audio restrictions
  }
}

function playWinnerCelebrationCheer() {
  try {
    const ctx = getUnlockedAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const fanfareNotes = [
      { freq: 523.25, time: 0.0, dur: 0.22 },
      { freq: 659.25, time: 0.14, dur: 0.22 },
      { freq: 783.99, time: 0.28, dur: 0.25 },
      { freq: 1046.5, time: 0.44, dur: 0.85 },
      { freq: 783.99, time: 0.44, dur: 0.85 },
      { freq: 659.25, time: 0.44, dur: 0.85 }
    ];

    fanfareNotes.forEach((n) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.freq, now + n.time);

      gain.gain.setValueAtTime(0.001, now + n.time);
      gain.gain.exponentialRampToValueAtTime(0.24, now + n.time + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.time + n.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.time);
      osc.stop(now + n.time + n.dur + 0.05);
    });

    const bufferSize = Math.floor(ctx.sampleRate * 1.9);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(1100, now);
    bandpass.Q.setValueAtTime(0.8, now);

    const cheerGain = ctx.createGain();
    cheerGain.gain.setValueAtTime(0.001, now + 0.1);
    cheerGain.gain.linearRampToValueAtTime(0.22, now + 0.45);
    cheerGain.gain.setValueAtTime(0.2, now + 1.1);
    cheerGain.gain.exponentialRampToValueAtTime(0.001, now + 1.95);

    whiteNoise.connect(bandpass);
    bandpass.connect(cheerGain);
    cheerGain.connect(ctx.destination);

    whiteNoise.start(now + 0.1);
    whiteNoise.stop(now + 2.0);
  } catch {
    // Ignore audio restrictions
  }
}

function playSoundCueByDescriptor(cue) {
  if (!cue || !cue.kind) return;
  if (cue.kind === 'wow') {
    playMultiDiscardWowSound(cue.count || 3);
  } else if (cue.kind === 'calfretoCall') {
    playCalfretoCallSound(Boolean(cue.isSafeCall));
  } else if (cue.kind === 'winnerCheer') {
    playWinnerCelebrationCheer();
  } else if (cue.kind === 'turnChime') {
    playTurnNotificationChime();
  }
}

// ============================================================================
// PERSISTENT PLAYER PROFILE, CAREER STATS & CLUB RANKING STORAGE (LOCALSTORAGE)
// ============================================================================

const STORAGE_KEYS = {
  USER_ID: 'calfreto_user_uid_v1',
  USER_PROFILE: 'calfreto_user_profile_v1',
  LEADERBOARD: 'calfreto_club_leaderboard_v1',
  ACTIVE_MATCH: 'calfreto_active_match_v2'
};

function getPersistentPlayerId() {
  try {
    let uid = localStorage.getItem(STORAGE_KEYS.USER_ID);
    if (!uid) {
      uid = `usr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem(STORAGE_KEYS.USER_ID, uid);
    }
    return uid;
  } catch {
    return `usr-${Math.random().toString(36).slice(2, 10)}`;
  }
}

function loadSavedProfile() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER_PROFILE);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function saveUserProfile(profile) {
  try {
    if (!profile) return;
    localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(profile));
  } catch {
    // Ignore storage errors
  }
}

function loadSavedActiveMatch() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ACTIVE_MATCH);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function saveActiveMatchSnapshot(snapshot) {
  try {
    if (!snapshot || snapshot.screen === 'setup') {
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_MATCH);
      return;
    }
    localStorage.setItem(STORAGE_KEYS.ACTIVE_MATCH, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota issues
  }
}

function loadClubLeaderboard() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LEADERBOARD);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function saveClubLeaderboard(board) {
  try {
    localStorage.setItem(STORAGE_KEYS.LEADERBOARD, JSON.stringify(board));
  } catch {
    // Ignore storage quota issues
  }
}

function getRankTierBadge(rating = 1000, wins = 0) {
  if (wins >= 25 || rating >= 1450) {
    return {
      title: 'Club Grandmaster',
      icon: '👑',
      badgeClass: 'bg-amber-400/25 text-amber-300 border-amber-400/60'
    };
  }
  if (wins >= 15 || rating >= 1300) {
    return {
      title: 'Platinum Ace',
      icon: '💎',
      badgeClass: 'bg-cyan-400/20 text-cyan-200 border-cyan-400/50'
    };
  }
  if (wins >= 7 || rating >= 1150) {
    return {
      title: 'Gold Tactician',
      icon: '🥇',
      badgeClass: 'bg-yellow-500/20 text-yellow-200 border-yellow-500/50'
    };
  }
  if (wins >= 2 || rating >= 1040) {
    return {
      title: 'Silver Contender',
      icon: '🥈',
      badgeClass: 'bg-slate-300/20 text-slate-200 border-slate-400/50'
    };
  }
  return {
    title: 'Bronze Member',
    icon: '🥉',
    badgeClass: 'bg-orange-500/20 text-orange-200 border-orange-500/40'
  };
}

// ============================================================================
// CLOUD ROOM & LOCAL TAB RELAY CONSTANTS
// ============================================================================

const LOCAL_ROOM_CHANNEL = 'calfreto-local-room-bus';

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function getCloudRoomDocRef(roomCode) {
  if (!FIREBASE_ENV || !roomCode) return null;
  return doc(
    FIREBASE_ENV.db,
    'artifacts',
    FIREBASE_ENV.appId,
    'public',
    'data',
    'calfreto_rooms',
    roomCode.toUpperCase()
  );
}

function getCloudRoomChatCollectionRef(roomCode) {
  if (!FIREBASE_ENV || !roomCode) return null;
  return collection(
    FIREBASE_ENV.db,
    'artifacts',
    FIREBASE_ENV.appId,
    'public',
    'data',
    'calfreto_rooms',
    roomCode.toUpperCase(),
    'chat_messages'
  );
}

function formatMessageTime(ts) {
  if (!ts) return '';
  try {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch {
    return '';
  }
}

// ============================================================================
// CONSTANTS & 108-CARD TWIN PACK ENGINE
// ============================================================================

const SUITS = [
  { id: 'spades', symbol: '♠', color: 'text-slate-900', accent: '#0f172a' },
  { id: 'hearts', symbol: '♥', color: 'text-rose-600', accent: '#e11d48' },
  { id: 'clubs', symbol: '♣', color: 'text-slate-900', accent: '#0f172a' },
  { id: 'diamonds', symbol: '♦', color: 'text-rose-600', accent: '#e11d48' }
];

const RANKS = [
  { rank: 'A', label: 'A', baseValue: 1, order: 1 },
  { rank: '2', label: '2', baseValue: 2, order: 2 },
  { rank: '3', label: '3', baseValue: 3, order: 3 },
  { rank: '4', label: '4', baseValue: 4, order: 4 },
  { rank: '5', label: '5', baseValue: 5, order: 5 },
  { rank: '6', label: '6', baseValue: 6, order: 6 },
  { rank: '7', label: '7', baseValue: 7, order: 7 },
  { rank: '8', label: '8', baseValue: 8, order: 8 },
  { rank: '9', label: '9', baseValue: 9, order: 9 },
  { rank: '10', label: '10', baseValue: 10, order: 10 },
  { rank: 'J', label: 'J', baseValue: 10, order: 11 },
  { rank: 'Q', label: 'Q', baseValue: 10, order: 12 },
  { rank: 'K', label: 'K', baseValue: 10, order: 13 }
];

function createTwinPackDeck() {
  const deck = [];
  let uid = 1;

  for (let deckNum = 1; deckNum <= 2; deckNum++) {
    for (const suit of SUITS) {
      for (const r of RANKS) {
        deck.push({
          id: `card-${uid++}`,
          deckNum,
          suit: suit.id,
          suitSymbol: suit.symbol,
          suitColor: suit.color,
          rank: r.rank,
          label: r.label,
          baseValue: r.baseValue,
          order: r.order,
          isPrintedJoker: false
        });
      }
    }
  }

  const jokerVariants = [
    { color: 'text-rose-600', variant: 'Crimson' },
    { color: 'text-rose-600', variant: 'Crimson' },
    { color: 'text-slate-900', variant: 'Obsidian' },
    { color: 'text-slate-900', variant: 'Obsidian' }
  ];

  jokerVariants.forEach((jv, idx) => {
    deck.push({
      id: `joker-${idx + 1}`,
      deckNum: idx < 2 ? 1 : 2,
      suit: 'joker',
      suitSymbol: '✦',
      suitColor: jv.color,
      rank: 'JOKER',
      label: 'JKR',
      baseValue: 0,
      order: 0,
      isPrintedJoker: true
    });
  });

  return deck;
}

function shuffleDeck(cards) {
  const arr = [...cards];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function isCardJoker(card, wildRank) {
  if (!card) return false;
  if (card.isPrintedJoker) return true;
  if (wildRank && card.rank === wildRank) return true;
  return false;
}

function getCardPoints(card, wildRank) {
  if (isCardJoker(card, wildRank)) return 0;
  return card.baseValue;
}

function calculateHandScore(hand, wildRank) {
  return (hand || []).reduce((sum, card) => sum + getCardPoints(card, wildRank), 0);
}

// ============================================================================
// LUXURY PLAYING CARD COMPONENT
// ============================================================================

const LoungePlayingCard = React.memo(function LoungePlayingCard({
  card,
  wildRank,
  selected = false,
  onClick,
  size = 'md',
  faceDown = false,
  disabled = false,
  style = {},
  badgeText = null
}) {
  const isJoker = !faceDown && isCardJoker(card, wildRank);
  const points = !faceDown ? getCardPoints(card, wildRank) : 0;

  const sizeClasses = {
    xs: 'w-10 h-14 text-xs rounded-lg',
    sm: 'w-12 h-18 text-xs rounded-xl',
    md: 'w-16 h-24 sm:w-20 sm:h-28 text-sm rounded-xl',
    lg: 'w-20 h-28 sm:w-24 sm:h-36 text-base rounded-2xl'
  }[size];

  if (faceDown) {
    return (
      <div
        onClick={!disabled ? onClick : undefined}
        style={style}
        className={`${sizeClasses} relative select-none flex-shrink-0 border-2 border-amber-400/70 bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-950 shadow-md flex items-center justify-center overflow-hidden ${
          onClick && !disabled ? 'cursor-pointer active:scale-95 transition-transform' : ''
        }`}
      >
        <div className="absolute inset-1.5 border border-amber-400/35 rounded-lg opacity-25" />
        <div className="w-7 h-7 rounded-full border border-amber-400/60 flex items-center justify-center bg-slate-950/90">
          <Crown className="w-3.5 h-3.5 text-amber-400" />
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      style={style}
      className={`${sizeClasses} relative select-none flex-shrink-0 transition-transform duration-150 flex flex-col justify-between p-1.5 sm:p-2 ${
        selected
          ? 'ring-2 ring-amber-400 shadow-lg z-30'
          : 'shadow-md'
      } ${
        isJoker
          ? 'border-2 border-amber-400 bg-gradient-to-b from-amber-50 via-[#fffdf7] to-amber-100/90'
          : 'border border-slate-300/90 bg-gradient-to-b from-white to-slate-100'
      } ${disabled ? 'cursor-default' : 'cursor-pointer active:scale-95'}`}
    >
      <div className={`flex flex-col items-center leading-none font-black ${card.suitColor}`}>
        <span className="tracking-tighter">{card.label}</span>
        <span className="text-[10px] sm:text-xs mt-0.5">{card.suitSymbol}</span>
      </div>

      <div className="flex flex-col items-center justify-center my-auto">
        {card.isPrintedJoker ? (
          <div className="flex flex-col items-center">
            <Crown className={`w-5 h-5 sm:w-6 sm:h-6 ${card.suitColor}`} />
            <span className="text-[7px] sm:text-[8px] font-black tracking-widest uppercase text-amber-700 mt-0.5">
              JOKER
            </span>
          </div>
        ) : (
          <span className={`text-xl sm:text-2xl leading-none ${card.suitColor}`}>
            {card.suitSymbol}
          </span>
        )}
      </div>

      <div className="flex items-center justify-between w-full">
        {isJoker ? (
          <span className="mx-auto px-1.5 py-0.2 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black text-[8px] sm:text-[9px] tracking-tight">
            0 PTS
          </span>
        ) : (
          <span className="ml-auto text-[9px] font-bold text-slate-500 bg-slate-200/70 px-1 rounded">
            {points}p
          </span>
        )}
      </div>

      {badgeText && (
        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 text-[8px] font-black px-2 py-0.5 rounded-full shadow-sm whitespace-nowrap">
          {badgeText}
        </span>
      )}
    </button>
  );
});

// ============================================================================
// MAIN APPLICATION: EMERALD CLUB EDITION (SPEED-OPTIMIZED)
// ============================================================================

export default function App() {
  const [savedMatchBoot] = useState(() => loadSavedActiveMatch());

  // --- Persistent Saved Profile & Club Rankings ---
  const [currentUserId] = useState(() => getPersistentPlayerId());
  const [savedProfile, setSavedProfile] = useState(() => loadSavedProfile());
  const [clubLeaderboard, setClubLeaderboard] = useState(() => loadClubLeaderboard());
  const [profileInputName, setProfileInputName] = useState(() => loadSavedProfile()?.username || '');
  const [isEditingProfile, setIsEditingProfile] = useState(() => !loadSavedProfile()?.username);
  const [showCareerModal, setShowCareerModal] = useState(false);

  // --- Navigation & View State ---
  const [screen, setScreen] = useState(() => savedMatchBoot?.screen || 'setup');
  const [handLayout, setHandLayout] = useState('fan');
  const [isHandConcealed, setIsHandConcealed] = useState(false);

  // --- Match Configuration ---
  const [gameMode, setGameMode] = useState(() => savedMatchBoot?.gameMode || 'passAndPlay');
  const [playerCount, setPlayerCount] = useState(() => savedMatchBoot?.playerCount || 4);
  const [cardsPerPlayer, setCardsPerPlayer] = useState(() => savedMatchBoot?.cardsPerPlayer || 10);
  const [callThreshold, setCallThreshold] = useState(() => savedMatchBoot?.callThreshold || 10);
  const [eliminationScore, setEliminationScore] = useState(() => savedMatchBoot?.eliminationScore || 100);
  const [playerNames, setPlayerNames] = useState(() => {
    const initialUser = loadSavedProfile()?.username || 'Player 1';
    return [
      initialUser,
      'Player 2',
      'Player 3',
      'Player 4',
      'Player 5',
      'Player 6',
      'Player 7',
      'Player 8'
    ];
  });

  // --- Match & Round Engine State ---
  const [players, setPlayers] = useState(() => savedMatchBoot?.players || []);
  const [roundNumber, setRoundNumber] = useState(() => savedMatchBoot?.roundNumber || 1);
  const [dealerIndex, setDealerIndex] = useState(() => savedMatchBoot?.dealerIndex || 0);
  const [wildPickerIndex, setWildPickerIndex] = useState(() => savedMatchBoot?.wildPickerIndex || 1);
  const [activePlayerIndex, setActivePlayerIndex] = useState(() => savedMatchBoot?.activePlayerIndex || 1);
  const [turnStep, setTurnStep] = useState(() => savedMatchBoot?.turnStep || 'discard');
  const [stockPile, setStockPile] = useState(() => savedMatchBoot?.stockPile || []);
  const [discardHistory, setDiscardHistory] = useState(() => savedMatchBoot?.discardHistory || []);
  const [wildCard, setWildCard] = useState(() => savedMatchBoot?.wildCard || null);
  const [wildRank, setWildRank] = useState(() => savedMatchBoot?.wildRank || null);
  const [selectedCardIds, setSelectedCardIds] = useState([]);
  const [groupByRank, setGroupByRank] = useState(true);
  const [drawnStockCard, setDrawnStockCard] = useState(() => savedMatchBoot?.drawnStockCard || null);
  const [lastActionNote, setLastActionNote] = useState(() => savedMatchBoot?.lastActionNote || null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [soundCue, setSoundCue] = useState(null);
  const [multiDropBanner, setMultiDropBanner] = useState(null);
  const [roundOutcome, setRoundOutcome] = useState(() => savedMatchBoot?.roundOutcome || null);
  const [toastMessage, setToastMessage] = useState(null);

  // --- Drawers & Modals ---
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [showScoreDrawer, setShowScoreDrawer] = useState(false);
  const [showEndMatchConfirm, setShowEndMatchConfirm] = useState(false);
  const [showInstallTip, setShowInstallTip] = useState(true);

  // --- Online Multiplayer Room & Walkie-Talkie Chat State ---
  const [onlinePlayerName, setOnlinePlayerName] = useState(
    () => savedMatchBoot?.onlinePlayerName || loadSavedProfile()?.username || ''
  );
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [activeRoomCode, setActiveRoomCode] = useState(() => savedMatchBoot?.activeRoomCode || null);
  const [isRoomHost, setIsRoomHost] = useState(() => Boolean(savedMatchBoot?.isRoomHost));
  const [isConnectingRoom, setIsConnectingRoom] = useState(false);
  const [onlineStatusMsg, setOnlineStatusMsg] = useState('');
  const [copiedRoomCode, setCopiedRoomCode] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);

  const aiTimeoutRef = useRef(null);
  const firestoreRoomUnsubRef = useRef(null);
  const firestoreChatUnsubRef = useRef(null);
  const localChannelRef = useRef(null);
  const isHostRef = useRef(false);
  const activeRoomCodeRef = useRef(null);
  const latestRoomStateRef = useRef(null);
  const matchRecordedRef = useRef(false);
  const lastPlayedCueIdRef = useRef(null);
  const lastShownBannerIdRef = useRef(null);
  const bannerDismissTimerRef = useRef(null);
  const lastAutoPlayedVoiceIdRef = useRef(null);
  const soundEnabledRef = useRef(true);
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const recordStartTimeRef = useRef(0);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    isHostRef.current = isRoomHost;
    activeRoomCodeRef.current = activeRoomCode;
  }, [isRoomHost, activeRoomCode]);

  const cleanupRoomListeners = () => {
    if (firestoreRoomUnsubRef.current) {
      try {
        firestoreRoomUnsubRef.current();
      } catch {}
      firestoreRoomUnsubRef.current = null;
    }
    if (firestoreChatUnsubRef.current) {
      try {
        firestoreChatUnsubRef.current();
      } catch {}
      firestoreChatUnsubRef.current = null;
    }
    if (localChannelRef.current) {
      try {
        localChannelRef.current.close();
      } catch {}
      localChannelRef.current = null;
    }
  };

  // Ranked Club Hall of Fame list & current user's rank position
  const rankedClubList = useMemo(() => {
    const entries = Object.values(clubLeaderboard || {});
    return entries.sort((a, b) => {
      if ((b.wins || 0) !== (a.wins || 0)) return (b.wins || 0) - (a.wins || 0);
      if ((b.rating || 1000) !== (a.rating || 1000)) return (b.rating || 1000) - (a.rating || 1000);
      return (b.mvpAwards || 0) - (a.mvpAwards || 0);
    });
  }, [clubLeaderboard]);

  const myClubRankPosition = useMemo(() => {
    if (!savedProfile?.username) return 1;
    const idx = rankedClubList.findIndex(
      (item) => item.username.trim().toLowerCase() === savedProfile.username.trim().toLowerCase()
    );
    return idx >= 0 ? idx + 1 : rankedClubList.length + 1;
  }, [rankedClubList, savedProfile]);

  const handleSaveUsernameProfile = () => {
    const trimmed = profileInputName.trim();
    if (!trimmed) {
      triggerToast('Please enter a username first!');
      return;
    }

    const key = trimmed.toLowerCase();
    const existingEntry = clubLeaderboard[key];

    const updatedProfile = {
      uid: currentUserId,
      username: trimmed,
      wins: existingEntry?.wins ?? savedProfile?.wins ?? 0,
      gamesPlayed: existingEntry?.gamesPlayed ?? savedProfile?.gamesPlayed ?? 0,
      mvpAwards: existingEntry?.mvpAwards ?? savedProfile?.mvpAwards ?? 0,
      safeCalls: existingEntry?.safeCalls ?? savedProfile?.safeCalls ?? 0,
      rating: existingEntry?.rating ?? savedProfile?.rating ?? 1000
    };

    saveUserProfile(updatedProfile);
    setSavedProfile(updatedProfile);

    const nextBoard = {
      ...clubLeaderboard,
      [key]: {
        username: trimmed,
        wins: updatedProfile.wins,
        gamesPlayed: updatedProfile.gamesPlayed,
        mvpAwards: updatedProfile.mvpAwards,
        safeCalls: updatedProfile.safeCalls,
        rating: updatedProfile.rating
      }
    };
    saveClubLeaderboard(nextBoard);
    setClubLeaderboard(nextBoard);

    setOnlinePlayerName(trimmed);
    setPlayerNames((prev) => {
      const next = [...prev];
      next[0] = trimmed;
      return next;
    });
    setIsEditingProfile(false);
    triggerToast(`Profile "${trimmed}" saved!`);
  };

  const handleResetAllCareerStats = () => {
    const freshBoard = {};
    Object.values(clubLeaderboard || {}).forEach((entry) => {
      if (!entry?.username) return;
      freshBoard[entry.username.trim().toLowerCase()] = {
        username: entry.username,
        wins: 0,
        gamesPlayed: 0,
        mvpAwards: 0,
        safeCalls: 0,
        rating: 1000
      };
    });
    saveClubLeaderboard(freshBoard);
    setClubLeaderboard(freshBoard);

    if (savedProfile?.username) {
      const resetMe = {
        ...savedProfile,
        wins: 0,
        gamesPlayed: 0,
        mvpAwards: 0,
        safeCalls: 0,
        rating: 1000
      };
      saveUserProfile(resetMe);
      setSavedProfile(resetMe);
    }
    triggerToast('All Wins, MVPs & History reset to 0!');
  };

  // Unlock shared Web Audio context on the first touch/click anywhere
  useEffect(() => {
    const unlockOnGesture = () => {
      getUnlockedAudioContext();
    };
    window.addEventListener('pointerdown', unlockOnGesture, { passive: true });
    window.addEventListener('touchstart', unlockOnGesture, { passive: true });
    window.addEventListener('keydown', unlockOnGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('touchstart', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
    };
  }, []);

  // Play synchronized sound cue once across all connected clients
  useEffect(() => {
    if (!soundCue || !soundCue.id) return;
    if (lastPlayedCueIdRef.current === soundCue.id) return;
    lastPlayedCueIdRef.current = soundCue.id;
    if (!soundEnabledRef.current) return;

    if (soundCue.kind === 'turnChime') {
      if (soundCue.targetUid && soundCue.targetUid !== currentUserId) {
        return;
      }
      playTurnNotificationChime();
      return;
    }

    playSoundCueByDescriptor(soundCue);
  }, [soundCue, currentUserId]);

  // Trigger a temporary translucent center-table pop-up banner that auto-disappears
  const triggerTemporaryMultiDropBanner = (bannerObj) => {
    if (!bannerObj || !bannerObj.id) return;
    if (lastShownBannerIdRef.current === bannerObj.id) return;
    lastShownBannerIdRef.current = bannerObj.id;

    if (bannerDismissTimerRef.current) {
      clearTimeout(bannerDismissTimerRef.current);
    }

    setMultiDropBanner(bannerObj);
    bannerDismissTimerRef.current = setTimeout(() => {
      setMultiDropBanner(null);
      bannerDismissTimerRef.current = null;
    }, 2400);
  };

  useEffect(() => {
    return () => {
      if (bannerDismissTimerRef.current) {
        clearTimeout(bannerDismissTimerRef.current);
      }
    };
  }, []);

  const emitSynchronizedSoundCue = (cuePayload) => {
    const cueWithId = {
      ...cuePayload,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    };
    lastPlayedCueIdRef.current = cueWithId.id;
    setSoundCue(cueWithId);
    if (soundEnabledRef.current) {
      if (cueWithId.kind === 'turnChime') {
        if (!cueWithId.targetUid || cueWithId.targetUid === currentUserId) {
          playTurnNotificationChime();
        }
      } else {
        playSoundCueByDescriptor(cueWithId);
      }
    }
    return cueWithId;
  };

  // Debounced auto-save active match state to localStorage so UI taps never stall
  useEffect(() => {
    const saveTimer = setTimeout(() => {
      saveActiveMatchSnapshot({
        screen,
        gameMode,
        playerCount,
        cardsPerPlayer,
        callThreshold,
        eliminationScore,
        players,
        roundNumber,
        dealerIndex,
        wildPickerIndex,
        activePlayerIndex,
        turnStep,
        stockPile,
        discardHistory,
        wildCard,
        wildRank,
        drawnStockCard,
        lastActionNote,
        roundOutcome,
        onlinePlayerName,
        activeRoomCode,
        isRoomHost
      });
    }, 600);
    return () => clearTimeout(saveTimer);
  }, [
    screen,
    gameMode,
    playerCount,
    cardsPerPlayer,
    callThreshold,
    eliminationScore,
    players,
    roundNumber,
    dealerIndex,
    wildPickerIndex,
    activePlayerIndex,
    turnStep,
    stockPile,
    discardHistory,
    wildCard,
    wildRank,
    drawnStockCard,
    lastActionNote,
    roundOutcome,
    onlinePlayerName,
    activeRoomCode,
    isRoomHost
  ]);

  const applyRemoteRoomSnapshot = (data) => {
    if (!data) return;
    latestRoomStateRef.current = data;
    if (data.screen) setScreen(data.screen);
    if (data.players) setPlayers(data.players);
    if (typeof data.roundNumber === 'number') setRoundNumber(data.roundNumber);
    if (typeof data.dealerIndex === 'number') setDealerIndex(data.dealerIndex);
    if (typeof data.wildPickerIndex === 'number') setWildPickerIndex(data.wildPickerIndex);
    if (typeof data.activePlayerIndex === 'number') setActivePlayerIndex(data.activePlayerIndex);
    if (data.turnStep) setTurnStep(data.turnStep);
    if (data.stockPile) setStockPile(data.stockPile);
    if (data.discardHistory) setDiscardHistory(data.discardHistory);
    if ('wildCard' in data) setWildCard(data.wildCard);
    if ('wildRank' in data) setWildRank(data.wildRank);
    if ('drawnStockCard' in data) setDrawnStockCard(data.drawnStockCard);
    if ('lastActionNote' in data) setLastActionNote(data.lastActionNote);
    if ('soundCue' in data && data.soundCue) setSoundCue(data.soundCue);
    if ('multiDropBanner' in data) {
      if (data.multiDropBanner) {
        const ageMs = Date.now() - (data.multiDropBanner.createdAt || 0);
        if (ageMs < 4000) {
          triggerTemporaryMultiDropBanner(data.multiDropBanner);
        }
      } else {
        setMultiDropBanner(null);
      }
    }
    if ('roundOutcome' in data) setRoundOutcome(data.roundOutcome);
    if (typeof data.cardsPerPlayer === 'number') setCardsPerPlayer(data.cardsPerPlayer);
    if (typeof data.callThreshold === 'number') setCallThreshold(data.callThreshold);
    if (typeof data.eliminationScore === 'number') setEliminationScore(data.eliminationScore);
  };

  // Subscribe to Firebase Firestore Room & Chat + Local BroadcastChannel
  const subscribeToCloudRoom = async (roomCode) => {
    if (!roomCode) return;
    cleanupRoomListeners();

    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(LOCAL_ROOM_CHANNEL);
      localChannelRef.current = bc;
      bc.onmessage = (event) => {
        const msg = event.data;
        if (!msg || msg.roomCode !== roomCode) return;
        if (msg.type === 'SYNC_STATE') {
          applyRemoteRoomSnapshot(msg.payload);
        } else if (msg.type === 'CHAT_MSG' && msg.message) {
          setChatMessages((prev) => {
            if (prev.some((m) => m.id === msg.message.id)) return prev;
            return [...prev, msg.message].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
          });
        }
      };
    }

    if (FIREBASE_ENV) {
      await ensureFirebaseAuthenticated();
      const roomRef = getCloudRoomDocRef(roomCode);
      if (roomRef) {
        firestoreRoomUnsubRef.current = onSnapshot(roomRef, (snap) => {
          if (snap.exists()) {
            applyRemoteRoomSnapshot(snap.data());
          }
        });
      }

      const chatColRef = getCloudRoomChatCollectionRef(roomCode);
      if (chatColRef) {
        const q = query(chatColRef, orderBy('createdAt', 'desc'), limit(20));
        firestoreChatUnsubRef.current = onSnapshot(q, (snapshot) => {
          const ordered = [];
          snapshot.forEach((docSnap) => {
            ordered.push({ id: docSnap.id, ...docSnap.data() });
          });
          ordered.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
          setChatMessages(ordered);

          // Auto-play newest incoming voice note from another player
          const latest = ordered[ordered.length - 1];
          if (
            latest &&
            latest.type === 'voice' &&
            latest.senderUid !== currentUserId &&
            latest.audioData &&
            lastAutoPlayedVoiceIdRef.current !== latest.id &&
            Date.now() - (latest.createdAt || 0) < 12000 &&
            soundEnabledRef.current
          ) {
            lastAutoPlayedVoiceIdRef.current = latest.id;
            try {
              const audio = new Audio(latest.audioData);
              audio.play().catch(() => {});
            } catch {}
          }
        });
      }
    }
  };

  // Re-sync room immediately upon boot or returning from WhatsApp / lock screen
  useEffect(() => {
    if (savedMatchBoot?.gameMode === 'online' && savedMatchBoot?.activeRoomCode) {
      subscribeToCloudRoom(savedMatchBoot.activeRoomCode);
    }

    const handleVisibilityRestore = async () => {
      if (document.visibilityState === 'visible') {
        getUnlockedAudioContext();
        const code = activeRoomCodeRef.current;
        if (gameMode === 'online' && code && FIREBASE_ENV) {
          await ensureFirebaseAuthenticated();
          const roomRef = getCloudRoomDocRef(code);
          if (roomRef) {
            const snap = await getDoc(roomRef);
            if (snap.exists()) {
              applyRemoteRoomSnapshot(snap.data());
            }
          }
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityRestore);
    window.addEventListener('pageshow', handleVisibilityRestore);
    window.addEventListener('focus', handleVisibilityRestore);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityRestore);
      window.removeEventListener('pageshow', handleVisibilityRestore);
      window.removeEventListener('focus', handleVisibilityRestore);
    };
  }, []);

  const syncRoomToCloud = async (patch) => {
    const code = activeRoomCodeRef.current;
    if (gameMode !== 'online' || !code) return;

    const nextSnapshot = {
      ...(latestRoomStateRef.current || {}),
      ...patch
    };
    latestRoomStateRef.current = nextSnapshot;

    if (localChannelRef.current) {
      localChannelRef.current.postMessage({
        roomCode: code,
        type: 'SYNC_STATE',
        payload: nextSnapshot
      });
    }

    if (FIREBASE_ENV) {
      try {
        await ensureFirebaseAuthenticated();
        const roomRef = getCloudRoomDocRef(code);
        if (roomRef) {
          await updateDoc(roomRef, patch);
        }
      } catch (e) {
        console.warn('Firestore room sync notice:', e);
      }
    }
  };

  // ==========================================================================
  // WALKIE-TALKIE HOLD-TO-TALK & CHAT SENDERS
  // ==========================================================================

  const handleSendChatText = async (text) => {
    const code = activeRoomCodeRef.current;
    if (!code || !text.trim()) return;
    const senderName =
      onlinePlayerName.trim() || savedProfile?.username || 'Player';
    const now = Date.now();
    const localMsg = {
      id: `msg-${now}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'text',
      senderUid: currentUserId,
      senderName,
      text: text.trim(),
      createdAt: now
    };

    setChatMessages((prev) =>
      [...prev, localMsg].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))
    );

    if (localChannelRef.current) {
      localChannelRef.current.postMessage({
        roomCode: code,
        type: 'CHAT_MSG',
        message: localMsg
      });
    }

    if (FIREBASE_ENV) {
      try {
        await ensureFirebaseAuthenticated();
        const chatColRef = getCloudRoomChatCollectionRef(code);
        if (chatColRef) {
          await addDoc(chatColRef, {
            type: 'text',
            senderUid: currentUserId,
            senderName,
            text: text.trim(),
            createdAt: now
          });
        }
      } catch {}
    }
  };

  const handleStartVoiceHold = async () => {
    if (isRecordingVoice) return;
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        triggerToast('Microphone not supported in this browser.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          channelCount: 1,
          sampleRate: 16000
        }
      });
      const recorderOptions = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 16000 }
        : { audioBitsPerSecond: 16000 };
      const recorder = new MediaRecorder(stream, recorderOptions);
      recordedChunksRef.current = [];
      recordStartTimeRef.current = Date.now();

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          recordedChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const durationSec = Math.max(
          1,
          Math.min(8, Math.round((Date.now() - recordStartTimeRef.current) / 1000))
        );
        const blob = new Blob(recordedChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size < 400) return;

        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64Audio = reader.result;
          const code = activeRoomCodeRef.current;
          if (!code || !base64Audio) return;

          const senderName =
            onlinePlayerName.trim() || savedProfile?.username || 'Player';
          const now = Date.now();
          const voiceMsg = {
            id: `voice-${now}-${Math.random().toString(36).slice(2, 6)}`,
            type: 'voice',
            senderUid: currentUserId,
            senderName,
            audioData: base64Audio,
            durationSec,
            createdAt: now
          };

          setChatMessages((prev) =>
            [...prev, voiceMsg].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))
          );

          if (localChannelRef.current) {
            localChannelRef.current.postMessage({
              roomCode: code,
              type: 'CHAT_MSG',
              message: voiceMsg
            });
          }

          if (FIREBASE_ENV) {
            try {
              await ensureFirebaseAuthenticated();
              const chatColRef = getCloudRoomChatCollectionRef(code);
              if (chatColRef) {
                await addDoc(chatColRef, {
                  type: 'voice',
                  senderUid: currentUserId,
                  senderName,
                  audioData: base64Audio,
                  durationSec,
                  createdAt: now
                });
              }
            } catch {}
          }
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecordingVoice(true);

      // Auto-stop at 8 seconds max
      setTimeout(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
          mediaRecorderRef.current.stop();
          setIsRecordingVoice(false);
        }
      }, 8000);
    } catch {
      triggerToast('Allow microphone permission to use Hold Talk.');
      setIsRecordingVoice(false);
    }
  };

  const handleStopVoiceHold = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      try {
        mediaRecorderRef.current.stop();
      } catch {}
    }
    setIsRecordingVoice(false);
  };

  const maxAllowedCardsPerPlayer = useMemo(() => {
    return Math.max(3, Math.floor((108 - 11) / playerCount));
  }, [playerCount]);

  useEffect(() => {
    if (cardsPerPlayer > maxAllowedCardsPerPlayer) {
      setCardsPerPlayer(maxAllowedCardsPerPlayer);
    }
  }, [playerCount, maxAllowedCardsPerPlayer, cardsPerPlayer]);

  const triggerToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  // ==========================================================================
  // ONLINE ROOM CREATE, MID-GAME DROP-IN JOIN & GRACEFUL LEAVE
  // ==========================================================================

  const handleCreateOnlineRoom = async () => {
    if (isConnectingRoom) return;
    setIsConnectingRoom(true);
    setOnlineStatusMsg('');

    const cleanName =
      onlinePlayerName.trim() || savedProfile?.username || playerNames[0] || 'Host';
    const newCode = generateRoomCode();
    const hostPlayer = {
      id: 'p-0',
      uid: currentUserId,
      name: cleanName,
      isAI: false,
      hand: [],
      totalScore: 0,
      roundScores: [],
      matchSafeCalls: 0,
      matchZeroRounds: 0,
      matchMultiDrops: 0,
      isEliminated: false,
      isSpectator: false
    };

    const initialSnapshot = {
      screen: 'onlineLobby',
      players: [hostPlayer],
      cardsPerPlayer,
      callThreshold,
      eliminationScore,
      roundNumber: 1,
      dealerIndex: 0,
      wildPickerIndex: 1,
      activePlayerIndex: 0,
      turnStep: 'discard',
      stockPile: [],
      discardHistory: [],
      wildCard: null,
      wildRank: null,
      drawnStockCard: null,
      lastActionNote: null,
      multiDropBanner: null,
      roundOutcome: null
    };

    latestRoomStateRef.current = initialSnapshot;
    activeRoomCodeRef.current = newCode;
    isHostRef.current = true;
    setActiveRoomCode(newCode);
    setIsRoomHost(true);
    setPlayers([hostPlayer]);
    setChatMessages([]);

    if (FIREBASE_ENV) {
      try {
        await ensureFirebaseAuthenticated();
        const roomRef = getCloudRoomDocRef(newCode);
        if (roomRef) {
          await setDoc(roomRef, initialSnapshot);
          setOnlineStatusMsg('Cloud Room 24/7 Active.');
        }
      } catch (e) {
        console.warn('Cloud create error:', e);
      }
    }

    await subscribeToCloudRoom(newCode);
    setIsConnectingRoom(false);
    setScreen('onlineLobby');
  };

  const handleJoinOnlineRoom = async () => {
    if (isConnectingRoom) return;
    const cleanName = (onlinePlayerName.trim() || savedProfile?.username || '').trim();
    if (!cleanName) {
      triggerToast('Please enter your Player Name first before joining!');
      return;
    }
    const code = roomCodeInput.trim().toUpperCase();
    if (code.length !== 4) {
      triggerToast('Enter the 4-letter Room Code from your friend.');
      return;
    }

    setIsConnectingRoom(true);
    setOnlineStatusMsg('');

    try {
      if (!FIREBASE_ENV) {
        triggerToast('Firebase Cloud is not configured.');
        setIsConnectingRoom(false);
        return;
      }

      await ensureFirebaseAuthenticated();
      const roomRef = getCloudRoomDocRef(code);
      const snap = await getDoc(roomRef);

      if (!snap.exists()) {
        triggerToast(`Room "${code}" not found. Check the 4-letter code.`);
        setIsConnectingRoom(false);
        return;
      }

      const roomData = snap.data();
      const existingPlayers = roomData.players || [];
      const alreadySeated = existingPlayers.find((p) => p.uid === currentUserId);

      let updatedPlayers = existingPlayers;
      if (!alreadySeated) {
        const isMatchInProgress =
          roomData.screen === 'playing' || roomData.screen === 'pickWild';
        const activeScores = existingPlayers
          .filter((p) => !p.isEliminated && !p.isSpectator)
          .map((p) => p.totalScore || 0);
        const maxActiveScore = activeScores.length > 0 ? Math.max(...activeScores) : 0;

        const newSeat = {
          id: `p-${existingPlayers.length}`,
          uid: currentUserId,
          name: cleanName,
          isAI: false,
          hand: [],
          totalScore: isMatchInProgress ? maxActiveScore : 0,
          roundScores: [],
          matchSafeCalls: 0,
          matchZeroRounds: 0,
          matchMultiDrops: 0,
          isEliminated: isMatchInProgress,
          isSpectator: isMatchInProgress
        };
        updatedPlayers = [...existingPlayers, newSeat];
        await updateDoc(roomRef, { players: updatedPlayers });

        if (isMatchInProgress) {
          triggerToast(
            `Joined mid-round! Viewing table until next round (starting at ${maxActiveScore} pts).`
          );
        }
      }

      activeRoomCodeRef.current = code;
      isHostRef.current = existingPlayers[0]?.uid === currentUserId;
      setActiveRoomCode(code);
      setIsRoomHost(existingPlayers[0]?.uid === currentUserId);
      await subscribeToCloudRoom(code);
      applyRemoteRoomSnapshot({ ...roomData, players: updatedPlayers });
    } catch (err) {
      triggerToast(`Unable to join room: ${err?.message || 'Check connection'}`);
    } finally {
      setIsConnectingRoom(false);
    }
  };

  const handleLeaveOnlineRoom = async () => {
    const code = activeRoomCodeRef.current;
    if (code && gameMode === 'online') {
      const leavingIdx = players.findIndex((p) => p.uid === currentUserId);
      if (leavingIdx !== -1 && screen !== 'onlineLobby' && screen !== 'gameOver') {
        const leavingPlayer = players[leavingIdx];
        const recycledStock = shuffleDeck([
          ...stockPile,
          ...(leavingPlayer.hand || [])
        ]);
        const updatedPlayers = players.map((p, idx) =>
          idx === leavingIdx
            ? { ...p, isEliminated: true, isSpectator: false, leftMatch: true, hand: [] }
            : p
        );
        const remainingActive = updatedPlayers.filter(
          (p) => !p.isEliminated && !p.isSpectator
        );

        if (remainingActive.length <= 1) {
          await syncRoomToCloud({
            players: updatedPlayers,
            stockPile: recycledStock,
            screen: 'gameOver',
            multiDropBanner: null,
            lastActionNote: {
              playerName: leavingPlayer.name,
              detail: 'left the table'
            }
          });
        } else {
          const nextActiveIdx =
            leavingIdx === activePlayerIndex
              ? getNextActivePlayerIndex(updatedPlayers, leavingIdx)
              : activePlayerIndex;
          const nextWildPickerIdx =
            leavingIdx === wildPickerIndex
              ? getNextActivePlayerIndex(updatedPlayers, leavingIdx)
              : wildPickerIndex;

          await syncRoomToCloud({
            players: updatedPlayers,
            stockPile: recycledStock,
            activePlayerIndex: nextActiveIdx,
            wildPickerIndex: nextWildPickerIdx,
            turnStep: leavingIdx === activePlayerIndex ? 'discard' : turnStep,
            drawnStockCard: leavingIdx === activePlayerIndex ? null : drawnStockCard,
            multiDropBanner: null,
            lastActionNote: {
              playerName: leavingPlayer.name,
              detail: 'left the table — match continues'
            }
          });
        }
      } else if (screen === 'onlineLobby') {
        const remainingLobby = players.filter((p) => p.uid !== currentUserId);
        await syncRoomToCloud({ players: remainingLobby });
      }
    }

    cleanupRoomListeners();
    setActiveRoomCode(null);
    setChatMessages([]);
    setScreen('setup');
  };

  const handleCopyRoomCode = () => {
    if (!activeRoomCode) return;
    navigator.clipboard?.writeText(activeRoomCode);
    setCopiedRoomCode(true);
    triggerToast(`Room Code ${activeRoomCode} copied!`);
    setTimeout(() => setCopiedRoomCode(false), 2000);
  };

  const handleEndMatchEarly = () => {
    setShowEndMatchConfirm(false);
    setShowScoreDrawer(false);
    setScreen('gameOver');
    if (gameMode === 'online') {
      syncRoomToCloud({ screen: 'gameOver' });
    }
  };

  const handleUpdateOnlineLobbyName = (newName) => {
    setOnlinePlayerName(newName);
    const trimmed = newName.trim();
    if (!trimmed) return;

    const updatedPlayers = players.map((p) =>
      p.uid === currentUserId ? { ...p, name: trimmed } : p
    );
    setPlayers(updatedPlayers);
    syncRoomToCloud({ players: updatedPlayers });
  };

  const getNextActivePlayerIndex = (playerList, currentIdx) => {
    const total = playerList.length;
    for (let step = 1; step <= total; step++) {
      const candidate = (currentIdx + step) % total;
      if (!playerList[candidate].isEliminated && !playerList[candidate].isSpectator) {
        return candidate;
      }
    }
    return currentIdx;
  };

  const setupNewRound = (currentPlayers, nextDealerIdx, nextRoundNum) => {
    matchRecordedRef.current = false;
    const fullDeck = shuffleDeck(createTwinPackDeck());

    // Activate any drop-in spectators for the new round (unless they left the match)
    const activatedPlayers = currentPlayers.map((p) =>
      p.isSpectator && !p.leftMatch
        ? { ...p, isEliminated: false, isSpectator: false }
        : p
    );

    const nextWildPickerIdx = getNextActivePlayerIndex(activatedPlayers, nextDealerIdx);

    const dealtPlayers = activatedPlayers.map((p) => {
      if (p.isEliminated || p.isSpectator) {
        return { ...p, hand: [] };
      }
      const hand = fullDeck.splice(0, cardsPerPlayer);
      return { ...p, hand };
    });

    setPlayers(dealtPlayers);
    setRoundNumber(nextRoundNum);
    setDealerIndex(nextDealerIdx);
    setWildPickerIndex(nextWildPickerIdx);
    setActivePlayerIndex(nextWildPickerIdx);
    setTurnStep('discard');
    setStockPile(fullDeck);
    setDiscardHistory([]);
    setWildCard(null);
    setWildRank(null);
    setSelectedCardIds([]);
    setDrawnStockCard(null);
    setLastActionNote(null);
    setMultiDropBanner(null);
    setIsHandConcealed(false);
    setScreen('pickWild');

    if (gameMode === 'online') {
      syncRoomToCloud({
        screen: 'pickWild',
        players: dealtPlayers,
        roundNumber: nextRoundNum,
        dealerIndex: nextDealerIdx,
        wildPickerIndex: nextWildPickerIdx,
        activePlayerIndex: nextWildPickerIdx,
        turnStep: 'discard',
        stockPile: fullDeck,
        discardHistory: [],
        wildCard: null,
        wildRank: null,
        drawnStockCard: null,
        lastActionNote: null,
        multiDropBanner: null,
        roundOutcome: null
      });
    }
  };

  const startNewMatch = () => {
    const initialPlayers = Array.from({ length: playerCount }, (_, idx) => ({
      id: `p-${idx}`,
      uid: idx === 0 ? currentUserId : `local-${idx}`,
      name:
        gameMode === 'ai' && idx > 0
          ? `Bot ${idx}`
          : idx === 0 && savedProfile?.username
          ? savedProfile.username
          : playerNames[idx]?.trim() || `Player ${idx + 1}`,
      isAI: gameMode === 'ai' && idx > 0,
      hand: [],
      totalScore: 0,
      roundScores: [],
      matchSafeCalls: 0,
      matchZeroRounds: 0,
      matchMultiDrops: 0,
      isEliminated: false,
      isSpectator: false
    }));

    setupNewRound(initialPlayers, 0, 1);
  };

  const startOnlineMatch = () => {
    if (!isRoomHost || players.length < 2) return;
    const maxSafeCards = Math.max(3, Math.floor((108 - 11) / players.length));
    if (cardsPerPlayer > maxSafeCards) {
      setCardsPerPlayer(maxSafeCards);
    }
    const resetPlayers = players.map((p) => ({
      ...p,
      totalScore: 0,
      roundScores: [],
      matchSafeCalls: 0,
      matchZeroRounds: 0,
      matchMultiDrops: 0,
      isEliminated: false,
      isSpectator: false,
      leftMatch: false
    }));
    setupNewRound(resetPlayers, 0, 1);
  };

  const handlePickWildJoker = (pickedIdx) => {
    if (stockPile.length === 0) return;
    const remainingStock = [...stockPile];
    const [chosen] = remainingStock.splice(pickedIdx, 1);
    const chosenWildRank = chosen.isPrintedJoker ? null : chosen.rank;

    const firstTurnPlayer = players[wildPickerIndex];
    const turnKnockCue =
      firstTurnPlayer && !firstTurnPlayer.isAI
        ? emitSynchronizedSoundCue({
            kind: 'turnChime',
            targetUid: firstTurnPlayer.uid
          })
        : soundCue;

    setWildCard(chosen);
    setWildRank(chosenWildRank);
    setStockPile(remainingStock);
    setActivePlayerIndex(wildPickerIndex);
    setTurnStep('discard');
    setIsHandConcealed(false);
    setScreen('playing');

    if (gameMode === 'online') {
      syncRoomToCloud({
        screen: 'playing',
        wildCard: chosen,
        wildRank: chosenWildRank,
        stockPile: remainingStock,
        activePlayerIndex: wildPickerIndex,
        turnStep: 'discard',
        soundCue: turnKnockCue
      });
    }
  };

  useEffect(() => {
    if (screen !== 'pickWild') return;
    const chooser = players[wildPickerIndex];
    if (chooser?.isAI) {
      const timer = setTimeout(() => {
        const randomIdx = Math.floor(Math.random() * Math.min(12, stockPile.length));
        handlePickWildJoker(randomIdx);
      }, 900);
      return () => clearTimeout(timer);
    }
  }, [screen, wildPickerIndex, players, stockPile.length]);

  const activePlayer = players[activePlayerIndex] || null;
  const myOnlinePlayerIndex = useMemo(() => {
    if (gameMode !== 'online') return -1;
    return players.findIndex((p) => p.uid === currentUserId);
  }, [gameMode, players, currentUserId]);

  const myPlayerRecord =
    gameMode === 'online' ? players[myOnlinePlayerIndex] || null : players[0] || null;

  const isViewingSpectator =
    gameMode === 'online' && Boolean(myPlayerRecord?.isSpectator);

  const viewedPlayer =
    gameMode === 'online'
      ? isViewingSpectator
        ? null
        : myPlayerRecord || activePlayer
      : gameMode === 'ai'
      ? players[0] || activePlayer
      : activePlayer;

  const isMyOnlineTurn =
    gameMode !== 'online' ||
    (!isViewingSpectator && activePlayer && activePlayer.uid === currentUserId);

  // Record match wins, MVPs & ratings into Club Hall of Fame when game ends
  useEffect(() => {
    if (screen !== 'gameOver' || players.length === 0) return;

    if (soundEnabled) {
      playWinnerCelebrationCheer();
    }

    if (matchRecordedRef.current) return;
    matchRecordedRef.current = true;

    const sortedByScore = [...players].sort((a, b) => a.totalScore - b.totalScore);
    const champ = sortedByScore[0];

    const mvpRanked = [...players]
      .map((p) => ({
        ...p,
        mvpScore:
          (p.id === champ?.id ? 40 : 0) +
          (p.matchSafeCalls || 0) * 35 +
          (p.matchZeroRounds || 0) * 20 +
          (p.matchMultiDrops || 0) * 12 -
          p.totalScore * 0.25
      }))
      .sort((a, b) => b.mvpScore - a.mvpScore);
    const mvpWinner = mvpRanked[0];

    const nextBoard = { ...clubLeaderboard };
    players.forEach((p) => {
      if (p.isAI) return;
      const cleanName = (p.name || '').trim();
      if (!cleanName) return;
      const key = cleanName.toLowerCase();
      const prev = nextBoard[key] || {
        username: cleanName,
        wins: 0,
        gamesPlayed: 0,
        mvpAwards: 0,
        safeCalls: 0,
        rating: 1000
      };
      const isWinner = champ && p.id === champ.id;
      const isMvp = mvpWinner && p.id === mvpWinner.id;
      const delta = (isWinner ? 35 : -10) + (isMvp ? 15 : 0);

      nextBoard[key] = {
        ...prev,
        username: cleanName,
        wins: (prev.wins || 0) + (isWinner ? 1 : 0),
        gamesPlayed: (prev.gamesPlayed || 0) + 1,
        mvpAwards: (prev.mvpAwards || 0) + (isMvp ? 1 : 0),
        rating: Math.max(800, (prev.rating || 1000) + delta)
      };
    });

    saveClubLeaderboard(nextBoard);
    setClubLeaderboard(nextBoard);

    if (savedProfile?.username) {
      const myEntry = nextBoard[savedProfile.username.trim().toLowerCase()];
      if (myEntry) {
        const updatedMyProfile = {
          ...savedProfile,
          wins: myEntry.wins,
          gamesPlayed: myEntry.gamesPlayed,
          mvpAwards: myEntry.mvpAwards,
          rating: myEntry.rating
        };
        saveUserProfile(updatedMyProfile);
        setSavedProfile(updatedMyProfile);
      }
    }
  }, [screen, players, soundEnabled, clubLeaderboard, savedProfile]);

  const previousPlayerDropEntry = useMemo(() => {
    if (discardHistory.length === 0) return null;
    for (let i = discardHistory.length - 1; i >= 0; i--) {
      if (discardHistory[i].playerIndex !== activePlayerIndex) {
        return { batch: discardHistory[i], index: i };
      }
      if (turnStep === 'discard') {
        return null;
      }
    }
    return null;
  }, [discardHistory, activePlayerIndex, turnStep]);

  const previousDrop = previousPlayerDropEntry?.batch || null;
  const canCollectPreviousDrop = Boolean(
    previousDrop && previousDrop.cards && previousDrop.cards.length > 0
  );

  const toggleCardSelection = (card) => {
    if (turnStep !== 'discard' || activePlayer?.isAI || !isMyOnlineTurn) return;

    setSelectedCardIds((prev) => {
      if (prev.includes(card.id)) {
        return prev.filter((id) => id !== card.id);
      }
      if (prev.length === 0) {
        return [card.id];
      }
      const firstSelectedCard = activePlayer.hand.find((c) => c.id === prev[0]);
      if (firstSelectedCard && firstSelectedCard.rank === card.rank) {
        return [...prev, card.id];
      }
      triggerToast(`Only matching ${card.rank}s can be dropped together!`);
      return [card.id];
    });
  };

  const executeDropCards = (cardIdsToDrop) => {
    if (!activePlayer || cardIdsToDrop.length === 0 || !isMyOnlineTurn) return;

    const droppedCards = activePlayer.hand.filter((c) => cardIdsToDrop.includes(c.id));
    const remainingHand = activePlayer.hand.filter((c) => !cardIdsToDrop.includes(c.id));

    const updatedPlayers = players.map((p, idx) =>
      idx === activePlayerIndex
        ? {
            ...p,
            hand: remainingHand,
            matchMultiDrops:
              (p.matchMultiDrops || 0) + (droppedCards.length >= 3 ? 1 : 0)
          }
        : p
    );
    const updatedHistory = [
      ...discardHistory,
      {
        playerIndex: activePlayerIndex,
        playerName: activePlayer.name,
        cards: droppedCards
      }
    ];

    setPlayers(updatedPlayers);
    setDiscardHistory(updatedHistory);
    setSelectedCardIds([]);
    setTurnStep('draw');

    let nextSoundCue = soundCue;
    let nextBanner = null;
    if (droppedCards.length >= 3) {
      nextSoundCue = emitSynchronizedSoundCue({
        kind: 'wow',
        count: droppedCards.length,
        playerName: activePlayer.name
      });
      const wowLabel =
        droppedCards.length >= 5
          ? '👑 BIGGER WOW!!'
          : droppedCards.length === 4
          ? '⚡ BIG WOW!'
          : '🔥 WOW!';
      nextBanner = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: Date.now(),
        title: wowLabel,
        playerName: activePlayer.name,
        count: droppedCards.length,
        rankLabel: droppedCards[0].label
      };
      triggerTemporaryMultiDropBanner(nextBanner);
    }

    if (gameMode === 'online') {
      syncRoomToCloud({
        players: updatedPlayers,
        discardHistory: updatedHistory,
        turnStep: 'draw',
        soundCue: nextSoundCue,
        multiDropBanner: nextBanner
      });
    }
  };

  const advanceToNextTurn = (latestPlayers, latestStock, latestHistory, actionSummary) => {
    const nextIdx = getNextActivePlayerIndex(latestPlayers, activePlayerIndex);
    const nextPlayerObj = latestPlayers[nextIdx];

    const turnKnockCue =
      nextPlayerObj && !nextPlayerObj.isAI
        ? emitSynchronizedSoundCue({
            kind: 'turnChime',
            targetUid: nextPlayerObj.uid
          })
        : soundCue;

    setPlayers(latestPlayers);
    setStockPile(latestStock);
    setDiscardHistory(latestHistory);
    setDrawnStockCard(null);
    setLastActionNote(actionSummary);
    setTurnStep('discard');
    setActivePlayerIndex(nextIdx);

    if (gameMode === 'passAndPlay' && nextPlayerObj && !nextPlayerObj.isAI) {
      setIsHandConcealed(true);
    }

    if (gameMode === 'online') {
      syncRoomToCloud({
        players: latestPlayers,
        stockPile: latestStock,
        discardHistory: latestHistory,
        activePlayerIndex: nextIdx,
        turnStep: 'discard',
        drawnStockCard: null,
        lastActionNote: actionSummary,
        multiDropBanner: null,
        soundCue: turnKnockCue
      });
    }
  };

  const getReplenishedStockAndHistory = (currentStock, currentHistory) => {
    if (currentStock.length > 0) {
      return { workingStock: [...currentStock], workingHistory: [...currentHistory] };
    }
    const keptTop = currentHistory.length > 0 ? [currentHistory[currentHistory.length - 1]] : [];
    const recyclableCards = currentHistory
      .slice(0, Math.max(0, currentHistory.length - 1))
      .flatMap((entry) => entry.cards || []);

    if (recyclableCards.length === 0) {
      return { workingStock: [], workingHistory: keptTop };
    }

    return {
      workingStock: shuffleDeck(recyclableCards),
      workingHistory: keptTop
    };
  };

  const executeDrawFromStock = () => {
    if (!activePlayer || turnStep !== 'draw' || drawnStockCard || !isMyOnlineTurn) return;

    const { workingStock, workingHistory } = getReplenishedStockAndHistory(
      stockPile,
      discardHistory
    );
    if (workingStock.length === 0) {
      advanceToNextTurn(players, workingStock, workingHistory, {
        playerName: activePlayer.name,
        detail: 'Stock pile empty — turn passed'
      });
      return;
    }

    const drawnCard = workingStock.shift();

    if (activePlayer.isAI) {
      const updatedPlayers = players.map((p, idx) =>
        idx === activePlayerIndex ? { ...p, hand: [...p.hand, drawnCard] } : p
      );
      advanceToNextTurn(updatedPlayers, workingStock, workingHistory, {
        playerName: activePlayer.name,
        detail: 'drew a card from Stock'
      });
      return;
    }

    setStockPile(workingStock);
    setDiscardHistory(workingHistory);
    setDrawnStockCard(drawnCard);

    if (gameMode === 'online') {
      syncRoomToCloud({
        stockPile: workingStock,
        discardHistory: workingHistory,
        drawnStockCard: drawnCard
      });
    }
  };

  const confirmCollectDrawnStockCard = () => {
    if (!activePlayer || !drawnStockCard || !isMyOnlineTurn) return;

    const updatedPlayers = players.map((p, idx) =>
      idx === activePlayerIndex ? { ...p, hand: [...p.hand, drawnStockCard] } : p
    );

    advanceToNextTurn(updatedPlayers, stockPile, discardHistory, {
      playerName: activePlayer.name,
      detail: 'drew a card from Stock'
    });
  };

  const executeCollectPreviousDrop = (chosenCardId) => {
    if (
      !activePlayer ||
      turnStep !== 'draw' ||
      drawnStockCard ||
      !previousPlayerDropEntry ||
      !isMyOnlineTurn
    ) {
      return;
    }

    const { batch, index: batchIndex } = previousPlayerDropEntry;
    const chosenCard = batch.cards.find((c) => c.id === chosenCardId);
    if (!chosenCard) return;

    const remainingBatchCards = batch.cards.filter((c) => c.id !== chosenCardId);
    const updatedHistory = discardHistory
      .map((entry, idx) =>
        idx === batchIndex ? { ...entry, cards: remainingBatchCards } : entry
      )
      .filter((entry) => entry.cards.length > 0);

    const updatedPlayers = players.map((p, idx) =>
      idx === activePlayerIndex ? { ...p, hand: [...p.hand, chosenCard] } : p
    );

    advanceToNextTurn(updatedPlayers, stockPile, updatedHistory, {
      playerName: activePlayer.name,
      detail: `took ${chosenCard.label}${chosenCard.suitSymbol} from ${batch.playerName}'s discard`
    });
  };

  // ==========================================================================
  // CALLING "CALFRETO" & SCORING RESOLUTION
  // ==========================================================================

  const handleCallCalfreto = () => {
    if (!activePlayer || !isMyOnlineTurn) return;

    const callerIndex = activePlayerIndex;
    const callerHandScore = calculateHandScore(activePlayer.hand, wildRank);

    const activeEvaluations = players
      .map((p, idx) => ({
        playerIndex: idx,
        name: p.name,
        isEliminated: p.isEliminated || p.isSpectator,
        hand: p.hand,
        handScore: p.isEliminated || p.isSpectator ? 0 : calculateHandScore(p.hand, wildRank)
      }))
      .filter((ev) => !ev.isEliminated);

    const otherScores = activeEvaluations
      .filter((ev) => ev.playerIndex !== callerIndex)
      .map((ev) => ev.handScore);

    const isSafeCall = otherScores.every((score) => score >= callerHandScore);
    const highestRoundScore = Math.max(...activeEvaluations.map((ev) => ev.handScore));
    const penaltyApplied = isSafeCall ? 0 : highestRoundScore * 2;

    if (
      isSafeCall &&
      savedProfile &&
      (activePlayer.uid === currentUserId ||
        activePlayer.name.trim().toLowerCase() === savedProfile.username.trim().toLowerCase())
    ) {
      const updatedProf = {
        ...savedProfile,
        safeCalls: (savedProfile.safeCalls || 0) + 1
      };
      saveUserProfile(updatedProf);
      setSavedProfile(updatedProf);
    }

    const updatedPlayers = players.map((p, idx) => {
      if (p.isEliminated || p.isSpectator) return p;

      const ev = activeEvaluations.find((item) => item.playerIndex === idx);
      let pointsAdded = 0;

      if (idx === callerIndex) {
        pointsAdded = isSafeCall ? 0 : penaltyApplied;
      } else if (!isSafeCall && ev.handScore < callerHandScore) {
        pointsAdded = 0;
      } else {
        pointsAdded = ev.handScore;
      }

      const newTotal = p.totalScore + pointsAdded;
      return {
        ...p,
        totalScore: newTotal,
        roundScores: [...(p.roundScores || []), pointsAdded],
        matchSafeCalls:
          (p.matchSafeCalls || 0) + (idx === callerIndex && isSafeCall ? 1 : 0),
        matchZeroRounds: (p.matchZeroRounds || 0) + (pointsAdded === 0 ? 1 : 0),
        isEliminated: newTotal >= eliminationScore
      };
    });

    const summaryEvaluations = activeEvaluations.map((ev) => {
      const updatedP = updatedPlayers[ev.playerIndex];
      const pointsAdded =
        ev.playerIndex === callerIndex
          ? isSafeCall
            ? 0
            : penaltyApplied
          : !isSafeCall && ev.handScore < callerHandScore
          ? 0
          : ev.handScore;
      return {
        ...ev,
        pointsAdded,
        newTotal: updatedP.totalScore,
        newlyEliminated: updatedP.isEliminated
      };
    });

    const outcomeData = {
      callerIndex,
      callerName: activePlayer.name,
      callerHandScore,
      isSafeCall,
      highestRoundScore,
      penaltyApplied,
      evaluations: summaryEvaluations
    };

    const callCue = emitSynchronizedSoundCue({
      kind: 'calfretoCall',
      isSafeCall
    });

    setPlayers(updatedPlayers);
    setRoundOutcome(outcomeData);
    setMultiDropBanner(null);
    setScreen('roundSummary');

    if (gameMode === 'online') {
      syncRoomToCloud({
        screen: 'roundSummary',
        players: updatedPlayers,
        roundOutcome: outcomeData,
        multiDropBanner: null,
        soundCue: callCue
      });
    }
  };

  // Any player at the table can start the next round!
  const handleProceedAfterRound = () => {
    const remainingActive = players.filter(
      (p) => !p.leftMatch && (!p.isEliminated || p.isSpectator)
    );
    if (remainingActive.length <= 1) {
      setScreen('gameOver');
      if (gameMode === 'online') {
        syncRoomToCloud({ screen: 'gameOver' });
      }
      return;
    }

    const nextDealer = getNextActivePlayerIndex(players, dealerIndex);
    setupNewRound(players, nextDealer, roundNumber + 1);
  };

  // ==========================================================================
  // SMART AI BOT LOGIC
  // ==========================================================================

  useEffect(() => {
    if (screen !== 'playing' || !activePlayer?.isAI) return;

    aiTimeoutRef.current = setTimeout(() => {
      const currentHandScore = calculateHandScore(activePlayer.hand, wildRank);

      if (turnStep === 'discard' && currentHandScore <= callThreshold) {
        if (
          currentHandScore <= Math.max(4, Math.floor(callThreshold * 0.6)) ||
          stockPile.length < 15
        ) {
          handleCallCalfreto();
          return;
        }
      }

      if (turnStep === 'discard') {
        const groups = {};
        activePlayer.hand.forEach((card) => {
          const pts = getCardPoints(card, wildRank);
          if (pts === 0) return;
          if (!groups[card.rank]) {
            groups[card.rank] = { cards: [], totalValue: 0 };
          }
          groups[card.rank].cards.push(card);
          groups[card.rank].totalValue += pts;
        });

        const groupList = Object.values(groups);
        if (groupList.length > 0) {
          groupList.sort((a, b) => b.totalValue - a.totalValue);
          executeDropCards(groupList[0].cards.map((c) => c.id));
        } else {
          executeDropCards([activePlayer.hand[0].id]);
        }
        return;
      }

      if (turnStep === 'draw') {
        if (canCollectPreviousDrop && previousDrop) {
          const bestDiscard = [...previousDrop.cards].sort(
            (a, b) => getCardPoints(a, wildRank) - getCardPoints(b, wildRank)
          )[0];

          const bestPts = getCardPoints(bestDiscard, wildRank);
          const matchesHandRank = activePlayer.hand.some(
            (c) => c.rank === bestDiscard.rank && getCardPoints(c, wildRank) > 0
          );

          if (bestPts === 0 || bestPts <= 3 || matchesHandRank) {
            executeCollectPreviousDrop(bestDiscard.id);
            return;
          }
        }
        executeDrawFromStock();
      }
    }, 950);

    return () => {
      if (aiTimeoutRef.current) clearTimeout(aiTimeoutRef.current);
    };
  }, [screen, activePlayerIndex, turnStep, players, wildRank]);

  // ==========================================================================
  // HAND SORTING & FANNING GEOMETRY
  // ==========================================================================

  const displayedHand = useMemo(() => {
    if (!viewedPlayer) return [];
    const handCopy = [...(viewedPlayer.hand || [])];
    if (!groupByRank) return handCopy;

    return handCopy.sort((a, b) => {
      const aJoker = isCardJoker(a, wildRank) ? 0 : 1;
      const bJoker = isCardJoker(b, wildRank) ? 0 : 1;
      if (aJoker !== bJoker) return aJoker - bJoker;
      if (a.order !== b.order) return a.order - b.order;
      return a.suit.localeCompare(b.suit);
    });
  }, [viewedPlayer, groupByRank, wildRank]);

  const currentHandScore = viewedPlayer ? calculateHandScore(viewedPlayer.hand, wildRank) : 0;
  const canCallNow =
    turnStep === 'discard' &&
    !activePlayer?.isAI &&
    isMyOnlineTurn &&
    currentHandScore <= callThreshold;

  // ==========================================================================
  // VIEW 1: EMERALD CLUB & WARM IVORY LOBBY
  // ==========================================================================

  if (screen === 'setup') {
    const rankTier = savedProfile
      ? getRankTierBadge(savedProfile.rating || 1000, savedProfile.wins || 0)
      : null;

    return (
      <div className="min-h-screen bg-[#061812] bg-[radial-gradient(ellipse_at_top,#0f3d2e_0%,#061812_70%)] text-stone-100 flex flex-col justify-between p-4 sm:p-6">
        <div className="max-w-lg w-full mx-auto space-y-4">
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-400 via-teal-500 to-emerald-700 p-0.5 shadow-[0_0_25px_rgba(16,185,129,0.35)]">
                <div className="w-full h-full bg-[#061812] rounded-[14px] flex items-center justify-center">
                  <Crown className="w-6 h-6 text-emerald-400" />
                </div>
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-wider bg-gradient-to-r from-stone-100 via-emerald-200 to-teal-300 bg-clip-text text-transparent">
                  CALFRETO
                </h1>
                <p className="text-[10px] uppercase tracking-widest text-emerald-400/85 font-semibold">
                  Emerald Club &bull; 108 Twin Pack
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowCareerModal(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/45 text-xs font-extrabold text-amber-300 transition shadow"
              >
                <Trophy className="w-3.5 h-3.5" />
                Rankings
              </button>
              <button
                type="button"
                onClick={() => setShowRulesModal(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-emerald-950/90 hover:bg-emerald-900 border border-emerald-500/35 text-xs font-bold text-emerald-200 transition shadow"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Rules
              </button>
            </div>
          </div>

          {/* Persistent Player Profile & Career Rank Card */}
          <div className="bg-gradient-to-br from-stone-900/95 via-emerald-950/50 to-stone-900/95 border border-amber-400/40 rounded-3xl p-4 shadow-xl backdrop-blur-md">
            {isEditingProfile || !savedProfile?.username ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4" /> Set Your Club Username
                  </span>
                  <span className="text-[10px] text-emerald-300 font-semibold">
                    Auto-saved (No re-login needed)
                  </span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={profileInputName}
                    onChange={(e) => setProfileInputName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSaveUsernameProfile()}
                    placeholder="Choose your username..."
                    className="flex-1 bg-stone-950 border border-stone-700 rounded-xl px-3.5 py-2.5 text-sm font-bold text-white placeholder-stone-500 focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    onClick={handleSaveUsernameProfile}
                    className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-xs shadow active:scale-95 transition"
                  >
                    Save Profile
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-amber-400/20 border border-amber-400/50 flex items-center justify-center text-lg">
                      {rankTier?.icon || '🏅'}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-base font-black text-white">
                          {savedProfile.username}
                        </span>
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${rankTier?.badgeClass}`}
                        >
                          {rankTier?.title}
                        </span>
                      </div>
                      <p className="text-[11px] text-emerald-300/90 font-semibold">
                        Club Rank <strong className="text-amber-300">#{myClubRankPosition || 1}</strong>{' '}
                        &bull; {savedProfile.rating || 1000} Rating Pts
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileInputName(savedProfile.username);
                      setIsEditingProfile(true);
                    }}
                    className="p-2 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300"
                    title="Change Username"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-5 gap-1.5 pt-1">
                  <div className="bg-stone-950/85 border border-stone-800 rounded-xl p-2 text-center">
                    <span className="text-[9px] uppercase text-stone-400 font-bold block">
                      Won
                    </span>
                    <span className="text-sm font-black text-amber-300">
                      {savedProfile.wins || 0}
                    </span>
                  </div>
                  <div className="bg-stone-950/85 border border-amber-400/35 rounded-xl p-2 text-center">
                    <span className="text-[9px] uppercase text-amber-300 font-bold block">
                      MVP
                    </span>
                    <span className="text-sm font-black text-amber-300">
                      {savedProfile.mvpAwards || 0}
                    </span>
                  </div>
                  <div className="bg-stone-950/85 border border-stone-800 rounded-xl p-2 text-center">
                    <span className="text-[9px] uppercase text-stone-400 font-bold block">
                      Played
                    </span>
                    <span className="text-sm font-black text-white">
                      {savedProfile.gamesPlayed || 0}
                    </span>
                  </div>
                  <div className="bg-stone-950/85 border border-stone-800 rounded-xl p-2 text-center">
                    <span className="text-[9px] uppercase text-stone-400 font-bold block">
                      Win %
                    </span>
                    <span className="text-sm font-black text-emerald-400">
                      {savedProfile.gamesPlayed > 0
                        ? `${Math.round((savedProfile.wins / savedProfile.gamesPlayed) * 100)}%`
                        : '0%'}
                    </span>
                  </div>
                  <div className="bg-stone-950/85 border border-stone-800 rounded-xl p-2 text-center">
                    <span className="text-[9px] uppercase text-stone-400 font-bold block">
                      Calls
                    </span>
                    <span className="text-sm font-black text-teal-300">
                      {savedProfile.safeCalls || 0}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* iPhone Safari Full-Screen Banner */}
          {showInstallTip && (
            <div className="bg-emerald-950/65 border border-emerald-500/30 rounded-2xl p-3 flex items-start gap-3 text-xs backdrop-blur-md">
              <Smartphone className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-bold text-emerald-200">iPhone Full-Screen App Mode</p>
                <p className="text-stone-300 mt-0.5 leading-relaxed">
                  In Safari, tap <strong className="text-white">Share</strong> &rarr;{' '}
                  <strong className="text-white">&ldquo;Add to Home Screen&rdquo;</strong> to play
                  Calfreto full-screen with saved stats.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowInstallTip(false)}
                className="text-stone-400 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Game Mode Selector */}
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => setGameMode('passAndPlay')}
              className={`p-3.5 rounded-2xl border text-left transition-all ${
                gameMode === 'passAndPlay'
                  ? 'bg-gradient-to-br from-emerald-500/25 to-emerald-950 border-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.2)]'
                  : 'bg-stone-900/60 border-stone-800 hover:border-stone-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <Users
                  className={`w-5 h-5 ${
                    gameMode === 'passAndPlay' ? 'text-emerald-400' : 'text-stone-400'
                  }`}
                />
                {gameMode === 'passAndPlay' && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                )}
              </div>
              <p className="text-xs sm:text-sm font-black text-white">Pass &amp; Play</p>
              <p className="text-[10px] text-stone-400 mt-0.5">1 iPhone</p>
            </button>

            <button
              type="button"
              onClick={() => setGameMode('online')}
              className={`p-3.5 rounded-2xl border text-left transition-all ${
                gameMode === 'online'
                  ? 'bg-gradient-to-br from-emerald-500/25 to-emerald-950 border-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.2)]'
                  : 'bg-stone-900/60 border-stone-800 hover:border-stone-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <Wifi
                  className={`w-5 h-5 ${
                    gameMode === 'online' ? 'text-emerald-400' : 'text-stone-400'
                  }`}
                />
                {gameMode === 'online' && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                )}
              </div>
              <p className="text-xs sm:text-sm font-black text-white">Online Room</p>
              <p className="text-[10px] text-stone-400 mt-0.5">Cloud 24/7</p>
            </button>

            <button
              type="button"
              onClick={() => setGameMode('ai')}
              className={`p-3.5 rounded-2xl border text-left transition-all ${
                gameMode === 'ai'
                  ? 'bg-gradient-to-br from-emerald-500/25 to-emerald-950 border-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.2)]'
                  : 'bg-stone-900/60 border-stone-800 hover:border-stone-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <Bot
                  className={`w-5 h-5 ${
                    gameMode === 'ai' ? 'text-emerald-400' : 'text-stone-400'
                  }`}
                />
                {gameMode === 'ai' && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                )}
              </div>
              <p className="text-xs sm:text-sm font-black text-white">Vs. Bots</p>
              <p className="text-[10px] text-stone-400 mt-0.5">Solo Table</p>
            </button>
          </div>

          {/* Online Multiplayer Room Panel OR Local Setup */}
          {gameMode === 'online' ? (
            <div className="bg-stone-900/85 border border-emerald-500/40 rounded-3xl p-5 space-y-4 backdrop-blur-md">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                  <Wifi className="w-4 h-4" /> Cloud Rooms + Walkie-Talkie
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950 border border-emerald-600/50 text-emerald-300 font-bold">
                  Drop-In Ready
                </span>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-stone-300">
                  Your Player Name <span className="text-amber-400">*</span>
                </label>
                <input
                  type="text"
                  value={onlinePlayerName}
                  onChange={(e) => setOnlinePlayerName(e.target.value)}
                  placeholder="Enter your name (auto-filled if saved)"
                  className="w-full bg-stone-950 border border-stone-700 rounded-xl px-3.5 py-2.5 text-sm font-bold text-white placeholder-stone-500 focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className="bg-stone-950/90 border border-stone-800 rounded-2xl p-2.5 text-center">
                  <span className="text-[10px] text-stone-400 block">Cards Each</span>
                  <div className="flex items-center justify-center gap-2 mt-1">
                    <button
                      type="button"
                      onClick={() => setCardsPerPlayer((c) => Math.max(3, c - 1))}
                      className="w-6 h-6 rounded-full bg-stone-800 flex items-center justify-center"
                    >
                      <Minus className="w-3 h-3 text-emerald-300" />
                    </button>
                    <span className="font-black text-sm text-emerald-300">{cardsPerPlayer}</span>
                    <button
                      type="button"
                      onClick={() => setCardsPerPlayer((c) => Math.min(12, c + 1))}
                      className="w-6 h-6 rounded-full bg-stone-800 flex items-center justify-center"
                    >
                      <Plus className="w-3 h-3 text-emerald-300" />
                    </button>
                  </div>
                </div>

                <div className="bg-stone-950/90 border border-stone-800 rounded-2xl p-2.5 text-center">
                  <span className="text-[10px] text-stone-400 block">Call Limit</span>
                  <div className="flex items-center justify-center gap-2 mt-1">
                    <button
                      type="button"
                      onClick={() => setCallThreshold((c) => Math.max(3, c - 1))}
                      className="w-6 h-6 rounded-full bg-stone-800 flex items-center justify-center"
                    >
                      <Minus className="w-3 h-3 text-emerald-300" />
                    </button>
                    <span className="font-black text-sm text-emerald-300">{callThreshold}</span>
                    <button
                      type="button"
                      onClick={() => setCallThreshold((c) => Math.min(25, c + 1))}
                      className="w-6 h-6 rounded-full bg-stone-800 flex items-center justify-center"
                    >
                      <Plus className="w-3 h-3 text-emerald-300" />
                    </button>
                  </div>
                </div>

                <div className="bg-stone-950/90 border border-stone-800 rounded-2xl p-2.5 text-center">
                  <span className="text-[10px] text-stone-400 block">Knockout</span>
                  <div className="flex items-center justify-center gap-1.5 mt-1">
                    <button
                      type="button"
                      onClick={() => setEliminationScore((s) => Math.max(50, s - 25))}
                      className="w-6 h-6 rounded-full bg-stone-800 flex items-center justify-center"
                    >
                      <Minus className="w-3 h-3 text-emerald-300" />
                    </button>
                    <span className="font-black text-xs text-emerald-300">{eliminationScore}</span>
                    <button
                      type="button"
                      onClick={() => setEliminationScore((s) => Math.min(300, s + 25))}
                      className="w-6 h-6 rounded-full bg-stone-800 flex items-center justify-center"
                    >
                      <Plus className="w-3 h-3 text-emerald-300" />
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={isConnectingRoom}
                onClick={handleCreateOnlineRoom}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-400 to-emerald-500 text-stone-950 font-black text-sm tracking-wide shadow-[0_10px_25px_rgba(16,185,129,0.3)] active:scale-[0.99] transition flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4" />
                {isConnectingRoom ? 'CREATING ROOM...' : 'CREATE ONLINE ROOM'}
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-stone-800" />
                <span className="flex-shrink mx-3 text-[11px] font-bold uppercase text-stone-500">
                  Or Join Friend&apos;s Room (Even Mid-Game)
                </span>
                <div className="flex-grow border-t border-stone-800" />
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={4}
                  value={roomCodeInput}
                  onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                  placeholder="4-LETTER CODE"
                  className="flex-1 bg-stone-950 border border-stone-700 rounded-2xl px-4 py-3 text-center text-base font-black tracking-[0.25em] text-amber-300 uppercase placeholder-stone-600 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="button"
                  disabled={isConnectingRoom || !onlinePlayerName.trim()}
                  onClick={handleJoinOnlineRoom}
                  className="px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-sm flex items-center gap-1.5 shadow-lg active:scale-95 transition disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <LogIn className="w-4 h-4" />
                  {isConnectingRoom ? '...' : 'Join'}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="bg-stone-900/80 border border-emerald-900/70 rounded-3xl p-4 sm:p-5 space-y-4 backdrop-blur-md">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                    <SlidersHorizontal className="w-3.5 h-3.5" /> Table Configuration
                  </span>
                  <span className="text-[11px] text-stone-400">
                    Stock Reserve: <strong className="text-emerald-300">{108 - playerCount * cardsPerPlayer - 1} cards</strong>
                  </span>
                </div>

                <div className="flex items-center justify-between py-2 border-b border-stone-800/80">
                  <div>
                    <p className="text-sm font-bold text-white">Number of Players</p>
                    <p className="text-[11px] text-stone-400">2 to 8 seats (108-card Twin Pack)</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setPlayerCount((c) => Math.max(2, c - 1))}
                      className="w-8 h-8 rounded-full bg-stone-800 hover:bg-stone-700 flex items-center justify-center"
                    >
                      <Minus className="w-4 h-4 text-emerald-300" />
                    </button>
                    <span className="w-6 text-center font-black text-base text-emerald-300">
                      {playerCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPlayerCount((c) => Math.min(8, c + 1))}
                      className="w-8 h-8 rounded-full bg-stone-800 hover:bg-stone-700 flex items-center justify-center"
                    >
                      <Plus className="w-4 h-4 text-emerald-300" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between py-2 border-b border-stone-800/80">
                  <div>
                    <p className="text-sm font-bold text-white">Cards per Player</p>
                    <p className="text-[11px] text-stone-400">Max {maxAllowedCardsPerPlayer} to keep Stock Pile</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setCardsPerPlayer((c) => Math.max(3, c - 1))}
                      className="w-8 h-8 rounded-full bg-stone-800 hover:bg-stone-700 flex items-center justify-center"
                    >
                      <Minus className="w-4 h-4 text-emerald-300" />
                    </button>
                    <span className="w-6 text-center font-black text-base text-emerald-300">
                      {cardsPerPlayer}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCardsPerPlayer((c) => Math.min(maxAllowedCardsPerPlayer, c + 1))}
                      className="w-8 h-8 rounded-full bg-stone-800 hover:bg-stone-700 flex items-center justify-center"
                    >
                      <Plus className="w-4 h-4 text-emerald-300" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="bg-stone-950/90 border border-stone-800 rounded-2xl p-3 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-white">Call Limit</p>
                      <p className="text-[10px] text-stone-400">Default &le; 10</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCallThreshold((c) => Math.max(3, c - 1))}
                        className="w-7 h-7 rounded-full bg-stone-800 flex items-center justify-center"
                      >
                        <Minus className="w-3.5 h-3.5 text-emerald-300" />
                      </button>
                      <span className="font-black text-sm text-emerald-300">{callThreshold}</span>
                      <button
                        type="button"
                        onClick={() => setCallThreshold((c) => Math.min(25, c + 1))}
                        className="w-7 h-7 rounded-full bg-stone-800 flex items-center justify-center"
                      >
                        <Plus className="w-3.5 h-3.5 text-emerald-300" />
                      </button>
                    </div>
                  </div>

                  <div className="bg-stone-950/90 border border-stone-800 rounded-2xl p-3 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-white">Out Score</p>
                      <p className="text-[10px] text-stone-400">Default 100</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEliminationScore((s) => Math.max(50, s - 25))}
                        className="w-7 h-7 rounded-full bg-stone-800 flex items-center justify-center"
                      >
                        <Minus className="w-3.5 h-3.5 text-emerald-300" />
                      </button>
                      <span className="font-black text-xs text-emerald-300">{eliminationScore}</span>
                      <button
                        type="button"
                        onClick={() => setEliminationScore((s) => Math.min(300, s + 25))}
                        className="w-7 h-7 rounded-full bg-stone-800 flex items-center justify-center"
                      >
                        <Plus className="w-3.5 h-3.5 text-emerald-300" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <p className="text-xs font-bold text-stone-300">Seat Names</p>
                  <div className="grid grid-cols-2 gap-2">
                    {Array.from({ length: playerCount }, (_, idx) => (
                      <input
                        key={idx}
                        type="text"
                        value={gameMode === 'ai' && idx > 0 ? `Bot ${idx}` : playerNames[idx]}
                        disabled={gameMode === 'ai' && idx > 0}
                        onChange={(e) => {
                          const next = [...playerNames];
                          next[idx] = e.target.value;
                          setPlayerNames(next);
                        }}
                        placeholder={`Player ${idx + 1}`}
                        className="bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-xs font-bold text-white placeholder-stone-500 focus:outline-none focus:border-emerald-400 disabled:opacity-60"
                      />
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={startNewMatch}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-400 to-emerald-500 text-stone-950 font-black text-base tracking-wide shadow-[0_10px_30px_rgba(16,185,129,0.3)] active:scale-[0.99] transition flex items-center justify-center gap-2"
              >
                <Play className="w-5 h-5 fill-stone-950" />
                DEAL CARDS
              </button>
            </>
          )}
        </div>

        {toastMessage && (
          <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-emerald-400 text-stone-950 font-extrabold text-xs shadow-xl">
            {toastMessage}
          </div>
        )}

        {showRulesModal && <RulesModal onClose={() => setShowRulesModal(false)} />}
        {showCareerModal && (
          <ClubRankingsModal
            rankedList={rankedClubList}
            currentUsername={savedProfile?.username}
            onResetAllStats={handleResetAllCareerStats}
            onClose={() => setShowCareerModal(false)}
          />
        )}
      </div>
    );
  }

  // ==========================================================================
  // VIEW 1B: LIVE ONLINE MULTIPLAYER WAITING ROOM
  // ==========================================================================

  if (screen === 'onlineLobby') {
    const maxOnlineSeats = Math.min(10, Math.floor((108 - 11) / (cardsPerPlayer || 10)));

    return (
      <div className="min-h-screen bg-[#061812] bg-[radial-gradient(circle_at_center,#0f3d2e_0%,#061812_75%)] text-white flex flex-col items-center justify-center p-4 sm:p-5">
        <div className="max-w-md w-full bg-stone-900/90 border border-emerald-400/40 rounded-3xl p-5 shadow-[0_20px_50px_rgba(0,0,0,0.8)] space-y-4 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400/15 border border-emerald-400/40 text-emerald-300 text-xs font-extrabold">
              <Wifi className="w-3.5 h-3.5" /> Live Online Table
            </span>
            <button
              type="button"
              onClick={handleLeaveOnlineRoom}
              className="text-xs font-bold text-rose-200 hover:text-white px-3 py-1 rounded-full bg-rose-950/80 border border-rose-500/40"
            >
              Leave Room
            </button>
          </div>

          <div className="bg-stone-950/90 border border-amber-400/40 rounded-2xl p-4 text-center space-y-2">
            <p className="text-[11px] uppercase tracking-widest text-stone-400 font-bold">
              Share Room Code With Friends
            </p>
            <div className="flex items-center justify-center gap-3">
              <span className="text-4xl font-black tracking-[0.25em] text-amber-300 pl-2">
                {activeRoomCode}
              </span>
              <button
                type="button"
                onClick={handleCopyRoomCode}
                className="p-2.5 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/50 text-amber-300"
                title="Copy Room Code"
              >
                {copiedRoomCode ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
              </button>
            </div>
            {onlineStatusMsg && (
              <p className="text-[11px] text-emerald-300 font-medium">{onlineStatusMsg}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
              Your Display Name
            </label>
            <input
              type="text"
              value={onlinePlayerName}
              onChange={(e) => handleUpdateOnlineLobbyName(e.target.value)}
              placeholder="Your name..."
              className="w-full bg-stone-950 border border-stone-700 rounded-xl px-3.5 py-2 text-xs font-bold text-white focus:outline-none focus:border-emerald-400"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-stone-300">
              <span>
                Players Seated ({players.length} / {maxOnlineSeats})
              </span>
              <span className="text-emerald-300">{cardsPerPlayer} cards each</span>
            </div>

            <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
              {players.map((p, idx) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-stone-950/80 border border-stone-800"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-300 font-black text-xs flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <span className="text-sm font-extrabold text-white">{p.name}</span>
                  </div>
                  <span
                    className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                      idx === 0
                        ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                        : 'bg-emerald-500/15 text-emerald-300'
                    }`}
                  >
                    {idx === 0 ? 'HOST' : 'READY'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {isRoomHost ? (
            <button
              type="button"
              disabled={players.length < 2}
              onClick={startOnlineMatch}
              className={`w-full py-3.5 rounded-2xl font-black text-sm tracking-wide flex items-center justify-center gap-2 transition ${
                players.length >= 2
                  ? 'bg-gradient-to-r from-emerald-400 via-teal-400 to-emerald-500 text-stone-950 shadow-lg active:scale-95'
                  : 'bg-stone-800 text-stone-500 cursor-not-allowed'
              }`}
            >
              <Play className="w-4 h-4 fill-current" />
              {players.length >= 2
                ? `START ONLINE MATCH (${players.length} PLAYERS)`
                : 'WAITING FOR AT LEAST 1 FRIEND TO JOIN...'}
            </button>
          ) : (
            <div className="w-full py-3.5 rounded-2xl bg-emerald-950/60 border border-emerald-500/35 text-center text-xs font-bold text-emerald-200 animate-pulse">
              Waiting for {players[0]?.name || 'Host'} to deal the cards...
            </div>
          )}

          <TableChatAndVoiceBox
            messages={chatMessages}
            onSendText={handleSendChatText}
            isRecordingVoice={isRecordingVoice}
            onStartVoiceHold={handleStartVoiceHold}
            onStopVoiceHold={handleStopVoiceHold}
            soundEnabled={soundEnabled}
            compact
          />
        </div>
      </div>
    );
  }

  // ==========================================================================
  // VIEW 2: PICK THE WILD JOKER FROM THE REMAINING DECK
  // ==========================================================================

  if (screen === 'pickWild') {
    const picker = players[wildPickerIndex];
    const dealer = players[dealerIndex];
    const canPickWildNow =
      !picker?.isAI &&
      !isViewingSpectator &&
      (gameMode !== 'online' || picker?.uid === currentUserId);

    return (
      <div className="min-h-screen bg-[#061812] bg-[radial-gradient(circle_at_center,#0f3d2e_0%,#061812_75%)] text-white flex flex-col items-center justify-center p-5">
        <div className="max-w-lg w-full bg-stone-900/90 border border-emerald-400/35 rounded-3xl p-6 text-center shadow-2xl space-y-5 backdrop-blur-xl">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 text-xs font-extrabold">
            <Crown className="w-3.5 h-3.5" /> Round {roundNumber} &bull; Wildcard Selection
          </div>

          <div className="space-y-1.5">
            <h2 className="text-2xl font-black text-white">
              {picker?.name}&apos;s Turn to Pick Wild Joker
            </h2>
            <p className="text-xs sm:text-sm text-stone-300">
              <strong className="text-emerald-300">{dealer?.name}</strong> dealt {cardsPerPlayer}{' '}
              cards each. {picker?.name} selects 1 card from the Stock Pile to set the{' '}
              <strong className="text-amber-300">0-point Wild Rank</strong> and plays first!
            </p>
          </div>

          <div className="grid grid-cols-5 sm:grid-cols-6 gap-2.5 justify-items-center py-2">
            {stockPile.slice(0, Math.min(18, stockPile.length)).map((_, idx) => (
              <LoungePlayingCard
                key={idx}
                faceDown
                size="sm"
                disabled={!canPickWildNow}
                onClick={() => handlePickWildJoker(idx)}
              />
            ))}
          </div>

          {!canPickWildNow && (
            <p className="text-xs font-bold text-amber-300 animate-pulse">
              Waiting for {picker?.name} to pick the Wild Joker card...
            </p>
          )}
        </div>
      </div>
    );
  }

  // ==========================================================================
  // VIEW 3: MAIN EMERALD CLUB TABLE & BOTTOM HAND + AUDIO/CHAT DOCK
  // ==========================================================================

  if (screen === 'playing' && activePlayer) {
    const totalCards = displayedHand.length;
    const maxSpreadAngle = Math.min(46, Math.max(12, totalCards * 4.5));

    return (
      <div className="min-h-screen bg-[#061812] bg-[radial-gradient(ellipse_at_center,#0f3d2e_0%,#061812_80%)] text-stone-100 flex flex-col justify-between overflow-hidden select-none">
        {/* Top Lounge Header */}
        <header className="relative z-20 px-3 sm:px-5 py-2.5 bg-stone-950/90 border-b border-emerald-500/25 flex items-center justify-between gap-2 backdrop-blur-md">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setShowScoreDrawer(true)}
              className="px-3 py-1.5 rounded-full bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/45 text-amber-300 text-xs font-black flex items-center gap-1.5 flex-shrink-0"
            >
              <Trophy className="w-3.5 h-3.5" />
              Scores
            </button>

            <div className="truncate">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black text-white truncate">
                  R{roundNumber} &bull; {activePlayer.name}&apos;s Turn
                </span>
                {activeRoomCode && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-black">
                    {activeRoomCode}
                  </span>
                )}
              </div>
              <p className="text-[10px] text-stone-400 truncate">
                Call &le; {callThreshold} pts &bull; Out at {eliminationScore} pts
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            {gameMode === 'online' && (
              <button
                type="button"
                onClick={handleLeaveOnlineRoom}
                className="px-2.5 py-1.5 rounded-full bg-stone-900 hover:bg-stone-800 border border-stone-700 text-[11px] font-extrabold text-stone-300 flex items-center gap-1"
                title="Leave Room"
              >
                <LogOut className="w-3 h-3" /> Leave
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowEndMatchConfirm(true)}
              className="px-2.5 py-1.5 rounded-full bg-rose-950/80 hover:bg-rose-900 border border-rose-500/45 text-[11px] font-extrabold text-rose-200"
            >
              End
            </button>
            <button
              type="button"
              onClick={() => {
                setSoundEnabled((s) => {
                  const next = !s;
                  if (next) {
                    getUnlockedAudioContext();
                    playTurnNotificationChime();
                  }
                  return next;
                });
              }}
              className="p-2 rounded-full bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300"
              aria-label="Toggle Sound"
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-stone-500" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowRulesModal(true)}
              className="p-2 rounded-full bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300"
              aria-label="Rules"
            >
              <Info className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* Curved Seating Arc of Players (With Clear PLAYING vs VIEWING Status Pills) */}
        <div className="relative z-10 px-3 pt-2 pb-1">
          <div className="flex items-center justify-center gap-2 overflow-x-auto no-scrollbar py-1">
            {players.map((p, idx) => {
              if (p.leftMatch) return null;
              const isSpectating = Boolean(p.isSpectator || p.isEliminated);
              const isCurrent = !isSpectating && idx === activePlayerIndex;
              const isDealer = !isSpectating && idx === dealerIndex;
              const isWildPicker = !isSpectating && idx === wildPickerIndex;

              return (
                <div
                  key={p.id}
                  className={`flex-shrink-0 px-3 py-1.5 rounded-2xl border transition-all flex items-center gap-2 ${
                    isCurrent
                      ? 'bg-gradient-to-r from-emerald-500/25 to-teal-900/60 border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.25)] scale-105'
                      : isSpectating
                      ? 'bg-stone-950/75 border-amber-500/30 text-stone-300'
                      : 'bg-stone-900/75 border-stone-800 text-stone-300'
                  }`}
                >
                  <div className="flex flex-col">
                    <span className="text-[11px] font-extrabold text-white flex items-center gap-1">
                      {p.name}
                      {isDealer && (
                        <span className="text-[8px] px-1 rounded bg-stone-800 text-emerald-300 font-bold">
                          D
                        </span>
                      )}
                      {isWildPicker && (
                        <span className="text-[8px] px-1 rounded bg-amber-400/20 text-amber-300 font-bold">
                          W
                        </span>
                      )}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-emerald-300/90 font-bold">
                        {p.totalScore} pts
                      </span>
                      <span
                        className={`text-[8px] font-black uppercase px-1.5 py-0.2 rounded-full ${
                          isSpectating
                            ? 'bg-amber-400/20 text-amber-300'
                            : isCurrent
                            ? 'bg-emerald-400 text-stone-950'
                            : 'bg-emerald-950 text-emerald-300 border border-emerald-600/40'
                        }`}
                      >
                        {isSpectating ? 'Viewing' : isCurrent ? 'Turn' : 'Playing'}
                      </span>
                    </div>
                  </div>
                  {!isSpectating && (
                    <div className="px-2 py-0.5 rounded-lg bg-stone-950/90 border border-stone-700/80 text-[10px] font-black text-stone-200">
                      {p.hand.length}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Floating Toast */}
        {toastMessage && (
          <div className="relative z-30 mx-auto my-1 px-4 py-1.5 rounded-full bg-emerald-400 text-stone-950 font-extrabold text-xs shadow-lg">
            {toastMessage}
          </div>
        )}

        {/* Center Emerald Club Table Surface */}
        <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-3 py-1.5">
          <div className="relative w-full max-w-lg rounded-[40px] bg-gradient-to-b from-[#0b2e22]/90 via-[#082219]/95 to-[#061812]/95 border-2 border-emerald-500/30 shadow-[inset_0_0_40px_rgba(0,0,0,0.85),0_20px_50px_rgba(0,0,0,0.75)] p-4 sm:p-5 flex flex-col items-center gap-3">
            {/* Temporary Auto-Disappearing Bold Translucent Center-Table Multi-Card Drop Pop-Up */}
            {multiDropBanner && (
              <div
                onClick={() => setMultiDropBanner(null)}
                className="absolute inset-0 z-30 flex items-center justify-center p-4 cursor-pointer"
              >
                <div className="px-6 py-4 rounded-3xl bg-stone-950/75 backdrop-blur-md border-2 border-amber-400/85 shadow-[0_0_45px_rgba(251,191,36,0.5)] text-center space-y-1 animate-in zoom-in-90 fade-in duration-200">
                  <div className="text-2xl sm:text-3xl font-black tracking-wide bg-gradient-to-r from-amber-200 via-yellow-300 to-emerald-300 bg-clip-text text-transparent drop-shadow">
                    {multiDropBanner.title}
                  </div>
                  <p className="text-sm sm:text-base font-black text-white">
                    {multiDropBanner.playerName} dropped{' '}
                    <span className="text-amber-300">
                      {multiDropBanner.count}&times; {multiDropBanner.rankLabel}
                    </span>
                    !
                  </p>
                </div>
              </div>
            )}

            {/* Dynamic Step Guidance Pill */}
            <div className="px-4 py-1.5 rounded-full bg-stone-950/90 border border-emerald-500/30 text-[11px] sm:text-xs font-bold text-center shadow-inner">
              {isViewingSpectator ? (
                <span className="text-amber-300 flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5" />
                  Viewing Live Table &bull; You enter next round at {myPlayerRecord?.totalScore || 0} pts
                </span>
              ) : activePlayer.isAI ? (
                <span className="text-emerald-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 animate-spin" />
                  {activePlayer.name} is making a move...
                </span>
              ) : gameMode === 'online' && !isMyOnlineTurn ? (
                <span className="text-amber-300 flex items-center gap-1.5">
                  <Wifi className="w-3.5 h-3.5 animate-pulse" />
                  {activePlayer.name} is playing ({turnStep === 'discard' ? 'Dropping' : 'Drawing'})...
                </span>
              ) : isHandConcealed ? (
                <span className="text-amber-300">
                  Pass device to <strong>{activePlayer.name}</strong> &amp; tap{' '}
                  <strong>Flip Cards Face-Up</strong> below
                </span>
              ) : turnStep === 'discard' ? (
                <span className="text-stone-200">
                  <strong className="text-emerald-300">STEP 1:</strong> Drop 1 card or matching rank
                  cards
                </span>
              ) : drawnStockCard ? (
                isMyOnlineTurn && !isHandConcealed ? (
                  <span className="text-amber-300 animate-pulse">
                    <strong>STOCK CARD REVEALED:</strong> Tap <strong>Collect to Hand</strong> to
                    arrange it in your set
                  </span>
                ) : (
                  <span className="text-emerald-300">
                    <strong>{activePlayer.name}</strong> drew a card from Stock...
                  </span>
                )
              ) : (
                <span className="text-emerald-300 animate-pulse">
                  <strong>STEP 2:</strong> Draw from Stock OR Collect Previous Drop
                </span>
              )}
            </div>

            {/* 3-Column Lounge Center */}
            <div className="grid grid-cols-3 gap-3 sm:gap-6 items-start w-full pt-1">
              {/* 1. Chosen Wild Joker */}
              <div className="flex flex-col items-center gap-1.5">
                <span className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                  Wild Joker
                </span>
                {wildCard ? (
                  <div className="transform -rotate-3">
                    <LoungePlayingCard
                      card={wildCard}
                      wildRank={wildRank}
                      size="md"
                      disabled
                      badgeText={wildRank ? `All ${wildRank}s = 0` : 'Jokers = 0'}
                    />
                  </div>
                ) : (
                  <div className="w-16 h-24 sm:w-20 sm:h-28 rounded-xl border-2 border-dashed border-emerald-800/70" />
                )}
              </div>

              {/* 2. Stock Pile */}
              <div className="flex flex-col items-center gap-1.5">
                <span className="text-[10px] font-black uppercase tracking-widest text-emerald-300">
                  {drawnStockCard
                    ? isMyOnlineTurn && !isHandConcealed
                      ? 'Your Drawn Card'
                      : `${activePlayer.name} Drew`
                    : `Stock (${stockPile.length})`}
                </span>
                {drawnStockCard ? (
                  isMyOnlineTurn && !isHandConcealed ? (
                    <div className="flex flex-col items-center">
                      <div className="p-1 rounded-2xl ring-2 ring-amber-400 bg-amber-400/15 shadow-[0_0_25px_rgba(251,191,36,0.4)]">
                        <LoungePlayingCard
                          card={drawnStockCard}
                          wildRank={wildRank}
                          size="md"
                          disabled={false}
                          onClick={confirmCollectDrawnStockCard}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={confirmCollectDrawnStockCard}
                        className="mt-1.5 px-3 py-1 rounded-full bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-[11px] shadow-md active:scale-95 transition whitespace-nowrap"
                      >
                        Collect to Hand
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center">
                      <div className="p-1 rounded-2xl ring-2 ring-emerald-400/50 bg-emerald-950/50">
                        <LoungePlayingCard faceDown size="md" disabled />
                      </div>
                      <span className="mt-1.5 text-[10px] font-bold text-stone-400">
                        Hidden Card
                      </span>
                    </div>
                  )
                ) : (
                  <>
                    <div className="relative">
                      <div className="absolute top-1.5 left-1.5 w-full h-full rounded-xl bg-emerald-950 border border-emerald-400/30" />
                      <div className="absolute top-0.5 left-0.5 w-full h-full rounded-xl bg-stone-900 border border-emerald-400/40" />
                      <LoungePlayingCard
                        faceDown
                        size="md"
                        disabled={
                          turnStep !== 'draw' ||
                          activePlayer.isAI ||
                          isHandConcealed ||
                          !isMyOnlineTurn
                        }
                        onClick={executeDrawFromStock}
                      />
                    </div>
                    {turnStep === 'draw' &&
                      !activePlayer.isAI &&
                      !isHandConcealed &&
                      isMyOnlineTurn && (
                        <button
                          type="button"
                          onClick={executeDrawFromStock}
                          className="mt-1 px-3 py-1 rounded-full bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-[11px] shadow-md active:scale-95 transition whitespace-nowrap"
                        >
                          + Draw Stock
                        </button>
                      )}
                  </>
                )}
              </div>

              {/* 3. Fanned Previous Player Discard */}
              <div className="flex flex-col items-center gap-1.5">
                <span className="text-[10px] font-black uppercase tracking-widest text-emerald-300 truncate max-w-full">
                  {previousDrop ? previousDrop.playerName : 'Discard'}
                </span>

                {previousDrop && previousDrop.cards.length > 0 ? (
                  <div className="flex flex-col items-center">
                    <div
                      className={`flex items-center transition-all ${
                        turnStep === 'draw' &&
                        !drawnStockCard &&
                        canCollectPreviousDrop &&
                        !activePlayer.isAI &&
                        !isHandConcealed &&
                        isMyOnlineTurn &&
                        previousDrop.cards.length > 1
                          ? '-space-x-3 sm:-space-x-4 p-1 rounded-2xl ring-2 ring-emerald-400/70 bg-emerald-950/40'
                          : '-space-x-8 sm:-space-x-10'
                      }`}
                    >
                      {previousDrop.cards.map((c, i) => (
                        <LoungePlayingCard
                          key={c.id}
                          card={c}
                          wildRank={wildRank}
                          size="md"
                          style={{
                            transform: `rotate(${(i - (previousDrop.cards.length - 1) / 2) * 7}deg)`
                          }}
                          disabled={
                            turnStep !== 'draw' ||
                            Boolean(drawnStockCard) ||
                            !canCollectPreviousDrop ||
                            activePlayer.isAI ||
                            isHandConcealed ||
                            !isMyOnlineTurn
                          }
                          onClick={() => executeCollectPreviousDrop(c.id)}
                        />
                      ))}
                    </div>
                    {turnStep === 'draw' &&
                      !drawnStockCard &&
                      canCollectPreviousDrop &&
                      !activePlayer.isAI &&
                      !isHandConcealed &&
                      isMyOnlineTurn &&
                      (previousDrop.cards.length === 1 ? (
                        <button
                          type="button"
                          onClick={() => executeCollectPreviousDrop(previousDrop.cards[0].id)}
                          className="mt-1.5 px-3 py-1 rounded-full bg-emerald-400 hover:bg-emerald-300 text-stone-950 font-black text-[11px] shadow-md active:scale-95 transition whitespace-nowrap"
                        >
                          + Take 1 Card
                        </button>
                      ) : (
                        <span className="mt-1.5 px-2.5 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-400/60 text-emerald-300 font-extrabold text-[10px] whitespace-nowrap animate-pulse">
                          Tap 1 card to take
                        </span>
                      ))}
                  </div>
                ) : (
                  <div className="w-16 h-24 sm:w-20 sm:h-28 rounded-xl border-2 border-dashed border-emerald-800/70 flex items-center justify-center text-[10px] text-emerald-600">
                    Empty
                  </div>
                )}
              </div>
            </div>

            {/* Quick Pop-Up Last Draw Action Banner */}
            {lastActionNote && (
              <div
                key={`${lastActionNote.playerName}-${lastActionNote.detail}-${activePlayerIndex}`}
                className="w-full mt-1 px-4 py-2 rounded-2xl bg-gradient-to-r from-amber-400/20 via-amber-300/25 to-amber-400/20 border-2 border-amber-400/75 text-xs sm:text-sm font-black text-amber-100 flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(251,191,36,0.25)]"
              >
                <span className="px-2 py-0.5 rounded-lg bg-amber-400 text-stone-950 font-black text-[11px] uppercase">
                  {lastActionNote.playerName}
                </span>
                <span className="text-amber-100 truncate">{lastActionNote.detail}</span>
              </div>
            )}
          </div>
        </main>

        {/* Bottom Screen Dock: Cards + Walkie-Talkie Audio & Chat Bar */}
        <section className="relative z-20 bg-gradient-to-t from-[#030a07] via-stone-950/95 to-stone-950/85 border-t border-emerald-500/25 pt-2 pb-4 px-3 backdrop-blur-xl">
          {isViewingSpectator ? (
            <div className="max-w-lg mx-auto py-2 px-4 rounded-2xl bg-amber-400/10 border border-amber-400/40 text-center space-y-1">
              <p className="text-xs font-black text-amber-300 flex items-center justify-center gap-1.5">
                <EyeOff className="w-4 h-4" /> Spectator Privacy Mode Active
              </p>
              <p className="text-[11px] text-stone-300">
                Active players&apos; cards stay hidden until Round {roundNumber + 1} deals you in!
              </p>
            </div>
          ) : isHandConcealed && !activePlayer.isAI && gameMode === 'passAndPlay' ? (
            <div className="max-w-lg mx-auto py-3 flex flex-col items-center gap-3 text-center">
              <div className="flex items-center justify-center -space-x-6">
                {displayedHand.map((card, index) => (
                  <div
                    key={card.id}
                    style={{
                      transform: `rotate(${(index - (totalCards - 1) / 2) * 3}deg)`
                    }}
                  >
                    <LoungePlayingCard faceDown size="sm" onClick={() => setIsHandConcealed(false)} />
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setIsHandConcealed(false)}
                className="px-6 py-3 rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 text-stone-950 font-black text-xs sm:text-sm shadow-[0_0_20px_rgba(16,185,129,0.35)] flex items-center gap-2 active:scale-95 transition"
              >
                <Eye className="w-4 h-4" />
                Flip {activePlayer.name}&apos;s Cards Face-Up
              </button>
            </div>
          ) : (
            <>
              <div className="max-w-2xl mx-auto flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-1.5">
                  <div className="px-3 py-1.5 rounded-full bg-stone-900 border border-stone-700/90 flex items-center gap-1.5">
                    <span className="text-[11px] text-stone-400 font-bold">Hand:</span>
                    <span
                      className={`text-sm font-black ${
                        currentHandScore <= callThreshold ? 'text-emerald-400' : 'text-white'
                      }`}
                    >
                      {currentHandScore} pts
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setGroupByRank((g) => !g)}
                    className="px-2.5 py-1.5 rounded-full bg-stone-900 hover:bg-stone-800 border border-stone-700/80 text-[11px] font-bold text-stone-200 flex items-center gap-1"
                    title="Sort & Group Cards"
                  >
                    <Layers className="w-3.5 h-3.5 text-emerald-400" />
                    {groupByRank ? 'Sorted' : 'Sort'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setHandLayout((m) => (m === 'fan' ? 'grid' : 'fan'))}
                    className="px-2.5 py-1.5 rounded-full bg-stone-900 hover:bg-stone-800 border border-stone-700/80 text-[11px] font-bold text-emerald-300 flex items-center gap-1"
                    title="Switch Hand Layout"
                  >
                    {handLayout === 'fan' ? (
                      <>
                        <LayoutGrid className="w-3.5 h-3.5" /> Grid
                      </>
                    ) : (
                      <>
                        <Fan className="w-3.5 h-3.5" /> Fan
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {canCallNow && (
                    <button
                      type="button"
                      onClick={handleCallCalfreto}
                      className="px-4 py-2 rounded-full bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 text-stone-950 font-black text-xs sm:text-sm shadow-[0_0_20px_rgba(251,191,36,0.45)] animate-pulse active:scale-95 transition flex items-center gap-1.5"
                    >
                      <Flame className="w-4 h-4 fill-stone-950" />
                      CALL CALFRETO!
                    </button>
                  )}

                  {turnStep === 'discard' && !activePlayer.isAI && isMyOnlineTurn && (
                    <button
                      type="button"
                      disabled={selectedCardIds.length === 0}
                      onClick={() => executeDropCards(selectedCardIds)}
                      className={`px-4 py-2 rounded-full font-black text-xs sm:text-sm transition flex items-center gap-1.5 ${
                        selectedCardIds.length > 0
                          ? 'bg-emerald-400 hover:bg-emerald-300 text-stone-950 shadow-lg active:scale-95'
                          : 'bg-stone-900 text-stone-600 border border-stone-800 cursor-not-allowed'
                      }`}
                    >
                      Drop ({selectedCardIds.length})
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {handLayout === 'fan' ? (
                <div className="max-w-3xl mx-auto overflow-x-auto pt-4 pb-1 px-4">
                  <div className="flex items-end justify-center min-w-max mx-auto h-28 sm:h-32">
                    {displayedHand.map((card, index) => {
                      const isSelected = selectedCardIds.includes(card.id);
                      const normalizedPos =
                        totalCards > 1 ? (index / (totalCards - 1)) * 2 - 1 : 0;
                      const angle = normalizedPos * (maxSpreadAngle / 2);
                      const archLift = Math.abs(normalizedPos) * 10;

                      return (
                        <div
                          key={card.id}
                          style={{
                            marginLeft: index === 0 ? '0px' : '-20px',
                            transform: `translateY(${
                              isSelected ? -18 : archLift
                            }px) rotate(${angle}deg)`,
                            transformOrigin: 'bottom center',
                            zIndex: isSelected ? 40 : index + 1
                          }}
                          className="transition-transform duration-200"
                        >
                          <LoungePlayingCard
                            card={card}
                            wildRank={wildRank}
                            size="md"
                            selected={isSelected}
                            disabled={
                              turnStep !== 'discard' || activePlayer.isAI || !isMyOnlineTurn
                            }
                            onClick={() => toggleCardSelection(card)}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="max-w-3xl mx-auto pt-2 pb-1 px-1">
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {displayedHand.map((card) => (
                      <LoungePlayingCard
                        key={card.id}
                        card={card}
                        wildRank={wildRank}
                        size="md"
                        selected={selectedCardIds.includes(card.id)}
                        disabled={
                          turnStep !== 'discard' || activePlayer.isAI || !isMyOnlineTurn
                        }
                        onClick={() => toggleCardSelection(card)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Bottom-Screen Walkie-Talkie Audio & Text Chat Bar */}
          {gameMode === 'online' && (
            <TableChatAndVoiceBox
              messages={chatMessages}
              onSendText={handleSendChatText}
              isRecordingVoice={isRecordingVoice}
              onStartVoiceHold={handleStartVoiceHold}
              onStopVoiceHold={handleStopVoiceHold}
              soundEnabled={soundEnabled}
              compact
            />
          )}
        </section>

        {showRulesModal && <RulesModal onClose={() => setShowRulesModal(false)} />}
        {showScoreDrawer && (
          <ScoreboardDrawer
            players={players}
            eliminationScore={eliminationScore}
            onClose={() => setShowScoreDrawer(false)}
            onRequestEndMatch={() => {
              setShowScoreDrawer(false);
              setShowEndMatchConfirm(true);
            }}
          />
        )}
        {showEndMatchConfirm && (
          <EndMatchConfirmModal
            onConfirm={handleEndMatchEarly}
            onCancel={() => setShowEndMatchConfirm(false)}
          />
        )}
      </div>
    );
  }

  // ==========================================================================
  // VIEW 4: CALFRETO SHOWDOWN & ROUND SCORE REVEAL
  // ==========================================================================

  if (screen === 'roundSummary' && roundOutcome) {
    return (
      <div className="min-h-screen bg-[#061812] bg-[radial-gradient(ellipse_at_top,#0f3d2e_0%,#061812_75%)] text-white p-4 sm:p-6 flex flex-col justify-between">
        <div className="max-w-xl w-full mx-auto space-y-5">
          <div
            className={`rounded-3xl p-5 border text-center shadow-2xl space-y-2 backdrop-blur-md ${
              roundOutcome.isSafeCall
                ? 'bg-emerald-950/75 border-emerald-400/60'
                : 'bg-rose-950/75 border-rose-500/60'
            }`}
          >
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-black/40 text-xs font-black uppercase tracking-wider text-emerald-300">
              {roundOutcome.isSafeCall ? (
                <>
                  <ShieldCheck className="w-4 h-4 text-emerald-400" /> Safe Calfreto Call!
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4 text-rose-400" /> Undercut Penalty!
                </>
              )}
            </div>

            <h2 className="text-2xl font-black text-white">
              {roundOutcome.callerName} called at {roundOutcome.callerHandScore} pts
            </h2>

            {soundEnabled && (
              <button
                type="button"
                onClick={() => playCalfretoCallSound(roundOutcome.isSafeCall)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border transition active:scale-95 ${
                  roundOutcome.isSafeCall
                    ? 'bg-emerald-400/20 border-emerald-400/50 text-emerald-200 hover:bg-emerald-400/30'
                    : 'bg-rose-400/20 border-rose-400/50 text-rose-200 hover:bg-rose-400/30'
                }`}
              >
                <Volume2 className="w-3.5 h-3.5" />
                {roundOutcome.isSafeCall ? 'Replay Applause' : 'Replay Boo'}
              </button>
            )}

            {roundOutcome.isSafeCall ? (
              <p className="text-xs sm:text-sm text-emerald-200">
                Nobody had fewer points! <strong className="text-emerald-300">{roundOutcome.callerName}</strong> scores{' '}
                <strong className="text-emerald-300">0 pts</strong>, while others add their remaining
                cards to the score sheet.
              </p>
            ) : (
              <p className="text-xs sm:text-sm text-rose-200">
                Undercut by another player! <strong className="text-white">{roundOutcome.callerName}</strong> receives{' '}
                <strong className="text-amber-300">
                  2 &times; {roundOutcome.highestRoundScore} = +{roundOutcome.penaltyApplied} penalty pts
                </strong>{' '}
                (double the highest score in this round), while players with fewer points than{' '}
                {roundOutcome.callerName} score <strong className="text-emerald-300">0 pts</strong>!
              </p>
            )}
          </div>

          <div className="space-y-3">
            {roundOutcome.evaluations.map((ev) => (
              <div
                key={ev.playerIndex}
                className="bg-stone-900/85 border border-stone-800 rounded-2xl p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-sm text-white">{ev.name}</span>
                    {ev.playerIndex === roundOutcome.callerIndex && (
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-400 text-stone-950">
                        CALLER
                      </span>
                    )}
                    {ev.newlyEliminated && (
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-600 text-white">
                        OUT
                      </span>
                    )}
                  </div>

                  <div className="text-right text-xs">
                    <span className="text-stone-400">Hand: {ev.handScore}p</span>
                    <span className="mx-1.5 text-stone-700">|</span>
                    <span
                      className={`font-black ${
                        ev.pointsAdded === 0 ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      +{ev.pointsAdded} pts
                    </span>
                    <span className="ml-2 font-bold text-white">(Total: {ev.newTotal})</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {ev.hand.map((c) => (
                    <LoungePlayingCard key={c.id} card={c} wildRank={wildRank} size="xs" disabled />
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Any player can deal the next round */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => setShowEndMatchConfirm(true)}
              className="py-3.5 px-5 rounded-2xl bg-rose-950/80 hover:bg-rose-900 border border-rose-500/45 text-rose-200 font-extrabold text-sm active:scale-95 transition"
            >
              End Match &amp; Show Winner
            </button>
            <button
              type="button"
              onClick={handleProceedAfterRound}
              className="flex-1 py-4 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-400 to-emerald-500 text-stone-950 font-black text-base shadow-xl active:scale-95 transition flex items-center justify-center gap-2"
            >
              {players.filter((p) => !p.leftMatch && (!p.isEliminated || p.isSpectator)).length <= 1 ? (
                <>
                  <Trophy className="w-5 h-5" /> Crown Club Champion
                </>
              ) : (
                <>
                  Deal Round {roundNumber + 1} <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </div>
        </div>
        {showEndMatchConfirm && (
          <EndMatchConfirmModal
            onConfirm={handleEndMatchEarly}
            onCancel={() => setShowEndMatchConfirm(false)}
          />
        )}
      </div>
    );
  }

  // ==========================================================================
  // VIEW 5: FINAL CHAMPION PODIUM
  // ==========================================================================

  if (screen === 'gameOver') {
    const sortedLeaderboard = [...players].sort((a, b) => a.totalScore - b.totalScore);
    const champion = sortedLeaderboard[0];

    const mvpCandidates = players.map((p) => {
      const mvpScore =
        (p.id === champion?.id ? 40 : 0) +
        (p.matchSafeCalls || 0) * 35 +
        (p.matchZeroRounds || 0) * 20 +
        (p.matchMultiDrops || 0) * 12 -
        p.totalScore * 0.25;
      return { ...p, mvpScore };
    });
    mvpCandidates.sort((a, b) => b.mvpScore - a.mvpScore);
    const matchMvp = mvpCandidates[0];

    const confettiPieces = Array.from({ length: 28 }, (_, i) => ({
      id: i,
      left: `${(i * 37) % 100}%`,
      delay: `${(i % 7) * 0.22}s`,
      duration: `${2.2 + (i % 5) * 0.35}s`,
      color: ['bg-amber-400', 'bg-emerald-400', 'bg-rose-400', 'bg-sky-400', 'bg-yellow-300'][
        i % 5
      ]
    }));

    return (
      <div className="min-h-screen bg-[#061812] bg-[radial-gradient(circle_at_center,#0f3d2e_0%,#061812_80%)] text-white p-5 flex flex-col items-center justify-center relative overflow-hidden">
        <style>{`
          @keyframes calfretoConfettiFall {
            0% { transform: translateY(-15vh) rotate(0deg) scale(1); opacity: 1; }
            100% { transform: translateY(110vh) rotate(540deg) scale(0.85); opacity: 0.2; }
          }
        `}</style>
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {confettiPieces.map((piece) => (
            <span
              key={piece.id}
              style={{
                left: piece.left,
                animation: `calfretoConfettiFall ${piece.duration} linear ${piece.delay} infinite`
              }}
              className={`absolute top-0 w-2.5 h-4 rounded-xs ${piece.color} shadow-sm`}
            />
          ))}
        </div>

        <div className="relative z-10 max-w-md w-full bg-stone-900/92 border-2 border-amber-400/60 rounded-3xl p-6 text-center shadow-[0_0_50px_rgba(251,191,36,0.25)] space-y-5 backdrop-blur-md">
          <div className="relative w-24 h-24 rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-emerald-500 flex items-center justify-center mx-auto shadow-[0_0_35px_rgba(251,191,36,0.55)] animate-bounce">
            <Trophy className="w-12 h-12 text-stone-950" />
            <Sparkles className="w-6 h-6 text-amber-200 absolute -top-1 -right-1 animate-ping" />
          </div>

          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-300 text-xs font-black uppercase tracking-widest">
              <Crown className="w-3.5 h-3.5" /> Champion Celebration
            </div>
            <h2 className="text-3xl sm:text-4xl font-black bg-gradient-to-r from-amber-200 via-yellow-300 to-emerald-300 bg-clip-text text-transparent">
              {champion?.name}
            </h2>
            <p className="text-xs sm:text-sm text-stone-200 font-semibold">
              Winner after {roundNumber} {roundNumber === 1 ? 'round' : 'rounds'} with{' '}
              <strong className="text-emerald-300">{champion?.totalScore} points</strong>!
            </p>
          </div>

          {matchMvp && (
            <div className="rounded-2xl bg-gradient-to-r from-amber-500/20 via-yellow-500/15 to-emerald-500/20 border border-amber-400/60 p-3.5 text-left space-y-2 shadow-inner">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400 text-stone-950 font-black text-[10px] uppercase tracking-wider">
                  <Award className="w-3.5 h-3.5" /> Match MVP
                </span>
                <span className="text-[11px] font-black text-amber-300">
                  {matchMvp.name}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-center pt-0.5">
                <div className="bg-stone-950/80 rounded-xl p-1.5 border border-stone-800">
                  <span className="text-[9px] text-stone-400 block">Safe Calls</span>
                  <span className="text-xs font-black text-emerald-300">
                    {matchMvp.matchSafeCalls || 0}
                  </span>
                </div>
                <div className="bg-stone-950/80 rounded-xl p-1.5 border border-stone-800">
                  <span className="text-[9px] text-stone-400 block">0-Pt Rounds</span>
                  <span className="text-xs font-black text-amber-300">
                    {matchMvp.matchZeroRounds || 0}
                  </span>
                </div>
                <div className="bg-stone-950/80 rounded-xl p-1.5 border border-stone-800">
                  <span className="text-[9px] text-stone-400 block">3+ Drops</span>
                  <span className="text-xs font-black text-teal-300">
                    {matchMvp.matchMultiDrops || 0}
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-2 text-left">
            {sortedLeaderboard.map((p, idx) => {
              const savedStats = clubLeaderboard[p.name.trim().toLowerCase()];
              const isMvpPlayer = matchMvp && p.id === matchMvp.id;
              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between px-4 py-3 rounded-2xl border ${
                    idx === 0
                      ? 'bg-gradient-to-r from-amber-400/25 to-emerald-500/20 border-amber-400 text-amber-100 font-bold shadow-md'
                      : 'bg-stone-950/70 border-stone-800 text-stone-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-black w-6 text-amber-300">
                      {idx === 0 ? '🏆' : `#${idx + 1}`}
                    </span>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm text-white">{p.name}</span>
                        {isMvpPlayer && (
                          <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-400 text-stone-950">
                            MVP
                          </span>
                        )}
                      </div>
                      {savedStats && !p.isAI && (
                        <span className="text-[10px] text-emerald-300 font-semibold">
                          Wins: {savedStats.wins} &bull; MVPs: {savedStats.mvpAwards || 0} &bull; Rating: {savedStats.rating}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-sm font-black text-emerald-300">{p.totalScore} pts</span>
                </div>
              );
            })}
          </div>

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => {
                const cheerCue = emitSynchronizedSoundCue({ kind: 'winnerCheer' });
                if (gameMode === 'online') {
                  syncRoomToCloud({ soundCue: cheerCue });
                }
              }}
              className="py-4 px-4 rounded-2xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/50 text-amber-300 font-black text-xs flex items-center justify-center gap-1.5 active:scale-95 transition"
              title="Replay Celebration Cheer"
            >
              <Volume2 className="w-4 h-4" /> Cheer!
            </button>
            <button
              type="button"
              onClick={() => {
                cleanupRoomListeners();
                setActiveRoomCode(null);
                setScreen('setup');
              }}
              className="flex-1 py-4 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-400 to-emerald-500 text-stone-950 font-black text-base shadow-lg flex items-center justify-center gap-2 active:scale-95 transition"
            >
              <RotateCcw className="w-5 h-5" />
              New Club Match
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}

// ============================================================================
// CLUB HALL OF FAME & CAREER RANKINGS MODAL (WITH RESET TO ZERO)
// ============================================================================

function ClubRankingsModal({ rankedList, currentUsername, onResetAllStats, onClose }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="max-w-lg w-full bg-stone-950 border border-amber-400/40 rounded-3xl p-5 text-white space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between sticky top-0 bg-stone-950 pb-2 border-b border-stone-800">
          <h3 className="text-lg font-black text-amber-300 flex items-center gap-2">
            <Award className="w-5 h-5" /> Club Hall of Fame &amp; Rankings
          </h3>
          <div className="flex items-center gap-1.5">
            {onResetAllStats && (
              <button
                type="button"
                onClick={onResetAllStats}
                className="px-2.5 py-1 rounded-full bg-rose-950/90 hover:bg-rose-900 border border-rose-500/45 text-[10px] font-black text-rose-200"
              >
                Reset to 0
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full bg-stone-900 text-stone-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <p className="text-xs text-stone-400">
          Automatically saved on your device. Every match updates your wins, win rate, and Club
          Rank without needing to re-login.
        </p>

        {rankedList.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <Medal className="w-10 h-10 text-stone-600 mx-auto" />
            <p className="text-sm font-bold text-stone-300">No ranked matches recorded yet</p>
            <p className="text-xs text-stone-500">
              Set your username and finish a match to claim the #1 Club Rank!
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {rankedList.map((entry, idx) => {
              const tier = getRankTierBadge(entry.rating || 1000, entry.wins || 0);
              const isMe =
                currentUsername &&
                entry.username.toLowerCase() === currentUsername.toLowerCase();
              const winRate =
                entry.gamesPlayed > 0
                  ? Math.round((entry.wins / entry.gamesPlayed) * 100)
                  : 0;

              return (
                <div
                  key={entry.username}
                  className={`p-3.5 rounded-2xl border flex items-center justify-between ${
                    isMe
                      ? 'bg-gradient-to-r from-emerald-950/90 to-amber-950/40 border-amber-400/70'
                      : 'bg-stone-900/80 border-stone-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 text-center font-black text-sm text-amber-300">
                      {idx === 0 ? '👑' : `#${idx + 1}`}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-sm text-white">{entry.username}</span>
                        {isMe && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-400 text-stone-950 font-black">
                            YOU
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span
                          className={`text-[9px] font-black px-2 py-0.5 rounded-full border ${tier.badgeClass}`}
                        >
                          {tier.icon} {tier.title}
                        </span>
                        <span className="text-[10px] text-stone-400">
                          {entry.rating || 1000} pts
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-sm font-black text-amber-300 block">
                      {entry.wins || 0} {entry.wins === 1 ? 'Win' : 'Wins'} &bull;{' '}
                      {entry.mvpAwards || 0} MVP
                    </span>
                    <span className="text-[10px] text-emerald-300 font-semibold">
                      {entry.gamesPlayed || 0} played ({winRate}%)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// END MATCH CONFIRMATION MODAL
// ============================================================================

function EndMatchConfirmModal({ onConfirm, onCancel }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="max-w-sm w-full bg-stone-950 border border-rose-500/45 rounded-3xl p-5 text-white space-y-4 shadow-2xl text-center">
        <div className="w-12 h-12 rounded-full bg-rose-500/15 border border-rose-500/40 flex items-center justify-center mx-auto">
          <Trophy className="w-6 h-6 text-rose-400" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-black text-white">End Match Now?</h3>
          <p className="text-xs text-stone-300 leading-relaxed">
            This will finish the match immediately and display the current Main Score Sheet &amp;
            Winner Podium for all players.
          </p>
        </div>
        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-3 rounded-2xl bg-stone-900 hover:bg-stone-800 border border-stone-700 text-xs font-extrabold text-stone-200"
          >
            Keep Playing
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-xs font-black text-white shadow-lg"
          >
            End &amp; Show Scores
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN SCOREBOARD DRAWER (MID-GAME ROUND-BY-ROUND SCORES & KNOCKOUT PROGRESS)
// ============================================================================

function ScoreboardDrawer({ players, eliminationScore, onClose, onRequestEndMatch }) {
  const sortedPlayers = [...players].sort((a, b) => (a.totalScore || 0) - (b.totalScore || 0));

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 sm:p-4">
      <div className="max-w-lg w-full bg-stone-950 border border-amber-400/45 rounded-3xl p-5 text-white space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between sticky top-0 bg-stone-950 pb-2 border-b border-stone-800">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-300" />
            <h3 className="text-lg font-black text-amber-300">Main Score Sheet</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-stone-900 text-stone-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center justify-between text-xs text-stone-400">
          <span>Lowest score leads</span>
          <span>
            Elimination Limit: <strong className="text-rose-400">{eliminationScore} pts</strong>
          </span>
        </div>

        <div className="space-y-2.5">
          {sortedPlayers.map((p, idx) => {
            const total = p.totalScore || 0;
            const pct = Math.min(100, Math.round((total / eliminationScore) * 100));
            const rounds = Array.isArray(p.roundScores) ? p.roundScores : [];

            return (
              <div
                key={p.id}
                className={`p-3.5 rounded-2xl border space-y-2 ${
                  p.isEliminated && !p.isSpectator
                    ? 'bg-rose-950/35 border-rose-800/60 opacity-75'
                    : idx === 0
                    ? 'bg-gradient-to-r from-emerald-950/80 to-stone-900 border-emerald-400/50'
                    : 'bg-stone-900/80 border-stone-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-amber-300 w-5">
                      {idx === 0 ? '👑' : `#${idx + 1}`}
                    </span>
                    <span className="font-extrabold text-sm text-white">{p.name}</span>
                    {p.isSpectator && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 font-black">
                        VIEWING
                      </span>
                    )}
                    {p.isEliminated && !p.isSpectator && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-600 text-white font-black">
                        OUT
                      </span>
                    )}
                  </div>
                  <span className="text-base font-black text-emerald-300">{total} pts</span>
                </div>

                <div className="w-full h-1.5 rounded-full bg-stone-800 overflow-hidden">
                  <div
                    style={{ width: `${pct}%` }}
                    className={`h-full rounded-full transition-all ${
                      pct >= 85
                        ? 'bg-rose-500'
                        : pct >= 55
                        ? 'bg-amber-400'
                        : 'bg-emerald-400'
                    }`}
                  />
                </div>

                {rounds.length > 0 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pt-0.5">
                    {rounds.map((rPts, rIdx) => (
                      <span
                        key={rIdx}
                        className="px-2 py-0.5 rounded-md bg-stone-950 border border-stone-800 text-[10px] font-bold text-stone-300 whitespace-nowrap"
                      >
                        R{rIdx + 1}: <strong className="text-amber-300">+{rPts}</strong>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            onClick={onRequestEndMatch}
            className="py-3 px-4 rounded-2xl bg-rose-950/80 hover:bg-rose-900 border border-rose-500/45 text-rose-200 font-extrabold text-xs"
          >
            End Match
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-stone-950 font-black text-xs"
          >
            Back to Table
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// RULES MODAL
// ============================================================================

function RulesModal({ onClose }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="max-w-lg w-full bg-slate-950 border border-amber-400/35 rounded-3xl p-5 text-white space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between sticky top-0 bg-slate-950 pb-2 border-b border-slate-800">
          <h3 className="text-lg font-black text-amber-300 flex items-center gap-2">
            <BookOpen className="w-5 h-5" /> Calfreto Lounge Rules
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-slate-900 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <div className="bg-slate-900/70 p-3.5 rounded-2xl border border-slate-800">
            <p className="font-bold text-amber-300 mb-1">1. 108-Card Twin Pack &amp; Point Values</p>
            <p>
              Two standard 52-card decks plus 4 Printed Jokers (108 cards total). Printed Jokers and
              all 4 suits of the Chosen Wild Joker rank = <strong className="text-white">0 pts</strong>,
              Ace = <strong className="text-white">1 pt</strong>, 2&ndash;10 = face value, J/Q/K ={' '}
              <strong className="text-white">10 pts</strong>.
            </p>
          </div>

          <div className="bg-slate-900/70 p-3.5 rounded-2xl border border-slate-800">
            <p className="font-bold text-amber-300 mb-1">2. Chosen Wild Joker &amp; First Turn</p>
            <p>
              The Dealer deals the cards. The next player clockwise draws 1 card from the remaining
              deck—all cards of that exact rank across all suits become{' '}
              <strong className="text-white">0-point Wild Jokers</strong> for the round. The
              Wildcard picker starts the round!
            </p>
          </div>

          <div className="bg-slate-900/70 p-3.5 rounded-2xl border border-slate-800">
            <p className="font-bold text-amber-300 mb-1">3. Turn Sequence (Drop First, Draw Second)</p>
            <p>
              &bull; <strong className="text-white">Drop:</strong> Discard 1 card OR multiple cards
              of the <strong className="text-white">same rank</strong> regardless of suit.
              <br />
              &bull; <strong className="text-white">Collect:</strong> Draw 1 card from the Stock
              Pile OR pick <strong className="text-white">only 1 card</strong> from the cards
              dropped by the immediately preceding player.
            </p>
          </div>

          <div className="bg-slate-900/70 p-3.5 rounded-2xl border border-slate-800">
            <p className="font-bold text-amber-300 mb-1">4. Calling &ldquo;Calfreto!&rdquo;</p>
            <p>
              When your hand score is at or below the Call Limit (default{' '}
              <strong className="text-white">10 pts</strong>), tap{' '}
              <strong className="text-amber-300">CALL CALFRETO!</strong> at the start of your turn:
              <br />
              &bull; <strong className="text-emerald-400">Safe Call:</strong> If no one has fewer
              points than you, you score <strong className="text-white">0</strong> and everyone else
              adds their hand total.
              <br />
              &bull; <strong className="text-rose-400">Undercut Penalty:</strong> If any player has
              fewer points than you, you get{' '}
              <strong className="text-white">2&times; the highest score</strong> in the round, and
              any player with fewer points than you scores{' '}
              <strong className="text-emerald-400">0 pts</strong>!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// BOTTOM-SCREEN WALKIE-TALKIE HOLD-TO-TALK & CHRONOLOGICAL CHAT BOX
// ============================================================================

const QUICK_CHAT_CHIPS = ['🔥 Nice!', '😂 Haha', '👀 Watch out!', '👏 Well played'];

function TableChatAndVoiceBox({
  messages = [],
  onSendText,
  isRecordingVoice,
  onStartVoiceHold,
  onStopVoiceHold,
  soundEnabled = true,
  compact = false
}) {
  const [draftText, setDraftText] = useState('');
  const [isExpanded, setIsExpanded] = useState(!compact);
  const feedEndRef = useRef(null);

  useEffect(() => {
    if (isExpanded && feedEndRef.current) {
      feedEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages.length, isExpanded]);

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (!draftText.trim()) return;
    onSendText?.(draftText.trim());
    setDraftText('');
  };

  const playVoiceClip = (audioData) => {
    if (!audioData || !soundEnabled) return;
    try {
      const audio = new Audio(audioData);
      audio.play().catch(() => {});
    } catch {}
  };

  const latestMsg = messages[messages.length - 1];

  return (
    <div className="max-w-2xl mx-auto mt-2 bg-stone-950/90 border border-emerald-500/35 rounded-2xl p-2 text-white shadow-lg">
      {/* Compact Header / Latest Message Ticker */}
      <div className="flex items-center justify-between gap-2 pb-1.5">
        <button
          type="button"
          onClick={() => setIsExpanded((v) => !v)}
          className="flex items-center gap-1.5 text-[11px] font-black text-emerald-300 truncate"
        >
          <MessageSquare className="w-3.5 h-3.5 flex-shrink-0" />
          <span>Table Chat ({messages.length})</span>
          {!isExpanded && latestMsg && (
            <span className="text-stone-300 font-normal truncate max-w-[170px] sm:max-w-xs">
              &bull; {latestMsg.senderName}:{' '}
              {latestMsg.type === 'voice'
                ? `🎙️ Voice (${latestMsg.durationSec || 1}s)`
                : latestMsg.text}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setIsExpanded((v) => !v)}
          className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-stone-900 border border-stone-700 text-stone-300"
        >
          {isExpanded ? 'Hide' : 'Open'}
        </button>
      </div>

      {/* Expandable Chronological Message & Voice Note Feed */}
      {isExpanded && (
        <div className="mb-2 space-y-1.5">
          <div className="max-h-28 overflow-y-auto space-y-1 pr-1 bg-black/40 rounded-xl p-2 border border-stone-800/80">
            {messages.length === 0 ? (
              <p className="text-[11px] text-stone-500 text-center py-2">
                Hold the mic to talk or send a quick message...
              </p>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2 text-[11px] bg-stone-900/90 border border-stone-800 rounded-lg px-2.5 py-1"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-black text-amber-300 flex-shrink-0">
                      {m.senderName}:
                    </span>
                    {m.type === 'voice' ? (
                      <button
                        type="button"
                        onClick={() => playVoiceClip(m.audioData)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 font-extrabold text-[10px]"
                      >
                        <Volume2 className="w-3 h-3" /> Play Voice ({m.durationSec || 1}s)
                      </button>
                    ) : (
                      <span className="text-stone-100 break-words">{m.text}</span>
                    )}
                  </div>
                  <span className="text-[9px] text-stone-500 flex-shrink-0">
                    {formatMessageTime(m.createdAt)}
                  </span>
                </div>
              ))
            )}
            <div ref={feedEndRef} />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {QUICK_CHAT_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => onSendText?.(chip)}
                className="flex-shrink-0 px-2.5 py-1 rounded-full bg-stone-900 hover:bg-stone-800 border border-stone-700 text-[10px] font-bold text-stone-200 active:scale-95 transition"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Always-Accessible Input + Hold-to-Talk Walkie-Talkie Button */}
      <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onStartVoiceHold?.();
          }}
          onPointerUp={(e) => {
            e.preventDefault();
            onStopVoiceHold?.();
          }}
          onPointerLeave={() => {
            if (isRecordingVoice) onStopVoiceHold?.();
          }}
          onPointerCancel={() => {
            if (isRecordingVoice) onStopVoiceHold?.();
          }}
          className={`px-3 py-2 rounded-xl font-black text-[11px] flex items-center gap-1.5 select-none touch-none transition flex-shrink-0 ${
            isRecordingVoice
              ? 'bg-rose-500 text-white animate-pulse shadow-[0_0_15px_rgba(244,63,94,0.6)]'
              : 'bg-emerald-400 hover:bg-emerald-300 text-stone-950 shadow'
          }`}
        >
          {isRecordingVoice ? (
            <>
              <Square className="w-3.5 h-3.5 fill-current" /> Recording...
            </>
          ) : (
            <>
              <Mic className="w-3.5 h-3.5" /> Hold Talk
            </>
          )}
        </button>

        <input
          type="text"
          value={draftText}
          onChange={(e) => setDraftText(e.target.value)}
          placeholder="Message table..."
          className="flex-1 min-w-0 bg-stone-900 border border-stone-700 rounded-xl px-3 py-2 text-xs text-white placeholder-stone-500 focus:outline-none focus:border-emerald-400"
        />

        <button
          type="submit"
          disabled={!draftText.trim()}
          className="p-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 disabled:opacity-40 transition flex-shrink-0"
          aria-label="Send message"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}