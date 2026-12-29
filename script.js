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
      wood: 55,
      materials: 35,
      food: 40,
      water: 40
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
        produces: {}
      },
      farm: {
        id: "farm",
        name: "Organic Farm",
        icon: "🌾",
        radius: 40,
        desc: "Curved garden beds with plump veggies & golden wheat. Thrives near the river.",
        cost: { wood: 14, materials: 4 },
        popCap: 0,
        energyUse: 0,
        ecoImpact: 3,
        produces: { food: 3 }
      },
      garden: {
        id: "garden",
        name: "Flower Park",
        icon: "🌸",
        radius: 36,
        desc: "A cheerful pastel blossom circle with a birdbath. Boosts Eco Harmony.",
        cost: { wood: 10, materials: 8 },
        popCap: 0,
        energyUse: 0,
        ecoImpact: 7,
        produces: { food: 1 }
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
        produces: { water: 3 }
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
        produces: {}
      },
      nursery: {
        id: "nursery",
        name: "Tree Grove",
        icon: "🌲",
        radius: 36,
        desc: "Adorable sapling nursery that restores Eco Harmony & yields Wood.",
        cost: { wood: 10, materials: 6 },
        popCap: 0,
        energyUse: 0,
        ecoImpact: 6,
        produces: { wood: 2 }
      },
      compost: {
        id: "compost",
        name: "Eco Compost",
        icon: "♻️",
        radius: 30,
        desc: "Tidy rounded recycling bins turning leaves into Materials & Eco Health.",
        cost: { wood: 12, materials: 8 },
        popCap: 0,
        energyUse: 1,
        ecoImpact: 5,
        produces: { materials: 2 }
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
        produces: { food: 1, water: 1 }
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

      // Pre-connected starter village: houses, farms, gardens & clean energy along curved roads
      const starterLayout = [
        { id: "hall", x: 1200, y: 605 },
        { id: "garden", x: 1335, y: 645 },
        { id: "cottage", x: 1035, y: 515 },
        { id: "cottage", x: 880, y: 465 },
        { id: "cottage", x: 1475, y: 500 },
        { id: "farm", x: 645, y: 830 },
        { id: "farm", x: 965, y: 1185 },
        { id: "harvester", x: 1255, y: 925 },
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
        phase: Math.random() * Math.PI * 2
      }));
      this.nextBuildingId = this.buildings.length + 1;

      // Clear any natural props overlapping starter buildings
      this.props = this.props.filter((p) =>
        !this.buildings.some((b) => Math.hypot(b.x - p.x, b.y - p.y) < CONFIG.BUILDINGS[b.id].radius + p.radius + 14)
      );

      this.resources = { ...CONFIG.INITIAL_RESOURCES };
      this.population = 5; // 3 original tiny villagers + 2 more = 5 tiny people strolling!
      this.popCap = 11;
      this.netEnergy = 0;
      this.ecoScore = 94;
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

      // Adorable animated cartoon player explorer
      this.player = {
        x: 1200,
        y: 775,
        vx: 0,
        vy: 0,
        facing: 1,
        walkPhase: 0,
        idlePhase: 0,
        joyX: 0,
        joyY: 0,
        moveTarget: null,
        nearby: null,
        reaction: null,
        autoReactCooldown: 0,
        speed: 148
      };

      this.birds = this.createBirds(8);
      this.clouds = this.createClouds(7);
      this.particles = [];
      this.floatingTexts = [];
      this.logs = [
        { day: 1, text: "Welcome! 5 tiny villagers are strolling your connected cartoon village." }
      ];

      this.camera = {
        x: WorldGeometry.PLAZA.x,
        y: WorldGeometry.PLAZA.y + 40,
        zoom: 0.92
      };

      if (emit) {
        this.bus.emit("state:reset");
        this.bus.emit("ui:refresh");
      }
    }

    createVillager(x, y) {
      const outfits = [CONFIG.PALETTE.pastelPink, CONFIG.PALETTE.pastelSky, CONFIG.PALETTE.pastelButter, CONFIG.PALETTE.pastelLavender];
      const hats = ["#e58f7c", "#6eb57c", "#f0c869", "#7faed1"];
      const idx = Math.floor(Math.random() * outfits.length);
      return {
        x,
        y,
        targetX: x,
        targetY: y,
        waitTimer: Math.random() * 1.5,
        outfit: outfits[idx],
        hat: hats[idx],
        speed: 38 + Math.random() * 16,
        phase: Math.random() * Math.PI * 2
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
      if (this.state.isPlaying) {
        this.updatePlayer(dt);
      }
      if (this.state.speed === 0) return;

      const simDt = dt * this.state.speed;
      this.updateVillagers(simDt);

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

    updatePlayer(dt) {
      const p = this.state.player;
      p.idlePhase += dt * 3.2;
      if (p.autoReactCooldown > 0) p.autoReactCooldown -= dt;
      if (p.reaction) {
        p.reaction.timer -= dt;
        if (p.reaction.timer <= 0) p.reaction = null;
      }

      let moveX = p.joyX;
      let moveY = p.joyY;

      if (Math.hypot(moveX, moveY) > 0.08) {
        p.moveTarget = null;
      } else if (p.moveTarget) {
        const dx = p.moveTarget.x - p.x;
        const dy = p.moveTarget.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 10) {
          p.moveTarget = null;
          moveX = 0;
          moveY = 0;
        } else {
          moveX = dx / dist;
          moveY = dy / dist;
        }
      }

      const mag = Math.hypot(moveX, moveY);
      if (mag > 0.05) {
        const nx = moveX / Math.max(1, mag);
        const ny = moveY / Math.max(1, mag);
        const targetVx = nx * p.speed * Math.min(1, mag);
        const targetVy = ny * p.speed * Math.min(1, mag);
        p.vx += (targetVx - p.vx) * Math.min(1, dt * 12);
        p.vy += (targetVy - p.vy) * Math.min(1, dt * 12);
        if (Math.abs(p.vx) > 6) p.facing = p.vx >= 0 ? 1 : -1;
        p.walkPhase += dt * 11 * Math.min(1, mag);
      } else {
        p.vx *= Math.max(0, 1 - dt * 12);
        p.vy *= Math.max(0, 1 - dt * 12);
      }

      let nextX = p.x + p.vx * dt;
      let nextY = p.y + p.vy * dt;

      // Natural sliding collision against buildings, trees, rocks & river (bridges passable)
      for (const b of this.state.buildings) {
        const minD = CONFIG.BUILDINGS[b.id].radius + 12;
        const dx = nextX - b.x;
        const dy = nextY - b.y;
        const d = Math.hypot(dx, dy);
        if (d > 0 && d < minD) {
          nextX = b.x + (dx / d) * minD;
          nextY = b.y + (dy / d) * minD;
        }
      }

      for (const prop of this.state.props) {
        const minD = prop.radius + 8;
        const dx = nextX - prop.x;
        const dy = nextY - prop.y;
        const d = Math.hypot(dx, dy);
        if (d > 0 && d < minD) {
          nextX = prop.x + (dx / d) * minD;
          nextY = prop.y + (dy / d) * minD;
        }
      }

      if (!WorldGeometry.isOnBridge(nextX, nextY) && WorldGeometry.isNearRiver(nextX, nextY, 6)) {
        const ry = WorldGeometry.riverY(nextX);
        const safeOffset = WorldGeometry.RIVER_HALF_WIDTH + 6;
        nextY = nextY < ry ? ry - safeOffset : ry + safeOffset;
      }

      p.x = Math.max(50, Math.min(CONFIG.WORLD_W - 50, nextX));
      p.y = Math.max(50, Math.min(CONFIG.WORLD_H - 50, nextY));

      // Smooth camera follow while player is moving
      if (Math.hypot(p.vx, p.vy) > 12) {
        this.state.camera.x += (p.x - this.state.camera.x) * Math.min(1, dt * 4.5);
        this.state.camera.y += (p.y - this.state.camera.y) * Math.min(1, dt * 4.5);
      }

      this.detectNearbyInteraction();
    }

    detectNearbyInteraction() {
      const p = this.state.player;
      let best = null;
      let bestDist = 72;

      for (const v of this.state.villagers) {
        const d = Math.hypot(v.x - p.x, v.y - p.y);
        if (d < bestDist) {
          bestDist = d;
          best = { kind: "npc", target: v, icon: "👋", label: "Wave" };
        }
      }

      for (const b of this.state.buildings) {
        const r = CONFIG.BUILDINGS[b.id].radius;
        const d = Math.hypot(b.x - p.x, b.y - p.y) - r;
        if (d < 44 && d < bestDist) {
          bestDist = d;
          const def = CONFIG.BUILDINGS[b.id];
          best = { kind: "building", target: b, icon: def.icon, label: "Visit" };
        }
      }

      for (const prop of this.state.props) {
        const d = Math.hypot(prop.x - p.x, prop.y - p.y) - prop.radius;
        if (d < 40 && d < bestDist) {
          bestDist = d;
          best = {
            kind: "prop",
            target: prop,
            icon: prop.type === "tree" ? "🌳" : "🪨",
            label: prop.type === "tree" ? "Gather" : "Collect"
          };
        }
      }

      if (!best && WorldGeometry.isNearRiver(p.x, p.y, 26)) {
        best = { kind: "river", target: null, icon: "🌊", label: "Skip Stone" };
      }

      p.nearby = best;

      // Natural ambient reaction to weather/events or passing NPCs
      if (!p.reaction && p.autoReactCooldown <= 0) {
        if (best?.kind === "npc") {
          p.reaction = { icon: "💛", timer: 1.6 };
          p.autoReactCooldown = 6;
        } else if (this.state.activeEvent?.id === "birds") {
          p.reaction = { icon: "🎵", timer: 2.0 };
          p.autoReactCooldown = 9;
        }
      }

      this.bus.emit("player:nearby", best);
    }

    triggerPlayerInteract() {
      const p = this.state.player;
      const near = p.nearby;
      if (!near) {
        p.reaction = { icon: "✨", timer: 1.3 };
        this.state.spawnParticles(p.x, p.y - 10, CONFIG.PALETTE.pastelButter, 8);
        return;
      }

      if (near.kind === "npc") {
        p.reaction = { icon: "👋", timer: 1.8 };
        near.target.waitTimer = 2.0;
        this.state.spawnParticles(near.target.x, near.target.y - 12, CONFIG.PALETTE.pastelPink, 8);
        this.state.addFloatingText(near.target.x, near.target.y - 24, "Hello! 💛", "#d96b62");
      } else if (near.kind === "building") {
        const def = CONFIG.BUILDINGS[near.target.id];
        p.reaction = { icon: def.icon, timer: 1.8 };
        this.state.spawnParticles(near.target.x, near.target.y - 10, CONFIG.PALETTE.pastelMint, 10);
        this.state.addFloatingText(near.target.x, near.target.y - 34, `Visiting ${def.name}`, "#468a54");
      } else if (near.kind === "prop") {
        p.reaction = { icon: "🪓", timer: 1.2 };
        this.gatherAt(near.target.x, near.target.y);
      } else if (near.kind === "river") {
        p.reaction = { icon: "💧", timer: 1.5 };
        this.state.spawnParticles(p.x, WorldGeometry.riverY(p.x), CONFIG.PALETTE.riverRipple, 10);
        this.state.addFloatingText(p.x, p.y - 24, "Splash! 🌊", "#3694ab");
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
        c.x += c.speed * dt;
        if (c.x > CONFIG.WORLD_W + 220) c.x = -220;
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
    }

    updateVillagers(dt) {
      const roadNodes = [WorldGeometry.PLAZA, ...WorldGeometry.ROAD_PATHS.flat()];

      for (const v of this.state.villagers) {
        v.phase += dt * 7;
        const dx = v.targetX - v.x;
        const dy = v.targetY - v.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 8) {
          v.waitTimer -= dt;
          if (v.waitTimer <= 0) {
            v.waitTimer = 0.9 + Math.random() * 2.2;
            if (this.state.buildings.length > 0 && Math.random() < 0.45) {
              const b = this.state.buildings[Math.floor(Math.random() * this.state.buildings.length)];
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

    onNewDay() {
      this.state.day++;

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

    processEconomyTick() {
      const gain = { wood: 0, materials: 0, food: 0, water: 0 };
      const evEffect = this.state.activeEvent?.effect || null;

      for (const b of this.state.buildings) {
        const def = CONFIG.BUILDINGS[b.id];
        const mult = this.getBuildingMultiplier(b, evEffect);
        for (const [res, amt] of Object.entries(def.produces)) {
          gain[res] = (gain[res] || 0) + amt * 0.2 * mult;
        }
      }

      const popUse = this.state.population * 0.06;
      this.state.resources.wood += gain.wood;
      this.state.resources.materials += gain.materials;
      this.state.resources.food = Math.max(0, this.state.resources.food + gain.food - popUse);
      this.state.resources.water = Math.max(0, this.state.resources.water + gain.water - popUse);

      this.recalculateStats();
      this.bus.emit("ui:refresh");
    }

    getBuildingMultiplier(b, evEffect) {
      let mult = 1.0;
      const nearRiver = WorldGeometry.isNearRiver(b.x, b.y, 95);
      if (b.id === "farm") {
        if (nearRiver) mult += 0.35;
        if (evEffect === "waterBoost") mult += 0.4;
      } else if (b.id === "harvester") {
        if (nearRiver) mult += 0.5;
        if (evEffect === "waterBoost") mult += 0.4;
      } else if (b.id === "solar" && evEffect === "solarBoost") {
        mult += 0.5;
      } else if (b.id === "wind" && evEffect === "windBoost") {
        mult += 0.5;
      }
      return mult;
    }

    recalculateStats() {
      let popCap = 3; // Base town plaza capacity for initial 3 villagers
      let energyNet = 0;
      let buildingEco = 0;
      const evEffect = this.state.activeEvent?.effect || null;

      for (const b of this.state.buildings) {
        const def = CONFIG.BUILDINGS[b.id];
        popCap += def.popCap;
        if (def.energyUse < 0) {
          energyNet += Math.abs(def.energyUse) * this.getBuildingMultiplier(b, evEffect);
        } else {
          energyNet -= def.energyUse;
        }
        buildingEco += def.ecoImpact;
      }

      const treeCount = this.state.props.filter((p) => p.type === "tree").length;
      this.state.popCap = popCap;
      this.state.netEnergy = Math.round(energyNet);

      const baseEco = 58 + Math.min(22, treeCount * 0.45) + Math.min(30, buildingEco * 0.85);
      const energyPenalty = this.state.netEnergy < 0 ? Math.abs(this.state.netEnergy) * 3 : 0;
      const eventBonus = evEffect === "ecoBoost" ? 6 : 0;
      this.state.ecoScore = Math.max(0, Math.min(100, Math.round(baseEco - energyPenalty + eventBonus)));
    }

    canPlaceBuilding(x, y, buildingId) {
      const def = CONFIG.BUILDINGS[buildingId];
      if (!def) return { ok: false, reason: "Invalid building." };
      if (x < 60 || x > CONFIG.WORLD_W - 60 || y < 60 || y > CONFIG.WORLD_H - 60) {
        return { ok: false, reason: "Stay inside the meadow valley." };
      }
      if (WorldGeometry.isNearRiver(x, y, def.radius * 0.6)) {
        return { ok: false, reason: "Too close to the flowing river." };
      }
      if (WorldGeometry.isNearRoad(x, y, def.radius * 0.65)) {
        return { ok: false, reason: "Keep curved town roads clear." };
      }
      for (const b of this.state.buildings) {
        const otherDef = CONFIG.BUILDINGS[b.id];
        if (Math.hypot(b.x - x, b.y - y) < def.radius + otherDef.radius + 8) {
          return { ok: false, reason: "Too close to another building." };
        }
      }
      for (const p of this.state.props) {
        if (Math.hypot(p.x - x, p.y - y) < def.radius + p.radius * 0.7) {
          return { ok: false, reason: "Clear trees or rocks first." };
        }
      }
      if (!this.state.canAfford(def.cost)) {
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
        phase: Math.random() * Math.PI * 2
      });

      this.state.spawnParticles(x, y, CONFIG.PALETTE.pastelMint, 12);
      this.state.addFloatingText(x, y - 34, `+ ${def.name}`, "#3f7d47");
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

      this.state.spawnParticles(prop.x, prop.y, CONFIG.PALETTE.pastelButter, 12);
      this.state.addFloatingText(prop.x, prop.y - 24, `+${amt} ${res}`, "#8f6218");
      this.recalculateStats();
      this.bus.emit("ui:refresh");
      return true;
    }

    demolishAt(x, y) {
      const hit = this.findEntityAt(x, y);
      if (!hit || hit.kind !== "building") {
        this.bus.emit("toast", { message: "Click a building to clear it.", warn: true });
        return false;
      }

      const b = hit.entity;
      const def = CONFIG.BUILDINGS[b.id];
      for (const [res, amt] of Object.entries(def.cost)) {
        this.state.resources[res] += Math.floor(amt * 0.5);
      }

      const idx = this.state.buildings.indexOf(b);
      if (idx !== -1) this.state.buildings.splice(idx, 1);

      this.state.spawnParticles(b.x, b.y, CONFIG.PALETTE.pastelPink, 10);
      this.state.addFloatingText(b.x, b.y - 28, `Cleared ${def.name}`, "#b3554b");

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

      const r = CONFIG.BUILDINGS[b.id].radius;
      ctx.fillStyle = CONFIG.PALETTE.shadow;
      ctx.beginPath();
      ctx.ellipse(2, 12, r * 0.9, r * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();

      switch (b.id) {
        case "cottage": this.drawCottage(ctx, time, b.phase); break;
        case "farm": this.drawFarm(ctx); break;
        case "garden": this.drawGarden(ctx, time); break;
        case "harvester": this.drawHarvester(ctx, time); break;
        case "solar": this.drawSolar(ctx); break;
        case "wind": this.drawWind(ctx, time, b.phase); break;
        case "nursery": this.drawNursery(ctx, time); break;
        case "compost": this.drawCompost(ctx); break;
        case "hall": this.drawHall(ctx, time); break;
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

    drawFarm(ctx) {
      ctx.strokeStyle = CONFIG.PALETTE.outline;
      ctx.lineWidth = 2;

      // Soft rounded earth patch
      ctx.fillStyle = "#b58b63";
      this.drawRoundedRect(ctx, -30, -14, 60, 28, 12);
      ctx.fill();
      ctx.stroke();

      // Plump green crops & golden wheat
      for (let row = -6; row <= 6; row += 6) {
        for (let cx = -20; cx <= 20; cx += 10) {
          ctx.fillStyle = row === 0 ? "#fae084" : "#76c96b";
          ctx.beginPath();
          ctx.arc(cx, row, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Cute tiny barn corner
      ctx.fillStyle = "#f29d8f";
      this.drawRoundedRect(ctx, -26, -24, 18, 14, 4);
      ctx.fill();
      ctx.stroke();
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

    drawCompost(ctx) {
      ctx.strokeStyle = CONFIG.PALETTE.outline;
      ctx.lineWidth = 2;

      ctx.fillStyle = "#c29b70";
      this.drawRoundedRect(ctx, -18, -8, 16, 18, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#85cf8f";
      this.drawRoundedRect(ctx, 2, -8, 16, 18, 5);
      ctx.fill();
      ctx.stroke();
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
    },

    drawPlayer(ctx, player, time, state) {
      const isMoving = Math.hypot(player.vx, player.vy) > 10;
      const bounce = isMoving ? Math.abs(Math.sin(player.walkPhase)) * 3.2 : Math.sin(player.idlePhase) * 0.9;
      const footSwing = isMoving ? Math.sin(player.walkPhase) * 3.5 : 0;

      ctx.save();
      ctx.translate(player.x, player.y);

      // Gentle oval shadow
      ctx.fillStyle = CONFIG.PALETTE.shadow;
      ctx.beginPath();
      ctx.ellipse(0, 8, 8.5, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Little swinging explorer boots
      ctx.fillStyle = "#7a553a";
      ctx.beginPath();
      ctx.arc(-3.5, 5 + footSwing * 0.5, 2.6, 0, Math.PI * 2);
      ctx.arc(3.5, 5 - footSwing * 0.5, 2.6, 0, Math.PI * 2);
      ctx.fill();

      // Plump pastel mint-teal tunic
      ctx.strokeStyle = CONFIG.PALETTE.outline;
      ctx.lineWidth = 1.8;
      ctx.fillStyle = "#6fd4a4";
      this.drawRoundedRect(ctx, -7, -6 - bounce, 14, 12, 6);
      ctx.fill();
      ctx.stroke();

      // Cozy pastel coral scarf
      ctx.fillStyle = CONFIG.PALETTE.pastelPink;
      this.drawRoundedRect(ctx, -6, -7 - bounce, 12, 4, 2);
      ctx.fill();

      // Round expressive head
      ctx.fillStyle = "#ffe3c6";
      ctx.beginPath();
      ctx.arc(0, -13 - bounce, 6.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Blinking cute eyes & rosy cheeks
      const blink = Math.sin(time * 1.3) > 0.97;
      const eyeOffset = player.facing * 1.6;
      ctx.fillStyle = "#3f362c";
      if (blink) {
        ctx.fillRect(-3 + eyeOffset, -13.5 - bounce, 2, 1);
        ctx.fillRect(1.5 + eyeOffset, -13.5 - bounce, 2, 1);
      } else {
        ctx.beginPath();
        ctx.arc(-2.2 + eyeOffset, -13.2 - bounce, 1.1, 0, Math.PI * 2);
        ctx.arc(2.4 + eyeOffset, -13.2 - bounce, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(245, 169, 169, 0.65)";
      ctx.beginPath();
      ctx.arc(-4 + eyeOffset, -11.2 - bounce, 1.5, 0, Math.PI * 2);
      ctx.arc(4 + eyeOffset, -11.2 - bounce, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Adorable pastel buttercup cap + little leaf sprout
      ctx.fillStyle = CONFIG.PALETTE.pastelButter;
      ctx.beginPath();
      ctx.arc(0, -16.5 - bounce, 6.2, Math.PI, 0);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#68b86a";
      ctx.beginPath();
      ctx.ellipse(2, -23.5 - bounce, 3.2, 1.8, -0.4, 0, Math.PI * 2);
      ctx.fill();

      // Cute pastel umbrella during Spring Shower!
      if (state.activeEvent?.id === "rain") {
        ctx.strokeStyle = "#8c5e3b";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(6, -8 - bounce);
        ctx.lineTo(6, -27 - bounce);
        ctx.stroke();

        ctx.fillStyle = CONFIG.PALETTE.pastelSky;
        ctx.strokeStyle = CONFIG.PALETTE.outline;
        ctx.beginPath();
        ctx.arc(6, -26 - bounce, 12, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Expressive floating reaction bubble
      if (player.reaction) {
        ctx.fillStyle = "rgba(255, 250, 240, 0.94)";
        ctx.strokeStyle = CONFIG.PALETTE.outline;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, -34 - bounce, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = "12px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(player.reaction.icon, 0, -33.5 - bounce);
      }

      ctx.restore();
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

      // Seamless lush green meadow base
      ctx.fillStyle = CONFIG.PALETTE.grassBase;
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

      // 6. Depth-sorted Trees, Rocks, Buildings, Tiny Villagers & Player Character
      const drawables = [];
      for (const p of this.state.props) drawables.push({ y: p.y, kind: "prop", data: p });
      for (const b of this.state.buildings) drawables.push({ y: b.y, kind: "building", data: b });
      for (const v of this.state.villagers) drawables.push({ y: v.y, kind: "villager", data: v });
      if (this.state.player) drawables.push({ y: this.state.player.y, kind: "player", data: this.state.player });
      drawables.sort((a, b) => a.y - b.y);

      for (const item of drawables) {
        if (item.kind === "prop") {
          if (item.data.type === "tree") CartoonArt.drawTree(ctx, item.data, this.time);
          else CartoonArt.drawRock(ctx, item.data);
        } else if (item.kind === "building") {
          CartoonArt.drawBuilding(ctx, item.data, this.time);
        } else if (item.kind === "player") {
          CartoonArt.drawPlayer(ctx, item.data, this.time, this.state);
        } else {
          this.drawVillager(ctx, item.data);
        }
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

      ctx.restore();

      // 10. Warm Golden Sunlight Wash
      if (this.state.settings?.sunlight !== false) {
        this.drawSunlightWash(ctx);
      }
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

      // Sandy bank -> Deep turquoise -> Bright turquoise
      drawRiverStroke(CONFIG.PALETTE.riverBank ? 104 : 104, CONFIG.PALETTE.riverBank);
      drawRiverStroke(84, CONFIG.PALETTE.riverDeep);
      drawRiverStroke(72, CONFIG.PALETTE.riverWater);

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
    }

    drawBirds(ctx) {
      for (const b of this.state.birds) {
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
        const r = selectedEntity.kind === "building" ? CONFIG.BUILDINGS[e.id].radius : e.radius;
        ctx.strokeStyle = CONFIG.PALETTE.pastelButter;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(e.x, e.y, r + 6, 0, Math.PI * 2);
        ctx.stroke();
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

      // Gentle warm sunset glow
      if (p > 0.65) {
        const evening = Math.sin(((p - 0.65) / 0.35) * Math.PI) * 0.16;
        ctx.fillStyle = `rgba(245, 176, 115, ${evening.toFixed(3)})`;
        ctx.fillRect(0, 0, this.width, this.height);
      }
    }
  }

  /* ------------------------------------------------------------------------
     9. InputHandler — Smooth Pan, Zoom & Continuous World Picking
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

      this.bindEvents();
      this.bindTouchControls();
    }

    bindTouchControls() {
      const base = document.getElementById("joystick-base");
      const knob = document.getElementById("joystick-knob");
      const interactBtn = document.getElementById("btn-interact");
      if (!base || !knob || !interactBtn) return;

      let activePointer = null;
      const maxDist = 28;

      const updateStick = (clientX, clientY) => {
        const rect = base.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        let dx = clientX - cx;
        let dy = clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > maxDist) {
          dx = (dx / dist) * maxDist;
          dy = (dy / dist) * maxDist;
        }
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
        this.state.player.joyX = dx / maxDist;
        this.state.player.joyY = dy / maxDist;
      };

      const resetStick = () => {
        activePointer = null;
        knob.style.transform = "translate(0px, 0px)";
        this.state.player.joyX = 0;
        this.state.player.joyY = 0;
      };

      base.addEventListener("pointerdown", (e) => {
        if (!this.state.isPlaying) return;
        e.preventDefault();
        activePointer = e.pointerId;
        base.setPointerCapture(e.pointerId);
        updateStick(e.clientX, e.clientY);
      });

      base.addEventListener("pointermove", (e) => {
        if (e.pointerId !== activePointer) return;
        updateStick(e.clientX, e.clientY);
      });

      base.addEventListener("pointerup", (e) => {
        if (e.pointerId === activePointer) resetStick();
      });
      base.addEventListener("pointercancel", resetStick);

      interactBtn.addEventListener("click", () => {
        if (!this.state.isPlaying) return;
        this.sim.triggerPlayerInteract();
      });

      this.bus.on("player:nearby", (near) => {
        const iconEl = document.getElementById("interact-icon");
        const labelEl = document.getElementById("interact-label");
        if (!iconEl || !labelEl) return;
        if (near) {
          iconEl.textContent = near.icon;
          labelEl.textContent = near.label;
          interactBtn.classList.add("context-active");
        } else {
          iconEl.textContent = "✨";
          labelEl.textContent = "Explore";
          interactBtn.classList.remove("context-active");
        }
      });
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

          this.state.camera.x -= dx / this.state.camera.zoom;
          this.state.camera.y -= dy / this.state.camera.zoom;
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
          this.bus.emit("ui:refresh");
        } else if (e.key === "1") {
          this.state.activeTool = "select";
          this.bus.emit("ui:refresh");
        } else if (e.key === "2") {
          this.state.activeTool = "gather";
          this.bus.emit("ui:refresh");
        } else if (e.key === "3") {
          this.state.activeTool = "demolish";
          this.bus.emit("ui:refresh");
        } else if (e.key.toLowerCase() === "c") {
          this.centerCamera();
        }
      });

      window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));
    }

    update(dt) {
      const speed = (CONFIG.CAMERA.PAN_SPEED / this.state.camera.zoom) * dt;
      if (this.keys.has("w") || this.keys.has("arrowup")) this.state.camera.y -= speed;
      if (this.keys.has("s") || this.keys.has("arrowdown")) this.state.camera.y += speed;
      if (this.keys.has("a") || this.keys.has("arrowleft")) this.state.camera.x -= speed;
      if (this.keys.has("d") || this.keys.has("arrowright")) this.state.camera.x += speed;
      this.clampCamera();
    }

    adjustZoom(delta) {
      this.state.camera.zoom = Math.max(
        CONFIG.CAMERA.MIN_ZOOM,
        Math.min(CONFIG.CAMERA.MAX_ZOOM, this.state.camera.zoom + delta)
      );
    }

    centerCamera() {
      this.state.camera.x = WorldGeometry.PLAZA.x;
      this.state.camera.y = WorldGeometry.PLAZA.y + 40;
      this.state.camera.zoom = 0.92;
    }

    clampCamera() {
      this.state.camera.x = Math.max(120, Math.min(CONFIG.WORLD_W - 120, this.state.camera.x));
      this.state.camera.y = Math.max(120, Math.min(CONFIG.WORLD_H - 120, this.state.camera.y));
    }

    handleWorldClick(x, y) {
      const tool = this.state.activeTool;
      if (tool === "select") {
        const hit = this.sim.findEntityAt(x, y);
        this.state.selectedEntity = hit;
        if (hit) {
          this.bus.emit("inspector:open", hit);
        } else {
          // Tap-to-walk on open meadow/roads without needing keyboard controls
          this.state.player.moveTarget = { x, y };
        }
      } else if (tool === "gather") {
        this.sim.gatherAt(x, y);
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
        wood: document.getElementById("res-wood"),
        materials: document.getElementById("res-materials"),
        food: document.getElementById("res-food"),
        water: document.getElementById("res-water"),
        energy: document.getElementById("res-energy"),
        pop: document.getElementById("res-pop"),
        eco: document.getElementById("res-eco"),
        day: document.getElementById("day-counter"),
        phase: document.getElementById("time-phase"),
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
      this.refresh();
      this.renderLogs();
    }

    buildPalette() {
      this.el.palette.innerHTML = "";
      for (const b of Object.values(CONFIG.BUILDINGS)) {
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
    }

    refresh() {
      const r = this.state.resources;
      this.el.wood.textContent = Math.floor(r.wood);
      this.el.materials.textContent = Math.floor(r.materials);
      this.el.food.textContent = Math.floor(r.food);
      this.el.water.textContent = Math.floor(r.water);
      this.el.energy.textContent = (this.state.netEnergy >= 0 ? "+" : "") + this.state.netEnergy;
      this.el.pop.textContent = `${this.state.population}/${this.state.popCap}`;
      this.el.eco.textContent = `${this.state.ecoScore}%`;
      this.el.day.textContent = `Day ${this.state.day}`;
      this.el.phase.textContent = this.getTimePhaseLabel();

      let tierName = CONFIG.TIERS[0].name;
      for (const t of CONFIG.TIERS) {
        if (this.state.population >= t.minPop && this.state.ecoScore >= t.minEco) {
          tierName = t.name;
        }
      }
      this.el.tier.textContent = tierName;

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
      if (p < 0.3) return "Sunny Morning";
      if (p < 0.65) return "Warm Afternoon";
      return "Golden Evening";
    }

    openInspector(hit) {
      this.el.inspector.classList.remove("hidden");
      this.el.inspectorStats.innerHTML = "";
      this.el.inspectorActions.innerHTML = "";

      if (hit.kind === "building") {
        const b = hit.entity;
        const bDef = CONFIG.BUILDINGS[b.id];
        this.el.inspectorTitle.textContent = `${bDef.icon} ${bDef.name}`;
        this.el.inspectorDesc.textContent = bDef.desc;
        this.addStatRow("Built", `Day ${b.builtDay}`);
        this.addStatRow("Eco Harmony", `+${bDef.ecoImpact}`);
        if (bDef.popCap) this.addStatRow("Housing", `+${bDef.popCap} Villagers`);

        const clearBtn = document.createElement("button");
        clearBtn.className = "ctrl-btn danger";
        clearBtn.textContent = "🧹 Clear (50% Refund)";
        clearBtn.addEventListener("click", () => {
          this.sim.demolishAt(b.x, b.y);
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
          document.getElementById("event-log-panel"),
          document.getElementById("bottom-hud"),
          document.getElementById("touch-controls")
        ]
      };

      this.loadSettings();
      this.bindEvents();
      this.refreshSaveHint();
    }

    loadSettings() {
      const defaults = { defaultSpeed: 1, ambientLife: true, sunlight: true };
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
     12. Game — Bootstrap & Main Loop
     ------------------------------------------------------------------------ */
  class Game {
    constructor() {
      this.canvas = document.getElementById("game-canvas");
      this.bus = new EventBus();
      this.state = new GameState(this.bus);
      this.state.isPlaying = false;
      this.sim = new SimulationSystem(this.state, this.bus);
      this.renderer = new Renderer(this.canvas, this.state, this.sim);
      this.input = new InputHandler(this.canvas, this.state, this.renderer, this.sim, this.bus);
      this.ui = new UIManager(this.state, this.sim, this.input, this.bus);
      this.menu = new MenuManager(this);
      this.initialized = false;

      this.bus.on("menu:open", () => this.returnToMenu());
      window.addEventListener("resize", () => this.renderer.resize());

      this.lastTime = performance.now();
      requestAnimationFrame((t) => this.loop(t));
    }

    startGame() {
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
