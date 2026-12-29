/* ==========================================================================
   Eco Village — Seamless Soft 2D Cartoon Town
   Modular Vanilla JS Engine (Zero external dependencies or frameworks)

   Modules:
     1. CONFIG           - Palette, world dimensions, buildings, events
     2. EventBus         - Decoupled pub/sub messaging
     3. WorldGeometry    - Continuous river, curved roads & meadow helpers
     4. WorldGenerator   - Organic placement of trees, rocks, flowers & props
     5. GameState        - Seamless world state, villagers, birds & persistence
     6. SimulationSystem - Economy ticks, villager strolling, bird flight
     7. CartoonArt       - Rounded cartoon buildings, trees, villagers, birds
     8. Renderer         - Seamless meadow, roads, river, depth-sorted props
     9. InputHandler     - Smooth pan, zoom & continuous world picking
    10. UIManager        - HUD, build palette, inspector, journal & modals
    11. Game             - Main loop & lifecycle bootstrap
   ========================================================================== */

(() => {
  "use strict";

  /* ------------------------------------------------------------------------
     1. CONFIG — Soft Pastel Cartoon Palette & Extendable Data
     ------------------------------------------------------------------------ */
  const CONFIG = {
    STORAGE_KEY: "eco_village_cartoon_v4",
    WORLD_W: 2400,
    WORLD_H: 1600,
    DAY_DURATION_SEC: 30,
    TICK_INTERVAL_SEC: 1.0,

    CAMERA: {
      MIN_ZOOM: 0.55,
      MAX_ZOOM: 1.85,
      ZOOM_STEP: 0.14,
      PAN_SPEED: 460
    },

    INITIAL_RESOURCES: {
      coins: 120,
      wood: 80,
      materials: 60,
      food: 55,
      water: 55
    },

    ECONOMY: {
      hall: { income: 2.2, upkeep: 0.4, jobs: 2 },
      cottage: { income: 1.0, upkeep: 0.3, jobs: 0 },
      farm: { income: 2.0, upkeep: 0.5, jobs: 1 },
      plantation: { income: 2.8, upkeep: 0.7, jobs: 1 },
      greenhouse: { income: 2.6, upkeep: 0.9, jobs: 1 },
      apiary: { income: 1.6, upkeep: 0.3, jobs: 1 },
      garden: { income: 0.6, upkeep: 0.4, jobs: 0 },
      harvester: { income: 0.5, upkeep: 0.5, jobs: 0 },
      irrigation: { income: 0.4, upkeep: 0.6, jobs: 1 },
      solar: { income: 1.2, upkeep: 0.4, jobs: 0 },
      wind: { income: 1.5, upkeep: 0.5, jobs: 0 },
      nursery: { income: 1.3, upkeep: 0.4, jobs: 1 },
      compost: { income: 1.1, upkeep: 0.4, jobs: 1 },
      recycling: { income: 2.2, upkeep: 0.8, jobs: 1 },
      biogas: { income: 2.0, upkeep: 0.7, jobs: 1 },
      wastehub: { income: 3.0, upkeep: 1.0, jobs: 2 },
      legacy: { income: 0.2, upkeep: 1.6, jobs: 1 }
    },

    PALETTE: {
      grassBase: "#86cc70",
      grassLight: "#9ed980",
      grassDeep: "#6db35b",
      roadSand: "#f2dfbc",
      roadBorder: "#d8be92",
      riverBank: "#e5d0a6",
      riverWater: "#5cc4d6",
      riverDeep: "#43a8bd",
      riverRipple: "#d8f7fa",
      outline: "rgba(68, 54, 42, 0.34)",
      shadow: "rgba(48, 74, 42, 0.18)",
      pastelPink: "#f5a9a9",
      pastelButter: "#fae084",
      pastelLavender: "#cdb8eb",
      pastelMint: "#9be0b5",
      pastelSky: "#94d4eb",
      pastelPeach: "#f7c29e",
      cream: "#fffaf0"
    },

    BUILDINGS: {
      cottage: {
        id: "cottage",
        name: "Cozy Cottage",
        icon: "🏡",
        radius: 36,
        desc: "Rounded pastel cottage with a flower-box & warm chimney. Houses 3 villagers.",
        cost: { wood: 18, materials: 8 },
        popCap: 3,
        energyUse: 1,
        ecoImpact: 2,
        pollutionDelta: 2,
        consumes: {},
        produces: {}
      },
      farm: {
        id: "farm",
        name: "Organic Farm",
        icon: "🌾",
        radius: 40,
        isAgri: true,
        desc: "Curved garden beds with plump veggies & golden wheat. Yield depends on soil, water & weather.",
        cost: { wood: 14, materials: 4 },
        popCap: 0,
        energyUse: 0,
        ecoImpact: 3,
        pollutionDelta: 0,
        consumes: { water: 0.6 },
        produces: { food: 3 }
      },
      plantation: {
        id: "plantation",
        name: "Fruit Plantation",
        icon: "🍎",
        radius: 42,
        isAgri: true,
        desc: "Sunny orchard of pastel apple & citrus trees. High food yield, loves rich soil & clean air.",
        cost: { wood: 20, materials: 10 },
        popCap: 0,
        energyUse: 0,
        ecoImpact: 6,
        pollutionDelta: -4,
        consumes: { water: 0.8 },
        produces: { food: 4.5 }
      },
      garden: {
        id: "garden",
        name: "Flower Park",
        icon: "🌸",
        radius: 36,
        isAgri: true,
        desc: "A cheerful pastel blossom circle with a birdbath. Boosts nearby crop pollination & Eco Health.",
        cost: { wood: 10, materials: 8 },
        popCap: 0,
        energyUse: 0,
        ecoImpact: 7,
        pollutionDelta: -3,
        consumes: { water: 0.4 },
        produces: { food: 0.8 }
      },
      greenhouse: {
        id: "greenhouse",
        name: "Eco Greenhouse",
        icon: "🪴",
        radius: 38,
        isAgri: true,
        desc: "Glass-domed botanical house that shields crops from harsh weather & grows food year-round.",
        cost: { wood: 16, materials: 20 },
        popCap: 0,
        energyUse: 1,
        ecoImpact: 5,
        pollutionDelta: -2,
        consumes: { water: 0.5 },
        produces: { food: 4.2 }
      },
      apiary: {
        id: "apiary",
        name: "Honey Apiary",
        icon: "🐝",
        radius: 30,
        isAgri: true,
        desc: "Pastel beehives with buzzing pollinators. Produces honey & boosts nearby farms/orchards +25%.",
        cost: { wood: 12, materials: 6 },
        popCap: 0,
        energyUse: 0,
        ecoImpact: 6,
        pollutionDelta: -2,
        consumes: {},
        produces: { food: 1.8 }
      },
      irrigation: {
        id: "irrigation",
        name: "Irrigation Mill",
        icon: "🚿",
        radius: 30,
        desc: "Water-wheel pump keeping nearby farms, plantations & gardens hydrated (+30% water bonus).",
        cost: { wood: 14, materials: 12 },
        popCap: 0,
        energyUse: 1,
        ecoImpact: 3,
        pollutionDelta: -1,
        consumes: {},
        produces: { water: 2.2 }
      },
      harvester: {
        id: "harvester",
        name: "Rain Tower",
        icon: "💧",
        radius: 30,
        desc: "Cute rounded water barrel with leaf roof. Bonus output near the river.",
        cost: { wood: 10, materials: 10 },
        popCap: 0,
        energyUse: 1,
        ecoImpact: 2,
        pollutionDelta: -1,
        consumes: {},
        produces: { water: 3.2 }
      },
      solar: {
        id: "solar",
        name: "Solar Panels",
        icon: "☀️",
        radius: 32,
        desc: "Rounded sky-blue solar panels generating +4 Clean Energy.",
        cost: { wood: 6, materials: 16 },
        popCap: 0,
        energyUse: -4,
        ecoImpact: 3,
        pollutionDelta: -2,
        consumes: {},
        produces: {}
      },
      wind: {
        id: "wind",
        name: "Windmill",
        icon: "🌬️",
        radius: 30,
        desc: "Smooth pastel windmill generating +6 Clean Energy.",
        cost: { wood: 8, materials: 22 },
        popCap: 0,
        energyUse: -6,
        ecoImpact: 4,
        pollutionDelta: -3,
        consumes: {},
        produces: {}
      },
      nursery: {
        id: "nursery",
        name: "Tree Grove",
        icon: "🌲",
        radius: 36,
        desc: "Adorable sapling nursery that cleans air & yields Wood.",
        cost: { wood: 10, materials: 6 },
        popCap: 0,
        energyUse: 0,
        ecoImpact: 6,
        pollutionDelta: -4,
        consumes: { water: 0.3 },
        produces: { wood: 2 }
      },
      compost: {
        id: "compost",
        name: "Eco Compost",
        icon: "🌱",
        radius: 30,
        isWaste: true,
        wasteCapacity: 6,
        desc: "Organic compost bins converting village waste into rich soil & Materials.",
        cost: { wood: 12, materials: 8 },
        popCap: 0,
        energyUse: 0,
        ecoImpact: 5,
        pollutionDelta: -6,
        consumes: {},
        produces: { materials: 2.2 }
      },
      recycling: {
        id: "recycling",
        name: "Recycling Center",
        icon: "♻️",
        radius: 36,
        isWaste: true,
        wasteCapacity: 10,
        desc: "Cheerful sorting station that cuts pollution & turns waste into Stone & Wood.",
        cost: { wood: 18, materials: 16 },
        popCap: 0,
        energyUse: 1,
        ecoImpact: 8,
        pollutionDelta: -10,
        consumes: {},
        produces: { materials: 3.2, wood: 1.5 }
      },
      biogas: {
        id: "biogas",
        name: "Biogas Digester",
        icon: "🫧",
        radius: 32,
        isWaste: true,
        wasteCapacity: 8,
        desc: "Rounded clean-tech dome turning organic waste into Clean Energy & Materials.",
        cost: { wood: 14, materials: 20 },
        popCap: 0,
        energyUse: -3,
        ecoImpact: 7,
        pollutionDelta: -8,
        consumes: {},
        produces: { materials: 1.8 }
      },
      wastehub: {
        id: "wastehub",
        name: "Zero-Waste Hub",
        icon: "🏭",
        radius: 40,
        isWaste: true,
        wasteCapacity: 14,
        desc: "High-capacity eco facility recovering Materials, Wood & pure greywater from waste.",
        cost: { wood: 24, materials: 26 },
        popCap: 0,
        energyUse: 2,
        ecoImpact: 11,
        pollutionDelta: -14,
        consumes: {},
        produces: { materials: 4.0, wood: 2.0, water: 1.6 }
      },
      hall: {
        id: "hall",
        name: "Town Hall",
        icon: "🏛️",
        radius: 44,
        desc: "Cheerful pastel community hall with bunting flags. Houses 2 stewards.",
        cost: { wood: 28, materials: 24 },
        popCap: 2,
        energyUse: 2,
        ecoImpact: 9,
        pollutionDelta: -3,
        consumes: {},
        produces: { food: 1, water: 1 }
      },
      legacy: {
        id: "legacy",
        name: "Old Smokestack",
        icon: "🏭",
        radius: 36,
        hidden: true,
        isLegacy: true,
        desc: "Outdated coal burner puffing smoke & lowering happiness. Demolish & replace with clean energy!",
        cost: { wood: 16, materials: 16 },
        popCap: 0,
        energyUse: -2,
        ecoImpact: -8,
        pollutionDelta: 18,
        consumes: { water: 0.4 },
        produces: {}
      }
    },

    WEATHER: {
      sunshine: {
        id: "sunshine",
        name: "Golden Sunshine",
        icon: "☀️",
        effectText: "Solar +50% • Water -15% • Crops +15%",
        solarMult: 1.5,
        windMult: 0.9,
        waterMult: 0.85,
        farmMult: 1.15,
        pollDelta: 0
      },
      cloudy: {
        id: "cloudy",
        name: "Soft Clouds",
        icon: "⛅",
        effectText: "Solar -25% • Wind +15% • Balanced",
        solarMult: 0.75,
        windMult: 1.15,
        waterMult: 1.0,
        farmMult: 1.0,
        pollDelta: -1
      },
      rain: {
        id: "rain",
        name: "Gentle Rainfall",
        icon: "🌧️",
        effectText: "Rain +60% • Crops +35% • Solar -35%",
        solarMult: 0.65,
        windMult: 1.1,
        waterMult: 1.6,
        farmMult: 1.35,
        pollDelta: -6
      },
      storm: {
        id: "storm",
        name: "Meadow Storm",
        icon: "⛈️",
        effectText: "Wind +75% • Solar -60% • Crops -25%",
        solarMult: 0.4,
        windMult: 1.75,
        waterMult: 1.45,
        farmMult: 0.75,
        pollDelta: -8
      }
    },

    EVENTS: [
      { id: "sunny", name: "Sunny Skies", desc: "Solar Panels generate +50% energy!", durationDays: 2, effect: "solarBoost" },
      { id: "rain", name: "Spring Shower", desc: "Rain Towers & Farms produce +40%.", durationDays: 2, effect: "waterBoost" },
      { id: "breeze", name: "Gentle Breeze", desc: "Windmills spin cheerfully (+50% energy).", durationDays: 2, effect: "windBoost" },
      { id: "birds", name: "Songbird Festival", desc: "Birds & blossoms bring +6 Eco Harmony.", durationDays: 2, effect: "ecoBoost" }
    ],

    TIERS: [
      { minPop: 0, minEco: 0, name: "Cozy Hamlet" },
      { minPop: 6, minEco: 65, name: "Blossom Town" },
      { minPop: 12, minEco: 75, name: "Sunny Valley" },
      { minPop: 20, minEco: 85, name: "Harmony Village" },
      { minPop: 28, minEco: 92, name: "Green Paradise" }
    ]
  };

  /* ------------------------------------------------------------------------
     2. EventBus — Decoupled Pub/Sub
     ------------------------------------------------------------------------ */
  class EventBus {
    constructor() {
      this.listeners = new Map();
    }
    on(event, cb) {
      if (!this.listeners.has(event)) this.listeners.set(event, []);
      this.listeners.get(event).push(cb);
    }
    emit(event, payload) {
      const list = this.listeners.get(event);
      if (list) for (const cb of list) cb(payload);
    }
  }

  /* ------------------------------------------------------------------------
     3. WorldGeometry — Continuous River, Curved Roads & Distance Checks
     ------------------------------------------------------------------------ */
  const WorldGeometry = {
    PLAZA: { x: 1200, y: 740, radius: 74 },
    BRIDGES: [
      { x: 780 },
      { x: 1380 }
    ],
    RIVER_HALF_WIDTH: 46,

    // Smooth continuous sine-spline river across the large valley
    riverY(x) {
      return 1030 + Math.sin(x * 0.0034) * 95 + Math.cos(x * 0.0075) * 32;
    },

    // Connected curved roads linking houses, farms, gardens, plaza & bridges
    ROAD_PATHS: [
      // Central North-South curved avenue through Town Plaza & East Bridge
      [
        { x: 1200, y: 180 },
        { x: 1130, y: 440 },
        { x: 1200, y: 740 },
        { x: 1330, y: 890 },
        { x: 1380, y: 1030 },
        { x: 1340, y: 1260 },
        { x: 1410, y: 1460 }
      ],
      // East-West winding village lane through Plaza
      [
        { x: 220, y: 690 },
        { x: 560, y: 640 },
        { x: 860, y: 760 },
        { x: 1200, y: 740 },
        { x: 1560, y: 685 },
        { x: 1920, y: 760 },
        { x: 2200, y: 700 }
      ],
      // West Farm & Riverbend loop crossing West Bridge
      [
        { x: 780, y: 695 },
        { x: 740, y: 870 },
        { x: 780, y: 1030 },
        { x: 830, y: 1210 },
        { x: 1080, y: 1290 },
        { x: 1340, y: 1260 }
      ],
      // Northern Cottage Crescent
      [
        { x: 680, y: 675 },
        { x: 760, y: 450 },
        { x: 960, y: 380 },
        { x: 1130, y: 440 },
        { x: 1420, y: 410 },
        { x: 1620, y: 540 },
        { x: 1560, y: 685 }
      ]
    ],

    isOnBridge(x, y) {
      for (const br of this.BRIDGES) {
        const by = this.riverY(br.x);
        if (Math.abs(x - br.x) < 28 && Math.abs(y - by) < 58) return true;
      }
      return false;
    },

    isNearRiver(x, y, margin = 36) {
      return Math.abs(y - this.riverY(x)) < this.RIVER_HALF_WIDTH + margin;
    },

    // Smooth organic soil quality across the meadow valley (0.60 - 1.30)
    getBaseSoilQuality(x, y) {
      const riverDist = Math.abs(y - this.riverY(x));
      const riverBonus = Math.max(0, 1 - riverDist / 280) * 0.32;
      const wave = (Math.sin(x * 0.0055) * Math.cos(y * 0.006) + 1) * 0.1;
      return Math.min(1.25, Math.max(0.65, 0.78 + riverBonus + wave));
    },

    distToSegment(px, py, ax, ay, bx, by) {
      const dx = bx - ax;
      const dy = by - ay;
      const lenSq = dx * dx + dy * dy;
      if (lenSq === 0) return Math.hypot(px - ax, py - ay);
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
      return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
    },

    isNearRoad(x, y, margin = 32) {
      if (Math.hypot(x - this.PLAZA.x, y - this.PLAZA.y) < this.PLAZA.radius + margin) return true;
      for (const path of this.ROAD_PATHS) {
        for (let i = 0; i < path.length - 1; i++) {
          if (this.distToSegment(x, y, path[i].x, path[i].y, path[i + 1].x, path[i + 1].y) < margin) {
            return true;
          }
        }
      }
      return false;
    }
  };

  /* ------------------------------------------------------------------------
     4. WorldGenerator — Organic Meadows, Trees, Rocks & Flowers
     ------------------------------------------------------------------------ */
  const WorldGenerator = {
    generate() {
      const props = [];
      const flowers = [];
      const meadowPatches = [];

      // Soft rolling meadow color patches
      for (let i = 0; i < 24; i++) {
        meadowPatches.push({
          x: 80 + Math.random() * (CONFIG.WORLD_W - 160),
          y: 80 + Math.random() * (CONFIG.WORLD_H - 160),
          rx: 120 + Math.random() * 190,
          ry: 80 + Math.random() * 130,
          rot: (Math.random() - 0.5) * 0.6,
          light: Math.random() < 0.55
        });
      }

      // Wildflower clusters scattered organically
      const flowerColors = [CONFIG.PALETTE.pastelPink, CONFIG.PALETTE.pastelButter, CONFIG.PALETTE.pastelLavender, "#ffffff"];
      for (let i = 0; i < 95; i++) {
        const x = 60 + Math.random() * (CONFIG.WORLD_W - 120);
        const y = 60 + Math.random() * (CONFIG.WORLD_H - 120);
        if (WorldGeometry.isNearRiver(x, y, 22) || WorldGeometry.isNearRoad(x, y, 24)) continue;
        flowers.push({
          x,
          y,
          color: flowerColors[Math.floor(Math.random() * flowerColors.length)],
          size: 3 + Math.random() * 2.5,
          phase: Math.random() * Math.PI * 2
        });
      }

      // Adorable rounded cartoon trees (natural groves across the large valley)
      let idCounter = 1;
      for (let i = 0; i < 88; i++) {
        const x = 80 + Math.random() * (CONFIG.WORLD_W - 160);
        const y = 80 + Math.random() * (CONFIG.WORLD_H - 160);
        if (WorldGeometry.isNearRiver(x, y, 42) || WorldGeometry.isNearRoad(x, y, 48)) continue;
        if (Math.hypot(x - WorldGeometry.PLAZA.x, y - WorldGeometry.PLAZA.y) < 260) continue;
        if (props.some((p) => Math.hypot(p.x - x, p.y - y) < 62)) continue;

        props.push({
          uid: `prop_${idCounter++}`,
          type: "tree",
          x,
          y,
          radius: 26,
          scale: 0.85 + Math.random() * 0.42,
          tint: Math.floor(Math.random() * 3),
          seed: Math.random() * 10
        });
      }

      // Smooth mossy cartoon rocks
      for (let i = 0; i < 24; i++) {
        const x = 90 + Math.random() * (CONFIG.WORLD_W - 180);
        const y = 90 + Math.random() * (CONFIG.WORLD_H - 180);
        if (WorldGeometry.isNearRiver(x, y, 36) || WorldGeometry.isNearRoad(x, y, 44)) continue;
        if (Math.hypot(x - WorldGeometry.PLAZA.x, y - WorldGeometry.PLAZA.y) < 240) continue;
        if (props.some((p) => Math.hypot(p.x - x, p.y - y) < 58)) continue;

        props.push({
          uid: `prop_${idCounter++}`,
          type: "rock",
          x,
          y,
          radius: 24,
          scale: 0.9 + Math.random() * 0.25,
          seed: Math.random() * 10
        });
      }

      return { props, flowers, meadowPatches };
    }
  };

  /* ------------------------------------------------------------------------
     5. GameState — Seamless World State, Birds, Villagers & Save/Load
     ------------------------------------------------------------------------ */
  class GameState {
    constructor(bus) {
      this.bus = bus;
      this.reset(false);
    }

    reset(emit = true) {
      const generated = WorldGenerator.generate();
      this.props = generated.props;
      this.flowers = generated.flowers;
      this.meadowPatches = generated.meadowPatches;

      // Pre-connected starter village: houses, farms, plantation, apiary & clean energy along curved roads
      const starterLayout = [
        { id: "hall", x: 1200, y: 605 },
        { id: "garden", x: 1335, y: 645 },
        { id: "cottage", x: 1035, y: 515 },
        { id: "cottage", x: 880, y: 465 },
        { id: "cottage", x: 1475, y: 500 },
        { id: "farm", x: 645, y: 830 },
        { id: "farm", x: 965, y: 1185 },
        { id: "plantation", x: 525, y: 745 },
        { id: "apiary", x: 750, y: 1190 },
        { id: "greenhouse", x: 1095, y: 1165 },
        { id: "harvester", x: 1255, y: 925 },
        { id: "compost", x: 1465, y: 695 },
        { id: "recycling", x: 1585, y: 740 },
        { id: "solar", x: 1580, y: 380 },
        { id: "wind", x: 1695, y: 420 },
        { id: "nursery", x: 645, y: 540 }
      ];

      this.buildings = starterLayout.map((item, i) => ({
        uid: `bld_${i + 1}`,
        id: item.id,
        x: item.x,
        y: item.y,
        builtDay: 1,
        level: 1,
        growth: Math.random() * 0.6 + 0.25,
        phase: Math.random() * Math.PI * 2
      }));
      this.nextBuildingId = this.buildings.length + 1;

      // Clear any natural props overlapping starter buildings
      this.props = this.props.filter((p) =>
        !this.buildings.some((b) => Math.hypot(b.x - p.x, b.y - p.y) < CONFIG.BUILDINGS[b.id].radius + p.radius + 14)
      );
      this.initialTreeCount = Math.max(20, this.props.filter((p) => p.type === "tree").length);

      this.resources = { ...CONFIG.INITIAL_RESOURCES };
      this.population = 5; // 3 original tiny villagers + 2 more = 5 tiny people strolling!
      this.popCap = 11;
      this.jobsTotal = 0;
      this.jobsFilled = 0;
      this.employmentPct = 100;
      this.netEnergy = 0;
      this.pollution = 8;
      this.biodiversity = 90;
      this.deforestation = 0;
      this.overbuilding = 0;
      this.activeChallenges = [];
      this.resolvedChallengeIds = new Set();
      this.villageWaste = 8;
      this.wasteCapacity = 16;
      this.happiness = 92;
      this.level = 1;
      this.builtCount = 0;
      this.upgradedCount = 0;
      this.gatheredCount = 0;
      this.demolishedCount = 0;
      this.level1Done = false;
      this.level2Done = false;
      this.level3Done = false;
      this.level3HoldProgress = 0; // 0..1 (1 full in-game day)
      this.tipDismissed = false;
      this.ecoScore = 94;
      this.flows = { coins: 0, wood: 0, materials: 0, food: 0, water: 0 };
      this.day = 1;
      this.dayProgress = 0.16;
      this.speed = 1;
      this.activeEvent = null;
      this.eventDaysLeft = 0;

      this.activeTool = "select";
      this.selectedEntity = null;
      this.hoveredPos = null;
      this.hoveredEntity = null;

      this.villagers = [];
      const spawnPoints = [
        { x: 1200, y: 740 },
        { x: 1120, y: 720 },
        { x: 1020, y: 560 },
        { x: 1350, y: 890 },
        { x: 840, y: 750 }
      ];
      for (const sp of spawnPoints) {
        this.villagers.push(this.createVillager(sp.x, sp.y));
      }

      // Independent animated NPC farmers working across agricultural areas
      this.farmers = [
        this.createFarmer(645, 862, "#f09c8d"),
        this.createFarmer(965, 1218, "#6cb57c"),
        this.createFarmer(545, 782, "#7faed1")
      ];

      this.birds = this.createBirds(8);
      this.clouds = this.createClouds(7);
      this.weather = { ...CONFIG.WEATHER.sunshine };
      this.weatherDaysLeft = 2;
      this.lightningFlash = 0;
      this.rainDrops = [];
      for (let i = 0; i < 65; i++) {
        this.rainDrops.push({
          x: Math.random() * 1400,
          y: Math.random() * 900,
          len: 12 + Math.random() * 10,
          speed: 420 + Math.random() * 180
        });
      }
      this.particles = [];
      this.floatingTexts = [];
      this.demolishingFX = [];
      this.relocatingBuilding = null;
      this.logs = [
        { day: 1, text: "Welcome! 5 tiny villagers are strolling your connected cartoon village." }
      ];

      this.camera = {
        x: WorldGeometry.PLAZA.x,
        y: WorldGeometry.PLAZA.y + 40,
        zoom: 0.92,
        targetX: WorldGeometry.PLAZA.x,
        targetY: WorldGeometry.PLAZA.y + 40,
        targetZoom: 0.92
      };

      if (emit) {
        this.bus.emit("state:reset");
        this.bus.emit("ui:refresh");
      }
    }

    createVillager(x, y) {
      const outfits = [CONFIG.PALETTE.pastelPink, CONFIG.PALETTE.pastelSky, CONFIG.PALETTE.pastelButter, CONFIG.PALETTE.pastelLavender];
      const hats = ["#e58f7c", "#6eb57c", "#f0c869", "#7faed1"];
      const names = ["Milo", "Pip", "Clover", "Sunny", "Fern", "Bram", "Lulu", "Rowan"];
      const roles = ["Gardener", "Steward", "Recycler", "Baker", "Artisan"];
      const idx = Math.floor(Math.random() * outfits.length);
      return {
        name: names[Math.floor(Math.random() * names.length)],
        role: roles[Math.floor(Math.random() * roles.length)],
        x,
        y,
        targetX: x,
        targetY: y,
        waitTimer: Math.random() * 1.5,
        outfit: outfits[idx],
        hat: hats[idx],
        speed: 38 + Math.random() * 16,
        phase: Math.random() * Math.PI * 2,
        mood: 92,
        moodIcon: null,
        moodTimer: 0
      };
    }

    createFarmer(x, y, overalls = "#6cb57c") {
      return {
        x,
        y,
        targetX: x,
        targetY: y,
        targetUid: null,
        state: "walk", // walk | water | tend | harvest
        actionTimer: 0,
        overalls,
        speed: 44 + Math.random() * 10,
        phase: Math.random() * Math.PI * 2,
        facing: 1
      };
    }

    createBirds(count) {
      const birds = [];
      for (let i = 0; i < count; i++) {
        birds.push({
          x: Math.random() * CONFIG.WORLD_W,
          y: 120 + Math.random() * (CONFIG.WORLD_H - 240),
          vx: 36 + Math.random() * 24,
          vy: (Math.random() - 0.5) * 14,
          flapPhase: Math.random() * Math.PI * 2,
          flapSpeed: 7 + Math.random() * 3,
          color: Math.random() < 0.5 ? "#fffaf0" : "#f5d78e"
        });
      }
      return birds;
    }

    createClouds(count) {
      const clouds = [];
      for (let i = 0; i < count; i++) {
        clouds.push({
          x: Math.random() * CONFIG.WORLD_W,
          y: 100 + Math.random() * (CONFIG.WORLD_H - 200),
          rx: 130 + Math.random() * 110,
          ry: 58 + Math.random() * 45,
          speed: 14 + Math.random() * 10
        });
      }
      return clouds;
    }

    addLog(text) {
      this.logs.unshift({ day: this.day, text });
      if (this.logs.length > 25) this.logs.pop();
      this.bus.emit("log:updated");
    }

    addFloatingText(x, y, text, color = CONFIG.PALETTE.cream) {
      this.floatingTexts.push({ x, y, text, color, life: 1.4, maxLife: 1.4 });
    }

    spawnParticles(x, y, color = CONFIG.PALETTE.pastelMint, count = 10) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 22 + Math.random() * 44;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 20,
          size: 3.5 + Math.random() * 3,
          color,
          life: 0.7 + Math.random() * 0.35,
          maxLife: 1.05
        });
      }
    }

    canAfford(cost) {
      for (const [res, amt] of Object.entries(cost)) {
        if ((this.resources[res] || 0) < amt) return false;
      }
      return true;
    }

    spend(cost) {
      for (const [res, amt] of Object.entries(cost)) {
        this.resources[res] = Math.max(0, (this.resources[res] || 0) - amt);
      }
    }

    serialize() {
      return JSON.stringify({
        resources: this.resources,
        population: this.population,
        day: this.day,
        dayProgress: this.dayProgress,
        level: this.level || 1,
        level1Done: Boolean(this.level1Done),
        level2Done: Boolean(this.level2Done),
        level3Done: Boolean(this.level3Done),
        level3HoldProgress: this.level3HoldProgress || 0,
        builtCount: this.builtCount || 0,
        upgradedCount: this.upgradedCount || 0,
        gatheredCount: this.gatheredCount || 0,
        demolishedCount: this.demolishedCount || 0,
        activeEvent: this.activeEvent ? this.activeEvent.id : null,
        eventDaysLeft: this.eventDaysLeft,
        logs: this.logs,
        buildings: this.buildings,
        props: this.props
      });
    }

    deserialize(raw) {
      const data = JSON.parse(raw);
      if (!data || !Array.isArray(data.buildings)) return false;

      this.reset(false);
      this.resources = { ...CONFIG.INITIAL_RESOURCES, ...data.resources };
      this.population = Math.max(2, data.population || 3);
      this.day = data.day || 1;
      this.dayProgress = data.dayProgress ?? 0.16;
      this.level = data.level || 1;
      this.level1Done = Boolean(data.level1Done);
      this.level2Done = Boolean(data.level2Done);
      this.level3Done = Boolean(data.level3Done);
      this.level3HoldProgress = data.level3HoldProgress || 0;
      this.builtCount = data.builtCount || 0;
      this.upgradedCount = data.upgradedCount || 0;
      this.gatheredCount = data.gatheredCount || 0;
      this.demolishedCount = data.demolishedCount || 0;
      this.eventDaysLeft = data.eventDaysLeft || 0;
      this.activeEvent = data.activeEvent
        ? CONFIG.EVENTS.find((e) => e.id === data.activeEvent) || null
        : null;
      this.logs = Array.isArray(data.logs) && data.logs.length ? data.logs : this.logs;
      this.buildings = data.buildings;
      if (Array.isArray(data.props)) this.props = data.props;

      this.villagers = [];
      for (let i = 0; i < this.population; i++) {
        this.villagers.push(this.createVillager(
          WorldGeometry.PLAZA.x + (Math.random() - 0.5) * 70,
          WorldGeometry.PLAZA.y + (Math.random() - 0.5) * 50
        ));
      }
      this.bus.emit("state:loaded");
      return true;
    }
  }

  /* ------------------------------------------------------------------------
     6. SimulationSystem — Economy, Villager Strolling & Bird Flight
     ------------------------------------------------------------------------ */
  class SimulationSystem {
    constructor(state, bus) {
      this.state = state;
      this.bus = bus;
      this.tickAccumulator = 0;
    }

    update(dt) {
      this.updateFX(dt);
      this.updateBirdsAndClouds(dt);
      if (this.state.speed === 0) return;

      const simDt = dt * this.state.speed;
      this.updateVillagers(simDt);
      this.updateFarmers(simDt);

      this.state.dayProgress += simDt / CONFIG.DAY_DURATION_SEC;
      if (this.state.dayProgress >= 1) {
        this.state.dayProgress -= 1;
        this.onNewDay();
      }

      this.tickAccumulator += simDt;
      if (this.tickAccumulator >= CONFIG.TICK_INTERVAL_SEC) {
        this.tickAccumulator -= CONFIG.TICK_INTERVAL_SEC;
        this.processEconomyTick();
      }
    }

    updateBirdsAndClouds(dt) {
      for (const b of this.state.birds) {
        b.flapPhase += dt * b.flapSpeed;
        b.x += b.vx * dt;
        b.y += b.vy * dt + Math.sin(b.flapPhase * 0.25) * 8 * dt;
        if (b.x > CONFIG.WORLD_W + 60) {
          b.x = -60;
          b.y = 120 + Math.random() * (CONFIG.WORLD_H - 240);
        }
      }
      for (const c of this.state.clouds) {
        const wSpeed = this.state.weather?.id === "storm" ? 2.4 : this.state.weather?.id === "cloudy" ? 1.5 : 1.0;
        c.x += c.speed * wSpeed * dt;
        if (c.x > CONFIG.WORLD_W + 220) c.x = -220;
      }

      // Animate falling cartoon raindrops during Rainfall & Storm
      const wId = this.state.weather?.id;
      if (wId === "rain" || wId === "storm") {
        const driftX = wId === "storm" ? -210 : -75;
        const speedMult = wId === "storm" ? 1.45 : 1.0;
        const w = window.innerWidth || 1280;
        const h = window.innerHeight || 720;
        for (const drop of this.state.rainDrops || []) {
          drop.x += driftX * dt;
          drop.y += drop.speed * speedMult * dt;
          if (drop.y > h + 20) {
            drop.y = -20;
            drop.x = Math.random() * (w + 180);
          }
          if (drop.x < -40) drop.x = w + 40;
        }
        if (wId === "storm" && Math.random() < dt * 0.22) {
          this.state.lightningFlash = 0.65;
        }
      }
      if (this.state.lightningFlash > 0) {
        this.state.lightningFlash = Math.max(0, this.state.lightningFlash - dt * 2.2);
      }
    }

    updateFX(dt) {
      const { particles, floatingTexts } = this.state;
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 40 * dt;
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
      }
      for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const ft = floatingTexts[i];
        ft.y -= 24 * dt;
        ft.life -= dt;
        if (ft.life <= 0) floatingTexts.splice(i, 1);
      }
      // Smooth construction & upgrade bounce animations on live buildings
      for (const b of this.state.buildings) {
        if (typeof b.buildAnim === "number" && b.buildAnim < 1) {
          b.buildAnim = Math.min(1, b.buildAnim + dt * 2.8);
        }
        if (typeof b.upgradeAnim === "number" && b.upgradeAnim > 0) {
          b.upgradeAnim = Math.max(0, b.upgradeAnim - dt * 2.6);
        }
      }
      // Smooth demolition squash & fade queue
      const demFX = this.state.demolishingFX || [];
      for (let i = demFX.length - 1; i >= 0; i--) {
        demFX[i].progress += dt * 2.2;
        if (demFX[i].progress >= 1) demFX.splice(i, 1);
      }
    }

    getTimePhase() {
      const p = this.state.dayProgress;
      if (p < 0.2) return "dawn";
      if (p < 0.58) return "day";
      if (p < 0.76) return "dusk";
      return "night";
    }

    updateVillagers(dt) {
      const roadNodes = [WorldGeometry.PLAZA, ...WorldGeometry.ROAD_PATHS.flat()];
      const phase = this.getTimePhase();
      const homes = this.state.buildings.filter((b) => b.id === "cottage" || b.id === "hall");
      const workSites = this.state.buildings.filter((b) => b.id !== "cottage");

      for (let idx = 0; idx < this.state.villagers.length; idx++) {
        const v = this.state.villagers[idx];
        v.phase += dt * 7;
        v.schedule = phase === "night" ? "home" : phase === "dusk" ? "socialize" : phase === "dawn" ? "travel" : "work";

        // Update individual villager mood & occasional visible reaction bubble
        const targetMood = this.state.happiness ?? 90;
        v.mood = (v.mood ?? 90) + (targetMood - (v.mood ?? 90)) * Math.min(1, dt * 1.5);
        if (v.moodTimer > 0) {
          v.moodTimer -= dt;
          if (v.moodTimer <= 0) v.moodIcon = null;
        } else if (Math.random() < dt * 0.12) {
          if (this.state.pollution >= 40) { v.moodIcon = "🌫️"; v.moodTimer = 2.6; }
          else if (this.state.resources.water < 15) { v.moodIcon = "💧"; v.moodTimer = 2.6; }
          else if (this.state.resources.food < 15) { v.moodIcon = "🥐"; v.moodTimer = 2.6; }
          else if (this.state.netEnergy < 0) { v.moodIcon = "⚡"; v.moodTimer = 2.6; }
          else if (v.mood >= 82) { v.moodIcon = Math.random() < 0.5 ? "😊" : "💛"; v.moodTimer = 2.2; }
        }

        const dx = v.targetX - v.x;
        const dy = v.targetY - v.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 10) {
          v.waitTimer -= dt;
          if (v.waitTimer <= 0) {
            v.waitTimer = phase === "socialize" ? 2.4 + Math.random() * 2.0 : phase === "night" ? 3.5 : 1.0 + Math.random() * 2.2;

            if (phase === "night" && homes.length > 0) {
              // Return smoothly home to assigned cottage / hall
              const home = homes[idx % homes.length];
              v.targetX = home.x + (Math.random() - 0.5) * 18;
              v.targetY = home.y + 18 + Math.random() * 10;
            } else if (phase === "dusk") {
              // Gather at Town Plaza & Flower Parks to socialize
              v.targetX = WorldGeometry.PLAZA.x + (Math.random() - 0.5) * 86;
              v.targetY = WorldGeometry.PLAZA.y + (Math.random() - 0.5) * 62;
            } else if (phase === "dawn") {
              // Morning stroll along curved roads toward town workplaces
              const pt = roadNodes[Math.floor(Math.random() * roadNodes.length)];
              v.targetX = pt.x + (Math.random() - 0.5) * 28;
              v.targetY = pt.y + (Math.random() - 0.5) * 22;
            } else if (workSites.length > 0 && Math.random() < 0.72) {
              // Daytime activity visiting farms, recycling, gardens & halls
              const b = workSites[Math.floor(Math.random() * workSites.length)];
              const r = CONFIG.BUILDINGS[b.id].radius + 14;
              const angle = Math.random() * Math.PI;
              v.targetX = b.x + Math.cos(angle) * r;
              v.targetY = b.y + Math.sin(angle) * (r * 0.75);
            } else {
              const pt = roadNodes[Math.floor(Math.random() * roadNodes.length)];
              v.targetX = pt.x + (Math.random() - 0.5) * 32;
              v.targetY = pt.y + (Math.random() - 0.5) * 24;
            }
          }
        } else {
          let vx = (dx / dist) * v.speed;
          let vy = (dy / dist) * v.speed;

          // Smooth collision avoidance against buildings, trees, rocks & other villagers
          for (const b of this.state.buildings) {
            const minD = CONFIG.BUILDINGS[b.id].radius + 10;
            const bx = v.x - b.x;
            const by = v.y - b.y;
            const bd = Math.hypot(bx, by);
            if (bd > 0 && bd < minD) {
              const push = ((minD - bd) / minD) * 90;
              vx += (bx / bd) * push;
              vy += (by / bd) * push;
            }
          }

          for (const p of this.state.props) {
            const minD = p.radius + 6;
            const px = v.x - p.x;
            const py = v.y - p.y;
            const pd = Math.hypot(px, py);
            if (pd > 0 && pd < minD) {
              const push = ((minD - pd) / minD) * 80;
              vx += (px / pd) * push;
              vy += (py / pd) * push;
            }
          }

          for (const other of this.state.villagers) {
            if (other === v) continue;
            const ox = v.x - other.x;
            const oy = v.y - other.y;
            const od = Math.hypot(ox, oy);
            if (od > 0 && od < 18) {
              const push = ((18 - od) / 18) * 55;
              vx += (ox / od) * push;
              vy += (oy / od) * push;
            }
          }

          // Keep villagers out of deep river water unless crossing a wooden bridge
          const nextX = v.x + vx * dt;
          const nextY = v.y + vy * dt;
          if (!WorldGeometry.isOnBridge(nextX, nextY) && WorldGeometry.isNearRiver(nextX, nextY, 4)) {
            const ry = WorldGeometry.riverY(nextX);
            vy += (nextY < ry ? -1 : 1) * 95;
          }

          v.x = Math.max(40, Math.min(CONFIG.WORLD_W - 40, v.x + vx * dt));
          v.y = Math.max(40, Math.min(CONFIG.WORLD_H - 40, v.y + vy * dt));
        }
      }
    }

    cycleWeather() {
      const order = ["sunshine", "cloudy", "rain", "storm"];
      const idx = order.indexOf(this.state.weather?.id || "sunshine");
      const nextId = order[(idx + 1) % order.length];
      this.setWeather(nextId);
    }

    setWeather(weatherId) {
      const def = CONFIG.WEATHER[weatherId] || CONFIG.WEATHER.sunshine;
      this.state.weather = { ...def };
      this.state.weatherDaysLeft = 2;
      this.state.addLog(`${def.icon} Weather shifted to ${def.name} (${def.effectText}).`);
      this.bus.emit("toast", { message: `${def.icon} ${def.name}: ${def.effectText}` });
      this.recalculateStats();
      this.bus.emit("ui:refresh");
    }

    onNewDay() {
      this.state.day++;

      // Automatic weather rotation every 1-2 days
      this.state.weatherDaysLeft = (this.state.weatherDaysLeft || 1) - 1;
      if (this.state.weatherDaysLeft <= 0) {
        const order = ["sunshine", "cloudy", "rain", "storm"];
        const nextId = order[Math.floor(Math.random() * order.length)];
        this.setWeather(nextId);
      }

      if (this.state.activeEvent) {
        this.state.eventDaysLeft--;
        if (this.state.eventDaysLeft <= 0) {
          this.state.addLog(`${this.state.activeEvent.name} ended.`);
          this.state.activeEvent = null;
        }
      } else if (this.state.day >= 2 && Math.random() < 0.45) {
        const ev = CONFIG.EVENTS[Math.floor(Math.random() * CONFIG.EVENTS.length)];
        this.state.activeEvent = ev;
        this.state.eventDaysLeft = ev.durationDays;
        this.state.addLog(`🌤️ ${ev.name}: ${ev.desc}`);
        this.bus.emit("toast", { message: `${ev.name}: ${ev.desc}` });
      }

      if (
        this.state.population < this.state.popCap &&
        this.state.resources.food >= 8 &&
        this.state.resources.water >= 8
      ) {
        this.state.population++;
        this.state.villagers.push(
          this.state.createVillager(WorldGeometry.PLAZA.x, WorldGeometry.PLAZA.y)
        );
        this.state.addLog("🧑‍🌾 A new villager moved into town!");
      }

      this.recalculateStats();
      this.bus.emit("ui:refresh");
    }

    updateFarmers(dt) {
      const agriBuildings = this.state.buildings.filter(
        (b) => CONFIG.BUILDINGS[b.id]?.isAgri || b.id === "nursery"
      );
      if (agriBuildings.length === 0) return;

      for (const f of this.state.farmers || []) {
        f.phase += dt * (f.state === "walk" ? 8 : 5.2);

        if (f.state !== "walk") {
          f.actionTimer -= dt;
          if (f.actionTimer <= 0) {
            // Pick next agricultural plot to tend
            const next = agriBuildings[Math.floor(Math.random() * agriBuildings.length)];
            const def = CONFIG.BUILDINGS[next.id];
            const ang = Math.random() * Math.PI * 1.15 - 0.1;
            f.targetUid = next.uid;
            f.targetX = next.x + Math.cos(ang) * (def.radius * 0.78);
            f.targetY = next.y + Math.sin(ang) * (def.radius * 0.55) + 10;
            f.state = "walk";
          }
          continue;
        }

        const dx = f.targetX - f.x;
        const dy = f.targetY - f.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 8) {
          // Begin working task based on crop growth
          const targetB = agriBuildings.find((b) => b.uid === f.targetUid) || agriBuildings[0];
          if (targetB && (targetB.growth || 0) >= 0.85) {
            f.state = "harvest";
            f.actionTimer = 3.2;
            targetB.growth = 0.22;
            this.state.spawnParticles(targetB.x, targetB.y - 6, CONFIG.PALETTE.pastelButter, 7);
          } else {
            f.state = Math.random() < 0.52 ? "water" : "tend";
            f.actionTimer = 3.4;
          }
          if (targetB) f.facing = targetB.x >= f.x ? 1 : -1;
        } else {
          let vx = (dx / dist) * f.speed;
          let vy = (dy / dist) * f.speed;
          if (Math.abs(vx) > 4) f.facing = vx >= 0 ? 1 : -1;

          // Keep farmers smoothly out of deep river unless crossing a bridge
          const nx = f.x + vx * dt;
          const ny = f.y + vy * dt;
          if (!WorldGeometry.isOnBridge(nx, ny) && WorldGeometry.isNearRiver(nx, ny, 4)) {
            const ry = WorldGeometry.riverY(nx);
            vy += (ny < ry ? -1 : 1) * 95;
          }

          f.x = Math.max(45, Math.min(CONFIG.WORLD_W - 45, f.x + vx * dt));
          f.y = Math.max(45, Math.min(CONFIG.WORLD_H - 45, f.y + vy * dt));
        }
      }
    }

    getCropConditions(b) {
      const evEffect = this.state.activeEvent?.effect || null;
      const isGreenhouse = b.id === "greenhouse";

      // 1. Soil Quality: base river/meadow fertility + nearby Compost Hub / Tree Grove
      let soil = WorldGeometry.getBaseSoilQuality(b.x, b.y);
      for (const other of this.state.buildings) {
        if (other === b) continue;
        const d = Math.hypot(other.x - b.x, other.y - b.y);
        if (other.id === "compost" && d < 220) soil += 0.22;
        if (other.id === "nursery" && d < 200) soil += 0.1;
      }
      if (isGreenhouse) soil = Math.max(1.05, soil);
      soil = Math.min(1.5, Math.max(0.55, soil));

      // 2. Water Availability: global reserve + river proximity + Rain Tower / Irrigation Mill
      let water = this.state.resources.water >= 12 ? 1.0 : Math.max(0.45, this.state.resources.water / 12);
      if (WorldGeometry.isNearRiver(b.x, b.y, 120)) water += 0.2;
      for (const other of this.state.buildings) {
        const d = Math.hypot(other.x - b.x, other.y - b.y);
        if (other.id === "irrigation" && d < 240) water += 0.3;
        else if (other.id === "harvester" && d < 190) water += 0.15;
      }
      if (evEffect === "waterBoost") water += 0.25;
      water = Math.min(1.45, Math.max(0.45, water));

      // 3. Weather Factor (driven by live Sunshine / Clouds / Rain / Storm)
      const wDef = this.state.weather || CONFIG.WEATHER.sunshine;
      let weather = isGreenhouse
        ? (wDef.id === "storm" ? 1.05 : wDef.id === "sunshine" ? 1.3 : 1.1)
        : wDef.farmMult;
      if (evEffect === "solarBoost") weather += 0.1;
      else if (evEffect === "ecoBoost") weather += 0.1;

      // 4. Environmental Conditions: Eco Health, Pollution & nearby Pollinators
      let env = 0.72 + (this.state.ecoScore / 100) * 0.4 - (this.state.pollution / 100) * 0.32;
      let pollinated = false;
      for (const other of this.state.buildings) {
        if (other === b) continue;
        const d = Math.hypot(other.x - b.x, other.y - b.y);
        if ((other.id === "apiary" || other.id === "garden") && d < 220) {
          env += other.id === "apiary" ? 0.25 : 0.12;
          pollinated = true;
        }
      }
      env = Math.min(1.45, Math.max(0.55, env));

      const level = b.level || 1;
      const levelMult = 1.0 + (level - 1) * 0.35;
      const total = Math.max(0.35, soil * water * weather * env * levelMult);

      return { soil, water, weather, env, pollinated, total };
    }

    processEconomyTick() {
      const net = { coins: 0, wood: 0, materials: 0, food: 0, water: 0 };
      const evEffect = this.state.activeEvent?.effect || null;
      const lvlUpkeepScale = 1 + ((this.state.level || 1) - 1) * 0.18;
      const empBoost = 0.8 + (Math.min(100, this.state.employmentPct ?? 100) / 100) * 0.25;

      for (const b of this.state.buildings) {
        const def = CONFIG.BUILDINGS[b.id];
        const econ = CONFIG.ECONOMY[b.id] || { income: 0.5, upkeep: 0.4, jobs: 0 };
        const lvl = b.level || 1;
        let mult = this.getBuildingMultiplier(b, evEffect);

        if (def.isAgri) {
          const cond = this.getCropConditions(b);
          mult = cond.total;
          b.growth = Math.min(1, (b.growth || 0.3) + 0.045 * Math.min(1.5, cond.total));
        }

        // Employment subtly boosts output when jobs are filled
        const effectiveMult = mult * empBoost;
        for (const [res, amt] of Object.entries(def.produces)) {
          net[res] = (net[res] || 0) + amt * 0.2 * effectiveMult;
        }
        for (const [res, amt] of Object.entries(def.consumes || {})) {
          net[res] = (net[res] || 0) - amt * 0.2;
        }

        // Revenue vs. maintenance expenses (scaled slightly higher on Levels 2 & 3)
        const bIncome = econ.income * (1 + (lvl - 1) * 0.3) * 0.3;
        const bUpkeep = econ.upkeep * lvlUpkeepScale * 0.3;
        net.coins += (bIncome - bUpkeep);
      }

      const popUse = this.state.population * 0.06;
      net.food -= popUse;
      net.water -= popUse;
      // Community stewardship tax from happy villagers
      net.coins += this.state.population * 0.08 * ((this.state.happiness ?? 85) / 100);

      this.state.flows = net;
      this.state.resources.coins = Math.max(0, (this.state.resources.coins ?? 120) + net.coins);
      this.state.resources.wood = Math.max(0, this.state.resources.wood + net.wood);
      this.state.resources.materials = Math.max(0, this.state.resources.materials + net.materials);
      this.state.resources.food = Math.max(0, this.state.resources.food + net.food);
      this.state.resources.water = Math.max(0, this.state.resources.water + net.water);

      this.recalculateStats();
      this.bus.emit("ui:refresh");
    }

    claimEcoGrant() {
      const s = this.state;
      s.resources.coins = (s.resources.coins ?? 0) + 40;
      s.resources.wood += 12;
      s.resources.materials += 12;
      s.addLog("💚 Received Eco Recovery Grant (+40🪙 +12🪵 +12🪨).");
      this.bus.emit("toast", { message: "Eco Recovery Grant claimed! (+40🪙 +12🪵 +12🪨)" });
      this.notifyVillagers("💚", 2.4);
      this.recalculateStats();
      this.bus.emit("ui:refresh");
    }

    getBuildingMultiplier(b, evEffect) {
      const level = b.level || 1;
      let mult = 1.0 + (level - 1) * 0.35;
      const wDef = this.state.weather || CONFIG.WEATHER.sunshine;
      const timePhase = this.getTimePhase();
      const nearRiver = WorldGeometry.isNearRiver(b.x, b.y, 95);

      if (b.id === "farm" || b.id === "plantation" || b.id === "garden") {
        if (nearRiver) mult += 0.35;
        mult *= wDef.farmMult;
        if (timePhase === "night") mult *= 0.35;
        else if (timePhase === "dusk") mult *= 0.85;
        if (evEffect === "waterBoost") mult += 0.25;
      } else if (b.id === "greenhouse") {
        mult *= timePhase === "night" ? 0.75 : 1.05;
      } else if (b.id === "harvester" || b.id === "irrigation") {
        if (nearRiver) mult += 0.45;
        mult *= wDef.waterMult;
        if (evEffect === "waterBoost") mult += 0.25;
      } else if (b.id === "solar") {
        // Solar Panels pause at night and peak during Sunlit Day
        if (timePhase === "night") return 0;
        if (timePhase === "dusk") mult *= 0.35;
        else if (timePhase === "day") mult *= 1.15;
        mult *= wDef.solarMult;
        if (evEffect === "solarBoost") mult += 0.25;
      } else if (b.id === "wind") {
        mult *= wDef.windMult;
        if (evEffect === "windBoost") mult += 0.25;
      }
      return Math.max(0.2, mult);
    }

    getUpgradeCost(b) {
      const def = CONFIG.BUILDINGS[b.id];
      const level = b.level || 1;
      const cost = {};
      for (const [res, amt] of Object.entries(def.cost)) {
        cost[res] = Math.max(4, Math.round(amt * 0.7 * level));
      }
      return cost;
    }

    upgradeBuilding(b) {
      const level = b.level || 1;
      if (level >= 3) {
        this.bus.emit("toast", { message: "Already at maximum Eco Level!", warn: true });
        return false;
      }
      const cost = this.getUpgradeCost(b);
      if (!this.state.canAfford(cost)) {
        this.bus.emit("toast", { message: "Not enough Wood or Stone to upgrade.", warn: true });
        return false;
      }

      this.state.spend(cost);
      b.level = level + 1;
      b.upgradeAnim = 1.0;
      const def = CONFIG.BUILDINGS[b.id];

      this.state.spawnParticles(b.x, b.y - 12, CONFIG.PALETTE.pastelButter, 14);
      this.state.addFloatingText(b.x, b.y - 38, `Upgraded Lv.${b.level}! ✨`, "#468a54");
      this.state.addLog(`✨ Upgraded ${def.name} to Lv.${b.level} (+Eco Harmony)!`);
      this.state.upgradedCount = (this.state.upgradedCount || 0) + 1;
      this.notifyVillagers("✨", 2.4);
      this.recalculateStats();
      this.bus.emit("ui:refresh");
      return true;
    }

    notifyVillagers(icon, duration = 2.2) {
      for (const v of this.state.villagers || []) {
        v.moodIcon = icon;
        v.moodTimer = duration;
      }
    }

    recalculateStats() {
      let popCap = 3; // Base town plaza capacity for initial villagers
      let jobsTotal = 0;
      let energyNet = 0;
      let buildingEco = 0;
      let pollutionScore = 10 + this.state.population * 1.4;
      let villageWaste = Math.max(2, this.state.population * 1.3);
      let wasteCapacity = 0;
      let bioBuildingBonus = 0;
      let urbanCount = 0;
      const evEffect = this.state.activeEvent?.effect || null;

      for (const b of this.state.buildings) {
        const def = CONFIG.BUILDINGS[b.id];
        const econ = CONFIG.ECONOMY[b.id] || { jobs: 0 };
        const level = b.level || 1;
        popCap += def.popCap;
        jobsTotal += econ.jobs;
        if (def.energyUse < 0) {
          energyNet += Math.abs(def.energyUse) * this.getBuildingMultiplier(b, evEffect);
        } else {
          // Cozy evening & night lighting increases household energy demand slightly
          const nightExtra = (this.getTimePhase() === "night" && (b.id === "cottage" || b.id === "hall")) ? 1 : 0;
          energyNet -= (def.energyUse + nightExtra);
        }
        buildingEco += def.ecoImpact + (level - 1) * 2;
        const pDelta = def.pollutionDelta || 0;
        pollutionScore += pDelta < 0 ? pDelta * (1 + (level - 1) * 0.3) : pDelta;

        // Track waste generation & recycling capacity
        if (b.id === "cottage") { villageWaste += 2.2; urbanCount += 1; }
        else if (b.id === "hall") { villageWaste += 1.8; urbanCount += 0.5; }
        else if (b.id === "farm" || b.id === "plantation") villageWaste += 1.0;

        if (def.isWaste && def.wasteCapacity) {
          wasteCapacity += def.wasteCapacity * (1 + (level - 1) * 0.45);
          bioBuildingBonus += 2 + (level - 1);
        }

        // Biodiversity contribution per building type
        if (b.id === "garden" || b.id === "apiary" || b.id === "nursery") {
          bioBuildingBonus += 6 + (level - 1) * 2;
        } else if (b.id === "plantation" || b.id === "greenhouse") {
          bioBuildingBonus += 4 + (level - 1);
        } else if (b.id === "cottage") {
          bioBuildingBonus -= 2.5;
        }
      }

      const treeCount = this.state.props.filter((p) => p.type === "tree").length;
      let replantedTrees = 0;
      for (const b of this.state.buildings) {
        const lvl = b.level || 1;
        if (b.id === "nursery") replantedTrees += 6 * lvl;
        else if (b.id === "plantation") replantedTrees += 3 * lvl;
      }
      const effectiveTrees = treeCount + replantedTrees;
      const baseTrees = Math.max(20, this.state.initialTreeCount || treeCount || 40);
      const treesRemoved = Math.max(0, baseTrees - effectiveTrees);
      const deforestationPct = Math.min(100, Math.round((treesRemoved / baseTrees) * 100));

      // Excessive construction penalty when built-up footprint outpaces greenery
      const greenSupports = treeCount * 0.15 + this.state.buildings.filter(
        (b) => ["garden", "nursery", "plantation", "apiary"].includes(b.id)
      ).length * 1.4;
      const overbuilding = Math.max(0, Math.round((this.state.buildings.length - (12 + greenSupports)) * 2.5));

      this.state.popCap = popCap;
      this.state.jobsTotal = jobsTotal;
      this.state.jobsFilled = Math.min(this.state.population, jobsTotal);
      this.state.employmentPct = jobsTotal > 0 ? Math.min(100, Math.round((this.state.jobsFilled / jobsTotal) * 100)) : 100;
      this.state.netEnergy = Math.round(energyNet);
      this.state.villageWaste = Math.round(villageWaste);
      this.state.wasteCapacity = Math.round(wasteCapacity);
      this.state.deforestation = deforestationPct;
      this.state.overbuilding = overbuilding;

      // Unprocessed waste, deforestation & excessive construction increase pollution
      const wasteDeficit = Math.max(0, villageWaste - wasteCapacity);
      const wasteSurplusBonus = wasteCapacity >= villageWaste ? Math.min(10, (wasteCapacity - villageWaste) * 0.6) : 0;
      pollutionScore += wasteDeficit * 2.4 + treesRemoved * 0.6 + overbuilding * 0.8 + urbanCount * 0.4;

      // Energy deficit increases pollution; trees & eco buildings lower it
      if (this.state.netEnergy < 0) {
        pollutionScore += Math.abs(this.state.netEnergy) * 4;
      }
      pollutionScore -= Math.min(18, treeCount * 0.22);
      // Rain & storms gently wash away airborne pollution
      pollutionScore += (this.state.weather?.pollDelta || 0);
      this.state.pollution = Math.max(0, Math.min(100, Math.round(pollutionScore)));

      // Interconnected Biodiversity Score (0-100%)
      const eventBioBonus = evEffect === "ecoBoost" ? 8 : 0;
      const rawBio = 76
        + Math.min(18, treeCount * 0.28)
        + bioBuildingBonus
        + eventBioBonus
        - deforestationPct * 0.55
        - this.state.pollution * 0.4
        - overbuilding * 0.6;
      this.state.biodiversity = Math.max(0, Math.min(100, Math.round(rawBio)));

      // Resource consumption stress (low food/water pulls down Environmental Health)
      const resourceStress =
        (this.state.resources.water < 10 ? 8 : 0) +
        (this.state.resources.food < 10 ? 8 : 0) +
        (this.state.netEnergy < 0 ? 6 : 0);

      // Final Environmental Health combining ecosystem pillars
      const baseEco = 52
        + this.state.biodiversity * 0.28
        + Math.min(24, buildingEco * 0.62)
        + wasteSurplusBonus;
      const penalty = this.state.pollution * 0.42 + overbuilding * 0.35 + resourceStress;
      const eventBonus = evEffect === "ecoBoost" ? 5 : 0;
      this.state.ecoScore = Math.max(0, Math.min(100, Math.round(baseEco - penalty + eventBonus)));

      // Community Happiness & Satisfaction driven by Env. Health, facilities & challenges
      const greenParks = this.state.buildings.filter((b) => ["garden", "hall", "nursery", "plantation"].includes(b.id)).length;
      const facilityDeficit =
        (this.state.resources.food < 15 ? 12 : 0) +
        (this.state.resources.water < 15 ? 12 : 0) +
        (this.state.netEnergy < 0 ? 10 : 0) +
        (this.state.villageWaste > this.state.wasteCapacity ? 10 : 0);
      const rawHappy = 58
        + this.state.ecoScore * 0.34
        + Math.min(12, greenParks * 2.5)
        - this.state.pollution * 0.32
        - facilityDeficit;
      this.state.happiness = Math.max(10, Math.min(100, Math.round(rawHappy)));

      this.evaluateChallenges();
      this.checkLevel1Goals();
    }

    checkLevel1Goals() {
      const s = this.state;
      const legacyLeft = s.buildings.filter((b) => b.id === "legacy").length;
      const sustainableCount = s.buildings.filter((b) =>
        ["solar", "wind", "recycling", "biogas", "wastehub", "garden", "nursery"].includes(b.id)
      ).length;
      const upgradedTotal = s.buildings.filter((b) => (b.level || 1) >= 2).length;

      if (s.level === 1 && !s.level1Done) {
        if (
          (s.gatheredCount || 0) >= 1 &&
          (s.builtCount || 0) >= 1 &&
          (s.upgradedCount || 0) >= 1 &&
          (s.demolishedCount || 0) >= 1 &&
          s.ecoScore >= 75 &&
          s.pollution <= 25
        ) {
          s.level1Done = true;
          this.advanceToLevel(2);
        }
      } else if (s.level === 2 && !s.level2Done) {
        if (
          legacyLeft === 0 &&
          sustainableCount >= 5 &&
          s.ecoScore >= 80 &&
          (s.happiness ?? 0) >= 80 &&
          s.pollution <= 20 &&
          s.wasteCapacity >= s.villageWaste
        ) {
          s.level2Done = true;
          this.advanceToLevel(3);
        }
      } else if (s.level === 3 && !s.level3Done) {
        const allMet =
          legacyLeft === 0 &&
          upgradedTotal >= 3 &&
          s.ecoScore >= 88 &&
          (s.biodiversity ?? 0) >= 85 &&
          (s.happiness ?? 0) >= 85 &&
          s.pollution <= 12;

        if (allMet) {
          // Hold targets for 1 full in-game day (~30s at 1x) to achieve Victory
          const step = CONFIG.TICK_INTERVAL_SEC / CONFIG.DAY_DURATION_SEC;
          s.level3HoldProgress = Math.min(1, (s.level3HoldProgress || 0) + step);
          if (s.level3HoldProgress >= 1) {
            s.level3Done = true;
            s.addLog("🏆 VICTORY! You sustained a thriving Verdant Utopia!");
            this.notifyVillagers("🏆", 4.5);
            this.bus.emit("level:unlocked", 4); // 4 = Grand Victory
          }
        } else {
          s.level3HoldProgress = Math.max(0, (s.level3HoldProgress || 0) - 0.02);
        }
      }
    }

    advanceToLevel(nextLvl) {
      const s = this.state;
      s.level = nextLvl;

      if (nextLvl === 2) {
        // Scarcer reward, limited construction space + 2 unsuitable legacy buildings
        s.resources.wood += 20;
        s.resources.materials += 20;
        s.resources.food += 15;
        s.resources.water += 15;

        const spots = [
          { x: 1095, y: 830 },
          { x: 1470, y: 865 }
        ];
        for (const sp of spots) {
          s.buildings.push({
            uid: `bld_${s.nextBuildingId++}`,
            id: "legacy",
            x: sp.x,
            y: sp.y,
            builtDay: s.day,
            level: 1,
            buildAnim: 0,
            upgradeAnim: 0,
            phase: Math.random() * Math.PI * 2
          });
        }
        // Add extra mossy boulders to tighten building space
        for (let i = 0; i < 6; i++) {
          const rx = 560 + i * 210;
          const ry = 320 + (i % 2) * 80;
          if (!WorldGeometry.isNearRoad(rx, ry, 42) && !WorldGeometry.isNearRiver(rx, ry, 45)) {
            s.props.push({ uid: `prop_l2_${i}`, type: "rock", x: rx, y: ry, radius: 26, scale: 1.15, seed: i });
          }
        }
        s.addLog("🚀 Level 2 Unlocked! Replace the 2 Old Smokestacks with clean energy!");
      } else if (nextLvl === 3) {
        // Complex pollution, scarce resources & final sanctuary targets
        s.resources.wood = Math.max(25, Math.floor(s.resources.wood * 0.75) + 12);
        s.resources.materials = Math.max(25, Math.floor(s.resources.materials * 0.75) + 12);

        const spots = [
          { x: 760, y: 525 },
          { x: 1685, y: 635 },
          { x: 1210, y: 1245 }
        ];
        for (const sp of spots) {
          s.buildings.push({
            uid: `bld_${s.nextBuildingId++}`,
            id: "legacy",
            x: sp.x,
            y: sp.y,
            builtDay: s.day,
            level: 1,
            buildAnim: 0,
            upgradeAnim: 0,
            phase: Math.random() * Math.PI * 2
          });
        }
        s.addLog("🏆 Level 3 Unlocked! Final Sanctuary Challenge — clear all 3 smokestacks!");
      }

      this.notifyVillagers("🎉", 3.5);
      this.bus.emit("level:unlocked", nextLvl);
    }

    evaluateChallenges() {
      const s = this.state;
      const waterFlow = s.flows?.water ?? 0;
      const prevIds = new Set((s.activeChallenges || []).map((c) => c.id));
      const next = [];

      const specs = [
        {
          id: "pollution",
          title: "🌫️ Air Pollution Crisis",
          active: s.pollution >= 40 || (prevIds.has("pollution") && s.pollution > 25),
          consequence: "Slows crops & reduces Env. Health",
          fix: "Build/Upgrade Recycling, Compost or Parks",
          progress: Math.max(0, Math.min(100, Math.round(((60 - s.pollution) / 35) * 100)))
        },
        {
          id: "water",
          title: "💧 Water Shortage",
          active: s.resources.water < 15 || waterFlow < -0.15 || (prevIds.has("water") && s.resources.water < 30),
          consequence: "Crops dry out & stresses villagers",
          fix: "Build/Upgrade Rain Tower or Irrigation Mill",
          progress: Math.max(0, Math.min(100, Math.round((s.resources.water / 30) * 100)))
        },
        {
          id: "waste",
          title: "🗑️ Excessive Waste",
          active: s.villageWaste > s.wasteCapacity,
          consequence: "Piles up pollution & lowers Health",
          fix: "Add Recycling Center, Biogas or clear cottages",
          progress: Math.max(0, Math.min(100, Math.round((s.wasteCapacity / Math.max(1, s.villageWaste)) * 100)))
        },
        {
          id: "deforestation",
          title: "🪓 Deforestation",
          active: s.deforestation >= 25 || (prevIds.has("deforestation") && s.deforestation > 12),
          consequence: "Carbon rises & wildlife retreats",
          fix: "Build/Upgrade Tree Groves or Plantations",
          progress: Math.max(0, Math.min(100, Math.round(((45 - s.deforestation) / 33) * 100)))
        },
        {
          id: "biodiversity",
          title: "🦋 Declining Biodiversity",
          active: s.biodiversity < 65 || (prevIds.has("biodiversity") && s.biodiversity < 75),
          consequence: "Weaker pollination & lower Env. Health",
          fix: "Build Honey Apiaries, Flower Parks or Groves",
          progress: Math.max(0, Math.min(100, Math.round(((s.biodiversity - 35) / 40) * 100)))
        }
      ];

      for (const spec of specs) {
        if (spec.active) {
          next.push(spec);
          if (!prevIds.has(spec.id)) {
            s.addLog(`🚨 New Challenge: ${spec.title} — ${spec.fix}`);
          }
        } else if (prevIds.has(spec.id)) {
          // Reward player for resolving an environmental challenge!
          s.resources.wood += 8;
          s.resources.materials += 8;
          s.addLog(`✅ Resolved ${spec.title}! (+8🪵 +8🪨 Harmony Bonus)`);
          this.bus.emit("toast", { message: `Recovered from ${spec.title}! (+8🪵 +8🪨)` });
        }
      }

      s.activeChallenges = next;
    }

    canPlaceBuilding(x, y, buildingId, ignoreUid = null, skipCost = false) {
      const def = CONFIG.BUILDINGS[buildingId];
      if (!def) return { ok: false, reason: "Invalid building." };
      if (x < 60 || x > CONFIG.WORLD_W - 60 || y < 60 || y > CONFIG.WORLD_H - 60) {
        return { ok: false, reason: "Stay inside the meadow valley." };
      }
      if (WorldGeometry.isNearRiver(x, y, def.radius * 0.6)) {
        return { ok: false, reason: "Too close to the flowing river." };
      }
      if (WorldGeometry.isNearRoad(x, y, def.radius * 0.65)) {
        return { ok: false, reason: "Keep curved town roads & plaza clear." };
      }
      for (const b of this.state.buildings) {
        if (ignoreUid && b.uid === ignoreUid) continue;
        const otherDef = CONFIG.BUILDINGS[b.id];
        if (Math.hypot(b.x - x, b.y - y) < def.radius + otherDef.radius + 8) {
          return { ok: false, reason: "Overlaps another building." };
        }
      }
      for (const p of this.state.props) {
        if (Math.hypot(p.x - x, p.y - y) < def.radius + p.radius * 0.7) {
          return { ok: false, reason: "Clear trees or rocks first." };
        }
      }
      if (!skipCost && !this.state.canAfford(def.cost)) {
        return { ok: false, reason: "Not enough Wood or Stone." };
      }
      return { ok: true };
    }

    placeBuilding(x, y, buildingId) {
      const check = this.canPlaceBuilding(x, y, buildingId);
      if (!check.ok) {
        this.bus.emit("toast", { message: check.reason, warn: true });
        return false;
      }

      const def = CONFIG.BUILDINGS[buildingId];
      this.state.spend(def.cost);
      this.state.buildings.push({
        uid: `bld_${this.state.nextBuildingId++}`,
        id: buildingId,
        x,
        y,
        builtDay: this.state.day,
        level: 1,
        growth: 0.25,
        buildAnim: 0,
        upgradeAnim: 0,
        phase: Math.random() * Math.PI * 2
      });

      this.state.spawnParticles(x, y + 6, "#e6d8be", 10);
      this.state.spawnParticles(x, y - 6, CONFIG.PALETTE.pastelMint, 12);
      this.state.addFloatingText(x, y - 34, `Built ${def.name}!`, "#3f7d47");
      this.state.addLog(`🏗️ Constructed ${def.name}.`);
      this.state.builtCount = (this.state.builtCount || 0) + 1;
      this.notifyVillagers(def.isWaste || def.id === "garden" ? "🌿" : "😊", 2.0);
      this.recalculateStats();
      this.bus.emit("ui:refresh");
      return true;
    }

    relocateBuilding(b, x, y) {
      const moveFee = { wood: 2, materials: 2 };
      const check = this.canPlaceBuilding(x, y, b.id, b.uid, true);
      if (!check.ok) {
        this.bus.emit("toast", { message: check.reason, warn: true });
        return false;
      }
      if (!this.state.canAfford(moveFee)) {
        this.bus.emit("toast", { message: "Relocating costs 2 Wood & 2 Stone.", warn: true });
        return false;
      }

      this.state.spend(moveFee);
      const oldX = b.x;
      const oldY = b.y;
      b.x = x;
      b.y = y;
      b.buildAnim = 0;

      const def = CONFIG.BUILDINGS[b.id];
      this.state.spawnParticles(oldX, oldY, "#e6d8be", 10);
      this.state.spawnParticles(x, y, CONFIG.PALETTE.pastelButter, 12);
      this.state.addFloatingText(x, y - 34, `Moved ${def.name}`, "#468a54");
      this.state.addLog(`🚚 Relocated ${def.name}.`);
      this.recalculateStats();
      this.bus.emit("ui:refresh");
      return true;
    }

    findEntityAt(x, y) {
      for (let i = this.state.buildings.length - 1; i >= 0; i--) {
        const b = this.state.buildings[i];
        const r = CONFIG.BUILDINGS[b.id].radius;
        if (Math.hypot(b.x - x, b.y - y) <= r) return { kind: "building", entity: b };
      }
      for (let i = this.state.props.length - 1; i >= 0; i--) {
        const p = this.state.props[i];
        if (Math.hypot(p.x - x, p.y - y) <= p.radius + 4) return { kind: "prop", entity: p };
      }
      return null;
    }

    gatherAt(x, y) {
      const hit = this.findEntityAt(x, y);
      if (!hit || hit.kind !== "prop") {
        this.bus.emit("toast", { message: "Click a tree or mossy rock to gather.", warn: true });
        return false;
      }

      const prop = hit.entity;
      const idx = this.state.props.indexOf(prop);
      if (idx !== -1) this.state.props.splice(idx, 1);

      const res = prop.type === "tree" ? "wood" : "materials";
      const amt = prop.type === "tree" ? 14 : 12;
      this.state.resources[res] += amt;
      this.state.resources.coins = (this.state.resources.coins ?? 0) + 5;

      this.state.spawnParticles(prop.x, prop.y, CONFIG.PALETTE.pastelButter, 12);
      this.state.addFloatingText(prop.x, prop.y - 24, `+${amt} ${res} +5🪙`, "#8f6218");
      this.state.gatheredCount = (this.state.gatheredCount || 0) + 1;
      this.recalculateStats();
      this.bus.emit("ui:refresh");
      return true;
    }

    demolishAt(x, y) {
      const hit = this.findEntityAt(x, y);
      if (!hit || hit.kind !== "building") {
        this.bus.emit("toast", { message: "Click a building to demolish it.", warn: true });
        return false;
      }

      const b = hit.entity;
      const def = CONFIG.BUILDINGS[b.id];
      const level = b.level || 1;
      const refundParts = [];
      for (const [res, amt] of Object.entries(def.cost)) {
        const refund = Math.floor(amt * (0.6 + (level - 1) * 0.3));
        this.state.resources[res] += refund;
        refundParts.push(`+${refund}${res === "wood" ? "🪵" : "🪨"}`);
      }
      this.state.resources.coins = (this.state.resources.coins ?? 0) + 8 * level;
      refundParts.push(`+${8 * level}🪙`);

      if (!this.state.demolishingFX) this.state.demolishingFX = [];
      this.state.demolishingFX.push({ building: { ...b }, progress: 0 });

      const idx = this.state.buildings.indexOf(b);
      if (idx !== -1) this.state.buildings.splice(idx, 1);

      this.state.spawnParticles(b.x, b.y, "#e6d8be", 14);
      this.state.spawnParticles(b.x, b.y - 8, CONFIG.PALETTE.pastelPink, 10);
      this.state.addFloatingText(b.x, b.y - 28, `Demolished (${refundParts.join(" ")})`, "#b3554b");
      this.state.addLog(`🧹 Demolished ${def.name} (${refundParts.join(" ")} refunded).`);
      this.state.demolishedCount = (this.state.demolishedCount || 0) + 1;

      this.recalculateStats();
      if (this.state.population > this.state.popCap) {
        this.state.population = this.state.popCap;
        this.state.villagers.length = this.state.population;
      }
      this.bus.emit("ui:refresh");
      return true;
    }
  }

  /* ------------------------------------------------------------------------
     7. CartoonArt — Rounded, Charming Soft-Cartoon Vector Artwork
     ------------------------------------------------------------------------ */
  const CartoonArt = {
    drawRoundedRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    },

    drawTree(ctx, p, time) {
      const sway = Math.sin(time * 1.6 + p.seed) * 2.2;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(p.scale, p.scale);

      // Gentle oval shadow
      ctx.fillStyle = CONFIG.PALETTE.shadow;
      ctx.beginPath();
      ctx.ellipse(2, 10, 20, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Plump rounded trunk
      ctx.fillStyle = "#9e7251";
      ctx.strokeStyle = CONFIG.PALETTE.outline;
      ctx.lineWidth = 2;
      this.drawRoundedRect(ctx, -4.5, -6, 9, 17, 4);
      ctx.fill();
      ctx.stroke();

      // Adorable overlapping cartoon canopy puffs
      const palettes = [
        ["#68b86a", "#8ad67a"],
        ["#5aa869", "#7bc97a"],
        ["#76c269", "#a3e07e"]
      ];
      const [darkCol, lightCol] = palettes[p.tint];

      const puffs = [
        { dx: -11, dy: -13, r: 13 },
        { dx: 11, dy: -12, r: 12 },
        { dx: 0, dy: -22, r: 15 }
      ];

      ctx.fillStyle = darkCol;
      for (const pf of puffs) {
        ctx.beginPath();
        ctx.arc(pf.dx + sway, pf.dy, pf.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Soft top highlight
      ctx.fillStyle = lightCol;
      ctx.beginPath();
      ctx.arc(-2 + sway, -24, 9.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    },

    drawRock(ctx, p) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(p.scale, p.scale);

      ctx.fillStyle = CONFIG.PALETTE.shadow;
      ctx.beginPath();
      ctx.ellipse(2, 8, 20, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = CONFIG.PALETTE.outline;
      ctx.lineWidth = 2;
      ctx.fillStyle = "#b8b3a8";
      ctx.beginPath();
      ctx.ellipse(-4, 0, 14, 10, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#d1ccc0";
      ctx.beginPath();
      ctx.ellipse(8, 3, 10, 7.5, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cute moss cap
      ctx.fillStyle = "#85cc6e";
      ctx.beginPath();
      ctx.ellipse(-6, -6, 7, 3.5, -0.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    },

    drawBuilding(ctx, b, time) {
      ctx.save();
      ctx.translate(b.x, b.y);

      // Smooth bouncy cartoon construction & upgrade scale
      let sx = 1;
      let sy = 1;
      if (typeof b.buildAnim === "number" && b.buildAnim < 1) {
        const t = b.buildAnim;
        const overshoot = 1 + Math.sin(t * Math.PI) * 0.16;
        const ease = 1 - Math.pow(1 - t, 3);
        sx = (0.2 + ease * 0.8) * overshoot;
        sy = (0.15 + ease * 0.85) * overshoot;
      } else if (typeof b.upgradeAnim === "number" && b.upgradeAnim > 0) {
        const pulse = Math.sin(b.upgradeAnim * Math.PI) * 0.18;
        sx = 1 + pulse;
        sy = 1 + pulse * 1.15;
      }
      ctx.scale(sx, sy);

      const r = CONFIG.BUILDINGS[b.id].radius;
      ctx.fillStyle = CONFIG.PALETTE.shadow;
      ctx.beginPath();
      ctx.ellipse(2, 12, r * 0.9, r * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();

      switch (b.id) {
        case "cottage": this.drawCottage(ctx, time, b.phase); break;
        case "farm": this.drawFarm(ctx, b.growth); break;
        case "plantation": this.drawPlantation(ctx, time, b.growth); break;
        case "garden": this.drawGarden(ctx, time); break;
        case "greenhouse": this.drawGreenhouse(ctx, time); break;
        case "apiary": this.drawApiary(ctx, time, b.phase); break;
        case "irrigation": this.drawIrrigation(ctx, time); break;
        case "harvester": this.drawHarvester(ctx, time); break;
        case "solar": this.drawSolar(ctx); break;
        case "wind": this.drawWind(ctx, time, b.phase); break;
        case "nursery": this.drawNursery(ctx, time); break;
        case "compost": this.drawCompost(ctx, time); break;
        case "recycling": this.drawRecycling(ctx, time); break;
        case "biogas": this.drawBiogas(ctx, time); break;
        case "wastehub": this.drawWasteHub(ctx, time); break;
        case "legacy": this.drawLegacy(ctx, time, b.phase); break;
        case "hall": this.drawHall(ctx, time); break;
      }

      if ((b.level || 1) > 1) {
        ctx.fillStyle = "rgba(255, 250, 238, 0.92)";
        ctx.strokeStyle = CONFIG.PALETTE.outline;
        ctx.lineWidth = 1.5;
        this.drawRoundedRect(ctx, -14, -34, 28, 14, 7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#c9892b";
        ctx.font = "bold 9px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`★Lv.${b.level}`, 0, -27);
      }

      ctx.restore();
    },

    drawCottage(ctx, time, phase) {
      ctx.strokeStyle = CONFIG.PALETTE.outline;
      ctx.lineWidth = 2;

      // Plump rounded cream walls
      ctx.fillStyle = "#fff4dc";
      this.drawRoundedRect(ctx, -22, -10, 44, 24, 9);
      ctx.fill();
      ctx.stroke();

      // Cozy pastel coral-terracotta roof
      ctx.fillStyle = "#f09c8d";
      ctx.beginPath();
      ctx.moveTo(-27, -6);
      ctx.quadraticCurveTo(0, -34, 27, -6);
      ctx.quadraticCurveTo(0, -2, -27, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Chimney & curling smoke
      ctx.fillStyle = "#d99e82";
      this.drawRoundedRect(ctx, 10, -26, 7, 13, 3);
      ctx.fill();
      ctx.stroke();

      const puff = (time * 0.7 + phase) % 1;
      ctx.fillStyle = `rgba(255, 250, 240, ${(0.65 * (1 - puff)).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(13.5 + Math.sin(time * 2 + phase) * 3, -30 - puff * 16, 3 + puff * 3, 0, Math.PI * 2);
      ctx.fill();

      // Arched door & round glowing window
      ctx.fillStyle = "#9c6d4c";
      this.drawRoundedRect(ctx, -5, 1, 10, 13, 4);
      ctx.fill();

      ctx.fillStyle = "#fae084";
      ctx.beginPath();
      ctx.arc(-13, 2, 4, 0, Math.PI * 2);
      ctx.arc(13, 2, 4, 0, Math.PI * 2);
      ctx.fill();
    },

    drawFarm(ctx, growth = 0.65) {
      ctx.strokeStyle = CONFIG.PALETTE.outline;
      ctx.lineWidth = 2;

      // Soft rounded earth patch
      ctx.fillStyle = "#b58b63";
      this.drawRoundedRect(ctx, -30, -14, 60, 28, 12);
      ctx.fill();
      ctx.stroke();

      // Crops visually grow & ripen based on live growth (0..1)
      const g = Math.max(0.25, Math.min(1, growth));
      for (let row = -6; row <= 6; row += 6) {
        for (let cx = -20; cx <= 20; cx += 10) {
          ctx.fillStyle = g > 0.8 && row === 0 ? "#fae084" : g > 0.55 ? "#76c96b" : "#a3de7e";
          ctx.beginPath();
          ctx.arc(cx, row, 2.2 + g * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Cute tiny barn corner
      ctx.fillStyle = "#f29d8f";
      this.drawRoundedRect(ctx, -26, -24, 18, 14, 4);
      ctx.fill();
      ctx.stroke();
    },

    drawPlantation(ctx, time, growth = 0.7) {
      ctx.strokeStyle = CONFIG.PALETTE.outline;
      ctx.lineWidth = 2;

      // Soft lush orchard meadow bed
      ctx.fillStyle = "#95d477";
      ctx.beginPath();
      ctx.ellipse(0, 2, 34, 21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 3 adorable fruit trees with swaying canopies & pastel apples/oranges
      const orchardTrees = [
        { x: -16, y: -4, fruit: "#f08a7e" },
        { x: 16, y: -3, fruit: "#f7c95c" },
        { x: 0, y: 8, fruit: "#f08a7e" }
      ];
      for (const t of orchardTrees) {
        const sway = Math.sin(time * 1.5 + t.x) * 1.5;
        ctx.fillStyle = "#9e7251";
        this.drawRoundedRect(ctx, t.x - 3, t.y - 4, 6, 10, 3);
        ctx.fill();
        ctx.fillStyle = "#62b568";
        ctx.beginPath();
        ctx.arc(t.x + sway, t.y - 10, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Visible ripening fruits
        if (growth > 0.35) {
          ctx.fillStyle = t.fruit;
          ctx.beginPath();
          ctx.arc(t.x - 4 + sway, t.y - 12, 2.3, 0, Math.PI * 2);
          ctx.arc(t.x + 4 + sway, t.y - 9, 2.2, 0, Math.PI * 2);
          if (growth > 0.7) {
            ctx.arc(t.x + sway, t.y - 15, 2.1, 0, Math.PI * 2);
          }
          ctx.fill();
        }
      }
    },

    drawGreenhouse(ctx, time) {
      ctx.strokeStyle = CONFIG.PALETTE.outline;
      ctx.lineWidth = 2;

      // Cozy timber planter base
      ctx.fillStyle = "#d9b894";
      this.drawRoundedRect(ctx, -26, -4, 52, 18, 7);
      ctx.fill();
      ctx.stroke();

      // Inner lush plants visible through glass
      ctx.fillStyle = "#70c472";
      ctx.beginPath();
      ctx.arc(-11, -2, 7, Math.PI, 0);
      ctx.arc(0, -4, 8, Math.PI, 0);
      ctx.arc(11, -2, 7, Math.PI, 0);
      ctx.fill();

      // Rounded sky-glass dome
      ctx.fillStyle = "rgba(182, 236, 245, 0.7)";
      ctx.beginPath();
      ctx.moveTo(-26, -2);
      ctx.quadraticCurveTo(0, -34, 26, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cute wooden ribs & sunlit shimmer
      ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, -2);
      ctx.quadraticCurveTo(-5, -18, 0, -21);
      ctx.stroke();

      const glint = 0.4 + 0.3 * Math.sin(time * 2.2);
      ctx.fillStyle = `rgba(255, 255, 255, ${glint.toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(-9, -15, 4, 2, -0.6, 0, Math.PI * 2);
      ctx.fill();
    },

    drawApiary(ctx, time, phase) {
      ctx.strokeStyle = CONFIG.PALETTE.outline;
      ctx.lineWidth = 2;

      // Flower patch base
      ctx.fillStyle = "#98d47b";
      ctx.beginPath();
      ctx.ellipse(0, 4, 24, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      // Two adorable pastel golden beehives
      for (const hx of [-9, 9]) {
        ctx.fillStyle = "#fae084";
        this.drawRoundedRect(ctx, hx - 7, -10, 14, 16, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#e8b44d";
        ctx.fillRect(hx - 6, -4, 12, 2);
        ctx.fillRect(hx - 6, 0, 12, 2);
        ctx.fillStyle = "#6e4e37";
        ctx.beginPath();
        ctx.arc(hx, 3, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Tiny buzzing cartoon bees
      for (let i = 0; i < 3; i++) {
        const ang = time * 3.1 + phase + i * 2.1;
        const bx = Math.cos(ang) * (14 + i * 4);
        const by = -8 + Math.sin(ang * 1.4) * 9;
        ctx.fillStyle = "#ffd95a";
        ctx.beginPath();
        ctx.arc(bx, by, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(bx - 1.5, by - 2, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    },

    drawIrrigation(ctx, time) {
      ctx.strokeStyle = CONFIG.PALETTE.outline;
      ctx.lineWidth = 2;

      // Stone base basin
      ctx.fillStyle = "#6fd0de";
      ctx.beginPath();
      ctx.ellipse(0, 4, 20, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Timber support posts
      ctx.fillStyle = "#9e7251";
      this.drawRoundedRect(ctx, -4, -14, 8, 20, 3);
      ctx.fill();
      ctx.stroke();

      // Smooth spinning water wheel
      ctx.save();
      ctx.translate(0, -10);
      ctx.rotate(time * 2.6);
      ctx.strokeStyle = "#8c5e3b";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI * 0.5);
        ctx.beginPath();
        ctx.moveTo(-11, 0);
        ctx.lineTo(11, 0);
        ctx.stroke();
      }
      ctx.restore();

      // Sparkling spray droplet
      const spray = (time * 2) % 1;
      ctx.fillStyle = "#d8f7fa";
      ctx.beginPath();
      ctx.arc(-10 - spray * 10, -8 + spray * spray * 14, 2.2, 0, Math.PI * 2);
      ctx.arc(10 + spray * 10, -8 + spray * spray * 14, 2.2, 0, Math.PI * 2);
      ctx.fill();
    },

    drawFarmer(ctx, f, time) {
      const isWalking = f.state === "walk";
      const bob = isWalking ? Math.abs(Math.sin(f.phase)) * 2.6 : Math.sin(f.phase) * 1.1;

      ctx.save();
      ctx.translate(f.x, f.y);

      // Gentle shadow
      ctx.fillStyle = CONFIG.PALETTE.shadow;
      ctx.beginPath();
      ctx.ellipse(0, 6, 6.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Overalls body
      ctx.fillStyle = f.overalls;
      ctx.strokeStyle = CONFIG.PALETTE.outline;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -bob, 5.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Head
      ctx.fillStyle = "#ffe0c2";
      ctx.beginPath();
      ctx.arc(0, -7.5 - bob, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Wide adorable straw sunhat
      ctx.fillStyle = "#f7dc88";
      ctx.beginPath();
      ctx.ellipse(0, -10.5 - bob, 7.5, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -11.5 - bob, 4, Math.PI, 0);
      ctx.fill();
      ctx.stroke();

      // Animated work tool based on task
      if (f.state === "water") {
        // Sky-blue watering can + pouring droplets
        const cx = f.facing * 8;
        ctx.fillStyle = "#6ec6de";
        this.drawRoundedRect(ctx, cx - 3, -4 - bob, 6, 5, 2);
        ctx.fill();
        ctx.stroke();

        const drop = (time * 3.5) % 1;
        ctx.fillStyle = "#b8f2eb";
        ctx.beginPath();
        ctx.arc(cx + f.facing * (4 + drop * 4), -2 + drop * 7, 1.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (f.state === "harvest") {
        // Golden harvest basket bouncing joyfully
        ctx.fillStyle = "#d9b066";
        ctx.beginPath();
        ctx.arc(f.facing * 7, -2 - bob, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fae084";
        ctx.beginPath();
        ctx.arc(f.facing * 7, -5 - bob, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (f.state === "tend") {
        // Cute sprouting leaf icon above head
        ctx.fillStyle = "#76c96b";
        ctx.beginPath();
        ctx.ellipse(0, -19 - bob, 3.5, 1.8, -0.4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    },

    drawGarden(ctx, time) {
      ctx.strokeStyle = CONFIG.PALETTE.outline;
      ctx.lineWidth = 2;

      ctx.fillStyle = "#a8de8a";
      ctx.beginPath();
      ctx.ellipse(0, 0, 28, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Turquoise fountain pond
      ctx.fillStyle = CONFIG.PALETTE.riverWater;
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      const blooms = [
        { dx: -17, dy: -4, c: CONFIG.PALETTE.pastelPink },
        { dx: 17, dy: -3, c: CONFIG.PALETTE.pastelLavender },
        { dx: -8, dy: 11, c: CONFIG.PALETTE.pastelButter },
        { dx: 9, dy: -11, c: CONFIG.PALETTE.pastelPink }
      ];
      for (const b of blooms) {
        ctx.fillStyle = b.c;
        ctx.beginPath();
        ctx.arc(b.dx, b.dy + Math.sin(time * 2 + b.dx) * 0.8, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    },

    drawHarvester(ctx, time) {
      ctx.strokeStyle = CONFIG.PALETTE.outline;
      ctx.lineWidth = 2;

      ctx.fillStyle = "#6fd0de";
      this.drawRoundedRect(ctx, -14, -14, 28, 26, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#a87e58";
      ctx.beginPath();
      ctx.ellipse(0, -14, 17, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const drop = (time * 1.4) % 1;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(-8, -6 + drop * 12, 2.2, 0, Math.PI * 2);
      ctx.fill();
    },

    drawSolar(ctx) {
      ctx.strokeStyle = CONFIG.PALETTE.outline;
      ctx.lineWidth = 2;

      ctx.fillStyle = "#5ba4cf";
      this.drawRoundedRect(ctx, -24, -12, 22, 20, 5);
      ctx.fill();
      ctx.stroke();

      this.drawRoundedRect(ctx, 2, -12, 22, 20, 5);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.beginPath();
      ctx.moveTo(-18, -5);
      ctx.lineTo(-8, -5);
      ctx.moveTo(8, -5);
      ctx.lineTo(18, -5);
      ctx.stroke();
    },

    drawWind(ctx, time, phase) {
      ctx.strokeStyle = CONFIG.PALETTE.outline;
      ctx.lineWidth = 2;

      ctx.fillStyle = "#fffaf0";
      this.drawRoundedRect(ctx, -5, -28, 10, 38, 5);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.translate(0, -26);
      ctx.rotate(time * 2.2 + phase);
      ctx.fillStyle = "#ffffff";
      for (let i = 0; i < 3; i++) {
        ctx.rotate((Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.ellipse(0, -11, 3.5, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = CONFIG.PALETTE.pastelMint;
      ctx.beginPath();
      ctx.arc(0, -26, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    },

    drawNursery(ctx, time) {
      this.drawTree(ctx, { x: -12, y: -2, scale: 0.68, tint: 0, seed: 1 }, time);
      this.drawTree(ctx, { x: 12, y: -2, scale: 0.72, tint: 2, seed: 2 }, time);
      this.drawTree(ctx, { x: 0, y: 6, scale: 0.78, tint: 1, seed: 3 }, time);
    },

    drawCompost(ctx, time) {
      ctx.strokeStyle = CONFIG.PALETTE.outline;
      ctx.lineWidth = 2;

      ctx.fillStyle = "#c29b70";
      this.drawRoundedRect(ctx, -19, -8, 17, 18, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#85cf8f";
      this.drawRoundedRect(ctx, 2, -8, 17, 18, 6);
      ctx.fill();
      ctx.stroke();

      // Cute sprouting leaf on compost bin
      const bob = Math.sin(time * 2.2) * 0.9;
      ctx.fillStyle = "#68b86a";
      ctx.beginPath();
      ctx.ellipse(-10.5, -13 + bob, 4, 2.2, -0.4, 0, Math.PI * 2);
      ctx.ellipse(10.5, -13 - bob, 4, 2.2, 0.4, 0, Math.PI * 2);
      ctx.fill();
    },

    drawRecycling(ctx, time) {
      ctx.strokeStyle = CONFIG.PALETTE.outline;
      ctx.lineWidth = 2;

      // Pastel cream building base
      ctx.fillStyle = "#f7f3e8";
      this.drawRoundedRect(ctx, -24, -10, 48, 22, 8);
      ctx.fill();
      ctx.stroke();

      // Cheerful sky-mint slanted roof
      ctx.fillStyle = "#77c9a6";
      ctx.beginPath();
      ctx.moveTo(-27, -8);
      ctx.quadraticCurveTo(0, -28, 27, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 3 color-coded sorting bins in front
      const bins = [
        { x: -12, c: "#88c9e8" },
        { x: 0, c: "#85cf8f" },
        { x: 12, c: "#fae084" }
      ];
      for (const bin of bins) {
        ctx.fillStyle = bin.c;
        this.drawRoundedRect(ctx, bin.x - 4.5, 2, 9, 10, 3);
        ctx.fill();
        ctx.stroke();
      }

      // Gently rotating white recycle icon badge
      ctx.save();
      ctx.translate(0, -14);
      ctx.rotate(time * 0.9);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0.3, Math.PI * 1.85);
      ctx.stroke();
      ctx.restore();
    },

    drawBiogas(ctx, time) {
      ctx.strokeStyle = CONFIG.PALETTE.outline;
      ctx.lineWidth = 2;

      // Warm stone pad
      ctx.fillStyle = "#d9d0be";
      this.drawRoundedRect(ctx, -22, 0, 44, 14, 7);
      ctx.fill();
      ctx.stroke();

      // Plump turquoise-mint digester dome
      ctx.fillStyle = "#72d1c9";
      ctx.beginPath();
      ctx.arc(0, 1, 18, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Soft rising clean-energy bubbles
      for (let i = 0; i < 3; i++) {
        const lift = (time * 0.8 + i * 0.33) % 1;
        ctx.fillStyle = `rgba(216, 247, 250, ${(0.8 * (1 - lift)).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(-6 + i * 6, -16 - lift * 16, 2.5 + lift * 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    },

    drawLegacy(ctx, time, phase) {
      ctx.strokeStyle = CONFIG.PALETTE.outline;
      ctx.lineWidth = 2;

      // Muted dusty-grey industrial base
      ctx.fillStyle = "#9c978d";
      this.drawRoundedRect(ctx, -22, -8, 44, 22, 7);
      ctx.fill();
      ctx.stroke();

      // Tall smokestack
      ctx.fillStyle = "#7a746c";
      this.drawRoundedRect(ctx, 6, -34, 11, 28, 3);
      ctx.fill();
      ctx.stroke();

      // Warning coral stripe
      ctx.fillStyle = "#d97b6c";
      ctx.fillRect(6, -26, 11, 5);

      // Soft puffing grey smoke
      for (let i = 0; i < 3; i++) {
        const puff = (time * 0.55 + phase + i * 0.33) % 1;
        ctx.fillStyle = `rgba(118, 112, 106, ${(0.58 * (1 - puff)).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(11.5 + Math.sin(time * 2 + i) * 5, -36 - puff * 24, 5 + puff * 6, 0, Math.PI * 2);
        ctx.fill();
      }
    },

    drawWasteHub(ctx, time) {
      ctx.strokeStyle = CONFIG.PALETTE.outline;
      ctx.lineWidth = 2;

      // Large rounded eco-hub structure
      ctx.fillStyle = "#fff6e5";
      this.drawRoundedRect(ctx, -30, -14, 60, 26, 9);
      ctx.fill();
      ctx.stroke();

      // Dual mint & sky-blue curved roofs
      ctx.fillStyle = "#6bc49c";
      this.drawRoundedRect(ctx, -32, -22, 34, 12, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#6dbad9";
      this.drawRoundedRect(ctx, -2, -26, 34, 16, 7);
      ctx.fill();
      ctx.stroke();

      // Clean solar leaf emblem on front
      const glow = 0.8 + 0.2 * Math.sin(time * 2.5);
      ctx.fillStyle = `rgba(155, 224, 181, ${glow.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(0, -1, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#489659";
      ctx.beginPath();
      ctx.ellipse(0, -1, 4, 2.2, -0.5, 0, Math.PI * 2);
      ctx.fill();
    },

    drawHall(ctx, time) {
      ctx.strokeStyle = CONFIG.PALETTE.outline;
      ctx.lineWidth = 2;

      ctx.fillStyle = "#fff6e3";
      this.drawRoundedRect(ctx, -30, -14, 60, 28, 10);
      ctx.fill();
      ctx.stroke();

      // Pastel sky-mint dome roof
      ctx.fillStyle = "#85cfa8";
      ctx.beginPath();
      ctx.moveTo(-34, -10);
      ctx.quadraticCurveTo(0, -42, 34, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cheerful golden sun emblem
      ctx.fillStyle = CONFIG.PALETTE.pastelButter;
      ctx.beginPath();
      ctx.arc(0, -20 + Math.sin(time * 2) * 0.6, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#9c6d4c";
      this.drawRoundedRect(ctx, -6, 0, 12, 14, 5);
      ctx.fill();
    }
  };

  /* ------------------------------------------------------------------------
     8. Renderer — Continuous World, Curved Roads, River, Birds & People
     ------------------------------------------------------------------------ */
  class Renderer {
    constructor(canvas, state, sim) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.state = state;
      this.sim = sim;
      this.time = 0;
      this.resize();
    }

    resize() {
      const dpr = window.devicePixelRatio || 1;
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    screenToWorld(sx, sy) {
      const { x, y, zoom } = this.state.camera;
      return {
        x: (sx - this.width / 2) / zoom + x,
        y: (sy - this.height / 2) / zoom + y
      };
    }

    render(dt) {
      this.time += dt;
      const ctx = this.ctx;
      const { camera } = this.state;

      // Seamless lush green meadow base (shifts subtly drier when Eco Health drops)
      const stress = Math.max(0, Math.min(1, (80 - (this.state.ecoScore ?? 90)) / 65));
      const gr = Math.round(134 + stress * 34);
      const gg = Math.round(204 - stress * 36);
      const gb = Math.round(112 - stress * 28);
      ctx.fillStyle = `rgb(${gr}, ${gg}, ${gb})`;
      ctx.fillRect(0, 0, this.width, this.height);

      ctx.save();
      ctx.translate(this.width / 2, this.height / 2);
      ctx.scale(camera.zoom, camera.zoom);
      ctx.translate(-camera.x, -camera.y);

      // 1. Soft rolling meadow patches
      for (const patch of this.state.meadowPatches) {
        ctx.fillStyle = patch.light ? "rgba(165, 224, 132, 0.38)" : "rgba(98, 173, 86, 0.25)";
        ctx.beginPath();
        ctx.ellipse(patch.x, patch.y, patch.rx, patch.ry, patch.rot, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Wildflowers
      for (const f of this.state.flowers) {
        const bob = Math.sin(this.time * 2 + f.phase) * 0.6;
        ctx.fillStyle = f.color;
        ctx.beginPath();
        ctx.arc(f.x, f.y + bob, f.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Flowing Continuous River
      this.drawRiver(ctx);

      // 4. Curved Town Roads, Plaza & Wooden Bridge
      this.drawRoadsAndBridge(ctx);

      // 5. Placement / Selection Ring (no square boxes!)
      this.drawInteractionRing(ctx);

      // 6. Depth-sorted Trees, Rocks, Buildings, Tiny Villagers & Animated NPC Farmers
      const drawables = [];
      for (const p of this.state.props) drawables.push({ y: p.y, kind: "prop", data: p });
      for (const b of this.state.buildings) drawables.push({ y: b.y, kind: "building", data: b });
      for (const v of this.state.villagers) drawables.push({ y: v.y, kind: "villager", data: v });
      for (const f of this.state.farmers || []) drawables.push({ y: f.y, kind: "farmer", data: f });
      drawables.sort((a, b) => a.y - b.y);

      for (const item of drawables) {
        if (item.kind === "prop") {
          if (item.data.type === "tree") CartoonArt.drawTree(ctx, item.data, this.time);
          else CartoonArt.drawRock(ctx, item.data);
        } else if (item.kind === "building") {
          CartoonArt.drawBuilding(ctx, item.data, this.time);
        } else if (item.kind === "farmer") {
          CartoonArt.drawFarmer(ctx, item.data, this.time);
        } else {
          this.drawVillager(ctx, item.data);
        }
      }

      // Smooth demolition squash & fade animations
      for (const dfx of this.state.demolishingFX || []) {
        const b = dfx.building;
        const p = dfx.progress;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - p);
        ctx.translate(b.x, b.y);
        ctx.scale(1 + p * 0.12, Math.max(0.08, 1 - p));
        CartoonArt.drawBuilding(ctx, { ...b, x: 0, y: 0, buildAnim: 1, upgradeAnim: 0 }, this.time);
        ctx.restore();
      }

      // 7. Drifting Soft Cloud Shadows
      if (this.state.settings?.ambientLife !== false) {
        for (const c of this.state.clouds) {
          ctx.fillStyle = "rgba(44, 72, 40, 0.08)";
          ctx.beginPath();
          ctx.ellipse(c.x, c.y, c.rx, c.ry, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // 8. Tiny Flying Birds + Soft Shadows
        this.drawBirds(ctx);
      }

      // 9. Particles & Floating Text
      this.drawFX(ctx);

      // 9b. Warm golden building illumination & twinkling fireflies at Dusk / Night
      const nightGlow = this.getNightGlowFactor();
      if (nightGlow > 0.05) {
        this.drawNightIllumination(ctx, nightGlow);
      }

      ctx.restore();

      // 10. Warm Golden Sunlight / Changing Sky Lighting Wash
      if (this.state.settings?.sunlight !== false) {
        this.drawSunlightWash(ctx);
      }
    }

    getNightGlowFactor() {
      const p = this.state.dayProgress;
      if (p < 0.14) return (0.14 - p) / 0.14;
      if (p >= 0.62 && p < 0.78) return (p - 0.62) / 0.16;
      if (p >= 0.78) return 1.0;
      return 0;
    }

    drawNightIllumination(ctx, glow) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";

      // Warm lantern glow around Town Plaza
      const px = WorldGeometry.PLAZA.x;
      const py = WorldGeometry.PLAZA.y;
      const pGrad = ctx.createRadialGradient(px, py, 6, px, py, 92);
      pGrad.addColorStop(0, `rgba(255, 224, 130, ${(0.52 * glow).toFixed(3)})`);
      pGrad.addColorStop(1, "rgba(255, 224, 130, 0)");
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.arc(px, py, 92, 0, Math.PI * 2);
      ctx.fill();

      // Warm window & lantern halos around lit village buildings
      const litIds = ["cottage", "hall", "greenhouse", "recycling", "wastehub", "biogas"];
      for (const b of this.state.buildings) {
        if (!litIds.includes(b.id)) continue;
        const r = b.id === "hall" ? 76 : 58;
        const g = ctx.createRadialGradient(b.x, b.y, 4, b.x, b.y, r);
        const col = b.id === "biogas" ? "135, 232, 224" : "255, 218, 128";
        g.addColorStop(0, `rgba(${col}, ${(0.48 * glow).toFixed(3)})`);
        g.addColorStop(1, `rgba(${col}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Gently drifting fireflies over riverbanks & wildflowers
      ctx.globalCompositeOperation = "source-over";
      for (let i = 0; i < 18; i++) {
        const fx = 240 + ((i * 197 + Math.sin(this.time * 0.6 + i) * 60) % (CONFIG.WORLD_W - 480));
        const fy = 360 + ((i * 131 + Math.cos(this.time * 0.7 + i * 2) * 50) % (CONFIG.WORLD_H - 600));
        const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(this.time * 2.5 + i * 1.7));
        ctx.fillStyle = `rgba(255, 240, 145, ${(twinkle * glow).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    drawRiver(ctx) {
      const step = 30;
      const drawRiverStroke = (width, color, offset = 0) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        for (let x = -60; x <= CONFIG.WORLD_W + 60; x += step) {
          const y = WorldGeometry.riverY(x) + offset;
          if (x === -60) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      };

      // Sandy bank -> Deep turquoise -> Bright turquoise (tints murky with Pollution)
      const pRatio = Math.max(0, Math.min(1, (this.state.pollution || 0) / 100));
      const deepR = Math.round(67 + pRatio * 52);
      const deepG = Math.round(168 - pRatio * 48);
      const deepB = Math.round(189 - pRatio * 96);
      const waterR = Math.round(92 + pRatio * 54);
      const waterG = Math.round(196 - pRatio * 52);
      const waterB = Math.round(214 - pRatio * 108);

      drawRiverStroke(104, CONFIG.PALETTE.riverBank);
      drawRiverStroke(84, `rgb(${deepR}, ${deepG}, ${deepB})`);
      drawRiverStroke(72, `rgb(${waterR}, ${waterG}, ${waterB})`);

      // Animated flowing ripples
      ctx.strokeStyle = "rgba(216, 247, 250, 0.55)";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      for (let x = 40; x < CONFIG.WORLD_W; x += 110) {
        const flowX = (x + this.time * 36) % CONFIG.WORLD_W;
        const ry = WorldGeometry.riverY(flowX);
        ctx.beginPath();
        ctx.moveTo(flowX - 16, ry - 10);
        ctx.quadraticCurveTo(flowX, ry - 15, flowX + 16, ry - 10);
        ctx.stroke();
      }
    }

    drawRoadsAndBridge(ctx) {
      const drawCurve = (pts, width, color) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length - 1; i++) {
          const mx = (pts[i].x + pts[i + 1].x) * 0.5;
          const my = (pts[i].y + pts[i + 1].y) * 0.5;
          ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
        }
        const last = pts[pts.length - 1];
        ctx.lineTo(last.x, last.y);
        ctx.stroke();
      };

      for (const path of WorldGeometry.ROAD_PATHS) {
        drawCurve(path, 40, CONFIG.PALETTE.roadBorder);
        drawCurve(path, 32, CONFIG.PALETTE.roadSand);
      }

      // Cozy Circular Town Plaza
      const { x, y, radius } = WorldGeometry.PLAZA;
      ctx.fillStyle = CONFIG.PALETTE.roadBorder;
      ctx.beginPath();
      ctx.arc(x, y, radius + 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = CONFIG.PALETTE.roadSand;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();

      // Cute center flower planter in the plaza
      ctx.fillStyle = "#8fd47a";
      ctx.beginPath();
      ctx.arc(x, y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = CONFIG.PALETTE.pastelPink;
      ctx.beginPath();
      ctx.arc(x - 5, y - 3, 4, 0, Math.PI * 2);
      ctx.arc(x + 5, y + 2, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = CONFIG.PALETTE.pastelButter;
      ctx.beginPath();
      ctx.arc(x + 2, y - 6, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Arched Wooden Bridges over the River
      for (const br of WorldGeometry.BRIDGES) {
        const bx = br.x;
        const by = WorldGeometry.riverY(bx);
        ctx.fillStyle = "#b58259";
        ctx.strokeStyle = CONFIG.PALETTE.outline;
        ctx.lineWidth = 2;
        CartoonArt.drawRoundedRect(ctx, bx - 22, by - 48, 44, 96, 8);
        ctx.fill();
        ctx.stroke();

        // Bridge planks & railings
        ctx.strokeStyle = "#8c5e3b";
        for (let py = by - 36; py <= by + 36; py += 12) {
          ctx.beginPath();
          ctx.moveTo(bx - 18, py);
          ctx.lineTo(bx + 18, py);
          ctx.stroke();
        }
      }
    }

    drawVillager(ctx, v) {
      const bob = Math.abs(Math.sin(v.phase)) * 2;
      ctx.fillStyle = CONFIG.PALETTE.shadow;
      ctx.beginPath();
      ctx.ellipse(v.x, v.y + 5, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Plump cartoon body
      ctx.fillStyle = v.outfit;
      ctx.strokeStyle = CONFIG.PALETTE.outline;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(v.x, v.y - bob, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Head & cute hat
      ctx.fillStyle = "#ffe0c2";
      ctx.beginPath();
      ctx.arc(v.x, v.y - 7 - bob, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = v.hat;
      ctx.beginPath();
      ctx.arc(v.x, v.y - 9.5 - bob, 3.5, Math.PI, 0);
      ctx.fill();

      // Visible animated mood/reaction bubble responding to village conditions
      if (v.moodIcon) {
        ctx.fillStyle = "rgba(255, 250, 240, 0.92)";
        ctx.strokeStyle = CONFIG.PALETTE.outline;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(v.x, v.y - 22 - bob, 8.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = "10px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(v.moodIcon, v.x, v.y - 21.5 - bob);
      }
    }

    drawBirds(ctx) {
      // Number of visible flying birds scales dynamically with village Biodiversity
      const bio = this.state.biodiversity ?? 90;
      const visibleCount = Math.max(1, Math.round((bio / 100) * this.state.birds.length));
      for (let i = 0; i < visibleCount; i++) {
        const b = this.state.birds[i];
        const wing = Math.sin(b.flapPhase) * 4.5;

        // Soft tiny shadow far below
        ctx.fillStyle = "rgba(44, 72, 40, 0.12)";
        ctx.beginPath();
        ctx.ellipse(b.x, b.y + 42, 6, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Rounded cartoon bird wings
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 2.4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(b.x - 7, b.y - wing);
        ctx.quadraticCurveTo(b.x - 3, b.y - 3, b.x, b.y);
        ctx.quadraticCurveTo(b.x + 3, b.y - 3, b.x + 7, b.y - wing);
        ctx.stroke();
      }
    }

    drawInteractionRing(ctx) {
      const { hoveredPos, activeTool, selectedEntity } = this.state;

      if (selectedEntity) {
        const e = selectedEntity.entity;
        const baseR = selectedEntity.kind === "building" ? CONFIG.BUILDINGS[e.id].radius : e.radius;
        const pulse = Math.sin(this.time * 4.2) * 3;

        // Soft glowing cartoon selection halo
        ctx.fillStyle = "rgba(250, 224, 132, 0.22)";
        ctx.beginPath();
        ctx.arc(e.x, e.y, baseR + 10 + pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = CONFIG.PALETTE.pastelButter;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(e.x, e.y, baseR + 7 + pulse * 0.6, 0, Math.PI * 2);
        ctx.stroke();

        // 4 cheerful orbiting cartoon sparkles
        for (let i = 0; i < 4; i++) {
          const ang = this.time * 1.4 + (i * Math.PI) / 2;
          const sx = e.x + Math.cos(ang) * (baseR + 12 + pulse * 0.5);
          const sy = e.y + Math.sin(ang) * (baseR + 12 + pulse * 0.5);
          ctx.fillStyle = i % 2 === 0 ? CONFIG.PALETTE.cream : CONFIG.PALETTE.pastelMint;
          ctx.beginPath();
          ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Subtle hover highlight when pointing at a building or prop in Inspect mode
      if (hoveredPos && activeTool === "select") {
        const hoverHit = this.sim.findEntityAt(hoveredPos.x, hoveredPos.y);
        if (hoverHit && hoverHit.entity !== selectedEntity?.entity) {
          const he = hoverHit.entity;
          const hr = hoverHit.kind === "building" ? CONFIG.BUILDINGS[he.id].radius : he.radius;
          ctx.strokeStyle = "rgba(255, 250, 240, 0.75)";
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.arc(he.x, he.y, hr + 5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      if (hoveredPos && activeTool.startsWith("build:")) {
        const bId = activeTool.split(":")[1];
        const r = CONFIG.BUILDINGS[bId].radius;
        const valid = this.sim.canPlaceBuilding(hoveredPos.x, hoveredPos.y, bId).ok;
        ctx.fillStyle = valid ? "rgba(155, 224, 181, 0.35)" : "rgba(245, 169, 169, 0.35)";
        ctx.strokeStyle = valid ? "#4ea85e" : "#d96b62";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(hoveredPos.x, hoveredPos.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Soft ghost preview of the building being placed
        ctx.save();
        ctx.globalAlpha = valid ? 0.72 : 0.42;
        CartoonArt.drawBuilding(ctx, {
          id: bId,
          x: hoveredPos.x,
          y: hoveredPos.y,
          level: 1,
          growth: 0.7,
          phase: 0,
          buildAnim: 1,
          upgradeAnim: 0
        }, this.time);
        ctx.restore();
      }

      if (hoveredPos && activeTool === "relocate" && this.state.relocatingBuilding) {
        const b = this.state.relocatingBuilding;
        const r = CONFIG.BUILDINGS[b.id].radius;
        const valid = this.sim.canPlaceBuilding(hoveredPos.x, hoveredPos.y, b.id, b.uid, true).ok;
        ctx.fillStyle = valid ? "rgba(250, 224, 132, 0.32)" : "rgba(245, 169, 169, 0.38)";
        ctx.strokeStyle = valid ? "#c9892b" : "#d96b62";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(hoveredPos.x, hoveredPos.y, r + 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.save();
        ctx.globalAlpha = valid ? 0.75 : 0.42;
        CartoonArt.drawBuilding(ctx, {
          ...b,
          x: hoveredPos.x,
          y: hoveredPos.y,
          buildAnim: 1,
          upgradeAnim: 0
        }, this.time);
        ctx.restore();
      }
    }

    drawFX(ctx) {
      for (const p of this.state.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.font = "bold 13px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      for (const ft of this.state.floatingTexts) {
        ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
        ctx.fillStyle = "rgba(255, 250, 238, 0.9)";
        ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;
    }

    drawSunlightWash(ctx) {
      const p = this.state.dayProgress;
      const sunGrad = ctx.createRadialGradient(0, 0, 40, 0, 0, this.width * 0.8);
      sunGrad.addColorStop(0, "rgba(255, 236, 175, 0.18)");
      sunGrad.addColorStop(1, "rgba(255, 236, 175, 0)");
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, this.width, this.height);

      // Changing skies across Dawn -> Sunlit Day -> Golden Dusk -> Starlit Night
      const nightGlow = this.getNightGlowFactor();
      if (p < 0.2) {
        const dawn = (1 - p / 0.2) * 0.14;
        ctx.fillStyle = `rgba(250, 198, 152, ${dawn.toFixed(3)})`;
        ctx.fillRect(0, 0, this.width, this.height);
      } else if (p > 0.56 && p <= 0.76) {
        const evening = Math.sin(((p - 0.56) / 0.2) * Math.PI) * 0.2;
        ctx.fillStyle = `rgba(245, 162, 98, ${evening.toFixed(3)})`;
        ctx.fillRect(0, 0, this.width, this.height);
      }
      if (nightGlow > 0.02) {
        ctx.fillStyle = `rgba(22, 34, 62, ${(nightGlow * 0.44).toFixed(3)})`;
        ctx.fillRect(0, 0, this.width, this.height);

        // Soft twinkling stars in upper sky edges
        for (let i = 0; i < 24; i++) {
          const sx = ((i * 173) % Math.max(100, this.width));
          const sy = ((i * 89) % Math.max(80, Math.floor(this.height * 0.45)));
          const tw = 0.25 + 0.55 * Math.abs(Math.sin(this.time * 1.8 + i));
          ctx.fillStyle = `rgba(255, 250, 224, ${(tw * nightGlow * 0.7).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, (i % 3 === 0 ? 1.8 : 1.2), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Soft drifting pollution haze when pollution climbs above 25%
      const poll = this.state.pollution || 0;
      if (poll > 25) {
        const hazeAlpha = Math.min(0.28, ((poll - 25) / 75) * 0.28);
        ctx.fillStyle = `rgba(132, 122, 104, ${hazeAlpha.toFixed(3)})`;
        ctx.fillRect(0, 0, this.width, this.height);
      }

      // Animated cartoon weather overlay (sunbeams, cloud shade, rain & storm flash)
      this.drawWeatherEffects(ctx);
    }

    drawWeatherEffects(ctx) {
      const wId = this.state.weather?.id || "sunshine";

      if (wId === "sunshine") {
        ctx.save();
        ctx.globalAlpha = 0.08 + 0.025 * Math.sin(this.time * 1.4);
        ctx.fillStyle = "#ffeaa0";
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(this.width * (0.25 + i * 0.22), 0);
          ctx.lineTo(this.width * (0.55 + i * 0.22), this.height);
          ctx.lineTo(this.width * (0.35 + i * 0.22), this.height);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      } else if (wId === "cloudy") {
        ctx.fillStyle = "rgba(110, 134, 150, 0.14)";
        ctx.fillRect(0, 0, this.width, this.height);
      } else if (wId === "rain" || wId === "storm") {
        ctx.fillStyle = wId === "storm" ? "rgba(42, 58, 78, 0.26)" : "rgba(76, 108, 128, 0.16)";
        ctx.fillRect(0, 0, this.width, this.height);

        // Smooth diagonal cartoon raindrops
        ctx.strokeStyle = wId === "storm" ? "rgba(210, 236, 252, 0.65)" : "rgba(205, 240, 250, 0.55)";
        ctx.lineWidth = wId === "storm" ? 2.1 : 1.7;
        ctx.lineCap = "round";
        const slant = wId === "storm" ? -9 : -4;
        ctx.beginPath();
        for (const d of this.state.rainDrops || []) {
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x + slant, d.y + d.len);
        }
        ctx.stroke();

        // Gentle soft lightning flash during storms
        if (this.state.lightningFlash > 0.01) {
          ctx.fillStyle = `rgba(255, 250, 224, ${(this.state.lightningFlash * 0.35).toFixed(3)})`;
          ctx.fillRect(0, 0, this.width, this.height);
        }
      }
    }
  }

  /* ------------------------------------------------------------------------
     9. InputHandler — Smooth Damped Camera Pan/Zoom & Town Selection
     ------------------------------------------------------------------------ */
  class InputHandler {
    constructor(canvas, state, renderer, sim, bus) {
      this.canvas = canvas;
      this.state = state;
      this.renderer = renderer;
      this.sim = sim;
      this.bus = bus;

      this.keys = new Set();
      this.isDragging = false;
      this.dragMoved = false;
      this.lastMouse = { x: 0, y: 0 };
      this.pinchDist = null;

      this.bindEvents();
    }

    bindEvents() {
      this.canvas.addEventListener("mousedown", (e) => {
        if (!this.state.isPlaying || e.button !== 0) return;
        this.isDragging = true;
        this.dragMoved = false;
        this.lastMouse = { x: e.clientX, y: e.clientY };
      });

      window.addEventListener("mousemove", (e) => {
        if (!this.state.isPlaying) return;
        if (this.isDragging) {
          const dx = e.clientX - this.lastMouse.x;
          const dy = e.clientY - this.lastMouse.y;
          if (Math.hypot(dx, dy) > 4) this.dragMoved = true;

          this.state.camera.targetX -= dx / this.state.camera.zoom;
          this.state.camera.targetY -= dy / this.state.camera.zoom;
          this.clampCamera();
          this.lastMouse = { x: e.clientX, y: e.clientY };
        }

        this.state.hoveredPos = e.target === this.canvas
          ? this.renderer.screenToWorld(e.clientX, e.clientY)
          : null;
      });

      window.addEventListener("mouseup", (e) => {
        if (!this.isDragging) return;
        this.isDragging = false;
        if (this.state.isPlaying && !this.dragMoved && e.target === this.canvas) {
          const world = this.renderer.screenToWorld(e.clientX, e.clientY);
          this.handleWorldClick(world.x, world.y);
        }
      });

      // Touch drag-to-pan, tap-to-select & two-finger pinch-to-zoom
      this.canvas.addEventListener("touchstart", (e) => {
        if (!this.state.isPlaying) return;
        if (e.touches.length === 1) {
          this.isDragging = true;
          this.dragMoved = false;
          this.lastMouse = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        } else if (e.touches.length === 2) {
          this.isDragging = false;
          this.pinchDist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
        }
      }, { passive: true });

      this.canvas.addEventListener("touchmove", (e) => {
        if (!this.state.isPlaying) return;
        e.preventDefault();
        if (e.touches.length === 1 && this.isDragging) {
          const dx = e.touches[0].clientX - this.lastMouse.x;
          const dy = e.touches[0].clientY - this.lastMouse.y;
          if (Math.hypot(dx, dy) > 5) this.dragMoved = true;

          this.state.camera.targetX -= dx / this.state.camera.zoom;
          this.state.camera.targetY -= dy / this.state.camera.zoom;
          this.clampCamera();
          this.lastMouse = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        } else if (e.touches.length === 2 && this.pinchDist) {
          const newDist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
          const zoomDelta = (newDist - this.pinchDist) * 0.004;
          this.adjustZoom(zoomDelta);
          this.pinchDist = newDist;
        }
      }, { passive: false });

      this.canvas.addEventListener("touchend", (e) => {
        if (e.touches.length < 2) this.pinchDist = null;
        if (this.isDragging && e.touches.length === 0) {
          this.isDragging = false;
          if (this.state.isPlaying && !this.dragMoved && e.changedTouches[0]) {
            const t = e.changedTouches[0];
            const world = this.renderer.screenToWorld(t.clientX, t.clientY);
            this.handleWorldClick(world.x, world.y);
          }
        }
      });

      this.canvas.addEventListener("wheel", (e) => {
        if (!this.state.isPlaying) return;
        e.preventDefault();
        const delta = e.deltaY < 0 ? CONFIG.CAMERA.ZOOM_STEP : -CONFIG.CAMERA.ZOOM_STEP;
        this.adjustZoom(delta);
      }, { passive: false });

      window.addEventListener("keydown", (e) => {
        if (!this.state.isPlaying) return;
        this.keys.add(e.key.toLowerCase());
        if (e.key === " ") {
          e.preventDefault();
          this.state.speed = this.state.speed === 0 ? 1 : 0;
          this.bus.emit("ui:refresh");
        } else if (e.key === "Escape") {
          this.state.activeTool = "select";
          this.state.selectedEntity = null;
          this.state.relocatingBuilding = null;
          this.bus.emit("ui:refresh");
        } else if (e.key === "1") {
          this.state.activeTool = "select";
          this.state.relocatingBuilding = null;
          this.bus.emit("ui:refresh");
        } else if (e.key === "2") {
          this.state.activeTool = "gather";
          this.state.relocatingBuilding = null;
          this.bus.emit("ui:refresh");
        } else if (e.key === "3") {
          this.state.activeTool = "relocate";
          this.state.relocatingBuilding = null;
          this.bus.emit("ui:refresh");
        } else if (e.key === "4") {
          this.state.activeTool = "demolish";
          this.state.relocatingBuilding = null;
          this.bus.emit("ui:refresh");
        } else if (e.key.toLowerCase() === "c") {
          this.centerCamera();
        }
      });

      window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));
    }

    update(dt) {
      const cam = this.state.camera;
      const speed = (CONFIG.CAMERA.PAN_SPEED / cam.zoom) * dt;
      if (this.keys.has("w") || this.keys.has("arrowup")) cam.targetY -= speed;
      if (this.keys.has("s") || this.keys.has("arrowdown")) cam.targetY += speed;
      if (this.keys.has("a") || this.keys.has("arrowleft")) cam.targetX -= speed;
      if (this.keys.has("d") || this.keys.has("arrowright")) cam.targetX += speed;
      this.clampCamera();

      // Smooth damped camera interpolation
      const lerp = Math.min(1, dt * 12);
      cam.x += (cam.targetX - cam.x) * lerp;
      cam.y += (cam.targetY - cam.y) * lerp;
      cam.zoom += (cam.targetZoom - cam.zoom) * lerp;
    }

    adjustZoom(delta) {
      this.state.camera.targetZoom = Math.max(
        CONFIG.CAMERA.MIN_ZOOM,
        Math.min(CONFIG.CAMERA.MAX_ZOOM, this.state.camera.targetZoom + delta)
      );
    }

    centerCamera() {
      this.state.camera.targetX = WorldGeometry.PLAZA.x;
      this.state.camera.targetY = WorldGeometry.PLAZA.y + 40;
      this.state.camera.targetZoom = 0.92;
    }

    clampCamera() {
      this.state.camera.targetX = Math.max(120, Math.min(CONFIG.WORLD_W - 120, this.state.camera.targetX));
      this.state.camera.targetY = Math.max(120, Math.min(CONFIG.WORLD_H - 120, this.state.camera.targetY));
    }

    handleWorldClick(x, y) {
      const tool = this.state.activeTool;
      if (tool === "select") {
        const hit = this.sim.findEntityAt(x, y);
        this.state.selectedEntity = hit;
        if (hit) {
          this.bus.emit("inspector:open", hit);
        } else {
          this.bus.emit("inspector:close");
        }
      } else if (tool === "gather") {
        this.sim.gatherAt(x, y);
      } else if (tool === "relocate") {
        if (!this.state.relocatingBuilding) {
          const hit = this.sim.findEntityAt(x, y);
          if (hit && hit.kind === "building") {
            this.state.relocatingBuilding = hit.entity;
            this.bus.emit("toast", { message: `Click a valid meadow spot to move ${CONFIG.BUILDINGS[hit.entity.id].name} (2🪵 2🪨)` });
          } else {
            this.bus.emit("toast", { message: "Click a building to relocate it.", warn: true });
          }
        } else if (this.sim.relocateBuilding(this.state.relocatingBuilding, x, y)) {
          this.state.relocatingBuilding = null;
          this.state.activeTool = "select";
          this.bus.emit("ui:refresh");
        }
      } else if (tool === "demolish") {
        this.sim.demolishAt(x, y);
      } else if (tool.startsWith("build:")) {
        this.sim.placeBuilding(x, y, tool.split(":")[1]);
      }
    }
  }

  /* ------------------------------------------------------------------------
     10. UIManager — HUD, Build Palette, Inspector & Chronicle
     ------------------------------------------------------------------------ */
  class UIManager {
    constructor(state, sim, input, bus) {
      this.state = state;
      this.sim = sim;
      this.input = input;
      this.bus = bus;

      this.el = {
        tier: document.getElementById("village-tier"),
        coins: document.getElementById("res-coins"),
        wood: document.getElementById("res-wood"),
        materials: document.getElementById("res-materials"),
        food: document.getElementById("res-food"),
        water: document.getElementById("res-water"),
        energy: document.getElementById("res-energy"),
        pop: document.getElementById("res-pop"),
        jobs: document.getElementById("res-jobs"),
        happiness: document.getElementById("res-happiness"),
        bio: document.getElementById("res-bio"),
        pollution: document.getElementById("res-pollution"),
        pollutionPill: document.querySelector(".pollution-pill"),
        eco: document.getElementById("res-eco"),
        day: document.getElementById("day-counter"),
        phase: document.getElementById("time-phase"),
        dashboard: document.getElementById("eco-dashboard"),
        dashStatus: document.getElementById("dash-status-pill"),
        dashWeatherIcon: document.getElementById("dash-weather-icon"),
        dashWeatherName: document.getElementById("dash-weather-name"),
        dashWeatherEffect: document.getElementById("dash-weather-effect"),
        dashHappyVal: document.getElementById("dash-happy-val"),
        dashHappyBar: document.getElementById("dash-happy-bar"),
        dashHealthVal: document.getElementById("dash-health-val"),
        dashHealthBar: document.getElementById("dash-health-bar"),
        dashBioVal: document.getElementById("dash-bio-val"),
        dashBioBar: document.getElementById("dash-bio-bar"),
        dashPollutionVal: document.getElementById("dash-pollution-val"),
        dashPollutionBar: document.getElementById("dash-pollution-bar"),
        dashWasteVal: document.getElementById("dash-waste-val"),
        dashWasteBar: document.getElementById("dash-waste-bar"),
        dashWaterRate: document.getElementById("dash-water-rate"),
        dashFoodRate: document.getElementById("dash-food-rate"),
        dashEnergyRate: document.getElementById("dash-energy-rate"),
        dashMatRate: document.getElementById("dash-mat-rate"),
        dashCoinsRate: document.getElementById("dash-coins-rate"),
        dashJobsRate: document.getElementById("dash-jobs-rate"),
        ecoGrantBtn: document.getElementById("btn-eco-grant"),
        dashWarnings: document.getElementById("dash-warnings"),
        challengesCount: document.getElementById("challenges-count"),
        challengesList: document.getElementById("dash-challenges-list"),
        levelGoalCount: document.getElementById("level-goal-count"),
        levelGoalsList: document.getElementById("dash-level-goals"),
        tipBanner: document.getElementById("guided-tip-banner"),
        tipIcon: document.getElementById("guided-tip-icon"),
        tipText: document.getElementById("guided-tip-text"),
        levelUpModal: document.getElementById("level-up-modal"),
        palette: document.getElementById("build-palette"),
        inspector: document.getElementById("inspector-panel"),
        inspectorTitle: document.getElementById("inspector-title"),
        inspectorDesc: document.getElementById("inspector-desc"),
        inspectorStats: document.getElementById("inspector-stats"),
        inspectorActions: document.getElementById("inspector-actions"),
        eventBadge: document.getElementById("active-event-badge"),
        logList: document.getElementById("event-log-list"),
        toastContainer: document.getElementById("toast-container"),
        helpModal: document.getElementById("help-modal")
      };

      this.buildPalette();
      this.bindControls();
      this.bindBus();
      this.initHudLayoutSync();
      this.refresh();
      this.renderLogs();
    }

    initHudLayoutSync() {
      const topHud = document.getElementById("top-hud");
      if (!topHud) return;
      const sync = () => {
        const rect = topHud.getBoundingClientRect();
        if (rect.height > 0) {
          document.documentElement.style.setProperty("--top-hud-bottom", `${Math.ceil(rect.bottom + 12)}px`);
        }
      };
      sync();
      if (typeof ResizeObserver !== "undefined") {
        const ro = new ResizeObserver(sync);
        ro.observe(topHud);
      }
      window.addEventListener("resize", sync);
    }

    buildPalette() {
      this.el.palette.innerHTML = "";
      for (const b of Object.values(CONFIG.BUILDINGS)) {
        if (b.hidden) continue;
        const btn = document.createElement("button");
        btn.className = "build-btn";
        btn.dataset.tool = `build:${b.id}`;
        btn.title = `${b.name} — ${b.desc}`;

        const costText = Object.entries(b.cost)
          .map(([r, v]) => `${v}${r === "wood" ? "🪵" : "🪨"}`)
          .join(" ");

        btn.innerHTML = `
          <span class="build-icon">${b.icon}</span>
          <span class="build-name">${b.name}</span>
          <span class="build-cost">${costText}</span>
        `;

        btn.addEventListener("click", () => {
          this.state.activeTool = `build:${b.id}`;
          this.refreshToolButtons();
        });

        this.el.palette.appendChild(btn);
      }
    }

    bindControls() {
      document.querySelectorAll(".tool-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.state.activeTool = btn.dataset.tool;
          this.refreshToolButtons();
        });
      });

      [0, 1, 2].forEach((spd) => {
        document.getElementById(`btn-speed-${spd}`).addEventListener("click", () => {
          this.state.speed = spd;
          this.refresh();
        });
      });

      document.getElementById("btn-zoom-in").addEventListener("click", () => this.input.adjustZoom(0.14));
      document.getElementById("btn-zoom-out").addEventListener("click", () => this.input.adjustZoom(-0.14));
      document.getElementById("btn-center-cam").addEventListener("click", () => this.input.centerCamera());

      document.getElementById("btn-save").addEventListener("click", () => {
        localStorage.setItem(CONFIG.STORAGE_KEY, this.state.serialize());
        this.showToast("Town saved!");
      });

      document.getElementById("btn-reset").addEventListener("click", () => {
        localStorage.removeItem(CONFIG.STORAGE_KEY);
        this.state.reset(true);
        this.sim.recalculateStats();
        this.showToast("Created a fresh Eco Village!");
      });

      document.getElementById("btn-close-inspector").addEventListener("click", () => {
        this.el.inspector.classList.add("hidden");
        this.state.selectedEntity = null;
      });

      const toggleHelp = (show) => this.el.helpModal.classList.toggle("hidden", !show);
      document.getElementById("btn-help").addEventListener("click", () => toggleHelp(true));
      document.getElementById("btn-close-help").addEventListener("click", () => toggleHelp(false));
      document.getElementById("btn-start-playing").addEventListener("click", () => toggleHelp(false));
      document.getElementById("btn-open-menu").addEventListener("click", () => this.bus.emit("menu:open"));

      const dashBtn = document.getElementById("btn-toggle-dashboard");
      dashBtn.addEventListener("click", () => {
        const isHidden = this.el.dashboard.classList.toggle("hidden");
        dashBtn.classList.toggle("active", !isHidden);
      });

      const cycleWeatherBtn = document.getElementById("btn-cycle-weather");
      if (cycleWeatherBtn) {
        cycleWeatherBtn.addEventListener("click", () => this.sim.cycleWeather());
      }

      const dismissTip = document.getElementById("btn-dismiss-tip");
      if (dismissTip) {
        dismissTip.addEventListener("click", () => {
          this.state.tipDismissed = true;
          this.el.tipBanner?.classList.add("hidden");
        });
      }

      const closeLvl = () => this.el.levelUpModal?.classList.add("hidden");
      document.getElementById("btn-close-levelup")?.addEventListener("click", closeLvl);
      document.getElementById("btn-continue-level2")?.addEventListener("click", closeLvl);
      this.el.ecoGrantBtn?.addEventListener("click", () => this.sim.claimEcoGrant());
    }

    bindBus() {
      this.bus.on("ui:refresh", () => this.refresh());
      this.bus.on("log:updated", () => this.renderLogs());
      this.bus.on("state:loaded", () => {
        this.sim.recalculateStats();
        this.refresh();
        this.renderLogs();
      });
      this.bus.on("state:reset", () => {
        this.el.inspector.classList.add("hidden");
        this.renderLogs();
      });
      this.bus.on("toast", ({ message, warn }) => this.showToast(message, warn));
      this.bus.on("inspector:open", (hit) => this.openInspector(hit));
      this.bus.on("inspector:close", () => this.el.inspector.classList.add("hidden"));
      this.bus.on("level:unlocked", (lvl) => {
        const titleEl = document.getElementById("levelup-title");
        const bodyEl = document.getElementById("levelup-body");
        const btnEl = document.getElementById("btn-continue-level2");
        if (titleEl && bodyEl && btnEl) {
          if (lvl === 2) {
            titleEl.textContent = "🎉 Level 2 Unlocked!";
            bodyEl.innerHTML = `<p><strong>Great stewardship!</strong> You mastered the basics in Level 1.</p><ul><li><strong>New Challenge:</strong> 2 unsuitable <strong>Old Smokestacks</strong> appeared with limited space!</li><li><strong>Goal:</strong> Demolish them, add sustainable buildings, and reach <strong>Health ≥80%</strong>, <strong>Happy ≥80%</strong> &amp; <strong>Pollution ≤20%</strong>.</li></ul>`;
            btnEl.textContent = "Enter Level 2! 🚀";
          } else if (lvl === 3) {
            titleEl.textContent = "🏆 Level 3 Unlocked!";
            bodyEl.innerHTML = `<p><strong>Outstanding balance!</strong> Ready for the final Sanctuary Challenge?</p><ul><li><strong>Complex Pollution:</strong> 3 Old Smokestacks &amp; scarce resources await.</li><li><strong>Victory Target:</strong> Clear all 3, upgrade <strong>3 buildings</strong> to Lv.2+, reach <strong>Health ≥88%</strong>, <strong>Bio ≥85%</strong>, <strong>Happy ≥85%</strong> &amp; <strong>Pollution ≤12%</strong>.</li></ul>`;
            btnEl.textContent = "Enter Level 3! 🏆";
          } else {
            titleEl.textContent = "👑 Victory — Verdant Utopia!";
            bodyEl.innerHTML = `<p><strong>Congratulations!</strong> Your Eco Village achieved peak sustainability, thriving biodiversity, and joyful community harmony across all 3 levels!</p><ul><li><strong>Final Env. Health:</strong> ${this.state.ecoScore}%</li><li><strong>Biodiversity:</strong> ${this.state.biodiversity}% • <strong>Happiness:</strong> ${this.state.happiness}%</li></ul>`;
            btnEl.textContent = "Keep Playing Freely 🌼";
          }
        }
        this.el.levelUpModal?.classList.remove("hidden");
        this.refresh();
      });
    }

    refresh() {
      const r = this.state.resources;
      if (this.el.coins) this.el.coins.textContent = Math.floor(r.coins ?? 120);
      this.el.wood.textContent = Math.floor(r.wood);
      this.el.materials.textContent = Math.floor(r.materials);
      this.el.food.textContent = Math.floor(r.food);
      this.el.water.textContent = Math.floor(r.water);
      this.el.energy.textContent = (this.state.netEnergy >= 0 ? "+" : "") + this.state.netEnergy;
      this.el.pop.textContent = `${this.state.population}/${this.state.popCap}`;
      if (this.el.jobs) this.el.jobs.textContent = `${this.state.jobsFilled ?? 0}/${this.state.jobsTotal ?? 0}`;
      if (this.el.happiness) this.el.happiness.textContent = `${this.state.happiness ?? 92}%`;
      if (this.el.bio) this.el.bio.textContent = `${this.state.biodiversity ?? 90}%`;
      this.el.pollution.textContent = `${this.state.pollution}%`;
      this.el.pollutionPill.classList.toggle("alert", this.state.pollution >= 40);
      this.el.eco.textContent = `${this.state.ecoScore}%`;
      this.el.day.textContent = `Day ${this.state.day}`;
      this.el.phase.textContent = this.getTimePhaseLabel();

      this.refreshDashboard();

      let tierName = CONFIG.TIERS[0].name;
      for (const t of CONFIG.TIERS) {
        if (this.state.population >= t.minPop && this.state.ecoScore >= t.minEco) {
          tierName = t.name;
        }
      }
      this.el.tier.textContent = `Level ${this.state.level || 1} • ${tierName}`;

      [0, 1, 2].forEach((spd) => {
        document.getElementById(`btn-speed-${spd}`).classList.toggle("active", this.state.speed === spd);
      });

      if (this.state.activeEvent) {
        this.el.eventBadge.textContent = this.state.activeEvent.name;
        this.el.eventBadge.classList.remove("hidden");
      } else {
        this.el.eventBadge.classList.add("hidden");
      }

      this.refreshToolButtons();
    }

    refreshDashboard() {
      const health = this.state.ecoScore;
      const bio = this.state.biodiversity ?? 90;
      const poll = this.state.pollution;
      const flows = this.state.flows || { wood: 0, materials: 0, food: 0, water: 0 };

      const wDef = this.state.weather || CONFIG.WEATHER.sunshine;
      if (this.el.dashWeatherIcon) this.el.dashWeatherIcon.textContent = wDef.icon;
      if (this.el.dashWeatherName) this.el.dashWeatherName.textContent = wDef.name;
      if (this.el.dashWeatherEffect) this.el.dashWeatherEffect.textContent = wDef.effectText;

      this.el.dashHealthVal.textContent = `${health}%`;
      this.el.dashHealthBar.style.width = `${health}%`;
      if (this.el.dashHappyVal && this.el.dashHappyBar) {
        const happy = this.state.happiness ?? 92;
        this.el.dashHappyVal.textContent = `${happy}%`;
        this.el.dashHappyBar.style.width = `${happy}%`;
      }
      if (this.el.dashBioVal && this.el.dashBioBar) {
        this.el.dashBioVal.textContent = `${bio}%`;
        this.el.dashBioBar.style.width = `${bio}%`;
      }
      this.el.dashPollutionVal.textContent = `${poll}%`;
      this.el.dashPollutionBar.style.width = `${poll}%`;

      const vWaste = this.state.villageWaste || 0;
      const wCap = this.state.wasteCapacity || 0;
      const wastePct = vWaste > 0 ? Math.min(100, Math.round((wCap / vWaste) * 100)) : 100;
      if (this.el.dashWasteVal && this.el.dashWasteBar) {
        this.el.dashWasteVal.textContent = `${wCap} / ${vWaste}`;
        this.el.dashWasteBar.style.width = `${wastePct}%`;
      }

      const setRate = (el, val, suffix = "/s") => {
        const sign = val >= 0 ? "+" : "";
        el.textContent = `${sign}${val.toFixed(1)}${suffix}`;
        el.classList.toggle("positive", val >= 0);
        el.classList.toggle("negative", val < 0);
      };

      setRate(this.el.dashWaterRate, flows.water);
      setRate(this.el.dashFoodRate, flows.food);
      this.el.dashEnergyRate.textContent = `${this.state.netEnergy >= 0 ? "+" : ""}${this.state.netEnergy} ⚡`;
      this.el.dashEnergyRate.classList.toggle("positive", this.state.netEnergy >= 0);
      this.el.dashEnergyRate.classList.toggle("negative", this.state.netEnergy < 0);
      setRate(this.el.dashMatRate, flows.wood + flows.materials);
      if (this.el.dashCoinsRate) setRate(this.el.dashCoinsRate, flows.coins || 0);
      if (this.el.dashJobsRate) {
        const emp = this.state.employmentPct ?? 100;
        this.el.dashJobsRate.textContent = `${emp}%`;
        this.el.dashJobsRate.classList.toggle("positive", emp >= 70);
        this.el.dashJobsRate.classList.toggle("negative", emp < 70);
      }
      if (this.el.ecoGrantBtn) {
        const lowFunds = (this.state.resources.coins ?? 120) < 25 || this.state.resources.wood < 12 || this.state.resources.materials < 10;
        this.el.ecoGrantBtn.classList.toggle("hidden", !lowFunds);
      }

      // Clear ecosystem warnings
      const warnings = [];
      if (this.state.resources.water < 15 || flows.water < -0.1) {
        warnings.push("⚠️ Water low — build a Rain Tower!");
      }
      if (this.state.resources.food < 15 || flows.food < -0.1) {
        warnings.push("⚠️ Food supply dipping — add an Organic Farm!");
      }
      if (this.state.netEnergy < 0) {
        warnings.push("⚠️ Energy deficit — build Solar Panels or Windmill!");
      }
      if (poll >= 40) {
        warnings.push("⚠️ Pollution rising — build Recycling Center or Compost!");
      }
      if (vWaste > wCap) {
        warnings.push(`⚠️ Unprocessed waste (${vWaste - wCap}) — add recycling capacity!`);
      }
      if ((this.state.deforestation || 0) >= 25) {
        warnings.push(`⚠️ Deforestation (${this.state.deforestation}%) — plant Tree Groves!`);
      }
      if (this.state.weather?.id === "storm") {
        warnings.push("⛈️ Storm active — Solar & open farms slowed (Wind +75%!)");
      }
      if ((this.state.overbuilding || 0) >= 6) {
        warnings.push("⚠️ Dense construction — add Flower Parks or Trees!");
      }
      if (bio < 65) {
        warnings.push("⚠️ Biodiversity dropping — add Honey Apiary or Parks!");
      }
      if (health < 65) {
        warnings.push("⚠️ Env. Health low — plant Tree Groves or upgrade!");
      }

      if (warnings.length === 0) {
        this.el.dashStatus.textContent = "Thriving";
        this.el.dashStatus.className = "dash-status good";
        this.el.dashWarnings.innerHTML = `<div class="warning-ok">✅ All village ecosystems are balanced!</div>`;
      } else {
        this.el.dashStatus.textContent = warnings.length >= 2 ? "Critical" : "Attention";
        this.el.dashStatus.className = `dash-status ${warnings.length >= 2 ? "danger" : "warn"}`;
        this.el.dashWarnings.innerHTML = warnings.map((w) => `<div class="warning-item">${w}</div>`).join("");
      }

      this.renderLevelGoals();
      this.renderChallenges();
    }

    renderLevelGoals() {
      if (!this.el.levelGoalsList || !this.el.levelGoalCount) return;
      const s = this.state;
      const titleEl = document.getElementById("level-goals-title");
      const legacyLeft = s.buildings.filter((b) => b.id === "legacy").length;
      const sustainableCount = s.buildings.filter((b) =>
        ["solar", "wind", "recycling", "biogas", "wastehub", "garden", "nursery"].includes(b.id)
      ).length;
      const upgradedTotal = s.buildings.filter((b) => (b.level || 1) >= 2).length;

      let g = [];
      if (s.level === 1) {
        if (titleEl) titleEl.textContent = "🎯 Level 1 Goals";
        g = [
          { label: "🪓 Gather 1 Tree/Rock", done: (s.gatheredCount || 0) >= 1, icon: "🪓", tip: "Resource Mgmt: Select Gather (2) and click a tree or mossy rock!" },
          { label: "🏡 Build 1 Eco Building", done: (s.builtCount || 0) >= 1, icon: "🏡", tip: "Construction: Pick any eco-building below and place it on the meadow!" },
          { label: "⬆️ Upgrade 1 Building", done: (s.upgradedCount || 0) >= 1, icon: "⬆️", tip: "Eco Growth: Click any building and tap Upgrade Eco in the Inspector!" },
          { label: "🧹 Clear 1 Building", done: (s.demolishedCount || 0) >= 1, icon: "🧹", tip: "Demolition: Select Clear (4) or click Demolish in Inspector for a 50% refund!" },
          { label: "🌿 Health ≥75% • Poll ≤25%", done: s.ecoScore >= 75 && s.pollution <= 25, icon: "♻️", tip: "Pollution Control: Keep Pollution ≤25% and Env. Health ≥75% with parks & recycling!" }
        ];
      } else if (s.level === 2) {
        if (titleEl) titleEl.textContent = "🎯 Level 2 Goals";
        g = [
          { label: `🧹 Clear Smokestacks (${legacyLeft} left)`, done: legacyLeft === 0, icon: "🏭", tip: "Level 2: Demolish the 2 grey Old Smokestacks & replace with clean energy!" },
          { label: `♻️ Eco Buildings (${sustainableCount}/5)`, done: sustainableCount >= 5, icon: "☀️", tip: "Sustainability: Build Solar, Wind, Recycling, Compost or Flower Parks!" },
          { label: "🌿 Health ≥80% • Poll ≤20%", done: s.ecoScore >= 80 && s.pollution <= 20, icon: "🌿", tip: "Balance: Expand recycling & parks to keep Pollution ≤20%!" },
          { label: "😊 Happy ≥80% • Waste 100%", done: (s.happiness ?? 0) >= 80 && s.wasteCapacity >= s.villageWaste, icon: "😊", tip: "Community: Keep villagers happy and all waste processed!" }
        ];
      } else {
        if (titleEl) titleEl.textContent = "🏆 Level 3 Victory Goals";
        const holdPct = Math.round((s.level3HoldProgress || 0) * 100);
        g = [
          { label: `🧹 Clear Smokestacks (${legacyLeft} left)`, done: legacyLeft === 0, icon: "🏭", tip: "Level 3: Remove all 3 polluting Old Smokestacks!" },
          { label: `⬆️ Upgrade 3 Bldgs (${upgradedTotal}/3)`, done: upgradedTotal >= 3, icon: "⬆️", tip: "Upgrades: Upgrade at least 3 eco buildings to Lv.2+!" },
          { label: "🌿 Health ≥88% • Poll ≤12%", done: s.ecoScore >= 88 && s.pollution <= 12, icon: "🌿", tip: "Sanctuary: Achieve peak clean air & Environmental Health!" },
          { label: "🦋 Bio ≥85% • Happy ≥85%", done: (s.biodiversity ?? 0) >= 85 && (s.happiness ?? 0) >= 85, icon: "🦋", tip: "Utopia: Add Apiaries, Parks & Tree Groves for peak Biodiversity & Joy!" },
          { label: `⏳ Sustain 1 Day (${holdPct}%)`, done: s.level3Done || holdPct >= 100, icon: "⏳", tip: "Hold all Level 3 targets steadily for 1 full day to win!" }
        ];
      }

      const doneCount = g.filter((x) => x.done).length;
      this.el.levelGoalCount.textContent = s.level3Done ? "Victory! 👑" : `${doneCount} / ${g.length}`;
      this.el.levelGoalsList.innerHTML = g.map((item) => `
        <div class="goal-item${item.done ? " done" : ""}">
          <span>${item.label}</span>
          <span>${item.done ? "✅" : "○"}</span>
        </div>
      `).join("");

      if (this.el.tipBanner && !s.tipDismissed) {
        const nextGoal = g.find((x) => !x.done);
        if (nextGoal && !s.level3Done) {
          this.el.tipIcon.textContent = nextGoal.icon;
          this.el.tipText.textContent = nextGoal.tip;
          this.el.tipBanner.classList.remove("hidden");
        } else {
          this.el.tipBanner.classList.add("hidden");
        }
      }
    }

    renderChallenges() {
      if (!this.el.challengesList || !this.el.challengesCount) return;
      const list = this.state.activeChallenges || [];
      this.el.challengesCount.textContent = `${list.length} Active`;
      if (list.length === 0) {
        this.el.challengesList.innerHTML = `<div class="warning-ok">🌱 No active crises — keep growing sustainably!</div>`;
        return;
      }
      this.el.challengesList.innerHTML = list.map((c) => `
        <div class="challenge-card">
          <div class="challenge-title">
            <span>${c.title}</span>
            <span>${c.progress}%</span>
          </div>
          <div class="challenge-conseq">Impact: ${c.consequence}</div>
          <div class="challenge-fix">Fix: ${c.fix}</div>
          <div class="recovery-track">
            <div class="recovery-fill" style="width: ${c.progress}%"></div>
          </div>
        </div>
      `).join("");
    }

    refreshToolButtons() {
      document.querySelectorAll(".tool-btn, .build-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.tool === this.state.activeTool);
      });
      document.querySelectorAll(".build-btn").forEach((btn) => {
        const def = CONFIG.BUILDINGS[btn.dataset.tool.split(":")[1]];
        btn.classList.toggle("unaffordable", !this.state.canAfford(def.cost));
      });
    }

    getTimePhaseLabel() {
      const p = this.state.dayProgress;
      if (p < 0.2) return "🌅 Rosy Dawn";
      if (p < 0.58) return "☀️ Sunlit Day";
      if (p < 0.76) return "🌇 Golden Dusk";
      return "🌙 Starlit Night";
    }

    openInspector(hit) {
      this.el.inspector.classList.remove("hidden");
      this.el.inspectorStats.innerHTML = "";
      this.el.inspectorActions.innerHTML = "";

      if (hit.kind === "building") {
        const b = hit.entity;
        const bDef = CONFIG.BUILDINGS[b.id];
        const level = b.level || 1;
        const ecoGain = bDef.ecoImpact + (level - 1) * 2;

        this.el.inspectorTitle.textContent = `${bDef.icon} ${bDef.name} (Lv.${level})`;
        this.el.inspectorDesc.textContent = bDef.desc;

        this.addStatRow("Purpose", bDef.popCap ? `Houses ${bDef.popCap} Villagers` : "Eco Infrastructure");
        if (bDef.energyUse > 0) {
          this.addStatRow("Consumption", `-${bDef.energyUse} ⚡ Energy`);
        } else if (bDef.energyUse < 0) {
          this.addStatRow("Clean Output", `+${Math.abs(bDef.energyUse)} ⚡ Energy`);
        } else {
          this.addStatRow("Consumption", "Zero Energy");
        }

        const prodEntries = Object.entries(bDef.produces);
        if (prodEntries.length > 0) {
          const mult = bDef.isAgri ? this.sim.getCropConditions(b).total : (1 + (level - 1) * 0.35);
          const prodText = prodEntries.map(([r, v]) => `+${(v * mult).toFixed(1)} ${r}`).join(", ");
          this.addStatRow("Production", prodText);
        }

        if (bDef.isAgri) {
          const cond = this.sim.getCropConditions(b);
          const pct = (val) => `${Math.round(val * 100)}%`;
          this.addStatRow("Soil Quality", pct(cond.soil));
          this.addStatRow("Water Supply", pct(cond.water));
          this.addStatRow("Weather", pct(cond.weather));
          this.addStatRow("Env. & Pollination", `${pct(cond.env)}${cond.pollinated ? " 🐝" : ""}`);
          this.addStatRow("Total Crop Yield", `${pct(cond.total)}`);
        }

        if (bDef.isWaste) {
          const cap = Math.round((bDef.wasteCapacity || 0) * (1 + (level - 1) * 0.45));
          const pCut = Math.round(Math.abs(bDef.pollutionDelta || 0) * (1 + (level - 1) * 0.3));
          this.addStatRow("Waste Capacity", `${cap} units`);
          this.addStatRow("Pollution Cut", `-${pCut}%`);
          this.addStatRow("Town Coverage", `${this.state.wasteCapacity} / ${this.state.villageWaste}`);
        }

        this.addStatRow("Eco Impact", `+${ecoGain} Harmony (Lv.${level}/3)`);

        // Upgrade Ecosystem Contribution button
        if (level < 3) {
          const upCost = this.sim.getUpgradeCost(b);
          const upText = Object.entries(upCost).map(([r, v]) => `${v}${r === "wood" ? "🪵" : "🪨"}`).join(" ");
          const upBtn = document.createElement("button");
          upBtn.className = "ctrl-btn";
          upBtn.style.background = "rgba(155, 224, 181, 0.55)";
          upBtn.textContent = `⬆️ Upgrade Eco (${upText})`;
          upBtn.addEventListener("click", () => {
            if (this.sim.upgradeBuilding(b)) {
              this.openInspector(hit);
            }
          });
          this.el.inspectorActions.appendChild(upBtn);
        } else {
          this.addStatRow("Eco Tier", "★ Maxed Harmony");
        }

        // Quick Construction shortcut
        const buildMoreBtn = document.createElement("button");
        buildMoreBtn.className = "ctrl-btn";
        buildMoreBtn.textContent = `🏗️ Build Another`;
        buildMoreBtn.addEventListener("click", () => {
          this.state.activeTool = `build:${b.id}`;
          this.state.relocatingBuilding = null;
          this.refreshToolButtons();
          this.showToast(`Click meadow to place another ${bDef.name}`);
        });
        this.el.inspectorActions.appendChild(buildMoreBtn);

        // Relocate Building action
        const moveBtn = document.createElement("button");
        moveBtn.className = "ctrl-btn";
        moveBtn.textContent = "🚚 Relocate (2🪵 2🪨)";
        moveBtn.addEventListener("click", () => {
          this.state.relocatingBuilding = b;
          this.state.activeTool = "relocate";
          this.el.inspector.classList.add("hidden");
          this.refreshToolButtons();
          this.showToast(`Click a valid spot to relocate ${bDef.name}`);
        });
        this.el.inspectorActions.appendChild(moveBtn);

        // Demolition action
        const clearBtn = document.createElement("button");
        clearBtn.className = "ctrl-btn danger";
        clearBtn.textContent = "🧹 Demolish (50% Refund)";
        clearBtn.addEventListener("click", () => {
          this.sim.demolishAt(b.x, b.y);
          this.state.selectedEntity = null;
          this.el.inspector.classList.add("hidden");
        });
        this.el.inspectorActions.appendChild(clearBtn);
      } else {
        const p = hit.entity;
        const isTree = p.type === "tree";
        this.el.inspectorTitle.textContent = isTree ? "🌳 Cartoon Tree" : "🪨 Mossy Rock";
        this.el.inspectorDesc.textContent = isTree
          ? "A lush, rounded meadow tree sheltering songbirds."
          : "A smooth, moss-topped boulder from the valley.";
        this.addStatRow("Yield", isTree ? "+14 Wood" : "+12 Stone");

        const gatherBtn = document.createElement("button");
        gatherBtn.className = "ctrl-btn";
        gatherBtn.textContent = isTree ? "🪓 Gather Wood" : "🪓 Gather Stone";
        gatherBtn.addEventListener("click", () => {
          this.sim.gatherAt(p.x, p.y);
          this.el.inspector.classList.add("hidden");
        });
        this.el.inspectorActions.appendChild(gatherBtn);
      }
    }

    addStatRow(label, value) {
      const row = document.createElement("div");
      row.className = "stat-row";
      row.innerHTML = `<span>${label}</span><strong>${value}</strong>`;
      this.el.inspectorStats.appendChild(row);
    }

    renderLogs() {
      this.el.logList.innerHTML = "";
      for (const entry of this.state.logs) {
        const li = document.createElement("li");
        li.innerHTML = `<span class="log-day">D${entry.day}</span>${entry.text}`;
        this.el.logList.appendChild(li);
      }
    }

    showToast(message, warn = false) {
      const toast = document.createElement("div");
      toast.className = `toast${warn ? " warn" : ""}`;
      toast.textContent = message;
      this.el.toastContainer.appendChild(toast);
      setTimeout(() => toast.remove(), 2650);
    }
  }

  /* ------------------------------------------------------------------------
     11. MenuManager — Main Menu, Sub-Panels & Settings
     ------------------------------------------------------------------------ */
  class MenuManager {
    constructor(game) {
      this.game = game;
      this.SETTINGS_KEY = "eco_village_settings_v1";

      this.el = {
        overlay: document.getElementById("main-menu"),
        home: document.getElementById("menu-home"),
        instructions: document.getElementById("menu-instructions"),
        settings: document.getElementById("menu-settings"),
        credits: document.getElementById("menu-credits"),
        saveHint: document.getElementById("menu-save-hint"),
        defaultSpeed: document.getElementById("set-default-speed"),
        ambientLife: document.getElementById("set-ambient-life"),
        sunlight: document.getElementById("set-sunlight"),
        hudPanels: [
          document.getElementById("top-hud"),
          document.getElementById("eco-dashboard"),
          document.getElementById("event-log-panel"),
          document.getElementById("bottom-hud"),
          document.getElementById("guided-tip-banner")
        ]
      };

      this.loadSettings();
      this.bindEvents();
      this.refreshSaveHint();
    }

    loadSettings() {
      const defaults = { defaultSpeed: 1, ambientLife: true, sunlight: true, musicMute: false, musicVolume: 35 };
      try {
        const saved = JSON.parse(localStorage.getItem(this.SETTINGS_KEY) || "null");
        this.game.state.settings = { ...defaults, ...saved };
      } catch {
        this.game.state.settings = defaults;
      }

      const s = this.game.state.settings;
      this.el.defaultSpeed.value = String(s.defaultSpeed);
      this.el.ambientLife.checked = s.ambientLife;
      this.el.sunlight.checked = s.sunlight;

      const muteEl = document.getElementById("set-music-mute");
      const volEl = document.getElementById("set-music-volume");
      const volLbl = document.getElementById("set-volume-label");
      const hudBtn = document.getElementById("btn-toggle-music");
      if (muteEl) muteEl.checked = Boolean(s.musicMute);
      if (volEl) volEl.value = String(s.musicVolume ?? 35);
      if (volLbl) volLbl.textContent = `${s.musicVolume ?? 35}%`;
      if (hudBtn) hudBtn.textContent = s.musicMute ? "🔇" : "🔊";

      this.game.audio?.setPreferences(Boolean(s.musicMute), (s.musicVolume ?? 35) / 100);
    }

    saveSettings() {
      localStorage.setItem(this.SETTINGS_KEY, JSON.stringify(this.game.state.settings));
    }

    refreshSaveHint() {
      const hasSave = Boolean(localStorage.getItem(CONFIG.STORAGE_KEY));
      this.el.saveHint.classList.toggle("hidden", !hasSave);
    }

    showPanel(panelName) {
      [this.el.home, this.el.instructions, this.el.settings, this.el.credits].forEach((p) => {
        p.classList.add("hidden");
      });
      const target = this.el[panelName] || this.el.home;
      target.classList.remove("hidden");
    }

    bindEvents() {
      document.getElementById("btn-menu-play").addEventListener("click", () => {
        this.game.startGame();
      });
      document.getElementById("btn-menu-instructions").addEventListener("click", () => this.showPanel("instructions"));
      document.getElementById("btn-menu-settings").addEventListener("click", () => this.showPanel("settings"));
      document.getElementById("btn-menu-credits").addEventListener("click", () => this.showPanel("credits"));

      document.querySelectorAll("[data-menu-back]").forEach((btn) => {
        btn.addEventListener("click", () => this.showPanel("home"));
      });

      this.el.defaultSpeed.addEventListener("change", (e) => {
        this.game.state.settings.defaultSpeed = Number(e.target.value);
        this.saveSettings();
      });
      this.el.ambientLife.addEventListener("change", (e) => {
        this.game.state.settings.ambientLife = e.target.checked;
        this.saveSettings();
      });
      this.el.sunlight.addEventListener("change", (e) => {
        this.game.state.settings.sunlight = e.target.checked;
        this.saveSettings();
      });

      const muteEl = document.getElementById("set-music-mute");
      const volEl = document.getElementById("set-music-volume");
      const volLbl = document.getElementById("set-volume-label");
      const hudBtn = document.getElementById("btn-toggle-music");

      const syncAudioUI = () => {
        const s = this.game.state.settings;
        if (muteEl) muteEl.checked = Boolean(s.musicMute);
        if (volLbl) volLbl.textContent = `${s.musicVolume ?? 35}%`;
        if (hudBtn) hudBtn.textContent = s.musicMute ? "🔇" : "🔊";
        this.game.audio?.setPreferences(Boolean(s.musicMute), (s.musicVolume ?? 35) / 100);
      };

      muteEl?.addEventListener("change", (e) => {
        this.game.state.settings.musicMute = e.target.checked;
        this.saveSettings();
        syncAudioUI();
      });
      volEl?.addEventListener("input", (e) => {
        this.game.state.settings.musicVolume = Number(e.target.value);
        if (this.game.state.settings.musicVolume > 0 && this.game.state.settings.musicMute) {
          this.game.state.settings.musicMute = false;
        }
        this.saveSettings();
        syncAudioUI();
      });
      hudBtn?.addEventListener("click", () => {
        this.game.audio?.unlock();
        this.game.state.settings.musicMute = !this.game.state.settings.musicMute;
        this.saveSettings();
        syncAudioUI();
      });

      document.getElementById("btn-menu-clear-save").addEventListener("click", () => {
        localStorage.removeItem(CONFIG.STORAGE_KEY);
        this.game.state.reset(true);
        this.game.sim.recalculateStats();
        this.refreshSaveHint();
        this.game.ui.showToast("Saved village cleared!");
      });
    }

    hideMenu() {
      this.el.overlay.classList.add("menu-closing");
      this.el.hudPanels.forEach((p) => p.classList.remove("hud-hidden"));
    }

    openMenu() {
      this.refreshSaveHint();
      this.showPanel("home");
      this.el.overlay.classList.remove("menu-closing");
      this.el.hudPanels.forEach((p) => p.classList.add("hud-hidden"));
      document.getElementById("inspector-panel").classList.add("hidden");
    }
  }

  /* ------------------------------------------------------------------------
     11b. AudioManager — Peaceful Countryside Guitar, Piano, Birdsong & Breeze
     ------------------------------------------------------------------------ */
  class AudioManager {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.breezeGain = null;
      this.started = false;
      this.muted = false;
      this.volume = 0.35;
      this.loopTimer = null;
      this.birdTimer = null;
      this.step = 0;

      // Warm G-major pastoral chord progression (Hz): G, Em, C, D
      this.chords = [
        [196.0, 246.94, 293.66, 392.0],
        [164.81, 196.0, 246.94, 329.63],
        [130.81, 196.0, 246.94, 329.63],
        [146.83, 220.0, 293.66, 369.99]
      ];
      this.melody = [587.33, 659.25, 587.33, 493.88, 523.25, 493.88, 440.0, 392.0];
    }

    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : this.volume * 0.45;
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      if (!this.started) {
        this.started = true;
        this.startNatureBreeze();
        this.startMusicLoop();
        this.startBirdsong();
      }
    }

    setPreferences(muted, volume) {
      this.muted = muted;
      this.volume = Math.max(0, Math.min(1, volume));
      if (this.masterGain && this.ctx) {
        const target = this.muted ? 0 : this.volume * 0.45;
        this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
      }
    }

    startNatureBreeze() {
      const bufferSize = this.ctx.sampleRate * 3;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 0.8;
      }

      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 340;

      this.breezeGain = this.ctx.createGain();
      this.breezeGain.gain.value = 0.06;

      source.connect(filter);
      filter.connect(this.breezeGain);
      this.breezeGain.connect(this.masterGain);
      source.start();
    }

    playPluck(freq, time, duration = 2.1, gainVal = 0.09) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, time);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1400, time);
      filter.frequency.exponentialRampToValueAtTime(380, time + duration);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(gainVal, time + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(time);
      osc.stop(time + duration + 0.05);
    }

    playPiano(freq, time, duration = 2.8, gainVal = 0.055) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, time);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(gainVal, time + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(time);
      osc.stop(time + duration + 0.05);
    }

    startMusicLoop() {
      const beatMs = 950;
      const playStep = () => {
        if (!this.ctx || this.ctx.state !== "running") return;
        const now = this.ctx.currentTime;
        const chordIdx = Math.floor(this.step / 4) % this.chords.length;
        const noteIdx = this.step % 4;
        const chord = this.chords[chordIdx];

        // Gentle acoustic guitar arpeggio
        this.playPluck(chord[noteIdx], now, 2.2, 0.085);
        // Soft felt piano note on every 2nd beat
        if (this.step % 2 === 0) {
          const mNote = this.melody[Math.floor(this.step / 2) % this.melody.length];
          this.playPiano(mNote, now + 0.12, 3.0, 0.05);
        }
        this.step++;
      };
      playStep();
      this.loopTimer = setInterval(playStep, beatMs);
    }

    startBirdsong() {
      const chirp = () => {
        if (this.ctx && this.ctx.state === "running" && Math.random() < 0.7) {
          const now = this.ctx.currentTime;
          const base = 1850 + Math.random() * 650;
          const count = Math.random() < 0.5 ? 2 : 1;
          for (let i = 0; i < count; i++) {
            const t = now + i * 0.16;
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(base, t);
            osc.frequency.exponentialRampToValueAtTime(base * 1.28, t + 0.07);
            osc.frequency.exponentialRampToValueAtTime(base * 0.95, t + 0.13);

            g.gain.setValueAtTime(0.0001, t);
            g.gain.linearRampToValueAtTime(0.028, t + 0.02);
            g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);

            osc.connect(g);
            g.connect(this.masterGain);
            osc.start(t);
            osc.stop(t + 0.15);
          }
        }
        this.birdTimer = setTimeout(chirp, 3800 + Math.random() * 4800);
      };
      this.birdTimer = setTimeout(chirp, 2400);
    }
  }

  /* ------------------------------------------------------------------------
     12. Game — Bootstrap & Main Loop
     ------------------------------------------------------------------------ */
  class Game {
    constructor() {
      this.canvas = document.getElementById("game-canvas");
      this.bus = new EventBus();
      this.audio = new AudioManager();
      this.state = new GameState(this.bus);
      this.state.isPlaying = false;
      this.sim = new SimulationSystem(this.state, this.bus);
      this.renderer = new Renderer(this.canvas, this.state, this.sim);
      this.input = new InputHandler(this.canvas, this.state, this.renderer, this.sim, this.bus);
      this.ui = new UIManager(this.state, this.sim, this.input, this.bus);
      this.menu = new MenuManager(this);
      this.initialized = false;

      // Unlock soothing countryside music on first user gesture
      const unlockOnce = () => {
        this.audio.unlock();
        window.removeEventListener("pointerdown", unlockOnce);
        window.removeEventListener("keydown", unlockOnce);
      };
      window.addEventListener("pointerdown", unlockOnce);
      window.addEventListener("keydown", unlockOnce);

      this.bus.on("menu:open", () => this.returnToMenu());
      window.addEventListener("resize", () => this.renderer.resize());

      this.lastTime = performance.now();
      requestAnimationFrame((t) => this.loop(t));
    }

    startGame() {
      this.audio.unlock();
      if (!this.initialized) {
        this.loadSavedState();
        this.state.speed = this.state.settings?.defaultSpeed || 1;
        this.initialized = true;
      }
      this.state.isPlaying = true;
      this.menu.hideMenu();
      this.ui.refresh();
    }

    returnToMenu() {
      this.state.isPlaying = false;
      this.menu.openMenu();
    }

    loadSavedState() {
      const saved = localStorage.getItem(CONFIG.STORAGE_KEY);
      if (saved) {
        try {
          if (this.state.deserialize(saved)) {
            this.ui.showToast("Welcome back to your Eco Village!");
          }
        } catch {
          localStorage.removeItem(CONFIG.STORAGE_KEY);
        }
      }
      this.sim.recalculateStats();
      this.ui.refresh();
    }

    loop(now) {
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;

      if (this.state.isPlaying) {
        this.input.update(dt);
      }
      this.sim.update(dt);
      this.renderer.render(dt);

      requestAnimationFrame((t) => this.loop(t));
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    window.ecoVillageGame = new Game();
  });
})();
