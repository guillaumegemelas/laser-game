import * as THREE from 'three';
import { RoomEnvironment } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/geometries/RoundedBoxGeometry.js';

/* ==========================================================================
   Configuration & Levels (Scalable Vertical Slice — 3 Progressive Levels)
   ========================================================================== */
const GRID_SIZE = 6;
const TILE_SIZE = 1.15;
const BEAM_Y = 0.54;
const MAX_BOUNCES = 44;
const BOARD_EXTENT = (GRID_SIZE * TILE_SIZE) / 2 + 1.1;
const ROOM_B_OFFSET_X = 16;

/* ==========================================================================
   Worlds Progression (4 Worlds) & localStorage Persistence
   ========================================================================== */
const DEBUG_UNLOCK_ALL = true;
const WORLD_STORAGE_KEY = 'sanctuaire_unlocked_worlds';
const COMPLETED_LEVELS_STORAGE_KEY = 'sanctuaire_completed_levels';
const ONBOARDING_SEEN_KEY = 'sanctuaire_onboarding_seen';

function loadUnlockedWorlds() {
  try {
    const raw = window.localStorage.getItem(WORLD_STORAGE_KEY);
    const parsed = raw ? parseInt(raw, 10) : 1;
    return Number.isFinite(parsed) && parsed >= 1 ? Math.min(parsed, 4) : 1;
  } catch {
    return 1;
  }
}

function saveUnlockedWorlds(count) {
  try {
    window.localStorage.setItem(WORLD_STORAGE_KEY, String(Math.max(1, Math.min(count, 4))));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

function loadCompletedLevels() {
  try {
    const raw = window.localStorage.getItem(COMPLETED_LEVELS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((k) => typeof k === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function saveCompletedLevels(set) {
  try {
    window.localStorage.setItem(COMPLETED_LEVELS_STORAGE_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

let unlockedWorlds = loadUnlockedWorlds();
let completedLevels = loadCompletedLevels();
let currentWorldIndex = 0;

function isWorldUnlocked(worldIdx) {
  return DEBUG_UNLOCK_ALL || worldIdx < unlockedWorlds;
}

function isLevelCompleted(worldIdx, levelIdx) {
  return completedLevels.has(`${worldIdx}-${levelIdx}`);
}

function isLevelUnlocked(worldIdx, levelIdx) {
  if (DEBUG_UNLOCK_ALL) return true;
  if (!isWorldUnlocked(worldIdx)) return false;
  return levelIdx === 0 || isLevelCompleted(worldIdx, levelIdx - 1);
}

function markLevelCompleted(worldIdx, levelIdx) {
  const key = `${worldIdx}-${levelIdx}`;
  if (!completedLevels.has(key)) {
    completedLevels.add(key);
    saveCompletedLevels(completedLevels);
  }
  const world = WORLDS[worldIdx];
  if (world && levelIdx === world.levels.length - 1 && worldIdx + 1 < WORLDS.length) {
    if (worldIdx + 2 > unlockedWorlds) {
      unlockedWorlds = worldIdx + 2;
      saveUnlockedWorlds(unlockedWorlds);
    }
  }
}

const WORLDS = [
  {
    id: 'sanctuaire',
    name: 'Monde 1 · Le Sanctuaire',
    shortName: 'M1',
    theme: {
      skyStops: ['#0d0d24', '#1b1b3d', '#362749', '#633c54', '#a36159'],
      haloColor: 'rgba(225, 148, 128, 0.16)',
      fogHex: 0x32253e,
      sunHex: 0xffb074,
      sunIntensity: 4.15,
      hemiSkyHex: 0x7c70a8,
      hemiGroundHex: 0x4c2d24,
      hemiIntensity: 0.52,
      envIntensity: 0.25,
      hasBraziers: false,
      floatYOffset: 0,
      floatRadialScale: 1.0,
    },
    levels: [
      {
        "name": "Éveil du Miroir",
        "hint": "Touchez le miroir pour diriger le faisceau vers le lotus",
        "par": 2,
        "emitter": {
          "col": 0,
          "row": 2,
          "dirX": 1,
          "dirZ": 0
        },
        "lotus": {
          "col": 4,
          "row": 4
        },
        "mirrors": [
          {
            "col": 4,
            "row": 2,
            "initialStep": 0
          }
        ],
        "obstacles": []
      },
      {
        "name": "Double Résonance",
        "hint": "Enchaînez deux réflexions pour éveiller le sanctuaire",
        "par": 4,
        "emitter": {
          "col": 0,
          "row": 1,
          "dirX": 1,
          "dirZ": 0
        },
        "lotus": {
          "col": 1,
          "row": 4
        },
        "mirrors": [
          {
            "col": 4,
            "row": 1,
            "initialStep": 0
          },
          {
            "col": 4,
            "row": 4,
            "initialStep": 1
          }
        ],
        "obstacles": [
          {
            "col": 2,
            "row": 3,
            "height": 1.25,
            "type": "pillar"
          }
        ]
      },
      {
        "name": "Le Pilier Ancien",
        "hint": "Contournez les piliers de pierre par le sud pour atteindre le lotus",
        "par": 9,
        "emitter": { "col": 0, "row": 2, "dirX": 1, "dirZ": 0 },
        "lotus": { "col": 5, "row": 2 },
        "mirrors": [
          { "col": 1, "row": 2, "initialStep": 0 },
          { "col": 1, "row": 4, "initialStep": 2 },
          { "col": 5, "row": 4, "initialStep": 1 }
        ],
        "obstacles": [
          { "col": 2, "row": 2, "height": 1.55, "type": "pillar" },
          { "col": 3, "row": 3, "height": 1.1, "type": "pillar" }
        ]
      },
      {
        "name": "La Stèle Sacrée",
        "hint": "Passez par le nord pour illuminer votre premier cristal de quartz",
        "par": 9,
        "emitter": { "col": 0, "row": 4, "dirX": 1, "dirZ": 0 },
        "lotus": { "col": 5, "row": 4 },
        "quartzes": [
          { "col": 3, "row": 1 }
        ],
        "mirrors": [
          { "col": 2, "row": 4, "initialStep": 1 },
          { "col": 2, "row": 1, "initialStep": 3 },
          { "col": 5, "row": 1, "initialStep": 0 }
        ],
        "obstacles": [
          { "col": 3, "row": 4, "height": 1.45, "type": "stele" },
          { "col": 4, "row": 3, "height": 1.2, "type": "stele" },
          { "col": 1, "row": 2, "height": 1.1, "type": "pillar" }
        ]
      },
      {
        "name": "Zigzag de Jade",
        "hint": "Allumez le quartz en zigzagant entre les stèles et ignorez le miroir leurre",
        "par": 10,
        "emitter": { "col": 0, "row": 0, "dirX": 1, "dirZ": 0 },
        "lotus": { "col": 4, "row": 5 },
        "quartzes": [
          { "col": 2, "row": 2 }
        ],
        "mirrors": [
          { "col": 4, "row": 0, "initialStep": 0 },
          { "col": 4, "row": 2, "initialStep": 1 },
          { "col": 1, "row": 2, "initialStep": 0 },
          { "col": 1, "row": 5, "initialStep": 2 },
          { "col": 0, "row": 4, "initialStep": 1 }
        ],
        "obstacles": [
          { "col": 4, "row": 4, "height": 1.4, "type": "stele" },
          { "col": 2, "row": 1, "height": 1.25, "type": "stele" },
          { "col": 3, "row": 3, "height": 1.15, "type": "pillar" }
        ]
      },
      {
        "name": "Galerie des Colonnes",
        "hint": "Illuminez le quartz au nord avant de contourner la colonnade centrale",
        "par": 9,
        "emitter": { "col": 0, "row": 5, "dirX": 0, "dirZ": -1 },
        "lotus": { "col": 5, "row": 4 },
        "quartzes": [
          { "col": 1, "row": 1 }
        ],
        "mirrors": [
          { "col": 0, "row": 1, "initialStep": 3 },
          { "col": 3, "row": 1, "initialStep": 0 },
          { "col": 3, "row": 4, "initialStep": 2 },
          { "col": 5, "row": 1, "initialStep": 1 }
        ],
        "obstacles": [
          { "col": 1, "row": 4, "height": 1.45, "type": "pillar" },
          { "col": 2, "row": 3, "height": 1.35, "type": "stele" },
          { "col": 4, "row": 2, "height": 1.25, "type": "pillar" }
        ]
      },
      {
        "name": "Le Cloître de Grès",
        "hint": "Traversez les deux quartz en contournant le cloître central",
        "par": 11,
        "emitter": { "col": 5, "row": 5, "dirX": -1, "dirZ": 0 },
        "lotus": { "col": 2, "row": 0 },
        "quartzes": [
          { "col": 3, "row": 5 },
          { "col": 1, "row": 3 }
        ],
        "mirrors": [
          { "col": 1, "row": 5, "initialStep": 2 },
          { "col": 1, "row": 2, "initialStep": 3 },
          { "col": 4, "row": 2, "initialStep": 1 },
          { "col": 4, "row": 0, "initialStep": 0 },
          { "col": 5, "row": 2, "initialStep": 1 }
        ],
        "obstacles": [
          { "col": 3, "row": 4, "height": 1.4, "type": "stele" },
          { "col": 2, "row": 3, "height": 1.35, "type": "pillar" },
          { "col": 0, "row": 1, "height": 1.25, "type": "pillar" },
          { "col": 3, "row": 1, "height": 1.45, "type": "stele" }
        ]
      },
      {
        "name": "La Spirale Brisée",
        "hint": "Allumez les deux quartz sur le pourtour sans tomber dans le leurre",
        "par": 13,
        "emitter": { "col": 0, "row": 5, "dirX": 0, "dirZ": -1 },
        "lotus": { "col": 4, "row": 2 },
        "quartzes": [
          { "col": 2, "row": 0 },
          { "col": 5, "row": 3 }
        ],
        "mirrors": [
          { "col": 0, "row": 0, "initialStep": 3 },
          { "col": 5, "row": 0, "initialStep": 0 },
          { "col": 5, "row": 5, "initialStep": 1 },
          { "col": 2, "row": 5, "initialStep": 2 },
          { "col": 2, "row": 2, "initialStep": 3 },
          { "col": 3, "row": 1, "initialStep": 2 }
        ],
        "obstacles": [
          { "col": 1, "row": 5, "height": 1.35, "type": "stele" },
          { "col": 4, "row": 1, "height": 1.45, "type": "stele" },
          { "col": 1, "row": 3, "height": 1.3, "type": "stele" },
          { "col": 3, "row": 4, "height": 1.15, "type": "pillar" }
        ]
      },
      {
        "name": "L'Échiquier de Pierre",
        "hint": "Franchissez les deux quartz à travers le dédale de stèles",
        "par": 13,
        "emitter": { "col": 5, "row": 0, "dirX": -1, "dirZ": 0 },
        "lotus": { "col": 5, "row": 2 },
        "quartzes": [
          { "col": 3, "row": 0 },
          { "col": 1, "row": 2 }
        ],
        "mirrors": [
          { "col": 1, "row": 0, "initialStep": 3 },
          { "col": 1, "row": 3, "initialStep": 2 },
          { "col": 3, "row": 3, "initialStep": 0 },
          { "col": 3, "row": 5, "initialStep": 2 },
          { "col": 5, "row": 5, "initialStep": 1 },
          { "col": 1, "row": 5, "initialStep": 1 }
        ],
        "obstacles": [
          { "col": 5, "row": 1, "height": 1.35, "type": "stele" },
          { "col": 4, "row": 2, "height": 1.45, "type": "stele" },
          { "col": 2, "row": 1, "height": 1.3, "type": "pillar" },
          { "col": 2, "row": 4, "height": 1.35, "type": "stele" },
          { "col": 4, "row": 4, "height": 1.2, "type": "pillar" }
        ]
      },
      {
        "name": "Les Chambres Jumelles",
        "hint": "Appuyez-vous sur le miroir fixe en Salle 1 puis alignez la paire couplée en Salle 2",
        "par": 9,
        "rooms": [
          {
            "emitter": { "col": 0, "row": 1, "dirX": 1, "dirZ": 0 },
            "portalOut": { "col": 5, "row": 4, "type": "portalOut" },
            "quartzes": [
              { "col": 3, "row": 2 }
            ],
            "mirrors": [
              { "col": 3, "row": 1, "initialStep": 2, "fixed": true },
              { "col": 3, "row": 4, "initialStep": 2 },
              { "col": 1, "row": 4, "initialStep": 1 }
            ],
            "obstacles": [
              { "col": 4, "row": 1, "height": 1.45, "type": "stele" },
              { "col": 2, "row": 3, "height": 1.3, "type": "pillar" },
              { "col": 4, "row": 3, "height": 1.25, "type": "pillar" }
            ]
          },
          {
            "portalIn": { "col": 0, "row": 4, "dirX": 1, "dirZ": 0, "type": "portalIn" },
            "lotus": { "col": 5, "row": 4 },
            "mirrors": [
              { "col": 2, "row": 4, "initialStep": 1, "coupleId": "A" },
              { "col": 2, "row": 1, "initialStep": 3, "coupleId": "A" },
              { "col": 5, "row": 1, "initialStep": 0 }
            ],
            "obstacles": [
              { "col": 3, "row": 4, "height": 1.5, "type": "stele" },
              { "col": 4, "row": 2, "height": 1.35, "type": "pillar" },
              { "col": 1, "row": 2, "height": 1.2, "type": "pillar" }
            ]
          }
        ]
      },
      {
        "name": "Cour des Anciens",
        "hint": "Utilisez le miroir fixe au nord-ouest et la paire couplée au sud",
        "par": 9,
        "emitter": { "col": 3, "row": 0, "dirX": 0, "dirZ": 1 },
        "lotus": { "col": 3, "row": 3 },
        "quartzes": [
          { "col": 0, "row": 3 },
          { "col": 3, "row": 5 }
        ],
        "mirrors": [
          { "col": 3, "row": 1, "initialStep": 1 },
          { "col": 0, "row": 1, "initialStep": 1, "fixed": true },
          { "col": 0, "row": 5, "initialStep": 2, "coupleId": "A" },
          { "col": 5, "row": 5, "initialStep": 1, "coupleId": "A" },
          { "col": 5, "row": 3, "initialStep": 0 },
          { "col": 1, "row": 3, "initialStep": 0 }
        ],
        "obstacles": [
          { "col": 3, "row": 2, "height": 1.5, "type": "stele" },
          { "col": 2, "row": 3, "height": 1.35, "type": "pillar" },
          { "col": 4, "row": 2, "height": 1.3, "type": "pillar" },
          { "col": 2, "row": 4, "height": 1.25, "type": "stele" }
        ]
      },
      {
        "name": "Labyrinthe Doré",
        "hint": "Synchronisez la paire couplée au sud vers le miroir fixe du nord",
        "par": 9,
        "emitter": { "col": 0, "row": 3, "dirX": 1, "dirZ": 0 },
        "lotus": { "col": 2, "row": 1 },
        "quartzes": [
          { "col": 4, "row": 3 }
        ],
        "mirrors": [
          { "col": 1, "row": 3, "initialStep": 0 },
          { "col": 1, "row": 5, "initialStep": 2, "coupleId": "A" },
          { "col": 4, "row": 5, "initialStep": 1, "coupleId": "A" },
          { "col": 4, "row": 0, "initialStep": 2, "fixed": true },
          { "col": 2, "row": 0, "initialStep": 3 },
          { "col": 5, "row": 2, "initialStep": 3 }
        ],
        "obstacles": [
          { "col": 2, "row": 3, "height": 1.45, "type": "stele" },
          { "col": 3, "row": 2, "height": 1.4, "type": "pillar" },
          { "col": 1, "row": 1, "height": 1.35, "type": "stele" }
        ]
      },
      {
        "name": "Les Quatre Gardiens",
        "hint": "La paire couplée du nord ouvre le chemin vers les deux quartz",
        "par": 11,
        "emitter": { "col": 5, "row": 4, "dirX": 0, "dirZ": -1 },
        "lotus": { "col": 2, "row": 2 },
        "quartzes": [
          { "col": 3, "row": 0 },
          { "col": 1, "row": 2 }
        ],
        "mirrors": [
          { "col": 5, "row": 0, "initialStep": 0, "coupleId": "A" },
          { "col": 1, "row": 0, "initialStep": 3, "coupleId": "A" },
          { "col": 1, "row": 4, "initialStep": 2 },
          { "col": 3, "row": 4, "initialStep": 1 },
          { "col": 3, "row": 2, "initialStep": 0 },
          { "col": 0, "row": 2, "initialStep": 1 }
        ],
        "obstacles": [
          { "col": 4, "row": 2, "height": 1.45, "type": "pillar" },
          { "col": 2, "row": 1, "height": 1.4, "type": "stele" },
          { "col": 2, "row": 3, "height": 1.4, "type": "stele" },
          { "col": 4, "row": 4, "height": 1.3, "type": "pillar" }
        ]
      },
      {
        "name": "Dédale du Crépuscule",
        "hint": "Composez avec le miroir fixe d'angle et la paire couplée pour allumer les quartz",
        "par": 9,
        "emitter": { "col": 5, "row": 2, "dirX": -1, "dirZ": 0 },
        "lotus": { "col": 4, "row": 4 },
        "quartzes": [
          { "col": 0, "row": 2 },
          { "col": 2, "row": 5 }
        ],
        "mirrors": [
          { "col": 3, "row": 2, "initialStep": 2, "coupleId": "A" },
          { "col": 3, "row": 0, "initialStep": 0 },
          { "col": 0, "row": 0, "initialStep": 1, "fixed": true },
          { "col": 0, "row": 5, "initialStep": 2, "coupleId": "A" },
          { "col": 4, "row": 5, "initialStep": 1 },
          { "col": 1, "row": 3, "initialStep": 0 },
          { "col": 4, "row": 1, "initialStep": 2 }
        ],
        "obstacles": [
          { "col": 4, "row": 3, "height": 1.5, "type": "stele" },
          { "col": 2, "row": 2, "height": 1.4, "type": "pillar" },
          { "col": 2, "row": 4, "height": 1.35, "type": "stele" },
          { "col": 5, "row": 4, "height": 1.25, "type": "pillar" }
        ]
      },
      {
        "name": "Le Passage du Quartz",
        "hint": "Illuminez les quartz via la paire couplée en Salle 1 puis franchissez le relais",
        "par": 11,
        "rooms": [
          {
            "emitter": { "col": 0, "row": 0, "dirX": 1, "dirZ": 0 },
            "portalOut": { "col": 5, "row": 2, "type": "portalOut" },
            "quartzes": [
              { "col": 2, "row": 0 },
              { "col": 4, "row": 3 }
            ],
            "mirrors": [
              { "col": 4, "row": 0, "initialStep": 2, "fixed": true },
              { "col": 4, "row": 5, "initialStep": 1, "coupleId": "A" },
              { "col": 1, "row": 5, "initialStep": 2, "coupleId": "A" },
              { "col": 1, "row": 2, "initialStep": 3 }
            ],
            "obstacles": [
              { "col": 2, "row": 1, "height": 1.45, "type": "stele" },
              { "col": 3, "row": 4, "height": 1.35, "type": "pillar" },
              { "col": 5, "row": 4, "height": 1.3, "type": "pillar" },
              { "col": 0, "row": 3, "height": 1.4, "type": "stele" }
            ]
          },
          {
            "portalIn": { "col": 0, "row": 2, "dirX": 1, "dirZ": 0, "type": "portalIn" },
            "lotus": { "col": 2, "row": 1 },
            "mirrors": [
              { "col": 3, "row": 2, "initialStep": 0, "coupleId": "A" },
              { "col": 3, "row": 5, "initialStep": 2, "coupleId": "A" },
              { "col": 5, "row": 5, "initialStep": 3, "fixed": true },
              { "col": 5, "row": 1, "initialStep": 0 }
            ],
            "obstacles": [
              { "col": 4, "row": 2, "height": 1.45, "type": "stele" },
              { "col": 4, "row": 3, "height": 1.35, "type": "pillar" },
              { "col": 1, "row": 4, "height": 1.25, "type": "pillar" },
              { "col": 2, "row": 3, "height": 1.4, "type": "stele" }
            ]
          }
        ]
      },
      {
        "name": "Le Parvis d'Ocre",
        "hint": "Paire couplée au nord et miroir fixe au sud-est pour allumer les deux quartz",
        "par": 9,
        "emitter": { "col": 0, "row": 5, "dirX": 0, "dirZ": -1 },
        "lotus": { "col": 5, "row": 2 },
        "quartzes": [
          { "col": 2, "row": 1 },
          { "col": 4, "row": 3 }
        ],
        "mirrors": [
          { "col": 0, "row": 1, "initialStep": 3, "coupleId": "A" },
          { "col": 4, "row": 1, "initialStep": 0, "coupleId": "A" },
          { "col": 4, "row": 4, "initialStep": 3, "fixed": true },
          { "col": 2, "row": 4, "initialStep": 2 },
          { "col": 2, "row": 2, "initialStep": 3 }
        ],
        "obstacles": [
          { "col": 1, "row": 3, "height": 1.4, "type": "stele" },
          { "col": 3, "row": 3, "height": 1.45, "type": "pillar" },
          { "col": 5, "row": 4, "height": 1.3, "type": "pillar" }
        ]
      },
      {
        "name": "Prisme des Colonnes",
        "hint": "Divisez le faisceau dans le prisme pour éveiller les deux lotus et le quartz",
        "par": 11,
        "emitter": { "col": 0, "row": 5, "dirX": 0, "dirZ": -1 },
        "lotuses": [
          { "col": 5, "row": 2 },
          { "col": 5, "row": 3 }
        ],
        "splitters": [
          { "col": 2, "row": 2 }
        ],
        "quartzes": [
          { "col": 3, "row": 0 }
        ],
        "mirrors": [
          { "col": 0, "row": 2, "initialStep": 3 },
          { "col": 2, "row": 0, "initialStep": 3, "coupleId": "A" },
          { "col": 5, "row": 0, "initialStep": 0, "coupleId": "A" },
          { "col": 2, "row": 5, "initialStep": 2 },
          { "col": 4, "row": 5, "initialStep": 3, "fixed": true },
          { "col": 4, "row": 3, "initialStep": 3 }
        ],
        "obstacles": [
          { "col": 3, "row": 2, "height": 1.45, "type": "stele" },
          { "col": 1, "row": 4, "height": 1.35, "type": "pillar" },
          { "col": 3, "row": 4, "height": 1.35, "type": "pillar" }
        ]
      },
      {
        "name": "Détour du Midi",
        "hint": "Paire couplée au sud et miroir fixe à l'ouest pour atteindre le lotus",
        "par": 9,
        "emitter": { "col": 5, "row": 1, "dirX": 0, "dirZ": 1 },
        "lotus": { "col": 1, "row": 1 },
        "quartzes": [
          { "col": 5, "row": 3 },
          { "col": 3, "row": 5 }
        ],
        "mirrors": [
          { "col": 5, "row": 5, "initialStep": 1, "coupleId": "A" },
          { "col": 2, "row": 5, "initialStep": 2, "coupleId": "A" },
          { "col": 2, "row": 2, "initialStep": 0 },
          { "col": 0, "row": 2, "initialStep": 0, "fixed": true },
          { "col": 0, "row": 1, "initialStep": 3 }
        ],
        "obstacles": [
          { "col": 3, "row": 1, "height": 1.5, "type": "stele" },
          { "col": 4, "row": 3, "height": 1.35, "type": "pillar" },
          { "col": 1, "row": 4, "height": 1.3, "type": "stele" }
        ]
      },
      {
        "name": "Sanctuaire Intérieur",
        "hint": "Alignez la paire couplée et le miroir fixe pour traverser les deux quartz",
        "par": 9,
        "emitter": { "col": 0, "row": 3, "dirX": 1, "dirZ": 0 },
        "lotus": { "col": 3, "row": 3 },
        "quartzes": [
          { "col": 3, "row": 0 },
          { "col": 5, "row": 2 }
        ],
        "mirrors": [
          { "col": 1, "row": 3, "initialStep": 1, "coupleId": "A" },
          { "col": 1, "row": 0, "initialStep": 3 },
          { "col": 5, "row": 0, "initialStep": 0, "coupleId": "A" },
          { "col": 5, "row": 5, "initialStep": 3, "fixed": true },
          { "col": 3, "row": 5, "initialStep": 2 }
        ],
        "obstacles": [
          { "col": 2, "row": 3, "height": 1.5, "type": "stele" },
          { "col": 3, "row": 2, "height": 1.4, "type": "pillar" },
          { "col": 4, "row": 3, "height": 1.35, "type": "stele" }
        ]
      },
      {
        "name": "Le Pont de Lumière",
        "hint": "Traversez le quartz et les miroirs couplés dans les deux salles",
        "par": 11,
        "rooms": [
          {
            "emitter": { "col": 0, "row": 5, "dirX": 0, "dirZ": -1 },
            "portalOut": { "col": 5, "row": 3, "type": "portalOut" },
            "quartzes": [
              { "col": 1, "row": 0 }
            ],
            "mirrors": [
              { "col": 0, "row": 0, "initialStep": 3, "coupleId": "A" },
              { "col": 3, "row": 0, "initialStep": 0, "coupleId": "A" },
              { "col": 3, "row": 3, "initialStep": 0, "fixed": true },
              { "col": 5, "row": 0, "initialStep": 2 }
            ],
            "obstacles": [
              { "col": 1, "row": 3, "height": 1.45, "type": "stele" },
              { "col": 2, "row": 2, "height": 1.35, "type": "pillar" },
              { "col": 4, "row": 1, "height": 1.3, "type": "pillar" },
              { "col": 2, "row": 5, "height": 1.4, "type": "stele" }
            ]
          },
          {
            "portalIn": { "col": 0, "row": 3, "dirX": 1, "dirZ": 0, "type": "portalIn" },
            "lotus": { "col": 2, "row": 2 },
            "quartzes": [
              { "col": 4, "row": 2 }
            ],
            "mirrors": [
              { "col": 1, "row": 3, "initialStep": 1, "coupleId": "A" },
              { "col": 1, "row": 0, "initialStep": 3 },
              { "col": 4, "row": 0, "initialStep": 0, "coupleId": "A" },
              { "col": 4, "row": 5, "initialStep": 3, "fixed": true },
              { "col": 2, "row": 5, "initialStep": 2 }
            ],
            "obstacles": [
              { "col": 0, "row": 1, "height": 1.45, "type": "stele" },
              { "col": 3, "row": 2, "height": 1.35, "type": "pillar" },
              { "col": 3, "row": 4, "height": 1.3, "type": "pillar" },
              { "col": 5, "row": 2, "height": 1.4, "type": "stele" }
            ]
          }
        ]
      },
      {
        "name": "L'Arche du Prisme",
        "hint": "Guidez la lumière jusqu'au prisme pour alimenter deux lotus opposés",
        "par": 11,
        "emitter": { "col": 0, "row": 0, "dirX": 1, "dirZ": 0 },
        "lotuses": [
          { "col": 5, "row": 5 },
          { "col": 3, "row": 1 }
        ],
        "splitters": [
          { "col": 4, "row": 3 }
        ],
        "quartzes": [
          { "col": 2, "row": 1 }
        ],
        "mirrors": [
          { "col": 2, "row": 0, "initialStep": 0, "coupleId": "A" },
          { "col": 2, "row": 2, "initialStep": 2 },
          { "col": 4, "row": 2, "initialStep": 0 },
          { "col": 5, "row": 3, "initialStep": 0, "coupleId": "A" },
          { "col": 1, "row": 3, "initialStep": 2 },
          { "col": 1, "row": 1, "initialStep": 1, "fixed": true }
        ],
        "obstacles": [
          { "col": 3, "row": 0, "height": 1.45, "type": "stele" },
          { "col": 0, "row": 2, "height": 1.4, "type": "pillar" },
          { "col": 3, "row": 4, "height": 1.35, "type": "pillar" }
        ]
      },
      {
        "name": "Reflets Croisés",
        "hint": "Croisez votre propre faisceau grâce à la paire couplée et aux deux quartz",
        "par": 9,
        "emitter": { "col": 0, "row": 2, "dirX": 1, "dirZ": 0 },
        "lotus": { "col": 4, "row": 1 },
        "quartzes": [
          { "col": 3, "row": 2 },
          { "col": 2, "row": 3 }
        ],
        "mirrors": [
          { "col": 5, "row": 2, "initialStep": 0, "coupleId": "A" },
          { "col": 5, "row": 5, "initialStep": 3, "fixed": true },
          { "col": 2, "row": 5, "initialStep": 2 },
          { "col": 2, "row": 0, "initialStep": 3, "coupleId": "A" },
          { "col": 4, "row": 0, "initialStep": 0 }
        ],
        "obstacles": [
          { "col": 3, "row": 1, "height": 1.45, "type": "stele" },
          { "col": 4, "row": 3, "height": 1.4, "type": "pillar" },
          { "col": 1, "row": 1, "height": 1.3, "type": "pillar" },
          { "col": 4, "row": 4, "height": 1.35, "type": "stele" }
        ]
      },
      {
        "name": "Les Trois Gardiens",
        "hint": "Un trio de quartz et une paire couplée veillent sur l'allée extérieure",
        "par": 11,
        "emitter": { "col": 5, "row": 5, "dirX": 0, "dirZ": -1 },
        "lotus": { "col": 1, "row": 2 },
        "quartzes": [
          { "col": 5, "row": 2 },
          { "col": 2, "row": 0 },
          { "col": 0, "row": 3 }
        ],
        "mirrors": [
          { "col": 5, "row": 0, "initialStep": 0, "coupleId": "A" },
          { "col": 0, "row": 0, "initialStep": 3 },
          { "col": 0, "row": 4, "initialStep": 2, "coupleId": "A" },
          { "col": 3, "row": 4, "initialStep": 1 },
          { "col": 3, "row": 2, "initialStep": 0 }
        ],
        "obstacles": [
          { "col": 4, "row": 2, "height": 1.5, "type": "stele" },
          { "col": 2, "row": 1, "height": 1.4, "type": "pillar" },
          { "col": 3, "row": 1, "height": 1.35, "type": "stele" }
        ]
      },
      {
        "name": "Le Cloître Caché",
        "hint": "Contournez les remparts grâce à la paire couplée du sud et au miroir fixe",
        "par": 9,
        "emitter": { "col": 0, "row": 0, "dirX": 0, "dirZ": 1 },
        "lotus": { "col": 3, "row": 1 },
        "quartzes": [
          { "col": 0, "row": 3 },
          { "col": 4, "row": 4 }
        ],
        "mirrors": [
          { "col": 0, "row": 5, "initialStep": 2, "coupleId": "A" },
          { "col": 4, "row": 5, "initialStep": 1, "coupleId": "A" },
          { "col": 4, "row": 3, "initialStep": 0 },
          { "col": 2, "row": 3, "initialStep": 0, "fixed": true },
          { "col": 2, "row": 1, "initialStep": 3 },
          { "col": 5, "row": 1, "initialStep": 0 }
        ],
        "obstacles": [
          { "col": 1, "row": 2, "height": 1.45, "type": "stele" },
          { "col": 3, "row": 2, "height": 1.4, "type": "pillar" },
          { "col": 3, "row": 4, "height": 1.35, "type": "pillar" },
          { "col": 4, "row": 0, "height": 1.4, "type": "stele" }
        ]
      },
      {
        "name": "Les Salles du Crépuscule",
        "hint": "Quartz opposés et paires couplées dans les deux salles pour réveiller le lotus",
        "par": 13,
        "rooms": [
          {
            "emitter": { "col": 5, "row": 5, "dirX": -1, "dirZ": 0 },
            "portalOut": { "col": 5, "row": 3, "type": "portalOut" },
            "quartzes": [
              { "col": 3, "row": 5 },
              { "col": 1, "row": 3 }
            ],
            "mirrors": [
              { "col": 1, "row": 5, "initialStep": 2, "coupleId": "A" },
              { "col": 1, "row": 1, "initialStep": 1, "fixed": true },
              { "col": 4, "row": 1, "initialStep": 0, "coupleId": "A" },
              { "col": 4, "row": 3, "initialStep": 2 },
              { "col": 3, "row": 2, "initialStep": 3 }
            ],
            "obstacles": [
              { "col": 3, "row": 3, "height": 1.5, "type": "stele" },
              { "col": 2, "row": 2, "height": 1.35, "type": "pillar" },
              { "col": 5, "row": 1, "height": 1.3, "type": "pillar" },
              { "col": 2, "row": 4, "height": 1.4, "type": "stele" }
            ]
          },
          {
            "portalIn": { "col": 0, "row": 3, "dirX": 1, "dirZ": 0, "type": "portalIn" },
            "lotus": { "col": 1, "row": 2 },
            "quartzes": [
              { "col": 5, "row": 2 }
            ],
            "mirrors": [
              { "col": 2, "row": 3, "initialStep": 0, "coupleId": "A" },
              { "col": 2, "row": 5, "initialStep": 0, "fixed": true },
              { "col": 5, "row": 5, "initialStep": 1 },
              { "col": 5, "row": 0, "initialStep": 0, "coupleId": "A" },
              { "col": 1, "row": 0, "initialStep": 3 }
            ],
            "obstacles": [
              { "col": 3, "row": 3, "height": 1.45, "type": "stele" },
              { "col": 3, "row": 1, "height": 1.35, "type": "pillar" },
              { "col": 4, "row": 4, "height": 1.3, "type": "pillar" },
              { "col": 0, "row": 1, "height": 1.4, "type": "stele" }
            ]
          }
        ]
      },
      {
        "name": "La Voie d'Or",
        "hint": "Reliez les deux quartz opposés en synchronisant les miroirs couplés",
        "par": 11,
        "emitter": { "col": 0, "row": 5, "dirX": 0, "dirZ": -1 },
        "lotus": { "col": 4, "row": 3 },
        "quartzes": [
          { "col": 2, "row": 0 },
          { "col": 3, "row": 4 }
        ],
        "mirrors": [
          { "col": 0, "row": 0, "initialStep": 3, "coupleId": "A" },
          { "col": 5, "row": 0, "initialStep": 0 },
          { "col": 5, "row": 4, "initialStep": 3, "fixed": true },
          { "col": 1, "row": 4, "initialStep": 2 },
          { "col": 1, "row": 2, "initialStep": 3, "coupleId": "A" },
          { "col": 4, "row": 2, "initialStep": 0 }
        ],
        "obstacles": [
          { "col": 1, "row": 1, "height": 1.45, "type": "stele" },
          { "col": 2, "row": 3, "height": 1.4, "type": "pillar" },
          { "col": 3, "row": 1, "height": 1.35, "type": "pillar" },
          { "col": 2, "row": 5, "height": 1.3, "type": "stele" }
        ]
      },
      {
        "name": "Spirale du Soir",
        "hint": "Enroulez la lumière par deux paires couplées à travers les quartz opposés",
        "par": 11,
        "emitter": { "col": 5, "row": 0, "dirX": -1, "dirZ": 0 },
        "lotus": { "col": 3, "row": 3 },
        "quartzes": [
          { "col": 2, "row": 0 },
          { "col": 3, "row": 5 }
        ],
        "mirrors": [
          { "col": 0, "row": 0, "initialStep": 3, "coupleId": "A" },
          { "col": 0, "row": 5, "initialStep": 2, "coupleId": "B" },
          { "col": 5, "row": 5, "initialStep": 1 },
          { "col": 5, "row": 2, "initialStep": 0, "coupleId": "B" },
          { "col": 2, "row": 2, "initialStep": 3, "coupleId": "A" },
          { "col": 2, "row": 3, "initialStep": 2 }
        ],
        "obstacles": [
          { "col": 3, "row": 1, "height": 1.5, "type": "stele" },
          { "col": 1, "row": 3, "height": 1.4, "type": "pillar" },
          { "col": 4, "row": 3, "height": 1.4, "type": "stele" },
          { "col": 3, "row": 4, "height": 1.35, "type": "pillar" }
        ]
      },
      {
        "name": "L'Autel du Prisme",
        "hint": "Divisez le faisceau au centre pour éveiller les 3 quartz et les 2 lotus",
        "par": 13,
        "emitter": { "col": 0, "row": 5, "dirX": 0, "dirZ": -1 },
        "lotuses": [
          { "col": 2, "row": 0 },
          { "col": 4, "row": 4 }
        ],
        "splitters": [
          { "col": 3, "row": 3 }
        ],
        "quartzes": [
          { "col": 1, "row": 1 },
          { "col": 5, "row": 1 },
          { "col": 2, "row": 5 }
        ],
        "mirrors": [
          { "col": 0, "row": 1, "initialStep": 3, "coupleId": "A" },
          { "col": 3, "row": 1, "initialStep": 0 },
          { "col": 5, "row": 3, "initialStep": 1 },
          { "col": 5, "row": 0, "initialStep": 0 },
          { "col": 1, "row": 3, "initialStep": 3, "coupleId": "A" },
          { "col": 1, "row": 5, "initialStep": 2 },
          { "col": 4, "row": 5, "initialStep": 3, "fixed": true }
        ],
        "obstacles": [
          { "col": 2, "row": 2, "height": 1.5, "type": "stele" },
          { "col": 4, "row": 2, "height": 1.4, "type": "pillar" },
          { "col": 0, "row": 0, "height": 1.35, "type": "pillar" }
        ]
      },
      {
        "name": "Antichambre du Totem",
        "hint": "Trois quartz et deux paires couplées gardent l'entrée de l'épreuve finale",
        "par": 11,
        "emitter": { "col": 0, "row": 2, "dirX": 1, "dirZ": 0 },
        "lotus": { "col": 4, "row": 3 },
        "quartzes": [
          { "col": 3, "row": 0 },
          { "col": 5, "row": 2 },
          { "col": 2, "row": 5 }
        ],
        "mirrors": [
          { "col": 1, "row": 2, "initialStep": 1, "coupleId": "A" },
          { "col": 1, "row": 0, "initialStep": 3, "coupleId": "B" },
          { "col": 5, "row": 0, "initialStep": 0 },
          { "col": 5, "row": 5, "initialStep": 1, "coupleId": "A" },
          { "col": 1, "row": 5, "initialStep": 2 },
          { "col": 1, "row": 3, "initialStep": 3, "coupleId": "B" }
        ],
        "obstacles": [
          { "col": 2, "row": 2, "height": 1.5, "type": "stele" },
          { "col": 3, "row": 2, "height": 1.45, "type": "pillar" },
          { "col": 4, "row": 1, "height": 1.4, "type": "stele" },
          { "col": 3, "row": 4, "height": 1.35, "type": "pillar" }
        ]
      },
      {
        "name": "L'Éveil du Totem",
        "hint": "Ultime épreuve du Sanctuaire : 3 quartz, miroirs couplés et double salle !",
        "par": 13,
        "rooms": [
          {
            "emitter": { "col": 0, "row": 0, "dirX": 1, "dirZ": 0 },
            "portalOut": { "col": 5, "row": 2, "type": "portalOut" },
            "quartzes": [
              { "col": 2, "row": 0 },
              { "col": 4, "row": 3 },
              { "col": 2, "row": 5 }
            ],
            "mirrors": [
              { "col": 4, "row": 0, "initialStep": 0, "coupleId": "A" },
              { "col": 4, "row": 5, "initialStep": 3, "fixed": true },
              { "col": 0, "row": 5, "initialStep": 2, "coupleId": "A" },
              { "col": 0, "row": 2, "initialStep": 3 },
              { "col": 2, "row": 3, "initialStep": 0 }
            ],
            "obstacles": [
              { "col": 1, "row": 1, "height": 1.45, "type": "stele" },
              { "col": 3, "row": 1, "height": 1.45, "type": "pillar" },
              { "col": 1, "row": 4, "height": 1.4, "type": "pillar" },
              { "col": 5, "row": 4, "height": 1.45, "type": "stele" }
            ]
          },
          {
            "portalIn": { "col": 0, "row": 2, "dirX": 1, "dirZ": 0, "type": "portalIn" },
            "lotus": { "col": 3, "row": 3 },
            "mirrors": [
              { "col": 2, "row": 2, "initialStep": 1, "coupleId": "A" },
              { "col": 2, "row": 0, "initialStep": 3, "coupleId": "B" },
              { "col": 5, "row": 0, "initialStep": 2, "fixed": true },
              { "col": 5, "row": 5, "initialStep": 1, "coupleId": "A" },
              { "col": 1, "row": 5, "initialStep": 2 },
              { "col": 1, "row": 3, "initialStep": 3, "coupleId": "B" }
            ],
            "obstacles": [
              { "col": 3, "row": 2, "height": 1.5, "type": "stele" },
              { "col": 4, "row": 2, "height": 1.45, "type": "pillar" },
              { "col": 3, "row": 4, "height": 1.4, "type": "stele" },
              { "col": 4, "row": 4, "height": 1.35, "type": "pillar" },
              { "col": 0, "row": 4, "height": 1.4, "type": "stele" }
            ]
          }
        ]
      }
    ],
  },
  {
    id: 'relais',
    name: 'Monde 2 · Les Relais',
    shortName: 'M2',
    theme: {
      skyStops: ['#040714', '#081024', '#0e1933', '#162442', '#20304f'],
      haloColor: 'rgba(95, 130, 195, 0.14)',
      fogHex: 0x0d162c,
      sunHex: 0x8aa8d8,
      sunIntensity: 1.55,
      hemiSkyHex: 0x28365e,
      hemiGroundHex: 0x1b141a,
      hemiIntensity: 0.44,
      envIntensity: 0.16,
      hasBraziers: true,
      floatYOffset: 0.32,
      floatRadialScale: 1.06,
    },
    levels: [
      {
        "name": "Les Portails d'Améthyste",
        "hint": "Le faisceau traverse le portail améthyste et ressort par son jumeau",
        "emitter": {
          "col": 0,
          "row": 1,
          "dirX": 1,
          "dirZ": 0
        },
        "lotus": {
          "col": 5,
          "row": 2
        },
        "mirrors": [
          {
            "col": 4,
            "row": 4,
            "initialStep": 1
          },
          {
            "col": 4,
            "row": 2,
            "initialStep": 3
          }
        ],
        "obstacles": [],
        "portals": [
          {
            "col": 3,
            "row": 1,
            "id": "A"
          },
          {
            "col": 1,
            "row": 4,
            "id": "A"
          }
        ]
      },
      {
        "name": "Saut de Lumière",
        "hint": "Passez par le portail pour franchir la stèle qui barre la route",
        "emitter": {
          "col": 0,
          "row": 3,
          "dirX": 1,
          "dirZ": 0
        },
        "lotus": {
          "col": 5,
          "row": 1
        },
        "mirrors": [
          {
            "col": 1,
            "row": 3,
            "initialStep": 1
          },
          {
            "col": 1,
            "row": 0,
            "initialStep": 0
          }
        ],
        "obstacles": [
          {
            "col": 2,
            "row": 3,
            "height": 1.45,
            "type": "stele"
          },
          {
            "col": 3,
            "row": 2,
            "height": 1.3,
            "type": "pillar"
          }
        ],
        "portals": [
          {
            "col": 4,
            "row": 0,
            "id": "A"
          },
          {
            "col": 2,
            "row": 1,
            "id": "A"
          }
        ]
      },
      {
        "name": "Le Passage Scellé",
        "hint": "Franchissez le mur de stèles grâce aux portails de téléportation",
        "emitter": {
          "col": 0,
          "row": 1,
          "dirX": 1,
          "dirZ": 0
        },
        "lotus": {
          "col": 4,
          "row": 5
        },
        "mirrors": [
          {
            "col": 2,
            "row": 1,
            "initialStep": 0
          },
          {
            "col": 2,
            "row": 4,
            "initialStep": 1
          },
          {
            "col": 4,
            "row": 1,
            "initialStep": 3
          }
        ],
        "obstacles": [
          {
            "col": 3,
            "row": 1,
            "height": 1.45,
            "type": "stele"
          },
          {
            "col": 3,
            "row": 2,
            "height": 1.35,
            "type": "pillar"
          },
          {
            "col": 3,
            "row": 4,
            "height": 1.4,
            "type": "stele"
          }
        ],
        "portals": [
          {
            "col": 0,
            "row": 4,
            "id": "A"
          },
          {
            "col": 5,
            "row": 1,
            "id": "A"
          }
        ]
      },
      {
        "name": "Écho Violet",
        "hint": "Plongez vers le sud dans le portail puis remontez vers le lotus",
        "emitter": {
          "col": 1,
          "row": 0,
          "dirX": 0,
          "dirZ": 1
        },
        "lotus": {
          "col": 4,
          "row": 0
        },
        "mirrors": [
          {
            "col": 1,
            "row": 4,
            "initialStep": 2
          },
          {
            "col": 5,
            "row": 2,
            "initialStep": 0
          },
          {
            "col": 5,
            "row": 5,
            "initialStep": 1
          },
          {
            "col": 4,
            "row": 5,
            "initialStep": 3
          }
        ],
        "obstacles": [
          {
            "col": 3,
            "row": 0,
            "height": 1.45,
            "type": "stele"
          },
          {
            "col": 2,
            "row": 3,
            "height": 1.35,
            "type": "pillar"
          }
        ],
        "portals": [
          {
            "col": 3,
            "row": 4,
            "id": "A"
          },
          {
            "col": 3,
            "row": 2,
            "id": "A"
          }
        ]
      },
      {
        "name": "Arche Jumelle",
        "hint": "Traversez le sanctuaire du sud au nord via les arches améthyste",
        "emitter": {
          "col": 5,
          "row": 5,
          "dirX": -1,
          "dirZ": 0
        },
        "lotus": {
          "col": 0,
          "row": 0
        },
        "mirrors": [
          {
            "col": 2,
            "row": 5,
            "initialStep": 2
          },
          {
            "col": 4,
            "row": 1,
            "initialStep": 0
          },
          {
            "col": 0,
            "row": 1,
            "initialStep": 2
          }
        ],
        "obstacles": [
          {
            "col": 1,
            "row": 4,
            "height": 1.4,
            "type": "stele"
          },
          {
            "col": 2,
            "row": 2,
            "height": 1.45,
            "type": "pillar"
          },
          {
            "col": 3,
            "row": 3,
            "height": 1.35,
            "type": "stele"
          }
        ],
        "portals": [
          {
            "col": 2,
            "row": 3,
            "id": "A"
          },
          {
            "col": 4,
            "row": 3,
            "id": "A"
          }
        ]
      },
      {
        "name": "Relais du Nord",
        "hint": "Envoyez le faisceau vers le nord avant de le téléporter à l’est",
        "emitter": {
          "col": 0,
          "row": 4,
          "dirX": 1,
          "dirZ": 0
        },
        "lotus": {
          "col": 1,
          "row": 1
        },
        "mirrors": [
          {
            "col": 2,
            "row": 4,
            "initialStep": 1
          },
          {
            "col": 2,
            "row": 1,
            "initialStep": 3
          },
          {
            "col": 5,
            "row": 4,
            "initialStep": 1
          },
          {
            "col": 3,
            "row": 4,
            "initialStep": 2
          }
        ],
        "obstacles": [
          {
            "col": 1,
            "row": 3,
            "height": 1.45,
            "type": "stele"
          },
          {
            "col": 3,
            "row": 2,
            "height": 1.35,
            "type": "pillar"
          }
        ],
        "portals": [
          {
            "col": 5,
            "row": 1,
            "id": "A"
          },
          {
            "col": 5,
            "row": 5,
            "id": "A"
          }
        ]
      },
      {
        "name": "Miroir de Faille",
        "hint": "Contournez la barrière centrale grâce au relais sud",
        "emitter": {
          "col": 0,
          "row": 0,
          "dirX": 0,
          "dirZ": 1
        },
        "lotus": {
          "col": 5,
          "row": 3
        },
        "mirrors": [
          {
            "col": 0,
            "row": 3,
            "initialStep": 2
          },
          {
            "col": 2,
            "row": 3,
            "initialStep": 0
          },
          {
            "col": 4,
            "row": 5,
            "initialStep": 1
          },
          {
            "col": 4,
            "row": 3,
            "initialStep": 3
          }
        ],
        "obstacles": [
          {
            "col": 1,
            "row": 0,
            "height": 1.35,
            "type": "stele"
          },
          {
            "col": 3,
            "row": 3,
            "height": 1.5,
            "type": "stele"
          },
          {
            "col": 3,
            "row": 2,
            "height": 1.35,
            "type": "pillar"
          },
          {
            "col": 1,
            "row": 1,
            "height": 1.25,
            "type": "pillar"
          }
        ],
        "portals": [
          {
            "col": 2,
            "row": 5,
            "id": "A"
          },
          {
            "col": 4,
            "row": 0,
            "id": "A"
          }
        ]
      },
      {
        "name": "Porte des Anciens",
        "hint": "Enchaînez miroirs et portail améthyste en évitant le leurre",
        "emitter": {
          "col": 5,
          "row": 0,
          "dirX": -1,
          "dirZ": 0
        },
        "lotus": {
          "col": 1,
          "row": 4
        },
        "mirrors": [
          {
            "col": 2,
            "row": 0,
            "initialStep": 3
          },
          {
            "col": 2,
            "row": 2,
            "initialStep": 2
          },
          {
            "col": 3,
            "row": 5,
            "initialStep": 1
          },
          {
            "col": 3,
            "row": 3,
            "initialStep": 0
          },
          {
            "col": 1,
            "row": 3,
            "initialStep": 3
          },
          {
            "col": 0,
            "row": 0,
            "initialStep": 1
          }
        ],
        "obstacles": [
          {
            "col": 2,
            "row": 4,
            "height": 1.45,
            "type": "stele"
          },
          {
            "col": 3,
            "row": 1,
            "height": 1.35,
            "type": "pillar"
          },
          {
            "col": 4,
            "row": 4,
            "height": 1.3,
            "type": "stele"
          }
        ],
        "portals": [
          {
            "col": 5,
            "row": 2,
            "id": "A"
          },
          {
            "col": 0,
            "row": 5,
            "id": "A"
          }
        ]
      },
      {
        "name": "Croisée Améthyste",
        "hint": "Faites repasser le faisceau de l’autre côté du sanctuaire",
        "emitter": {
          "col": 0,
          "row": 5,
          "dirX": 1,
          "dirZ": 0
        },
        "lotus": {
          "col": 2,
          "row": 1
        },
        "mirrors": [
          {
            "col": 4,
            "row": 5,
            "initialStep": 0
          },
          {
            "col": 4,
            "row": 2,
            "initialStep": 3
          },
          {
            "col": 0,
            "row": 0,
            "initialStep": 3
          },
          {
            "col": 0,
            "row": 1,
            "initialStep": 2
          },
          {
            "col": 5,
            "row": 3,
            "initialStep": 3
          }
        ],
        "obstacles": [
          {
            "col": 0,
            "row": 4,
            "height": 1.35,
            "type": "stele"
          },
          {
            "col": 3,
            "row": 1,
            "height": 1.45,
            "type": "stele"
          },
          {
            "col": 2,
            "row": 3,
            "height": 1.35,
            "type": "pillar"
          },
          {
            "col": 1,
            "row": 2,
            "height": 1.3,
            "type": "stele"
          }
        ],
        "portals": [
          {
            "col": 2,
            "row": 2,
            "id": "A"
          },
          {
            "col": 2,
            "row": 0,
            "id": "A"
          }
        ]
      },
      {
        "name": "Double Faille",
        "hint": "Combinez les portails améthyste et ambre pour atteindre le lotus",
        "emitter": {
          "col": 0,
          "row": 0,
          "dirX": 1,
          "dirZ": 0
        },
        "lotus": {
          "col": 4,
          "row": 4
        },
        "mirrors": [
          {
            "col": 2,
            "row": 0,
            "initialStep": 3
          },
          {
            "col": 0,
            "row": 5,
            "initialStep": 1
          },
          {
            "col": 5,
            "row": 1,
            "initialStep": 0
          },
          {
            "col": 5,
            "row": 4,
            "initialStep": 1
          },
          {
            "col": 4,
            "row": 0,
            "initialStep": 2
          }
        ],
        "obstacles": [
          {
            "col": 3,
            "row": 2,
            "height": 1.45,
            "type": "stele"
          },
          {
            "col": 3,
            "row": 4,
            "height": 1.35,
            "type": "pillar"
          },
          {
            "col": 1,
            "row": 3,
            "height": 1.3,
            "type": "stele"
          }
        ],
        "portals": [
          {
            "col": 2,
            "row": 2,
            "id": "A"
          },
          {
            "col": 0,
            "row": 3,
            "id": "A"
          },
          {
            "col": 2,
            "row": 5,
            "id": "B"
          },
          {
            "col": 3,
            "row": 1,
            "id": "B"
          }
        ]
      },
      {
        "name": "Double Relais",
        "hint": "Sautez de faille en faille pour contourner la forteresse de stèles",
        "emitter": {
          "col": 5,
          "row": 5,
          "dirX": 0,
          "dirZ": -1
        },
        "lotus": {
          "col": 1,
          "row": 1
        },
        "mirrors": [
          {
            "col": 5,
            "row": 2,
            "initialStep": 0
          },
          {
            "col": 0,
            "row": 4,
            "initialStep": 2
          },
          {
            "col": 0,
            "row": 0,
            "initialStep": 3
          },
          {
            "col": 5,
            "row": 0,
            "initialStep": 0
          },
          {
            "col": 5,
            "row": 1,
            "initialStep": 1
          },
          {
            "col": 3,
            "row": 5,
            "initialStep": 1
          }
        ],
        "obstacles": [
          {
            "col": 2,
            "row": 2,
            "height": 1.5,
            "type": "stele"
          },
          {
            "col": 3,
            "row": 4,
            "height": 1.35,
            "type": "pillar"
          },
          {
            "col": 4,
            "row": 3,
            "height": 1.4,
            "type": "stele"
          }
        ],
        "portals": [
          {
            "col": 3,
            "row": 2,
            "id": "A"
          },
          {
            "col": 1,
            "row": 4,
            "id": "A"
          },
          {
            "col": 2,
            "row": 0,
            "id": "B"
          },
          {
            "col": 4,
            "row": 0,
            "id": "B"
          }
        ]
      },
      {
        "name": "Spirale de Faille",
        "hint": "Les portails ambre et améthyste renversent le sens du parcours",
        "emitter": {
          "col": 0,
          "row": 2,
          "dirX": 1,
          "dirZ": 0
        },
        "lotus": {
          "col": 4,
          "row": 2
        },
        "mirrors": [
          {
            "col": 1,
            "row": 2,
            "initialStep": 0
          },
          {
            "col": 1,
            "row": 5,
            "initialStep": 2
          },
          {
            "col": 5,
            "row": 0,
            "initialStep": 0
          },
          {
            "col": 5,
            "row": 5,
            "initialStep": 1
          },
          {
            "col": 4,
            "row": 5,
            "initialStep": 2
          },
          {
            "col": 0,
            "row": 5,
            "initialStep": 1
          }
        ],
        "obstacles": [
          {
            "col": 2,
            "row": 2,
            "height": 1.5,
            "type": "stele"
          },
          {
            "col": 3,
            "row": 2,
            "height": 1.4,
            "type": "pillar"
          },
          {
            "col": 4,
            "row": 1,
            "height": 1.35,
            "type": "stele"
          }
        ],
        "portals": [
          {
            "col": 3,
            "row": 5,
            "id": "A"
          },
          {
            "col": 2,
            "row": 0,
            "id": "A"
          },
          {
            "col": 5,
            "row": 2,
            "id": "B"
          },
          {
            "col": 5,
            "row": 4,
            "id": "B"
          }
        ]
      },
      {
        "name": "Sanctuaire Scellé",
        "hint": "Deux paires de portails ouvrent la chambre close au sud-ouest",
        "emitter": {
          "col": 5,
          "row": 0,
          "dirX": 0,
          "dirZ": 1
        },
        "lotus": {
          "col": 0,
          "row": 4
        },
        "mirrors": [
          {
            "col": 5,
            "row": 3,
            "initialStep": 1
          },
          {
            "col": 2,
            "row": 1,
            "initialStep": 3
          },
          {
            "col": 2,
            "row": 5,
            "initialStep": 2
          },
          {
            "col": 1,
            "row": 2,
            "initialStep": 0
          },
          {
            "col": 1,
            "row": 4,
            "initialStep": 1
          },
          {
            "col": 5,
            "row": 5,
            "initialStep": 2
          }
        ],
        "obstacles": [
          {
            "col": 0,
            "row": 3,
            "height": 1.5,
            "type": "stele"
          },
          {
            "col": 3,
            "row": 2,
            "height": 1.4,
            "type": "stele"
          },
          {
            "col": 4,
            "row": 4,
            "height": 1.35,
            "type": "pillar"
          }
        ],
        "portals": [
          {
            "col": 3,
            "row": 3,
            "id": "A"
          },
          {
            "col": 4,
            "row": 1,
            "id": "A"
          },
          {
            "col": 4,
            "row": 5,
            "id": "B"
          },
          {
            "col": 0,
            "row": 2,
            "id": "B"
          }
        ]
      },
      {
        "name": "Pont de Lumière",
        "hint": "Reliez les deux rives du sanctuaire par les failles jumelles",
        "emitter": {
          "col": 0,
          "row": 5,
          "dirX": 0,
          "dirZ": -1
        },
        "lotus": {
          "col": 5,
          "row": 5
        },
        "mirrors": [
          {
            "col": 0,
            "row": 1,
            "initialStep": 3
          },
          {
            "col": 3,
            "row": 1,
            "initialStep": 0
          },
          {
            "col": 2,
            "row": 4,
            "initialStep": 2
          },
          {
            "col": 4,
            "row": 4,
            "initialStep": 1
          },
          {
            "col": 4,
            "row": 0,
            "initialStep": 3
          },
          {
            "col": 5,
            "row": 0,
            "initialStep": 0
          }
        ],
        "obstacles": [
          {
            "col": 3,
            "row": 5,
            "height": 1.5,
            "type": "stele"
          },
          {
            "col": 2,
            "row": 2,
            "height": 1.4,
            "type": "pillar"
          },
          {
            "col": 1,
            "row": 3,
            "height": 1.35,
            "type": "stele"
          }
        ],
        "portals": [
          {
            "col": 3,
            "row": 3,
            "id": "A"
          },
          {
            "col": 2,
            "row": 3,
            "id": "A"
          },
          {
            "col": 5,
            "row": 2,
            "id": "B"
          },
          {
            "col": 5,
            "row": 4,
            "id": "B"
          }
        ]
      },
      {
        "name": "Le Seuil des Relais",
        "hint": "Ultime épreuve des Relais : traversez les deux failles pour éveiller le Totem !",
        "emitter": {
          "col": 0,
          "row": 0,
          "dirX": 1,
          "dirZ": 0
        },
        "lotus": {
          "col": 3,
          "row": 3
        },
        "quartzes": [
          { "col": 2, "row": 0 },
          { "col": 1, "row": 5 },
          { "col": 5, "row": 2 }
        ],
        "mirrors": [
          {
            "col": 4,
            "row": 0,
            "initialStep": 3
          },
          {
            "col": 4,
            "row": 2,
            "initialStep": 0
          },
          {
            "col": 0,
            "row": 4,
            "initialStep": 3
          },
          {
            "col": 0,
            "row": 5,
            "initialStep": 2
          },
          {
            "col": 5,
            "row": 1,
            "initialStep": 0
          },
          {
            "col": 5,
            "row": 3,
            "initialStep": 1
          }
        ],
        "obstacles": [
          {
            "col": 2,
            "row": 3,
            "height": 1.5,
            "type": "stele"
          },
          {
            "col": 4,
            "row": 4,
            "height": 1.45,
            "type": "stele"
          },
          {
            "col": 3,
            "row": 4,
            "height": 1.35,
            "type": "pillar"
          },
          {
            "col": 1,
            "row": 3,
            "height": 1.3,
            "type": "pillar"
          }
        ],
        "portals": [
          {
            "col": 2,
            "row": 2,
            "id": "A"
          },
          {
            "col": 2,
            "row": 4,
            "id": "A"
          },
          {
            "col": 3,
            "row": 5,
            "id": "B"
          },
          {
            "col": 1,
            "row": 1,
            "id": "B"
          }
        ]
      }
    ],
  },
  {
    id: 'prismes',
    name: 'Monde 3 · Les Prismes',
    shortName: 'M3',
    theme: {
      skyStops: ['#1b3452', '#2d5375', '#4b7896', '#8ca6ad', '#d8ba8c'],
      haloColor: 'rgba(255, 232, 180, 0.22)',
      fogHex: 0x4d6b7c,
      sunHex: 0xfff0c2,
      sunIntensity: 4.55,
      hemiSkyHex: 0x8cb8d6,
      hemiGroundHex: 0x6b4c32,
      hemiIntensity: 0.72,
      envIntensity: 0.34,
      hasBraziers: false,
      floatYOffset: -0.24,
      floatRadialScale: 1.03,
    },
    levels: [
      {
        "name": "Le Prisme de Quartz",
        "hint": "Le prisme divise le faisceau en deux pour éveiller les deux lotus",
        "emitter": {
          "col": 0,
          "row": 2,
          "dirX": 1,
          "dirZ": 0
        },
        "lotuses": [
          {
            "col": 5,
            "row": 0
          },
          {
            "col": 5,
            "row": 5
          }
        ],
        "mirrors": [
          {
            "col": 2,
            "row": 0,
            "initialStep": 3
          },
          {
            "col": 2,
            "row": 5,
            "initialStep": 2
          }
        ],
        "obstacles": [],
        "splitters": [
          {
            "col": 2,
            "row": 2
          }
        ]
      },
      {
        "name": "Reflet de Quartz",
        "hint": "Orientez chaque branche du faisceau vers son lotus",
        "emitter": {
          "col": 2,
          "row": 5,
          "dirX": 0,
          "dirZ": -1
        },
        "lotuses": [
          {
            "col": 0,
            "row": 0
          },
          {
            "col": 5,
            "row": 0
          }
        ],
        "mirrors": [
          {
            "col": 0,
            "row": 3,
            "initialStep": 2
          },
          {
            "col": 5,
            "row": 3,
            "initialStep": 1
          }
        ],
        "obstacles": [
          {
            "col": 2,
            "row": 1,
            "height": 1.4,
            "type": "stele"
          }
        ],
        "splitters": [
          {
            "col": 2,
            "row": 3
          }
        ]
      },
      {
        "name": "Symétrie Brisée",
        "hint": "Contournez les stèles pour illuminer simultanément les deux lotus",
        "emitter": {
          "col": 0,
          "row": 3,
          "dirX": 1,
          "dirZ": 0
        },
        "lotuses": [
          {
            "col": 5,
            "row": 2
          },
          {
            "col": 5,
            "row": 5
          }
        ],
        "mirrors": [
          {
            "col": 2,
            "row": 0,
            "initialStep": 3
          },
          {
            "col": 5,
            "row": 0,
            "initialStep": 0
          },
          {
            "col": 2,
            "row": 5,
            "initialStep": 2
          }
        ],
        "obstacles": [
          {
            "col": 3,
            "row": 2,
            "height": 1.45,
            "type": "stele"
          },
          {
            "col": 4,
            "row": 3,
            "height": 1.35,
            "type": "pillar"
          },
          {
            "col": 1,
            "row": 1,
            "height": 1.25,
            "type": "stele"
          }
        ],
        "splitters": [
          {
            "col": 2,
            "row": 3
          }
        ]
      },
      {
        "name": "Double Faisceau",
        "hint": "Envoyez le rayon vers le prisme central avant de séparer les deux voies",
        "emitter": {
          "col": 0,
          "row": 0,
          "dirX": 1,
          "dirZ": 0
        },
        "lotuses": [
          {
            "col": 0,
            "row": 5
          },
          {
            "col": 5,
            "row": 5
          }
        ],
        "mirrors": [
          {
            "col": 3,
            "row": 0,
            "initialStep": 0
          },
          {
            "col": 0,
            "row": 2,
            "initialStep": 3
          },
          {
            "col": 5,
            "row": 2,
            "initialStep": 0
          }
        ],
        "obstacles": [
          {
            "col": 3,
            "row": 4,
            "height": 1.45,
            "type": "stele"
          },
          {
            "col": 2,
            "row": 3,
            "height": 1.3,
            "type": "pillar"
          },
          {
            "col": 4,
            "row": 3,
            "height": 1.3,
            "type": "pillar"
          }
        ],
        "splitters": [
          {
            "col": 3,
            "row": 2
          }
        ]
      },
      {
        "name": "Prisme Ancien",
        "hint": "Quatre miroirs encadrent le prisme pour rejoindre les deux coins",
        "emitter": {
          "col": 5,
          "row": 2,
          "dirX": -1,
          "dirZ": 0
        },
        "lotuses": [
          {
            "col": 1,
            "row": 1
          },
          {
            "col": 1,
            "row": 4
          }
        ],
        "mirrors": [
          {
            "col": 3,
            "row": 0,
            "initialStep": 0
          },
          {
            "col": 1,
            "row": 0,
            "initialStep": 3
          },
          {
            "col": 3,
            "row": 5,
            "initialStep": 1
          },
          {
            "col": 1,
            "row": 5,
            "initialStep": 2
          }
        ],
        "obstacles": [
          {
            "col": 2,
            "row": 2,
            "height": 1.5,
            "type": "stele"
          },
          {
            "col": 2,
            "row": 3,
            "height": 1.35,
            "type": "pillar"
          }
        ],
        "splitters": [
          {
            "col": 3,
            "row": 2
          }
        ]
      },
      {
        "name": "Éclat Jumelé",
        "hint": "Un détour par les bords nord et sud contourne les gardiens",
        "emitter": {
          "col": 0,
          "row": 2,
          "dirX": 1,
          "dirZ": 0
        },
        "lotuses": [
          {
            "col": 4,
            "row": 1
          },
          {
            "col": 4,
            "row": 4
          }
        ],
        "mirrors": [
          {
            "col": 1,
            "row": 0,
            "initialStep": 3
          },
          {
            "col": 4,
            "row": 0,
            "initialStep": 0
          },
          {
            "col": 1,
            "row": 5,
            "initialStep": 2
          },
          {
            "col": 4,
            "row": 5,
            "initialStep": 1
          }
        ],
        "obstacles": [
          {
            "col": 2,
            "row": 2,
            "height": 1.45,
            "type": "stele"
          },
          {
            "col": 3,
            "row": 2,
            "height": 1.4,
            "type": "pillar"
          },
          {
            "col": 3,
            "row": 3,
            "height": 1.35,
            "type": "stele"
          }
        ],
        "splitters": [
          {
            "col": 1,
            "row": 2
          }
        ]
      },
      {
        "name": "Croisée de Cristal",
        "hint": "Faites rebondir le faisceau avant de le diviser au nord",
        "emitter": {
          "col": 0,
          "row": 5,
          "dirX": 1,
          "dirZ": 0
        },
        "lotuses": [
          {
            "col": 0,
            "row": 0
          },
          {
            "col": 5,
            "row": 4
          }
        ],
        "mirrors": [
          {
            "col": 3,
            "row": 5,
            "initialStep": 1
          },
          {
            "col": 0,
            "row": 2,
            "initialStep": 2
          },
          {
            "col": 5,
            "row": 2,
            "initialStep": 0
          }
        ],
        "obstacles": [
          {
            "col": 2,
            "row": 4,
            "height": 1.45,
            "type": "stele"
          },
          {
            "col": 4,
            "row": 3,
            "height": 1.35,
            "type": "pillar"
          },
          {
            "col": 1,
            "row": 1,
            "height": 1.3,
            "type": "pillar"
          }
        ],
        "splitters": [
          {
            "col": 3,
            "row": 2
          }
        ]
      },
      {
        "name": "Prisme des Sables",
        "hint": "Guidez chaque branche à travers le dédale sans céder au leurre",
        "emitter": {
          "col": 0,
          "row": 1,
          "dirX": 1,
          "dirZ": 0
        },
        "lotuses": [
          {
            "col": 5,
            "row": 1
          },
          {
            "col": 3,
            "row": 5
          }
        ],
        "quartzes": [
          { "col": 1, "row": 3 },
          { "col": 3, "row": 3 },
          { "col": 1, "row": 5 }
        ],
        "mirrors": [
          {
            "col": 2,
            "row": 1,
            "initialStep": 0
          },
          {
            "col": 0,
            "row": 3,
            "initialStep": 3
          },
          {
            "col": 0,
            "row": 5,
            "initialStep": 2
          },
          {
            "col": 4,
            "row": 3,
            "initialStep": 1
          },
          {
            "col": 4,
            "row": 1,
            "initialStep": 3
          },
          {
            "col": 5,
            "row": 3,
            "initialStep": 2
          }
        ],
        "obstacles": [
          {
            "col": 3,
            "row": 1,
            "height": 1.5,
            "type": "stele"
          },
          {
            "col": 2,
            "row": 4,
            "height": 1.4,
            "type": "pillar"
          },
          {
            "col": 3,
            "row": 2,
            "height": 1.35,
            "type": "stele"
          }
        ],
        "splitters": [
          {
            "col": 2,
            "row": 3
          }
        ]
      },
      {
        "name": "Miroirs Jumeaux",
        "hint": "Deux chemins parallèles contournent la muraille centrale",
        "emitter": {
          "col": 5,
          "row": 5,
          "dirX": -1,
          "dirZ": 0
        },
        "lotuses": [
          {
            "col": 1,
            "row": 0
          },
          {
            "col": 5,
            "row": 1
          }
        ],
        "mirrors": [
          {
            "col": 3,
            "row": 5,
            "initialStep": 1
          },
          {
            "col": 0,
            "row": 3,
            "initialStep": 2
          },
          {
            "col": 0,
            "row": 0,
            "initialStep": 2
          },
          {
            "col": 5,
            "row": 3,
            "initialStep": 1
          },
          {
            "col": 4,
            "row": 4,
            "initialStep": 0
          }
        ],
        "obstacles": [
          {
            "col": 3,
            "row": 2,
            "height": 1.5,
            "type": "stele"
          },
          {
            "col": 2,
            "row": 1,
            "height": 1.4,
            "type": "pillar"
          },
          {
            "col": 4,
            "row": 2,
            "height": 1.35,
            "type": "stele"
          }
        ],
        "splitters": [
          {
            "col": 3,
            "row": 3
          }
        ]
      },
      {
        "name": "Harmonie du Sanctuaire",
        "hint": "Unissez prisme, portails et miroirs pour éveiller les deux lotus",
        "emitter": {
          "col": 0,
          "row": 2,
          "dirX": 1,
          "dirZ": 0
        },
        "lotuses": [
          {
            "col": 4,
            "row": 2
          },
          {
            "col": 5,
            "row": 2
          }
        ],
        "mirrors": [
          {
            "col": 1,
            "row": 0,
            "initialStep": 3
          },
          {
            "col": 4,
            "row": 0,
            "initialStep": 0
          },
          {
            "col": 1,
            "row": 5,
            "initialStep": 1
          },
          {
            "col": 5,
            "row": 4,
            "initialStep": 1
          },
          {
            "col": 5,
            "row": 0,
            "initialStep": 2
          }
        ],
        "obstacles": [
          {
            "col": 2,
            "row": 2,
            "height": 1.5,
            "type": "stele"
          },
          {
            "col": 3,
            "row": 1,
            "height": 1.3,
            "type": "pillar"
          },
          {
            "col": 3,
            "row": 5,
            "height": 1.4,
            "type": "stele"
          }
        ],
        "portals": [
          {
            "col": 2,
            "row": 5,
            "id": "A"
          },
          {
            "col": 3,
            "row": 4,
            "id": "A"
          }
        ],
        "splitters": [
          {
            "col": 1,
            "row": 2
          }
        ]
      },
      {
        "name": "Convergence",
        "hint": "Une branche contourne par les miroirs, l’autre traverse la faille",
        "emitter": {
          "col": 0,
          "row": 0,
          "dirX": 0,
          "dirZ": 1
        },
        "lotuses": [
          {
            "col": 5,
            "row": 0
          },
          {
            "col": 5,
            "row": 4
          }
        ],
        "mirrors": [
          {
            "col": 0,
            "row": 2,
            "initialStep": 1
          },
          {
            "col": 2,
            "row": 0,
            "initialStep": 3
          },
          {
            "col": 4,
            "row": 5,
            "initialStep": 2
          },
          {
            "col": 5,
            "row": 5,
            "initialStep": 1
          },
          {
            "col": 0,
            "row": 5,
            "initialStep": 1
          }
        ],
        "obstacles": [
          {
            "col": 3,
            "row": 2,
            "height": 1.5,
            "type": "stele"
          },
          {
            "col": 3,
            "row": 4,
            "height": 1.4,
            "type": "pillar"
          },
          {
            "col": 4,
            "row": 1,
            "height": 1.35,
            "type": "stele"
          }
        ],
        "portals": [
          {
            "col": 2,
            "row": 4,
            "id": "A"
          },
          {
            "col": 4,
            "row": 4,
            "id": "A"
          }
        ],
        "splitters": [
          {
            "col": 2,
            "row": 2
          }
        ]
      },
      {
        "name": "Résonance Double",
        "hint": "Faites passer le faisceau par le portail avant de le diviser",
        "emitter": {
          "col": 0,
          "row": 5,
          "dirX": 1,
          "dirZ": 0
        },
        "lotuses": [
          {
            "col": 0,
            "row": 0
          },
          {
            "col": 5,
            "row": 4
          }
        ],
        "mirrors": [
          {
            "col": 2,
            "row": 5,
            "initialStep": 0
          },
          {
            "col": 0,
            "row": 2,
            "initialStep": 1
          },
          {
            "col": 5,
            "row": 2,
            "initialStep": 3
          },
          {
            "col": 5,
            "row": 0,
            "initialStep": 1
          }
        ],
        "obstacles": [
          {
            "col": 4,
            "row": 3,
            "height": 1.5,
            "type": "stele"
          },
          {
            "col": 4,
            "row": 1,
            "height": 1.4,
            "type": "pillar"
          },
          {
            "col": 0,
            "row": 3,
            "height": 1.35,
            "type": "stele"
          }
        ],
        "portals": [
          {
            "col": 2,
            "row": 3,
            "id": "A"
          },
          {
            "col": 3,
            "row": 5,
            "id": "A"
          }
        ],
        "splitters": [
          {
            "col": 3,
            "row": 2
          }
        ]
      },
      {
        "name": "Sanctuaire de Quartz",
        "hint": "Unissez prisme central et portail améthyste pour éveiller les deux lotus",
        "emitter": {
          "col": 5,
          "row": 2,
          "dirX": -1,
          "dirZ": 0
        },
        "lotuses": [
          {
            "col": 0,
            "row": 5
          },
          {
            "col": 5,
            "row": 0
          }
        ],
        "mirrors": [
          {
            "col": 3,
            "row": 0,
            "initialStep": 2
          },
          {
            "col": 0,
            "row": 4,
            "initialStep": 2
          },
          {
            "col": 2,
            "row": 4,
            "initialStep": 0
          },
          {
            "col": 2,
            "row": 5,
            "initialStep": 1
          },
          {
            "col": 4,
            "row": 4,
            "initialStep": 1
          }
        ],
        "obstacles": [
          {
            "col": 1,
            "row": 3,
            "height": 1.45,
            "type": "stele"
          },
          {
            "col": 4,
            "row": 1,
            "height": 1.35,
            "type": "pillar"
          },
          {
            "col": 1,
            "row": 1,
            "height": 1.3,
            "type": "stele"
          }
        ],
        "portals": [
          {
            "col": 3,
            "row": 4,
            "id": "A"
          },
          {
            "col": 0,
            "row": 2,
            "id": "A"
          }
        ],
        "splitters": [
          {
            "col": 3,
            "row": 2
          }
        ]
      },
      {
        "name": "Équilibre Sacré",
        "hint": "Divisez le faisceau puis guidez chaque rayon vers son sanctuaire",
        "emitter": {
          "col": 0,
          "row": 3,
          "dirX": 1,
          "dirZ": 0
        },
        "lotuses": [
          {
            "col": 5,
            "row": 0
          },
          {
            "col": 4,
            "row": 5
          }
        ],
        "mirrors": [
          {
            "col": 1,
            "row": 0,
            "initialStep": 3
          },
          {
            "col": 5,
            "row": 3,
            "initialStep": 1
          },
          {
            "col": 1,
            "row": 5,
            "initialStep": 2
          },
          {
            "col": 2,
            "row": 5,
            "initialStep": 1
          },
          {
            "col": 2,
            "row": 4,
            "initialStep": 3
          },
          {
            "col": 4,
            "row": 4,
            "initialStep": 0
          }
        ],
        "obstacles": [
          {
            "col": 2,
            "row": 3,
            "height": 1.5,
            "type": "stele"
          },
          {
            "col": 4,
            "row": 1,
            "height": 1.4,
            "type": "pillar"
          },
          {
            "col": 3,
            "row": 5,
            "height": 1.35,
            "type": "stele"
          }
        ],
        "portals": [
          {
            "col": 4,
            "row": 0,
            "id": "A"
          },
          {
            "col": 4,
            "row": 3,
            "id": "A"
          }
        ],
        "splitters": [
          {
            "col": 1,
            "row": 3
          }
        ]
      },
      {
        "name": "L'Harmonie Suprême",
        "hint": "Grand final du Sanctuaire : unissez prisme, portails et miroirs pour libérer le dernier Totem !",
        "emitter": {
          "col": 0,
          "row": 2,
          "dirX": 1,
          "dirZ": 0
        },
        "lotuses": [
          {
            "col": 3,
            "row": 2
          },
          {
            "col": 5,
            "row": 5
          }
        ],
        "quartzes": [
          { "col": 3, "row": 0 },
          { "col": 5, "row": 1 },
          { "col": 4, "row": 4 }
        ],
        "mirrors": [
          {
            "col": 1,
            "row": 0,
            "initialStep": 2
          },
          {
            "col": 5,
            "row": 0,
            "initialStep": 3
          },
          {
            "col": 5,
            "row": 2,
            "initialStep": 0
          },
          {
            "col": 1,
            "row": 5,
            "initialStep": 1
          },
          {
            "col": 5,
            "row": 4,
            "initialStep": 0
          },
          {
            "col": 4,
            "row": 5,
            "initialStep": 1
          }
        ],
        "obstacles": [
          {
            "col": 2,
            "row": 2,
            "height": 1.5,
            "type": "stele"
          },
          {
            "col": 3,
            "row": 1,
            "height": 1.4,
            "type": "pillar"
          },
          {
            "col": 3,
            "row": 5,
            "height": 1.45,
            "type": "stele"
          },
          {
            "col": 4,
            "row": 3,
            "height": 1.35,
            "type": "pillar"
          }
        ],
        "portals": [
          {
            "col": 2,
            "row": 5,
            "id": "A"
          },
          {
            "col": 3,
            "row": 4,
            "id": "A"
          }
        ],
        "splitters": [
          {
            "col": 1,
            "row": 2
          }
        ]
      }
    ],
  },
  {
    id: 'orage',
    name: "Monde 4 · Sanctuaire de l'Orage",
    shortName: 'M4',
    theme: {
      skyStops: ['#141a28', '#1e2638', '#273248', '#303c54', '#38445c'],
      haloColor: 'rgba(130, 165, 220, 0.14)',
      fogHex: 0x222c40,
      fogDensity: 0.026,
      sunHex: 0x9bb8e8,
      sunIntensity: 2.85,
      hemiSkyHex: 0x6278a8,
      hemiGroundHex: 0x1e2536,
      hemiIntensity: 0.58,
      envIntensity: 0.34,
      hasBraziers: false,
      hasStorm: true,
      floatYOffset: 0.15,
      floatRadialScale: 1.04,
    },
    levels: [
      {
        "name": "Rail de Bronze",
        "hint": "Touchez le miroir sur rail pour le faire coulisser dans le faisceau",
        "emitter": { "col": 0, "row": 2, "dirX": 1, "dirZ": 0 },
        "lotus": { "col": 3, "row": 5 },
        "mirrors": [
          { "col": 3, "row": 1, "initialStep": 2, "rail": [[3, 1], [3, 2]], "railIndex": 0, "lockedRotation": true }
        ],
        "obstacles": [
          { "col": 5, "row": 2, "height": 1.35, "type": "pillar" }
        ]
      },
      {
        "name": "Dalle & Pilier",
        "hint": "Faites glisser le miroir sur la dalle jade pour abaisser le pilier",
        "emitter": { "col": 0, "row": 1, "dirX": 1, "dirZ": 0 },
        "lotus": { "col": 5, "row": 1 },
        "mirrors": [
          { "col": 2, "row": 3, "initialStep": 0, "rail": [[2, 3], [2, 4]], "railIndex": 0, "lockedRotation": true }
        ],
        "pressurePlates": [
          { "id": "P1", "col": 2, "row": 4, "pillars": [{ "col": 3, "row": 1 }] }
        ]
      },
      {
        "name": "L'Écluse de Pierre",
        "hint": "Abaissez le pilier avec la dalle, puis orientez le miroir vers le lotus",
        "emitter": { "col": 0, "row": 2, "dirX": 1, "dirZ": 0 },
        "lotus": { "col": 4, "row": 5 },
        "mirrors": [
          { "col": 4, "row": 2, "initialStep": 0 },
          { "col": 1, "row": 4, "initialStep": 1, "rail": [[1, 4], [2, 4]], "railIndex": 0, "lockedRotation": true }
        ],
        "pressurePlates": [
          { "id": "P1", "col": 2, "row": 4, "pillars": [{ "col": 4, "row": 4 }] }
        ]
      },
      {
        "name": "Double Glissière",
        "hint": "Synchronisez les deux rails en bronze pour ouvrir et dévier la lumière",
        "emitter": { "col": 0, "row": 1, "dirX": 1, "dirZ": 0 },
        "lotus": { "col": 4, "row": 5 },
        "mirrors": [
          { "col": 4, "row": 0, "initialStep": 2, "rail": [[4, 0], [4, 1]], "railIndex": 0, "lockedRotation": true },
          { "col": 1, "row": 4, "initialStep": 0, "rail": [[1, 4], [2, 4], [3, 4]], "railIndex": 0, "lockedRotation": true }
        ],
        "pressurePlates": [
          { "id": "P1", "col": 2, "row": 4, "pillars": [{ "col": 4, "row": 3 }] }
        ]
      },
      {
        "name": "Faisceau de Pression",
        "hint": "Le faisceau active aussi la dalle jade : glissez le miroir pour ouvrir la voie",
        "emitter": { "col": 0, "row": 2, "dirX": 1, "dirZ": 0 },
        "lotus": { "col": 4, "row": 5 },
        "mirrors": [
          { "col": 4, "row": 1, "initialStep": 2, "rail": [[4, 1], [4, 2]], "railIndex": 0, "lockedRotation": true }
        ],
        "pressurePlates": [
          { "id": "P1", "col": 2, "row": 2, "pillars": [{ "col": 4, "row": 4 }] }
        ]
      },
      {
        "name": "Prisme sous l'Averse",
        "hint": "Divisez le faisceau et glissez le miroir du haut pour éveiller les deux lotus",
        "emitter": { "col": 0, "row": 2, "dirX": 1, "dirZ": 0 },
        "lotuses": [
          { "col": 5, "row": 0 },
          { "col": 5, "row": 5 }
        ],
        "mirrors": [
          { "col": 1, "row": 0, "initialStep": 1, "rail": [[1, 0], [2, 0]], "railIndex": 0, "lockedRotation": true },
          { "col": 2, "row": 5, "initialStep": 2 }
        ],
        "splitters": [
          { "col": 2, "row": 2 }
        ]
      },
      {
        "name": "Chœur d'Orage",
        "hint": "Libérez le pilier et faites chanter les trois cristaux de quartz",
        "emitter": { "col": 0, "row": 1, "dirX": 1, "dirZ": 0 },
        "lotus": { "col": 0, "row": 5 },
        "mirrors": [
          { "col": 4, "row": 1, "initialStep": 0 },
          { "col": 4, "row": 5, "initialStep": 1 },
          { "col": 1, "row": 3, "initialStep": 0, "rail": [[1, 3], [2, 3]], "railIndex": 0, "lockedRotation": true }
        ],
        "pressurePlates": [
          { "id": "P1", "col": 2, "row": 3, "pillars": [{ "col": 4, "row": 2 }] }
        ],
        "quartzes": [
          { "col": 2, "row": 1 },
          { "col": 4, "row": 3 },
          { "col": 2, "row": 5 }
        ]
      },
      {
        "name": "Pont de Foudre",
        "hint": "Activez les deux dalles de pression pour abaisser les deux piliers",
        "emitter": { "col": 0, "row": 0, "dirX": 1, "dirZ": 0 },
        "lotus": { "col": 5, "row": 5 },
        "mirrors": [
          { "col": 5, "row": 0, "initialStep": 0 },
          { "col": 1, "row": 2, "initialStep": 1, "rail": [[1, 2], [1, 3]], "railIndex": 0, "lockedRotation": true },
          { "col": 3, "row": 4, "initialStep": 0, "rail": [[3, 4], [3, 5]], "railIndex": 0, "lockedRotation": true }
        ],
        "pressurePlates": [
          { "id": "P1", "col": 1, "row": 3, "pillars": [{ "col": 2, "row": 0 }] },
          { "id": "P2", "col": 3, "row": 5, "pillars": [{ "col": 5, "row": 3 }] }
        ]
      },
      {
        "name": "Échos du Tonnerre",
        "hint": "Traversez le portail et ouvrez le pilier qui bloque la sortie",
        "emitter": { "col": 0, "row": 2, "dirX": 1, "dirZ": 0 },
        "lotus": { "col": 5, "row": 4 },
        "mirrors": [
          { "col": 2, "row": 0, "initialStep": 2, "rail": [[2, 0], [2, 1]], "railIndex": 0, "lockedRotation": true }
        ],
        "portals": [
          { "col": 3, "row": 2, "id": "A" },
          { "col": 1, "row": 4, "id": "A" }
        ],
        "pressurePlates": [
          { "id": "P1", "col": 2, "row": 1, "pillars": [{ "col": 3, "row": 4 }] }
        ]
      },
      {
        "name": "Miroir Mobile & Prisme",
        "hint": "Abaissez le pilier supérieur puis répartissez le prisme vers les deux lotus",
        "emitter": { "col": 0, "row": 3, "dirX": 1, "dirZ": 0 },
        "lotuses": [
          { "col": 5, "row": 0 },
          { "col": 5, "row": 5 }
        ],
        "mirrors": [
          { "col": 2, "row": 0, "initialStep": 3 },
          { "col": 2, "row": 5, "initialStep": 2 },
          { "col": 4, "row": 2, "initialStep": 3, "rail": [[4, 2], [4, 3]], "railIndex": 0, "lockedRotation": true }
        ],
        "splitters": [
          { "col": 2, "row": 3 }
        ],
        "pressurePlates": [
          { "id": "P1", "col": 4, "row": 3, "pillars": [{ "col": 4, "row": 0 }] }
        ]
      },
      {
        "name": "Tempête de Quartz",
        "hint": "Reliez prisme, dalle de pression et les trois quartz sous l'orage",
        "emitter": { "col": 0, "row": 2, "dirX": 1, "dirZ": 0 },
        "lotuses": [
          { "col": 5, "row": 0 },
          { "col": 5, "row": 5 }
        ],
        "mirrors": [
          { "col": 2, "row": 0, "initialStep": 3 },
          { "col": 2, "row": 5, "initialStep": 2 },
          { "col": 4, "row": 3, "initialStep": 0, "rail": [[4, 3], [4, 4]], "railIndex": 0, "lockedRotation": true }
        ],
        "splitters": [
          { "col": 2, "row": 2 }
        ],
        "pressurePlates": [
          { "id": "P1", "col": 4, "row": 4, "pillars": [{ "col": 4, "row": 0 }] }
        ],
        "quartzes": [
          { "col": 1, "row": 2 },
          { "col": 3, "row": 0 },
          { "col": 3, "row": 5 }
        ]
      },
      {
        "name": "Le Cœur de l'Orage",
        "hint": "Final de l'Orage : combinez rails, dalle, prisme et quartz pour éveiller le Totem !",
        "emitter": { "col": 0, "row": 3, "dirX": 1, "dirZ": 0 },
        "lotuses": [
          { "col": 5, "row": 0 },
          { "col": 5, "row": 2 }
        ],
        "mirrors": [
          { "col": 2, "row": 0, "initialStep": 3 },
          { "col": 2, "row": 5, "initialStep": 2 },
          { "col": 5, "row": 4, "initialStep": 3, "rail": [[5, 4], [5, 5]], "railIndex": 0, "lockedRotation": true },
          { "col": 3, "row": 2, "initialStep": 2, "rail": [[3, 2], [4, 2]], "railIndex": 0, "lockedRotation": true }
        ],
        "splitters": [
          { "col": 2, "row": 3 }
        ],
        "pressurePlates": [
          { "id": "P1", "col": 4, "row": 2, "pillars": [{ "col": 4, "row": 0 }] }
        ],
        "quartzes": [
          { "col": 1, "row": 3 },
          { "col": 3, "row": 0 },
          { "col": 4, "row": 5 }
        ]
      }
    ],
  },
];

function getCurrentWorld() {
  return WORLDS[currentWorldIndex];
}

function getCurrentLevels() {
  return WORLDS[currentWorldIndex].levels;
}

function gridToWorld(col, row, roomIndex = 0) {
  return {
    x: (col - (GRID_SIZE - 1) / 2) * TILE_SIZE + (roomIndex === 1 ? ROOM_B_OFFSET_X : 0),
    z: (row - (GRID_SIZE - 1) / 2) * TILE_SIZE,
  };
}

function stepToAngle(step) {
  return (3 * Math.PI) / 4 - step * (Math.PI / 2);
}

function easeOutBack(t) {
  const c1 = 1.65;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/* ==========================================================================
   PBR Geometry Utilities: Subtle Vertical AO & World-Space Box UV Projection
   ========================================================================== */
const _aoWhite = new THREE.Color(0xffffff);
const _mossPatina = new THREE.Color(0x747e63);
const _topMossPatina = new THREE.Color(0x6d7a59);

/**
 * Applies a subtle vertical ambient-occlusion + mossy patina at both the base
 * and the top ridge of ancient temple walls so stone stays natural and aged.
 */
function applyVerticalGradient(geometry, bottomHex, topHex) {
  const geo = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  geo.computeBoundingBox();
  const minY = geo.boundingBox.min.y;
  const spanY = Math.max(geo.boundingBox.max.y - minY, 0.0001);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cBottom = new THREE.Color(bottomHex).lerp(_aoWhite, 0.42).lerp(_mossPatina, 0.24);
  const cTop = new THREE.Color(topHex).lerp(_aoWhite, 0.88);
  const cTmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const t = THREE.MathUtils.clamp((pos.getY(i) - minY) / spanY, 0, 1);
    const easedT = Math.pow(t, 0.65);
    cTmp.lerpColors(cBottom, cTop, easedT);
    // Subtle weathered moss darkening along the upper ridge (t > 0.82)
    if (t > 0.82) {
      const topBlend = ((t - 0.82) / 0.18) * 0.28;
      cTmp.lerp(_topMossPatina, topBlend);
    }
    colors[i * 3] = cTmp.r;
    colors[i * 3 + 1] = cTmp.g;
    colors[i * 3 + 2] = cTmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

/**
 * Shades PBR stone stair steps with gentle per-step variation, darker vertical
 * risers (0.72x), and a subtly worn front lip.
 */
function applyStairStepShading(geometry, stepIndex) {
  const geo = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  if (!geo.attributes.normal) geo.computeVertexNormals();
  geo.computeBoundingBox();
  const maxZ = geo.boundingBox.max.z;
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const colors = new Float32Array(norm.count * 3);
  const stepTints = [
    [1.02, 0.99, 0.95],
    [0.97, 0.94, 0.9],
    [1.0, 0.97, 0.93],
    [0.94, 0.91, 0.87],
  ];
  const [tr, tg, tb] = stepTints[stepIndex % stepTints.length];

  for (let i = 0; i < norm.count; i++) {
    const isTop = norm.getY(i) > 0.5;
    const isFrontLip = isTop && pos.getZ(i) > maxZ - 0.06;
    const mul = isTop ? (isFrontLip ? 1.07 : 1.0) : 0.48;
    colors[i * 3] = Math.min(1.0, tr * mul);
    colors[i * 3 + 1] = Math.min(1.0, tg * mul);
    colors[i * 3 + 2] = Math.min(1.0, tb * mul);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

/**
 * Clones a tile geometry with a uniform per-tile vertex-color tint so each
 * board slab has a subtle organic variation in brightness and warmth.
 */
function cloneGeoWithTint(baseGeo, r, g, b) {
  const geo = baseGeo.clone();
  const count = geo.attributes.position.count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

/**
 * Tri-planar world-scale UV projection for box/extrude/prism architectural
 * blocks so stone masonry never stretches on wide terraces, stairs, or piers.
 */
function applyWorldBoxUVs(geometry, tileWorldSize = 2.2) {
  const geo = geometry.index ? geometry.toNonIndexed() : geometry;
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv || new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2);
  const inv = 1 / tileWorldSize;

  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);

    if (ny >= nx && ny >= nz) {
      uv.setXY(i, px * inv, pz * inv);
    } else if (nx >= nz) {
      uv.setXY(i, pz * inv, py * inv);
    } else {
      uv.setXY(i, px * inv, py * inv);
    }
  }
  geo.setAttribute('uv', uv);
  uv.needsUpdate = true;
  return geo;
}

// Cartoon black outlines removed in V2 PBR so natural normal-map relief shines
function addOutline() {
  return null;
}

/* ==========================================================================
   Stylized Procedural Textures (Clean Geometric Motifs, Zero Noise)
   ========================================================================== */
function createSeededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Paints a pure, elegant twilight atmospheric sky backdrop:
 * deep indigo-blue zenith -> petrol-blue -> subtle warm amber low horizon,
 * with a very soft centered radial halo behind the floating sanctuary.
 */
function createSkyGradientTexture(
  stops = ['#0d0d24', '#1b1b3d', '#362749', '#633c54', '#a36159'],
  haloColor = 'rgba(225, 148, 128, 0.16)'
) {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // 1. Atmospheric twilight/dusk vertical gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, stops[0]);
  grad.addColorStop(0.34, stops[1]);
  grad.addColorStop(0.64, stops[2]);
  grad.addColorStop(0.84, stops[3]);
  grad.addColorStop(1.0, stops[4]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 2. Very soft atmospheric halo centered behind the floating island
  const halo = ctx.createRadialGradient(w * 0.5, h * 0.54, 0, w * 0.5, h * 0.54, w * 0.48);
  halo.addColorStop(0.0, haloColor);
  halo.addColorStop(0.55, 'rgba(150, 96, 124, 0.08)');
  halo.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWaterfallTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  // Deep translucent turquoise base
  ctx.fillStyle = 'rgba(26, 138, 152, 0.72)';
  ctx.fillRect(0, 0, 64, 128);

  // Soft vertical water currents & frothy foam streaks
  const g1 = ctx.createLinearGradient(0, 0, 64, 0);
  g1.addColorStop(0.0, 'rgba(180, 248, 250, 0.08)');
  g1.addColorStop(0.25, 'rgba(180, 248, 250, 0.44)');
  g1.addColorStop(0.55, 'rgba(140, 232, 238, 0.18)');
  g1.addColorStop(0.8, 'rgba(210, 255, 252, 0.48)');
  g1.addColorStop(1.0, 'rgba(180, 248, 250, 0.08)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, 64, 128);

  ctx.fillStyle = 'rgba(242, 255, 254, 0.78)';
  ctx.fillRect(14, 10, 4, 38);
  ctx.fillRect(38, 52, 5, 44);
  ctx.fillRect(26, 86, 3, 32);
  ctx.fillRect(50, 18, 3, 28);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Lightweight procedural transparent ripple & soft foam overlay for the
 * turquoise basin water surface (zero external files).
 */
function createWaterRippleTexture(size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, size, size);

  // Soft translucent caustic / wave ribbons
  ctx.strokeStyle = 'rgba(210, 255, 252, 0.36)';
  ctx.lineWidth = 2.2;
  for (let y = 14; y < size; y += 26) {
    ctx.beginPath();
    for (let x = 0; x <= size; x += 16) {
      const wy = y + Math.sin((x / size) * Math.PI * 2 + y * 0.15) * 4.5;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }

  // Subtle shimmering foam highlights
  ctx.fillStyle = 'rgba(240, 255, 255, 0.45)';
  const spots = [
    [22, 28, 8, 3], [78, 18, 10, 3], [52, 64, 12, 3.5],
    [104, 76, 9, 2.8], [30, 102, 11, 3.2], [90, 112, 8, 2.6],
  ];
  spots.forEach(([x, y, rx, ry]) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0.12, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.6, 1.0);
  return tex;
}

/**
 * Soft radial white foam splash texture for the exact point where the
 * waterfall enters the basin.
 */
function createWaterfallSplashTexture(size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(248, 255, 254, 0.92)');
  grad.addColorStop(0.28, 'rgba(232, 252, 250, 0.62)');
  grad.addColorStop(0.58, 'rgba(210, 246, 244, 0.28)');
  grad.addColorStop(0.82, 'rgba(195, 240, 240, 0.08)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a hand-painted cel-shaded warm sandstone/limestone masonry texture:
 * weathered ochre-sand stone courses, soft umber mortar joints, cool violet-brown AO,
 * delicate cracks, and vibrant emerald jungle moss draping from the top.
 */
function createTempleMasonryTexture(size = 256, seed = 88) {
  const rand = createSeededRandom(seed);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#dfd3be';
  ctx.fillRect(0, 0, size, size);

  const rowHeights = [54, 48, 56, 46, 52];
  const blockTints = ['#dfd3be', '#eae0cd', '#cfc0a8', '#e4d8c4', '#d7c8b0'];
  let y = 0;

  rowHeights.forEach((rh, rIdx) => {
    let x = (rIdx % 2) * -28;
    while (x < size) {
      const bw = 54 + Math.floor(rand() * 44);
      ctx.fillStyle = blockTints[Math.floor(rand() * blockTints.length)];
      ctx.fillRect(x + 1.5, y + 1.5, bw - 3, rh - 3);

      // Subtle warm sunlit lip on each limestone block
      ctx.fillStyle = 'rgba(255, 250, 238, 0.18)';
      ctx.fillRect(x + 3, y + 2.5, bw - 6, 3.5);

      // Soft warm umber-brown mortar joint
      ctx.strokeStyle = 'rgba(82, 63, 56, 0.34)';
      ctx.lineWidth = 2.0;
      ctx.strokeRect(x, y, bw, rh);

      x += bw;
    }
    y += rh;
  });

  // Delicate weathered cracks in warm umber
  ctx.strokeStyle = 'rgba(72, 54, 50, 0.4)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(72, 54); ctx.lineTo(86, 82); ctx.lineTo(76, 108);
  ctx.moveTo(188, 102); ctx.lineTo(206, 126); ctx.lineTo(194, 152);
  ctx.moveTo(118, 158); ctx.lineTo(132, 184); ctx.lineTo(126, 206);
  ctx.stroke();

  // Baked vertical ambient occlusion (cool purplish-umber shadow)
  const topAO = ctx.createLinearGradient(0, 0, 0, 34);
  topAO.addColorStop(0, 'rgba(38, 28, 48, 0.26)');
  topAO.addColorStop(1, 'rgba(38, 28, 48, 0)');
  ctx.fillStyle = topAO;
  ctx.fillRect(0, 0, size, 34);

  const botAO = ctx.createLinearGradient(0, size - 56, 0, size);
  botAO.addColorStop(0, 'rgba(36, 26, 46, 0)');
  botAO.addColorStop(1, 'rgba(36, 26, 46, 0.34)');
  ctx.fillStyle = botAO;
  ctx.fillRect(0, size - 56, size, 56);

  // Vibrant emerald jungle moss draping from the top edge (strong contrast on warm stone!)
  ctx.fillStyle = '#1e9c62';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(size, 0);
  ctx.lineTo(size, 26);
  ctx.quadraticCurveTo(232, 46, 206, 28);
  ctx.quadraticCurveTo(182, 42, 158, 22);
  ctx.quadraticCurveTo(132, 52, 102, 24);
  ctx.quadraticCurveTo(74, 38, 48, 20);
  ctx.quadraticCurveTo(22, 44, 0, 24);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#43cc84';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(size, 0);
  ctx.lineTo(size, 14);
  ctx.quadraticCurveTo(224, 28, 194, 15);
  ctx.quadraticCurveTo(156, 30, 124, 14);
  ctx.quadraticCurveTo(82, 26, 46, 12);
  ctx.quadraticCurveTo(20, 26, 0, 14);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Generates clean hand-painted cel-shaded tile textures (zero grainy noise):
 * rich flat color, eroded edges, crisp illustrated cracks, geometric motifs,
 * and emerald moss patches in the corners.
 */
function createStylizedTileTexture(baseHex, lineHex, variant = 'stone') {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Rich clean flat base
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Eroded stylized edge chips (warm umber-violet shadow, never green)
  ctx.fillStyle = 'rgba(54, 40, 48, 0.22)';
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(36, 0); ctx.lineTo(14, 14); ctx.lineTo(0, 32);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(size, size); ctx.lineTo(size - 40, size); ctx.lineTo(size - 16, size - 14); ctx.lineTo(size, size - 36);
  ctx.closePath();
  ctx.fill();

  // Crisp subtle warm sunlit highlight & inner frame
  ctx.strokeStyle = 'rgba(255, 248, 232, 0.2)';
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, size - 10, size - 10);

  ctx.strokeStyle = 'rgba(58, 44, 48, 0.24)';
  ctx.lineWidth = 3;
  ctx.strokeRect(11, 11, size - 22, size - 22);

  // Subtle engraved geometric sanctuary motifs
  ctx.strokeStyle = lineHex;
  ctx.lineWidth = 2.4;

  if (variant === 'jade') {
    const jRand = createSeededRandom(709);

    // Luminous, warm-patinated celadon-jade harmonized with sunset light
    const jGrad = ctx.createRadialGradient(
      size * 0.5, size * 0.5, size * 0.08,
      size * 0.5, size * 0.5, size * 0.74
    );
    jGrad.addColorStop(0.0, '#5ca392');
    jGrad.addColorStop(0.55, '#4d8f80');
    jGrad.addColorStop(1.0, '#376b60');
    ctx.fillStyle = jGrad;
    ctx.fillRect(0, 0, size, size);

    // Subtle deep-mineral marbling patches
    for (let i = 0; i < 18; i++) {
      const cx = jRand() * size;
      const cy = jRand() * size;
      const rad = 24 + jRand() * 48;
      const isLight = jRand() > 0.55;
      const cGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      cGrad.addColorStop(0.0, isLight ? 'rgba(92, 148, 134, 0.14)' : 'rgba(14, 34, 29, 0.22)');
      cGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = cGrad;
      ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }

    // Organic dark & muted-jade mineral veins
    for (let v = 0; v < 7; v++) {
      const isDarkVein = v % 3 !== 0;
      ctx.strokeStyle = isDarkVein
        ? `rgba(14, 34, 29, ${(0.22 + jRand() * 0.14).toFixed(2)})`
        : `rgba(88, 142, 128, ${(0.12 + jRand() * 0.08).toFixed(2)})`;
      ctx.lineWidth = isDarkVein ? 1.2 + jRand() * 1.4 : 1.0 + jRand() * 1.0;
      ctx.beginPath();
      let vx = jRand() < 0.5 ? 0 : jRand() * size * 0.4;
      let vy = jRand() * size;
      ctx.moveTo(vx, vy);
      for (let s = 0; s < 5; s++) {
        vx += size * (0.16 + jRand() * 0.14);
        vy += (jRand() - 0.5) * 46;
        ctx.lineTo(vx, vy);
      }
      ctx.stroke();
    }

    // Fine mineral micro-grain
    for (let g = 0; g < 160; g++) {
      const gx = jRand() * size;
      const gy = jRand() * size;
      const gs = 1 + jRand() * 1.6;
      ctx.fillStyle = jRand() > 0.5
        ? 'rgba(98, 152, 138, 0.07)'
        : 'rgba(12, 28, 24, 0.1)';
      ctx.fillRect(gx, gy, gs, gs);
    }

    // Soft weathered edge shadow
    ctx.strokeStyle = 'rgba(14, 30, 26, 0.42)';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, size - 8, size - 8);

    // Chiseled recessed geometric engraving (darker than the jade stone, never luminous)
    const drawEngraving = (offset, stroke, width) => {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.strokeRect(24 + offset, 24 + offset, size - 48, size - 48);

      ctx.beginPath();
      ctx.moveTo(size / 2 + offset, 42 + offset);
      ctx.lineTo(size - 42 + offset, size / 2 + offset);
      ctx.lineTo(size / 2 + offset, size - 42 + offset);
      ctx.lineTo(42 + offset, size / 2 + offset);
      ctx.closePath();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(size / 2 + offset, 76 + offset);
      ctx.lineTo(size - 76 + offset, size / 2 + offset);
      ctx.lineTo(size / 2 + offset, size - 76 + offset);
      ctx.lineTo(76 + offset, size / 2 + offset);
      ctx.closePath();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(size / 2 + offset, 24 + offset); ctx.lineTo(size / 2 + offset, 42 + offset);
      ctx.moveTo(size / 2 + offset, size - 42 + offset); ctx.lineTo(size / 2 + offset, size - 24 + offset);
      ctx.moveTo(24 + offset, size / 2 + offset); ctx.lineTo(42 + offset, size / 2 + offset);
      ctx.moveTo(size - 42 + offset, size / 2 + offset); ctx.lineTo(size - 24 + offset, size / 2 + offset);
      ctx.stroke();
    };

    // Subtle lower-right rim highlight + crisp darker carved groove on top
    drawEngraving(1.0, 'rgba(92, 148, 134, 0.22)', 1.2);
    drawEngraving(0, 'rgba(12, 30, 26, 0.55)', 1.8);

    ctx.fillStyle = 'rgba(12, 30, 26, 0.55)';
    [36, size - 36].forEach((x) => {
      [36, size - 36].forEach((y) => {
        ctx.fillRect(x - 2, y - 2, 4, 4);
      });
    });
  } else if (variant === 'runes') {
    // Delicate engraved sanctuary runes (concentric geometric seal)
    ctx.strokeStyle = lineHex;
    ctx.lineWidth = 2.2;
    ctx.strokeRect(28, 28, size - 56, size - 56);
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(size / 2, 62); ctx.lineTo(size / 2, size - 62);
    ctx.moveTo(62, size / 2); ctx.lineTo(size - 62, size / 2);
    ctx.stroke();
  } else if (variant === 'cracked') {
    // Clean carved architectural L-brackets + crisp illustrated stone cracks
    const m = 24;
    const l = 34;
    ctx.beginPath();
    ctx.moveTo(m, m + l); ctx.lineTo(m, m); ctx.lineTo(m + l, m);
    ctx.moveTo(size - m - l, m); ctx.lineTo(size - m, m); ctx.lineTo(size - m, m + l);
    ctx.moveTo(size - m, size - m - l); ctx.lineTo(size - m, size - m); ctx.lineTo(size - m - l, size - m);
    ctx.moveTo(m + l, size - m); ctx.lineTo(m, size - m); ctx.lineTo(m, size - m - l);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(64, 48, 52, 0.46)';
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'miter';
    ctx.beginPath();
    ctx.moveTo(size, 74);
    ctx.lineTo(208, 86);
    ctx.lineTo(186, 116);
    ctx.lineTo(164, 112);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(64, size);
    ctx.lineTo(78, 212);
    ctx.lineTo(106, 198);
    ctx.stroke();
  } else {
    // Plain ancient stone slab (subtle corner brackets only)
    const m = 26;
    const l = 28;
    ctx.beginPath();
    ctx.moveTo(m, m + l); ctx.lineTo(m, m); ctx.lineTo(m + l, m);
    ctx.moveTo(size - m - l, m); ctx.lineTo(size - m, m); ctx.lineTo(size - m, m + l);
    ctx.moveTo(size - m, size - m - l); ctx.lineTo(size - m, size - m); ctx.lineTo(size - m - l, size - m);
    ctx.moveTo(m + l, size - m); ctx.lineTo(m, size - m); ctx.lineTo(m, size - m - l);
    ctx.stroke();
  }

  // Stylized vibrant emerald jungle moss touches in corners (only on moss variant)
  if (variant === 'moss') {
    ctx.fillStyle = '#1e9c62';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(92, 0);
    ctx.lineTo(58, 32);
    ctx.lineTo(30, 62);
    ctx.lineTo(0, 84);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#43cc84';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(56, 0);
    ctx.lineTo(28, 30);
    ctx.lineTo(0, 48);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a low-poly beveled stone tile geometry (ExtrudeGeometry rotated flat).
 */
function createBeveledTileGeometry(width, height, depth) {
  const bevel = 0.026;
  const hw = width / 2 - bevel;
  const hd = depth / 2 - bevel;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hd);
  shape.lineTo(hw, -hd);
  shape.lineTo(hw, hd);
  shape.lineTo(-hw, hd);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(height - bevel * 2, 0.04),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    curveSegments: 1,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();

  // Normalize top/side UVs cleanly into [0..1] for the stylized tile texture
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const u = (pos.getX(i) + width / 2) / width;
    const v = (pos.getZ(i) + depth / 2) / depth;
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
  return geo;
}

function createRadialGlowTexture(size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(170, 255, 238, 0.95)');
  grad.addColorStop(0.3, 'rgba(42, 255, 208, 0.54)');
  grad.addColorStop(0.65, 'rgba(16, 195, 155, 0.16)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWarmGlowTexture(size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(255, 246, 200, 0.96)');
  grad.addColorStop(0.32, 'rgba(255, 190, 62, 0.62)');
  grad.addColorStop(0.68, 'rgba(235, 132, 24, 0.2)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a lightweight procedural tangent-space normalMap of staggered
 * hand-cut temple masonry blocks with recessed mortar joints, subtle bevels,
 * and discreet cracks (zero external files; applied exclusively to walls,
 * pediment & substructures).
 */
function createWallBrickNormalTexture(size = 256, seed = 73) {
  const rand = createSeededRandom(seed);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Recessed mortar background
  ctx.fillStyle = '#282828';
  ctx.fillRect(0, 0, size, size);

  const rows = [52, 50, 52, 50, 52];
  let y = 0;

  rows.forEach((rh, rowIdx) => {
    let x = rowIdx % 2 === 0 ? 0 : -38;
    while (x < size) {
      const bw = 60 + Math.floor(rand() * 38);
      const baseH = 205 + Math.floor(rand() * 36);
      const pad = 2.5;

      // Soft beveled edge so normal-map catches raking sunlight cleanly
      ctx.fillStyle = `rgb(${baseH - 70}, ${baseH - 70}, ${baseH - 70})`;
      ctx.fillRect(x + pad, y + pad, bw - pad * 2, rh - pad * 2);

      ctx.fillStyle = `rgb(${baseH - 25}, ${baseH - 25}, ${baseH - 25})`;
      ctx.fillRect(x + pad + 2, y + pad + 2, bw - (pad + 2) * 2, rh - (pad + 2) * 2);

      // Raised chiseled stone face
      ctx.fillStyle = `rgb(${baseH}, ${baseH}, ${baseH})`;
      ctx.fillRect(x + pad + 4, y + pad + 4, bw - (pad + 4) * 2, rh - (pad + 4) * 2);

      // Subtle weathered pitting inside blocks
      if (rand() < 0.5) {
        const px = x + 12 + rand() * Math.max(bw - 24, 6);
        const py = y + 12 + rand() * Math.max(rh - 24, 6);
        ctx.fillStyle = 'rgba(110, 110, 110, 0.42)';
        ctx.beginPath();
        ctx.arc(px, py, 2 + rand() * 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      x += bw;
    }
    y += rh;
  });

  // Discreet weathered cracks across a few courses
  ctx.strokeStyle = 'rgba(54, 54, 54, 0.78)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(64, 52); ctx.lineTo(75, 76); ctx.lineTo(68, 98);
  ctx.moveTo(186, 102); ctx.lineTo(199, 128); ctx.lineTo(190, 150);
  ctx.moveTo(118, 154); ctx.lineTo(129, 180); ctx.lineTo(122, 200);
  ctx.stroke();

  // Convert grayscale heightfield to a tangent-space RGB normal map (Sobel)
  const src = ctx.getImageData(0, 0, size, size).data;
  const out = ctx.createImageData(size, size);
  const dst = out.data;
  const strength = 2.6;

  const sampleH = (px, py) => {
    const wx = ((px % size) + size) % size;
    const wy = ((py % size) + size) % size;
    return src[(wy * size + wx) * 4] / 255;
  };

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const tl = sampleH(px - 1, py - 1);
      const t  = sampleH(px,     py - 1);
      const tr = sampleH(px + 1, py - 1);
      const l  = sampleH(px - 1, py);
      const r  = sampleH(px + 1, py);
      const bl = sampleH(px - 1, py + 1);
      const b  = sampleH(px,     py + 1);
      const br = sampleH(px + 1, py + 1);

      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);

      let nx = -dx * strength;
      let ny = dy * strength;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (py * size + px) * 4;
      dst[idx]     = Math.round((nx * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createShockwaveRingTexture(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, half * 0.64, half, half, half);
  grad.addColorStop(0.0, 'rgba(0, 0, 0, 0)');
  grad.addColorStop(0.45, 'rgba(48, 255, 214, 0.35)');
  grad.addColorStop(0.74, 'rgba(185, 255, 244, 0.94)');
  grad.addColorStop(0.88, 'rgba(42, 255, 208, 0.42)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ==========================================================================
   Procedural Web Audio SFX Engine (Sanctuary Reverb, Organic Stone/Bronze,
   Tibetan Quartz Chimes, Harp/Celesta Awakening) + MP3 Background Music
   ========================================================================== */
let audioCtx = null;
let masterGain = null;
let dryBus = null;
let wetBus = null;
let compressorNode = null;
let reverbNode = null;
let stoneNoiseBuffer = null;
let soundEnabled = true;

// MP3 background music controller (looping, mobile autoplay-safe, smooth fades)
const MUSIC_TARGET_VOL = 0.30;
const bgMusic = new Audio('./assets/music.mp3');
bgMusic.loop = true;
bgMusic.preload = 'auto';
bgMusic.volume = 0;

let musicUnlocked = false;
let musicFadeRaf = 0;

function fadeBgMusic(targetVol, durationMs = 150, onDone = null) {
  if (musicFadeRaf) {
    cancelAnimationFrame(musicFadeRaf);
    musicFadeRaf = 0;
  }
  const startVol = bgMusic.volume;
  const delta = targetVol - startVol;
  if (durationMs <= 0 || Math.abs(delta) < 0.002) {
    bgMusic.volume = Math.max(0, Math.min(1, targetVol));
    if (onDone) onDone();
    return;
  }
  const startTime = performance.now();
  function step(now) {
    const t = Math.min(1, (now - startTime) / durationMs);
    const eased = t * (2 - t); // easeOutQuad
    bgMusic.volume = Math.max(0, Math.min(1, startVol + delta * eased));
    if (t < 1) {
      musicFadeRaf = requestAnimationFrame(step);
    } else {
      musicFadeRaf = 0;
      if (onDone) onDone();
    }
  }
  musicFadeRaf = requestAnimationFrame(step);
}

function startBgMusicIfAllowed(fadeMs = 1500) {
  if (!soundEnabled || document.hidden) return;
  musicUnlocked = true;
  if (bgMusic.paused) {
    bgMusic.volume = 0;
    const p = bgMusic.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        if (soundEnabled && !document.hidden) fadeBgMusic(MUSIC_TARGET_VOL, fadeMs);
      }).catch(() => {});
    } else {
      fadeBgMusic(MUSIC_TARGET_VOL, fadeMs);
    }
  } else {
    fadeBgMusic(MUSIC_TARGET_VOL, fadeMs);
  }
}

// Unlock & fade in MP3 music on first user gesture (Android/Chrome autoplay-safe)
function handleFirstAudioGesture() {
  if (!soundEnabled) return;
  startBgMusicIfAllowed(1500);
  window.removeEventListener('pointerdown', handleFirstAudioGesture);
  window.removeEventListener('touchstart', handleFirstAudioGesture);
  window.removeEventListener('keydown', handleFirstAudioGesture);
}
window.addEventListener('pointerdown', handleFirstAudioGesture, { passive: true });
window.addEventListener('touchstart', handleFirstAudioGesture, { passive: true });
window.addEventListener('keydown', handleFirstAudioGesture, { passive: true });

// Auto-pause music when tab/app goes to background, resume cleanly on return
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (musicFadeRaf) {
      cancelAnimationFrame(musicFadeRaf);
      musicFadeRaf = 0;
    }
    if (!bgMusic.paused) bgMusic.pause();
    if (audioCtx && audioCtx.state === 'running') {
      audioCtx.suspend().catch(() => {});
    }
  } else if (soundEnabled && musicUnlocked) {
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    startBgMusicIfAllowed(400);
  }
});

function jitterPitch(pct = 0.04) {
  return 1 + (Math.random() * 2 - 1) * pct;
}

function createSanctuaryImpulse(ctx, duration = 1.85) {
  const rate = ctx.sampleRate;
  const len = Math.floor(rate * duration);
  const impulse = ctx.createBuffer(2, len, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const env = Math.pow(1 - t, 2.65) * (0.85 + 0.15 * Math.sin(i * 0.004 + ch));
      const white = Math.random() * 2 - 1;
      const alpha = 0.34 * (1 - t * 0.72);
      lp += alpha * (white - lp);
      data[i] = lp * env * 0.9;
    }
  }
  return impulse;
}

function setAudioMuted(muted) {
  if (audioCtx && masterGain) {
    const now = audioCtx.currentTime;
    masterGain.gain.setTargetAtTime(muted ? 0.0001 : 0.92, now, 0.045);
  }
  if (muted) {
    fadeBgMusic(0, 150, () => {
      if (!soundEnabled && !bgMusic.paused) bgMusic.pause();
    });
  } else {
    startBgMusicIfAllowed(150);
  }
}

function ensureAudio() {
  if (!soundEnabled) return false;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();

      // Master chain: dryBus + wetBus(ConvolverNode ~1.85s) -> DynamicsCompressorNode -> masterGain -> destination
      compressorNode = audioCtx.createDynamicsCompressor();
      compressorNode.threshold.setValueAtTime(-16, audioCtx.currentTime);
      compressorNode.knee.setValueAtTime(18, audioCtx.currentTime);
      compressorNode.ratio.setValueAtTime(3.5, audioCtx.currentTime);
      compressorNode.attack.setValueAtTime(0.008, audioCtx.currentTime);
      compressorNode.release.setValueAtTime(0.22, audioCtx.currentTime);

      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(soundEnabled ? 0.92 : 0.0001, audioCtx.currentTime);

      dryBus = audioCtx.createGain();
      dryBus.gain.setValueAtTime(0.85, audioCtx.currentTime);

      wetBus = audioCtx.createGain();
      wetBus.gain.setValueAtTime(0.46, audioCtx.currentTime);

      reverbNode = audioCtx.createConvolver();
      reverbNode.buffer = createSanctuaryImpulse(audioCtx, 1.85);

      dryBus.connect(compressorNode);
      wetBus.connect(reverbNode);
      reverbNode.connect(compressorNode);
      compressorNode.connect(masterGain);
      masterGain.connect(audioCtx.destination);

      // Stone friction noise buffer (0.22s warm pink-filtered noise)
      const sLen = Math.floor(audioCtx.sampleRate * 0.22);
      stoneNoiseBuffer = audioCtx.createBuffer(1, sLen, audioCtx.sampleRate);
      const sData = stoneNoiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < sLen; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        sData[i] = (b0 + b1 + b2 + w * 0.18) * 1.4;
      }
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return Boolean(audioCtx);
}

let hapticsEnabled = true;

function triggerHaptic(pattern) {
  if (!soundEnabled || !hapticsEnabled) return;
  const supported = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  console.log('[Haptic]', pattern, 'supported:', Boolean(supported));
  if (supported) {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore unsupported or blocked vibration calls
    }
  }
}

function playStoneClick() {
  if (!ensureAudio() || !stoneNoiseBuffer) return;
  const now = audioCtx.currentTime;
  const p = jitterPitch(0.045);

  // Heavy carved-stone tactile tap
  const src = audioCtx.createBufferSource();
  src.buffer = stoneNoiseBuffer;
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(340 * p, now);
  filter.Q.setValueAtTime(1.6, now);

  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.085, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(dryBus);
  gain.connect(wetBus);
  src.start(now);
  src.stop(now + 0.095);
}

function playMirrorResonance(step) {
  if (!ensureAudio() || !stoneNoiseBuffer) return;
  const now = audioCtx.currentTime;
  const p = jitterPitch(0.038);

  // 1. Heavy, muted carved-stone scraping friction (~220-390 Hz bandpass sweep)
  const src = audioCtx.createBufferSource();
  src.buffer = stoneNoiseBuffer;
  const bp = audioCtx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(225 * p, now);
  bp.frequency.exponentialRampToValueAtTime(385 * p, now + 0.14);
  bp.Q.setValueAtTime(1.5, now);

  const nGain = audioCtx.createGain();
  nGain.gain.setValueAtTime(0.0001, now);
  nGain.gain.linearRampToValueAtTime(0.115, now + 0.026);
  nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

  src.connect(bp);
  bp.connect(nGain);
  nGain.connect(dryBus);
  nGain.connect(wetBus);
  src.start(now);
  src.stop(now + 0.2);

  // 2. Deep, felted patinated-bronze settling resonance as mechanism locks into place
  const bronzeNotes = [110.0, 130.81, 146.83, 174.61]; // dark D-minor low bronze register (A2, C3, D3, F3)
  const f0 = bronzeNotes[((step % 4) + 4) % 4] * p;
  const settleT = now + 0.075;

  const lp = audioCtx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(760, settleT);
  lp.frequency.exponentialRampToValueAtTime(220, settleT + 0.48);
  lp.connect(dryBus);
  lp.connect(wetBus);

  const bodyOsc = audioCtx.createOscillator();
  const bodyGain = audioCtx.createGain();
  bodyOsc.type = 'sine';
  bodyOsc.frequency.setValueAtTime(f0 * 0.95, settleT);
  bodyOsc.frequency.exponentialRampToValueAtTime(f0, settleT + 0.055);
  bodyGain.gain.setValueAtTime(0.0001, settleT);
  bodyGain.gain.linearRampToValueAtTime(0.068, settleT + 0.018);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, settleT + 0.5);
  bodyOsc.connect(bodyGain);
  bodyGain.connect(lp);
  bodyOsc.start(settleT);
  bodyOsc.stop(settleT + 0.52);

  // Muted bronze overtone (~2.76x bell partial, kept dark in the ~300-480 Hz band)
  const bellOsc = audioCtx.createOscillator();
  const bellGain = audioCtx.createGain();
  bellOsc.type = 'sine';
  bellOsc.frequency.setValueAtTime(f0 * 2.76, settleT);
  bellGain.gain.setValueAtTime(0.0001, settleT);
  bellGain.gain.linearRampToValueAtTime(0.011, settleT + 0.012);
  bellGain.gain.exponentialRampToValueAtTime(0.0001, settleT + 0.28);
  bellOsc.connect(bellGain);
  bellGain.connect(lp);
  bellOsc.start(settleT);
  bellOsc.stop(settleT + 0.3);
}

function playQuartzChime(index = 0) {
  triggerHaptic([35, 45, 45]);
  if (!ensureAudio()) return;
  const now = audioCtx.currentTime;
  // Dark D-minor mystical bronze-bowl / smoked-glass register (D4, F4, A4)
  const minorScale = [293.66, 349.23, 440.0];
  const f = minorScale[Math.max(0, Math.min(2, index))] * jitterPitch(0.012);

  const lp = audioCtx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(1350, now);
  lp.frequency.exponentialRampToValueAtTime(520, now + 1.85);
  lp.connect(dryBus);
  lp.connect(wetBus);

  const osc1 = audioCtx.createOscillator();
  const osc2 = audioCtx.createOscillator();
  const osc3 = audioCtx.createOscillator();
  const g1 = audioCtx.createGain();
  const g2 = audioCtx.createGain();
  const g3 = audioCtx.createGain();

  osc1.type = 'sine';
  osc2.type = 'sine';
  osc3.type = 'sine';
  osc1.frequency.setValueAtTime(f, now);
  osc2.frequency.setValueAtTime(f * 1.0045, now); // organic slow beating detune
  osc3.frequency.setValueAtTime(f * 2.756, now);  // dark bronze-bowl partial

  g1.gain.setValueAtTime(0.0001, now);
  g1.gain.linearRampToValueAtTime(0.056, now + 0.04);
  g1.gain.exponentialRampToValueAtTime(0.0001, now + 2.0);

  g2.gain.setValueAtTime(0.0001, now);
  g2.gain.linearRampToValueAtTime(0.026, now + 0.055);
  g2.gain.exponentialRampToValueAtTime(0.0001, now + 1.85);

  g3.gain.setValueAtTime(0.0001, now);
  g3.gain.linearRampToValueAtTime(0.011, now + 0.03);
  g3.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);

  osc1.connect(g1);
  osc2.connect(g2);
  osc3.connect(g3);
  g1.connect(lp);
  g2.connect(lp);
  g3.connect(wetBus);

  osc1.start(now);
  osc2.start(now);
  osc3.start(now);
  osc1.stop(now + 2.05);
  osc2.stop(now + 1.9);
  osc3.stop(now + 1.2);
}

function playQuartzSynergyChord() {
  triggerHaptic([45, 50, 60]);
  if (!ensureAudio()) return;
  const now = audioCtx.currentTime;
  // Deep, mysterious minor/fifth chord (D4 - A4 - F5)
  const chord = [293.66, 440.0, 698.46];

  const lp = audioCtx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(1450, now);
  lp.frequency.exponentialRampToValueAtTime(620, now + 2.3);
  lp.connect(dryBus);
  lp.connect(wetBus);

  chord.forEach((f, idx) => {
    const t = now + idx * 0.095;
    const osc = audioCtx.createOscillator();
    const detuneOsc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    const gDet = audioCtx.createGain();

    osc.type = 'sine';
    detuneOsc.type = 'sine';
    osc.frequency.setValueAtTime(f, t);
    detuneOsc.frequency.setValueAtTime(f * 1.0035, t);

    const peak = 0.042 - idx * 0.005;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.35);

    gDet.gain.setValueAtTime(0.0001, t);
    gDet.gain.linearRampToValueAtTime(peak * 0.42, t + 0.11);
    gDet.gain.exponentialRampToValueAtTime(0.0001, t + 2.15);

    osc.connect(g);
    detuneOsc.connect(gDet);
    g.connect(lp);
    gDet.connect(wetBus);

    osc.start(t);
    detuneOsc.start(t);
    osc.stop(t + 2.4);
    detuneOsc.stop(t + 2.2);
  });
}

function playPortalRelayChime() {
  triggerHaptic([35, 45, 65]);
  if (!ensureAudio()) return;
  const now = audioCtx.currentTime;
  const notes = [392.0, 587.33, 783.99]; // G4 - D5 - G5 resonant relay fifth
  const lp = audioCtx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(1900, now);
  lp.frequency.exponentialRampToValueAtTime(680, now + 1.45);
  lp.connect(dryBus);
  lp.connect(wetBus);

  notes.forEach((f, idx) => {
    const t = now + idx * 0.065;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.052 - idx * 0.008, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.35);
    osc.connect(g);
    g.connect(lp);
    osc.start(t);
    osc.stop(t + 1.4);
  });
}

function playAwakeningMelody() {
  triggerHaptic([50, 60, 60, 70, 120]);
  if (!ensureAudio()) return;
  const now = audioCtx.currentTime;

  // 1. Deep solemn drone pad (D2 + D3) slowly blooming into the sanctuary reverb
  const padLp = audioCtx.createBiquadFilter();
  padLp.type = 'lowpass';
  padLp.frequency.setValueAtTime(420, now);
  padLp.frequency.exponentialRampToValueAtTime(190, now + 3.8);
  padLp.connect(dryBus);
  padLp.connect(wetBus);

  [73.42, 146.83].forEach((f, idx) => {
    const padOsc = audioCtx.createOscillator();
    const padGain = audioCtx.createGain();
    padOsc.type = idx === 0 ? 'sine' : 'triangle';
    padOsc.frequency.setValueAtTime(f, now);
    padGain.gain.setValueAtTime(0.0001, now);
    padGain.gain.linearRampToValueAtTime(idx === 0 ? 0.055 : 0.028, now + 0.65);
    padGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.9);
    padOsc.connect(padGain);
    padGain.connect(padLp);
    padOsc.start(now);
    padOsc.stop(now + 3.95);
  });

  // 2. Three slow, solemn bronze-bell / singing-bowl notes in D minor (D4 - F4 - A4)
  const notes = [
    { f: 293.66, t: 0.08, d: 3.1, v: 0.052 }, // D4
    { f: 349.23, t: 0.62, d: 3.25, v: 0.048 }, // F4
    { f: 440.0, t: 1.24, d: 3.6, v: 0.046 },   // A4
  ];

  const bellLp = audioCtx.createBiquadFilter();
  bellLp.type = 'lowpass';
  bellLp.frequency.setValueAtTime(1400, now);
  bellLp.connect(dryBus);
  bellLp.connect(wetBus);

  notes.forEach(({ f, t, d, v }) => {
    const start = now + t;

    const body = audioCtx.createOscillator();
    const bGain = audioCtx.createGain();
    body.type = 'sine';
    body.frequency.setValueAtTime(f, start);
    bGain.gain.setValueAtTime(0.0001, start);
    bGain.gain.linearRampToValueAtTime(v, start + 0.045);
    bGain.gain.exponentialRampToValueAtTime(0.0001, start + d);
    body.connect(bGain);
    bGain.connect(bellLp);
    body.start(start);
    body.stop(start + d + 0.05);

    const beat = audioCtx.createOscillator();
    const beatGain = audioCtx.createGain();
    beat.type = 'sine';
    beat.frequency.setValueAtTime(f * 1.004, start);
    beatGain.gain.setValueAtTime(0.0001, start);
    beatGain.gain.linearRampToValueAtTime(v * 0.42, start + 0.07);
    beatGain.gain.exponentialRampToValueAtTime(0.0001, start + d * 0.9);
    beat.connect(beatGain);
    beatGain.connect(wetBus);
    beat.start(start);
    beat.stop(start + d * 0.95);

    const over = audioCtx.createOscillator();
    const oGain = audioCtx.createGain();
    over.type = 'sine';
    over.frequency.setValueAtTime(f * 2.756, start); // bronze bell partial
    oGain.gain.setValueAtTime(0.0001, start);
    oGain.gain.linearRampToValueAtTime(v * 0.2, start + 0.025);
    oGain.gain.exponentialRampToValueAtTime(0.0001, start + d * 0.55);
    over.connect(oGain);
    oGain.connect(wetBus);
    over.start(start);
    over.stop(start + d * 0.6);
  });
}

let thunderNoiseBuffer = null;

function ensureThunderBuffer() {
  if (!audioCtx) return null;
  if (thunderNoiseBuffer) return thunderNoiseBuffer;
  const len = Math.floor(audioCtx.sampleRate * 2.6);
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  // Paul Kellet pink-noise approximation for deep, organic thunder rumble
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
    b6 = white * 0.115926;
  }
  thunderNoiseBuffer = buf;
  return buf;
}

function playThunderRumble(intensity = 1.0) {
  if (!ensureAudio()) return;
  const buf = ensureThunderBuffer();
  if (!buf) return;
  const now = audioCtx.currentTime;

  const src = audioCtx.createBufferSource();
  src.buffer = buf;

  const lp = audioCtx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(115 + intensity * 60, now);
  lp.frequency.exponentialRampToValueAtTime(48 + intensity * 14, now + 2.35);
  lp.Q.setValueAtTime(0.85, now);

  const g = audioCtx.createGain();
  const peak = 0.08 + intensity * 0.17;
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(peak, now + (intensity < 0.7 ? 0.28 : 0.12));
  g.gain.exponentialRampToValueAtTime(peak * 0.38, now + 0.9);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);

  src.connect(lp);
  lp.connect(g);
  g.connect(dryBus);
  g.connect(wetBus);
  src.start(now);
  src.stop(now + 2.55);
}

function playRailSlideSound() {
  if (!ensureAudio() || !stoneNoiseBuffer) return;
  const now = audioCtx.currentTime;
  const p = jitterPitch(0.03);

  const src = audioCtx.createBufferSource();
  src.buffer = stoneNoiseBuffer;
  src.loop = true;

  const bp = audioCtx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(195 * p, now);
  bp.frequency.exponentialRampToValueAtTime(290 * p, now + 0.16);
  bp.frequency.exponentialRampToValueAtTime(160 * p, now + 0.3);
  bp.Q.setValueAtTime(1.4, now);

  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.14, now + 0.04);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);

  src.connect(bp);
  bp.connect(g);
  g.connect(dryBus);
  g.connect(wetBus);
  src.start(now);
  src.stop(now + 0.34);
}

function playPressurePlateSound(activated) {
  triggerHaptic([20, 30, 20]);
  if (!ensureAudio() || !stoneNoiseBuffer) return;
  const now = audioCtx.currentTime;

  // Heavy stone mechanism thump + resonant bronze/jade lock
  const src = audioCtx.createBufferSource();
  src.buffer = stoneNoiseBuffer;
  const lp = audioCtx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(activated ? 260 : 210, now);
  lp.frequency.exponentialRampToValueAtTime(95, now + 0.38);

  const nGain = audioCtx.createGain();
  nGain.gain.setValueAtTime(0.0001, now);
  nGain.gain.linearRampToValueAtTime(0.16, now + 0.03);
  nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

  src.connect(lp);
  lp.connect(nGain);
  nGain.connect(dryBus);
  nGain.connect(wetBus);
  src.start(now);
  src.stop(now + 0.44);

  const osc = audioCtx.createOscillator();
  const oGain = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(activated ? 110 : 146.83, now);
  osc.frequency.exponentialRampToValueAtTime(activated ? 146.83 : 98.0, now + 0.32);
  oGain.gain.setValueAtTime(0.0001, now);
  oGain.gain.linearRampToValueAtTime(0.075, now + 0.025);
  oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
  osc.connect(oGain);
  oGain.connect(dryBus);
  oGain.connect(wetBus);
  osc.start(now);
  osc.stop(now + 0.5);
}

/* ==========================================================================
   DOM References, Scene, Renderer & Responsive Isometric Camera
   ========================================================================== */
const container = document.getElementById('canvas-container');
const levelLabelEl = document.getElementById('level-label');
const levelTitleEl = document.getElementById('level-title');
const prevLevelBtn = document.getElementById('prev-level-btn');
const nextLevelBtn = document.getElementById('next-level-btn');
const moveCountEl = document.getElementById('move-count');
const resetBtn = document.getElementById('reset-btn');
const nextBtn = document.getElementById('next-btn');
const soundBtn = document.getElementById('sound-btn');
const soundIconEl = document.getElementById('sound-icon');
const victoryPanel = document.getElementById('victory-panel');
const victoryTextEl = document.getElementById('victory-text');
const hudHintEl = document.getElementById('hud-hint');
const mapBtn = document.getElementById('map-btn');
const worldMenuOverlay = document.getElementById('world-menu-overlay');
const worldMenuBack = document.getElementById('world-menu-back');
const worldMenuClose = document.getElementById('world-menu-close');
const worldMenuTitle = document.getElementById('world-menu-title');
const worldMenuSubtitle = document.getElementById('world-menu-subtitle');
const worldCardsView = document.getElementById('world-cards-view');
const levelGridView = document.getElementById('level-grid-view');
const roomSwitcherEl = document.getElementById('room-switcher');
const roomBtn1 = document.getElementById('room-btn-1');
const roomBtn2 = document.getElementById('room-btn-2');

const dualRoomState = {
  enabled: false,
  activeRoom: 0,
  roomBUnlocked: false,
  roomBBeamActive: false,
  roomBEverIgnited: false,
  camX: 0,
  portalOutHoldTimer: 0,
  relayOut: null,
  relayIn: null,
  transition: {
    active: false,
    phase: 'idle', // 'glow' | 'pan'
    elapsed: 0,
    glowDuration: 0.35,
    panDuration: 1.2,
    fromX: 0,
    toX: 0,
    targetRoom: 0,
    autoIgniteRoomB: false,
  },
};

function updateRoomSwitcherUI() {
  if (!roomSwitcherEl || !roomBtn1 || !roomBtn2) return;
  const visible = dualRoomState.enabled && dualRoomState.roomBUnlocked;
  roomSwitcherEl.hidden = !visible;
  if (!visible) return;
  const isRoomA = dualRoomState.activeRoom === 0;
  roomBtn1.classList.toggle('is-active', isRoomA);
  roomBtn1.setAttribute('aria-pressed', String(isRoomA));
  roomBtn2.classList.toggle('is-active', !isRoomA);
  roomBtn2.setAttribute('aria-pressed', String(!isRoomA));
}

function startRoomCameraPan(targetRoom, duration = 0.85, autoIgniteRoomB = false) {
  const tr = dualRoomState.transition;
  tr.active = true;
  tr.phase = 'pan';
  tr.elapsed = 0;
  tr.panDuration = duration;
  tr.fromX = dualRoomState.camX;
  tr.toX = targetRoom === 1 ? ROOM_B_OFFSET_X : 0;
  tr.targetRoom = targetRoom;
  tr.autoIgniteRoomB = autoIgniteRoomB;
  dualRoomState.activeRoom = targetRoom;
  updateRoomSwitcherUI();
}

if (roomBtn1) {
  roomBtn1.addEventListener('click', () => {
    if (!dualRoomState.enabled || !dualRoomState.roomBUnlocked) return;
    if (dualRoomState.transition.active && dualRoomState.transition.autoIgniteRoomB) return;
    if (dualRoomState.activeRoom === 0 && !dualRoomState.transition.active) return;
    playStoneClick();
    triggerHaptic(18);
    startRoomCameraPan(0, 0.85, false);
  });
}

if (roomBtn2) {
  roomBtn2.addEventListener('click', () => {
    if (!dualRoomState.enabled || !dualRoomState.roomBUnlocked) return;
    if (dualRoomState.transition.active && dualRoomState.transition.autoIgniteRoomB) return;
    if (dualRoomState.activeRoom === 1 && !dualRoomState.transition.active) return;
    playStoneClick();
    triggerHaptic(18);
    startRoomCameraPan(1, 0.85, false);
  });
}

const scene = new THREE.Scene();
scene.background = createSkyGradientTexture();
scene.fog = new THREE.FogExp2(0x32253e, 0.02);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.22;
container.appendChild(renderer.domElement);

// Lightweight procedural IBL via RoomEnvironment + PMREMGenerator (zero external asset)
const pmremGenerator = new THREE.PMREMGenerator(renderer);
const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
scene.environment = envRT.texture;
scene.environmentIntensity = 0.25;
pmremGenerator.dispose();

const CAMERA_RADIUS = 16.0;
const BASE_AZIMUTH = Math.PI / 4;
const BASE_ELEVATION = 0.64;
const LOOK_TARGET = new THREE.Vector3(0, -0.25, 0);

const cameraParallax = {
  targetX: 0,
  targetY: 0,
  currentX: 0,
  currentY: 0,
};

const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 95);

let sunLightRef = null;

function updateCameraPosition(azimuthOffset, elevationOffset) {
  const az = BASE_AZIMUTH + azimuthOffset;
  const el = BASE_ELEVATION + elevationOffset;
  const cosEl = Math.cos(el);
  const panX = dualRoomState.camX;
  camera.position.set(
    panX + Math.sin(az) * cosEl * CAMERA_RADIUS,
    Math.sin(el) * CAMERA_RADIUS,
    Math.cos(az) * cosEl * CAMERA_RADIUS
  );
  LOOK_TARGET.x = panX;
  camera.lookAt(LOOK_TARGET);
  if (sunLightRef) {
    sunLightRef.position.set(14.5 + panX, 7.2, -7.8);
    sunLightRef.target.position.set(panX, 0, 0);
    sunLightRef.target.updateMatrixWorld();
  }
}

function updateCameraFrustum() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const aspect = w / h;
  const isPortrait = aspect < 0.92;

  const halfHeight = isPortrait ? Math.max(6.8, 5.6 / aspect) : 5.95;
  const halfWidth = halfHeight * aspect;
  LOOK_TARGET.y = isPortrait ? 0.65 : 0.15;

  camera.left = -halfWidth;
  camera.right = halfWidth;
  camera.top = halfHeight;
  camera.bottom = -halfHeight;
  camera.updateProjectionMatrix();
  updateCameraPosition(0, 0);
}
updateCameraFrustum();

/* ==========================================================================
   Sunset Warm/Cool Lighting (Peach-Orange Sun vs Lilac-Twilight Sky)
   ========================================================================== */
const hemiLight = new THREE.HemisphereLight(0x7c70a8, 0x4c2d24, 0.52);
scene.add(hemiLight);

// Warm golden peach-orange sunset raking from the right (+X, -Z) casting shadows to the left
const sunLight = new THREE.DirectionalLight(0xffb074, 4.15);
sunLight.position.set(14.5, 7.2, -7.8);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 1024;
sunLight.shadow.mapSize.height = 1024;
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 42;
const shadowBound = 9.2;
sunLight.shadow.camera.left = -shadowBound;
sunLight.shadow.camera.right = shadowBound;
sunLight.shadow.camera.top = shadowBound;
sunLight.shadow.camera.bottom = -shadowBound;
sunLight.shadow.bias = -0.0005;
sunLight.shadow.normalBias = 0.03;
scene.add(sunLight);
scene.add(sunLight.target);
sunLightRef = sunLight;

// Single PointLight in the scene: activates only on the Crystal Lotus
const lotusLight = new THREE.PointLight(0x4affdf, 0, 5.0, 2);
lotusLight.visible = false;
scene.add(lotusLight);

/* ==========================================================================
   PBR Texture Loader (./assets/textures/) & MeshStandardMaterial Palette
   ========================================================================== */
const textureLoader = new THREE.TextureLoader();
const PBR_ANISOTROPY = Math.min(4, renderer.capabilities.getMaxAnisotropy());

/**
 * Loads a 3-map PBR set (*_color.jpg, *_normal.jpg, *_rough.jpg) with
 * SRGBColorSpace strictly on color, RepeatWrapping, moderate anisotropy (4),
 * and seamless solid-color fallback while loading or on error.
 */
/**
 * Composites seamless 512x512 irregular ancient temple stone courses (varied
 * block heights & widths, subtle per-block warmth/luminance shifts, fine
 * hand-wobbled sand-brown joints & discreet upper-edge highlights) at low
 * opacity over wall_color.jpg so natural rock grain stays intact.
 */
function createIrregularWallCompositeTexture(sourceImage, size = 512, seed = 91) {
  const rand = createSeededRandom(seed);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // 1. Preserve 100% of wall_color.jpg natural weathered rock grain
  ctx.drawImage(sourceImage, 0, 0, size, size);

  // 2. Seamless horizontal courses summing to 512px (mix of tall & slender courses)
  const rowHeights = [82, 54, 90, 58, 86, 56, 86];
  let y = 0;

  const drawWobbledLine = (x1, y1, x2, y2, jitter = 1.4) => {
    const steps = 4;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const jx = (rand() - 0.5) * jitter * (Math.abs(y2 - y1) > 0 ? 1 : 0.3);
      const jy = (rand() - 0.5) * jitter * (Math.abs(x2 - x1) > 0 ? 1 : 0.3);
      ctx.lineTo(x1 + (x2 - x1) * t + jx, y1 + (y2 - y1) * t + jy);
    }
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };

  rowHeights.forEach((rh, rIdx) => {
    // Partition row width (512px) into varied monumental + smaller square blocks
    const widths = [];
    let rem = size;
    while (rem > 0) {
      if (rem <= 105) {
        widths.push(rem);
        rem = 0;
      } else {
        const isSmall = rand() < 0.38;
        const w = isSmall
          ? 52 + Math.floor(rand() * 34)
          : 108 + Math.floor(rand() * 64);
        const clamped = Math.min(w, rem - 52);
        widths.push(clamped > 48 ? clamped : rem);
        rem -= widths[widths.length - 1];
      }
    }

    // Random horizontal offset per row so vertical joints never align
    const rowOffset = Math.floor(((rIdx * 137 + rand() * 90) % size));
    let xCursor = rowOffset;

    widths.forEach((bw) => {
      // Slightly stronger per-block luminance / warmth tint for clear masonry contrast
      const isLight = rand() > 0.48;
      const alpha = 0.07 + rand() * 0.105;
      const tintFill = isLight
        ? `rgba(255, 244, 224, ${alpha.toFixed(3)})`
        : `rgba(50, 38, 26, ${alpha.toFixed(3)})`;

      const drawBlockSlice = (bx, sliceW) => {
        ctx.fillStyle = tintFill;
        ctx.fillRect(bx + 1.5, y + 1.5, Math.max(0, sliceW - 3), rh - 3);

        // Discreet upper-edge bevel highlight catching raking sunlight
        ctx.fillStyle = 'rgba(255, 249, 236, 0.24)';
        ctx.fillRect(bx + 2, y + 2, Math.max(0, sliceW - 4), 2.4);
      };

      const startX = xCursor % size;
      if (startX + bw <= size) {
        drawBlockSlice(startX, bw);
      } else {
        const firstPart = size - startX;
        drawBlockSlice(startX, firstPart);
        drawBlockSlice(0, bw - firstPart);
      }

      // Fine irregular vertical joint in warm dark sand-brown (crisper, never black)
      const jx = startX;
      ctx.strokeStyle = 'rgba(42, 30, 20, 0.26)';
      ctx.lineWidth = 4.5;
      drawWobbledLine(jx, y, jx, y + rh, 1.5);

      ctx.strokeStyle = 'rgba(54, 40, 27, 0.62)';
      ctx.lineWidth = 2.2;
      drawWobbledLine(jx, y, jx, y + rh, 1.3);

      xCursor += bw;
    });

    // Fine irregular horizontal course seam (soft AO + warm sand-brown joint)
    ctx.strokeStyle = 'rgba(42, 30, 20, 0.28)';
    ctx.lineWidth = 4.8;
    drawWobbledLine(0, y, size, y, 1.6);

    ctx.strokeStyle = 'rgba(52, 38, 25, 0.64)';
    ctx.lineWidth = 2.4;
    drawWobbledLine(0, y, size, y, 1.4);

    y += rh;
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = PBR_ANISOTROPY;
  tex.needsUpdate = true;
  return tex;
}

function createPbrTextureSet(prefix, setOptions = {}) {
  const basePath = `./assets/textures/${prefix}`;
  const state = {
    color: null,
    normal: null,
    rough: null,
    bindings: [],
  };

  function configureTexture(tex, isColor) {
    if (isColor) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = PBR_ANISOTROPY;
    tex.needsUpdate = true;
    return tex;
  }

  function makeVariantTexture(baseTex, repeat, offset) {
    const rx = repeat[0];
    const ry = repeat[1];
    const ox = offset[0];
    const oy = offset[1];
    if (rx === 1 && ry === 1 && ox === 0 && oy === 0) {
      return baseTex;
    }
    const clone = baseTex.clone();
    clone.repeat.set(rx, ry);
    clone.offset.set(ox, oy);
    clone.needsUpdate = true;
    return clone;
  }

  function applyBinding(binding, channel, baseTex) {
    if (channel === 'normal' && binding.skipNormal) return;
    if (channel === 'color' && binding.skipColor) return;
    const tex =
      channel === 'color' && binding.tileVariant && baseTex.image
        ? createWeatheredTileTexture(baseTex.image, binding.tileVariant, binding.offset, 256)
        : makeVariantTexture(baseTex, binding.repeat, binding.offset);
    if (channel === 'color') {
      binding.material.map = tex;
      binding.material.color.setHex(binding.tintHex);
    } else if (channel === 'normal') {
      binding.material.normalMap = tex;
      binding.material.normalScale.set(binding.normalScale[0], binding.normalScale[1]);
    } else if (channel === 'rough') {
      binding.material.roughnessMap = tex;
      binding.material.roughness = 1.0;
    }
    binding.material.needsUpdate = true;
  }

  function loadChannel(suffix, channel, isColor) {
    textureLoader.load(
      `${basePath}_${suffix}.jpg`,
      (loadedTex) => {
        const tex =
          channel === 'color' && setOptions.transformColor && loadedTex.image
            ? setOptions.transformColor(loadedTex.image)
            : configureTexture(loadedTex, isColor);
        state[channel] = tex;
        for (const binding of state.bindings) {
          applyBinding(binding, channel, tex);
        }
      },
      undefined,
      (err) => {
        console.warn(`[PBR] Fallback couleur unie conservé pour ${basePath}_${suffix}.jpg`, err);
      }
    );
  }

  loadChannel('color', 'color', true);
  loadChannel('normal', 'normal', false);
  loadChannel('rough', 'rough', false);

  return {
    bind(material, options = {}) {
      const binding = {
        material,
        tintHex: options.tintHex ?? 0xffffff,
        repeat: options.repeat ?? [1, 1],
        offset: options.offset ?? [0, 0],
        normalScale: options.normalScale ?? [0.7, 0.7],
        skipNormal: Boolean(options.skipNormal),
        skipColor: Boolean(options.skipColor),
        tileVariant: options.tileVariant || null,
      };
      state.bindings.push(binding);
      if (state.color) applyBinding(binding, 'color', state.color);
      if (state.normal) applyBinding(binding, 'normal', state.normal);
      if (state.rough) applyBinding(binding, 'rough', state.rough);
      return material;
    },
  };
}

const pbrStone = createPbrTextureSet('stone');
const pbrWall = createPbrTextureSet('wall', {
  transformColor: (img) => createIrregularWallCompositeTexture(img, 512, 91),
});
const pbrBronze = createPbrTextureSet('bronze');
const pbrMoss = createPbrTextureSet('moss');

const tileJadeTex = createStylizedTileTexture('#219683', 'rgba(165, 255, 236, 0.4)', 'jade');
tileJadeTex.anisotropy = PBR_ANISOTROPY;

const radialGlowTex = createRadialGlowTexture(128);
const warmGlowTex = createWarmGlowTexture(128);
const shockwaveTex = createShockwaveRingTexture(256);
const waterfallTex = createWaterfallTexture();
const waterRippleTex = createWaterRippleTexture(128);
const waterfallSplashTex = createWaterfallSplashTexture(128);
const wallBrickNormalTex = createWallBrickNormalTexture(256, 73);
wallBrickNormalTex.anisotropy = PBR_ANISOTROPY;

/**
 * Generates a lightweight procedural tangent-space normalMap of 14 smooth
 * concave vertical flutes (cannelures) around a cylindrical column shaft so
 * raking golden sunlight carves every groove and ridge cleanly.
 */
function createFlutedColumnNormalTexture(width = 256, height = 256, fluteCount = 14) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const out = ctx.createImageData(width, height);
  const dst = out.data;

  // Precompute horizontal normal profile across 14 concave flutes with crisp ridges
  const rowNx = new Float32Array(width);
  const rowNz = new Float32Array(width);
  for (let x = 0; x < width; x++) {
    const phase = ((x / width) * fluteCount) % 1; // [0..1] within one flute
    // Concave flute profile: ridge at 0 & 1, deepest trough at 0.5
    // Slope dH/dx is negative on left half (0..0.5), positive on right half (0.5..1)
    let nx = 0;
    const ridgeW = 0.08;
    if (phase < ridgeW || phase > 1 - ridgeW) {
      nx = 0; // flat narrow fillet/ridge between flutes
    } else {
      const t = (phase - ridgeW) / (1 - 2 * ridgeW); // 0..1 inside groove
      nx = Math.cos(t * Math.PI) * 0.82; // smooth semicircular concave slope
    }
    const nz = Math.sqrt(Math.max(0.05, 1 - nx * nx));
    rowNx[x] = nx;
    rowNz[x] = nz;
  }

  // Subtle horizontal stone drum seams & micro-imperfection along Y
  for (let y = 0; y < height; y++) {
    const v = y / height;
    // Two subtle horizontal drum joints at v = 0.33 and v = 0.67
    let ny = 0;
    const d1 = v - 0.33;
    const d2 = v - 0.67;
    if (Math.abs(d1) < 0.014) ny = Math.sin((d1 / 0.014) * Math.PI) * 0.45;
    else if (Math.abs(d2) < 0.014) ny = Math.sin((d2 / 0.014) * Math.PI) * 0.45;

    for (let x = 0; x < width; x++) {
      let nx = rowNx[x];
      let nz = rowNz[x];
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      const nyn = ny * invLen;
      nz *= invLen;

      const idx = (y * width + x) * 4;
      dst[idx]     = Math.round((nx * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((nyn * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = PBR_ANISOTROPY;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Composites readable interior irregular cracks or a carved antique glyph
 * onto a 256x256 slice of stone_color.jpg without darkening tile borders.
 */
function createWeatheredTileTexture(sourceImage, variant, offset, size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Sample a 26% window of stone_color.jpg matching the existing tile scale
  const sw = sourceImage.width * 0.26;
  const sh = sourceImage.height * 0.26;
  const sx = (offset[0] * sourceImage.width) % Math.max(1, sourceImage.width - sw);
  const sy = (offset[1] * sourceImage.height) % Math.max(1, sourceImage.height - sh);
  ctx.drawImage(sourceImage, sx, sy, sw, sh, 0, 0, size, size);

  const drawCrack = (pts) => {
    // Accentuated sunlit micro-bevel lip catching raking light beside the fine dark fissure
    ctx.strokeStyle = 'rgba(255, 250, 236, 0.42)';
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x + 1.4, y + 1.4) : ctx.lineTo(x + 1.4, y + 1.4)));
    ctx.stroke();

    ctx.strokeStyle = 'rgba(54, 41, 29, 0.56)';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
  };

  if (variant === 'cracked') {
    drawCrack([[size - 6, 62], [218, 74], [190, 104], [162, 98], [142, 120]]);
    drawCrack([[58, size - 6], [74, 210], [100, 192], [112, 168]]);
  } else if (variant === 'moss') {
    drawCrack([[6, 142], [40, 150], [66, 132], [92, 144]]);
    drawCrack([[178, 6], [166, 38], [184, 62]]);
  } else if (variant === 'runes') {
    // Readable carved antique symbol inside the tile (#3d2f22)
    const drawGlyph = (off, stroke, lw) => {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(size / 2 + off, size / 2 + off, 54, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(size / 2 + off, 64 + off);
      ctx.lineTo(size / 2 + off, size - 64 + off);
      ctx.moveTo(64 + off, size / 2 + off);
      ctx.lineTo(size - 64 + off, size / 2 + off);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(size / 2 + off, 92 + off);
      ctx.lineTo(size - 92 + off, size / 2 + off);
      ctx.lineTo(size / 2 + off, size - 92 + off);
      ctx.lineTo(92 + off, size / 2 + off);
      ctx.closePath();
      ctx.stroke();
    };
    drawGlyph(1.5, 'rgba(255, 246, 228, 0.2)', 2.0);
    drawGlyph(0, 'rgba(61, 47, 34, 0.48)', 2.4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = PBR_ANISOTROPY;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a 256x256 smoked antique silver-jade mirror disc texture with
 * darkened recessed edges and subtle diagonal reflection bands.
 */
function createMirrorGlassTexture(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size / 2;

  // Smoked silver-jade radial depth (softer center -> darkened rim under bronze bezel)
  const grad = ctx.createRadialGradient(half * 0.92, half * 0.88, size * 0.04, half, half, half);
  grad.addColorStop(0.0, '#5a7274');
  grad.addColorStop(0.55, '#3e5456');
  grad.addColorStop(0.86, '#28383b');
  grad.addColorStop(1.0, '#162124');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Two subtle diagonal specular reflection bands to break flat head-on look
  ctx.save();
  ctx.translate(half, half);
  ctx.rotate(-0.62);

  const sheen1 = ctx.createLinearGradient(0, -48, 0, 12);
  sheen1.addColorStop(0.0, 'rgba(225, 240, 238, 0)');
  sheen1.addColorStop(0.5, 'rgba(225, 240, 238, 0.16)');
  sheen1.addColorStop(1.0, 'rgba(225, 240, 238, 0)');
  ctx.fillStyle = sheen1;
  ctx.fillRect(-size, -48, size * 2, 60);

  const sheen2 = ctx.createLinearGradient(0, 18, 0, 38);
  sheen2.addColorStop(0.0, 'rgba(255, 245, 230, 0)');
  sheen2.addColorStop(0.5, 'rgba(255, 245, 230, 0.22)');
  sheen2.addColorStop(1.0, 'rgba(255, 245, 230, 0)');
  ctx.fillStyle = sheen2;
  ctx.fillRect(-size, 18, size * 2, 20);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = PBR_ANISOTROPY;
  return tex;
}

const mirrorGlassTex = createMirrorGlassTexture(256);

/**
 * Generates a lightweight 256x256 procedural swirling vortex texture for
 * teleportation portals (deep plum/amber rim -> swirling energy -> soft core).
 */
function createPortalVortexTexture(outerHex, midHex, coreHex, size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Deep radial vortex backdrop fading smoothly at the outer bezel
  const bg = ctx.createRadialGradient(half, half, 0, half, half, half);
  bg.addColorStop(0.0, coreHex);
  bg.addColorStop(0.28, midHex);
  bg.addColorStop(0.76, outerHex);
  bg.addColorStop(0.95, outerHex);
  bg.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(half, half, half, 0, Math.PI * 2);
  ctx.fill();

  // Concentric swirling spiral ribbons
  ctx.save();
  ctx.translate(half, half);
  for (let arm = 0; arm < 5; arm++) {
    const baseAngle = (arm / 5) * Math.PI * 2;
    ctx.beginPath();
    for (let s = 0; s <= 36; s++) {
      const t = s / 36;
      const r = 8 + t * (half - 18);
      const a = baseAngle + t * Math.PI * 2.15;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = arm % 2 === 0 ? 'rgba(248, 232, 255, 0.34)' : 'rgba(205, 130, 245, 0.28)';
    ctx.lineWidth = arm % 2 === 0 ? 4.5 : 3.0;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();

  // Soft luminous core bloom
  const core = ctx.createRadialGradient(half, half, 0, half, half, half * 0.42);
  core.addColorStop(0.0, 'rgba(255, 248, 255, 0.92)');
  core.addColorStop(0.45, 'rgba(235, 200, 255, 0.32)');
  core.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(half, half, half * 0.42, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = PBR_ANISOTROPY;
  return tex;
}

/**
 * Generates a 256x256 procedural lotus petal texture (deep turquoise-jade base
 * -> soft cyan-white tip with delicate longitudinal veins) for map & emissiveMap.
 */
function createLotusPetalTexture(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, size, 0, 0);
  grad.addColorStop(0.0, '#0f6460');
  grad.addColorStop(0.35, '#2bb8a8');
  grad.addColorStop(0.72, '#8ef0e4');
  grad.addColorStop(1.0, '#ecfffe');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle longitudinal petal veins radiating from base to tip
  for (let i = -5; i <= 5; i++) {
    const xBase = size * 0.5 + i * 8;
    const xTip = size * 0.5 + i * 22;
    ctx.strokeStyle = i === 0 ? 'rgba(240, 255, 254, 0.36)' : 'rgba(220, 255, 250, 0.2)';
    ctx.lineWidth = i === 0 ? 2.4 : 1.4;
    ctx.beginPath();
    ctx.moveTo(xBase, size);
    ctx.quadraticCurveTo(size * 0.5 + i * 18, size * 0.48, xTip, 0);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(10, 62, 60, 0.14)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(xBase + 2, size);
    ctx.quadraticCurveTo(size * 0.5 + i * 18 + 2, size * 0.48, xTip + 2, 0);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = PBR_ANISOTROPY;
  return tex;
}

/**
 * Generates vertically striated dark bark color + bumpMap textures for roots.
 */
function createRootBarkTextures(width = 128, height = 256, seed = 515) {
  const rand = createSeededRandom(seed);
  const cCanvas = document.createElement('canvas');
  cCanvas.width = width;
  cCanvas.height = height;
  const cCtx = cCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = width;
  bCanvas.height = height;
  const bCtx = bCanvas.getContext('2d');

  cCtx.fillStyle = '#483324';
  cCtx.fillRect(0, 0, width, height);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, width, height);

  for (let i = 0; i < 48; i++) {
    const x = rand() * width;
    const w = 1.2 + rand() * 3.4;
    const isDark = rand() > 0.45;
    const a = 0.18 + rand() * 0.28;
    cCtx.fillStyle = isDark
      ? `rgba(28, 18, 11, ${a.toFixed(2)})`
      : `rgba(110, 82, 58, ${(a * 0.85).toFixed(2)})`;
    cCtx.fillRect(x, 0, w, height);

    bCtx.fillStyle = isDark
      ? `rgba(36, 36, 36, ${(a * 1.4).toFixed(2)})`
      : `rgba(210, 210, 210, ${(a * 1.1).toFixed(2)})`;
    bCtx.fillRect(x, 0, w, height);
  }

  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = PBR_ANISOTROPY;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = PBR_ANISOTROPY;

  return { map, bumpMap };
}

/**
 * Generates a granular organic olive/forest moss texture on canvas (matte).
 */
function createOrganicMossTexture(size = 256, seed = 612) {
  const rand = createSeededRandom(seed);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#445733';
  ctx.fillRect(0, 0, size, size);

  const palette = ['#2d3c21', '#3b4e2b', '#4d6238', '#5e7344', '#6d7f4e', '#364627'];
  for (let i = 0; i < 900; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1.4 + rand() * 4.2;
    ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
    ctx.globalAlpha = 0.35 + rand() * 0.45;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1.0;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = PBR_ANISOTROPY;
  return tex;
}

/**
 * Builds an organically curved, tapered hanging root geometry (replaces straight cones).
 */
function createCurvedRootGeometry(length = 1.9, topRadius = 0.1) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, -length * 0.32, 0.05),
    new THREE.Vector3(-0.06, -length * 0.68, 0.09),
    new THREE.Vector3(0.03, -length, 0.02),
  ]);
  const geo = new THREE.TubeGeometry(curve, 10, topRadius, 6, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = THREE.MathUtils.clamp(-y / length, 0, 1);
    const pt = curve.getPoint(t);
    const taper = Math.max(0.08, 1 - t * 0.92);
    pos.setX(i, pt.x + (pos.getX(i) - pt.x) * taper);
    pos.setZ(i, pt.z + (pos.getZ(i) - pt.z) * taper);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

const lotusPetalTex = createLotusPetalTexture(256);
const rootBarkTex = createRootBarkTextures(128, 256, 515);
const organicMossTex = createOrganicMossTexture(256, 612);
const portalVortexTexA = createPortalVortexTexture('#2b123f', '#b455e6', '#f5e8ff', 256);
const portalVortexTexB = createPortalVortexTexture('#3d190a', '#e88b3a', '#fff2d6', 256);
const flutedColumnNormalTex = createFlutedColumnNormalTexture(256, 256, 14);

const materials = {
  // 4 calm, soft stone-beige PBR tile variants (edge wear, fine cracks & discreet antique runes)
  tilePlain: pbrStone.bind(
    new THREE.MeshStandardMaterial({
      color: 0xc2bcb3,
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.0,
    }),
    { tintHex: 0xd8d7d6, repeat: [0.26, 0.26], offset: [0.04, 0.04], normalScale: [0.25, 0.25], tileVariant: 'plain' }
  ),
  tileCracked: pbrStone.bind(
    new THREE.MeshStandardMaterial({
      color: 0xb8b2a9,
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.0,
    }),
    { tintHex: 0xcfcfce, repeat: [0.26, 0.26], offset: [0.52, 0.1], normalScale: [0.32, 0.32], tileVariant: 'cracked' }
  ),
  tileMoss: pbrStone.bind(
    new THREE.MeshStandardMaterial({
      color: 0xb3b5ab,
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.0,
    }),
    { tintHex: 0xcbd1cc, repeat: [0.26, 0.26], offset: [0.14, 0.56], normalScale: [0.32, 0.32], tileVariant: 'moss' }
  ),
  tileRunes: pbrStone.bind(
    new THREE.MeshStandardMaterial({
      color: 0xc9c3ba,
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.0,
    }),
    { tintHex: 0xdfdedb, repeat: [0.26, 0.26], offset: [0.56, 0.54], normalScale: [0.25, 0.25], tileVariant: 'runes' }
  ),
  // Natural PBR sandstone for stair steps (slightly warmer & deeper #c9b08e than board tiles)
  stairStone: pbrStone.bind(
    new THREE.MeshStandardMaterial({
      color: 0xb69c7a,
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.0,
    }),
    { tintHex: 0xc9b08e, repeat: [0.8, 0.8], offset: [0.12, 0.18], normalScale: [0.35, 0.35] }
  ),
  // Warm dark sand-brown recessed joints between board tiles (softer than black)
  tileGroutBed: new THREE.MeshStandardMaterial({
    color: 0x4e3d2c,
    roughness: 0.96,
    metalness: 0.0,
  }),
  jadeTile: new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tileJadeTex,
    roughness: 0.55,
    metalness: 0.04,
  }),
  // PBR stone with subtle vertical AO for plinths, rocks & cliffs
  vertexPainted: pbrStone.bind(
    new THREE.MeshStandardMaterial({
      color: 0xc0bab1,
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.0,
    }),
    { tintHex: 0xd9d6d2, repeat: [0.85, 0.85], offset: [0.0, 0.0], normalScale: [0.4, 0.4] }
  ),
  // Fluted cylindrical column shafts (stone_color/rough + procedural 14-flute normalMap)
  flutedColumn: pbrStone.bind(
    new THREE.MeshStandardMaterial({
      color: 0xc0bab1,
      vertexColors: true,
      normalMap: flutedColumnNormalTex,
      normalScale: new THREE.Vector2(0.78, 0.78),
      roughness: 0.88,
      metalness: 0.0,
    }),
    { tintHex: 0xd9d6d2, repeat: [1.0, 1.0], offset: [0.0, 0.0], skipNormal: true }
  ),
  // Ancient weathered PBR wall stone (wall_* + subtle irregular ashlar stone courses)
  templeMasonry: pbrWall.bind(
    new THREE.MeshStandardMaterial({
      color: 0xc4beb5,
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.0,
    }),
    { tintHex: 0xebe1d2, repeat: [0.85, 0.85], offset: [0.0, 0.0], normalScale: [0.56, 0.56] }
  ),
  // Solid PBR architectural stone variants (mirror backing, corbels, portal posts)
  stoneDark: pbrStone.bind(
    new THREE.MeshStandardMaterial({
      color: 0x878079,
      roughness: 0.9,
      metalness: 0.0,
    }),
    { tintHex: 0xb0aba5, repeat: [0.6, 0.6], offset: [0.25, 0.25], normalScale: [0.4, 0.4] }
  ),
  stoneMid: pbrStone.bind(
    new THREE.MeshStandardMaterial({
      color: 0xaba59c,
      roughness: 0.88,
      metalness: 0.0,
    }),
    { tintHex: 0xcfcac4, repeat: [0.65, 0.65], offset: [0.1, 0.3], normalScale: [0.4, 0.4] }
  ),
  // Cooler weathered PBR stone for perimeter boulders, cliff underside & floating islands
  cragRock: pbrStone.bind(
    new THREE.MeshStandardMaterial({
      color: 0xaeb2b4,
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.0,
    }),
    { tintHex: 0xbec2c4, repeat: [1.1, 1.1], offset: [0.22, 0.14], normalScale: [0.65, 0.65] }
  ),
  jadeTrim: new THREE.MeshStandardMaterial({
    color: 0x4b786d,
    roughness: 0.48,
    metalness: 0.32,
  }),
  rootWood: new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: rootBarkTex.map,
    bumpMap: rootBarkTex.bumpMap,
    bumpScale: 0.04,
    roughness: 0.92,
    metalness: 0.0,
  }),
  // Granular organic olive/forest matte moss & foliage
  vineGreen: pbrMoss.bind(
    new THREE.MeshStandardMaterial({
      color: 0x8ea175,
      map: organicMossTex,
      roughness: 0.95,
      metalness: 0.0,
    }),
    { skipColor: true, repeat: [1.2, 1.2], offset: [0.0, 0.0], normalScale: [0.45, 0.45] }
  ),
  fernBright: pbrMoss.bind(
    new THREE.MeshStandardMaterial({
      color: 0xa4b888,
      map: organicMossTex,
      roughness: 0.95,
      metalness: 0.0,
    }),
    { skipColor: true, repeat: [1.0, 1.0], offset: [0.35, 0.2], normalScale: [0.42, 0.42] }
  ),
  mossCap: pbrMoss.bind(
    new THREE.MeshStandardMaterial({
      color: 0x85996c,
      map: organicMossTex,
      roughness: 0.95,
      metalness: 0.0,
    }),
    { skipColor: true, repeat: [1.5, 1.5], offset: [0.15, 0.4], normalScale: [0.48, 0.48] }
  ),
  flowerCoral: new THREE.MeshStandardMaterial({
    color: 0xe06d53,
    emissive: 0x3d1208,
    emissiveIntensity: 0.22,
    roughness: 0.62,
    metalness: 0.0,
  }),
  flowerAmber: new THREE.MeshStandardMaterial({
    color: 0xf4a261,
    emissive: 0x422008,
    emissiveIntensity: 0.22,
    roughness: 0.62,
    metalness: 0.0,
  }),
  waterBasin: new THREE.MeshStandardMaterial({
    color: 0x0b4b54,
    emissive: 0x041d22,
    emissiveIntensity: 0.16,
    roughness: 0.06,
    metalness: 0.08,
    transparent: true,
    opacity: 0.68,
  }),
  waterRipples: new THREE.MeshBasicMaterial({
    map: waterRippleTex,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  }),
  waterfall: new THREE.MeshBasicMaterial({
    map: waterfallTex,
    transparent: true,
    opacity: 0.84,
    side: THREE.DoubleSide,
  }),
  snakeJade: new THREE.MeshStandardMaterial({
    color: 0x114a3e,
    roughness: 0.36,
    metalness: 0.18,
  }),
  snakeGold: pbrBronze.bind(
    new THREE.MeshStandardMaterial({
      color: 0xc49545,
      roughness: 0.4,
      metalness: 0.8,
    }),
    { tintHex: 0xf5d696, repeat: [1.0, 1.0], offset: [0.0, 0.0], normalScale: [0.55, 0.55] }
  ),
  // PBR antiqued bronze (metalness: 0.8, roughness driven by bronze_rough.jpg)
  bronze: pbrBronze.bind(
    new THREE.MeshStandardMaterial({
      color: 0xd49a52,
      roughness: 0.42,
      metalness: 0.8,
    }),
    { tintHex: 0xffebd0, repeat: [1.0, 1.0], offset: [0.0, 0.0], normalScale: [0.65, 0.65] }
  ),
  bronzeDark: pbrBronze.bind(
    new THREE.MeshStandardMaterial({
      color: 0x946534,
      roughness: 0.48,
      metalness: 0.8,
    }),
    { tintHex: 0xc29e74, repeat: [1.2, 1.2], offset: [0.3, 0.2], normalScale: [0.65, 0.65] }
  ),
  mirrorGlass: new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: mirrorGlassTex,
    emissive: 0x0b1f1e,
    emissiveIntensity: 0.14,
    roughness: 0.1,
    metalness: 0.9,
    envMapIntensity: 2.2,
  }),
  emitterCrystal: new THREE.MeshStandardMaterial({
    color: 0xfff0c2,
    emissive: 0xffb838,
    emissiveIntensity: 1.55,
    roughness: 0.16,
    metalness: 0.12,
  }),
  quartzCrystal: new THREE.MeshStandardMaterial({
    color: 0xcfeef2,
    emissive: 0x3b8f9c,
    emissiveIntensity: 0.24,
    roughness: 0.08,
    metalness: 0.1,
    envMapIntensity: 1.6,
    flatShading: true,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  }),
  quartzCore: new THREE.MeshBasicMaterial({
    color: 0xfff3c4,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }),
  lotusPetal: new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: lotusPetalTex,
    emissive: 0x3ef5da,
    emissiveMap: lotusPetalTex,
    emissiveIntensity: 0.38,
    roughness: 0.22,
    metalness: 0.1,
    transparent: true,
    opacity: 0.92,
  }),
  lotusCore: new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: lotusPetalTex,
    emissive: 0x62ffe8,
    emissiveMap: lotusPetalTex,
    emissiveIntensity: 0.58,
    roughness: 0.16,
    metalness: 0.14,
    transparent: true,
    opacity: 0.95,
  }),
};

// Shared reusable geometries (cool violet-brown shadow base -> warm sandstone/limestone top)
const sharedGeos = {
  mirrorPlinth: applyVerticalGradient(
    new THREE.CylinderGeometry(0.42, 0.48, 0.14, 8),
    0x574954,
    0xab9b83
  ),
  mirrorCollar: applyVerticalGradient(
    new THREE.CylinderGeometry(0.32, 0.36, 0.12, 8),
    0x61535c,
    0xb8a890
  ),
  mirrorRing: new THREE.TorusGeometry(0.35, 0.052, 10, 24),
  mirrorInnerRing: new THREE.TorusGeometry(0.305, 0.018, 8, 24),
  mirrorPivotArm: new THREE.CylinderGeometry(0.03, 0.042, 0.34, 8),
  mirrorPivotPin: new THREE.SphereGeometry(0.046, 8, 6),
  mirrorFinial: new THREE.OctahedronGeometry(0.052, 0),
  mirrorBacking: new THREE.CylinderGeometry(0.325, 0.325, 0.042, 24),
  mirrorPlate: new THREE.CylinderGeometry(0.302, 0.302, 0.018, 24),
  mirrorChevron: new THREE.ConeGeometry(0.08, 0.14, 4),
  mirrorHoverRing: new THREE.RingGeometry(0.45, 0.54, 16),
  mirrorHitbox: new THREE.CylinderGeometry(0.56, 0.56, 1.08, 8),
  obstacleBase: applyWorldBoxUVs(
    applyVerticalGradient(
      new RoundedBoxGeometry(0.78, 0.2, 0.78, 2, 0.06),
      0x544652,
      0xa89880
    ),
    2.0
  ),
  obstacleShaft: applyVerticalGradient(
    new THREE.CylinderGeometry(0.3, 0.35, 1, 8),
    0x5e5059,
    0xc2b39b
  ),
  obstacleRing: new THREE.CylinderGeometry(0.36, 0.37, 0.07, 8),
  obstacleCap: new THREE.ConeGeometry(0.21, 0.09, 7),
  steleBody: applyWorldBoxUVs(
    applyVerticalGradient(
      new RoundedBoxGeometry(0.56, 1, 0.34, 2, 0.06),
      0x584a54,
      0xc4b59e
    ),
    1.8
  ),
  steleCrest: applyWorldBoxUVs(
    applyVerticalGradient(
      new RoundedBoxGeometry(0.64, 0.14, 0.42, 2, 0.045),
      0x6a5c62,
      0xd8cab2
    ),
    1.8
  ),
  steleGlyph: new THREE.BoxGeometry(0.18, 0.34, 0.37),
  steleMoss: new THREE.DodecahedronGeometry(0.12, 0),
  // Shared low obstacle rubble & slanted broken column geometries (height ~0.85–0.95)
  rubbleBlockMain: applyWorldBoxUVs(
    applyVerticalGradient(new RoundedBoxGeometry(0.52, 0.72, 0.42, 2, 0.045), 0x584a54, 0xcabca6),
    1.8
  ),
  rubbleBlockSide: applyWorldBoxUVs(
    applyVerticalGradient(new RoundedBoxGeometry(0.4, 0.48, 0.44, 2, 0.04), 0x544652, 0xc2b39c),
    1.8
  ),
  rubbleBlockLow: applyWorldBoxUVs(
    applyVerticalGradient(new RoundedBoxGeometry(0.38, 0.28, 0.32, 2, 0.035), 0x5c4e58, 0xcabca6),
    1.8
  ),
  brokenColPlinth: applyWorldBoxUVs(
    applyVerticalGradient(new THREE.CylinderGeometry(0.35, 0.39, 0.1, 8), 0x544652, 0xb8a890),
    1.8
  ),
  brokenColDrum: (() => {
    const geo = applyVerticalGradient(
      new THREE.CylinderGeometry(0.25, 0.28, 0.68, 14),
      0x5e5059,
      0xc8baa2
    );
    // Slant the top rim obliquely to create a natural broken-column fracture
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) > 0.28) {
        pos.setY(i, pos.getY(i) + pos.getX(i) * 0.38);
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  })(),
  brokenColShard: applyVerticalGradient(
    new THREE.CylinderGeometry(0.14, 0.15, 0.32, 12),
    0x5e5059,
    0xc4b59d
  ),
  // Shared portal geometries (lightweight procedural stone/bronze arch + energy veil)
  portalPlinth: applyVerticalGradient(
    new THREE.CylinderGeometry(0.45, 0.5, 0.1, 8),
    0x524552,
    0xa89882
  ),
  portalFloorRing: new THREE.TorusGeometry(0.35, 0.036, 6, 12),
  portalArch: new THREE.TorusGeometry(0.34, 0.048, 6, 12, Math.PI),
  portalPillar: new THREE.CylinderGeometry(0.055, 0.07, 0.56, 6),
  portalVeil: new THREE.CylinderGeometry(0.22, 0.25, 0.72, 10, 1, true),
  portalDisc: new THREE.PlaneGeometry(1.45, 1.45),
  // Shared splitter prism geometries
  splitterPlinth: applyVerticalGradient(
    new THREE.CylinderGeometry(0.44, 0.5, 0.14, 8),
    0x544653,
    0xad9d85
  ),
  splitterCollar: new THREE.CylinderGeometry(0.32, 0.36, 0.08, 8),
  splitterCrystal: new THREE.OctahedronGeometry(0.25, 0),
  splitterInner: new THREE.OctahedronGeometry(0.12, 0),
  splitterDisc: new THREE.PlaneGeometry(1.5, 1.5),
  // Shared lotus geometries (reused across multi-lotus pool)
  lotusOuterStep: applyVerticalGradient(
    new THREE.CylinderGeometry(0.54, 0.58, 0.08, 12),
    0x524551,
    0xa4947c
  ),
  lotusBasin: applyVerticalGradient(
    new THREE.CylinderGeometry(0.44, 0.5, 0.12, 8),
    0x5c4e58,
    0xb7a78f
  ),
  lotusBronzeRim: new THREE.CylinderGeometry(0.4, 0.43, 0.07, 8),
  lotusCoreGeo: new THREE.OctahedronGeometry(0.18, 0),
  lotusInnerGeo: new THREE.OctahedronGeometry(0.14, 0),
  lotusOuterGeo: new THREE.OctahedronGeometry(0.16, 0),
  lotusAuraGeo: new THREE.OctahedronGeometry(0.7, 1),
  lotusSparkleGeo: new THREE.OctahedronGeometry(0.045, 0),
  lotusGroundGeo: new THREE.PlaneGeometry(2.7, 2.7),
  lotusShockGeo: new THREE.PlaneGeometry(1, 1),
  rockBase: applyWorldBoxUVs(
    applyVerticalGradient(
      new THREE.DodecahedronGeometry(0.32, 0),
      0x4f424e,
      0xa2927b
    ),
    1.1
  ),
  floatRock: applyWorldBoxUVs(
    applyVerticalGradient(
      new THREE.DodecahedronGeometry(0.45, 0),
      0x463a4a,
      0x988872
    ),
    1.2
  ),
};
const invisibleHitMat = new THREE.MeshBasicMaterial({ visible: false });

/* ==========================================================================
   Floating 6x6 Sanctuary Island, Hanging Roots, Columns & Golden Dust
   ========================================================================== */
const boardGroup = new THREE.Group();
scene.add(boardGroup);
const boardGroupB = new THREE.Group();
boardGroupB.position.x = ROOM_B_OFFSET_X;
boardGroupB.visible = false;
scene.add(boardGroupB);

const floatingDecor = [];
const goldenDust = [];
const windSwayItems = [];
const templeSnakes = [];
const basinButterflies = [];
const boardTiles = Array.from({ length: GRID_SIZE }, () => new Array(GRID_SIZE).fill(null));
const boardTilesB = Array.from({ length: GRID_SIZE }, () => new Array(GRID_SIZE).fill(null));
const roomBAnim = { braziers: [], crystals: [], splashRing: null, waterSurface: null };
let templeBackdropGroup = null;
let waterSurfaceMesh = null;
let waterRippleRing = null;

function buildFloatingBoard(targetGroup = boardGroup, targetTiles = boardTiles, tileSeed = 512) {
  const totalSpan = GRID_SIZE * TILE_SIZE;

  // Tier 1: Upper carved sandstone cornice
  const corniceGeo = applyWorldBoxUVs(
    applyVerticalGradient(
      new RoundedBoxGeometry(totalSpan + 0.68, 0.32, totalSpan + 0.68, 2, 0.07),
      0x6e5f66,
      0xcabca6
    ),
    2.2
  );
  const cornice = new THREE.Mesh(corniceGeo, materials.templeMasonry);
  cornice.position.y = -0.22;
  cornice.receiveShadow = true;
  cornice.castShadow = true;
  addOutline(cornice, 30);
  targetGroup.add(cornice);

  // Jade architectural trim band
  const inlay = new THREE.Mesh(
    new THREE.BoxGeometry(totalSpan + 0.74, 0.08, totalSpan + 0.74),
    materials.jadeTrim
  );
  inlay.position.y = -0.11;
  targetGroup.add(inlay);

  // Protruding carved stone dentils / corbels around the cornice edges
  const corbelGeo = new THREE.BoxGeometry(0.42, 0.24, 0.22);
  const halfCorbel = totalSpan / 2 + 0.36;
  for (let i = -2; i <= 2; i++) {
    const offset = i * 1.32;
    const cFront = new THREE.Mesh(corbelGeo, materials.stoneDark);
    cFront.position.set(offset, -0.34, halfCorbel);
    targetGroup.add(cFront);

    const cRight = new THREE.Mesh(corbelGeo, materials.stoneDark);
    cRight.rotation.y = Math.PI / 2;
    cRight.position.set(halfCorbel, -0.34, offset);
    targetGroup.add(cRight);
  }

  // Tier 2: Sloped trapezoidal retaining bastion walls (battered sandstone base)
  const bastionRadiusTop = (totalSpan + 0.42) * Math.SQRT1_2;
  const bastionRadiusBot = (totalSpan - 0.55) * Math.SQRT1_2;
  const bastionGeo = applyWorldBoxUVs(
    applyVerticalGradient(
      new THREE.CylinderGeometry(bastionRadiusTop, bastionRadiusBot, 1.05, 4),
      0x544754,
      0xb0a18c
    ),
    2.2
  );
  const bastion = new THREE.Mesh(bastionGeo, materials.templeMasonry);
  bastion.rotation.y = Math.PI / 4;
  bastion.position.y = -0.88;
  bastion.receiveShadow = true;
  bastion.castShadow = true;
  addOutline(bastion, 28);
  targetGroup.add(bastion);

  // Tier 3: Lower stone ledge & deep faceted rocky cliff underside
  const lowerLedgeGeo = applyWorldBoxUVs(
    applyVerticalGradient(
      new RoundedBoxGeometry(totalSpan - 0.2, 0.26, totalSpan - 0.2, 2, 0.065),
      0x483c4c,
      0x918270
    ),
    2.2
  );
  const lowerLedge = new THREE.Mesh(lowerLedgeGeo, materials.vertexPainted);
  lowerLedge.position.y = -1.46;
  addOutline(lowerLedge, 30);
  targetGroup.add(lowerLedge);

  // Organic layered craggy rock cliff underside (replaces simple geometric cone)
  const underMainGeo = applyWorldBoxUVs(
    applyVerticalGradient(
      new THREE.DodecahedronGeometry(2.35, 1),
      0x2b233b,
      0x78695d
    ),
    2.2
  );
  const underMain = new THREE.Mesh(underMainGeo, materials.cragRock);
  underMain.position.set(0, -2.35, 0);
  underMain.scale.set(1.25, 0.72, 1.2);
  underMain.rotation.set(0.18, Math.PI / 5, -0.14);
  targetGroup.add(underMain);

  const underSubGeo = applyWorldBoxUVs(
    applyVerticalGradient(
      new THREE.DodecahedronGeometry(1.45, 0),
      0x312840,
      0x827264
    ),
    2.0
  );
  const underOffsets = [
    [-2.05, -1.85, -1.85, 0.96, 0.74, 0.92],
    [2.15, -1.95, -1.55, 0.88, 0.68, 0.84],
    [-1.75, -2.0, 2.05, 0.94, 0.78, 0.88],
    [1.95, -1.9, 1.95, 0.98, 0.72, 0.94],
    [-0.35, -3.25, 0.25, 0.72, 0.92, 0.68],
    [0.85, -2.75, -0.75, 0.68, 0.82, 0.74],
    [-0.95, -2.65, 0.85, 0.74, 0.76, 0.66],
  ];
  underOffsets.forEach(([x, y, z, sx, sy, sz]) => {
    const chunk = new THREE.Mesh(underSubGeo, materials.cragRock);
    chunk.position.set(x, y, z);
    chunk.scale.set(sx, sy, sz);
    chunk.rotation.set(x * 0.7, y * 0.9, z * 0.6);
    targetGroup.add(chunk);
  });

  // Stone stairs descending from front-left (+Z) and front-right (+X) edges to break square shape
  const stairEdge = totalSpan / 2 + 0.34;
  function addStoneStaircase(cx, cz, rotY) {
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);
    g.rotation.y = rotY;

    for (let s = 0; s < 4; s++) {
      const stepW = 1.75 - s * 0.08;
      const stepY = -0.14 - s * 0.21;
      const stepZ = 0.2 + s * 0.36;

      const stepGeo = applyStairStepShading(
        applyWorldBoxUVs(
          new RoundedBoxGeometry(stepW, 0.2, 0.4, 2, 0.05),
          2.0
        ),
        s
      );
      const step = new THREE.Mesh(stepGeo, materials.stairStone);
      step.position.set(0, stepY - 0.01, stepZ);
      step.castShadow = true;
      step.receiveShadow = true;
      addOutline(step, 28);
      g.add(step);

      // Subtle overhanging rounded stair nosing (nez de marche) casting a micro-shadow on the riser
      const nosingGeo = applyStairStepShading(
        applyWorldBoxUVs(
          new RoundedBoxGeometry(stepW + 0.03, 0.055, 0.45, 2, 0.022),
          2.0
        ),
        s
      );
      const nosing = new THREE.Mesh(nosingGeo, materials.stairStone);
      nosing.position.set(0, stepY + 0.095, stepZ + 0.025);
      nosing.castShadow = true;
      nosing.receiveShadow = true;
      g.add(nosing);

      // Crisp recessed shadow line directly under the overhanging stair nosing
      const underShadow = new THREE.Mesh(
        new THREE.BoxGeometry(stepW + 0.01, 0.018, 0.036),
        materials.tileGroutBed
      );
      underShadow.position.set(0, stepY + 0.06, stepZ + 0.212);
      g.add(underShadow);
    }

    // Stepped stone side balustrades
    [-0.96, 0.96].forEach((bx) => {
      const balGeo = applyWorldBoxUVs(
        applyVerticalGradient(
          new RoundedBoxGeometry(0.24, 0.85, 1.55, 2, 0.05),
          0x60525a,
          0xbcae98
        ),
        2.0
      );
      const bal = new THREE.Mesh(balGeo, materials.templeMasonry);
      bal.position.set(bx, -0.42, 0.72);
      bal.rotation.x = 0.44;
      bal.castShadow = true;
      addOutline(bal, 28);
      g.add(bal);
    });

    targetGroup.add(g);
  }

  addStoneStaircase(0.0, stairEdge, 0);              // Front-left (+Z) grand steps
  addStoneStaircase(stairEdge, 0.55, Math.PI / 2);   // Front-right (+X) side steps

  // Deep ancient curved roots plunging beneath the cliff bastion
  const rootGeo = createCurvedRootGeometry(2.1, 0.11);
  const rootSpecs = [
    [-3.1, -1.05, 2.6, 1.15, 0.12, -0.14],
    [-1.4, -1.25, 3.1, 1.05, -0.08, 0.1],
    [2.5, -1.1, 2.9, 1.25, 0.08, 0.14],
    [3.2, -1.05, -1.8, 1.1, -0.12, -0.1],
    [-2.9, -1.15, -2.5, 1.15, 0.1, 0.12],
    [0.6, -1.45, 2.6, 1.3, -0.06, 0.08],
  ];
  rootSpecs.forEach(([x, y, z, scaleY, rx, rz]) => {
    const root = new THREE.Mesh(rootGeo, materials.rootWood);
    root.position.set(x, y, z);
    root.scale.set(1, scaleY, 1);
    root.rotation.set(rx, x * 1.4, rz);
    targetGroup.add(root);
  });

  // Recessed warm sand-brown joint bed for fine, natural stone seams between tiles
  const groutBed = new THREE.Mesh(
    new THREE.BoxGeometry(totalSpan - 0.02, 0.06, totalSpan - 0.02),
    materials.tileGroutBed
  );
  groutBed.position.y = -0.056;
  groutBed.receiveShadow = true;
  targetGroup.add(groutBed);

  // 6x6 cohesive ancient temple stone pavement (fine joints + subtle per-tile patina variation)
  const tileGeo = createBeveledTileGeometry(TILE_SIZE - 0.034, 0.17, TILE_SIZE - 0.034);
  const jadeFrameGeo = new THREE.BoxGeometry(TILE_SIZE - 0.22, 0.018, TILE_SIZE - 0.22);
  const jadeInlayGeo = new THREE.BoxGeometry(TILE_SIZE - 0.3, 0.025, TILE_SIZE - 0.3);
  const tileRand = createSeededRandom(tileSeed);

  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      const { x, z } = gridToWorld(col, row);
      const isEdge = row === 0 || row === GRID_SIZE - 1 || col === 0 || col === GRID_SIZE - 1;

      // Organic distribution of 4 stone variants + slight random brightness/warmth per tile
      const r = tileRand();
      const mat =
        r < 0.42
          ? materials.tilePlain
          : r < 0.66
            ? materials.tileCracked
            : r < 0.86
              ? materials.tileMoss
              : materials.tileRunes;

      const lum = 0.93 + tileRand() * 0.12;
      const warmth = (tileRand() - 0.5) * 0.05;
      const perTileGeo = cloneGeoWithTint(
        tileGeo,
        Math.min(1.06, lum + warmth),
        Math.min(1.05, lum + warmth * 0.3),
        Math.min(1.04, lum - warmth * 0.65)
      );

      const tile = new THREE.Mesh(perTileGeo, mat);
      const yOffset = (tileRand() * 2 - 1) * 0.008;
      tile.position.set(x, -0.085 + yOffset, z);
      tile.rotation.y = Math.floor(tileRand() * 4) * (Math.PI / 2);

      // Very subtle ruin tilt only on outer border stones
      if (isEdge) {
        tile.rotation.x = (tileRand() * 2 - 1) * 0.011;
        tile.rotation.z = (tileRand() * 2 - 1) * 0.011;
      }

      tile.receiveShadow = true;
      targetGroup.add(tile);
      targetTiles[row][col] = tile;

      // Ancient matte celadon-jade slab inlaid in a soft weathered stone frame
      const isCentralJade = (col === 2 || col === 3) && (row === 2 || row === 3);
      const isThresholdJade = (col === 0 && row === 2) || (col === 5 && row === 2);
      if (isCentralJade || isThresholdJade) {
        const jFrame = new THREE.Mesh(jadeFrameGeo, materials.stoneDark);
        jFrame.position.set(x, 0.002 + yOffset, z);
        jFrame.rotation.x = tile.rotation.x;
        jFrame.rotation.z = tile.rotation.z;
        jFrame.receiveShadow = true;
        targetGroup.add(jFrame);

        const jTile = new THREE.Mesh(jadeInlayGeo, materials.jadeTile);
        jTile.position.set(x, 0.006 + yOffset, z);
        jTile.rotation.x = tile.rotation.x;
        jTile.rotation.z = tile.rotation.z;
        jTile.receiveShadow = true;
        targetGroup.add(jTile);
      }
    }
  }
}

/**
 * Adds natural, deterministic asymmetric foliage to a broken column top:
 * bare weathered stone, 2–3 off-center overhanging moss pads, or trailing ivy
 * hugging the flutes (replaces uniform centered moss "pancakes").
 */
const _ivyLeafGeo = (() => {
  const g = new THREE.ConeGeometry(0.055, 0.14, 4);
  g.scale(1, 1, 0.28);
  return g;
})();

function addOrganicColumnTop(parent, radius, topY, seed) {
  const rand = createSeededRandom(seed);
  const style = rand();

  // ~28%: completely bare weathered stone
  if (style < 0.28) return;

  const padCount = style < 0.72 ? 2 + Math.floor(rand() * 2) : 1 + Math.floor(rand() * 2);
  const baseAng = rand() * Math.PI * 2;
  for (let i = 0; i < padCount; i++) {
    const a = baseAng + (i - 0.5) * (0.65 + rand() * 0.55);
    const dist = radius * (0.48 + rand() * 0.32);
    const pad = new THREE.Mesh(
      sharedGeos.steleMoss,
      i % 2 === 0 ? materials.mossCap : materials.vineGreen
    );
    pad.position.set(Math.cos(a) * dist, topY + 0.015 + rand() * 0.02, Math.sin(a) * dist);
    const sx = 0.55 + rand() * 0.55;
    const sy = 0.22 + rand() * 0.16;
    const sz = 0.5 + rand() * 0.5;
    pad.scale.set(sx, sy, sz);
    pad.rotation.set((rand() - 0.5) * 0.3, a, (rand() - 0.5) * 0.3);
    parent.add(pad);
  }

  // ~28%: add a slender trailing ivy vine descending along the flutes
  if (style >= 0.72) {
    const a = baseAng + (rand() - 0.5) * 0.5;
    const rOut = radius + 0.032;
    const drop = 0.36 + rand() * 0.28;
    const pts = [
      new THREE.Vector3(Math.cos(a) * (radius * 0.65), topY + 0.02, Math.sin(a) * (radius * 0.65)),
      new THREE.Vector3(Math.cos(a) * rOut, topY - 0.04, Math.sin(a) * rOut),
      new THREE.Vector3(Math.cos(a + 0.14) * rOut, topY - drop * 0.55, Math.sin(a + 0.14) * rOut),
      new THREE.Vector3(Math.cos(a - 0.08) * (rOut + 0.01), topY - drop, Math.sin(a - 0.08) * (rOut + 0.01)),
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    const vine = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.018, 5, false), materials.vineGreen);
    parent.add(vine);

    [0.45, 0.82].forEach((t, idx) => {
      const pt = curve.getPoint(t);
      const leaf = new THREE.Mesh(_ivyLeafGeo, idx === 0 ? materials.fernBright : materials.vineGreen);
      leaf.position.copy(pt);
      leaf.rotation.set(0.4, a + idx * 1.3, idx === 0 ? 0.5 : -0.5);
      parent.add(leaf);
    });
  }
}

function buildBrokenColumn(x, z, height, tiltX = 0, tiltZ = 0) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const baseGeo = applyWorldBoxUVs(
    applyVerticalGradient(
      new RoundedBoxGeometry(0.64, 0.18, 0.64, 2, 0.055),
      0x564853,
      0xaa9a82
    ),
    2.0
  );
  const base = new THREE.Mesh(baseGeo, materials.vertexPainted);
  base.position.y = 0.09;
  base.castShadow = true;
  base.receiveShadow = true;
  addOutline(base, 25);
  group.add(base);

  const shaftGeo = applyVerticalGradient(
    new THREE.CylinderGeometry(0.22, 0.26, height, 14),
    0x5e5059,
    0xc4b59d
  );
  const shaft = new THREE.Mesh(shaftGeo, materials.flutedColumn);
  shaft.position.y = 0.18 + height / 2;
  shaft.rotation.set(tiltX, height * 1.3, tiltZ);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  addOutline(shaft, 22);
  group.add(shaft);

  // Carved stone torus molding at base + simple necking collar at top
  const baseMolding = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.3, 0.06, 12),
    materials.stoneMid
  );
  baseMolding.position.y = 0.21;
  baseMolding.castShadow = true;
  group.add(baseMolding);

  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(0.265, 0.275, 0.045, 12),
    materials.bronzeDark
  );
  ring.position.y = 0.26;
  group.add(ring);

  const topCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.245, 0.23, 0.065, 12),
    materials.stoneMid
  );
  topCollar.position.y = 0.18 + height - 0.02;
  topCollar.rotation.set(tiltX, 0, tiltZ);
  topCollar.castShadow = true;
  group.add(topCollar);

  const colSeed = (Math.round(x * 100) * 73856093 ^ Math.round(z * 100) * 19349663) >>> 0;
  addOrganicColumnTop(group, 0.22, 0.18 + height + 0.01, colSeed);

  boardGroup.add(group);
}

function buildRock(x, y, z, scaleX, scaleY, scaleZ, rotY) {
  const rock = new THREE.Mesh(sharedGeos.rockBase, materials.cragRock);
  rock.position.set(x, y, z);
  rock.scale.set(scaleX, scaleY, scaleZ);
  rock.rotation.set(rotY * 0.4, rotY, rotY * 0.2);
  rock.castShadow = true;
  rock.receiveShadow = true;
  boardGroup.add(rock);
}

function buildTempleBackdrop() {
  const edge = (GRID_SIZE * TILE_SIZE) / 2;
  const templeGroup = new THREE.Group();
  templeBackdropGroup = templeGroup;

  // --- Back-Right (-Z) Monumental Temple Wall with Broken Archway, Pediment & Waterfall Basin ---
  const backZ = -edge - 0.52;

  // Raised sandstone terrace behind -Z edge
  const terraceZGeo = applyWorldBoxUVs(
    applyVerticalGradient(
      new RoundedBoxGeometry(GRID_SIZE * TILE_SIZE + 1.4, 0.56, 1.15, 2, 0.07),
      0x665860,
      0xc4b59e
    ),
    2.2
  );
  const terraceZ = new THREE.Mesh(terraceZGeo, materials.templeMasonry);
  terraceZ.position.set(-0.2, 0.02, backZ);
  terraceZ.castShadow = true;
  terraceZ.receiveShadow = true;
  addOutline(terraceZ, 28);
  templeGroup.add(terraceZ);

  // Left & Right Grand Arch Piers on -Z wall
  const pierGeo = applyWorldBoxUVs(
    applyVerticalGradient(
      new RoundedBoxGeometry(0.86, 2.85, 0.72, 2, 0.07),
      0x64565f,
      0xcebfa8
    ),
    2.2
  );
  const leftPier = new THREE.Mesh(pierGeo, materials.templeMasonry);
  leftPier.position.set(-1.35, 1.65, backZ - 0.06);
  leftPier.castShadow = true;
  leftPier.receiveShadow = true;
  addOutline(leftPier, 26);
  templeGroup.add(leftPier);

  const rightPier = new THREE.Mesh(pierGeo, materials.templeMasonry);
  rightPier.position.set(1.55, 1.42, backZ - 0.06);
  rightPier.scale.y = 0.84; // Asymmetric ruined height
  rightPier.castShadow = true;
  rightPier.receiveShadow = true;
  addOutline(rightPier, 26);
  templeGroup.add(rightPier);

  // Sculpted bronze capital on left pier (under lintel)
  const capBandGeo = new THREE.BoxGeometry(0.98, 0.14, 0.82);
  const leftCap = new THREE.Mesh(capBandGeo, materials.bronze);
  leftCap.position.set(-1.35, 3.08, backZ - 0.06);
  addOutline(leftCap, 26);
  templeGroup.add(leftCap);

  // Sculpted 3-tier warm sandstone capital on right ruined pier (bronze trim + moss tufts)
  const rightCrown = new THREE.Group();
  rightCrown.position.set(1.55, 2.62, backZ - 0.06);

  const bronzeTrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.94, 0.06, 0.78),
    materials.bronzeDark
  );
  bronzeTrim.position.y = 0.0;
  rightCrown.add(bronzeTrim);

  const tier1 = new THREE.Mesh(
    applyWorldBoxUVs(
      applyVerticalGradient(new RoundedBoxGeometry(1.04, 0.14, 0.88, 2, 0.045), 0x6c5e64, 0xd1c2aa),
      2.0
    ),
    materials.templeMasonry
  );
  tier1.position.set(0, 0.1, 0);
  tier1.castShadow = true;
  tier1.receiveShadow = true;
  addOutline(tier1, 26);
  rightCrown.add(tier1);

  const tier2 = new THREE.Mesh(
    applyWorldBoxUVs(
      applyVerticalGradient(new RoundedBoxGeometry(1.12, 0.12, 0.94, 2, 0.042), 0x76686c, 0xddd0b8),
      2.0
    ),
    materials.templeMasonry
  );
  tier2.position.set(-0.03, 0.23, 0.02);
  tier2.castShadow = true;
  tier2.receiveShadow = true;
  addOutline(tier2, 26);
  rightCrown.add(tier2);

  const tier3 = new THREE.Mesh(
    applyWorldBoxUVs(
      applyVerticalGradient(new RoundedBoxGeometry(0.68, 0.13, 0.64, 2, 0.045), 0x7c6e70, 0xe4d7c0),
      2.0
    ),
    materials.templeMasonry
  );
  tier3.position.set(-0.14, 0.35, 0.0);
  tier3.rotation.z = 0.06;
  tier3.castShadow = true;
  addOutline(tier3, 26);
  rightCrown.add(tier3);

  const capMossGeo = new THREE.DodecahedronGeometry(0.14, 0);
  [
    { x: 0.32, y: 0.32, z: 0.18, sx: 1.25, sy: 0.34, sz: 1.0, mat: materials.vineGreen },
    { x: 0.22, y: 0.34, z: -0.14, sx: 0.9, sy: 0.3, sz: 0.9, mat: materials.fernBright },
    { x: -0.26, y: 0.43, z: 0.14, sx: 0.85, sy: 0.3, sz: 0.85, mat: materials.fernBright },
  ].forEach((m) => {
    const tuft = new THREE.Mesh(capMossGeo, m.mat);
    tuft.position.set(m.x, m.y, m.z);
    tuft.scale.set(m.sx, m.sy, m.sz);
    rightCrown.add(tuft);
  });

  templeGroup.add(rightCrown);

  // Broken Arch Lintel & Engraved Triangular Pediment (tilted/cracked on right)
  const lintelLeftGeo = applyWorldBoxUVs(
    applyVerticalGradient(
      new RoundedBoxGeometry(2.25, 0.44, 0.78, 2, 0.07),
      0x756669,
      0xdacdb6
    ),
    2.2
  );
  const lintelLeft = new THREE.Mesh(lintelLeftGeo, materials.templeMasonry);
  lintelLeft.position.set(-0.65, 3.36, backZ - 0.06);
  lintelLeft.castShadow = true;
  addOutline(lintelLeft, 26);
  templeGroup.add(lintelLeft);

  // Engraved triangular pediment crest over the broken archway
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-1.45, 0);
  pedShape.lineTo(1.1, 0);
  pedShape.lineTo(0.45, 0.62);
  pedShape.lineTo(-0.15, 0.92);
  pedShape.closePath();
  const pedGeo = applyWorldBoxUVs(
    applyVerticalGradient(
      new THREE.ExtrudeGeometry(pedShape, { depth: 0.56, bevelEnabled: false }),
      0x7d6e6f,
      0xe4d7c0
    ),
    2.2
  );
  pedGeo.translate(0, 0, -0.28);
  const pediment = new THREE.Mesh(pedGeo, materials.templeMasonry);
  pediment.position.set(-0.55, 3.58, backZ - 0.06);
  pediment.castShadow = true;
  addOutline(pediment, 26);
  templeGroup.add(pediment);

  // Recessed dark-stone frame + patinated bronze relief emblem set in the pediment
  const emblemFrame = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.27, 0),
    materials.stoneDark
  );
  emblemFrame.scale.set(1, 1, 0.25);
  emblemFrame.position.set(-0.68, 3.98, backZ + 0.23);
  templeGroup.add(emblemFrame);

  const emblem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.21, 0),
    materials.bronzeDark
  );
  emblem.scale.set(1, 1, 0.32);
  emblem.position.set(-0.68, 3.98, backZ + 0.26);
  templeGroup.add(emblem);

  // Lower ruined side wall extending from right pier
  const sideWallZGeo = applyWorldBoxUVs(
    applyVerticalGradient(
      new RoundedBoxGeometry(1.55, 1.45, 0.58, 2, 0.07),
      0x64565f,
      0xc4b59e
    ),
    2.2
  );
  const sideWallZ = new THREE.Mesh(sideWallZGeo, materials.templeMasonry);
  sideWallZ.position.set(2.75, 0.95, backZ - 0.08);
  sideWallZ.castShadow = true;
  sideWallZ.receiveShadow = true;
  addOutline(sideWallZ, 26);
  templeGroup.add(sideWallZ);

  // --- Calm Turquoise Water Basin & Animated Mini Waterfall under the Archway ---
  const basinWallGeo = applyWorldBoxUVs(
    applyVerticalGradient(
      new RoundedBoxGeometry(2.15, 0.32, 0.82, 2, 0.06),
      0x584a54,
      0xac9d86
    ),
    2.0
  );
  const basinFrame = new THREE.Mesh(basinWallGeo, materials.vertexPainted);
  basinFrame.position.set(0.1, 0.16, backZ + 0.18);
  addOutline(basinFrame, 28);
  templeGroup.add(basinFrame);

  waterSurfaceMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.88, 0.62),
    materials.waterBasin
  );
  waterSurfaceMesh.rotation.x = -Math.PI / 2;
  waterSurfaceMesh.position.set(0.1, 0.33, backZ + 0.18);
  templeGroup.add(waterSurfaceMesh);

  // Animated procedural ripple & soft foam layer shimmering across the basin surface
  const waterRippleOverlay = new THREE.Mesh(
    new THREE.PlaneGeometry(1.86, 0.6),
    materials.waterRipples
  );
  waterRippleOverlay.rotation.x = -Math.PI / 2;
  waterRippleOverlay.position.set(0.1, 0.336, backZ + 0.18);
  templeGroup.add(waterRippleOverlay);

  // Sculpted stone fountain stele + carved bronze/stone channel spout anchored under the archway
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0.1, 0, backZ - 0.14);

  const stele = new THREE.Mesh(
    applyWorldBoxUVs(
      applyVerticalGradient(new RoundedBoxGeometry(1.18, 1.72, 0.36, 2, 0.065), 0x5c4f59, 0xc4b59e),
      2.0
    ),
    materials.templeMasonry
  );
  stele.position.set(0, 1.12, 0);
  stele.castShadow = true;
  stele.receiveShadow = true;
  addOutline(stele, 26);
  fountainGroup.add(stele);

  const steleCap = new THREE.Mesh(
    applyWorldBoxUVs(
      applyVerticalGradient(new RoundedBoxGeometry(1.32, 0.16, 0.46, 2, 0.048), 0x6e6066, 0xd8cab2),
      2.0
    ),
    materials.templeMasonry
  );
  steleCap.position.set(0, 2.04, 0.02);
  steleCap.castShadow = true;
  addOutline(steleCap, 26);
  fountainGroup.add(steleCap);

  // Carved bronze & stone gargoyle medallion + projecting water channel trough
  const medallion = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.28, 0.12, 8),
    materials.bronzeDark
  );
  medallion.rotation.x = Math.PI / 2;
  medallion.position.set(0, 1.58, 0.2);
  addOutline(medallion, 24);
  fountainGroup.add(medallion);

  const channelBase = new THREE.Mesh(
    applyVerticalGradient(new THREE.BoxGeometry(0.36, 0.1, 0.44), 0x62545d, 0xbfb098),
    materials.vertexPainted
  );
  channelBase.position.set(0, 1.48, 0.34);
  addOutline(channelBase, 26);
  fountainGroup.add(channelBase);

  [-0.15, 0.15].forEach((sideX) => {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.12, 0.44),
      materials.bronze
    );
    rail.position.set(sideX, 1.56, 0.34);
    addOutline(rail, 26);
    fountainGroup.add(rail);
  });

  // Glowing turquoise water strip inside the spout channel
  const channelWater = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.4),
    materials.waterBasin
  );
  channelWater.rotation.x = -Math.PI / 2;
  channelWater.position.set(0, 1.54, 0.35);
  fountainGroup.add(channelWater);

  templeGroup.add(fountainGroup);

  // Animated vertical turquoise waterfall ribbon spilling cleanly out of the spout mouth
  const waterfallMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.25, 1.24),
    materials.waterfall
  );
  waterfallMesh.position.set(0.1, 0.94, backZ + 0.4);
  templeGroup.add(waterfallMesh);

  // Soft diffused white foam splash where the waterfall enters the basin
  waterRippleRing = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.56),
    new THREE.MeshBasicMaterial({
      map: waterfallSplashTex,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
  );
  waterRippleRing.rotation.x = -Math.PI / 2;
  waterRippleRing.position.set(0.1, 0.342, backZ + 0.4);
  templeGroup.add(waterRippleRing);

  // --- Back-Left (-X) Monumental Ruined Wall & Fluted Standing/Fallen Columns ---
  const backX = -edge - 0.52;

  const terraceXGeo = applyWorldBoxUVs(
    applyVerticalGradient(
      new RoundedBoxGeometry(1.15, 0.56, GRID_SIZE * TILE_SIZE + 0.6, 2, 0.07),
      0x665860,
      0xc4b59e
    ),
    2.2
  );
  const terraceX = new THREE.Mesh(terraceXGeo, materials.templeMasonry);
  terraceX.position.set(backX, 0.02, 0.2);
  terraceX.castShadow = true;
  terraceX.receiveShadow = true;
  addOutline(terraceX, 28);
  templeGroup.add(terraceX);

  // Back-left stepped ruined wall
  const wallXGeo = applyWorldBoxUVs(
    applyVerticalGradient(
      new RoundedBoxGeometry(0.62, 2.35, 2.65, 2, 0.07),
      0x63555e,
      0xcabca6
    ),
    2.2
  );
  const wallX = new THREE.Mesh(wallXGeo, materials.templeMasonry);
  wallX.position.set(backX - 0.1, 1.42, -1.65);
  wallX.castShadow = true;
  wallX.receiveShadow = true;
  addOutline(wallX, 26);
  templeGroup.add(wallX);

  // Standing fluted columns (12-sided warm limestone shafts with bronze rings) along -X colonnade
  function addFlutedColumn(cx, cz, h, broken = false) {
    const colG = new THREE.Group();
    colG.position.set(cx, 0.28, cz);

    const colBase = new THREE.Mesh(
      applyWorldBoxUVs(
        applyVerticalGradient(new RoundedBoxGeometry(0.72, 0.22, 0.72, 2, 0.06), 0x564853, 0xaa9a82),
        2.0
      ),
      materials.vertexPainted
    );
    colBase.position.y = 0.11;
    colBase.castShadow = true;
    addOutline(colBase, 26);
    colG.add(colBase);

    const shaft = new THREE.Mesh(
      applyVerticalGradient(new THREE.CylinderGeometry(0.25, 0.29, h, 14), 0x61535c, 0xccc0a8),
      materials.flutedColumn
    );
    shaft.position.y = 0.22 + h / 2;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    addOutline(shaft, 18);
    colG.add(shaft);

    const baseStoneRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.31, 0.33, 0.06, 14),
      materials.stoneMid
    );
    baseStoneRing.position.y = 0.25;
    baseStoneRing.castShadow = true;
    colG.add(baseStoneRing);

    const bRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.31, 0.055, 14),
      materials.bronze
    );
    bRing.position.y = 0.31;
    colG.add(bRing);

    if (!broken) {
      // Sculpted 2-tier warm sandstone capital + thin bronze trim + moss tuft
      const colCrown = new THREE.Group();
      colCrown.position.y = 0.22 + h;

      const cBronze = new THREE.Mesh(
        new THREE.BoxGeometry(0.64, 0.055, 0.64),
        materials.bronzeDark
      );
      cBronze.position.y = 0.025;
      colCrown.add(cBronze);

      const cTier1 = new THREE.Mesh(
        applyWorldBoxUVs(
          applyVerticalGradient(new RoundedBoxGeometry(0.74, 0.12, 0.74, 2, 0.042), 0x6a5c62, 0xd1c2aa),
          2.0
        ),
        materials.templeMasonry
      );
      cTier1.position.y = 0.11;
      cTier1.castShadow = true;
      cTier1.receiveShadow = true;
      addOutline(cTier1, 26);
      colCrown.add(cTier1);

      const cTier2 = new THREE.Mesh(
        applyWorldBoxUVs(
          applyVerticalGradient(new RoundedBoxGeometry(0.84, 0.1, 0.84, 2, 0.038), 0x74666a, 0xddd0b8),
          2.0
        ),
        materials.templeMasonry
      );
      cTier2.position.set(0.02, 0.22, -0.02);
      cTier2.castShadow = true;
      cTier2.receiveShadow = true;
      addOutline(cTier2, 26);
      colCrown.add(cTier2);

      const cMoss1 = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.12, 0),
        materials.vineGreen
      );
      cMoss1.position.set(0.2, 0.29, 0.16);
      cMoss1.scale.set(1.25, 0.5, 1.0);
      const cMoss2 = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.09, 0),
        materials.fernBright
      );
      cMoss2.position.set(-0.16, 0.28, -0.14);
      cMoss2.scale.set(1.0, 0.45, 0.9);
      colCrown.add(cMoss1, cMoss2);

      colG.add(colCrown);
    } else {
      const brokenCollar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.275, 0.26, 0.065, 14),
        materials.stoneMid
      );
      brokenCollar.position.y = 0.22 + h - 0.02;
      brokenCollar.castShadow = true;
      colG.add(brokenCollar);

      const fSeed = (Math.round(cx * 100) * 83492791 ^ Math.round(cz * 100) * 2971215073) >>> 0;
      addOrganicColumnTop(colG, 0.25, 0.22 + h + 0.015, fSeed);
    }

    templeGroup.add(colG);
  }

  addFlutedColumn(backX + 0.04, -3.45, 2.75, false);
  addFlutedColumn(backX + 0.04, 0.55, 2.35, true);
  addFlutedColumn(backX + 0.04, 2.55, 1.25, true);

  // Fallen fluted column resting dramatically near back-left edge
  const fallenCol = new THREE.Mesh(
    applyVerticalGradient(new THREE.CylinderGeometry(0.24, 0.25, 1.35, 14), 0x5d4f58, 0xc3b49c),
    materials.flutedColumn
  );
  fallenCol.position.set(backX + 0.08, 0.5, 1.62);
  fallenCol.rotation.set(Math.PI / 2, 0.2, 0.22);
  fallenCol.castShadow = true;
  addOutline(fallenCol, 20);
  templeGroup.add(fallenCol);

  // --- Fallen Stone Rubble & Weathered Debris at Wall Bases & Unused Corners ---
  const rubbleSpecs = [
    { x: backX + 0.42, y: 0.36, z: -2.25, sx: 0.34, sy: 0.22, sz: 0.28, ry: 0.5 },
    { x: backX + 0.36, y: 0.32, z: -1.35, sx: 0.26, sy: 0.18, sz: 0.32, ry: 1.4 },
    { x: backX + 0.45, y: 0.34, z: -0.68, sx: 0.22, sy: 0.16, sz: 0.22, ry: 2.3 },
    { x: backX + 0.35, y: 0.35, z: 2.05, sx: 0.32, sy: 0.2, sz: 0.26, ry: 0.9 },
    { x: 2.25, y: 0.35, z: backZ + 0.38, sx: 0.34, sy: 0.2, sz: 0.28, ry: 1.8 },
    { x: -2.2, y: 0.34, z: backZ + 0.36, sx: 0.28, sy: 0.18, sz: 0.24, ry: 0.4 },
  ];
  const rubbleGeo = applyVerticalGradient(
    new THREE.BoxGeometry(1, 1, 1),
    0x64565f,
    0xc6b7a0
  );
  rubbleSpecs.forEach((r) => {
    const blk = new THREE.Mesh(rubbleGeo, materials.templeMasonry);
    blk.position.set(r.x, r.y, r.z);
    blk.scale.set(r.sx, r.sy, r.sz);
    blk.rotation.set(0.12, r.ry, -0.08);
    blk.castShadow = true;
    blk.receiveShadow = true;
    addOutline(blk, 28);
    templeGroup.add(blk);
  });

  // --- Helical Climbing Vine Wrapping Around the Standing Left Fluted Column ---
  const coilPts = [];
  const coilColX = backX + 0.04;
  const coilColZ = -3.45;
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const a = t * Math.PI * 3.2;
    coilPts.push(
      new THREE.Vector3(
        coilColX + Math.cos(a) * 0.31,
        0.42 + t * 2.45,
        coilColZ + Math.sin(a) * 0.31
      )
    );
  }
  const coilCurve = new THREE.CatmullRomCurve3(coilPts);
  const coilMesh = new THREE.Mesh(
    new THREE.TubeGeometry(coilCurve, 18, 0.028, 5, false),
    materials.vineGreen
  );
  templeGroup.add(coilMesh);

  const coilLeafGeo = new THREE.ConeGeometry(0.085, 0.24, 4);
  coilLeafGeo.scale(1, 1, 0.28);
  const coilFlowerGeo = new THREE.OctahedronGeometry(0.065, 0);
  [0.2, 0.4, 0.6, 0.8, 0.94].forEach((t, idx) => {
    const pt = coilCurve.getPoint(t);
    const leaf = new THREE.Mesh(
      coilLeafGeo,
      idx % 2 === 0 ? materials.fernBright : materials.vineGreen
    );
    leaf.position.copy(pt);
    leaf.rotation.set(0.45, idx * 1.9, idx % 2 === 0 ? 0.6 : -0.6);
    templeGroup.add(leaf);

    if (idx === 1 || idx === 3) {
      const blossom = new THREE.Mesh(
        coilFlowerGeo,
        idx === 1 ? materials.flowerCoral : materials.flowerAmber
      );
      blossom.position.set(pt.x + 0.05, pt.y + 0.03, pt.z + 0.05);
      templeGroup.add(blossom);
    }
  });

  boardGroup.add(templeGroup);
}

function buildSanctuaryDecor() {
  const edge = (GRID_SIZE * TILE_SIZE) / 2 + 0.18;

  // Front corner broken columns (back corners now framed by the monumental temple)
  buildBrokenColumn(edge + 0.12, -edge - 0.05, 1.08, -0.06, 0.04);
  buildBrokenColumn(-edge - 0.12, edge + 0.08, 0.84, 0.07, 0.03);
  buildBrokenColumn(edge + 0.14, edge + 0.1, 0.58, -0.04, -0.06);

  buildRock(-edge + 0.45, 0.12, -edge - 0.12, 1.2, 0.7, 1.0, 0.4);
  buildRock(edge + 0.12, 0.1, -1.35, 1.1, 0.75, 0.85, 2.2);
  buildRock(edge + 0.16, 0.12, 2.05, 1.0, 0.6, 1.25, 0.8);
  buildRock(-2.05, 0.08, edge + 0.14, 1.3, 0.55, 0.9, 1.7);
  buildRock(1.95, 0.1, edge + 0.16, 0.85, 0.65, 0.9, 2.8);

  const floatSpecs = [
    { x: -6.4, y: -0.55, z: -2.6, s: 1.35, speed: 0.9, phase: 0.2, hasCrystal: true },
    { x: 5.8, y: 0.1, z: -3.6, s: 1.05, speed: 1.1, phase: 1.7, hasCrystal: false },
    { x: -5.4, y: -0.75, z: 3.8, s: 1.2, speed: 0.8, phase: 3.1, hasCrystal: false },
    { x: 5.9, y: -0.6, z: 3.1, s: 1.4, speed: 1.0, phase: 4.5, hasCrystal: true },
    { x: 0.8, y: -1.1, z: -6.8, s: 1.15, speed: 0.75, phase: 2.3, hasCrystal: true },
  ];

  const floatMossGeo = new THREE.SphereGeometry(0.34, 8, 6);
  const floatBladeGeo = new THREE.ConeGeometry(0.045, 0.24, 4);
  floatBladeGeo.translate(0, 0.12, 0);
  floatBladeGeo.scale(1, 1, 0.28);
  const floatRootGeo = createCurvedRootGeometry(0.65, 0.028);

  floatSpecs.forEach((spec, idx) => {
    const g = new THREE.Group();
    g.position.set(spec.x, spec.y, spec.z);

    // Organic layered 3-rock crag cluster with cool weathered PBR stone
    const rock = new THREE.Mesh(sharedGeos.floatRock, materials.cragRock);
    rock.scale.set(spec.s * 1.05, spec.s * 0.54, spec.s * 0.96);
    rock.rotation.set(spec.phase, spec.phase * 1.2, 0.18);
    g.add(rock);

    const subRock1 = new THREE.Mesh(sharedGeos.rockBase, materials.cragRock);
    subRock1.scale.set(spec.s * 0.82, spec.s * 0.68, spec.s * 0.78);
    subRock1.position.set(0.18 * spec.s, -0.14 * spec.s, -0.12 * spec.s);
    subRock1.rotation.set(0.4, spec.phase + 1.1, -0.25);
    g.add(subRock1);

    const subRock2 = new THREE.Mesh(sharedGeos.rockBase, materials.cragRock);
    subRock2.scale.set(spec.s * 0.66, spec.s * 0.76, spec.s * 0.7);
    subRock2.position.set(-0.16 * spec.s, -0.2 * spec.s, 0.14 * spec.s);
    subRock2.rotation.set(-0.3, spec.phase + 2.3, 0.32);
    g.add(subRock2);

    // Fine curved dangling roots / tendrils beneath each floating island
    for (let r = 0; r < 3; r++) {
      const ang = spec.phase + r * 2.1;
      const root = new THREE.Mesh(floatRootGeo, r === 0 ? materials.vineGreen : materials.rootWood);
      root.position.set(Math.cos(ang) * 0.16 * spec.s, -0.18 * spec.s, Math.sin(ang) * 0.16 * spec.s);
      root.scale.set(1, (0.75 + (r % 2) * 0.4) * spec.s, 1);
      root.rotation.set((r - 1) * 0.08, ang, (r - 1) * 0.06);
      g.add(root);
    }

    // Soft flattened PBR moss cushion hugging the rock
    const mossMain = new THREE.Mesh(floatMossGeo, materials.mossCap);
    mossMain.scale.set(spec.s * 0.98, spec.s * 0.22, spec.s * 0.92);
    mossMain.position.set(0, 0.2 * spec.s, 0);
    g.add(mossMain);

    const mossAccent = new THREE.Mesh(floatMossGeo, materials.fernBright);
    mossAccent.scale.set(spec.s * 0.56, spec.s * 0.16, spec.s * 0.52);
    mossAccent.position.set(0.11 * spec.s, 0.23 * spec.s, 0.08 * spec.s);
    g.add(mossAccent);

    // Small sandstone pebble + tiny 3-blade grass tuft
    const pebble = new THREE.Mesh(sharedGeos.rockBase, materials.vertexPainted);
    pebble.scale.set(0.32 * spec.s, 0.22 * spec.s, 0.28 * spec.s);
    pebble.position.set(-0.14 * spec.s, 0.3 * spec.s, -0.06 * spec.s);
    pebble.rotation.y = spec.phase;
    g.add(pebble);

    const tuft = new THREE.Group();
    tuft.position.set(0.1 * spec.s, 0.3 * spec.s, -0.05 * spec.s);
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(
        floatBladeGeo,
        b % 2 === 0 ? materials.fernBright : materials.vineGreen
      );
      blade.rotation.y = (b / 3) * Math.PI * 2 + idx;
      blade.rotation.x = 0.38;
      blade.scale.setScalar(spec.s * 0.78);
      tuft.add(blade);
    }
    g.add(tuft);

    if (spec.hasCrystal) {
      const shard = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 0),
        materials.lotusPetal
      );
      shard.scale.set(0.68, 1.55, 0.68);
      shard.position.set(-0.02 * spec.s, 0.44 * spec.s, 0.08 * spec.s);
      g.add(shard);
    }

    scene.add(g);
    floatingDecor.push({
      group: g,
      baseY: spec.y,
      speed: spec.speed,
      phase: spec.phase,
    });
  });
}

function buildRoomBDecor() {
  const edge = (GRID_SIZE * TILE_SIZE) / 2;
  const decorGroup = new THREE.Group();
  boardGroupB.add(decorGroup);

  // 1. Back-right (-Z) & Back-left (-X) carved sandstone terraces (strictly outside 6x6 grid)
  const backZ = -edge - 0.52;
  const backX = -edge - 0.52;

  const terraceZ = new THREE.Mesh(
    applyWorldBoxUVs(
      applyVerticalGradient(
        new RoundedBoxGeometry(GRID_SIZE * TILE_SIZE + 1.1, 0.46, 1.05, 2, 0.065),
        0x665860,
        0xc4b59e
      ),
      2.2
    ),
    materials.templeMasonry
  );
  terraceZ.position.set(0.05, 0.0, backZ);
  terraceZ.castShadow = true;
  terraceZ.receiveShadow = true;
  decorGroup.add(terraceZ);

  const terraceX = new THREE.Mesh(
    applyWorldBoxUVs(
      applyVerticalGradient(
        new RoundedBoxGeometry(1.05, 0.46, GRID_SIZE * TILE_SIZE + 0.5, 2, 0.065),
        0x665860,
        0xc4b59e
      ),
      2.2
    ),
    materials.templeMasonry
  );
  terraceX.position.set(backX, 0.0, 0.2);
  terraceX.castShadow = true;
  terraceX.receiveShadow = true;
  decorGroup.add(terraceX);

  // 2. Broken ruined stone murets along -Z and -X (leaving an open framing niche behind portalIn)
  const muretSpecs = [
    // Back-right (-Z) broken walls
    { x: -2.15, y: 0.92, z: backZ - 0.14, w: 2.05, h: 1.48, d: 0.54 },
    { x: -1.3, y: 0.68, z: backZ - 0.14, w: 0.72, h: 0.98, d: 0.52 },
    { x: 2.35, y: 0.84, z: backZ - 0.14, w: 1.75, h: 1.32, d: 0.52 },
    // Back-left (-X) broken murets flanking portalIn
    { x: backX - 0.14, y: 0.98, z: -2.2, w: 0.54, h: 1.62, d: 1.95 },
    { x: backX - 0.14, y: 0.66, z: 2.35, w: 0.52, h: 0.96, d: 1.45 },
  ];
  muretSpecs.forEach((m) => {
    const mesh = new THREE.Mesh(
      applyWorldBoxUVs(
        applyVerticalGradient(new RoundedBoxGeometry(m.w, m.h, m.d, 2, 0.06), 0x62545d, 0xcabca6),
        2.2
      ),
      materials.templeMasonry
    );
    mesh.position.set(m.x, m.y, m.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    decorGroup.add(mesh);
  });

  // 3. Carved stone balustrade along the open central section of -Z
  const balGroup = new THREE.Group();
  balGroup.position.set(-0.2, 0.24, backZ - 0.08);
  const railGeo = applyWorldBoxUVs(
    applyVerticalGradient(new RoundedBoxGeometry(1.95, 0.11, 0.26, 2, 0.03), 0x6c5e66, 0xd4c6ae),
    2.0
  );
  const topRail = new THREE.Mesh(railGeo, materials.templeMasonry);
  topRail.position.y = 0.54;
  topRail.castShadow = true;
  balGroup.add(topRail);

  const postGeo = new THREE.BoxGeometry(0.14, 0.5, 0.16);
  [-0.78, -0.38, 0.02, 0.42, 0.8].forEach((px) => {
    const post = new THREE.Mesh(postGeo, materials.vertexPainted);
    post.position.set(px, 0.25, 0);
    post.castShadow = true;
    balGroup.add(post);
  });
  decorGroup.add(balGroup);

  // 4. Three fluted / broken sanctuary columns outside the grid
  function addRoomBColumn(cx, cz, h, broken, tiltX = 0, tiltZ = 0, seed = 101) {
    const colG = new THREE.Group();
    colG.position.set(cx, 0.22, cz);
    colG.rotation.set(tiltX, 0, tiltZ);

    const base = new THREE.Mesh(
      applyWorldBoxUVs(
        applyVerticalGradient(new RoundedBoxGeometry(0.68, 0.2, 0.68, 2, 0.05), 0x564853, 0xaa9a82),
        2.0
      ),
      materials.vertexPainted
    );
    base.position.y = 0.1;
    base.castShadow = true;
    colG.add(base);

    const shaft = new THREE.Mesh(
      applyVerticalGradient(new THREE.CylinderGeometry(0.24, 0.28, h, 12), 0x61535c, 0xccc0a8),
      materials.flutedColumn
    );
    shaft.position.y = 0.2 + h * 0.5;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    colG.add(shaft);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.026, 6, 14), materials.bronze);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.22 + h * 0.36;
    colG.add(collar);

    if (!broken) {
      const cap = new THREE.Mesh(
        applyWorldBoxUVs(
          applyVerticalGradient(new RoundedBoxGeometry(0.66, 0.16, 0.66, 2, 0.045), 0x6a5c64, 0xd6c8b0),
          2.0
        ),
        materials.templeMasonry
      );
      cap.position.y = 0.24 + h;
      cap.castShadow = true;
      colG.add(cap);
    } else {
      addOrganicColumnTop(colG, 0.26, 0.2 + h, seed);
    }
    decorGroup.add(colG);
  }

  addRoomBColumn(backX + 0.05, backZ + 0.05, 2.35, false, 0, 0, 311);   // Tall back corner column
  addRoomBColumn(edge - 0.15, backZ + 0.02, 1.45, true, -0.04, 0.03, 419); // Broken back-right column
  addRoomBColumn(backX + 0.06, edge - 0.3, 0.92, true, 0.05, 0.04, 523);  // Low broken back-left column

  // Subtle corner ruin rocks outside the playable grid
  const rockSpots = [
    [edge + 0.26, 0.08, -1.6, 0.95, 0.58, 0.82, 1.4],
    [edge + 0.24, 0.08, 2.15, 0.85, 0.52, 1.0, 2.6],
    [-2.05, 0.08, edge + 0.26, 1.05, 0.48, 0.8, 0.7],
  ];
  rockSpots.forEach(([x, y, z, sx, sy, sz, ry]) => {
    const rock = new THREE.Mesh(sharedGeos.rockBase, materials.cragRock);
    rock.position.set(x, y, z);
    rock.scale.set(sx, sy, sz);
    rock.rotation.y = ry;
    rock.receiveShadow = true;
    decorGroup.add(rock);
  });

  // 5. Minimalist waterfall spout & turquoise basin on the -Z rear terrace (reuses animated textures)
  const wfX = 0.88;
  const spoutStele = new THREE.Mesh(
    applyWorldBoxUVs(
      applyVerticalGradient(new RoundedBoxGeometry(0.92, 1.38, 0.42, 2, 0.05), 0x5c4f59, 0xc8baa4),
      2.0
    ),
    materials.templeMasonry
  );
  spoutStele.position.set(wfX, 0.88, backZ - 0.12);
  spoutStele.castShadow = true;
  decorGroup.add(spoutStele);

  const spoutChannel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.38), materials.bronzeDark);
  spoutChannel.position.set(wfX, 1.18, backZ + 0.16);
  decorGroup.add(spoutChannel);

  const wfRibbon = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.92), materials.waterfall);
  wfRibbon.position.set(wfX, 0.72, backZ + 0.32);
  decorGroup.add(wfRibbon);

  const basinRim = new THREE.Mesh(
    applyWorldBoxUVs(
      applyVerticalGradient(new RoundedBoxGeometry(1.06, 0.24, 0.62, 2, 0.04), 0x584b54, 0xb6a892),
      2.0
    ),
    materials.templeMasonry
  );
  basinRim.position.set(wfX, 0.26, backZ + 0.22);
  decorGroup.add(basinRim);

  const basinWater = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.42), materials.waterBasin);
  basinWater.rotation.x = -Math.PI / 2;
  basinWater.position.set(wfX, 0.39, backZ + 0.22);
  decorGroup.add(basinWater);
  roomBAnim.waterSurface = basinWater;

  const wfSplash = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.46),
    new THREE.MeshBasicMaterial({
      map: waterfallSplashTex,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    })
  );
  wfSplash.rotation.x = -Math.PI / 2;
  wfSplash.position.set(wfX, 0.4, backZ + 0.3);
  decorGroup.add(wfSplash);
  roomBAnim.splashRing = wfSplash;

  // 6. Hanging ivy tendrils & moss tufts on ruined walls and outer rims
  const leafGeo = new THREE.ConeGeometry(0.08, 0.22, 4);
  leafGeo.scale(1, 1, 0.28);
  const vineSpecs = [
    { x: -2.4, y: 1.56, z: backZ + 0.16, len: 5, swayMode: 'outZPos' },
    { x: -1.75, y: 1.48, z: backZ + 0.16, len: 4, swayMode: 'outZPos' },
    { x: 2.25, y: 1.42, z: backZ + 0.16, len: 5, swayMode: 'outZPos' },
    { x: backX + 0.16, y: 1.68, z: -2.55, len: 5, swayMode: 'outXPos' },
    { x: backX + 0.16, y: 1.52, z: -1.65, len: 4, swayMode: 'outXPos' },
    { x: backX + 0.16, y: 1.06, z: 2.15, len: 4, swayMode: 'outXPos' },
    { x: 2.4, y: -0.05, z: edge + 0.38, len: 4, swayMode: 'outZPos' },
    { x: -2.1, y: -0.05, z: edge + 0.38, len: 4, swayMode: 'outZPos' },
  ];
  vineSpecs.forEach((vs, vi) => {
    const pivot = new THREE.Group();
    pivot.position.set(vs.x, vs.y, vs.z);
    for (let k = 0; k < vs.len; k++) {
      const leaf = new THREE.Mesh(leafGeo, k % 2 === 0 ? materials.vineGreen : materials.fernBright);
      leaf.position.set(Math.sin(k * 1.1 + vi) * 0.05, -k * 0.17 - 0.08, 0);
      leaf.rotation.set(0.18, k * 0.9 + vi, Math.PI + (k % 2 === 0 ? 0.25 : -0.25));
      leaf.scale.setScalar(1 - k * 0.08);
      pivot.add(leaf);
    }
    decorGroup.add(pivot);
    windSwayItems.push({
      obj: pivot,
      baseRotX: 0,
      baseRotZ: 0,
      ampX: 0.045,
      ampZ: 0.045,
      speed: 1.35 + (vi % 3) * 0.25,
      phase: vi * 1.1,
      swayMode: vs.swayMode,
    });
  });

  // Soft moss cushions perched on the broken walls
  const mossCapGeo = new THREE.SphereGeometry(0.28, 7, 5);
  [
    [-2.2, 1.66, backZ - 0.12, 1.25, 0.28, 0.9],
    [2.35, 1.5, backZ - 0.12, 1.1, 0.26, 0.85],
    [backX - 0.12, 1.78, -2.15, 0.9, 0.26, 1.2],
    [backX - 0.12, 1.14, 2.35, 0.85, 0.24, 1.05],
  ].forEach(([mx, my, mz, sx, sy, sz]) => {
    const moss = new THREE.Mesh(mossCapGeo, materials.mossCap);
    moss.position.set(mx, my, mz);
    moss.scale.set(sx, sy, sz);
    decorGroup.add(moss);
  });

  // 7. Three floating rocky islets around roomB with moss, roots, and crystal shards
  const isletSpecs = [
    { x: 5.5, y: -0.35, z: -3.4, s: 1.22, speed: 0.95, phase: 0.8, hasCrystal: true },
    { x: -4.9, y: -0.55, z: -4.3, s: 1.08, speed: 0.82, phase: 2.4, hasCrystal: false },
    { x: 5.7, y: -0.68, z: 2.8, s: 1.28, speed: 1.05, phase: 4.0, hasCrystal: true },
  ];
  const isletRootGeo = createCurvedRootGeometry(0.62, 0.026);
  isletSpecs.forEach((spec) => {
    const g = new THREE.Group();
    g.position.set(spec.x, spec.y, spec.z);

    const rock = new THREE.Mesh(sharedGeos.floatRock, materials.cragRock);
    rock.scale.set(spec.s * 1.02, spec.s * 0.52, spec.s * 0.94);
    rock.rotation.set(spec.phase, spec.phase * 1.1, 0.15);
    g.add(rock);

    const sub = new THREE.Mesh(sharedGeos.rockBase, materials.cragRock);
    sub.scale.set(spec.s * 0.72, spec.s * 0.65, spec.s * 0.7);
    sub.position.set(0.16 * spec.s, -0.15 * spec.s, -0.1 * spec.s);
    g.add(sub);

    for (let r = 0; r < 2; r++) {
      const ang = spec.phase + r * 2.6;
      const root = new THREE.Mesh(isletRootGeo, r === 0 ? materials.vineGreen : materials.rootWood);
      root.position.set(Math.cos(ang) * 0.14 * spec.s, -0.16 * spec.s, Math.sin(ang) * 0.14 * spec.s);
      root.scale.set(1, 0.85 * spec.s, 1);
      g.add(root);
    }

    const moss = new THREE.Mesh(mossCapGeo, materials.mossCap);
    moss.scale.set(spec.s * 1.05, spec.s * 0.24, spec.s * 0.95);
    moss.position.set(0, 0.2 * spec.s, 0);
    g.add(moss);

    if (spec.hasCrystal) {
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), materials.lotusPetal);
      shard.scale.set(0.68, 1.55, 0.68);
      shard.position.set(0.04 * spec.s, 0.42 * spec.s, 0.05 * spec.s);
      g.add(shard);
    }

    decorGroup.add(g);
    floatingDecor.push({
      group: g,
      baseY: spec.y,
      speed: spec.speed,
      phase: spec.phase,
    });
  });

  // 8. Two lit bronze braziers (warm amber focal glow balancing the jade/turquoise palette)
  const brazierPedGeo = new THREE.CylinderGeometry(0.12, 0.17, 0.34, 8);
  const brazierCupGeo = new THREE.CylinderGeometry(0.2, 0.12, 0.12, 8);
  const flameGeo = new THREE.ConeGeometry(0.072, 0.22, 6);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffb84d });
  const brazierSpots = [
    { x: backX + 0.04, y: 0.24, z: 1.38, phase: 0.6, withLight: false },
    { x: 2.38, y: 0.24, z: backZ + 0.08, phase: 2.8, withLight: true },
  ];
  brazierSpots.forEach((bs) => {
    const bg = new THREE.Group();
    bg.position.set(bs.x, bs.y, bs.z);

    const ped = new THREE.Mesh(brazierPedGeo, materials.bronzeDark);
    ped.position.y = 0.17;
    ped.castShadow = true;
    bg.add(ped);

    const cup = new THREE.Mesh(brazierCupGeo, materials.bronze);
    cup.position.y = 0.38;
    cup.castShadow = true;
    bg.add(cup);

    const ember = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.12, 0.04, 8),
      new THREE.MeshBasicMaterial({ color: 0xff7b29 })
    );
    ember.position.y = 0.43;
    bg.add(ember);

    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.y = 0.54;
    bg.add(flame);

    const haloMat = new THREE.SpriteMaterial({
      map: warmGlowTex,
      color: 0xff9f45,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 0.56;
    halo.scale.set(0.85, 0.85, 1);
    bg.add(halo);

    let light = null;
    if (bs.withLight) {
      light = new THREE.PointLight(0xff9c48, 2.2, 5.2, 2);
      light.position.set(0, 0.72, 0);
      bg.add(light);
    }

    decorGroup.add(bg);
    roomBAnim.braziers.push({ flame, halo, haloMat, light, phase: bs.phase });
  });

  // 9. Three emissive turquoise crystal clusters in free outer corners (0 extra PointLights)
  const crystalGeo = new THREE.OctahedronGeometry(0.13, 0);
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x7effea,
    emissive: 0x2de8c8,
    emissiveIntensity: 1.15,
    roughness: 0.18,
    metalness: 0.12,
  });
  const crystalSpots = [
    { x: backX + 0.12, y: 0.24, z: -1.85, phase: 0.4 },
    { x: edge + 0.22, y: 0.04, z: -2.45, phase: 2.1 },
    { x: -2.35, y: 0.04, z: edge + 0.22, phase: 3.9 },
  ];
  crystalSpots.forEach((cs) => {
    const cg = new THREE.Group();
    cg.position.set(cs.x, cs.y, cs.z);

    const mainC = new THREE.Mesh(crystalGeo, crystalMat);
    mainC.scale.set(0.75, 1.85, 0.75);
    mainC.position.y = 0.22;
    mainC.rotation.set(0.1, cs.phase, -0.08);
    cg.add(mainC);

    const sideA = new THREE.Mesh(crystalGeo, crystalMat);
    sideA.scale.set(0.52, 1.2, 0.52);
    sideA.position.set(0.12, 0.14, 0.06);
    sideA.rotation.set(-0.24, cs.phase + 1.1, -0.32);
    cg.add(sideA);

    const sideB = new THREE.Mesh(crystalGeo, crystalMat);
    sideB.scale.set(0.45, 0.95, 0.45);
    sideB.position.set(-0.11, 0.11, -0.05);
    sideB.rotation.set(0.28, cs.phase + 2.3, 0.26);
    cg.add(sideB);

    const glowMat = new THREE.MeshBasicMaterial({
      map: radialGlowTex,
      color: 0x4affdf,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), glowMat);
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.025;
    cg.add(glow);

    decorGroup.add(cg);
    roomBAnim.crystals.push({ glowMat, phase: cs.phase });
  });
}

function buildHangingVinesAndFerns() {
  const edge = (GRID_SIZE * TILE_SIZE) / 2 + 0.22;
  const leafGeo = new THREE.ConeGeometry(0.085, 0.24, 4);
  leafGeo.scale(1, 1, 0.28);

  // Exact stone surface coordinates so every vine anchors flush (+0.035) to its wall/rim
  const wallXFront = -3.725;   // wallX (+X face at -3.76) + 0.035
  const lintelFront = -3.605;  // lintelLeft (+Z face at -3.64) + 0.035
  const corniceRim = 3.825;    // cornice outer face (3.79) + 0.035

  const vineSpecs = [
    // Cornice rim vines anchored directly to the outer stone ledge (y = -0.08)
    { x: -2.05, y: -0.08, z: corniceRim, len: 1.55, dirX: 0.02, dirZ: 0.04, phase: 0.8, swayMode: 'outZPos' },
    { x: 1.45, y: -0.08, z: corniceRim, len: 1.35, dirX: -0.02, dirZ: 0.04, phase: 3.3, swayMode: 'outZPos' },
    { x: corniceRim, y: -0.08, z: 1.95, len: 1.45, dirX: 0.04, dirZ: 0.02, phase: 4.1, swayMode: 'outXPos' },
    { x: -corniceRim, y: -0.08, z: -0.55, len: 1.45, dirX: -0.04, dirZ: -0.02, phase: 5.0, swayMode: 'outXNeg' },
    // Left back temple wall (+X face, anchored just below wall top y = 2.56)
    { x: wallXFront, y: 2.56, z: -2.25, len: 1.85, dirX: 0.035, dirZ: 0.015, phase: 1.9, swayMode: 'outXPos' },
    { x: wallXFront, y: 2.56, z: -0.95, len: 1.6, dirX: 0.035, dirZ: -0.015, phase: 3.7, swayMode: 'outXPos' },
    // Broken archway lintel (+Z face, anchored cleanly at bottom rim y = 3.16)
    { x: -0.95, y: 3.16, z: lintelFront, len: 1.4, dirX: 0.015, dirZ: 0.035, phase: 0.6, swayMode: 'outZPos' },
    { x: 0.25, y: 3.16, z: lintelFront, len: 1.1, dirX: -0.015, dirZ: 0.035, phase: 2.8, swayMode: 'outZPos' },
  ];

  const flowerGeo = new THREE.OctahedronGeometry(0.062, 0);

  vineSpecs.forEach((v, vIdx) => {
    const pivot = new THREE.Group();
    pivot.position.set(v.x, v.y, v.z);

    // Curve bends strictly outward so it never clips back into the wall
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(v.dirX * 0.55, -v.len * 0.35, v.dirZ * 0.55),
      new THREE.Vector3(v.dirX * 0.85, -v.len * 0.7, v.dirZ * 0.85),
      new THREE.Vector3(v.dirX * 0.65, -v.len, v.dirZ * 0.65),
    ]);
    const tubeGeo = new THREE.TubeGeometry(curve, 10, 0.032, 5, false);
    const tube = new THREE.Mesh(tubeGeo, materials.vineGreen);
    pivot.add(tube);

    [0.28, 0.56, 0.84].forEach((t, idx) => {
      const pt = curve.getPoint(t);
      const leaf = new THREE.Mesh(leafGeo, idx % 2 === 0 ? materials.fernBright : materials.vineGreen);
      leaf.position.copy(pt);
      leaf.rotation.set(0.45, v.phase + idx * 2.1, idx % 2 === 0 ? 0.65 : -0.65);
      pivot.add(leaf);

      // Complementary coral / amber blossoms on selected vines
      if ((vIdx + idx) % 3 === 0) {
        const flower = new THREE.Mesh(
          flowerGeo,
          vIdx % 2 === 0 ? materials.flowerCoral : materials.flowerAmber
        );
        flower.position.set(pt.x + v.dirX * 0.25, pt.y + 0.02, pt.z + v.dirZ * 0.25);
        flower.rotation.set(0.3, idx * 1.4, 0.2);
        pivot.add(flower);
      }
    });

    boardGroup.add(pivot);
    windSwayItems.push({
      obj: pivot,
      baseRotX: 0,
      baseRotZ: 0,
      ampX: 0.026,
      ampZ: 0.026,
      swayMode: v.swayMode,
      speed: 1.2 + (v.phase % 0.5),
      phase: v.phase,
    });
  });

  // Stylized fern / grass tufts in outer tile corners
  const bladeGeo = new THREE.ConeGeometry(0.065, 0.34, 4);
  bladeGeo.translate(0, 0.17, 0);
  bladeGeo.scale(1, 1, 0.25);

  const fernSpots = [
    // Outer tile corners
    { x: -edge + 0.32, y: 0.0, z: -edge + 0.32, s: 1.05, phase: 0.4 },
    { x: edge - 0.28, y: 0.0, z: -edge + 0.35, s: 0.95, phase: 1.5 },
    { x: -edge + 0.3, y: 0.0, z: edge - 0.26, s: 1.1, phase: 2.3 },
    { x: edge - 0.32, y: 0.0, z: edge - 0.3, s: 0.9, phase: 3.6 },
    { x: -edge + 0.18, y: 0.0, z: 0.55, s: 0.85, phase: 4.2 },
    { x: edge - 0.18, y: 0.0, z: -0.45, s: 0.92, phase: 5.1 },
    // Along stone staircases
    { x: -1.08, y: -0.04, z: edge + 0.28, s: 0.95, phase: 1.1 },
    { x: 1.08, y: -0.04, z: edge + 0.28, s: 0.88, phase: 2.9 },
    { x: edge + 0.28, y: -0.04, z: -0.52, s: 0.9, phase: 4.7 },
    // Around the waterfall basin & arch piers
    { x: -0.92, y: 0.3, z: -edge - 0.12, s: 1.12, phase: 0.9 },
    { x: 1.12, y: 0.3, z: -edge - 0.12, s: 1.02, phase: 3.4 },
    // Growing on top of the left back wall & right side wall
    { x: -edge - 0.42, y: 2.6, z: -2.05, s: 1.15, phase: 1.8 },
    { x: -edge - 0.42, y: 2.6, z: -1.1, s: 0.95, phase: 4.1 },
    { x: 2.65, y: 1.68, z: -edge - 0.38, s: 1.0, phase: 2.5 },
    // Cracks at base of left wall & columns
    { x: -edge - 0.04, y: 0.28, z: -1.65, s: 1.05, phase: 5.4 },
    { x: -edge - 0.05, y: 0.28, z: 0.95, s: 0.96, phase: 0.7 },
    // Extra low olive fern tufts in dead corners (column bases, stair junctions, perimeter edges)
    { x: edge - 0.08, y: 0.0, z: -edge + 0.05, s: 0.88, phase: 1.3 },
    { x: -edge + 0.06, y: 0.0, z: edge - 0.04, s: 0.92, phase: 2.7 },
    { x: edge - 0.04, y: 0.0, z: edge - 0.08, s: 0.84, phase: 3.9 },
    { x: edge + 0.24, y: -0.04, z: 1.62, s: 0.86, phase: 0.5 },
    { x: -edge - 0.06, y: 0.28, z: 2.25, s: 0.94, phase: 4.8 },
    { x: 2.15, y: 0.3, z: -edge - 0.14, s: 0.9, phase: 2.1 },
  ];

  fernSpots.forEach((f) => {
    const tuft = new THREE.Group();
    tuft.position.set(f.x, f.y, f.z);
    tuft.scale.setScalar(f.s);

    const bladeCount = 5;
    for (let i = 0; i < bladeCount; i++) {
      const a = (i / bladeCount) * Math.PI * 2 + f.phase;
      const blade = new THREE.Mesh(
        bladeGeo,
        i % 2 === 0 ? materials.fernBright : materials.vineGreen
      );
      blade.rotation.y = a;
      blade.rotation.x = 0.35 + (i % 3) * 0.18;
      blade.scale.y = 0.78 + (i % 3) * 0.2;
      tuft.add(blade);
    }

    boardGroup.add(tuft);
    windSwayItems.push({
      obj: tuft,
      baseRotX: 0,
      baseRotZ: 0,
      ampX: 0.06,
      ampZ: 0.05,
      speed: 2.1 + (f.phase % 0.7),
      phase: f.phase,
    });
  });

  // Low-poly cel-shaded jungle bushes on wall tops, near waterfall & stairs
  const bushGeo = new THREE.DodecahedronGeometry(0.24, 0);
  const bushSpots = [
    { x: -edge - 0.4, y: 2.68, z: -2.45, s: 1.1 },
    { x: 2.95, y: 1.72, z: -edge - 0.35, s: 0.95 },
    { x: -1.25, y: 0.36, z: -edge - 0.18, s: 0.85 },
    { x: 1.38, y: 0.36, z: -edge - 0.18, s: 0.9 },
    { x: -edge - 0.06, y: 0.34, z: -2.4, s: 0.92 },
    { x: -1.18, y: 0.02, z: edge + 0.18, s: 0.78 },
    // Additional flat olive moss pads at wall tops, column feet & stair balustrade junctions
    { x: -edge - 0.42, y: 2.66, z: -0.78, s: 0.88 },
    { x: 1.22, y: 0.02, z: edge + 0.18, s: 0.74 },
    { x: edge + 0.18, y: 0.02, z: -0.62, s: 0.76 },
    { x: -edge - 0.04, y: 0.32, z: 0.22, s: 0.82 },
  ];

  bushSpots.forEach((b, idx) => {
    const bush = new THREE.Group();
    bush.position.set(b.x, b.y, b.z);
    bush.scale.setScalar(b.s);

    const m1 = new THREE.Mesh(bushGeo, materials.vineGreen);
    m1.scale.set(1.2, 0.56, 1.1);
    const m2 = new THREE.Mesh(bushGeo, materials.fernBright);
    m2.position.set(0.16, 0.05, 0.1);
    m2.scale.set(0.82, 0.48, 0.82);
    const m3 = new THREE.Mesh(bushGeo, materials.vineGreen);
    m3.position.set(-0.15, 0.03, -0.08);
    m3.scale.set(0.75, 0.44, 0.78);

    bush.add(m1, m2, m3);

    // Small coral & amber/terracotta flower accents dotting the bushes
    const b1 = new THREE.Mesh(
      flowerGeo,
      idx % 2 === 0 ? materials.flowerCoral : materials.flowerAmber
    );
    b1.position.set(0.18, 0.2, 0.14);
    const b2 = new THREE.Mesh(
      flowerGeo,
      idx % 2 === 0 ? materials.flowerAmber : materials.flowerCoral
    );
    b2.position.set(-0.16, 0.16, 0.12);
    b2.scale.setScalar(0.82);
    bush.add(b1, b2);

    boardGroup.add(bush);
    windSwayItems.push({
      obj: bush,
      baseRotX: 0,
      baseRotZ: 0,
      ampX: 0.025,
      ampZ: 0.03,
      speed: 1.6 + (idx % 3) * 0.25,
      phase: idx * 1.2,
    });
  });
}

function buildTempleWildlife() {
  const edge = (GRID_SIZE * TILE_SIZE) / 2;

  // --- 2 Continuous Tapered Low-Poly Snakes (24 tightly overlapping segments + triangular head) ---
  const segGeo = new THREE.SphereGeometry(0.036, 7, 5);
  const headGeo = new THREE.ConeGeometry(0.044, 0.13, 4);
  headGeo.rotateX(Math.PI / 2); // Point tip forward along +Z
  headGeo.scale(0.92, 0.52, 1.0);

  const snakeConfigs = [
    // Snake 1: glides smoothly along the outer front-right (+X) cornice rim
    {
      fixedX: edge + 0.17,
      fixedY: 0.025,
      centerAlong: -0.25,
      travelAmp: 1.5,
      wiggleAmp: 0.048,
      speed: 0.22,
      wiggleSpeed: 2.1,
      segStep: 0.021,
      phase: 0.3,
    },
    // Snake 2: glides smoothly along the top ledge of the left back temple wall (-X)
    {
      fixedX: -edge - 0.58,
      fixedY: 2.62,
      centerAlong: -1.65,
      travelAmp: 0.68,
      wiggleAmp: 0.036,
      speed: 0.19,
      wiggleSpeed: 1.9,
      segStep: 0.032,
      phase: 2.4,
    },
  ];

  snakeConfigs.forEach((cfg) => {
    const segCount = 24;
    const segments = [];

    for (let i = 0; i < segCount; i++) {
      const isHead = i === 0;
      const isGoldAccent = !isHead && i % 6 === 0 && i < segCount - 4;
      const mat = isGoldAccent ? materials.snakeGold : materials.snakeJade;

      const mesh = new THREE.Mesh(isHead ? headGeo : segGeo, mat);
      if (!isHead) {
        const t = i / (segCount - 1);
        const radiusScale = Math.max(0.22, 1 - t * 0.78);
        // Elongated along Z so consecutive segments overlap continuously with zero gaps
        mesh.scale.set(radiusScale * 0.85, radiusScale * 0.54, radiusScale * 1.95);
      }
      boardGroup.add(mesh);
      segments.push(mesh);
    }

    templeSnakes.push({ ...cfg, segments });
  });

  // --- 5 Soft Translucent Fireflies (THREE.Sprite with radial glow) near Waterfall & Basin ---
  const basinZ = -edge - 0.32;
  const fireflySpecs = [
    { color: 0xfff0a8, x: -0.35, y: 0.72, z: basinZ + 0.12, size: 0.2, speed: 0.42, phase: 0.2 },
    { color: 0x98fff2, x: 0.18, y: 1.15, z: basinZ + 0.18, size: 0.18, speed: 0.38, phase: 1.7 },
    { color: 0xffe89e, x: 0.58, y: 0.88, z: basinZ + 0.08, size: 0.17, speed: 0.46, phase: 3.1 },
    { color: 0x8cfcf0, x: -0.08, y: 1.48, z: basinZ + 0.22, size: 0.16, speed: 0.34, phase: 4.5 },
    { color: 0xfff2b8, x: 0.32, y: 0.65, z: basinZ + 0.28, size: 0.15, speed: 0.4, phase: 5.4 },
  ];

  fireflySpecs.forEach((f) => {
    const spriteMat = new THREE.SpriteMaterial({
      map: radialGlowTex,
      color: f.color,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.scale.set(f.size, f.size, 1);
    boardGroup.add(sprite);

    basinButterflies.push({
      sprite,
      mat: spriteMat,
      baseSize: f.size,
      centerX: f.x,
      centerY: f.y,
      centerZ: f.z,
      radX: 0.32,
      radY: 0.16,
      radZ: 0.22,
      speed: f.speed,
      phase: f.phase,
    });
  });
}

function buildGoldenDust() {
  const geo = new THREE.OctahedronGeometry(0.036, 0);
  const goldMat = new THREE.MeshBasicMaterial({
    color: 0xffe49e,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const jadeMat = new THREE.MeshBasicMaterial({
    color: 0x72ffd4,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const rand = createSeededRandom(314);
  for (let i = 0; i < 28; i++) {
    const isGold = i % 3 !== 0;
    const mesh = new THREE.Mesh(geo, isGold ? goldMat : jadeMat);
    const angle = rand() * Math.PI * 2;
    const radius = 1.1 + rand() * 4.6;
    const yStart = -0.3 + rand() * 3.2;
    mesh.position.set(Math.cos(angle) * radius, yStart, Math.sin(angle) * radius);
    scene.add(mesh);
    goldenDust.push({
      mesh,
      baseX: Math.cos(angle) * radius,
      baseZ: Math.sin(angle) * radius,
      y: yStart,
      riseSpeed: 0.16 + rand() * 0.22,
      driftPhase: rand() * Math.PI * 2,
      driftAmp: 0.18 + rand() * 0.24,
    });
  }
}

/* ==========================================================================
   Cel-Shaded Bronze Emitter & Crystal Lotus (with Subtle Dark Outlines)
   ========================================================================== */
const emitterGroup = new THREE.Group();
const emitterPivot = new THREE.Group();
let emitterCrystalMesh = null;
let emitterHitMesh = null;
const emitterPos = { x: 0, z: 0, dirX: 1, dirZ: 0 };

function dirToEmitterStep(dx, dz) {
  if (dx === 1 && dz === 0) return 0;  // East
  if (dx === 0 && dz === 1) return 1;  // South
  if (dx === -1 && dz === 0) return 2; // West
  return 3;                            // North
}

function emitterStepToAngle(step) {
  return Math.PI / 2 - step * (Math.PI / 2);
}

const emitterState = {
  initialStep: 0,
  targetStep: 0,
  currentAngle: Math.PI / 2,
  animStartAngle: Math.PI / 2,
  animTargetAngle: Math.PI / 2,
  animElapsed: 1,
  animDuration: 0.34,
  isAnimating: false,
  bounce: 0,
  hovered: false,
  hoverRingMat: null,
};

function buildEmitter() {
  // Subtle hover ring & 4 cardinal bronze-gold rotation notches on the fixed stone dais
  emitterState.hoverRingMat = new THREE.MeshBasicMaterial({
    color: 0xffd27a,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const hoverRing = new THREE.Mesh(sharedGeos.mirrorHoverRing, emitterState.hoverRingMat);
  hoverRing.rotation.x = -Math.PI / 2;
  hoverRing.scale.setScalar(1.12);
  hoverRing.position.y = 0.028;
  emitterGroup.add(hoverRing);

  // Sculpted stepped octagonal sandstone dais (fixed on tile)
  const stepLowGeo = applyVerticalGradient(
    new THREE.CylinderGeometry(0.5, 0.54, 0.09, 8),
    0x524551,
    0xa4947c
  );
  const stepLow = new THREE.Mesh(stepLowGeo, materials.vertexPainted);
  stepLow.position.y = 0.045;
  stepLow.castShadow = true;
  stepLow.receiveShadow = true;
  emitterGroup.add(stepLow);

  // 4 discreet bronze-gold cardinal notches around the dais signaling 90° clickability
  const notchGeo = new THREE.ConeGeometry(0.052, 0.11, 4);
  notchGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2;
    const notch = new THREE.Mesh(notchGeo, materials.snakeGold);
    notch.position.set(Math.sin(ang) * 0.49, 0.095, Math.cos(ang) * 0.49);
    notch.rotation.y = ang;
    emitterGroup.add(notch);
  }

  // Thin bronze rotation track ring around dais
  const trackRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.014, 6, 20),
    materials.snakeGold
  );
  trackRing.rotation.x = Math.PI / 2;
  trackRing.position.y = 0.092;
  emitterGroup.add(trackRing);

  const baseGeo = applyVerticalGradient(
    new THREE.CylinderGeometry(0.4, 0.46, 0.12, 8),
    0x5c4e58,
    0xb5a58d
  );
  const baseStone = new THREE.Mesh(baseGeo, materials.vertexPainted);
  baseStone.position.y = 0.15;
  baseStone.castShadow = true;
  baseStone.receiveShadow = true;
  emitterGroup.add(baseStone);

  // Rotating bronze turret pivot
  emitterPivot.position.y = 0;

  updateWallSpiderForLevel(currentWorldIndex, currentLevelIndex);
  emitterGroup.add(emitterPivot);

  // Decorative bronze ring between stone dais and body
  const baseRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.41, 0.05, 8),
    materials.bronze
  );
  baseRing.position.y = 0.23;
  emitterPivot.add(baseRing);

  const bronzeFoot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.31, 0.36, 0.16, 8),
    materials.bronzeDark
  );
  bronzeFoot.position.y = 0.32;
  bronzeFoot.castShadow = true;
  emitterPivot.add(bronzeFoot);

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.27, 0.3, 0.38, 8),
    materials.bronze
  );
  body.position.y = 0.56;
  body.castShadow = true;
  emitterPivot.add(body);

  const crown = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.28, 0.14, 8),
    materials.bronzeDark
  );
  crown.position.y = 0.82;
  crown.castShadow = true;
  emitterPivot.add(crown);

  const finial = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.085, 0),
    materials.bronze
  );
  finial.position.y = 0.94;
  emitterPivot.add(finial);

  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.15, 0.34, 8),
    materials.bronze
  );
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, BEAM_Y, 0.28);
  barrel.castShadow = true;
  emitterPivot.add(barrel);

  emitterCrystalMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.12, 0),
    materials.emitterCrystal
  );
  emitterCrystalMesh.position.set(0, BEAM_Y, 0.44);
  emitterPivot.add(emitterCrystalMesh);

  const emitterGroundGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({
      map: warmGlowTex,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  emitterGroundGlow.rotation.x = -Math.PI / 2;
  emitterGroundGlow.position.set(0, 0.032, 0.42);
  emitterPivot.add(emitterGroundGlow);

  // Invisible click/tap hitbox matching mirrors
  emitterHitMesh = new THREE.Mesh(sharedGeos.mirrorHitbox, invisibleHitMat);
  emitterHitMesh.position.y = 0.52;
  emitterHitMesh.userData.isEmitter = true;
  emitterGroup.add(emitterHitMesh);

  scene.add(emitterGroup);
}

// Multi-Lotus reusable pool (supports 1, 2, or 3 simultaneous lotuses per level)
const MAX_LOTUSES = 3;
const lotusPool = [];
let activeLotuses = [];
let levelSolved = false;

function createLotusInstance() {
  const root = new THREE.Group();
  root.visible = false;

  const outerStep = new THREE.Mesh(sharedGeos.lotusOuterStep, materials.vertexPainted);
  outerStep.position.y = 0.04;
  outerStep.castShadow = true;
  outerStep.receiveShadow = true;
  addOutline(outerStep, 24);
  root.add(outerStep);

  const basin = new THREE.Mesh(sharedGeos.lotusBasin, materials.vertexPainted);
  basin.position.y = 0.14;
  basin.castShadow = true;
  basin.receiveShadow = true;
  addOutline(basin, 24);
  root.add(basin);

  const bronzeRim = new THREE.Mesh(sharedGeos.lotusBronzeRim, materials.bronze);
  bronzeRim.position.y = 0.23;
  addOutline(bronzeRim, 24);
  root.add(bronzeRim);

  const groundGlowMat = new THREE.MeshBasicMaterial({
    map: radialGlowTex,
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const groundGlow = new THREE.Mesh(sharedGeos.lotusGroundGeo, groundGlowMat);
  groundGlow.rotation.x = -Math.PI / 2;
  groundGlow.position.y = 0.032;
  root.add(groundGlow);

  // Per-lotus petal & core materials so each lotus lights up independently
  const petalMat = materials.lotusPetal.clone();
  const coreMat = materials.lotusCore.clone();

  const flowerGroup = new THREE.Group();
  flowerGroup.position.y = BEAM_Y - 0.08;
  root.add(flowerGroup);

  const core = new THREE.Mesh(sharedGeos.lotusCoreGeo, coreMat);
  core.scale.set(0.85, 1.48, 0.85);
  core.position.y = 0.08;
  core.castShadow = true;
  flowerGroup.add(core);

  const innerPetals = [];
  for (let i = 0; i < 6; i++) {
    const holder = new THREE.Group();
    holder.rotation.y = (i / 6) * Math.PI * 2;

    const petal = new THREE.Mesh(sharedGeos.lotusInnerGeo, petalMat);
    petal.scale.set(0.55, 1.68, 0.35);
    petal.position.set(0, 0.06, 0.17);
    petal.rotation.x = 0.48;
    petal.castShadow = true;
    holder.add(petal);

    flowerGroup.add(holder);
    innerPetals.push(petal);
  }

  const outerPetals = [];
  for (let i = 0; i < 6; i++) {
    const holder = new THREE.Group();
    holder.rotation.y = ((i + 0.5) / 6) * Math.PI * 2;

    const petal = new THREE.Mesh(sharedGeos.lotusOuterGeo, petalMat);
    petal.scale.set(0.65, 1.78, 0.32);
    petal.position.set(0, -0.02, 0.27);
    petal.rotation.x = 0.9;
    petal.castShadow = true;
    holder.add(petal);

    flowerGroup.add(holder);
    outerPetals.push(petal);
  }

  const auraMat = new THREE.MeshBasicMaterial({
    color: 0x35ffd8,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const auraMesh = new THREE.Mesh(sharedGeos.lotusAuraGeo, auraMat);
  auraMesh.position.y = BEAM_Y;
  root.add(auraMesh);

  const sparkles = [];
  for (let i = 0; i < 8; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0x9effec,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(sharedGeos.lotusSparkleGeo, mat);
    mesh.visible = false;
    root.add(mesh);
    sparkles.push({
      mesh,
      mat,
      angle: (i / 8) * Math.PI * 2,
      radius: 0.28 + (i % 3) * 0.12,
      phase: i * 0.78,
      speed: 0.72 + (i % 3) * 0.22,
    });
  }

  const shockMat = new THREE.MeshBasicMaterial({
    map: shockwaveTex,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const shockMesh = new THREE.Mesh(sharedGeos.lotusShockGeo, shockMat);
  shockMesh.rotation.x = -Math.PI / 2;
  shockMesh.position.y = 0.045;
  shockMesh.visible = false;
  root.add(shockMesh);

  scene.add(root);

  return {
    root,
    x: 0,
    z: 0,
    isLit: false,
    energy: 0,
    flowerGroup,
    innerPetals,
    outerPetals,
    petalMat,
    coreMat,
    auraMesh,
    auraMat,
    groundGlowMat,
    sparkles,
    shock: { active: false, progress: 0, mesh: shockMesh, mat: shockMat },
  };
}

function buildCrystalLotus() {
  for (let i = 0; i < MAX_LOTUSES; i++) {
    lotusPool.push(createLotusInstance());
  }
}

function triggerAllShockwaves() {
  for (const l of activeLotuses) {
    l.shock.active = true;
    l.shock.progress = 0;
    l.shock.mesh.visible = true;
    l.shock.mesh.scale.setScalar(0.8);
    l.shock.mat.opacity = 0.95;
  }
}

/* ==========================================================================
   Level Entities (Outlined Cel-Shaded Mirrors & Gradient Stone Pillars)
   ========================================================================== */
const levelEntitiesGroup = new THREE.Group();
scene.add(levelEntitiesGroup);

let mirrors = [];
let mirrorHitTargets = [];
let obstacles = [];
let portals = [];
let splitters = [];
let quartzes = [];
let pressurePlates = [];

// Shared lightweight geometries & synergy arc pool for the 3 reactive quartz crystals
const quartzSocketGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.08, 8);
const quartzMainGeo = new THREE.OctahedronGeometry(0.13, 0);
const quartzSideGeo = new THREE.OctahedronGeometry(0.075, 0);
const quartzFloorGlowGeo = new THREE.PlaneGeometry(1.45, 1.45);
const quartzArcGeo = new THREE.CylinderGeometry(0.018, 0.018, 1, 6, 1, true);
const quartzArcMat = new THREE.MeshBasicMaterial({
  color: 0x7effe8,
  transparent: true,
  opacity: 0,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const quartzArcPool = [];
for (let i = 0; i < 3; i++) {
  const arc = new THREE.Mesh(quartzArcGeo, quartzArcMat);
  arc.visible = false;
  scene.add(arc);
  quartzArcPool.push(arc);
}
let quartzSynergyEnergy = 0;
let quartzLitSoundState = [false, false, false];
let quartzSynergySoundPlayed = false;

function createQuartzEntity(cfg, roomIndex = 0) {
  const pos = gridToWorld(cfg.col, cfg.row, roomIndex);
  const group = new THREE.Group();
  group.position.set(pos.x, 0, pos.z);

  // Subtle patinated bronze socket recessed into the floor slab
  const socket = new THREE.Mesh(quartzSocketGeo, materials.bronzeDark);
  socket.position.y = 0.04;
  socket.receiveShadow = true;
  group.add(socket);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.014, 6, 14), materials.snakeGold);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.082;
  group.add(rim);

  // Per-crystal translucent faceted material (pale grey-blue when unlit -> luminous jade-cyan when lit)
  const mat = new THREE.MeshStandardMaterial({
    color: 0x9aaeb8,
    emissive: 0x223842,
    emissiveIntensity: 0.16,
    roughness: 0.12,
    metalness: 0.12,
    flatShading: true,
    transparent: true,
    opacity: 0.76,
  });

  const crystalGroup = new THREE.Group();
  crystalGroup.position.y = 0.28;
  group.add(crystalGroup);

  const mainShard = new THREE.Mesh(quartzMainGeo, mat);
  mainShard.scale.set(0.75, 1.55, 0.75);
  crystalGroup.add(mainShard);

  const sideA = new THREE.Mesh(quartzSideGeo, mat);
  sideA.scale.set(0.7, 1.35, 0.7);
  sideA.position.set(0.09, -0.06, 0.04);
  sideA.rotation.set(0.25, 0.4, -0.35);
  crystalGroup.add(sideA);

  const sideB = new THREE.Mesh(quartzSideGeo, mat);
  sideB.scale.set(0.65, 1.2, 0.65);
  sideB.position.set(-0.08, -0.08, -0.05);
  sideB.rotation.set(-0.2, 1.1, 0.32);
  crystalGroup.add(sideB);

  // Additive halo sprite & floor glow (zero extra PointLights -> 60 fps mobile)
  const haloMat = new THREE.SpriteMaterial({
    map: radialGlowTex,
    color: 0x62ffe6,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const halo = new THREE.Sprite(haloMat);
  halo.position.y = 0.34;
  halo.scale.set(0.9, 0.9, 1);
  group.add(halo);

  const floorGlowMat = new THREE.MeshBasicMaterial({
    map: radialGlowTex,
    color: 0x4affdf,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const floorGlow = new THREE.Mesh(quartzFloorGlowGeo, floorGlowMat);
  floorGlow.rotation.x = -Math.PI / 2;
  floorGlow.position.y = 0.032;
  group.add(floorGlow);

  levelEntitiesGroup.add(group);

  const qObj = {
    col: cfg.col,
    row: cfg.row,
    x: pos.x,
    z: pos.z,
    roomIndex,
    group,
    crystalGroup,
    mat,
    halo,
    haloMat,
    floorGlowMat,
    isLit: false,
    energy: 0,
    phase: cfg.col * 1.4 + cfg.row * 0.9,
  };
  quartzes.push(qObj);
  return qObj;
}

function createSplitterEntity(cfg, roomIndex = 0) {
  const pos = gridToWorld(cfg.col, cfg.row, roomIndex);
  const group = new THREE.Group();
  group.position.set(pos.x, 0, pos.z);

  const plinth = new THREE.Mesh(sharedGeos.splitterPlinth, materials.vertexPainted);
  plinth.position.y = 0.07;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  addOutline(plinth, 24);
  group.add(plinth);

  const collar = new THREE.Mesh(sharedGeos.splitterCollar, materials.bronze);
  collar.position.y = 0.17;
  addOutline(collar, 24);
  group.add(collar);

  // Antique bronze cup & 4 slender claws (sertissure) anchoring the faceted crystal
  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.3, 0.09, 8),
    materials.bronzeDark
  );
  cup.position.y = 0.24;
  cup.castShadow = true;
  group.add(cup);

  const cupRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.018, 6, 16),
    materials.snakeGold
  );
  cupRim.rotation.x = Math.PI / 2;
  cupRim.position.y = 0.285;
  group.add(cupRim);

  const clawGeo = new THREE.CylinderGeometry(0.016, 0.026, 0.29, 6);
  const clawTipGeo = new THREE.SphereGeometry(0.024, 6, 6);
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const clawHolder = new THREE.Group();
    clawHolder.rotation.y = ang;

    const claw = new THREE.Mesh(clawGeo, materials.bronze);
    claw.position.set(0.21, 0.39, 0);
    claw.rotation.z = -0.22;
    claw.castShadow = true;
    clawHolder.add(claw);

    const tip = new THREE.Mesh(clawTipGeo, materials.snakeGold);
    tip.position.set(0.24, 0.52, 0);
    clawHolder.add(tip);

    group.add(clawHolder);
  }

  const crystalGroup = new THREE.Group();
  crystalGroup.position.y = BEAM_Y;
  group.add(crystalGroup);

  const crystal = new THREE.Mesh(sharedGeos.splitterCrystal, materials.quartzCrystal);
  crystal.scale.set(0.95, 1.55, 0.95);
  crystal.castShadow = true;
  addOutline(crystal, 22);
  crystalGroup.add(crystal);

  const innerCore = new THREE.Mesh(sharedGeos.splitterInner, materials.quartzCore);
  innerCore.scale.set(0.72, 1.25, 0.72);
  crystalGroup.add(innerCore);

  const glowMat = new THREE.MeshBasicMaterial({
    map: radialGlowTex,
    color: 0xa8f2ff,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const groundGlow = new THREE.Mesh(sharedGeos.splitterDisc, glowMat);
  groundGlow.rotation.x = -Math.PI / 2;
  groundGlow.position.y = 0.032;
  group.add(groundGlow);

  levelEntitiesGroup.add(group);

  const splitterObj = {
    col: cfg.col,
    row: cfg.row,
    x: pos.x,
    z: pos.z,
    roomIndex,
    radius: 0.34,
    group,
    crystalGroup,
    glowMat,
    phase: cfg.col * 1.1 + cfg.row * 0.7,
  };
  splitters.push(splitterObj);
  return splitterObj;
}

const PORTAL_STYLES = {
  A: { veil: 0xb455e6, glow: 0xc084fc, core: 0xf5e8ff, tex: portalVortexTexA }, // Amethyst / violet
  B: { veil: 0xe88b3a, glow: 0xffb878, core: 0xfff2d6, tex: portalVortexTexB }, // Amber / coral
};

function createPortalEntity(cfg, roomIndex = 0) {
  const pos = gridToWorld(cfg.col, cfg.row, roomIndex);
  const style = PORTAL_STYLES[cfg.id] || PORTAL_STYLES.A;
  const group = new THREE.Group();
  group.position.set(pos.x, 0, pos.z);

  // Carved octagonal stone plinth
  const plinth = new THREE.Mesh(sharedGeos.portalPlinth, materials.vertexPainted);
  plinth.position.y = 0.05;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  addOutline(plinth, 24);
  group.add(plinth);

  // Inlaid bronze runic ring on plinth
  const floorRing = new THREE.Mesh(sharedGeos.portalFloorRing, materials.bronze);
  floorRing.rotation.x = Math.PI / 2;
  floorRing.position.y = 0.11;
  group.add(floorRing);

  // Antique bronze portal arch matching the circular astrolabe mirrors
  const archGroup = new THREE.Group();
  archGroup.rotation.y = Math.PI / 4;
  group.add(archGroup);

  [-0.35, 0.35].forEach((px) => {
    const post = new THREE.Mesh(sharedGeos.portalPillar, materials.bronzeDark);
    post.position.set(px, 0.34, 0);
    post.castShadow = true;
    archGroup.add(post);

    // Lateral patinated-gold cabochon ornament on each side of the arch
    const cabochon = new THREE.Mesh(sharedGeos.mirrorPivotPin, materials.snakeGold);
    cabochon.position.set(px * 1.12, 0.54, 0);
    cabochon.castShadow = true;
    archGroup.add(cabochon);
  });

  const outerArch = new THREE.Mesh(sharedGeos.mirrorRing, materials.bronze);
  outerArch.position.set(0, 0.54, 0);
  outerArch.scale.set(1.02, 1.08, 0.85);
  outerArch.castShadow = true;
  outerArch.receiveShadow = true;
  archGroup.add(outerArch);

  const innerArch = new THREE.Mesh(sharedGeos.mirrorInnerRing, materials.snakeGold);
  innerArch.position.set(0, 0.54, 0.01);
  innerArch.scale.set(1.02, 1.08, 1);
  archGroup.add(innerArch);

  const topFinial = new THREE.Mesh(sharedGeos.mirrorFinial, materials.snakeGold);
  topFinial.position.set(0, 0.96, 0);
  topFinial.scale.set(0.85, 1.25, 0.85);
  archGroup.add(topFinial);

  // Rotating deep procedural vortex disc inside the antique bronze arch
  const veilMat = new THREE.MeshBasicMaterial({
    map: style.tex,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const veil = new THREE.Mesh(new THREE.CircleGeometry(0.32, 24), veilMat);
  veil.position.set(0, 0.54, 0);
  veil.scale.set(1.0, 1.06, 1.0);
  archGroup.add(veil);

  // Discreet luminous center halo where the laser enters/exits the portal
  const centerGlowMat = new THREE.SpriteMaterial({
    map: radialGlowTex,
    color: style.core,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const centerGlow = new THREE.Sprite(centerGlowMat);
  centerGlow.position.set(0, BEAM_Y, 0);
  centerGlow.scale.set(0.46, 0.46, 1);
  group.add(centerGlow);

  // Soft tinted radial glow disc on the floor
  const glowMat = new THREE.MeshBasicMaterial({
    map: radialGlowTex,
    color: style.glow,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const groundGlow = new THREE.Mesh(sharedGeos.portalDisc, glowMat);
  groundGlow.rotation.x = -Math.PI / 2;
  groundGlow.position.y = 0.032;
  group.add(groundGlow);

  levelEntitiesGroup.add(group);

  const portalObj = {
    id: cfg.id,
    col: cfg.col,
    row: cfg.row,
    x: pos.x,
    z: pos.z,
    roomIndex,
    radius: 0.34,
    group,
    archGroup,
    veil,
    veilMat,
    centerGlow,
    centerGlowMat,
    glowMat,
    targetAngle: Math.PI / 4,
    hitByLaser: false,
    phase: (cfg.col * 1.3 + cfg.row * 0.9),
  };
  portals.push(portalObj);
  return portalObj;
}

function createRoomRelayEntity(cfg, roomIndex = 0) {
  const pos = gridToWorld(cfg.col, cfg.row, roomIndex);
  const isOut = cfg.type === 'portalOut';
  const group = new THREE.Group();
  group.position.set(pos.x, 0, pos.z);

  // Carved octagonal stone dais
  const plinth = new THREE.Mesh(sharedGeos.portalPlinth, materials.vertexPainted);
  plinth.position.y = 0.06;
  plinth.scale.set(1.08, 1.2, 1.08);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  addOutline(plinth, 24);
  group.add(plinth);

  const floorRing = new THREE.Mesh(sharedGeos.portalFloorRing, materials.snakeGold);
  floorRing.rotation.x = Math.PI / 2;
  floorRing.position.y = 0.125;
  group.add(floorRing);

  // Sculpted bronze relay arch / statue frame
  const statueGroup = new THREE.Group();
  if (!isOut) {
    const dirAngle = Math.atan2(cfg.dirX || 1, cfg.dirZ || 0);
    statueGroup.rotation.y = dirAngle;
  } else {
    statueGroup.rotation.y = Math.PI / 2;
  }
  group.add(statueGroup);

  [-0.34, 0.34].forEach((px) => {
    const post = new THREE.Mesh(sharedGeos.portalPillar, materials.bronzeDark);
    post.position.set(px, 0.38, 0);
    post.scale.set(1.05, 1.12, 1.05);
    post.castShadow = true;
    statueGroup.add(post);

    const gem = new THREE.Mesh(sharedGeos.mirrorPivotPin, materials.snakeGold);
    gem.position.set(px * 1.12, 0.56, 0);
    statueGroup.add(gem);
  });

  const outerArch = new THREE.Mesh(sharedGeos.mirrorRing, materials.bronze);
  outerArch.position.set(0, 0.56, 0);
  outerArch.scale.set(1.05, 1.12, 0.9);
  outerArch.castShadow = true;
  statueGroup.add(outerArch);

  const innerArch = new THREE.Mesh(sharedGeos.mirrorInnerRing, materials.snakeGold);
  innerArch.position.set(0, 0.56, 0.01);
  innerArch.scale.set(1.05, 1.12, 1);
  statueGroup.add(innerArch);

  const finial = new THREE.Mesh(sharedGeos.mirrorFinial, materials.snakeGold);
  finial.position.set(0, 1.02, 0);
  finial.scale.set(0.95, 1.35, 0.95);
  statueGroup.add(finial);

  // For portalIn on roomB: frame it inside a carved sandstone sanctuary arch with discreet jade/turquoise halo
  if (!isOut) {
    const jambGeo = applyWorldBoxUVs(
      applyVerticalGradient(new RoundedBoxGeometry(0.18, 1.06, 0.24, 2, 0.035), 0x5c4f59, 0xd0c2aa),
      1.8
    );
    [-0.4, 0.4].forEach((jx) => {
      const jamb = new THREE.Mesh(jambGeo, materials.templeMasonry);
      jamb.position.set(jx, 0.56, -0.04);
      jamb.castShadow = true;
      jamb.receiveShadow = true;
      statueGroup.add(jamb);
    });

    const lintel = new THREE.Mesh(
      applyWorldBoxUVs(
        applyVerticalGradient(new RoundedBoxGeometry(1.06, 0.2, 0.3, 2, 0.04), 0x685a62, 0xd8cab2),
        1.8
      ),
      materials.templeMasonry
    );
    lintel.position.set(0, 1.12, -0.04);
    lintel.castShadow = true;
    statueGroup.add(lintel);

    const lintelTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.038, 0.32),
      materials.jadeTrim
    );
    lintelTrim.position.set(0, 1.05, -0.04);
    statueGroup.add(lintelTrim);

    // Subtle translucent turquoise/jade energy veil inside the carved stone arch
    const archVeilMat = new THREE.MeshBasicMaterial({
      map: radialGlowTex,
      color: 0x4affdf,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const archVeil = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.9), archVeilMat);
    archVeil.position.set(0, 0.56, -0.03);
    statueGroup.add(archVeil);

    const nozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.16, 0.34, 8),
      materials.bronze
    );
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(0, BEAM_Y, 0.24);
    nozzle.castShadow = true;
    statueGroup.add(nozzle);
  }

  // Luminous jade-gold crystal core suspended in the arch
  const coreMat = new THREE.MeshStandardMaterial({
    color: isOut ? 0x6efce0 : 0xffd98a,
    emissive: isOut ? 0x2de8bf : 0xffb238,
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.15,
  });
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), coreMat);
  crystal.position.set(0, BEAM_Y, isOut ? 0 : 0.42);
  statueGroup.add(crystal);

  // Glowing halo sprite at beam height
  const haloMat = new THREE.SpriteMaterial({
    map: isOut ? radialGlowTex : warmGlowTex,
    color: isOut ? 0x64ffe0 : 0xffcc66,
    transparent: true,
    opacity: 0.35,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const halo = new THREE.Sprite(haloMat);
  halo.position.set(0, BEAM_Y, isOut ? 0 : 0.42);
  halo.scale.set(0.68, 0.68, 1);
  statueGroup.add(halo);

  // Floor radial glow disc
  const floorGlowMat = new THREE.MeshBasicMaterial({
    map: isOut ? radialGlowTex : warmGlowTex,
    color: isOut ? 0x4affdf : 0xffbe55,
    transparent: true,
    opacity: 0.26,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const floorGlow = new THREE.Mesh(sharedGeos.portalDisc, floorGlowMat);
  floorGlow.rotation.x = -Math.PI / 2;
  floorGlow.position.y = 0.032;
  group.add(floorGlow);

  // Expanding activation shockwave ring
  const shockMat = new THREE.MeshBasicMaterial({
    map: shockwaveTex,
    color: isOut ? 0x7affea : 0xffd87a,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const shockMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), shockMat);
  shockMesh.rotation.x = -Math.PI / 2;
  shockMesh.position.y = 0.045;
  shockMesh.visible = false;
  group.add(shockMesh);

  levelEntitiesGroup.add(group);

  return {
    type: cfg.type,
    col: cfg.col,
    row: cfg.row,
    x: pos.x,
    z: pos.z,
    dirX: cfg.dirX || 0,
    dirZ: cfg.dirZ || 0,
    roomIndex,
    radius: 0.36,
    group,
    statueGroup,
    crystal,
    coreMat,
    halo,
    haloMat,
    floorGlowMat,
    shock: { mesh: shockMesh, mat: shockMat, active: false, progress: 0 },
    isLit: false,
    energy: 0,
  };
}

function createMirrorEntity(cfg, index, roomIndex = 0) {
  const pos = gridToWorld(cfg.col, cfg.row, roomIndex);
  const root = new THREE.Group();
  root.position.set(pos.x, 0, pos.z);

  const hoverRingMat = new THREE.MeshBasicMaterial({
    color: 0x5effd2,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const hoverRing = new THREE.Mesh(sharedGeos.mirrorHoverRing, hoverRingMat);
  hoverRing.rotation.x = -Math.PI / 2;
  hoverRing.position.y = 0.028;
  root.add(hoverRing);

  // Stepped octagonal pedestal + bronze trim ring for sculpted mirror base
  const plinth = new THREE.Mesh(sharedGeos.mirrorPlinth, materials.vertexPainted);
  plinth.position.y = 0.07;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  addOutline(plinth, 24);
  root.add(plinth);

  const plinthRing = new THREE.Mesh(sharedGeos.mirrorCollar, materials.bronzeDark);
  plinthRing.scale.set(1.16, 0.42, 1.16);
  plinthRing.position.y = 0.15;
  root.add(plinthRing);

  const pivot = new THREE.Group();
  pivot.position.y = 0.14;
  const initialAngle = stepToAngle(cfg.initialStep);
  pivot.rotation.y = initialAngle;
  root.add(pivot);

  const collar = new THREE.Mesh(sharedGeos.mirrorCollar, materials.vertexPainted);
  collar.position.y = 0.06;
  collar.castShadow = true;
  addOutline(collar, 24);
  pivot.add(collar);

  // Circular antique bronze astrolabe ring + fine patinated-gold inner bezel
  const outerRing = new THREE.Mesh(sharedGeos.mirrorRing, materials.bronze);
  outerRing.position.set(0, 0.4, -0.005);
  outerRing.scale.set(1, 1, 0.85);
  outerRing.castShadow = true;
  outerRing.receiveShadow = true;
  pivot.add(outerRing);

  const innerRing = new THREE.Mesh(sharedGeos.mirrorInnerRing, materials.snakeGold);
  innerRing.position.set(0, 0.4, 0.012);
  pivot.add(innerRing);

  // Two lateral bronze pivot arms & gimbal studs connecting the ring to the pedestal
  [-1, 1].forEach((side) => {
    const arm = new THREE.Mesh(sharedGeos.mirrorPivotArm, materials.bronzeDark);
    arm.position.set(side * 0.34, 0.24, -0.005);
    arm.rotation.z = -side * 0.22;
    arm.castShadow = true;
    pivot.add(arm);

    const pin = new THREE.Mesh(sharedGeos.mirrorPivotPin, materials.snakeGold);
    pin.position.set(side * 0.39, 0.4, -0.005);
    pin.castShadow = true;
    pivot.add(pin);
  });

  // Small antique bronze finial crest at top of the astrolabe ring
  const finial = new THREE.Mesh(sharedGeos.mirrorFinial, materials.snakeGold);
  finial.position.set(0, 0.79, -0.005);
  finial.scale.set(0.8, 1.2, 0.8);
  pivot.add(finial);

  // Hammered dark-bronze circular medallion backing
  const backing = new THREE.Mesh(sharedGeos.mirrorBacking, materials.bronzeDark);
  backing.rotation.x = Math.PI / 2;
  backing.position.set(0, 0.4, -0.022);
  backing.castShadow = true;
  backing.receiveShadow = true;
  pivot.add(backing);

  // Circular silver-jade reflective mirror glass disc
  const plate = new THREE.Mesh(sharedGeos.mirrorPlate, materials.mirrorGlass);
  plate.rotation.x = Math.PI / 2;
  plate.position.set(0, 0.4, 0.008);
  pivot.add(plate);

  const chevron = new THREE.Mesh(sharedGeos.mirrorChevron, materials.jadeTrim);
  chevron.rotation.x = Math.PI / 2;
  chevron.position.set(0, 0.08, 0.36);
  pivot.add(chevron);

  const isFixed = Boolean(cfg.fixed);
  const coupleId = cfg.coupleId || null;

  if (isFixed) {
    // Dark riveted stone-bronze locking collar visually indicating an immovable mirror
    const lockCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.46, 0.08, 8),
      materials.stoneDark
    );
    lockCollar.position.y = 0.14;
    root.add(lockCollar);
  }

  if (coupleId) {
    // Colored runic coupling ring linking synchronized mirror pairs
    const coupleColors = { A: 0xc084fc, B: 0xffb84d, C: 0x38bdf8 };
    const coupleMat = new THREE.MeshBasicMaterial({
      color: coupleColors[coupleId] || 0xc084fc,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const coupleRing = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.43, 8), coupleMat);
    coupleRing.rotation.x = -Math.PI / 2;
    coupleRing.position.y = 0.032;
    root.add(coupleRing);
  }

  const hitMesh = new THREE.Mesh(sharedGeos.mirrorHitbox, invisibleHitMat);
  hitMesh.position.y = 0.52;
  hitMesh.userData.mirrorIndex = index;
  root.add(hitMesh);

  levelEntitiesGroup.add(root);
  if (!isFixed) {
    mirrorHitTargets.push(hitMesh);
  }

  // Optional bronze rail track for sliding mirrors (World 4 mechanic)
  let railCells = null;
  let railIndex = 0;
  if (Array.isArray(cfg.rail) && cfg.rail.length >= 2) {
    railCells = cfg.rail.map(([c, r]) => ({ col: c, row: r, ...gridToWorld(c, r, roomIndex) }));
    railIndex = Math.max(0, Math.min(railCells.length - 1, cfg.railIndex ?? 0));
    const startCell = railCells[0];
    const endCell = railCells[railCells.length - 1];
    const dx = endCell.x - startCell.x;
    const dz = endCell.z - startCell.z;
    const railLen = Math.hypot(dx, dz) + 0.52;
    const midX = (startCell.x + endCell.x) * 0.5;
    const midZ = (startCell.z + endCell.z) * 0.5;
    const railAngle = Math.atan2(dx, dz);

    const railGroup = new THREE.Group();
    railGroup.position.set(midX, 0.012, midZ);
    railGroup.rotation.y = railAngle;

    // Dark recessed stone groove
    const grooveGeo = new THREE.BoxGeometry(0.24, 0.016, railLen);
    const grooveMesh = new THREE.Mesh(grooveGeo, materials.bronzeDark);
    grooveMesh.receiveShadow = true;
    grooveMesh.raycast = () => {};
    railGroup.add(grooveMesh);

    // Dual patinated-bronze rail bars
    const barGeo = new THREE.BoxGeometry(0.042, 0.028, railLen - 0.06);
    [-0.125, 0.125].forEach((offsetX) => {
      const bar = new THREE.Mesh(barGeo, materials.bronze);
      bar.position.set(offsetX, 0.008, 0);
      bar.receiveShadow = true;
      bar.raycast = () => {};
      railGroup.add(bar);
    });

    // Bronze end-cap stops
    const capGeo = new THREE.BoxGeometry(0.32, 0.032, 0.06);
    [-railLen * 0.5 + 0.03, railLen * 0.5 - 0.03].forEach((offsetZ) => {
      const cap = new THREE.Mesh(capGeo, materials.snakeGold);
      cap.position.set(0, 0.01, offsetZ);
      cap.raycast = () => {};
      railGroup.add(cap);
    });

    levelEntitiesGroup.add(railGroup);

    // Snap initial mirror position to railIndex
    const initCell = railCells[railIndex];
    root.position.set(initCell.x, 0, initCell.z);
  }

  const startPos = railCells ? railCells[railIndex] : { col: cfg.col, row: cfg.row, x: pos.x, z: pos.z };

  return {
    index,
    col: startPos.col,
    row: startPos.row,
    x: startPos.x,
    z: startPos.z,
    roomIndex,
    fixed: isFixed,
    coupleId,
    initialStep: cfg.initialStep,
    targetStep: cfg.initialStep,
    currentAngle: initialAngle,
    animStartAngle: initialAngle,
    animTargetAngle: initialAngle,
    animElapsed: 1,
    animDuration: 0.34,
    isAnimating: false,
    rail: railCells,
    railIndex,
    railDir: 1,
    lockedRotation: cfg.lockedRotation !== undefined ? Boolean(cfg.lockedRotation) : Boolean(railCells),
    slideAnimating: false,
    slideStartX: startPos.x,
    slideStartZ: startPos.z,
    slideTargetX: startPos.x,
    slideTargetZ: startPos.z,
    slideElapsed: 1,
    slideDuration: 0.26,
    root,
    pivot,
    hoverRingMat,
    bounce: 0,
    hovered: false,
  };
}

function createPressurePlateEntity(cfg, roomIndex = 0) {
  const pos = gridToWorld(cfg.col, cfg.row, roomIndex);
  const group = new THREE.Group();
  group.position.set(pos.x, 0, pos.z);

  // Recessed outer bronze bezel
  const frameGeo = new THREE.BoxGeometry(0.76, 0.024, 0.76);
  const frame = new THREE.Mesh(frameGeo, materials.bronzeDark);
  frame.position.y = 0.012;
  frame.receiveShadow = true;
  frame.raycast = () => {};
  group.add(frame);

  // Movable inner pressure slab with jade rune trim
  const slabGroup = new THREE.Group();
  slabGroup.position.y = 0.036;
  const slabGeo = new THREE.BoxGeometry(0.62, 0.036, 0.62);
  const slab = new THREE.Mesh(slabGeo, materials.vertexPainted);
  slab.receiveShadow = true;
  slab.raycast = () => {};
  slabGroup.add(slab);

  const runeMat = new THREE.MeshBasicMaterial({
    color: 0x3ef0be,
    transparent: true,
    opacity: 0.28,
  });
  const runeRing = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.22, 4), runeMat);
  runeRing.rotation.x = -Math.PI / 2;
  runeRing.rotation.z = Math.PI / 4;
  runeRing.position.y = 0.021;
  runeRing.raycast = () => {};
  slabGroup.add(runeRing);

  group.add(slabGroup);
  levelEntitiesGroup.add(group);

  // Linked movable stone pillars + subtle floor rune link lines
  const linkedPillars = [];
  const linkMats = [];
  (cfg.pillars || []).forEach((pCfg) => {
    const pPos = gridToWorld(pCfg.col, pCfg.row, roomIndex);

    // Floor glowing rune line connecting plate to pillar
    const dx = pPos.x - pos.x;
    const dz = pPos.z - pos.z;
    const dist = Math.hypot(dx, dz);
    const linkMat = new THREE.MeshBasicMaterial({
      color: 0x3ef0be,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    });
    const linkMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.045, dist), linkMat);
    linkMesh.rotation.x = -Math.PI / 2;
    linkMesh.rotation.z = -Math.atan2(dx, dz);
    linkMesh.position.set((pos.x + pPos.x) * 0.5, 0.016, (pos.z + pPos.z) * 0.5);
    linkMesh.raycast = () => {};
    levelEntitiesGroup.add(linkMesh);
    linkMats.push(linkMat);

    // Movable stone pillar with jade rune collar
    const pillarGroup = new THREE.Group();
    pillarGroup.position.set(pPos.x, 0, pPos.z);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.92, 0.68), materials.vertexPainted);
    body.position.y = 0.46;
    body.castShadow = true;
    body.receiveShadow = true;
    addOutline(body, 28);
    pillarGroup.add(body);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.09, 0.76), materials.bronzeDark);
    cap.position.y = 0.94;
    cap.castShadow = true;
    pillarGroup.add(cap);

    const bandMat = new THREE.MeshBasicMaterial({
      color: 0x3ef0be,
      transparent: true,
      opacity: 0.38,
    });
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.71, 0.055, 0.71), bandMat);
    band.position.y = 0.54;
    pillarGroup.add(band);

    levelEntitiesGroup.add(pillarGroup);

    const obsRef = { x: pPos.x, z: pPos.z, radius: 0.42, active: true, roomIndex };
    obstacles.push(obsRef);

    linkedPillars.push({
      group: pillarGroup,
      obsRef,
      bandMat,
      currentY: 0,
    });
  });

  const plateObj = {
    col: cfg.col,
    row: cfg.row,
    x: pos.x,
    z: pos.z,
    roomIndex,
    group,
    slabGroup,
    runeMat,
    linkMats,
    linkedPillars,
    active: false,
    hitByLaser: false,
    energy: 0,
  };
  pressurePlates.push(plateObj);
  return plateObj;
}

function createObstaclePillar(cfg, roomIndex = 0) {
  const pos = gridToWorld(cfg.col, cfg.row, roomIndex);
  // Calibrated low height (~0.85–0.95) strictly above BEAM_Y (0.54) so obstacles
  // clearly block the laser without ever hiding entities behind them in isometric view
  const rawH = cfg.height || 1.3;
  const targetTotalH = THREE.MathUtils.clamp(0.76 + (rawH - 1.0) * 0.3, 0.85, 0.95);
  const group = new THREE.Group();
  group.position.set(pos.x, 0, pos.z);

  // Deterministic per-cell PRNG so no two neighboring ruins look like carbon copies
  const cellSeed = (((cfg.col + 3) * 73856093) ^ ((cfg.row + 7) * 19349663) ^ (cfg.type === 'stele' ? 0x5a3c : 0x1f9d)) >>> 0;
  const rand = createSeededRandom(cellSeed);
  const variant = ((cfg.col * 3 + cfg.row * 5 + (cfg.type === 'stele' ? 0 : 1)) % 3 + 3) % 3;

  if (variant === 0) {
    // Variant A: Low carved masonry altar / ruined wall block with seeded orientation, optional plaque & climbing vine
    const base = new THREE.Mesh(sharedGeos.obstacleBase, materials.templeMasonry);
    base.scale.set(0.94 + rand() * 0.06, 0.54, 0.94 + rand() * 0.06);
    base.position.y = 0.054;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    const blockH = targetTotalH - 0.22;
    const body = new THREE.Mesh(sharedGeos.steleBody, materials.templeMasonry);
    body.scale.set(1.02 + rand() * 0.08, blockH, 1.08 + rand() * 0.1);
    body.position.y = 0.11 + blockH / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // ~62% carry the oxidized verdigris rune plaque
    if (rand() > 0.38) {
      const glyph = new THREE.Mesh(sharedGeos.steleGlyph, materials.jadeTrim);
      glyph.scale.set(0.95 + rand() * 0.12, 0.48 + rand() * 0.1, 1.12);
      glyph.position.y = 0.11 + blockH * (0.5 + (rand() - 0.5) * 0.08);
      group.add(glyph);
    }

    const crest = new THREE.Mesh(sharedGeos.steleCrest, materials.templeMasonry);
    crest.scale.set(1.02 + rand() * 0.06, 0.7, 1.06 + rand() * 0.08);
    crest.position.y = 0.11 + blockH + 0.045;
    crest.rotation.z = (rand() - 0.5) * 0.07;
    crest.castShadow = true;
    crest.receiveShadow = true;
    group.add(crest);

    // Asymmetric off-center moss cushions (0..2 pads)
    const mossCount = Math.floor(rand() * 3);
    for (let m = 0; m < mossCount; m++) {
      const moss = new THREE.Mesh(sharedGeos.steleMoss, m === 0 ? materials.mossCap : materials.vineGreen);
      moss.position.set((rand() - 0.5) * 0.36, 0.11 + blockH + 0.095, (rand() - 0.5) * 0.24);
      moss.scale.set(0.65 + rand() * 0.55, 0.24 + rand() * 0.14, 0.6 + rand() * 0.45);
      moss.rotation.y = rand() * Math.PI;
      group.add(moss);
    }

    // ~55%: slender organic vine/root climbing one corner and draping onto the slab
    if (rand() < 0.55) {
      const sx = rand() > 0.5 ? 1 : -1;
      const sz = rand() > 0.5 ? 1 : -1;
      const vinePts = [
        new THREE.Vector3(sx * 0.34, 0.03, sz * 0.26),
        new THREE.Vector3(sx * 0.32, blockH * 0.42, sz * 0.23),
        new THREE.Vector3(sx * 0.29, blockH * 0.85, sz * 0.19),
        new THREE.Vector3(sx * 0.16, 0.11 + blockH + 0.09, sz * 0.12),
      ];
      const vCurve = new THREE.CatmullRomCurve3(vinePts);
      const vMesh = new THREE.Mesh(new THREE.TubeGeometry(vCurve, 8, 0.019, 5, false), materials.rootWood);
      group.add(vMesh);

      [0.45, 0.82].forEach((t, idx) => {
        const pt = vCurve.getPoint(t);
        const leaf = new THREE.Mesh(_ivyLeafGeo, idx === 0 ? materials.vineGreen : materials.fernBright);
        leaf.position.copy(pt);
        leaf.rotation.set(0.4, sx * 0.9 + idx, sz * 0.5);
        group.add(leaf);
      });
    }

    // 0° / 90° / 180° / 270° deterministic orientation
    group.rotation.y = Math.floor(rand() * 4) * (Math.PI / 2);
  } else if (variant === 1) {
    // Variant B: Varied chiseled masonry rubble cluster (2 to 4 irregular blocks, no square base)
    const hScale = targetTotalH / 0.88;
    const baseRot = rand() * Math.PI * 2;
    const mainBlk = new THREE.Mesh(sharedGeos.rubbleBlockMain, materials.templeMasonry);
    mainBlk.scale.set(0.88 + rand() * 0.22, hScale * (0.9 + rand() * 0.12), 0.88 + rand() * 0.22);
    mainBlk.position.set((rand() - 0.5) * 0.14, 0.35 * hScale, (rand() - 0.5) * 0.14);
    mainBlk.rotation.set((rand() - 0.5) * 0.16, baseRot, (rand() - 0.5) * 0.16);
    mainBlk.castShadow = true;
    mainBlk.receiveShadow = true;
    group.add(mainBlk);

    const extraCount = 1 + Math.floor(rand() * 3); // 1..3 extra blocks (total 2..4)
    for (let b = 0; b < extraCount; b++) {
      const ang = baseRot + (b + 1) * (1.7 + rand() * 0.8);
      const dist = 0.17 + rand() * 0.12;
      const geo = b % 2 === 0 ? sharedGeos.rubbleBlockSide : sharedGeos.rubbleBlockLow;
      const blk = new THREE.Mesh(geo, materials.templeMasonry);
      const s = 0.78 + rand() * 0.32;
      blk.scale.set(s, s * (0.75 + rand() * 0.3), s);
      blk.position.set(Math.cos(ang) * dist, (b % 2 === 0 ? 0.22 : 0.14) * s, Math.sin(ang) * dist);
      blk.rotation.set((rand() - 0.5) * 0.2, ang + rand(), (rand() - 0.5) * 0.2);
      blk.castShadow = true;
      blk.receiveShadow = true;
      group.add(blk);
    }

    // 1 or 2 small moss tufts wedged in the stone crevices
    const creviceMoss = 1 + Math.floor(rand() * 2);
    for (let m = 0; m < creviceMoss; m++) {
      const moss = new THREE.Mesh(sharedGeos.steleMoss, m === 0 ? materials.mossCap : materials.vineGreen);
      moss.position.set((rand() - 0.5) * 0.26, 0.34 + rand() * 0.16, (rand() - 0.5) * 0.26);
      moss.scale.set(0.65 + rand() * 0.55, 0.24 + rand() * 0.14, 0.6 + rand() * 0.45);
      group.add(moss);
    }
  } else {
    // Variant C: Short obliquely-broken fluted column drum with varied break angle, shards & organic top
    const colRot = rand() * Math.PI * 2;
    const plinth = new THREE.Mesh(sharedGeos.brokenColPlinth, materials.templeMasonry);
    plinth.position.y = 0.05;
    plinth.rotation.y = colRot;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    const ring = new THREE.Mesh(sharedGeos.obstacleRing, materials.bronzeDark);
    ring.scale.set(0.84, 0.72, 0.84);
    ring.position.y = 0.125;
    group.add(ring);

    const drumHScale = 0.92 + rand() * 0.14;
    const drum = new THREE.Mesh(sharedGeos.brokenColDrum, materials.flutedColumn);
    drum.scale.set(rand() > 0.5 ? 1 : -1, drumHScale, 1);
    drum.position.set((rand() - 0.5) * 0.06, 0.42 * drumHScale, (rand() - 0.5) * 0.06);
    drum.rotation.y = colRot;
    drum.castShadow = true;
    drum.receiveShadow = true;
    group.add(drum);

    // 0, 1, or 2 fallen cylindrical shards of varied sizes/positions at the base
    const shardCount = Math.floor(rand() * 3);
    for (let s = 0; s < shardCount; s++) {
      const sa = colRot + 0.8 + s * 2.4 + rand() * 0.7;
      const sd = 0.24 + rand() * 0.1;
      const shard = new THREE.Mesh(sharedGeos.brokenColShard, materials.flutedColumn);
      const sc = 0.72 + rand() * 0.42;
      shard.scale.set(sc, sc * (0.8 + rand() * 0.35), sc);
      shard.position.set(Math.cos(sa) * sd, 0.12 * sc, Math.sin(sa) * sd);
      shard.rotation.set(Math.PI / 2 + (rand() - 0.5) * 0.25, sa, (rand() - 0.5) * 0.5);
      shard.castShadow = true;
      shard.receiveShadow = true;
      group.add(shard);
    }

    addOrganicColumnTop(group, 0.25, 0.1 + 0.66 * drumHScale, cellSeed ^ 0x9e3779b9);
  }

  levelEntitiesGroup.add(group);
  obstacles.push({ x: pos.x, z: pos.z, radius: 0.42, roomIndex });
  return group;
}

/* ==========================================================================
   Object-Pooled Double-Cylinder Laser, Impact Flares & Ground Glow Discs
   ========================================================================== */
const beamGroup = new THREE.Group();
scene.add(beamGroup);

const beamPool = [];
const flarePool = [];
const groundGlowPool = [];
const UP_AXIS = new THREE.Vector3(0, 1, 0);
const tmpDir = new THREE.Vector3();

function initLaserPool() {
  const coreGeo = new THREE.CylinderGeometry(0.021, 0.021, 1, 8, 1, true);
  const sheathGeo = new THREE.CylinderGeometry(0.058, 0.058, 1, 10, 1, true);
  const outerHaloGeo = new THREE.CylinderGeometry(0.135, 0.135, 1, 10, 1, true);

  // Crisp slim warm-white core + soft golden sheath & gentle additive outer halo
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xfff8e6 });
  const sheathMat = new THREE.MeshBasicMaterial({
    color: 0xffb833,
    transparent: true,
    opacity: 0.62,
    blending: THREE.NormalBlending,
    depthWrite: false,
  });
  const outerHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffa01e,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  for (let i = 0; i < MAX_BOUNCES; i++) {
    const seg = new THREE.Group();
    seg.add(
      new THREE.Mesh(coreGeo, coreMat),
      new THREE.Mesh(sheathGeo, sheathMat),
      new THREE.Mesh(outerHaloGeo, outerHaloMat)
    );
    seg.visible = false;
    beamGroup.add(seg);
    beamPool.push(seg);
  }

  const flareCoreGeo = new THREE.OctahedronGeometry(0.062, 0);
  const flareHaloGeo = new THREE.OctahedronGeometry(0.17, 1);
  const flareCoreMat = new THREE.MeshBasicMaterial({
    color: 0xfffdf2,
    depthWrite: false,
  });
  const flareHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffb838,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const groundGlowGeo = new THREE.PlaneGeometry(1.95, 1.95);
  const strongGlowMat = new THREE.MeshBasicMaterial({
    map: warmGlowTex,
    transparent: true,
    opacity: 0.76,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const softGlowMat = new THREE.MeshBasicMaterial({
    map: warmGlowTex,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  for (let i = 0; i < MAX_BOUNCES + 1; i++) {
    const flare = new THREE.Group();
    flare.add(
      new THREE.Mesh(flareCoreGeo, flareCoreMat),
      new THREE.Mesh(flareHaloGeo, flareHaloMat)
    );
    flare.visible = false;
    beamGroup.add(flare);
    flarePool.push(flare);

    const disc = new THREE.Mesh(groundGlowGeo, strongGlowMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.032;
    disc.visible = false;
    disc.userData.strongMat = strongGlowMat;
    disc.userData.softMat = softGlowMat;
    beamGroup.add(disc);
    groundGlowPool.push(disc);
  }
}

/* ==========================================================================
   Smart Event-Driven Laser Ray-Tracing (Zero Allocation)
   ========================================================================== */
let laserDirty = true;

function intersectCircle(ox, oz, dx, dz, cx, cz, radius) {
  const fx = ox - cx;
  const fz = oz - cz;
  const b = 2 * (fx * dx + fz * dz);
  const c = fx * fx + fz * fz - radius * radius;
  const disc = b * b - 4 * c;
  if (disc < 0) return null;
  const t = (-b - Math.sqrt(disc)) / 2;
  return t > 0.03 ? t : null;
}

function intersectBounds(ox, oz, dx, dz, extent, centerX = 0) {
  let tMin = Infinity;
  if (Math.abs(dx) > 1e-6) {
    const tx = ((dx > 0 ? centerX + extent : centerX - extent) - ox) / dx;
    if (tx > 0.01 && tx < tMin) tMin = tx;
  }
  if (Math.abs(dz) > 1e-6) {
    const tz = ((dz > 0 ? extent : -extent) - oz) / dz;
    if (tz > 0.01 && tz < tMin) tMin = tz;
  }
  return tMin;
}

const rayQueue = [];

function updateLaser() {
  let segCount = 0;
  let flareCount = 0;
  let glowCount = 0;

  for (let i = 0; i < activeLotuses.length; i++) {
    activeLotuses[i].isLit = false;
  }
  for (let i = 0; i < portals.length; i++) {
    portals[i].hitByLaser = false;
  }
  for (let i = 0; i < quartzes.length; i++) {
    quartzes[i].isLit = false;
  }
  for (let i = 0; i < pressurePlates.length; i++) {
    pressurePlates[i].hitByLaser = false;
  }
  if (dualRoomState.relayOut) dualRoomState.relayOut.isLit = false;
  if (dualRoomState.relayIn) dualRoomState.relayIn.isLit = Boolean(dualRoomState.roomBBeamActive);

  rayQueue.length = 0;
  rayQueue.push({
    ox: emitterPos.x + emitterPos.dirX * 0.44,
    oz: emitterPos.z + emitterPos.dirZ * 0.44,
    dx: emitterPos.dirX,
    dz: emitterPos.dirZ,
    depth: 0,
    roomIndex: 0,
    ignorePortal: null,
    ignoreSplitter: null,
    portalTraversals: 0,
  });

  if (dualRoomState.enabled && dualRoomState.roomBBeamActive && dualRoomState.relayIn) {
    const rIn = dualRoomState.relayIn;
    rayQueue.push({
      ox: rIn.x + rIn.dirX * 0.44,
      oz: rIn.z + rIn.dirZ * 0.44,
      dx: rIn.dirX,
      dz: rIn.dirZ,
      depth: 0,
      roomIndex: 1,
      ignorePortal: null,
      ignoreSplitter: null,
      portalTraversals: 0,
    });
  }

  const MIRROR_HALF_WIDTH = 0.44;
  const EPS = 0.035;
  let qIdx = 0;

  while (qIdx < rayQueue.length && segCount < beamPool.length) {
    const ray = rayQueue[qIdx++];
    if (ray.depth >= 16) continue;

    const { ox, oz, dx, dz, roomIndex } = ray;
    const roomCenterX = roomIndex === 1 ? ROOM_B_OFFSET_X : 0;
    let bestT = intersectBounds(ox, oz, dx, dz, BOARD_EXTENT, roomCenterX);
    let hitType = 'bounds';
    let hitMirror = null;
    let hitPortal = null;
    let hitSplitter = null;
    let hitLotus = null;
    let hitDenom = 0;
    let hitNx = 0;
    let hitNz = 0;

    // 1. Mirrors
    for (const m of mirrors) {
      if (m.roomIndex !== roomIndex) continue;
      const nx = Math.sin(m.currentAngle);
      const nz = Math.cos(m.currentAngle);
      const denom = dx * nx + dz * nz;
      if (Math.abs(denom) < 1e-5) continue;

      const t = ((m.x - ox) * nx + (m.z - oz) * nz) / denom;
      if (t <= EPS || t >= bestT) continue;

      const hx = ox + dx * t;
      const hz = oz + dz * t;
      const tx = Math.cos(m.currentAngle);
      const tz = -Math.sin(m.currentAngle);
      const proj = (hx - m.x) * tx + (hz - m.z) * tz;

      if (Math.abs(proj) <= MIRROR_HALF_WIDTH) {
        bestT = t;
        hitType = denom < 0 ? 'mirror-front' : 'mirror-back';
        hitMirror = m;
        hitDenom = denom;
        hitNx = nx;
        hitNz = nz;
      }
    }

    // 2. Blocking stone pillars & steles
    for (const obs of obstacles) {
      if (obs.active === false || obs.roomIndex !== roomIndex) continue;
      const tObs = intersectCircle(ox, oz, dx, dz, obs.x, obs.z, obs.radius);
      if (tObs !== null && tObs < bestT) {
        bestT = tObs;
        hitType = 'obstacle';
      }
    }

    // 3. Teleportation portals
    for (const p of portals) {
      if (p === ray.ignorePortal || p.roomIndex !== roomIndex) continue;
      const tPort = intersectCircle(ox, oz, dx, dz, p.x, p.z, p.radius);
      if (tPort !== null && tPort < bestT) {
        bestT = tPort;
        hitType = 'portal';
        hitPortal = p;
      }
    }

    // 4. Quartz prism splitters
    for (const sp of splitters) {
      if (sp === ray.ignoreSplitter || sp.roomIndex !== roomIndex) continue;
      const tSplit = intersectCircle(ox, oz, dx, dz, sp.x, sp.z, sp.radius);
      if (tSplit !== null && tSplit < bestT) {
        bestT = tSplit;
        hitType = 'splitter';
        hitSplitter = sp;
      }
    }

    // 5. All active Crystal Lotuses
    for (const l of activeLotuses) {
      if ((l.roomIndex || 0) !== roomIndex) continue;
      const tLotus = intersectCircle(ox, oz, dx, dz, l.x, l.z, 0.36);
      if (tLotus !== null && tLotus < bestT) {
        bestT = tLotus;
        hitType = 'lotus';
        hitLotus = l;
      }
    }

    // 5b. Room A exit relay portal (portalOut)
    if (dualRoomState.enabled && roomIndex === 0 && dualRoomState.relayOut) {
      const rOut = dualRoomState.relayOut;
      const tRelay = intersectCircle(ox, oz, dx, dz, rOut.x, rOut.z, rOut.radius);
      if (tRelay !== null && tRelay < bestT) {
        bestT = tRelay;
        hitType = 'relayOut';
      }
    }

    // 6. Emitter body (or Room B portalIn body) on subsequent rays
    if (ray.depth > 0) {
      if (roomIndex === 0) {
        const tEmit = intersectCircle(ox, oz, dx, dz, emitterPos.x, emitterPos.z, 0.38);
        if (tEmit !== null && tEmit < bestT) {
          bestT = tEmit;
          hitType = 'emitter';
        }
      } else if (dualRoomState.relayIn) {
        const tIn = intersectCircle(ox, oz, dx, dz, dualRoomState.relayIn.x, dualRoomState.relayIn.z, 0.38);
        if (tIn !== null && tIn < bestT) {
          bestT = tIn;
          hitType = 'emitter';
        }
      }
    }

    let ex = ox + dx * bestT;
    let ez = oz + dz * bestT;

    if (hitType === 'lotus' && hitLotus) {
      ex = hitLotus.x;
      ez = hitLotus.z;
      hitLotus.isLit = true;
    } else if (hitType === 'relayOut' && dualRoomState.relayOut) {
      ex = dualRoomState.relayOut.x;
      ez = dualRoomState.relayOut.z;
      dualRoomState.relayOut.isLit = true;
    } else if (hitType === 'portal' && hitPortal) {
      ex = hitPortal.x;
      ez = hitPortal.z;
    } else if (hitType === 'splitter' && hitSplitter) {
      ex = hitSplitter.x;
      ez = hitSplitter.z;
    }

    const vx = ex - ox;
    const vz = ez - oz;
    const dist = Math.hypot(vx, vz);
    if (dist >= 0.01 && segCount < beamPool.length) {
      const segMesh = beamPool[segCount++];
      segMesh.visible = true;
      segMesh.position.set((ox + ex) * 0.5, BEAM_Y, (oz + ez) * 0.5);
      tmpDir.set(vx / dist, 0, vz / dist);
      segMesh.quaternion.setFromUnitVectors(UP_AXIS, tmpDir);
      segMesh.scale.set(1, dist, 1);

      // Reactive quartz pass-through check (illuminates crystals without blocking or bending the beam)
      if (quartzes.length > 0) {
        const invDistSq = 1 / (dist * dist);
        for (let qi = 0; qi < quartzes.length; qi++) {
          const q = quartzes[qi];
          if (q.isLit || q.roomIndex !== roomIndex) continue;
          const tProj = THREE.MathUtils.clamp(((q.x - ox) * vx + (q.z - oz) * vz) * invDistSq, 0, 1);
          const px = ox + vx * tProj;
          const pz = oz + vz * tProj;
          if (Math.hypot(q.x - px, q.z - pz) <= 0.36) {
            q.isLit = true;
          }
        }
      }

      // Pressure-plate pass-through check (laser beam can also activate pressure plates)
      if (pressurePlates.length > 0) {
        const invDistSq = 1 / (dist * dist);
        for (let pi = 0; pi < pressurePlates.length; pi++) {
          const pp = pressurePlates[pi];
          if (pp.hitByLaser || pp.roomIndex !== roomIndex) continue;
          const tProj = THREE.MathUtils.clamp(((pp.x - ox) * vx + (pp.z - oz) * vz) * invDistSq, 0, 1);
          const px = ox + vx * tProj;
          const pz = oz + vz * tProj;
          if (Math.hypot(pp.x - px, pp.z - pz) <= 0.36) {
            pp.hitByLaser = true;
          }
        }
      }
    }

    if (hitType !== 'bounds') {
      const isStrong =
        hitType === 'mirror-front' ||
        hitType === 'lotus' ||
        hitType === 'relayOut' ||
        hitType === 'portal' ||
        hitType === 'splitter';
      if (flareCount < flarePool.length) {
        const fMesh = flarePool[flareCount++];
        fMesh.visible = true;
        fMesh.position.set(ex, BEAM_Y, ez);
        fMesh.userData.baseScale = isStrong ? 1.0 : 0.58;
        fMesh.scale.setScalar(fMesh.userData.baseScale);
      }

      if (
        hitType !== 'lotus' &&
        hitType !== 'relayOut' &&
        hitType !== 'portal' &&
        hitType !== 'splitter' &&
        glowCount < groundGlowPool.length
      ) {
        const disc = groundGlowPool[glowCount++];
        const offsetX = hitType === 'mirror-front' ? hitNx * 0.2 : -dx * 0.14;
        const offsetZ = hitType === 'mirror-front' ? hitNz * 0.2 : -dz * 0.14;
        disc.visible = true;
        disc.position.set(ex + offsetX, 0.032, ez + offsetZ);
        disc.material = hitType === 'mirror-front' ? disc.userData.strongMat : disc.userData.softMat;
        disc.scale.setScalar(hitType === 'mirror-front' ? 1.0 : 0.68);
      }
    }

    // Enqueue outgoing rays
    if (hitType === 'mirror-front' && hitMirror) {
      const rx = dx - 2 * hitDenom * hitNx;
      const rz = dz - 2 * hitDenom * hitNz;
      const len = Math.hypot(rx, rz) || 1;
      const ndx = rx / len;
      const ndz = rz / len;
      rayQueue.push({
        ox: ex + ndx * 0.015,
        oz: ez + ndz * 0.015,
        dx: ndx,
        dz: ndz,
        depth: ray.depth + 1,
        roomIndex,
        ignorePortal: null,
        ignoreSplitter: null,
        portalTraversals: ray.portalTraversals,
      });
    } else if (hitType === 'portal' && hitPortal && ray.portalTraversals < 6) {
      const beamAngle = Math.atan2(dx, dz);
      hitPortal.targetAngle = beamAngle;
      hitPortal.hitByLaser = true;
      const twin = portals.find((p) => p.id === hitPortal.id && p.roomIndex === roomIndex && p !== hitPortal);
      if (twin) {
        twin.targetAngle = beamAngle;
        twin.hitByLaser = true;
        if (flareCount < flarePool.length) {
          const exitFlare = flarePool[flareCount++];
          exitFlare.visible = true;
          exitFlare.position.set(twin.x, BEAM_Y, twin.z);
          exitFlare.userData.baseScale = 1.0;
          exitFlare.scale.setScalar(1.0);
        }
        rayQueue.push({
          ox: twin.x,
          oz: twin.z,
          dx,
          dz,
          depth: ray.depth + 1,
          roomIndex,
          ignorePortal: twin,
          ignoreSplitter: null,
          portalTraversals: ray.portalTraversals + 1,
        });
      }
    } else if (hitType === 'splitter' && hitSplitter) {
      // Split into 2 perpendicular beams (left & right of incoming direction)
      rayQueue.push({
        ox: hitSplitter.x,
        oz: hitSplitter.z,
        dx: -dz,
        dz: dx,
        depth: ray.depth + 1,
        roomIndex,
        ignorePortal: null,
        ignoreSplitter: hitSplitter,
        portalTraversals: ray.portalTraversals,
      });
      rayQueue.push({
        ox: hitSplitter.x,
        oz: hitSplitter.z,
        dx: dz,
        dz: -dx,
        depth: ray.depth + 1,
        roomIndex,
        ignorePortal: null,
        ignoreSplitter: hitSplitter,
        portalTraversals: ray.portalTraversals,
      });
    }
  }

  for (let i = segCount; i < beamPool.length; i++) beamPool[i].visible = false;
  for (let i = flareCount; i < flarePool.length; i++) flarePool[i].visible = false;
  for (let i = glowCount; i < groundGlowPool.length; i++) groundGlowPool[i].visible = false;

  // Default orientation for unlit portals: face their twin (or isometric camera if alone)
  for (let i = 0; i < portals.length; i++) {
    const p = portals[i];
    if (!p.hitByLaser) {
      const twin = portals.find((t) => t.id === p.id && t !== p);
      p.targetAngle = twin ? Math.atan2(twin.x - p.x, twin.z - p.z) : Math.PI / 4;
    }
  }
}

/* ==========================================================================
   Totem Finale Cinematic (Level 15 of Each World) & World Themes
   ========================================================================== */
const totemFinale = {
  active: false,
  completed: false,
  elapsed: 0,
  duration: 2.55,
  lotus: null,
  hiddenTile: null,
  rootGroup: new THREE.Group(),
  halfLeft: null,
  halfRight: null,
  monolith: null,
  runeMat: null,
  flashMesh: null,
  flashMat: null,
  dustParticles: [],
};

function buildTotemFinaleRig() {
  totemFinale.rootGroup.visible = false;
  scene.add(totemFinale.rootGroup);

  // Two sliding half-tiles that part smoothly when the floor splits under the lotus
  const halfGeo = createBeveledTileGeometry((TILE_SIZE - 0.05) * 0.5, 0.17, TILE_SIZE - 0.034);
  totemFinale.halfLeft = new THREE.Mesh(halfGeo, materials.tileRunes);
  totemFinale.halfLeft.receiveShadow = true;
  totemFinale.halfRight = new THREE.Mesh(halfGeo, materials.tileRunes);
  totemFinale.halfRight.receiveShadow = true;
  totemFinale.rootGroup.add(totemFinale.halfLeft, totemFinale.halfRight);

  // Ancient engraved Totem monolith (PBR stone + patinated bronze bands + emissive jade/gold runes)
  const mono = new THREE.Group();
  const bodyGeo = applyWorldBoxUVs(
    applyVerticalGradient(new RoundedBoxGeometry(0.68, 1.55, 0.68, 2, 0.05), 0x584a54, 0xd4c6ae),
    1.8
  );
  const body = new THREE.Mesh(bodyGeo, materials.templeMasonry);
  body.position.y = 0.775;
  body.castShadow = true;
  body.receiveShadow = true;
  mono.add(body);

  // Three patinated bronze structural rings & gold trim
  [0.26, 0.82, 1.38].forEach((ry) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.085, 0.75), materials.bronze);
    band.position.y = ry;
    band.castShadow = true;
    mono.add(band);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.77, 0.025, 0.77), materials.snakeGold);
    trim.position.y = ry + 0.045;
    mono.add(trim);
  });

  // Glowing jade/gold engraved totem runes on all 4 faces
  totemFinale.runeMat = new THREE.MeshStandardMaterial({
    color: 0x7affea,
    emissive: 0x38ffd8,
    emissiveIntensity: 0.4,
    roughness: 0.2,
    metalness: 0.2,
  });
  const runeGeo = new THREE.BoxGeometry(0.18, 0.38, 0.72);
  const runeA = new THREE.Mesh(runeGeo, totemFinale.runeMat);
  runeA.position.y = 0.54;
  const runeB = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.38, 0.18), totemFinale.runeMat);
  runeB.position.y = 1.1;
  mono.add(runeA, runeB);

  totemFinale.monolith = mono;
  totemFinale.rootGroup.add(mono);

  // Soft golden-jade crest flash when the Totem locks into place
  totemFinale.flashMat = new THREE.MeshBasicMaterial({
    map: warmGlowTex,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  totemFinale.flashMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), totemFinale.flashMat);
  totemFinale.flashMesh.rotation.x = -Math.PI / 2;
  totemFinale.flashMesh.position.y = 1.62;
  totemFinale.rootGroup.add(totemFinale.flashMesh);

  // Lightweight golden dust burst particles emerging from the split floor
  const pGeo = new THREE.OctahedronGeometry(0.048, 0);
  for (let i = 0; i < 16; i++) {
    const pMat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0xffe296 : 0x7effe4,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pMesh = new THREE.Mesh(pGeo, pMat);
    pMesh.visible = false;
    totemFinale.rootGroup.add(pMesh);
    totemFinale.dustParticles.push({
      mesh: pMesh,
      mat: pMat,
      angle: (i / 16) * Math.PI * 2,
      speed: 0.55 + (i % 4) * 0.22,
      radius: 0.25 + (i % 3) * 0.18,
    });
  }
}

function resetTotemFinale() {
  totemFinale.active = false;
  totemFinale.completed = false;
  totemFinale.elapsed = 0;
  totemFinale.rootGroup.visible = false;
  if (totemFinale.hiddenTile) {
    totemFinale.hiddenTile.visible = true;
    totemFinale.hiddenTile = null;
  }
  if (totemFinale.lotus) {
    totemFinale.lotus.root.position.y = 0;
    totemFinale.lotus = null;
  }
  for (const p of totemFinale.dustParticles) {
    p.mesh.visible = false;
    p.mat.opacity = 0;
  }
  totemFinale.flashMat.opacity = 0;
}

function playTotemFinale() {
  if (totemFinale.active || totemFinale.completed || activeLotuses.length === 0) return;
  const primaryLotus = activeLotuses[0];
  const lvl = getCurrentLevels()[currentLevelIndex];
  const lotusOwner = Array.isArray(lvl.rooms) && lvl.rooms.length === 2 ? lvl.rooms[1] : lvl;
  const lSpec = (lotusOwner.lotuses && lotusOwner.lotuses[0]) || lotusOwner.lotus;
  const tilesGrid = (dualRoomState.enabled && primaryLotus.roomIndex === 1) ? boardTilesB : boardTiles;

  totemFinale.active = true;
  totemFinale.elapsed = 0;
  totemFinale.lotus = primaryLotus;
  totemFinale.rootGroup.position.set(primaryLotus.x, 0, primaryLotus.z);
  totemFinale.rootGroup.visible = true;

  // Hide the intact tile beneath the lotus and place the two sliding half-tiles
  if (lSpec && tilesGrid[lSpec.row] && tilesGrid[lSpec.row][lSpec.col]) {
    totemFinale.hiddenTile = tilesGrid[lSpec.row][lSpec.col];
    totemFinale.hiddenTile.visible = false;
  }
  const halfOffset = (TILE_SIZE - 0.05) * 0.25;
  totemFinale.halfLeft.position.set(-halfOffset, -0.085, 0);
  totemFinale.halfRight.position.set(halfOffset, -0.085, 0);
  totemFinale.monolith.position.y = -1.65;
  totemFinale.runeMat.emissiveIntensity = 0.4;
  totemFinale.flashMat.opacity = 0;

  for (const p of totemFinale.dustParticles) {
    p.mesh.visible = true;
    p.mat.opacity = 0;
  }

  playStoneClick();
  triggerAllShockwaves();
  playAwakeningMelody();
}

// Smooth golden/dark CSS overlay for transitions between worlds
const worldFadeOverlay = document.createElement('div');
Object.assign(worldFadeOverlay.style, {
  position: 'fixed',
  inset: '0',
  pointerEvents: 'none',
  zIndex: '999',
  opacity: '0',
  transition: 'opacity 0.42s ease',
  background: 'radial-gradient(circle at 50% 48%, rgba(255, 206, 138, 0.34), rgba(14, 12, 28, 0.94) 72%)',
});
document.body.appendChild(worldFadeOverlay);

// World 2 warm flickering candle/brazier lights (strictly 3 PointLights + 7 visual candle clusters for 60 fps)
const world2BraziersGroup = new THREE.Group();
world2BraziersGroup.visible = false;
scene.add(world2BraziersGroup);
const world2Braziers = [];
const world2Candles = [];

function buildWorld2Braziers() {
  const edge = (GRID_SIZE * TILE_SIZE) / 2;
  const cupGeo = new THREE.CylinderGeometry(0.11, 0.075, 0.08, 8);
  const flameGeo = new THREE.ConeGeometry(0.052, 0.16, 6);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffb347 });
  const spots = [
    { x: -edge - 0.12, y: 1.12, z: edge + 0.08, phase: 0.4 },
    { x: edge + 0.14, y: 0.86, z: edge + 0.1, phase: 2.3 },
    { x: 1.55, y: 3.04, z: -edge - 0.58, phase: 4.1 },
  ];

  spots.forEach((s) => {
    const holder = new THREE.Group();
    holder.position.set(s.x, s.y, s.z);

    const cup = new THREE.Mesh(cupGeo, materials.bronzeDark);
    holder.add(cup);

    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.y = 0.11;
    holder.add(flame);

    const haloMat = new THREE.SpriteMaterial({
      map: warmGlowTex,
      color: 0xff9f45,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const halo = new THREE.Sprite(haloMat);
    halo.position.y = 0.14;
    halo.scale.set(0.62, 0.62, 1);
    holder.add(halo);

    const light = new THREE.PointLight(0xff943b, 3.8, 6.4, 2);
    light.position.set(0, 0.22, 0);
    holder.add(light);

    world2BraziersGroup.add(holder);
    world2Braziers.push({ light, flame, halo, phase: s.phase });
  });

  // 7 visual-only ivory wax candle clusters (zero extra PointLights -> 60 fps mobile)
  const waxGeo = new THREE.CylinderGeometry(0.03, 0.035, 1, 7);
  const waxMat = new THREE.MeshStandardMaterial({
    color: 0xf2e8d5,
    emissive: 0x3b2410,
    emissiveIntensity: 0.22,
    roughness: 0.72,
    metalness: 0.0,
  });
  const miniFlameGeo = new THREE.ConeGeometry(0.024, 0.085, 5);
  const miniFlameMat = new THREE.MeshBasicMaterial({ color: 0xffc864 });

  const candleClusters = [
    // Back-left wall top ledges
    { x: -edge - 0.56, y: 2.6, z: -2.55, items: [[0, 0, 0.24], [0.09, 0.07, 0.16], [-0.07, 0.09, 0.19]] },
    { x: -edge - 0.56, y: 2.6, z: -0.72, items: [[0, 0, 0.22], [0.08, -0.06, 0.14]] },
    // Back-right side wall top ledge
    { x: 2.65, y: 1.68, z: -edge - 0.58, items: [[0, 0, 0.25], [0.1, 0.05, 0.17], [-0.09, 0.06, 0.15]] },
    // Near waterfall basin
    { x: -0.86, y: 0.32, z: -edge - 0.22, items: [[0, 0, 0.2], [0.08, 0.06, 0.14]] },
    // Top of front-left staircase balustrade
    { x: -0.96, y: 0.04, z: edge + 0.18, items: [[0, 0, 0.21], [0.07, -0.06, 0.15]] },
    // Top of front-right staircase balustrade
    { x: edge + 0.18, y: 0.04, z: 1.51, items: [[0, 0, 0.2], [-0.06, 0.08, 0.14]] },
    // Foot of back-left fluted column
    { x: -edge - 0.02, y: 0.28, z: -2.95, items: [[0, 0, 0.23], [0.08, 0.07, 0.16]] },
  ];

  let cIdx = 0;
  candleClusters.forEach((cl) => {
    cl.items.forEach(([ox, oz, h]) => {
      const cg = new THREE.Group();
      cg.position.set(cl.x + ox, cl.y, cl.z + oz);

      const wax = new THREE.Mesh(waxGeo, waxMat);
      wax.scale.y = h;
      wax.position.y = h * 0.5;
      cg.add(wax);

      const flame = new THREE.Mesh(miniFlameGeo, miniFlameMat);
      flame.position.y = h + 0.045;
      cg.add(flame);

      const haloMat = new THREE.SpriteMaterial({
        map: warmGlowTex,
        color: 0xffae52,
        transparent: true,
        opacity: 0.58,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const halo = new THREE.Sprite(haloMat);
      halo.position.y = h + 0.06;
      halo.scale.set(0.36, 0.36, 1);
      cg.add(halo);

      world2BraziersGroup.add(cg);
      world2Candles.push({ flame, halo, haloMat, phase: cIdx * 1.37 + 0.5 });
      cIdx++;
    });
  });
}

// World-adapted ambient aerial wildlife (bats, 2-segment swallows, World 2 fireflies — 0 shadows, 0 raycast, 60 fps)
const ambientCrittersGroup = new THREE.Group();
scene.add(ambientCrittersGroup);
const world2FirefliesGroup = new THREE.Group();
world2FirefliesGroup.visible = false;
ambientCrittersGroup.add(world2FirefliesGroup);

const critterBats = [];
const critterBirds = [];
const world2Fireflies = [];
let critterBirdMat = null;

function createBatWingGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, 0.05);
  s.quadraticCurveTo(0.14, 0.14, 0.28, 0.07);
  s.quadraticCurveTo(0.36, 0.02, 0.42, -0.04);
  // 3 scalloped membranous lobes along trailing edge
  s.quadraticCurveTo(0.32, -0.02, 0.26, -0.11);
  s.quadraticCurveTo(0.19, -0.03, 0.12, -0.1);
  s.quadraticCurveTo(0.06, -0.03, 0, -0.07);
  s.closePath();
  const geo = new THREE.ShapeGeometry(s, 5);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function createSwallowInnerWingGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, 0.06);
  s.quadraticCurveTo(0.12, 0.09, 0.22, 0.04);
  s.lineTo(0.22, -0.05);
  s.quadraticCurveTo(0.1, -0.06, 0, -0.07);
  s.closePath();
  const geo = new THREE.ShapeGeometry(s, 4);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function createSwallowOuterWingGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, 0.04);
  s.quadraticCurveTo(0.14, 0.02, 0.28, -0.07);
  s.quadraticCurveTo(0.12, -0.06, 0, -0.05);
  s.closePath();
  const geo = new THREE.ShapeGeometry(s, 4);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function createForkedTailGeometry() {
  const s = new THREE.Shape();
  s.moveTo(-0.04, 0);
  s.lineTo(-0.09, -0.2);
  s.lineTo(0, -0.11);
  s.lineTo(0.09, -0.2);
  s.lineTo(0.04, 0);
  s.closePath();
  const geo = new THREE.ShapeGeometry(s, 2);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function scheduleNextFlyerPass(f, initialDelay = false) {
  f.waiting = true;
  f.waitTimer = initialDelay ? 0.8 + Math.random() * 4.5 : 2.0 + Math.random() * 8.0;
  f.root.visible = false;

  // Pick varied off-screen entry & exit points (high sweeps or skimming back walls, never blocking board)
  const radius = 12.8 + Math.random() * 2.4;
  const entryAngle = Math.random() * Math.PI * 2;
  const exitAngle = entryAngle + Math.PI * (0.72 + Math.random() * 0.56);
  const isHighBg = Math.random() < 0.55;
  const baseY = isHighBg ? 4.4 + Math.random() * 2.4 : 3.25 + Math.random() * 1.25;

  f.startPos.set(Math.cos(entryAngle) * radius, baseY + (Math.random() - 0.5) * 0.8, Math.sin(entryAngle) * radius);
  f.endPos.set(Math.cos(exitAngle) * radius, baseY + (Math.random() - 0.5) * 1.1, Math.sin(exitAngle) * radius);

  // Push mid-trajectory gently toward rear/periphery so critters never cross low over mirrors
  const midX = (f.startPos.x + f.endPos.x) * 0.5 + (Math.random() - 0.5) * 3.8;
  const midZ = (f.startPos.z + f.endPos.z) * 0.5 - (1.2 + Math.random() * 2.6);
  f.ctrlPos.set(midX, baseY + (Math.random() - 0.5) * 1.0, midZ);

  f.speed = f.kind === 'bat' ? 0.14 + Math.random() * 0.08 : 0.11 + Math.random() * 0.07;
  f.t = 0;
  f.scale = 0.75 + Math.random() * 0.5;
  f.root.scale.setScalar(f.scale);
  f.flapPhase = Math.random() * Math.PI * 2;
  f.flapSpeed = f.kind === 'bat' ? 16.5 + Math.random() * 4.5 : 10.5 + Math.random() * 2.8;
  f.driftFreq1 = 1.4 + Math.random() * 1.2;
  f.driftFreq2 = 2.7 + Math.random() * 1.6;
  f.driftAmpY = f.kind === 'bat' ? 0.24 + Math.random() * 0.16 : 0.18 + Math.random() * 0.14;
  f.driftAmpSide = 0.3 + Math.random() * 0.35;
  f.glideCycle = 2.4 + Math.random() * 2.2;
  f.prevPos.copy(f.startPos);
}

function buildAmbientCritters() {
  // 1. Bats (World 2 · Moonlit candlelight) — 1 shared material, 4 pooled instances
  const batMat = new THREE.MeshStandardMaterial({
    color: 0x1c1b29,
    emissive: 0x0b0f22,
    emissiveIntensity: 0.35,
    roughness: 0.82,
    metalness: 0.12,
    side: THREE.DoubleSide,
  });
  const batBodyGeo = new THREE.SphereGeometry(0.052, 6, 5);
  batBodyGeo.scale(0.85, 0.65, 1.9);
  const batEarGeo = new THREE.ConeGeometry(0.018, 0.048, 4);
  const batWingGeo = createBatWingGeometry();

  for (let i = 0; i < 4; i++) {
    const root = new THREE.Group();
    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    const body = new THREE.Mesh(batBodyGeo, batMat);
    bodyGroup.add(body);

    [-0.022, 0.022].forEach((ex) => {
      const ear = new THREE.Mesh(batEarGeo, batMat);
      ear.position.set(ex, 0.036, 0.06);
      ear.rotation.x = 0.25;
      bodyGroup.add(ear);
    });

    const wingR = new THREE.Group();
    wingR.add(new THREE.Mesh(batWingGeo, batMat));
    bodyGroup.add(wingR);

    const wingL = new THREE.Group();
    const wingLMesh = new THREE.Mesh(batWingGeo, batMat);
    wingLMesh.scale.x = -1;
    wingL.add(wingLMesh);
    bodyGroup.add(wingL);

    ambientCrittersGroup.add(root);
    const bat = {
      kind: 'bat',
      root,
      bodyGroup,
      wingL,
      wingR,
      startPos: new THREE.Vector3(),
      ctrlPos: new THREE.Vector3(),
      endPos: new THREE.Vector3(),
      prevPos: new THREE.Vector3(),
      curPos: new THREE.Vector3(),
      waiting: true,
      waitTimer: 0,
      t: 0,
      speed: 0.16,
      scale: 1,
      flapPhase: 0,
      flapSpeed: 18,
      driftFreq1: 1.8,
      driftFreq2: 3.1,
      driftAmpY: 0.25,
      driftAmpSide: 0.35,
      glideCycle: 3,
      roll: 0,
    };
    scheduleNextFlyerPass(bat, true);
    critterBats.push(bat);
  }

  // 2. Swallows / Birds (Worlds 1 & 3) — 2-segment articulated wings, forked tail, 1 shared material
  critterBirdMat = new THREE.MeshStandardMaterial({
    color: 0x241f30,
    roughness: 0.72,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const birdBodyGeo = new THREE.SphereGeometry(0.048, 6, 5);
  birdBodyGeo.scale(0.75, 0.7, 2.2);
  const tailGeo = createForkedTailGeometry();
  const innerWingGeo = createSwallowInnerWingGeometry();
  const outerWingGeo = createSwallowOuterWingGeometry();

  for (let i = 0; i < 4; i++) {
    const root = new THREE.Group();
    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    bodyGroup.add(new THREE.Mesh(birdBodyGeo, critterBirdMat));

    const tail = new THREE.Mesh(tailGeo, critterBirdMat);
    tail.position.set(0, 0.005, -0.09);
    bodyGroup.add(tail);

    const wingR = new THREE.Group();
    wingR.add(new THREE.Mesh(innerWingGeo, critterBirdMat));
    const outerR = new THREE.Group();
    outerR.position.set(0.21, 0, 0);
    outerR.add(new THREE.Mesh(outerWingGeo, critterBirdMat));
    wingR.add(outerR);
    bodyGroup.add(wingR);

    const wingL = new THREE.Group();
    const innerLMesh = new THREE.Mesh(innerWingGeo, critterBirdMat);
    innerLMesh.scale.x = -1;
    wingL.add(innerLMesh);
    const outerL = new THREE.Group();
    outerL.position.set(-0.21, 0, 0);
    const outerLMesh = new THREE.Mesh(outerWingGeo, critterBirdMat);
    outerLMesh.scale.x = -1;
    outerL.add(outerLMesh);
    wingL.add(outerL);
    bodyGroup.add(wingL);

    ambientCrittersGroup.add(root);
    const bird = {
      kind: 'bird',
      root,
      bodyGroup,
      wingL,
      wingR,
      outerL,
      outerR,
      startPos: new THREE.Vector3(),
      ctrlPos: new THREE.Vector3(),
      endPos: new THREE.Vector3(),
      prevPos: new THREE.Vector3(),
      curPos: new THREE.Vector3(),
      waiting: true,
      waitTimer: 0,
      t: 0,
      speed: 0.13,
      scale: 1,
      flapPhase: 0,
      flapSpeed: 11,
      driftFreq1: 1.5,
      driftFreq2: 2.8,
      driftAmpY: 0.2,
      driftAmpSide: 0.35,
      glideCycle: 3.2,
      roll: 0,
    };
    scheduleNextFlyerPass(bird, true);
    critterBirds.push(bird);
  }

  // 3. World 2 Fireflies (10 tiny warm amber/jade sprites drifting around candles & fountain)
  const edge = (GRID_SIZE * TILE_SIZE) / 2;
  const fireflyAnchors = [
    [-edge - 0.4, 2.9, -2.3], [-edge - 0.35, 2.85, -0.8], [2.5, 2.05, -edge - 0.45],
    [-0.7, 0.85, -edge - 0.18], [0.45, 1.25, -edge - 0.12], [-1.05, 0.55, edge + 0.2],
    [edge + 0.22, 0.55, 1.45], [-edge - 0.1, 1.35, edge + 0.12], [edge + 0.18, 1.15, edge + 0.14],
    [1.55, 3.35, -edge - 0.45],
  ];
  fireflyAnchors.forEach(([ax, ay, az], idx) => {
    const isAmber = idx % 3 !== 0;
    const mat = new THREE.SpriteMaterial({
      map: isAmber ? warmGlowTex : radialGlowTex,
      color: isAmber ? 0xffc46b : 0x7effe4,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    const baseSize = 0.14 + (idx % 3) * 0.035;
    sp.scale.set(baseSize, baseSize, 1);
    world2FirefliesGroup.add(sp);
    world2Fireflies.push({
      sprite: sp,
      mat,
      ax, ay, az,
      baseSize,
      speed: 0.42 + (idx % 4) * 0.12,
      phase: idx * 1.73,
    });
  });
}

/* ==========================================================================
   Discreet Spiders (buildWallSpider) — Big Wall Spider + Small Ledge Spider
   ========================================================================== */
const spiderSystem = {
  cobweb: null,
  wall: null,
  floor: null,
};

function createCobwebTexture() {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const spokes = 7;
  const maxR = size * 0.92;
  ctx.strokeStyle = 'rgba(235, 228, 215, 0.55)';
  ctx.lineWidth = 1.0;

  const angles = [];
  for (let i = 0; i < spokes; i++) {
    const a = (i / (spokes - 1)) * (Math.PI * 0.5);
    angles.push(a);
    ctx.beginPath();
    ctx.moveTo(2, 2);
    ctx.lineTo(2 + Math.cos(a) * maxR, 2 + Math.sin(a) * maxR);
    ctx.stroke();
  }

  ctx.lineWidth = 0.8;
  for (let r = 16; r < maxR - 8; r += 14) {
    ctx.strokeStyle = `rgba(235, 228, 215, ${0.42 * (1 - r / maxR) + 0.12})`;
    ctx.beginPath();
    for (let i = 0; i < angles.length - 1; i++) {
      const a0 = angles[i];
      const a1 = angles[i + 1];
      const x0 = 2 + Math.cos(a0) * r;
      const y0 = 2 + Math.sin(a0) * r;
      const x1 = 2 + Math.cos(a1) * r;
      const y1 = 2 + Math.sin(a1) * r;
      const midA = (a0 + a1) * 0.5;
      const sagR = r * 0.88;
      const cx = 2 + Math.cos(midA) * sagR;
      const cy = 2 + Math.sin(midA) * sagR;
      if (i === 0) ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx, cy, x1, y1);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildWallSpider() {
  const edge = (GRID_SIZE * TILE_SIZE) / 2;
  const backX = -edge - 0.52;
  const backZ = -edge - 0.52;

  // Shared lightweight geometries & material for both spiders (0 shadows, 0 raycast)
  const spiderMat = new THREE.MeshStandardMaterial({
    color: 0x2b2420,
    roughness: 0.56,
    metalness: 0.12,
  });
  const sphereGeo = new THREE.SphereGeometry(1, 8, 6);
  const palpGeo = new THREE.CylinderGeometry(0.0045, 0.003, 0.032, 5);
  const femurGeo = new THREE.CylinderGeometry(0.0052, 0.004, 0.078, 5);
  femurGeo.translate(0, 0.039, 0);
  const tibiaGeo = new THREE.CylinderGeometry(0.004, 0.0022, 0.092, 5);
  tibiaGeo.translate(0, 0.046, 0);
  const legAngles = [0.68, 0.22, -0.28, -0.82];
  const legAttachY = [0.042, 0.03, 0.018, 0.006];

  function createSpiderRig(scale, withContactShadow = false) {
    const root = new THREE.Group();
    root.scale.setScalar(scale);
    scene.add(root);

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    if (withContactShadow) {
      const shadowDisc = new THREE.Mesh(
        new THREE.CircleGeometry(0.095, 12),
        new THREE.MeshBasicMaterial({
          color: 0x16100c,
          transparent: true,
          opacity: 0.28,
          depthWrite: false,
        })
      );
      shadowDisc.position.set(0, -0.01, -0.016);
      bodyPivot.add(shadowDisc);
    }

    const cephalo = new THREE.Mesh(sphereGeo, spiderMat);
    cephalo.scale.set(0.032, 0.04, 0.022);
    cephalo.position.set(0, 0.028, 0.018);
    bodyPivot.add(cephalo);

    const abdomen = new THREE.Mesh(sphereGeo, spiderMat);
    abdomen.scale.set(0.05, 0.068, 0.038);
    abdomen.position.set(0, -0.042, 0.024);
    bodyPivot.add(abdomen);

    for (const s of [-1, 1]) {
      const palp = new THREE.Mesh(palpGeo, spiderMat);
      palp.position.set(s * 0.015, 0.066, 0.014);
      palp.rotation.z = -s * 0.25;
      palp.rotation.x = 0.25;
      bodyPivot.add(palp);
    }

    const legs = [];
    for (const side of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const hip = new THREE.Group();
        hip.position.set(side * 0.022, legAttachY[k], 0.016);
        const baseRotZ = side === 1 ? -(Math.PI / 2 - legAngles[k]) : (Math.PI / 2 - legAngles[k]);
        hip.rotation.z = baseRotZ;
        bodyPivot.add(hip);

        const femur = new THREE.Mesh(femurGeo, spiderMat);
        femur.rotation.x = 0.58;
        hip.add(femur);

        const knee = new THREE.Group();
        knee.position.set(0, 0.076, 0);
        femur.add(knee);

        const tibia = new THREE.Mesh(tibiaGeo, spiderMat);
        tibia.rotation.x = -1.18;
        knee.add(tibia);

        const gaitGroup = ((side > 0 ? 0 : 1) ^ (k & 1));
        legs.push({
          hip,
          baseRotZ,
          side,
          gaitGroup,
          sweepAmp: 0.16 + (k === 0 || k === 3 ? 0.04 : 0),
        });
      }
    }
    return { root, bodyPivot, legs };
  }

  // Discreet corner cobweb for the big wall spider
  const webMat = new THREE.MeshBasicMaterial({
    map: createCobwebTexture(),
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const cobweb = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.68), webMat);
  cobweb.castShadow = false;
  cobweb.receiveShadow = false;
  scene.add(cobweb);
  spiderSystem.cobweb = cobweb;

  // 1. Wall Spider (scale 1.4) — alternates between back-left wallX and back-right sideWallZ
  const wallRig = createSpiderRig(1.4);
  spiderSystem.wall = {
    ...wallRig,
    active: false,
    mode: 'wallX', // 'wallX' (+X face) | 'wallZ' (+Z face near fountain)
    wallFaceX: backX + 0.23,
    wallFaceZ: backZ + 0.23,
    state: 'pause',
    timer: 2.0,
    u: 1.4, // Y on wall
    v: -1.6, // Z on wallX, X on wallZ
    targetU: 1.4,
    targetV: -1.6,
    speed: 0.26,
    heading: 0,
    walkPhase: 0,
    bounds: { minU: 0.62, maxU: 2.22, minV: -2.58, maxV: -0.72 },
  };

  // 2. Floor Spider (scale 1.35, same detailed #2b2420 model + soft contact shadow, y = surfaceY + 0.025)
  const floorRig = createSpiderRig(1.35, true);
  floorRig.root.rotation.x = -Math.PI / 2; // local +Z -> world +Y (flat on stone)
  spiderSystem.floor = {
    ...floorRig,
    active: false,
    ledgeY: -0.06 + 0.025, // cornice top (-0.06) + 0.025 clearance
    state: 'pause',
    timer: 1.8,
    x: 1.2,
    z: 3.16,
    targetX: 1.2,
    targetZ: 3.16,
    speed: 0.32,
    heading: 0,
    walkPhase: 0,
    bounds: { minX: -2.45, maxX: 2.45, minZ: 3.08, maxZ: 3.24 },
  };
}

function updateWallSpiderForLevel(worldIdx, levelIdx) {
  const wall = spiderSystem.wall;
  const floor = spiderSystem.floor;
  if (!wall || !floor) return;

  const hWall = (worldIdx * 17 + levelIdx * 7 + 3) % 10;
  const hFloor = (worldIdx * 23 + levelIdx * 11 + 5) % 10;

  // World 2 (Candlelight Night): high chance of having both spiders together (~80% each)
  // World 4 (Storm): both large spiders guaranteed on every level (wall + peripheral ledge)
  // Worlds 1 & 3: rarer & independent (~35% each)
  const isWorld4 = worldIdx === 3;
  const showWall = isWorld4 ? true : (worldIdx === 1 ? (hWall < 8) : (hWall < 4));
  const showFloor = isWorld4 ? true : (worldIdx === 1 ? (hFloor < 8) : (hFloor < 4));
  wall.root.scale.setScalar(isWorld4 ? 1.4 : 1.0);
  floor.root.scale.setScalar(isWorld4 ? 1.38 : 1.0);

  // Configure Wall Spider (left wallX vs right sideWallZ near fountain)
  wall.active = showWall;
  wall.root.visible = showWall;
  if (spiderSystem.cobweb) spiderSystem.cobweb.visible = showWall;
  if (showWall) {
    const useRightWall = ((worldIdx + levelIdx) % 2) === 1;
    wall.mode = useRightWall ? 'wallZ' : 'wallX';
    if (useRightWall) {
      wall.bounds = { minU: 0.52, maxU: 1.4, minV: 2.22, maxV: 3.28 };
      wall.root.rotation.set(0, 0, 0);
      if (spiderSystem.cobweb) {
        spiderSystem.cobweb.position.set(2.3, 1.38, wall.wallFaceZ - 0.008);
        spiderSystem.cobweb.rotation.set(0, 0, 0);
      }
    } else {
      wall.bounds = { minU: 0.62, maxU: 2.22, minV: -2.58, maxV: -0.72 };
      wall.root.rotation.set(0, Math.PI / 2, 0);
      if (spiderSystem.cobweb) {
        spiderSystem.cobweb.position.set(wall.wallFaceX - 0.008, 2.16, -2.52);
        spiderSystem.cobweb.rotation.set(0, Math.PI / 2, 0);
      }
    }
    const b = wall.bounds;
    wall.u = b.minU + (b.maxU - b.minU) * (0.25 + ((levelIdx * 0.29) % 0.55));
    wall.v = b.minV + (b.maxV - b.minV) * (0.2 + ((levelIdx * 0.41) % 0.6));
    wall.targetU = wall.u;
    wall.targetV = wall.v;
    wall.heading = ((levelIdx * 1.1) % (Math.PI * 2)) - Math.PI;
    wall.state = 'pause';
    wall.timer = 1.5 + (hWall % 3) * 0.7;
    if (wall.mode === 'wallX') {
      wall.root.position.set(wall.wallFaceX, wall.u, wall.v);
    } else {
      wall.root.position.set(wall.v, wall.u, wall.wallFaceZ);
    }
    wall.bodyPivot.rotation.z = wall.heading;
  }

  // Configure Floor Spider (front stone rim vs right stone rim, 100% clear of central laser tiles)
  floor.active = showFloor;
  floor.root.visible = showFloor;
  if (showFloor) {
    const useRightLedge = ((worldIdx * 3 + levelIdx) % 2) === 1;
    if (useRightLedge) {
      floor.bounds = { minX: 3.08, maxX: 3.24, minZ: -2.45, maxZ: 2.45 };
    } else {
      floor.bounds = { minX: -2.45, maxX: 2.45, minZ: 3.08, maxZ: 3.24 };
    }
    const fb = floor.bounds;
    floor.x = fb.minX + (fb.maxX - fb.minX) * (0.2 + ((levelIdx * 0.33) % 0.6));
    floor.z = fb.minZ + (fb.maxZ - fb.minZ) * (0.2 + ((levelIdx * 0.47) % 0.6));
    floor.targetX = floor.x;
    floor.targetZ = floor.z;
    floor.heading = ((levelIdx * 1.7) % (Math.PI * 2)) - Math.PI;
    floor.state = 'pause';
    floor.timer = 1.5 + (hFloor % 3) * 0.8;
    floor.root.position.set(floor.x, floor.ledgeY, floor.z);
    floor.bodyPivot.rotation.z = floor.heading;
  }
}

function animateSpiderLegs(spider, moving, dt, elapsed) {
  const legLerp = 1 - Math.exp(-14 * dt);
  for (let i = 0; i < spider.legs.length; i++) {
    const leg = spider.legs[i];
    if (moving) {
      const p = spider.walkPhase + (leg.gaitGroup ? Math.PI : 0);
      const sweep = Math.sin(p) * leg.sweepAmp;
      const lift = Math.max(0, Math.cos(p)) * 0.14;
      leg.hip.rotation.z = leg.baseRotZ + sweep;
      leg.hip.rotation.y = -leg.side * lift;
    } else {
      const idle = Math.sin(elapsed * 1.4 + i * 0.7) * 0.015;
      leg.hip.rotation.z += (leg.baseRotZ + idle - leg.hip.rotation.z) * legLerp;
      leg.hip.rotation.y += (0 - leg.hip.rotation.y) * legLerp;
    }
  }
}

function updateWallSpider(dt, elapsed) {
  // 1. Update Wall Spider
  const wall = spiderSystem.wall;
  if (wall && wall.active) {
    const b = wall.bounds;
    let moving = false;
    if (wall.state === 'pause') {
      wall.timer -= dt;
      if (wall.timer <= 0) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 0.35 + Math.random() * 0.72;
        wall.targetU = Math.max(b.minU, Math.min(b.maxU, wall.u + Math.sin(angle) * dist));
        wall.targetV = Math.max(b.minV, Math.min(b.maxV, wall.v + Math.cos(angle) * dist));
        wall.speed = 0.2 + Math.random() * 0.2;
        wall.state = 'walk';
      }
    } else {
      const du = wall.targetU - wall.u;
      const dv = wall.targetV - wall.v;
      const dist = Math.hypot(du, dv);
      if (dist < 0.025) {
        wall.state = 'pause';
        wall.timer = 1.5 + Math.random() * 3.5;
      } else {
        moving = true;
        const desiredHeading = wall.mode === 'wallX' ? Math.atan2(dv, du) : Math.atan2(-dv, du);
        let diff = ((desiredHeading - wall.heading + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
        wall.heading += diff * Math.min(1, dt * 8.5);
        const step = Math.min(dist, wall.speed * dt);
        wall.u += (du / dist) * step;
        wall.v += (dv / dist) * step;
        wall.walkPhase += dt * (18 + wall.speed * 26);
      }
    }
    if (wall.mode === 'wallX') {
      wall.root.position.set(wall.wallFaceX, wall.u, wall.v);
    } else {
      wall.root.position.set(wall.v, wall.u, wall.wallFaceZ);
    }
    wall.bodyPivot.rotation.z = wall.heading;
    animateSpiderLegs(wall, moving, dt, elapsed);
  }

  // 2. Update Floor Spider (tetrapod gait + 1.5-4s random pauses)
  const floor = spiderSystem.floor;
  if (floor && floor.active) {
    const fb = floor.bounds;
    let moving = false;
    if (floor.state === 'pause') {
      floor.timer -= dt;
      if (floor.timer <= 0) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 0.45 + Math.random() * 1.1;
        floor.targetX = Math.max(fb.minX, Math.min(fb.maxX, floor.x + Math.cos(angle) * dist));
        floor.targetZ = Math.max(fb.minZ, Math.min(fb.maxZ, floor.z + Math.sin(angle) * dist));
        floor.speed = 0.26 + Math.random() * 0.18;
        floor.state = 'walk';
      }
    } else {
      const dx = floor.targetX - floor.x;
      const dz = floor.targetZ - floor.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.025) {
        floor.state = 'pause';
        floor.timer = 1.5 + Math.random() * 2.5;
      } else {
        moving = true;
        // root.rotation.x = -PI/2 -> local +Y = world -Z, local +X = world +X
        const desiredHeading = Math.atan2(-dx, -dz);
        let diff = ((desiredHeading - floor.heading + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
        floor.heading += diff * Math.min(1, dt * 9.0);
        const step = Math.min(dist, floor.speed * dt);
        floor.x += (dx / dist) * step;
        floor.z += (dz / dist) * step;
        floor.walkPhase += dt * (18 + floor.speed * 26);
      }
    }
    floor.root.position.set(floor.x, floor.ledgeY, floor.z);
    floor.bodyPivot.rotation.z = floor.heading;
    animateSpiderLegs(floor, moving, dt, elapsed);
  }
}

function updateAmbientFlyers(list, active, dt, elapsed) {
  for (let i = 0; i < list.length; i++) {
    const f = list[i];
    if (!active) {
      f.root.visible = false;
      continue;
    }
    if (f.waiting) {
      f.waitTimer -= dt;
      if (f.waitTimer <= 0) {
        f.waiting = false;
        f.root.visible = true;
        f.root.position.copy(f.startPos);
        f.prevPos.copy(f.startPos);
      }
      continue;
    }

    f.t += dt * f.speed;
    if (f.t >= 1) {
      scheduleNextFlyerPass(f, false);
      continue;
    }

    // Quadratic Bezier base trajectory + multi-frequency organic drift
    const u = 1 - f.t;
    const bx = u * u * f.startPos.x + 2 * u * f.t * f.ctrlPos.x + f.t * f.t * f.endPos.x;
    const by = u * u * f.startPos.y + 2 * u * f.t * f.ctrlPos.y + f.t * f.t * f.endPos.y;
    const bz = u * u * f.startPos.z + 2 * u * f.t * f.ctrlPos.z + f.t * f.t * f.endPos.z;

    const driftY =
      Math.sin(elapsed * f.driftFreq1 + f.flapPhase) * f.driftAmpY +
      Math.cos(elapsed * f.driftFreq2 + f.flapPhase * 1.4) * (f.driftAmpY * 0.45);
    const driftSide = Math.sin(elapsed * (f.driftFreq1 * 0.7) + f.flapPhase) * f.driftAmpSide;

    f.curPos.set(bx + driftSide, by + driftY, bz + driftSide * 0.6);
    const vx = f.curPos.x - f.prevPos.x;
    const vy = f.curPos.y - f.prevPos.y;
    const vz = f.curPos.z - f.prevPos.z;
    const horiz = Math.hypot(vx, vz) || 0.0001;

    f.root.position.copy(f.curPos);
    const targetYaw = Math.atan2(vx, vz);
    const yawDelta = Math.atan2(Math.sin(targetYaw - f.root.rotation.y), Math.cos(targetYaw - f.root.rotation.y));
    f.root.rotation.y = targetYaw;
    f.root.rotation.x = THREE.MathUtils.clamp(-Math.atan2(vy, horiz) * 0.65, -0.45, 0.45);

    // Natural banking roll into turns
    const targetRoll = THREE.MathUtils.clamp(-yawDelta * 8.5, -0.55, 0.55);
    f.roll += (targetRoll - f.roll) * Math.min(1, dt * 6);
    f.bodyGroup.rotation.z = f.roll;

    if (f.kind === 'bat') {
      // Fast nervous wingbeats + vertical body pumping
      const phase = elapsed * f.flapSpeed + f.flapPhase;
      const flap = Math.sin(phase) * 0.72;
      f.wingR.rotation.z = flap;
      f.wingL.rotation.z = -flap;
      f.bodyGroup.position.y = -Math.sin(phase) * 0.042;
    } else {
      // Swallows alternate smooth 2-segment wingbeats and sleek glide phases
      const glideWave = Math.sin(elapsed * (Math.PI * 2 / f.glideCycle) + f.flapPhase);
      const isGliding = glideWave > 0.35;
      if (isGliding) {
        f.wingR.rotation.z += (0.14 - f.wingR.rotation.z) * Math.min(1, dt * 8);
        f.wingL.rotation.z += (-0.14 - f.wingL.rotation.z) * Math.min(1, dt * 8);
        f.outerR.rotation.z += (-0.08 - f.outerR.rotation.z) * Math.min(1, dt * 8);
        f.outerL.rotation.z += (0.08 - f.outerL.rotation.z) * Math.min(1, dt * 8);
        f.bodyGroup.position.y *= 0.9;
      } else {
        const phase = elapsed * f.flapSpeed + f.flapPhase;
        const innerA = Math.sin(phase) * 0.58;
        const outerA = Math.sin(phase - 0.65) * 0.48;
        f.wingR.rotation.z = innerA;
        f.wingL.rotation.z = -innerA;
        f.outerR.rotation.z = outerA;
        f.outerL.rotation.z = -outerA;
        f.bodyGroup.position.y = -Math.sin(phase) * 0.025;
      }
    }

    f.prevPos.copy(f.curPos);
  }
}

const worldSkyCache = new Map();

// World 4 Storm Weather: single lightweight LineSegments rain (~100 long fine rain streaks, 0 shadows, 0 raycast)
// + frequent varied lightning (every 4–8s: crisp double-flash or distant subtle glow) with procedural thunder
const stormWeather = (() => {
  const DROP_COUNT = 100;
  const positions = new Float32Array(DROP_COUNT * 2 * 3);
  const speeds = new Float32Array(DROP_COUNT);
  const lengths = new Float32Array(DROP_COUNT);
  const slantX = -0.16;
  const slantZ = 0.08;
  const baseRainOpacity = 0.15;

  for (let i = 0; i < DROP_COUNT; i++) {
    const x = (Math.random() - 0.5) * 13.5;
    const y = Math.random() * 9.5 - 0.5;
    const z = (Math.random() - 0.5) * 13.5;
    speeds[i] = 19.0 + Math.random() * 9.0;
    lengths[i] = 1.4 + Math.random() * 0.8;
    const idx = i * 6;
    positions[idx] = x;
    positions[idx + 1] = y;
    positions[idx + 2] = z;
    positions[idx + 3] = x + slantX;
    positions[idx + 4] = y - lengths[i];
    positions[idx + 5] = z + slantZ;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.LineBasicMaterial({
    color: 0xa9bed6,
    transparent: true,
    opacity: baseRainOpacity,
    depthWrite: false,
  });
  const lines = new THREE.LineSegments(geo, mat);
  lines.visible = false;
  lines.frustumCulled = false;
  lines.castShadow = false;
  lines.receiveShadow = false;
  lines.raycast = () => {};
  scene.add(lines);

  // Recycled pool of 10 thin raindrop impact ripples on wet stone paving & fountain basin
  const RIPPLE_COUNT = 10;
  const rippleGeo = new THREE.RingGeometry(0.055, 0.075, 16);
  const ripplesGroup = new THREE.Group();
  ripplesGroup.visible = false;
  scene.add(ripplesGroup);
  const ripples = [];
  for (let i = 0; i < RIPPLE_COUNT; i++) {
    const rMat = new THREE.MeshBasicMaterial({
      color: 0xb8cbe0,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const rMesh = new THREE.Mesh(rippleGeo, rMat);
    rMesh.rotation.x = -Math.PI / 2;
    rMesh.castShadow = false;
    rMesh.receiveShadow = false;
    rMesh.raycast = () => {};
    ripplesGroup.add(rMesh);
    ripples.push({
      mesh: rMesh,
      mat: rMat,
      age: Math.random() * 0.55,
      duration: 0.42 + Math.random() * 0.2,
      maxScale: 1.45 + Math.random() * 0.55,
    });
  }

  return {
    lines,
    mat,
    ripplesGroup,
    ripples,
    baseRainOpacity,
    positions,
    speeds,
    lengths,
    dropCount: DROP_COUNT,
    slantX,
    slantZ,
    active: false,
    nextLightning: 4 + Math.random() * 4,
    flashTimer: -1,
    flashType: 'double',
    flashStrength: 1.0,
    baseSunIntensity: 2.85,
    baseHemiIntensity: 0.58,
    baseFogHex: 0x222c40,
    origStoneRoughness: null,
    origStoneMetalness: null,
  };
})();

function updateStormWeather(dt) {
  if (!stormWeather.active) return;

  // 1. Animate 100 long, fast, airy rain streaks in a single buffer update
  const pos = stormWeather.positions;
  const sp = stormWeather.speeds;
  const lens = stormWeather.lengths;
  const sx = stormWeather.slantX;
  const sz = stormWeather.slantZ;
  for (let i = 0; i < stormWeather.dropCount; i++) {
    const idx = i * 6;
    const len = lens[i];
    const dy = sp[i] * dt;
    let x = pos[idx] + (sx / len) * dy;
    let y = pos[idx + 1] - dy;
    let z = pos[idx + 2] + (sz / len) * dy;
    if (y < -1.0) {
      x = (Math.random() - 0.5) * 13.5;
      y = 8.6 + Math.random() * 2.2;
      z = (Math.random() - 0.5) * 13.5;
    }
    pos[idx] = x;
    pos[idx + 1] = y;
    pos[idx + 2] = z;
    pos[idx + 3] = x + sx;
    pos[idx + 4] = y - len;
    pos[idx + 5] = z + sz;
  }
  stormWeather.lines.geometry.attributes.position.needsUpdate = true;

  // 1b. Animate recycled raindrop impact ripples on wet stone tiles & fountain basin
  for (let i = 0; i < stormWeather.ripples.length; i++) {
    const rp = stormWeather.ripples[i];
    rp.age += dt;
    if (rp.age >= rp.duration) {
      rp.age = 0;
      rp.duration = 0.42 + Math.random() * 0.2;
      rp.maxScale = 1.45 + Math.random() * 0.55;
      if (Math.random() < 0.22) {
        // Fountain basin water surface
        rp.mesh.position.set(
          3.65 + (Math.random() - 0.5) * 0.9,
          0.345,
          -1.55 + (Math.random() - 0.5) * 0.9
        );
      } else {
        // Wet stone paving across the sanctuary
        rp.mesh.position.set(
          (Math.random() - 0.5) * 6.4,
          0.015,
          (Math.random() - 0.5) * 6.4
        );
      }
    }
    const p = rp.age / rp.duration;
    const sc = 0.25 + p * rp.maxScale;
    rp.mesh.scale.setScalar(sc);
    rp.mat.opacity = (1 - p) * 0.25;
  }

  // 2. Varied lightning every 4–8 seconds (crisp double-flash vs subtle distant glow)
  if (stormWeather.flashTimer < 0) {
    stormWeather.nextLightning -= dt;
    if (stormWeather.nextLightning <= 0) {
      stormWeather.flashTimer = 0;
      stormWeather.nextLightning = 4 + Math.random() * 4;
      const isStrong = Math.random() < 0.55;
      stormWeather.flashType = isStrong ? 'double' : 'distant';
      stormWeather.flashStrength = isStrong ? (0.85 + Math.random() * 0.25) : (0.35 + Math.random() * 0.2);
      playThunderRumble(isStrong ? stormWeather.flashStrength : stormWeather.flashStrength * 0.85);
    }
  } else {
    stormWeather.flashTimer += dt;
    const ft = stormWeather.flashTimer;
    let boost = 0;
    if (stormWeather.flashType === 'double') {
      if (ft < 0.085) {
        boost = Math.sin((ft / 0.085) * Math.PI) * stormWeather.flashStrength;
      } else if (ft >= 0.15 && ft < 0.34) {
        boost = Math.sin(((ft - 0.15) / 0.19) * Math.PI) * 0.74 * stormWeather.flashStrength;
      } else if (ft >= 0.34) {
        stormWeather.flashTimer = -1;
        boost = 0;
      }
    } else {
      if (ft < 0.26) {
        boost = Math.sin((ft / 0.26) * Math.PI) * stormWeather.flashStrength;
      } else {
        stormWeather.flashTimer = -1;
        boost = 0;
      }
    }
    sunLight.intensity = stormWeather.baseSunIntensity + boost * 4.5;
    hemiLight.intensity = stormWeather.baseHemiIntensity + boost * 1.4;
    stormWeather.mat.opacity = stormWeather.baseRainOpacity + boost * 0.14;
  }
}

function applyWorldTheme(worldIndex) {
  const world = WORLDS[worldIndex] || WORLDS[0];
  const t = world.theme;

  // 1. Sky gradient & atmospheric fog
  if (!worldSkyCache.has(world.id)) {
    worldSkyCache.set(world.id, createSkyGradientTexture(t.skyStops, t.haloColor));
  }
  scene.background = worldSkyCache.get(world.id);
  scene.fog.color.setHex(t.fogHex);
  scene.fog.density = t.fogDensity ?? 0.02;

  // 2. Distinct lighting palette per world (World 1 sunset kept 100% intact)
  sunLight.color.setHex(t.sunHex);
  sunLight.intensity = t.sunIntensity;
  hemiLight.color.setHex(t.hemiSkyHex);
  hemiLight.groundColor.setHex(t.hemiGroundHex);
  hemiLight.intensity = t.hemiIntensity;
  scene.environmentIntensity = t.envIntensity ?? 0.25;
  world2BraziersGroup.visible = Boolean(t.hasBraziers);
  world2FirefliesGroup.visible = worldIndex === 1;

  // World 4 Storm weather & subtle wet-stone sheen (preserves all PBR textures)
  const isStorm = Boolean(t.hasStorm);
  stormWeather.active = isStorm;
  stormWeather.lines.visible = isStorm;
  stormWeather.ripplesGroup.visible = isStorm;
  stormWeather.flashTimer = -1;
  stormWeather.baseSunIntensity = t.sunIntensity;
  stormWeather.baseHemiIntensity = t.hemiIntensity;
  if (materials && materials.vertexPainted) {
    if (stormWeather.origStoneRoughness === null) {
      stormWeather.origStoneRoughness = materials.vertexPainted.roughness;
      stormWeather.origStoneMetalness = materials.vertexPainted.metalness;
    }
    materials.vertexPainted.roughness = isStorm ? 0.54 : stormWeather.origStoneRoughness;
    materials.vertexPainted.metalness = isStorm ? 0.14 : stormWeather.origStoneMetalness;
    materials.vertexPainted.needsUpdate = true;
  }

  if (critterBirdMat) {
    // Darker dusk silhouette in World 1, warmer sunlit golden-taupe in World 3
    critterBirdMat.color.setHex(worldIndex === 2 ? 0xcfb08e : 0x241f30);
  }

  // 3. Keep temple architecture 100% identical to World 1; shift only peripheral floating islands
  const radialScale = t.floatRadialScale || 1.0;
  for (let i = 0; i < floatingDecor.length; i++) {
    const d = floatingDecor[i];
    if (d.origBaseY === undefined) {
      d.origBaseY = d.baseY;
      d.origX = d.group.position.x;
      d.origZ = d.group.position.z;
    }
    d.group.position.x = d.origX * radialScale;
    d.group.position.z = d.origZ * radialScale;
    d.baseY = d.origBaseY + (i % 2 === 0 ? t.floatYOffset : -t.floatYOffset * 0.65);
  }
}

function transitionToWorld(worldIdx, levelIdx = 0) {
  const targetWorld = ((worldIdx % WORLDS.length) + WORLDS.length) % WORLDS.length;
  worldFadeOverlay.style.opacity = '1';
  window.setTimeout(() => {
    currentWorldIndex = targetWorld;
    applyWorldTheme(currentWorldIndex);
    loadLevel(levelIdx);
    worldFadeOverlay.style.opacity = '0';
  }, 380);
}

/* ==========================================================================
   Level Management & HUD Controls
   ========================================================================== */
let currentLevelIndex = 0;
let moveCount = 0;
let victoryTriggered = false;
let victoryHoldTimer = 0;
let hoveredMirror = null;

// Fluid level transition state (staggered easeOutBack emergence + camera micro-zoom)
const levelIntro = {
  active: false,
  elapsed: 0,
  laserDelay: 0.34,
  laserLit: false,
  camDuration: 0.45,
  camStartZoom: 1 / 1.08, // ~8% further out at start
  camDone: true,
  items: [],
};

function updateHUD() {
  const world = getCurrentWorld();
  const levels = world.levels;
  const lvl = levels[currentLevelIndex];
  levelLabelEl.textContent = `${world.shortName} · ${currentLevelIndex + 1}/${levels.length}`;
  if (levelTitleEl) levelTitleEl.textContent = lvl.name;
  moveCountEl.textContent = String(moveCount);
}

function setLevelSolved(solved) {
  if (solved === levelSolved) return;
  levelSolved = solved;

  const levels = getCurrentLevels();
  const isWorldFinale = currentLevelIndex === levels.length - 1;

  if (solved) {
    markLevelCompleted(currentWorldIndex, currentLevelIndex);

    if (isWorldFinale) {
      // Unlock next world in localStorage & launch the 2.5s Totem Finale cinematic
      if (currentWorldIndex + 2 > unlockedWorlds && currentWorldIndex + 1 < WORLDS.length) {
        unlockedWorlds = currentWorldIndex + 2;
        saveUnlockedWorlds(unlockedWorlds);
      }
      hudHintEl.hidden = true;
      victoryPanel.hidden = true;
      if (!victoryTriggered) {
        victoryTriggered = true;
        playTotemFinale();
      }
      return;
    }

    victoryTextEl.textContent =
      activeLotuses.length > 1
        ? 'Tous les lotus éveillés !'
        : 'Lotus de cristal éveillé !';
    nextBtn.textContent = 'Niveau suivant →';
    victoryPanel.hidden = false;
    hudHintEl.hidden = true;

    if (!victoryTriggered) {
      victoryTriggered = true;
      triggerAllShockwaves();
      playAwakeningMelody();
    }
  } else if (!totemFinale.active) {
    victoryPanel.hidden = true;
    hudHintEl.hidden = false;
  }
}

function loadLevel(index) {
  resetTotemFinale();
  const levels = getCurrentLevels();
  currentLevelIndex = ((index % levels.length) + levels.length) % levels.length;
  const lvl = levels[currentLevelIndex];
  const isDualRoom = Array.isArray(lvl.rooms) && lvl.rooms.length === 2;
  const roomA = isDualRoom ? lvl.rooms[0] : lvl;
  const roomB = isDualRoom ? lvl.rooms[1] : null;

  while (levelEntitiesGroup.children.length > 0) {
    levelEntitiesGroup.remove(levelEntitiesGroup.children[0]);
  }
  mirrors = [];
  mirrorHitTargets = [];
  obstacles = [];
  portals = [];
  splitters = [];
  quartzes = [];
  pressurePlates = [];
  quartzSynergyEnergy = 0;
  quartzLitSoundState = [false, false, false];
  quartzSynergySoundPlayed = false;
  victoryHoldTimer = 0;
  for (const arc of quartzArcPool) arc.visible = false;
  hoveredMirror = null;
  renderer.domElement.style.cursor = 'default';

  // Reset dual-room state & second floating board visibility
  dualRoomState.enabled = isDualRoom;
  dualRoomState.activeRoom = 0;
  dualRoomState.roomBUnlocked = false;
  dualRoomState.roomBBeamActive = false;
  dualRoomState.roomBEverIgnited = false;
  dualRoomState.camX = 0;
  dualRoomState.portalOutHoldTimer = 0;
  dualRoomState.relayOut = null;
  dualRoomState.relayIn = null;
  dualRoomState.transition.active = false;
  dualRoomState.transition.phase = 'idle';
  dualRoomState.transition.elapsed = 0;
  dualRoomState.transition.autoIgniteRoomB = false;
  boardGroupB.visible = isDualRoom;
  updateRoomSwitcherUI();
  updateCameraPosition(0, 0);

  const eWorld = gridToWorld(roomA.emitter.col, roomA.emitter.row, 0);
  const solEmitterStep = dirToEmitterStep(roomA.emitter.dirX, roomA.emitter.dirZ);
  // World 1 & World 4 Levels 1-2 keep the emitter aligned for a smooth tutorial;
  // from L3 onward, deterministically offset by 90°/180°/270°
  const isTutorial = (currentWorldIndex === 0 || currentWorldIndex === 3) && currentLevelIndex < 2;
  const emitterOffset = isTutorial ? 0 : 1 + ((currentWorldIndex * 7 + currentLevelIndex * 3) % 3);
  const initEmitterStep = (solEmitterStep + emitterOffset) % 4;
  const initEmitterAngle = emitterStepToAngle(initEmitterStep);

  emitterState.initialStep = initEmitterStep;
  emitterState.targetStep = initEmitterStep;
  emitterState.currentAngle = initEmitterAngle;
  emitterState.animStartAngle = initEmitterAngle;
  emitterState.animTargetAngle = initEmitterAngle;
  emitterState.animElapsed = 1;
  emitterState.isAnimating = false;
  emitterState.bounce = 0;
  emitterState.hovered = false;

  emitterPos.x = eWorld.x;
  emitterPos.z = eWorld.z;
  emitterPos.dirX = Math.round(Math.sin(initEmitterAngle));
  emitterPos.dirZ = Math.round(Math.cos(initEmitterAngle));
  emitterGroup.position.set(eWorld.x, 0, eWorld.z);
  emitterGroup.rotation.y = 0;
  emitterPivot.rotation.y = initEmitterAngle;
  emitterPivot.position.y = 0;

  updateWallSpiderForLevel(currentWorldIndex, currentLevelIndex);

  // Configure active lotuses from reusable pool (roomB for dual-room levels, roomA otherwise)
  const lotusOwner = isDualRoom ? roomB : roomA;
  const lotusRoomIdx = isDualRoom ? 1 : 0;
  const lotusSpecs = lotusOwner.lotuses || [lotusOwner.lotus];
  activeLotuses = [];
  for (let i = 0; i < lotusPool.length; i++) {
    const l = lotusPool[i];
    if (i < lotusSpecs.length) {
      const spec = lotusSpecs[i];
      const wPos = gridToWorld(spec.col, spec.row, lotusRoomIdx);
      l.x = wPos.x;
      l.z = wPos.z;
      l.roomIndex = lotusRoomIdx;
      l.isLit = false;
      l.energy = 0;
      l.root.visible = true;
      l.root.position.set(wPos.x, 0, wPos.z);
      l.root.scale.setScalar(1);
      l.shock.active = false;
      l.shock.mesh.visible = false;
      activeLotuses.push(l);
    } else {
      l.root.visible = false;
      l.isLit = false;
      l.energy = 0;
      l.shock.active = false;
      l.shock.mesh.visible = false;
    }
  }

  lotusLight.visible = false;
  lotusLight.intensity = 0;
  levelSolved = false;

  const introEntries = [
    { obj: emitterGroup, order: roomA.emitter.col + roomA.emitter.row },
  ];

  (roomA.mirrors || []).forEach((cfg) => {
    const m = createMirrorEntity(cfg, mirrors.length, 0);
    mirrors.push(m);
    introEntries.push({ obj: m.root, order: cfg.col + cfg.row });
  });
  (roomA.obstacles || []).forEach((cfg) => {
    const obsGroup = createObstaclePillar(cfg, 0);
    introEntries.push({ obj: obsGroup, order: cfg.col + cfg.row });
  });
  (roomA.portals || []).forEach((cfg) => {
    const pObj = createPortalEntity(cfg, 0);
    introEntries.push({ obj: pObj.group, order: cfg.col + cfg.row });
  });
  (roomA.splitters || []).forEach((cfg) => {
    const sObj = createSplitterEntity(cfg, 0);
    introEntries.push({ obj: sObj.group, order: cfg.col + cfg.row });
  });
  (roomA.quartzes || []).forEach((cfg) => {
    const qObj = createQuartzEntity(cfg, 0);
    introEntries.push({ obj: qObj.group, order: cfg.col + cfg.row });
  });
  (roomA.pressurePlates || []).forEach((cfg) => {
    const ppObj = createPressurePlateEntity(cfg, 0);
    introEntries.push({ obj: ppObj.group, order: cfg.col + cfg.row });
  });

  if (isDualRoom) {
    if (roomA.portalOut) {
      const rOut = createRoomRelayEntity({ ...roomA.portalOut, type: 'portalOut' }, 0);
      dualRoomState.relayOut = rOut;
      introEntries.push({ obj: rOut.group, order: roomA.portalOut.col + roomA.portalOut.row + 1 });
    }
    if (roomB.portalIn) {
      dualRoomState.relayIn = createRoomRelayEntity({ ...roomB.portalIn, type: 'portalIn' }, 1);
    }
    (roomB.mirrors || []).forEach((cfg) => {
      const m = createMirrorEntity(cfg, mirrors.length, 1);
      mirrors.push(m);
    });
    (roomB.obstacles || []).forEach((cfg) => {
      createObstaclePillar(cfg, 1);
    });
    (roomB.portals || []).forEach((cfg) => {
      createPortalEntity(cfg, 1);
    });
    (roomB.splitters || []).forEach((cfg) => {
      createSplitterEntity(cfg, 1);
    });
    (roomB.quartzes || []).forEach((cfg) => {
      createQuartzEntity(cfg, 1);
    });
    (roomB.pressurePlates || []).forEach((cfg) => {
      createPressurePlateEntity(cfg, 1);
    });
  } else {
    lotusSpecs.forEach((spec, i) => {
      introEntries.push({ obj: activeLotuses[i].root, order: spec.col + spec.row + 1 });
    });
  }

  // Sort along board diagonal for a natural sweeping wave (~40ms stagger per piece)
  introEntries.sort((a, b) => a.order - b.order);

  levelIntro.items.length = 0;
  introEntries.forEach((entry, i) => {
    entry.obj.position.y = -0.34;
    entry.obj.scale.setScalar(0.01);
    levelIntro.items.push({
      obj: entry.obj,
      delay: i * 0.04,
      duration: 0.34,
      done: false,
    });
  });

  // Delay laser ignition slightly until pieces have emerged cleanly
  levelIntro.active = true;
  levelIntro.elapsed = 0;
  levelIntro.laserDelay = Math.min(0.42, 0.18 + introEntries.length * 0.032);
  levelIntro.laserLit = false;
  levelIntro.camDone = false;
  camera.zoom = levelIntro.camStartZoom;
  camera.updateProjectionMatrix();

  beamGroup.visible = false;
  moveCount = 0;
  victoryTriggered = false;
  hudHintEl.textContent = lvl.hint;
  hudHintEl.hidden = false;
  victoryPanel.hidden = true;
  updateHUD();

  laserDirty = true;
}

function resetCurrentLevel() {
  playStoneClick();
  moveCount = 0;
  victoryTriggered = false;
  victoryHoldTimer = 0;
  setLevelSolved(false);
  if (dualRoomState.enabled) {
    dualRoomState.activeRoom = 0;
    dualRoomState.roomBUnlocked = false;
    dualRoomState.roomBBeamActive = false;
    dualRoomState.roomBEverIgnited = false;
    dualRoomState.camX = 0;
    dualRoomState.portalOutHoldTimer = 0;
    dualRoomState.transition.active = false;
    dualRoomState.transition.phase = 'idle';
    dualRoomState.transition.autoIgniteRoomB = false;
    updateRoomSwitcherUI();
    updateCameraPosition(0, 0);
  }
  updateHUD();

  mirrors.forEach((m) => {
    m.targetStep = m.initialStep;
    m.animStartAngle = m.currentAngle;
    m.animTargetAngle = stepToAngle(m.initialStep);
    m.animElapsed = 0;
    m.isAnimating = true;
    m.bounce = 0.07;
  });
  emitterState.targetStep = emitterState.initialStep;
  emitterState.animStartAngle = emitterState.currentAngle;
  emitterState.animTargetAngle = emitterStepToAngle(emitterState.initialStep);
  emitterState.animElapsed = 0;
  emitterState.isAnimating = true;
  emitterState.bounce = 0.07;
  laserDirty = true;
}

resetBtn.addEventListener('click', resetCurrentLevel);

prevLevelBtn.addEventListener('click', () => {
  playStoneClick();
  loadLevel(currentLevelIndex - 1);
});

nextLevelBtn.addEventListener('click', () => {
  playStoneClick();
  loadLevel(currentLevelIndex + 1);
});

nextBtn.addEventListener('click', () => {
  playStoneClick();
  const levels = getCurrentLevels();
  if (currentLevelIndex === levels.length - 1) {
    transitionToWorld((currentWorldIndex + 1) % WORLDS.length, 0);
  } else {
    loadLevel(currentLevelIndex + 1);
  }
});

// Console & quick-test helper: sanctuaire.goTo(world, level), sanctuaire.testTotem(), sanctuaire.unlockAll()
window.sanctuaire = {
  goTo(worldNum = 1, levelNum = 15) {
    const wIdx = Math.max(0, Math.min(WORLDS.length - 1, worldNum - 1));
    const lIdx = Math.max(0, Math.min(WORLDS[wIdx].levels.length - 1, levelNum - 1));
    if (wIdx !== currentWorldIndex) {
      transitionToWorld(wIdx, lIdx);
    } else {
      loadLevel(lIdx);
    }
  },
  testTotem(worldNum = currentWorldIndex + 1) {
    const wIdx = Math.max(0, Math.min(WORLDS.length - 1, worldNum - 1));
    currentWorldIndex = wIdx;
    applyWorldTheme(currentWorldIndex);
    loadLevel(WORLDS[wIdx].levels.length - 1);
    levelIntro.active = false;
    levelIntro.laserLit = true;
    beamGroup.visible = true;
    camera.zoom = 1;
    camera.updateProjectionMatrix();
    for (const it of levelIntro.items) {
      it.obj.position.y = 0;
      it.obj.scale.setScalar(1);
      it.done = true;
    }
    for (const l of activeLotuses) l.isLit = true;
    setLevelSolved(true);
  },
  unlockAll() {
    unlockedWorlds = WORLDS.length;
    saveUnlockedWorlds(unlockedWorlds);
    return unlockedWorlds;
  },
  get state() {
    return { world: currentWorldIndex + 1, level: currentLevelIndex + 1, unlockedWorlds };
  },
};

function toggleSound() {
  soundEnabled = !soundEnabled;
  soundBtn.setAttribute('aria-pressed', String(soundEnabled));
  soundBtn.setAttribute('aria-label', soundEnabled ? 'Couper le son' : 'Activer le son');
  soundBtn.title = soundEnabled ? 'Son activé' : 'Son coupé';
  const introSoundEl = document.getElementById('intro-sound-btn');
  if (introSoundEl) {
    introSoundEl.setAttribute('aria-pressed', String(soundEnabled));
    introSoundEl.setAttribute('aria-label', soundEnabled ? 'Couper le son' : 'Activer le son');
    introSoundEl.title = soundEnabled ? 'Son activé' : 'Son coupé';
  }
  const settingsSoundEl = document.getElementById('settings-sound-toggle');
  if (settingsSoundEl) {
    settingsSoundEl.setAttribute('aria-pressed', String(soundEnabled));
    const pill = settingsSoundEl.querySelector('.settings-pill');
    if (pill) pill.textContent = soundEnabled ? 'Activé' : 'Coupé';
  }
  if (soundEnabled) {
    ensureAudio();
    setAudioMuted(false);
    startBgMusicIfAllowed(800);
    playStoneClick();
  } else {
    setAudioMuted(true);
  }
}

soundBtn.addEventListener('click', toggleSound);

/* ==========================================================================
   Fullscreen Intro Video Overlay (assets/intro.mp4) & Transparent Hotspots
   ========================================================================== */
(() => {
  const introOverlay = document.getElementById('intro-overlay');
  const introVideo = document.getElementById('intro-video');
  const introPlayBtn = document.getElementById('intro-play-btn');
  const introMapBtn = document.getElementById('intro-map-btn');
  const introSettingsBtn = document.getElementById('intro-settings-btn');
  const introSoundBtn = document.getElementById('intro-sound-btn');
  if (!introOverlay || !introVideo) return;

  let introReady = false;
  let introDismissed = false;

  function activateIntroControls() {
    if (introReady) return;
    introReady = true;
    introOverlay.classList.add('is-interactive');
  }

  function skipToIntroEnd() {
    if (Number.isFinite(introVideo.duration) && introVideo.duration > 0) {
      try {
        introVideo.currentTime = Math.max(0, introVideo.duration - 0.04);
        introVideo.pause();
      } catch {
        // Ignore seek errors before metadata is loaded
      }
    }
    activateIntroControls();
  }

  function dismissIntroAndOpenWorlds(fromPlayButton = false) {
    if (introDismissed) return;
    introDismissed = true;
    if (soundEnabled) {
      ensureAudio();
      startBgMusicIfAllowed(1200);
      playStoneClick();
    }
    introOverlay.classList.add('is-hidden');
    window.setTimeout(() => {
      introVideo.pause();
      introOverlay.hidden = true;
    }, 460);
    if (fromPlayButton && !isOnboardingSeen()) {
      openOnboardingModal({ openWorldsOnClose: true });
    } else {
      openWorldMenu();
    }
  }

  // Keep last frame on ended and unlock transparent buttons
  introVideo.addEventListener('ended', activateIntroControls);
  introVideo.addEventListener('timeupdate', () => {
    if (!introReady && Number.isFinite(introVideo.duration) && introVideo.duration > 0) {
      if (introVideo.duration - introVideo.currentTime <= 0.55) {
        activateIntroControls();
      }
    }
  });
  introVideo.addEventListener('error', activateIntroControls);

  // Attempt playback (handles strict mobile autoplay gracefully)
  const playPromise = introVideo.play();
  if (playPromise && typeof playPromise.catch === 'function') {
    playPromise.catch(() => {
      activateIntroControls();
    });
  }

  // Tap anywhere while video plays to skip to the final frame and enable buttons
  introOverlay.addEventListener('pointerdown', (e) => {
    if (!introReady) {
      e.preventDefault();
      skipToIntroEnd();
    }
  });

  if (introPlayBtn) {
    introPlayBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      dismissIntroAndOpenWorlds(true);
    });
  }

  if (introMapBtn) {
    introMapBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      dismissIntroAndOpenWorlds(false);
    });
  }

  const settingsOverlay = document.getElementById('settings-overlay');
  const settingsClose = document.getElementById('settings-close');
  const settingsSoundToggle = document.getElementById('settings-sound-toggle');
  const settingsHapticsToggle = document.getElementById('settings-haptics-toggle');

  function openSettings() {
    if (!settingsOverlay) return;
    playStoneClick();
    settingsOverlay.hidden = false;
    requestAnimationFrame(() => settingsOverlay.classList.add('is-open'));
  }

  function closeSettings() {
    if (!settingsOverlay || settingsOverlay.hidden) return;
    settingsOverlay.classList.remove('is-open');
    window.setTimeout(() => {
      if (!settingsOverlay.classList.contains('is-open')) settingsOverlay.hidden = true;
    }, 220);
  }

  if (introSettingsBtn) {
    introSettingsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openSettings();
    });
  }

  if (settingsClose) {
    settingsClose.addEventListener('click', () => {
      playStoneClick();
      closeSettings();
    });
  }

  if (settingsOverlay) {
    settingsOverlay.addEventListener('click', (e) => {
      if (e.target === settingsOverlay) closeSettings();
    });
  }

  if (settingsSoundToggle) {
    settingsSoundToggle.addEventListener('click', () => {
      toggleSound();
    });
  }

  if (settingsHapticsToggle) {
    settingsHapticsToggle.addEventListener('click', () => {
      hapticsEnabled = !hapticsEnabled;
      settingsHapticsToggle.setAttribute('aria-pressed', String(hapticsEnabled));
      const pill = settingsHapticsToggle.querySelector('.settings-pill');
      if (pill) pill.textContent = hapticsEnabled ? 'Activées' : 'Coupées';
      if (hapticsEnabled) triggerHaptic(25);
    });
  }

  if (introSoundBtn) {
    introSoundBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleSound();
    });
  }
})();

// Register minimal PWA Service Worker (network-first shell cache for standalone mobile mode)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

/* ==========================================================================
   World & Level Selection Overlay Menu (Smoked Glass, Progression Without Stars)
   ========================================================================== */
const WORLD_MOODS = [
  'Crépuscule doré · Miroirs et lotus de jade',
  'Nuit aux flambeaux · Portails et ombres',
  'Aube cristalline · Prismes et chants de quartz',
  "Nuit d'orage · Rails de bronze, dalles et foudre",
];

const SVG_LOCK =
  '<svg class="hud-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
const SVG_LOTUS_DIAMOND =
  '<svg class="hud-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 3 19 12 12 21 5 12 12 3"/></svg>';

const WORLD_THUMBS = [
  {
    cls: 'thumb-m1',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c2.2 3.2 3.2 6.2 3.2 9s-1 5.2-3.2 7c-2.2-1.8-3.2-4.2-3.2-7s1-5.8 3.2-9z"/><path d="M12 19c-3.8-.6-6.8-3.2-8-6.8 3.2-.2 6 1.2 8 3.8"/><path d="M12 19c3.8-.6 6.8-3.2 8-6.8-3.2-.2-6 1.2-8 3.8"/></svg>',
  },
  {
    cls: 'thumb-m2',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 20V11a6 6 0 0 1 12 0v9"/><path d="M9 20v-7a3 3 0 0 1 6 0v7"/><line x1="4" y1="20" x2="20" y2="20"/></svg>',
  },
  {
    cls: 'thumb-m3',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 3 21 19 3 19 12 3"/><line x1="12" y1="3" x2="12" y2="19"/></svg>',
  },
  {
    cls: 'thumb-m4',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 5 13 11 13 9 22 19 10 13 10 13 2"/></svg>',
  },
];

let menuSelectedWorldIdx = null;

// Lightweight 2D ambient canvas behind the world/level menu (cancelled on close -> 0 GPU/CPU during 3D play)
const menuAmbient = (() => {
  const canvas = document.getElementById('menu-ambient');
  const ctx = canvas ? canvas.getContext('2d') : null;
  let rafId = 0;
  let mode = 0; // 0 = Vue 1 twilight, 1..4 = World 1..4
  let w = 0;
  let h = 0;
  let lastT = 0;
  let items = [];
  let birds = [];
  let flashAlpha = 0;
  let nextFlash = 2.8;

  function resize() {
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function seed(newMode) {
    mode = newMode;
    resize();
    items = [];
    birds = [];
    flashAlpha = 0;
    nextFlash = 2.2 + Math.random() * 3.0;

    if (mode === 4) {
      // Storm fine slanted rain streaks
      for (let i = 0; i < 65; i++) {
        items.push({
          x: Math.random() * w,
          y: Math.random() * h,
          len: 18 + Math.random() * 24,
          vy: 420 + Math.random() * 220,
          vx: -48 - Math.random() * 24,
          alpha: 0.14 + Math.random() * 0.16,
        });
      }
    } else if (mode === 2) {
      // Night fireflies & warm rising embers
      for (let i = 0; i < 34; i++) {
        items.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 1.4 + Math.random() * 2.2,
          vy: -(10 + Math.random() * 18),
          phase: Math.random() * Math.PI * 2,
          speed: 1.6 + Math.random() * 2.0,
        });
      }
    } else if (mode === 3) {
      // Crystalline blue-white sparkles
      for (let i = 0; i < 30; i++) {
        items.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 1.8 + Math.random() * 2.6,
          vy: -(6 + Math.random() * 10),
          phase: Math.random() * Math.PI * 2,
          speed: 1.2 + Math.random() * 1.4,
        });
      }
    } else {
      // Mode 0 (Vue 1) & Mode 1 (World 1 twilight): floating golden motes
      for (let i = 0; i < 28; i++) {
        items.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 1.2 + Math.random() * 2.0,
          vy: -(7 + Math.random() * 12),
          phase: Math.random() * Math.PI * 2,
          speed: 1.1 + Math.random() * 1.3,
        });
      }
      if (mode === 1) {
        // 3 minimalist gliding bird silhouettes across the upper sky
        for (let i = 0; i < 3; i++) {
          birds.push({
            x: Math.random() * w,
            y: h * (0.08 + i * 0.055) + Math.random() * 18,
            vx: 16 + Math.random() * 12,
            span: 8 + Math.random() * 4,
            phase: Math.random() * Math.PI * 2,
          });
        }
      }
    }
  }

  function frame(ts) {
    if (!ctx) return;
    const dt = lastT ? Math.min((ts - lastT) / 1000, 0.05) : 0.016;
    lastT = ts;
    const t = ts * 0.001;

    ctx.clearRect(0, 0, w, h);

    if (mode === 4) {
      // Subtle atmospheric lightning flash
      nextFlash -= dt;
      if (nextFlash <= 0) {
        flashAlpha = 0.14 + Math.random() * 0.12;
        nextFlash = 3.2 + Math.random() * 4.2;
      }
      if (flashAlpha > 0.002) {
        ctx.fillStyle = `rgba(195, 220, 255, ${flashAlpha.toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);
        flashAlpha *= Math.exp(-7.5 * dt);
      }
      ctx.lineWidth = 1;
      for (let i = 0; i < items.length; i++) {
        const d = items[i];
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        if (d.y > h + 30 || d.x < -30) {
          d.x = Math.random() * (w + 120);
          d.y = -20 - Math.random() * 60;
        }
        ctx.strokeStyle = `rgba(182, 206, 236, ${d.alpha})`;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x + d.vx * 0.045, d.y + d.len);
        ctx.stroke();
      }
    } else if (mode === 2) {
      for (let i = 0; i < items.length; i++) {
        const p = items[i];
        p.y += p.vy * dt;
        p.x += Math.sin(t * p.speed + p.phase) * 10 * dt;
        if (p.y < -10) {
          p.y = h + 10;
          p.x = Math.random() * w;
        }
        const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * p.speed * 1.4 + p.phase));
        ctx.fillStyle = `rgba(248, 182, 92, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (mode === 3) {
      for (let i = 0; i < items.length; i++) {
        const p = items[i];
        p.y += p.vy * dt;
        p.x += Math.cos(t * 0.8 + p.phase) * 6 * dt;
        if (p.y < -12) {
          p.y = h + 12;
          p.x = Math.random() * w;
        }
        const a = 0.22 + 0.52 * (0.5 + 0.5 * Math.sin(t * p.speed + p.phase));
        ctx.fillStyle = `rgba(204, 246, 255, ${a.toFixed(3)})`;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-p.r * 0.7, -p.r * 0.7, p.r * 1.4, p.r * 1.4);
        ctx.restore();
      }
    } else {
      for (let i = 0; i < items.length; i++) {
        const p = items[i];
        p.y += p.vy * dt;
        p.x += Math.sin(t * 0.7 + p.phase) * 7 * dt;
        if (p.y < -10) {
          p.y = h + 10;
          p.x = Math.random() * w;
        }
        const a = 0.2 + 0.42 * (0.5 + 0.5 * Math.sin(t * p.speed + p.phase));
        ctx.fillStyle = `rgba(236, 204, 142, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (mode === 1) {
        ctx.strokeStyle = 'rgba(24, 18, 34, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.lineCap = 'round';
        for (let i = 0; i < birds.length; i++) {
          const b = birds[i];
          b.x += b.vx * dt;
          if (b.x > w + 24) b.x = -24;
          const flap = Math.sin(t * 3.8 + b.phase) * 3.2;
          const by = b.y + Math.sin(t * 1.1 + b.phase) * 4;
          ctx.beginPath();
          ctx.moveTo(b.x - b.span, by - flap);
          ctx.quadraticCurveTo(b.x - b.span * 0.4, by - 3.5, b.x, by);
          ctx.quadraticCurveTo(b.x + b.span * 0.4, by - 3.5, b.x + b.span, by - flap);
          ctx.stroke();
        }
      }
    }

    rafId = requestAnimationFrame(frame);
  }

  return {
    start(newMode) {
      if (!canvas || !ctx) return;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
      items = [];
      birds = [];
      flashAlpha = 0;
      seed(newMode);
      lastT = 0;
      rafId = requestAnimationFrame(frame);
    },
    stop() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      items = [];
      birds = [];
      flashAlpha = 0;
      if (ctx && canvas) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
      }
    },
  };
})();

function countWorldCompleted(worldIdx) {
  const world = WORLDS[worldIdx];
  if (!world) return 0;
  let done = 0;
  for (let i = 0; i < world.levels.length; i++) {
    if (isLevelCompleted(worldIdx, i)) done++;
  }
  return done;
}

function renderWorldCards() {
  if (!worldCardsView || !levelGridView) return;
  menuSelectedWorldIdx = null;
  if (worldMenuOverlay) delete worldMenuOverlay.dataset.world;
  menuAmbient.start(0);
  worldMenuTitle.textContent = 'Sanctuaires';
  worldMenuSubtitle.textContent = 'Choisissez un monde pour explorer ses épreuves';
  worldMenuBack.hidden = true;
  levelGridView.hidden = true;
  worldCardsView.hidden = false;
  worldCardsView.innerHTML = '';

  WORLDS.forEach((world, wIdx) => {
    const unlocked = isWorldUnlocked(wIdx);
    const total = world.levels.length;
    const done = countWorldCompleted(wIdx);
    const completed = done >= total;
    const isCurrent = wIdx === currentWorldIndex;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    const thumb = WORLD_THUMBS[wIdx] || WORLD_THUMBS[0];

    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'world-card';
    if (!unlocked) card.classList.add('is-locked');
    else if (completed) card.classList.add('is-completed');
    else if (isCurrent) card.classList.add('is-current');
    card.disabled = !unlocked;

    const statusIcon = !unlocked ? SVG_LOCK : (completed ? SVG_LOTUS_DIAMOND : '');
    card.innerHTML = `
      <div class="world-card-info">
        <div class="world-card-top">
          <span class="world-card-name">${world.name}</span>
          <span class="world-card-status">${done} / ${total}${statusIcon}</span>
        </div>
        <div class="world-card-mood">${WORLD_MOODS[wIdx] || ''}</div>
        <div class="world-progress-track">
          <div class="world-progress-fill" style="width:${pct}%"></div>
        </div>
      </div>
      <div class="world-thumb ${thumb.cls}" aria-hidden="true">${thumb.svg}</div>
    `;

    if (unlocked) {
      card.addEventListener('click', () => {
        playStoneClick();
        renderLevelGrid(wIdx);
      });
    }
    worldCardsView.appendChild(card);
  });
}

function renderLevelGrid(worldIdx) {
  const world = WORLDS[worldIdx];
  if (!world || !levelGridView || !worldCardsView) return;
  menuSelectedWorldIdx = worldIdx;
  if (worldMenuOverlay) worldMenuOverlay.dataset.world = String(worldIdx + 1);
  menuAmbient.start(worldIdx + 1);
  worldMenuTitle.textContent = world.name;
  worldMenuSubtitle.textContent = `${countWorldCompleted(worldIdx)} / ${world.levels.length} épreuves accomplies`;
  worldMenuBack.hidden = false;
  worldCardsView.hidden = true;
  levelGridView.hidden = false;
  levelGridView.innerHTML = '';

  world.levels.forEach((lvl, lIdx) => {
    const unlocked = isLevelUnlocked(worldIdx, lIdx);
    const completed = isLevelCompleted(worldIdx, lIdx);
    const isCurrent = worldIdx === currentWorldIndex && lIdx === currentLevelIndex;

    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'level-cell';
    if (!unlocked) cell.classList.add('is-locked');
    else if (isCurrent) cell.classList.add('is-current');
    else if (completed) cell.classList.add('is-completed');
    cell.disabled = !unlocked;
    cell.setAttribute('aria-label', `${world.shortName} Niveau ${lIdx + 1} — ${lvl.name}`);
    cell.innerHTML = unlocked ? `<span>${lIdx + 1}</span>` : SVG_LOCK;

    if (unlocked) {
      cell.addEventListener('click', () => {
        playStoneClick();
        closeWorldMenu();
        if (worldIdx !== currentWorldIndex) {
          transitionToWorld(worldIdx, lIdx);
        } else {
          loadLevel(lIdx);
        }
      });
    }
    levelGridView.appendChild(cell);
  });
}

function openWorldMenu() {
  if (!worldMenuOverlay) return;
  playStoneClick();
  renderWorldCards();
  worldMenuOverlay.hidden = false;
  worldMenuOverlay.classList.add('is-open');
}

function closeWorldMenu() {
  if (!worldMenuOverlay || worldMenuOverlay.hidden) return;
  worldMenuOverlay.classList.remove('is-open');
  menuAmbient.stop();
  worldMenuOverlay.hidden = true;
  delete worldMenuOverlay.dataset.world;
}

if (mapBtn) mapBtn.addEventListener('click', openWorldMenu);
if (worldMenuClose) worldMenuClose.addEventListener('click', () => { playStoneClick(); closeWorldMenu(); });
if (worldMenuBack) worldMenuBack.addEventListener('click', () => { playStoneClick(); renderWorldCards(); });
if (worldMenuOverlay) {
  worldMenuOverlay.addEventListener('click', (e) => {
    if (e.target === worldMenuOverlay) closeWorldMenu();
  });
}

/* ==========================================================================
   Onboarding / Quick Tutorial Modal (#onboarding-modal)
   ========================================================================== */
const onboardingModal = document.getElementById('onboarding-modal');
const onboardingVideo = document.getElementById('onboarding-video');
const onboardingCaption = document.getElementById('onboarding-caption');
const onboardingExploreBtn = document.getElementById('onboarding-explore-btn');
const onboardingDontShow = document.getElementById('onboarding-dont-show');
const worldMenuHelpBtn = document.getElementById('world-menu-help');
let onboardingOpenWorldsOnClose = false;

function isOnboardingSeen() {
  try {
    return window.localStorage.getItem(ONBOARDING_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

function setOnboardingSeen(seen) {
  try {
    if (seen) {
      window.localStorage.setItem(ONBOARDING_SEEN_KEY, '1');
    } else {
      window.localStorage.removeItem(ONBOARDING_SEEN_KEY);
    }
  } catch {
    // Ignore storage quota / private mode errors
  }
}

function updateOnboardingCaption(currentTime) {
  if (!onboardingCaption) return;
  const t = Number.isFinite(currentTime) ? currentTime : 0;
  let nextText;
  if (t < 7) {
    nextText = 'Touchez les miroirs pour guider la lumière';
  } else if (t < 14) {
    nextText = 'Utilisez les prismes et les relais';
  } else {
    nextText = 'Déplacez les blocs · 4 mondes à explorer';
  }
  if (onboardingCaption.textContent !== nextText) {
    onboardingCaption.textContent = nextText;
  }
}

function openOnboardingModal({ openWorldsOnClose = false } = {}) {
  if (!onboardingModal) {
    if (openWorldsOnClose) openWorldMenu();
    return;
  }
  onboardingOpenWorldsOnClose = openWorldsOnClose;
  if (onboardingDontShow) {
    onboardingDontShow.checked = openWorldsOnClose ? true : isOnboardingSeen();
  }
  updateOnboardingCaption(0);
  onboardingModal.hidden = false;
  requestAnimationFrame(() => onboardingModal.classList.add('is-open'));
  if (onboardingVideo) {
    try {
      onboardingVideo.currentTime = 0;
    } catch {
      // Ignore seek before metadata is loaded
    }
    const p = onboardingVideo.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  }
}

function closeOnboardingModal() {
  if (!onboardingModal || onboardingModal.hidden) return;
  if (onboardingDontShow) {
    setOnboardingSeen(onboardingDontShow.checked);
  }
  if (onboardingVideo) {
    onboardingVideo.pause();
  }
  onboardingModal.classList.remove('is-open');
  const shouldOpenWorlds = onboardingOpenWorldsOnClose;
  onboardingOpenWorldsOnClose = false;
  window.setTimeout(() => {
    if (!onboardingModal.classList.contains('is-open')) {
      onboardingModal.hidden = true;
    }
  }, 240);
  if (shouldOpenWorlds || (worldMenuOverlay && worldMenuOverlay.hidden)) {
    openWorldMenu();
  }
}

if (onboardingVideo) {
  if (onboardingModal && onboardingModal.hidden) {
    onboardingVideo.pause();
  }
  onboardingVideo.addEventListener('timeupdate', () => {
    updateOnboardingCaption(onboardingVideo.currentTime);
  });
}

if (onboardingDontShow) {
  onboardingDontShow.addEventListener('change', () => {
    setOnboardingSeen(onboardingDontShow.checked);
  });
}

if (onboardingExploreBtn) {
  onboardingExploreBtn.addEventListener('click', () => {
    playStoneClick();
    closeOnboardingModal();
  });
}

if (onboardingModal) {
  onboardingModal.addEventListener('click', (e) => {
    if (e.target === onboardingModal) {
      playStoneClick();
      closeOnboardingModal();
    }
  });
}

if (worldMenuHelpBtn) {
  worldMenuHelpBtn.addEventListener('click', () => {
    playStoneClick();
    openOnboardingModal({ openWorldsOnClose: false });
  });
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (onboardingModal && !onboardingModal.hidden) {
      closeOnboardingModal();
    } else if (worldMenuOverlay && !worldMenuOverlay.hidden) {
      closeWorldMenu();
    }
  }
});

/* ==========================================================================
   Pointer / Touch Interaction & Subtle Desktop Parallax
   ========================================================================== */
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

function updatePointer(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
}

function pickInteractable(event) {
  if (dualRoomState.transition.active) return null;
  updatePointer(event);
  raycaster.setFromCamera(pointer, camera);
  let targets;
  if (dualRoomState.enabled) {
    targets = mirrorHitTargets.filter((mesh) => {
      const m = mirrors[mesh.userData.mirrorIndex];
      return m && m.roomIndex === dualRoomState.activeRoom;
    });
    if (dualRoomState.activeRoom === 0 && emitterHitMesh) {
      targets.push(emitterHitMesh);
    }
  } else {
    targets = emitterHitMesh ? [...mirrorHitTargets, emitterHitMesh] : mirrorHitTargets;
  }
  const hits = raycaster.intersectObjects(targets, false);
  if (hits.length > 0) {
    const obj = hits[0].object;
    if (obj.userData.isEmitter) return { type: 'emitter', target: emitterState };
    const idx = obj.userData.mirrorIndex;
    if (mirrors[idx]) return { type: 'mirror', target: mirrors[idx] };
  }
  return null;
}

window.addEventListener('pointermove', (event) => {
  if (event.pointerType === 'touch') return;

  const picked = pickInteractable(event);
  const pickedMirror = picked && picked.type === 'mirror' ? picked.target : null;
  const pickedEmitter = Boolean(picked && picked.type === 'emitter');

  if (hoveredMirror !== pickedMirror) {
    if (hoveredMirror) hoveredMirror.hovered = false;
    hoveredMirror = pickedMirror;
    if (hoveredMirror) hoveredMirror.hovered = true;
  }
  emitterState.hovered = pickedEmitter;
  renderer.domElement.style.cursor = picked ? 'pointer' : 'default';
});

renderer.domElement.addEventListener('pointerdown', (event) => {
  if (event.button !== undefined && event.button !== 0) return;
  const picked = pickInteractable(event);
  if (!picked) return;

  if (picked.type === 'emitter') {
    triggerHaptic(35);
    emitterState.targetStep += 1;
    emitterState.animStartAngle = emitterState.currentAngle;
    emitterState.animTargetAngle = emitterStepToAngle(emitterState.targetStep);
    emitterState.animElapsed = 0;
    emitterState.isAnimating = true;
    emitterState.bounce = 0.09;
    playStoneClick();
    playMirrorResonance(emitterState.targetStep);
  } else {
    const m = picked.target;
    if (m.rail && m.rail.length >= 2) {
      // Slide smoothly along the bronze rail to the next free cell (ping-pong)
      let nextIdx = m.railIndex + m.railDir;
      if (nextIdx >= m.rail.length || nextIdx < 0) {
        m.railDir = -m.railDir;
        nextIdx = m.railIndex + m.railDir;
      }
      const nextCell = m.rail[nextIdx];
      m.railIndex = nextIdx;
      m.col = nextCell.col;
      m.row = nextCell.row;
      m.slideStartX = m.x;
      m.slideStartZ = m.z;
      m.slideTargetX = nextCell.x;
      m.slideTargetZ = nextCell.z;
      m.slideElapsed = 0;
      m.slideAnimating = true;
      m.bounce = 0.06;
      triggerHaptic(15);
      playRailSlideSound();
      if (!m.lockedRotation) {
        m.targetStep += 1;
        m.animStartAngle = m.currentAngle;
        m.animTargetAngle = stepToAngle(m.targetStep);
        m.animElapsed = 0;
        m.isAnimating = true;
      }
    } else if (!m.fixed) {
      triggerHaptic(35);
      const targetsToRotate = m.coupleId
        ? mirrors.filter((other) => other.roomIndex === m.roomIndex && other.coupleId === m.coupleId && !other.fixed)
        : [m];
      for (const tm of targetsToRotate) {
        tm.targetStep += 1;
        tm.animStartAngle = tm.currentAngle;
        tm.animTargetAngle = stepToAngle(tm.targetStep);
        tm.animElapsed = 0;
        tm.isAnimating = true;
        tm.bounce = 0.11;
      }
      playStoneClick();
      playMirrorResonance(m.targetStep);
    }
  }

  if (!levelIntro.laserLit) {
    levelIntro.laserLit = true;
    beamGroup.visible = true;
  }
  laserDirty = true;

  moveCount += 1;
  updateHUD();
});

window.addEventListener('resize', () => {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  updateCameraFrustum();
});

/* ==========================================================================
   Initialize Scene & 60 FPS Main Animation Loop
   ========================================================================== */
buildFloatingBoard(boardGroup, boardTiles, 512);
buildFloatingBoard(boardGroupB, boardTilesB, 733);
buildTempleBackdrop();
buildSanctuaryDecor();
buildRoomBDecor();
buildHangingVinesAndFerns();
buildTempleWildlife();
buildGoldenDust();
buildEmitter();
buildCrystalLotus();
buildTotemFinaleRig();
buildWorld2Braziers();
buildAmbientCritters();
buildWallSpider();
initLaserPool();
applyWorldTheme(currentWorldIndex);
loadLevel(0);

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  // 1. Fixed mobile-first isometric camera + level arrival micro-zoom (0.45s easeOutCubic)
  if (levelIntro.active) {
    levelIntro.elapsed += dt;

    if (!levelIntro.camDone) {
      const ct = Math.min(levelIntro.elapsed / levelIntro.camDuration, 1);
      const ce = easeOutCubic(ct);
      camera.zoom = levelIntro.camStartZoom + (1 - levelIntro.camStartZoom) * ce;
      if (ct >= 1) {
        camera.zoom = 1;
        levelIntro.camDone = true;
      }
      camera.updateProjectionMatrix();
    }

    let allItemsDone = true;
    for (let i = 0; i < levelIntro.items.length; i++) {
      const it = levelIntro.items[i];
      if (it.done) continue;
      const lt = (levelIntro.elapsed - it.delay) / it.duration;
      if (lt <= 0) {
        allItemsDone = false;
      } else if (lt >= 1) {
        it.obj.position.y = 0;
        it.obj.scale.setScalar(1);
        it.done = true;
      } else {
        const eVal = easeOutBack(lt);
        it.obj.position.y = -0.34 * (1 - eVal);
        const sc = eVal > 0.01 ? eVal : 0.01;
        it.obj.scale.set(sc, sc, sc);
        allItemsDone = false;
      }
    }

    if (!levelIntro.laserLit && levelIntro.elapsed >= levelIntro.laserDelay) {
      levelIntro.laserLit = true;
      beamGroup.visible = true;
      laserDirty = true;
    }

    if (allItemsDone && levelIntro.camDone && levelIntro.laserLit) {
      levelIntro.active = false;
    }
  }

  let shakeAz = 0;
  let shakeEl = 0;
  if (totemFinale.active) {
    totemFinale.elapsed += dt;
    const te = totemFinale.elapsed;

    // Phase 1 (0..0.85s): Floor splits in two + subtle camera tremor + golden dust burst
    const splitT = Math.min(te / 0.85, 1);
    const splitEase = easeOutCubic(splitT);
    const baseHalf = (TILE_SIZE - 0.05) * 0.25;
    totemFinale.halfLeft.position.x = -baseHalf - splitEase * 0.42;
    totemFinale.halfRight.position.x = baseHalf + splitEase * 0.42;

    if (te < 0.85) {
      const decay = 1 - te / 0.85;
      shakeAz = Math.sin(te * 48) * 0.011 * decay;
      shakeEl = Math.cos(te * 42) * 0.008 * decay;
    }

    for (const p of totemFinale.dustParticles) {
      const pt = Math.min(te / 1.5, 1);
      const r = p.radius + pt * 0.65;
      p.mesh.position.set(Math.cos(p.angle + te) * r, 0.08 + pt * 1.45 * p.speed, Math.sin(p.angle + te) * r);
      p.mat.opacity = Math.sin(pt * Math.PI) * 0.85;
    }

    // Phase 2 (0.5s..2.1s): Engraved Totem monolith rises smoothly (easeOutCubic), lifting the lotus
    const riseT = THREE.MathUtils.clamp((te - 0.5) / 1.6, 0, 1);
    const riseEase = easeOutCubic(riseT);
    totemFinale.monolith.position.y = -1.65 + riseEase * 1.65;
    totemFinale.runeMat.emissiveIntensity = 0.4 + riseEase * 1.85;
    if (totemFinale.lotus) {
      totemFinale.lotus.root.position.y = riseEase * 1.56;
    }

    // Phase 3 (1.95s..2.55s): Soft flash + gentle camera pullback + World Complete UI
    const flashT = THREE.MathUtils.clamp((te - 1.95) / 0.6, 0, 1);
    totemFinale.flashMat.opacity = Math.sin(flashT * Math.PI) * 0.92;
    totemFinale.flashMesh.scale.setScalar(0.8 + flashT * 0.9);

    const zoomT = THREE.MathUtils.clamp((te - 1.4) / 1.15, 0, 1);
    camera.zoom = 1 - 0.1 * easeOutCubic(zoomT);
    camera.updateProjectionMatrix();

    if (te >= totemFinale.duration && !totemFinale.completed) {
      totemFinale.completed = true;
      totemFinale.active = false;
      const isLastWorld = currentWorldIndex === WORLDS.length - 1;
      victoryTextEl.textContent = isLastWorld
        ? 'Tous les Mondes du Sanctuaire éveillés !'
        : `${getCurrentWorld().name} accompli !`;
      nextBtn.textContent = isLastWorld ? 'Rejouer le Monde 1 ↺' : 'Monde suivant →';
      victoryPanel.hidden = false;
    }
  }

  // 1b. Dual-room smooth camera travelling (glow -> 1.2s easeInOutCubic pan -> portalIn ignition)
  if (dualRoomState.transition.active) {
    const tr = dualRoomState.transition;
    tr.elapsed += dt;
    if (tr.phase === 'glow') {
      if (tr.elapsed >= tr.glowDuration) {
        tr.phase = 'pan';
        tr.elapsed = 0;
      }
    } else if (tr.phase === 'pan') {
      const pt = Math.min(tr.elapsed / tr.panDuration, 1);
      const pe = easeInOutCubic(pt);
      dualRoomState.camX = tr.fromX + (tr.toX - tr.fromX) * pe;
      if (pt >= 1) {
        dualRoomState.camX = tr.toX;
        tr.active = false;
        tr.phase = 'idle';
        dualRoomState.activeRoom = tr.targetRoom;
        updateRoomSwitcherUI();
        if (tr.autoIgniteRoomB) {
          tr.autoIgniteRoomB = false;
          dualRoomState.roomBBeamActive = true;
          dualRoomState.roomBEverIgnited = true;
          laserDirty = true;
          playQuartzChime(1);
          triggerHaptic(25);
          if (dualRoomState.relayIn) {
            dualRoomState.relayIn.shock.active = true;
            dualRoomState.relayIn.shock.progress = 0;
            dualRoomState.relayIn.shock.mesh.visible = true;
            dualRoomState.relayIn.shock.mesh.scale.setScalar(0.8);
            dualRoomState.relayIn.shock.mat.opacity = 0.9;
          }
        }
      }
    }
  }

  const idleSway = Math.sin(elapsed * 0.32) * 0.007;
  updateCameraPosition(idleSway + shakeAz, shakeEl);

  // 2. Elastic easeOutBack mirror rotations + hover feedback
  const uiLerp = 1 - Math.exp(-12 * dt);
  let anyMirrorMoving = false;

  for (const m of mirrors) {
    if (m.isAnimating) {
      m.animElapsed += dt;
      const t = Math.min(m.animElapsed / m.animDuration, 1);
      const eased = easeOutBack(t);
      m.currentAngle = m.animStartAngle + (m.animTargetAngle - m.animStartAngle) * eased;
      if (t >= 1) {
        m.currentAngle = m.animTargetAngle;
        m.isAnimating = false;
      }
      m.pivot.rotation.y = m.currentAngle;
      anyMirrorMoving = true;
    }

    if (m.bounce > 0.0005) {
      m.bounce *= Math.exp(-13 * dt);
    } else {
      m.bounce = 0;
    }
    const targetLift = (m.hovered ? 0.035 : 0) + m.bounce;
    m.pivot.position.y += (0.14 + targetLift - m.pivot.position.y) * uiLerp;

    if (m.slideAnimating) {
      m.slideElapsed += dt;
      const st = Math.min(m.slideElapsed / m.slideDuration, 1);
      const sEased = easeOutCubic(st);
      m.x = m.slideStartX + (m.slideTargetX - m.slideStartX) * sEased;
      m.z = m.slideStartZ + (m.slideTargetZ - m.slideStartZ) * sEased;
      if (st >= 1) {
        m.x = m.slideTargetX;
        m.z = m.slideTargetZ;
        m.slideAnimating = false;
      }
      m.root.position.x = m.x;
      m.root.position.z = m.z;
      anyMirrorMoving = true;
    }

    const targetRingOpacity = m.hovered ? 0.55 : 0.0;
    m.hoverRingMat.opacity += (targetRingOpacity - m.hoverRingMat.opacity) * uiLerp;
  }

  // 2c. Pressure plates & linked movable stone pillars (World 4 mechanic)
  if (pressurePlates.length > 0) {
    for (let i = 0; i < pressurePlates.length; i++) {
      const pp = pressurePlates[i];
      let mirrorOnPlate = false;
      for (let mi = 0; mi < mirrors.length; mi++) {
        const m = mirrors[mi];
        if (!m.slideAnimating && m.col === pp.col && m.row === pp.row) {
          mirrorOnPlate = true;
          break;
        }
      }
      const shouldBeActive = mirrorOnPlate || pp.hitByLaser;
      if (shouldBeActive !== pp.active) {
        pp.active = shouldBeActive;
        playPressurePlateSound(shouldBeActive);
        for (let pi = 0; pi < pp.linkedPillars.length; pi++) {
          pp.linkedPillars[pi].obsRef.active = !shouldBeActive;
        }
        laserDirty = true;
      }
      pp.energy += ((pp.active ? 1 : 0) - pp.energy) * (1 - Math.exp(-9 * dt));
      pp.slabGroup.position.y = 0.036 - pp.energy * 0.026;
      pp.runeMat.opacity = 0.25 + pp.energy * 0.72;
      for (let li = 0; li < pp.linkMats.length; li++) {
        pp.linkMats[li].opacity = 0.16 + pp.energy * 0.62;
      }
      for (let pi = 0; pi < pp.linkedPillars.length; pi++) {
        const lp = pp.linkedPillars[pi];
        const targetY = pp.active ? -0.96 : 0;
        lp.currentY += (targetY - lp.currentY) * (1 - Math.exp(-8 * dt));
        lp.group.position.y = lp.currentY;
        lp.bandMat.opacity = 0.3 + pp.energy * 0.65;
      }
    }
  }

  // 2b. Elastic easeOutBack rotatable emitter turret + hover feedback
  if (emitterState.isAnimating) {
    emitterState.animElapsed += dt;
    const t = Math.min(emitterState.animElapsed / emitterState.animDuration, 1);
    const eased = easeOutBack(t);
    emitterState.currentAngle =
      emitterState.animStartAngle + (emitterState.animTargetAngle - emitterState.animStartAngle) * eased;
    if (t >= 1) {
      emitterState.currentAngle = emitterState.animTargetAngle;
      emitterState.isAnimating = false;
      emitterPos.dirX = Math.round(Math.sin(emitterState.currentAngle));
      emitterPos.dirZ = Math.round(Math.cos(emitterState.currentAngle));
    } else {
      emitterPos.dirX = Math.sin(emitterState.currentAngle);
      emitterPos.dirZ = Math.cos(emitterState.currentAngle);
    }
    emitterPivot.rotation.y = emitterState.currentAngle;
    anyMirrorMoving = true;
  }
  if (emitterState.bounce > 0.0005) {
    emitterState.bounce *= Math.exp(-13 * dt);
  } else {
    emitterState.bounce = 0;
  }
  const emitterLift = (emitterState.hovered ? 0.03 : 0) + emitterState.bounce;
  emitterPivot.position.y += (emitterLift - emitterPivot.position.y) * uiLerp;
  if (emitterState.hoverRingMat) {
    const targetEmOpacity = emitterState.hovered ? 0.58 : 0.0;
    emitterState.hoverRingMat.opacity += (targetEmOpacity - emitterState.hoverRingMat.opacity) * uiLerp;
  }

  // 3. Smart laser recalculation (ONLY when laser is lit AND clicked/rotating)
  if (levelIntro.laserLit && (laserDirty || anyMirrorMoving)) {
    updateLaser();
    laserDirty = false;
  }

  // 3b. Evaluate dual-room portalOut activation & level victory once all rotations are settled
  const allRotationsSettled = levelIntro.laserLit && !anyMirrorMoving && !emitterState.isAnimating;

  if (dualRoomState.enabled && allRotationsSettled) {
    const roomAQuartzesLit = quartzes.every((q) => q.roomIndex !== 0 || q.isLit);
    const portalOutReady = Boolean(dualRoomState.relayOut && dualRoomState.relayOut.isLit && roomAQuartzesLit);

    if (portalOutReady) {
      if (!dualRoomState.roomBUnlocked) {
        dualRoomState.portalOutHoldTimer += dt;
        if (dualRoomState.portalOutHoldTimer >= 0.14) {
          dualRoomState.roomBUnlocked = true;
          dualRoomState.activeRoom = 1;
          updateRoomSwitcherUI();
          playPortalRelayChime();
          if (dualRoomState.relayOut) {
            dualRoomState.relayOut.shock.active = true;
            dualRoomState.relayOut.shock.progress = 0;
            dualRoomState.relayOut.shock.mesh.visible = true;
            dualRoomState.relayOut.shock.mesh.scale.setScalar(0.8);
            dualRoomState.relayOut.shock.mat.opacity = 0.92;
          }
          const tr = dualRoomState.transition;
          tr.active = true;
          tr.phase = 'glow';
          tr.elapsed = 0;
          tr.glowDuration = 0.35;
          tr.panDuration = 1.2;
          tr.fromX = dualRoomState.camX;
          tr.toX = ROOM_B_OFFSET_X;
          tr.targetRoom = 1;
          tr.autoIgniteRoomB = true;
        }
      } else if (dualRoomState.roomBEverIgnited && !dualRoomState.roomBBeamActive) {
        dualRoomState.roomBBeamActive = true;
        laserDirty = true;
      }
    } else {
      dualRoomState.portalOutHoldTimer = 0;
      if (dualRoomState.roomBBeamActive) {
        dualRoomState.roomBBeamActive = false;
        laserDirty = true;
      }
    }
  }

  // Animate room relay statues (portalOut & portalIn)
  if (dualRoomState.enabled) {
    const relays = [dualRoomState.relayOut, dualRoomState.relayIn];
    const rLerp = 1 - Math.exp(-6.5 * dt);
    for (let ri = 0; ri < relays.length; ri++) {
      const r = relays[ri];
      if (!r) continue;
      const targetE = r.isLit ? 1 : 0;
      r.energy += (targetE - r.energy) * rLerp;
      const re = r.energy;
      const rPulse = Math.sin(elapsed * 4.6 + ri * 1.5) * 0.14;
      r.crystal.rotation.y = elapsed * (1.2 + re * 2.2);
      r.crystal.rotation.z = Math.sin(elapsed * 2.4 + ri) * 0.22;
      r.coreMat.emissiveIntensity = 0.42 + re * (2.2 + rPulse);
      r.haloMat.opacity = 0.28 + re * (0.62 + rPulse * 0.4);
      const hs = 0.62 + re * (0.42 + rPulse * 0.2);
      r.halo.scale.set(hs, hs, 1);
      r.floorGlowMat.opacity = 0.22 + re * (0.55 + rPulse * 0.2);
      if (r.shock.active) {
        r.shock.progress += dt * 1.35;
        if (r.shock.progress >= 1) {
          r.shock.active = false;
          r.shock.mesh.visible = false;
        } else {
          const sp = r.shock.progress;
          const easeOut = 1 - Math.pow(1 - sp, 3);
          r.shock.mesh.scale.setScalar(0.8 + easeOut * 5.2);
          r.shock.mat.opacity = (1 - sp) * (1 - sp) * 0.92;
        }
      }
    }
  }

  const allLotusesLit = activeLotuses.length > 0 && activeLotuses.every((l) => l.isLit);
  const allQuartzesLit = quartzes.length === 0 || quartzes.every((q) => q.isLit);
  const roomChainReady = !dualRoomState.enabled || dualRoomState.roomBBeamActive;
  if (allRotationsSettled && roomChainReady && allLotusesLit && allQuartzesLit) {
    victoryHoldTimer += dt;
    if (victoryHoldTimer >= 0.18) {
      setLevelSolved(true);
    }
  } else {
    victoryHoldTimer = 0;
    if (levelSolved && !totemFinale.active) {
      setLevelSolved(false);
    }
  }

  const beamPulse = 1 + Math.sin(elapsed * 8.0) * 0.065;
  for (const seg of beamPool) {
    if (seg.visible) {
      seg.scale.x = beamPulse;
      seg.scale.z = beamPulse;
    }
  }
  const flarePulse = 1 + Math.sin(elapsed * 9.5) * 0.12;
  for (const flare of flarePool) {
    if (flare.visible) {
      const base = flare.userData.baseScale || 1.0;
      flare.scale.setScalar(base * flarePulse);
      flare.rotation.y = elapsed * 2.5;
      flare.rotation.x = elapsed * 1.6;
    }
  }

  // 4. Emitter crystal spin & subtle portal energy veil pulsation
  if (emitterCrystalMesh) {
    emitterCrystalMesh.rotation.y = elapsed * 1.8;
    emitterCrystalMesh.rotation.z = Math.sin(elapsed * 2.5) * 0.25;
  }

  for (let i = 0; i < portals.length; i++) {
    const p = portals[i];
    const pPulse = 0.5 + 0.5 * Math.sin(elapsed * 2.8 + p.phase);
    p.veilMat.opacity = 0.76 + pPulse * 0.1;
    p.veil.rotation.z = elapsed * 0.65 + p.phase;
    if (p.archGroup) {
      // Smoothly align portal arch perpendicular (90°) to laser (symmetric mod PI)
      let diff = ((p.targetAngle - p.archGroup.rotation.y) % Math.PI + Math.PI) % Math.PI;
      if (diff > Math.PI / 2) diff -= Math.PI;
      p.archGroup.rotation.y += diff * (1 - Math.exp(-10 * dt));
    }
    if (p.centerGlowMat) {
      p.centerGlowMat.opacity = 0.52 + pPulse * 0.24;
      const cs = 0.42 + pPulse * 0.1;
      p.centerGlow.scale.set(cs, cs, 1);
    }
    p.glowMat.opacity = 0.38 + pPulse * 0.2;
  }

  for (let i = 0; i < splitters.length; i++) {
    const sp = splitters[i];
    const sPulse = 0.5 + 0.5 * Math.sin(elapsed * 2.8 + sp.phase);
    sp.crystalGroup.rotation.y = elapsed * 0.75 + sp.phase;
    sp.crystalGroup.position.y = BEAM_Y + Math.sin(elapsed * 2.1 + sp.phase) * 0.025;
    sp.glowMat.opacity = 0.32 + sPulse * 0.22;
  }

  // 4b. Reactive quartz crystals & 3-quartz synergy light arcs (0 extra PointLights)
  if (quartzes.length > 0) {
    let allQuartzesLit = quartzes.length === 3;
    const qLerp = 1 - Math.exp(-6.0 * dt);
    for (let i = 0; i < quartzes.length; i++) {
      const q = quartzes[i];
      if (!q.isLit) allQuartzesLit = false;
      q.energy += ((q.isLit ? 1 : 0) - q.energy) * qLerp;
      const qe = q.energy;
      const qPulse = Math.sin(elapsed * 4.5 + q.phase) * 0.14;

      q.mat.color.setHex(qe > 0.25 ? 0xd8fff8 : 0x9aaeb8);
      q.mat.emissive.setHex(qe > 0.25 ? 0x4affdf : 0x223842);
      q.mat.emissiveIntensity = 0.16 + qe * (2.1 + qPulse);
      q.haloMat.opacity = qe * (0.78 + qPulse * 0.5);
      const hs = 0.72 + qe * (0.48 + qPulse * 0.25);
      q.halo.scale.set(hs, hs, 1);
      q.floorGlowMat.opacity = qe * (0.58 + qPulse * 0.3);
      q.crystalGroup.rotation.y = elapsed * (0.25 + qe * 1.1) + q.phase;
    }

    // Trigger Tibetan singing-bowl chimes & 3-quartz synergy chord cleanly when rotations settle
    if (allRotationsSettled) {
      let litCount = 0;
      for (let i = 0; i < quartzes.length; i++) {
        if (quartzes[i].isLit) litCount++;
      }
      for (let i = 0; i < quartzes.length; i++) {
        const isNowLit = Boolean(quartzes[i].isLit);
        if (isNowLit && !quartzLitSoundState[i]) {
          playQuartzChime(Math.min(2, litCount - 1));
        }
        quartzLitSoundState[i] = isNowLit;
      }
      if (allQuartzesLit && !quartzSynergySoundPlayed) {
        quartzSynergySoundPlayed = true;
        playQuartzSynergyChord();
      } else if (!allQuartzesLit) {
        quartzSynergySoundPlayed = false;
      }
    }

    const sameRoomTriad = quartzes.length === 3 && quartzes.every((q) => q.roomIndex === quartzes[0].roomIndex);
    quartzSynergyEnergy += ((allQuartzesLit && sameRoomTriad ? 1 : 0) - quartzSynergyEnergy) * (1 - Math.exp(-4.5 * dt));
    if (quartzSynergyEnergy > 0.02 && sameRoomTriad) {
      const synPulse = 0.72 + Math.sin(elapsed * 6.5) * 0.22;
      quartzArcMat.opacity = quartzSynergyEnergy * 0.75 * synPulse;
      const arcY = 0.38;
      for (let i = 0; i < 3; i++) {
        const a = quartzes[i];
        const b = quartzes[(i + 1) % 3];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const d = Math.hypot(dx, dz);
        const arc = quartzArcPool[i];
        arc.visible = true;
        arc.position.set((a.x + b.x) * 0.5, arcY, (a.z + b.z) * 0.5);
        tmpDir.set(dx / d, 0, dz / d);
        arc.quaternion.setFromUnitVectors(UP_AXIS, tmpDir);
        arc.scale.set(synPulse, d, synPulse);
      }
    } else {
      for (let i = 0; i < quartzArcPool.length; i++) quartzArcPool[i].visible = false;
    }
  }

  // 5. Multi-Lotus awakening (independent glow/bloom + single shared PointLight)
  let maxEnergy = 0;
  let litXSum = 0;
  let litZSum = 0;
  let litCount = 0;

  for (let li = 0; li < activeLotuses.length; li++) {
    const l = activeLotuses[li];
    const targetE = l.isLit ? 1 : 0;
    l.energy += (targetE - l.energy) * (1 - Math.exp(-4.2 * dt));
    const e = l.energy;

    l.petalMat.emissiveIntensity =
      0.38 + e * 1.65 + e * Math.sin(elapsed * 5.2 + li) * 0.16;
    l.coreMat.emissiveIntensity = 0.58 + e * 2.25;
    l.groundGlowMat.opacity = 0.18 + e * 0.62;

    if (e > maxEnergy) maxEnergy = e;
    if (e > 0.02) {
      litXSum += l.x * e;
      litZSum += l.z * e;
      litCount += e;
    }

    l.flowerGroup.rotation.y += (0.18 + e * 1.85) * dt;
    l.flowerGroup.position.y =
      BEAM_Y - 0.08 + e * 0.11 + Math.sin(elapsed * 2.2 + li) * (0.015 + e * 0.025);

    for (let pi = 0; pi < l.innerPetals.length; pi++) {
      l.innerPetals[pi].rotation.x = 0.48 + e * 0.3;
    }
    for (let pi = 0; pi < l.outerPetals.length; pi++) {
      l.outerPetals[pi].rotation.x = 0.9 + e * 0.28;
    }

    l.auraMat.opacity = e * (0.28 + Math.sin(elapsed * 4.2 + li) * 0.05);
    l.auraMesh.scale.setScalar(0.85 + e * 0.4 + Math.sin(elapsed * 3.5 + li) * 0.04);
    l.auraMesh.rotation.y = -elapsed * 0.8;

    for (let si = 0; si < l.sparkles.length; si++) {
      const sp = l.sparkles[si];
      if (e > 0.02) {
        const cycle = (elapsed * sp.speed + sp.phase) % 1;
        const a = sp.angle + elapsed * 0.9;
        const r = sp.radius * (1 - cycle * 0.35);
        sp.mesh.position.set(Math.cos(a) * r, 0.3 + cycle * 1.1, Math.sin(a) * r);
        sp.mat.opacity = e * Math.sin(cycle * Math.PI) * 0.88;
        sp.mesh.rotation.y = elapsed * 3;
        sp.mesh.visible = true;
      } else {
        sp.mesh.visible = false;
      }
    }

    // 6. Per-lotus awakening shockwave expansion
    if (l.shock.active) {
      l.shock.progress += dt * 0.95;
      if (l.shock.progress >= 1) {
        l.shock.active = false;
        l.shock.mesh.visible = false;
      } else {
        const p = l.shock.progress;
        const easeOut = 1 - Math.pow(1 - p, 3);
        l.shock.mesh.scale.setScalar(0.8 + easeOut * 9.5);
        l.shock.mat.opacity = (1 - p) * (1 - p) * 0.92;
      }
    }
  }

  if (maxEnergy > 0.02 && litCount > 0) {
    lotusLight.visible = true;
    lotusLight.distance = 5.0;
    lotusLight.position.set(litXSum / litCount, BEAM_Y + 0.25, litZSum / litCount);
    lotusLight.intensity = 0.75 + maxEnergy * 3.5 + maxEnergy * Math.sin(elapsed * 5.2) * 0.32;
  } else if (activeLotuses.length > 0) {
    // Gentle short-range turquoise glow illuminating the lotus stone pedestal at rest
    const baseLotus = activeLotuses[0];
    lotusLight.visible = true;
    lotusLight.distance = 2.6;
    lotusLight.position.set(baseLotus.x, BEAM_Y + 0.14, baseLotus.z);
    lotusLight.intensity = 0.72 + Math.sin(elapsed * 2.4) * 0.1;
  } else {
    lotusLight.visible = false;
    lotusLight.intensity = 0;
  }

  // Subtle flickering candlelight on World 2 braziers & visual candle clusters
  if (world2BraziersGroup.visible) {
    for (let i = 0; i < world2Braziers.length; i++) {
      const b = world2Braziers[i];
      const f1 = Math.sin(elapsed * 7.2 + b.phase);
      const f2 = Math.sin(elapsed * 13.5 + b.phase * 1.7);
      const flicker = f1 * 0.55 + f2 * 0.45;
      b.light.intensity = 3.8 + flicker * 0.65;
      b.light.position.x = Math.sin(elapsed * 5.4 + b.phase) * 0.025;
      b.light.position.y = 0.22 + flicker * 0.02;
      b.flame.scale.set(1 - flicker * 0.08, 1 + flicker * 0.16, 1 - flicker * 0.08);
      const hs = 0.6 + flicker * 0.08;
      b.halo.scale.set(hs, hs, 1);
    }
    for (let i = 0; i < world2Candles.length; i++) {
      const c = world2Candles[i];
      const cf = Math.sin(elapsed * 8.1 + c.phase) * 0.6 + Math.sin(elapsed * 14.3 + c.phase * 1.9) * 0.4;
      c.flame.scale.set(1 - cf * 0.1, 1 + cf * 0.2, 1 - cf * 0.1);
      c.haloMat.opacity = 0.52 + cf * 0.14;
      const cs = 0.35 + cf * 0.05;
      c.halo.scale.set(cs, cs, 1);
    }
  }

  // Ambient aerial wildlife: bats in World 2 & brisk storm-bats in World 4, gliding swallows in Worlds 1 & 3
  const isWorld2 = currentWorldIndex === 1;
  const isWorld4 = currentWorldIndex === 3;
  updateAmbientFlyers(critterBats, isWorld2 || isWorld4, isWorld4 ? dt * 1.35 : dt, elapsed);
  updateAmbientFlyers(critterBirds, !isWorld2 && !isWorld4, dt, elapsed);
  updateStormWeather(dt);
  if (world2FirefliesGroup.visible) {
    for (let i = 0; i < world2Fireflies.length; i++) {
      const ff = world2Fireflies[i];
      const t = elapsed * ff.speed + ff.phase;
      ff.sprite.position.set(
        ff.ax + Math.sin(t) * 0.36,
        ff.ay + Math.sin(t * 1.4 + ff.phase) * 0.2,
        ff.az + Math.cos(t * 1.15) * 0.32
      );
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 2.9 + ff.phase * 1.7);
      ff.mat.opacity = 0.25 + pulse * 0.65;
      const sc = ff.baseSize * (0.8 + pulse * 0.45);
      ff.sprite.scale.set(sc, sc, 1);
    }
  }
  updateWallSpider(dt, elapsed);

  // 7. Floating satellite rocks, animated waterfall/basin ripples, wind-swaying vines/ferns & golden dust
  waterfallTex.offset.y = (elapsed * 0.85) % 1;
  waterRippleTex.offset.x = (elapsed * 0.08) % 1;
  waterRippleTex.offset.y = (elapsed * 0.14) % 1;
  if (waterSurfaceMesh) {
    waterSurfaceMesh.position.y = 0.33 + Math.sin(elapsed * 2.4) * 0.008;
  }
  if (waterRippleRing) {
    const rCycle = (elapsed * 0.55) % 1;
    waterRippleRing.scale.setScalar(0.84 + Math.sin(rCycle * Math.PI) * 0.26);
    waterRippleRing.material.opacity = 0.36 + Math.sin(rCycle * Math.PI) * 0.14;
  }

  // Room B subtle ambient flames, turquoise crystal shimmer & mini waterfall splash
  if (boardGroupB.visible) {
    for (let i = 0; i < roomBAnim.braziers.length; i++) {
      const b = roomBAnim.braziers[i];
      const f = Math.sin(elapsed * 7.6 + b.phase) * 0.55 + Math.sin(elapsed * 13.2 + b.phase * 1.7) * 0.45;
      b.flame.scale.set(1 - f * 0.08, 1 + f * 0.18, 1 - f * 0.08);
      b.haloMat.opacity = 0.6 + f * 0.12;
      const hs = 0.82 + f * 0.09;
      b.halo.scale.set(hs, hs, 1);
      if (b.light) b.light.intensity = 2.2 + f * 0.4;
    }
    for (let i = 0; i < roomBAnim.crystals.length; i++) {
      const c = roomBAnim.crystals[i];
      c.glowMat.opacity = 0.36 + Math.sin(elapsed * 2.6 + c.phase) * 0.12;
    }
    if (roomBAnim.waterSurface) {
      roomBAnim.waterSurface.position.y = 0.39 + Math.sin(elapsed * 2.5 + 1.1) * 0.006;
    }
    if (roomBAnim.splashRing) {
      const rCycleB = (elapsed * 0.58 + 0.35) % 1;
      roomBAnim.splashRing.scale.setScalar(0.84 + Math.sin(rCycleB * Math.PI) * 0.24);
      roomBAnim.splashRing.material.opacity = 0.34 + Math.sin(rCycleB * Math.PI) * 0.14;
    }
  }

  for (const d of floatingDecor) {
    d.group.position.y = d.baseY + Math.sin(elapsed * d.speed + d.phase) * 0.14;
  }

  for (const item of windSwayItems) {
    const s1 = Math.sin(elapsed * item.speed + item.phase);
    const s2 = Math.cos(elapsed * item.speed * 0.85 + item.phase);
    if (item.swayMode === 'outXPos' || item.swayMode === 'outXNeg') {
      // Strictly tangential sway parallel to the wall (Z axis -> rotX only, never clips into wall)
      item.obj.rotation.x = item.baseRotX + s1 * item.ampX;
      item.obj.rotation.z = item.baseRotZ;
    } else if (item.swayMode === 'outZPos') {
      // Strictly tangential sway parallel to the wall (X axis -> rotZ only, never clips into wall)
      item.obj.rotation.z = item.baseRotZ + s1 * item.ampZ;
      item.obj.rotation.x = item.baseRotX;
    } else {
      item.obj.rotation.x = item.baseRotX + s1 * item.ampX;
      item.obj.rotation.z = item.baseRotZ + s2 * item.ampZ;
    }
  }

  for (const mote of goldenDust) {
    mote.y += mote.riseSpeed * dt;
    if (mote.y > 3.1) mote.y = -0.35;
    mote.mesh.position.set(
      mote.baseX + Math.sin(elapsed * 0.7 + mote.driftPhase) * mote.driftAmp,
      mote.y,
      mote.baseZ + Math.cos(elapsed * 0.65 + mote.driftPhase) * mote.driftAmp
    );
  }

  // 8. Discreet living wildlife: seamless tapered snakes & soft glowing waterfall fireflies
  for (const s of templeSnakes) {
    for (let i = 0; i < s.segments.length; i++) {
      const tSeg = elapsed * s.speed - i * s.segStep + s.phase;
      const zPos = s.centerAlong + Math.sin(tSeg) * s.travelAmp;
      const dz = Math.cos(tSeg) * s.travelAmp * s.speed;

      const wPhase = elapsed * s.wiggleSpeed - i * 0.24 + s.phase;
      const xPos = s.fixedX + Math.sin(wPhase) * s.wiggleAmp;
      const dx = Math.cos(wPhase) * s.wiggleAmp * s.wiggleSpeed;

      const seg = s.segments[i];
      seg.position.set(xPos, s.fixedY, zPos);
      seg.rotation.y = Math.atan2(dx, dz);
    }
  }

  for (const f of basinButterflies) {
    const t = elapsed * f.speed + f.phase;
    f.sprite.position.set(
      f.centerX + Math.sin(t) * f.radX,
      f.centerY + Math.sin(t * 1.45) * f.radY,
      f.centerZ + Math.cos(t * 1.15) * f.radZ
    );
    const glowPulse = 0.5 + 0.5 * Math.sin(elapsed * 2.4 + f.phase);
    f.mat.opacity = 0.32 + glowPulse * 0.38;
    const sc = f.baseSize * (0.86 + glowPulse * 0.28);
    f.sprite.scale.set(sc, sc, 1);
  }

  renderer.render(scene, camera);
}

animate();
