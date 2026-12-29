/* ==========================================================================
   Eco Village — Hand-Painted Isometric 2D Environmental Simulation
   Modular Vanilla JS Engine (Zero external dependencies or frameworks)

   Modules:
     1. CONFIG           - Palette, isometric metrics, tiles, buildings, events
     2. EventBus         - Decoupled pub/sub messaging
     3. IsoMath          - Isometric <-> World coordinate projections
     4. MapGenerator     - Organic valley terrain & riverbank generation
     5. GameState        - World state, villagers, ambient motes, save/load
     6. SimulationSystem - Economy ticks, ecology score, day/night & events
     7. PainterlyArt     - Hand-painted isometric tiles, foliage & eco-buildings
     8. Renderer         - Depth-sorted 2.5D scene, cloud shadows, sunbeams
     9. InputHandler     - Smooth pan, zoom & exact isometric tile picking
    10. UIManager        - HUD, build palette, inspector, chronicle & modals
    11. Game             - Main loop & lifecycle bootstrap
   ========================================================================== */

(() => {
  "use strict";

  /* ------------------------------------------------------------------------
     1. CONFIG — Harmonious Palette & Extendable Game Data
     ------------------------------------------------------------------------ */
  const CONFIG = {
    STORAGE_KEY: "eco_village_iso_v2",
    MAP_COLS: 22,
    MAP_ROWS: 22,
    TILE_W: 92,
    TILE_H: 46,
    LAND_DEPTH: 14,
    WATER_DROP: 6,
    DAY_DURATION_SEC: 30,
    TICK_INTERVAL_SEC: 1.0,

    CAMERA: {
      MIN_ZOOM: 0.55,
      MAX_ZOOM: 1.9,
      ZOOM_STEP: 0.14,
      PAN_SPEED: 440
    },

    INITIAL_RESOURCES: {
      wood: 50,
      materials: 30,
      food: 35,
      water: 35
    },

    PALETTE: {
      skyTop: "#1f3d35",
      skyBottom: "#2e5446",
      earthDark: "#5c4332",
      earthMid: "#7c5b43",
      earthLight: "#9c785b",
      grassLush: "#6eb563",
      grassDeep: "#4f9451",
      grassSun: "#92cf6e",
      fertileTop: "#6d8c4d",
      fertileSoil: "#7d5b41",
      waterDeep: "#258c94",
      waterTurquoise: "#45b8b8",
      waterFoam: "#b8f2eb",
      pastelRose: "#f4b6b0",
      pastelButter: "#fae28c",
      pastelLavender: "#cbb8e8",
      warmCream: "#f8f2e2"
    },

    TILES: {
      GRASS: {
        id: "grass",
        name: "Sunlit Meadow",
        desc: "Lush wildflower meadow ready for sustainable building.",
        buildable: true
      },
      FERTILE: {
        id: "fertile",
        name: "Fertile Loam",
        desc: "Rich valley soil beside the river. Organic Farms yield +50% food here.",
        buildable: true
      },
      FOREST: {
        id: "forest",
        name: "Ancient Grove",
        desc: "Layered woodland that shelters wildlife and boosts Eco Harmony. Gather for Timber.",
        buildable: false,
        gatherable: { resource: "wood", amount: 14, turnsInto: "grass" }
      },
      WATER: {
        id: "water",
        name: "Turquoise River",
        desc: "Crystal-clear valley stream. Boosts adjacent Farms, Gardens & Rain Harvesters.",
        buildable: false
      },
      STONE: {
        id: "stone",
        name: "Mossy Outcrop",
        desc: "Warm river-worn boulders. Gather for Stone & Building Materials.",
        buildable: false,
        gatherable: { resource: "materials", amount: 12, turnsInto: "grass" }
      }
    },

    BUILDINGS: {
      cottage: {
        id: "cottage",
        name: "Eco Cottage",
        icon: "🏡",
        desc: "Hand-crafted cob & timber home with a living wildflower roof. Houses 3 villagers.",
        cost: { wood: 18, materials: 8 },
        popCap: 3,
        energyUse: 1,
        ecoImpact: 2,
        produces: {},
        allowedTiles: ["grass", "fertile"]
      },
      farm: {
        id: "farm",
        name: "Organic Farm",
        icon: "🌾",
        desc: "Terraced permaculture beds. +50% harvest on Fertile Loam & +25% near Water.",
        cost: { wood: 14, materials: 4 },
        popCap: 0,
        energyUse: 0,
        ecoImpact: 3,
        produces: { food: 3 },
        allowedTiles: ["grass", "fertile"]
      },
      garden: {
        id: "garden",
        name: "Botanical Garden",
        icon: "🌸",
        desc: "Pastel pollinator sanctuary with stone paths & blossoms. Greatly boosts Eco Harmony.",
        cost: { wood: 10, materials: 8 },
        popCap: 0,
        energyUse: 0,
        ecoImpact: 7,
        produces: { food: 1 },
        allowedTiles: ["grass", "fertile"]
      },
      harvester: {
        id: "harvester",
        name: "Rain Harvester",
        icon: "💧",
        desc: "Cedar catchment tower with turquoise cistern. +50% output beside the River.",
        cost: { wood: 10, materials: 10 },
        popCap: 0,
        energyUse: 1,
        ecoImpact: 2,
        produces: { water: 3 },
        allowedTiles: ["grass", "fertile"]
      },
      solar: {
        id: "solar",
        name: "Solar Array",
        icon: "☀️",
        desc: "Sun-kissed photovoltaic panels on timber frames generating +4 Clean Energy.",
        cost: { wood: 6, materials: 16 },
        popCap: 0,
        energyUse: -4,
        ecoImpact: 3,
        produces: {},
        allowedTiles: ["grass", "fertile"]
      },
      wind: {
        id: "wind",
        name: "Wind Turbine",
        icon: "🌬️",
        desc: "Graceful valley windcatcher generating +6 Clean Energy with smooth blades.",
        cost: { wood: 8, materials: 22 },
        popCap: 0,
        energyUse: -6,
        ecoImpact: 4,
        produces: {},
        allowedTiles: ["grass", "fertile"]
      },
      nursery: {
        id: "nursery",
        name: "Tree Nursery",
        icon: "🌲",
        desc: "Reforestation grove with potting shed. Restores Eco Harmony & yields Timber.",
        cost: { wood: 10, materials: 6 },
        popCap: 0,
        energyUse: 0,
        ecoImpact: 6,
        produces: { wood: 2 },
        allowedTiles: ["grass", "fertile"]
      },
      compost: {
        id: "compost",
        name: "Compost Hub",
        icon: "♻️",
        desc: "Zero-waste recycling & rich compost bins producing Stone/Materials & Eco Health.",
        cost: { wood: 12, materials: 8 },
        popCap: 0,
        energyUse: 1,
        ecoImpact: 5,
        produces: { materials: 2 },
        allowedTiles: ["grass", "fertile"]
      },
      hall: {
        id: "hall",
        name: "Eco Pavilion",
        icon: "🏛️",
        desc: "Glass-domed community conservatory that inspires stewardship & houses 2 villagers.",
        cost: { wood: 28, materials: 24 },
        popCap: 2,
        energyUse: 2,
        ecoImpact: 9,
        produces: { food: 1, water: 1 },
        allowedTiles: ["grass", "fertile"]
      }
    },

    EVENTS: [
      { id: "sunny", name: "Golden Sunbeams", desc: "Solar Arrays generate +50% clean energy!", durationDays: 2, effect: "solarBoost" },
      { id: "rain", name: "Warm Valley Rain", desc: "Rain Harvesters & Organic Farms produce +40%.", durationDays: 2, effect: "waterBoost" },
      { id: "breeze", name: "Meadow Breeze", desc: "Wind Turbines spin briskly (+50% energy).", durationDays: 2, effect: "windBoost" },
      { id: "bloom", name: "Spring Blossom", desc: "Pollinators & songbirds thrive (+6 Eco Harmony).", durationDays: 2, effect: "ecoBoost" }
    ],

    TIERS: [
      { minPop: 0, minEco: 0, name: "Seedling Hamlet" },
      { minPop: 6, minEco: 65, name: "Blossom Settlement" },
      { minPop: 12, minEco: 75, name: "Harmony Valley" },
      { minPop: 20, minEco: 85, name: "Solar Sanctuary" },
      { minPop: 28, minEco: 92, name: "Verdant Utopia" }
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
     3. IsoMath — Exact Isometric Projection
     ------------------------------------------------------------------------ */
  const IsoMath = {
    toScreen(col, row) {
      return {
        x: (col - row) * (CONFIG.TILE_W * 0.5),
        y: (col + row) * (CONFIG.TILE_H * 0.5)
      };
    },
    toGrid(wx, wy) {
      const hw = CONFIG.TILE_W * 0.5;
      const hh = CONFIG.TILE_H * 0.5;
      return {
        col: 0.5 * (wx / hw + wy / hh),
        row: 0.5 * (wy / hh - wx / hw)
      };
    }
  };

  /* ------------------------------------------------------------------------
     4. MapGenerator — Organic Valley Terrain
     ------------------------------------------------------------------------ */
  const MapGenerator = {
    generate(cols, rows) {
      const grid = [];
      for (let r = 0; r < rows; r++) {
        const row = [];
        for (let c = 0; c < cols; c++) {
          row.push({
            col: c,
            row: r,
            tile: "grass",
            building: null,
            seed: Math.sin(c * 12.9898 + r * 78.233) * 43758.5453 - Math.floor(Math.sin(c * 12.9898 + r * 78.233) * 43758.5453),
            flowerTint: Math.floor(Math.random() * 3)
          });
        }
        grid.push(row);
      }

      // Meandering turquoise river across the valley
      let riverRow = Math.floor(rows * 0.48);
      for (let c = 0; c < cols; c++) {
        const step = Math.random();
        if (step < 0.28 && riverRow > 3) riverRow--;
        else if (step > 0.72 && riverRow < rows - 4) riverRow++;

        grid[riverRow][c].tile = "water";
        if (riverRow + 1 < rows && Math.random() < 0.55) {
          grid[riverRow + 1][c].tile = "water";
        }
      }

      // Fertile loam along riverbanks
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (grid[r][c].tile !== "grass") continue;
          if (this.hasAdjacentTile(grid, c, r, "water", 2) && Math.random() < 0.65) {
            grid[r][c].tile = "fertile";
          }
        }
      }

      // Ancient groves (avoiding central starter meadow)
      const cx = Math.floor(cols / 2);
      const cy = Math.floor(rows / 2);
      for (let i = 0; i < 11; i++) {
        const fc = Math.floor(Math.random() * cols);
        const fr = Math.floor(Math.random() * rows);
        const radius = 1 + Math.floor(Math.random() * 2);
        for (let dr = -radius; dr <= radius; dr++) {
          for (let dc = -radius; dc <= radius; dc++) {
            const nr = fr + dr;
            const nc = fc + dc;
            if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
            if (Math.hypot(nc - cx, nr - cy) < 3.4) continue;
            if (grid[nr][nc].tile === "grass" && Math.random() < 0.74) {
              grid[nr][nc].tile = "forest";
            }
          }
        }
      }

      // Mossy stone outcrops
      for (let i = 0; i < 14; i++) {
        const sc = Math.floor(Math.random() * cols);
        const sr = Math.floor(Math.random() * rows);
        if (Math.hypot(sc - cx, sr - cy) < 3.6) continue;
        if (grid[sr][sc].tile === "grass") {
          grid[sr][sc].tile = "stone";
        }
      }

      return grid;
    },

    hasAdjacentTile(grid, col, row, targetType, range = 1) {
      for (let dr = -range; dr <= range; dr++) {
        for (let dc = -range; dc <= range; dc++) {
          if (dr === 0 && dc === 0) continue;
          const r = row + dr;
          const c = col + dc;
          if (r >= 0 && r < grid.length && c >= 0 && c < grid[0].length) {
            if (grid[r][c].tile === targetType) return true;
          }
        }
      }
      return false;
    }
  };

  /* ------------------------------------------------------------------------
     5. GameState — World State, Ambient Life & Persistence
     ------------------------------------------------------------------------ */
  class GameState {
    constructor(bus) {
      this.bus = bus;
      this.reset(false);
    }

    reset(emit = true) {
      this.cols = CONFIG.MAP_COLS;
      this.rows = CONFIG.MAP_ROWS;
      this.grid = MapGenerator.generate(this.cols, this.rows);
      this.resources = { ...CONFIG.INITIAL_RESOURCES };
      this.population = 0;
      this.popCap = 0;
      this.netEnergy = 0;
      this.ecoScore = 90;
      this.day = 1;
      this.dayProgress = 0.14; // Start in warm morning light
      this.speed = 1;
      this.activeEvent = null;
      this.eventDaysLeft = 0;

      this.activeTool = "select";
      this.selectedTile = null;
      this.hoveredTile = null;

      this.villagers = [];
      this.particles = [];
      this.floatingTexts = [];
      this.ambientMotes = this.createAmbientMotes(36);
      this.clouds = this.createClouds(6);
      this.logs = [
        { day: 1, text: "Welcome to your sunlit valley! Gather timber & stone, then build your eco-village." }
      ];

      const center = IsoMath.toScreen(this.cols / 2 - 0.5, this.rows / 2 - 0.5);
      this.camera = { x: center.x, y: center.y, zoom: 1.05 };

      if (emit) {
        this.bus.emit("state:reset");
        this.bus.emit("ui:refresh");
      }
    }

    createAmbientMotes(count) {
      const motes = [];
      for (let i = 0; i < count; i++) {
        motes.push({
          col: Math.random() * this.cols,
          row: Math.random() * this.rows,
          height: 12 + Math.random() * 28,
          phase: Math.random() * Math.PI * 2,
          speed: 0.4 + Math.random() * 0.6,
          isButterfly: Math.random() < 0.25,
          tint: Math.random() < 0.5 ? CONFIG.PALETTE.pastelButter : CONFIG.PALETTE.pastelRose
        });
      }
      return motes;
    }

    createClouds(count) {
      const clouds = [];
      for (let i = 0; i < count; i++) {
        clouds.push({
          x: (Math.random() - 0.5) * 1800,
          y: 120 + Math.random() * 750,
          rx: 130 + Math.random() * 140,
          ry: 65 + Math.random() * 65,
          speed: 12 + Math.random() * 14
        });
      }
      return clouds;
    }

    getCell(col, row) {
      if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) return null;
      return this.grid[row][col];
    }

    addLog(text) {
      this.logs.unshift({ day: this.day, text });
      if (this.logs.length > 25) this.logs.pop();
      this.bus.emit("log:updated");
    }

    addFloatingText(worldX, worldY, text, color = CONFIG.PALETTE.warmCream) {
      this.floatingTexts.push({ x: worldX, y: worldY, text, color, life: 1.4, maxLife: 1.4 });
    }

    spawnParticles(worldX, worldY, color = CONFIG.PALETTE.grassSun, count = 10) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 20 + Math.random() * 44;
        this.particles.push({
          x: worldX,
          y: worldY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 22,
          size: 3 + Math.random() * 3.5,
          color,
          life: 0.7 + Math.random() * 0.4,
          maxLife: 1.1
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

    createVillager(col, row) {
      const c = col ?? Math.floor(this.cols / 2);
      const r = row ?? Math.floor(this.rows / 2);
      const outfits = ["#e8998d", "#88c9a1", "#7ab8d9", "#e6c675", "#bfa6d9"];
      return {
        col: c,
        row: r,
        targetCol: c,
        targetRow: r,
        waitTimer: Math.random() * 2,
        outfit: outfits[Math.floor(Math.random() * outfits.length)],
        speed: 0.9 + Math.random() * 0.5
      };
    }

    serialize() {
      const compactGrid = this.grid.map((row) =>
        row.map((cell) => ({
          t: cell.tile,
          b: cell.building ? { id: cell.building.id, builtDay: cell.building.builtDay } : null
        }))
      );
      return JSON.stringify({
        resources: this.resources,
        population: this.population,
        day: this.day,
        dayProgress: this.dayProgress,
        activeEvent: this.activeEvent ? this.activeEvent.id : null,
        eventDaysLeft: this.eventDaysLeft,
        logs: this.logs,
        grid: compactGrid
      });
    }

    deserialize(raw) {
      const data = JSON.parse(raw);
      if (!data || !Array.isArray(data.grid)) return false;

      this.reset(false);
      this.resources = { ...CONFIG.INITIAL_RESOURCES, ...data.resources };
      this.population = data.population || 0;
      this.day = data.day || 1;
      this.dayProgress = data.dayProgress ?? 0.14;
      this.eventDaysLeft = data.eventDaysLeft || 0;
      this.activeEvent = data.activeEvent
        ? CONFIG.EVENTS.find((e) => e.id === data.activeEvent) || null
        : null;
      this.logs = Array.isArray(data.logs) && data.logs.length ? data.logs : this.logs;

      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const savedCell = data.grid[r]?.[c];
          if (!savedCell) continue;
          this.grid[r][c].tile = savedCell.t || "grass";
          if (savedCell.b && CONFIG.BUILDINGS[savedCell.b.id]) {
            this.grid[r][c].building = {
              id: savedCell.b.id,
              builtDay: savedCell.b.builtDay || 1,
              phase: Math.random() * Math.PI * 2
            };
          }
        }
      }

      for (let i = 0; i < this.population; i++) {
        this.villagers.push(this.createVillager());
      }
      this.bus.emit("state:loaded");
      return true;
    }
  }

  /* ------------------------------------------------------------------------
     6. SimulationSystem — Economy, Villagers & Ecology
     ------------------------------------------------------------------------ */
  class SimulationSystem {
    constructor(state, bus) {
      this.state = state;
      this.bus = bus;
      this.tickAccumulator = 0;
    }

    update(dt) {
      this.updateFX(dt);
      this.updateAtmosphere(dt);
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

    updateAtmosphere(dt) {
      for (const cloud of this.state.clouds) {
        cloud.x += cloud.speed * dt;
        if (cloud.x > 1100) cloud.x = -1100;
      }
      for (const m of this.state.ambientMotes) {
        m.phase += dt * m.speed * 2.2;
        m.col += Math.cos(m.phase * 0.5) * dt * 0.12;
        m.row += Math.sin(m.phase * 0.4) * dt * 0.12;
      }
    }

    updateFX(dt) {
      const { particles, floatingTexts } = this.state;
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 45 * dt;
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
      const buildingCells = [];
      for (let r = 0; r < this.state.rows; r++) {
        for (let c = 0; c < this.state.cols; c++) {
          if (this.state.grid[r][c].building) buildingCells.push({ c, r });
        }
      }

      for (const v of this.state.villagers) {
        const dc = v.targetCol - v.col;
        const dr = v.targetRow - v.row;
        const dist = Math.hypot(dc, dr);

        if (dist < 0.08) {
          v.waitTimer -= dt;
          if (v.waitTimer <= 0) {
            v.waitTimer = 1.6 + Math.random() * 3.2;
            if (buildingCells.length > 0 && Math.random() < 0.72) {
              const dest = buildingCells[Math.floor(Math.random() * buildingCells.length)];
              v.targetCol = dest.c + (Math.random() - 0.5) * 0.4;
              v.targetRow = dest.r + (Math.random() - 0.5) * 0.4;
            } else {
              const nc = Math.max(1, Math.min(this.state.cols - 2, Math.round(v.col + (Math.random() * 4 - 2))));
              const nr = Math.max(1, Math.min(this.state.rows - 2, Math.round(v.row + (Math.random() * 4 - 2))));
              if (this.state.grid[nr][nc].tile !== "water") {
                v.targetCol = nc;
                v.targetRow = nr;
              }
            }
          }
        } else {
          v.col += (dc / dist) * v.speed * dt;
          v.row += (dr / dist) * v.speed * dt;
        }
      }
    }

    onNewDay() {
      this.state.day++;

      if (this.state.activeEvent) {
        this.state.eventDaysLeft--;
        if (this.state.eventDaysLeft <= 0) {
          this.state.addLog(`${this.state.activeEvent.name} has passed.`);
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
        const home = this.findRandomBuilding("cottage") || this.findRandomBuilding("hall");
        this.state.villagers.push(this.state.createVillager(home?.col, home?.row));
        this.state.addLog("🧑‍🌾 A new villager arrived in the valley!");
      }

      this.recalculateStats();
      this.bus.emit("ui:refresh");
    }

    findRandomBuilding(id) {
      const list = [];
      for (let r = 0; r < this.state.rows; r++) {
        for (let c = 0; c < this.state.cols; c++) {
          if (this.state.grid[r][c].building?.id === id) list.push(this.state.grid[r][c]);
        }
      }
      return list.length ? list[Math.floor(Math.random() * list.length)] : null;
    }

    processEconomyTick() {
      const gain = { wood: 0, materials: 0, food: 0, water: 0 };
      const evEffect = this.state.activeEvent?.effect || null;

      for (let r = 0; r < this.state.rows; r++) {
        for (let c = 0; c < this.state.cols; c++) {
          const cell = this.state.grid[r][c];
          if (!cell.building) continue;
          const def = CONFIG.BUILDINGS[cell.building.id];
          const mult = this.getBuildingMultiplier(cell, evEffect);
          for (const [res, amt] of Object.entries(def.produces)) {
            gain[res] = (gain[res] || 0) + amt * 0.2 * mult;
          }
        }
      }

      const popUse = this.state.population * 0.08;
      this.state.resources.wood += gain.wood;
      this.state.resources.materials += gain.materials;
      this.state.resources.food = Math.max(0, this.state.resources.food + gain.food - popUse);
      this.state.resources.water = Math.max(0, this.state.resources.water + gain.water - popUse);

      this.recalculateStats();
      this.bus.emit("ui:refresh");
    }

    getBuildingMultiplier(cell, evEffect) {
      let mult = 1.0;
      const id = cell.building.id;
      const nearWater = MapGenerator.hasAdjacentTile(this.state.grid, cell.col, cell.row, "water", 1);

      if (id === "farm") {
        if (cell.tile === "fertile") mult += 0.5;
        if (nearWater) mult += 0.25;
        if (evEffect === "waterBoost") mult += 0.4;
      } else if (id === "harvester") {
        if (nearWater) mult += 0.5;
        if (evEffect === "waterBoost") mult += 0.4;
      } else if (id === "solar" && evEffect === "solarBoost") {
        mult += 0.5;
      } else if (id === "wind" && evEffect === "windBoost") {
        mult += 0.5;
      }
      return mult;
    }

    recalculateStats() {
      let popCap = 0;
      let energyNet = 0;
      let forestCount = 0;
      let buildingEco = 0;
      const evEffect = this.state.activeEvent?.effect || null;

      for (let r = 0; r < this.state.rows; r++) {
        for (let c = 0; c < this.state.cols; c++) {
          const cell = this.state.grid[r][c];
          if (cell.tile === "forest") forestCount++;
          if (!cell.building) continue;

          const def = CONFIG.BUILDINGS[cell.building.id];
          popCap += def.popCap;

          if (def.energyUse < 0) {
            energyNet += Math.abs(def.energyUse) * this.getBuildingMultiplier(cell, evEffect);
          } else {
            energyNet -= def.energyUse;
          }
          buildingEco += def.ecoImpact;
        }
      }

      this.state.popCap = popCap;
      this.state.netEnergy = Math.round(energyNet);

      const baseEco = 55 + Math.min(25, forestCount * 0.45) + Math.min(30, buildingEco * 0.85);
      const energyPenalty = this.state.netEnergy < 0 ? Math.abs(this.state.netEnergy) * 3 : 0;
      const eventBonus = evEffect === "ecoBoost" ? 6 : 0;
      this.state.ecoScore = Math.max(0, Math.min(100, Math.round(baseEco - energyPenalty + eventBonus)));
    }

    canPlaceBuilding(col, row, buildingId) {
      const cell = this.state.getCell(col, row);
      const def = CONFIG.BUILDINGS[buildingId];
      if (!cell || !def) return { ok: false, reason: "Invalid valley tile." };
      if (cell.building) return { ok: false, reason: "A structure is already here." };
      if (!def.allowedTiles.includes(cell.tile)) {
        return { ok: false, reason: `Cannot build on ${CONFIG.TILES[cell.tile.toUpperCase()].name}.` };
      }
      if (!this.state.canAfford(def.cost)) {
        return { ok: false, reason: "Not enough Timber or Stone." };
      }
      return { ok: true };
    }

    placeBuilding(col, row, buildingId) {
      const check = this.canPlaceBuilding(col, row, buildingId);
      if (!check.ok) {
        this.bus.emit("toast", { message: check.reason, warn: true });
        return false;
      }

      const def = CONFIG.BUILDINGS[buildingId];
      this.state.spend(def.cost);
      const cell = this.state.getCell(col, row);
      cell.building = { id: buildingId, builtDay: this.state.day, phase: Math.random() * Math.PI * 2 };

      const pos = IsoMath.toScreen(col, row);
      this.state.spawnParticles(pos.x, pos.y - 10, CONFIG.PALETTE.grassSun, 12);
      this.state.addFloatingText(pos.x, pos.y - 28, `+ ${def.name}`, CONFIG.PALETTE.pastelButter);
      this.recalculateStats();
      this.bus.emit("ui:refresh");
      return true;
    }

    gatherTile(col, row) {
      const cell = this.state.getCell(col, row);
      if (!cell) return false;
      const tileDef = CONFIG.TILES[cell.tile.toUpperCase()];
      if (!tileDef?.gatherable) {
        this.bus.emit("toast", { message: "Select Ancient Groves or Stone Outcrops to gather.", warn: true });
        return false;
      }

      const { resource, amount, turnsInto } = tileDef.gatherable;
      this.state.resources[resource] += amount;
      cell.tile = turnsInto;

      const pos = IsoMath.toScreen(col, row);
      this.state.spawnParticles(pos.x, pos.y - 10, CONFIG.PALETTE.pastelButter, 12);
      this.state.addFloatingText(pos.x, pos.y - 26, `+${amount} ${resource}`, CONFIG.PALETTE.pastelButter);
      this.recalculateStats();
      this.bus.emit("ui:refresh");
      return true;
    }

    demolishTile(col, row) {
      const cell = this.state.getCell(col, row);
      if (!cell || !cell.building) {
        this.bus.emit("toast", { message: "No structure on this tile.", warn: true });
        return false;
      }

      const def = CONFIG.BUILDINGS[cell.building.id];
      for (const [res, amt] of Object.entries(def.cost)) {
        this.state.resources[res] += Math.floor(amt * 0.5);
      }
      cell.building = null;

      const pos = IsoMath.toScreen(col, row);
      this.state.spawnParticles(pos.x, pos.y - 10, CONFIG.PALETTE.pastelRose, 10);
      this.state.addFloatingText(pos.x, pos.y - 26, `Cleared ${def.name}`, CONFIG.PALETTE.pastelRose);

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
     7. PainterlyArt — Hand-Painted Isometric Primitives & Buildings
     ------------------------------------------------------------------------ */
  const PainterlyArt = {
    drawDiamondPath(ctx, x, y, w, h) {
      const hw = w * 0.5;
      const hh = h * 0.5;
      ctx.beginPath();
      ctx.moveTo(x, y - hh);
      ctx.lineTo(x + hw, y);
      ctx.lineTo(x, y + hh);
      ctx.lineTo(x - hw, y);
      ctx.closePath();
    },

    drawTile(ctx, cell, x, y, time, isEdgeBottomLeft, isEdgeBottomRight) {
      const w = CONFIG.TILE_W;
      const h = CONFIG.TILE_H;
      const hw = w * 0.5;
      const hh = h * 0.5;
      const isWater = cell.tile === "water";
      const ty = isWater ? y + CONFIG.WATER_DROP : y;

      // 3D Extruded Earthy Skirt for outer edges or riverbanks
      if (!isWater) {
        const depth = CONFIG.LAND_DEPTH;
        // Left-facing earthy bank
        ctx.fillStyle = isEdgeBottomLeft ? "#694a36" : "#5e4331";
        ctx.beginPath();
        ctx.moveTo(x - hw, ty);
        ctx.lineTo(x, ty + hh);
        ctx.lineTo(x, ty + hh + depth);
        ctx.lineTo(x - hw, ty + depth);
        ctx.closePath();
        ctx.fill();

        // Right-facing earthy bank
        ctx.fillStyle = isEdgeBottomRight ? "#856248" : "#75553e";
        ctx.beginPath();
        ctx.moveTo(x + hw, ty);
        ctx.lineTo(x, ty + hh);
        ctx.lineTo(x, ty + hh + depth);
        ctx.lineTo(x + hw, ty + depth);
        ctx.closePath();
        ctx.fill();
      } else {
        // Recessed water depth skirt on outer map edges
        if (isEdgeBottomLeft || isEdgeBottomRight) {
          ctx.fillStyle = "#19676e";
          ctx.beginPath();
          ctx.moveTo(x - hw, ty);
          ctx.lineTo(x, ty + hh);
          ctx.lineTo(x + hw, ty);
          ctx.lineTo(x + hw, ty + 8);
          ctx.lineTo(x, ty + hh + 8);
          ctx.lineTo(x - hw, ty + 8);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Top Diamond Surface with Painterly Gradients
      this.drawDiamondPath(ctx, x, ty, w + 0.8, h + 0.8);
      if (isWater) {
        const grad = ctx.createLinearGradient(x - hw, ty - hh, x + hw, ty + hh);
        grad.addColorStop(0, "#38b3b4");
        grad.addColorStop(0.55, "#28949c");
        grad.addColorStop(1, "#1e7982");
        ctx.fillStyle = grad;
        ctx.fill();

        // Animated turquoise ripples & golden sun-glints
        const wave = Math.sin(time * 2.1 + cell.col * 0.9 + cell.row * 0.7) * 3;
        ctx.strokeStyle = "rgba(184, 242, 235, 0.38)";
        ctx.lineWidth = 1.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x - 14, ty - 2 + wave * 0.4);
        ctx.quadraticCurveTo(x - 4, ty - 5 + wave * 0.4, x + 6, ty - 1 + wave * 0.4);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(x - 4, ty + 8 - wave * 0.3);
        ctx.quadraticCurveTo(x + 8, ty + 5 - wave * 0.3, x + 16, ty + 9 - wave * 0.3);
        ctx.stroke();

        if (cell.seed > 0.65) {
          const glint = 0.25 + 0.25 * Math.sin(time * 3.5 + cell.seed * 10);
          ctx.fillStyle = `rgba(250, 226, 140, ${glint.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(x + (cell.seed - 0.8) * 30, ty + 2, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (cell.tile === "fertile") {
        const grad = ctx.createLinearGradient(x - hw, ty - hh, x + hw, ty + hh);
        grad.addColorStop(0, "#83a655");
        grad.addColorStop(1, "#5d7d43");
        ctx.fillStyle = grad;
        ctx.fill();

        // Soft painterly loam patches
        ctx.fillStyle = "rgba(125, 91, 65, 0.28)";
        ctx.beginPath();
        ctx.ellipse(x - 6, ty + 2, 16, 7, -0.25, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const grad = ctx.createLinearGradient(x - hw, ty - hh, x + hw, ty + hh);
        grad.addColorStop(0, "#82c46c");
        grad.addColorStop(0.5, "#67ab5d");
        grad.addColorStop(1, "#4e8f50");
        ctx.fillStyle = grad;
        ctx.fill();

        // Subtle grass tufts & pastel wildflowers
        if (cell.seed > 0.35 && !cell.building) {
          ctx.strokeStyle = "rgba(164, 224, 128, 0.55)";
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(x - 8, ty + 4);
          ctx.quadraticCurveTo(x - 10, ty - 2, x - 12, ty - 4);
          ctx.moveTo(x - 8, ty + 4);
          ctx.quadraticCurveTo(x - 5, ty - 2, x - 4, ty - 4);
          ctx.stroke();
        }
        if (cell.seed > 0.72 && !cell.building && cell.tile === "grass") {
          const colors = [CONFIG.PALETTE.pastelRose, CONFIG.PALETTE.pastelButter, CONFIG.PALETTE.pastelLavender];
          ctx.fillStyle = colors[cell.flowerTint];
          ctx.beginPath();
          ctx.arc(x + 11, ty - 2, 2.3, 0, Math.PI * 2);
          ctx.arc(x + 16, ty + 2, 1.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Soft painterly tile contour
      this.drawDiamondPath(ctx, x, ty, w, h);
      ctx.strokeStyle = isWater ? "rgba(22, 102, 110, 0.25)" : "rgba(44, 88, 49, 0.16)";
      ctx.lineWidth = 1;
      ctx.stroke();
    },

    drawNaturalFeature(ctx, cell, x, y, time) {
      if (cell.tile === "forest") {
        const sway = Math.sin(time * 1.6 + cell.seed * 8) * 1.8;
        this.drawPainterlyTree(ctx, x - 13, y - 4, 1.0, sway);
        this.drawPainterlyTree(ctx, x + 13, y - 2, 0.9, sway * 0.8);
        this.drawPainterlyTree(ctx, x + 1, y + 6, 1.12, sway * 1.1);
      } else if (cell.tile === "stone") {
        // Soft ground shadow
        ctx.fillStyle = "rgba(30, 52, 34, 0.26)";
        ctx.beginPath();
        ctx.ellipse(x + 2, y + 5, 20, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        // Warm river-worn boulders
        this.drawBoulder(ctx, x - 7, y + 1, 12, 9, "#8e8a82", "#b3afa6");
        this.drawBoulder(ctx, x + 9, y + 3, 9, 7, "#7d7972", "#a39f96");
        // Moss accent
        ctx.fillStyle = "#6db05d";
        ctx.beginPath();
        ctx.ellipse(x - 9, y - 4, 6, 2.8, -0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    },

    drawBoulder(ctx, x, y, rx, ry, shadowCol, lightCol) {
      const grad = ctx.createRadialGradient(x - rx * 0.35, y - ry * 0.4, 2, x, y, rx);
      grad.addColorStop(0, lightCol);
      grad.addColorStop(1, shadowCol);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    },

    drawPainterlyTree(ctx, x, y, scale, sway) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      // Soft dappled shadow
      ctx.fillStyle = "rgba(25, 48, 28, 0.24)";
      ctx.beginPath();
      ctx.ellipse(3, 3, 12, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Curved warm trunk
      ctx.strokeStyle = "#6e4e37";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.quadraticCurveTo(sway * 0.3, -8, sway * 0.5, -15);
      ctx.stroke();

      // Layered hand-painted canopy puffs
      const puffs = [
        { dx: -6, dy: -16, r: 9, c1: "#589e4e", c2: "#3b753b" },
        { dx: 6, dy: -15, r: 8.5, c1: "#68b357", c2: "#448241" },
        { dx: 0, dy: -22, r: 10.5, c1: "#8fd16b", c2: "#509448" }
      ];
      for (const p of puffs) {
        const grad = ctx.createRadialGradient(p.dx + sway - 3, p.dy - 3, 1, p.dx + sway, p.dy, p.r);
        grad.addColorStop(0, p.c1);
        grad.addColorStop(1, p.c2);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.dx + sway, p.dy, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },

    drawBuilding(ctx, b, x, y, time, nightFactor) {
      // Soft ambient ground shadow
      ctx.fillStyle = "rgba(24, 44, 28, 0.26)";
      ctx.beginPath();
      ctx.ellipse(x + 2, y + 4, 26, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      switch (b.id) {
        case "cottage":
          this.drawEcoCottage(ctx, x, y, time, b.phase, nightFactor);
          break;
        case "farm":
          this.drawOrganicFarm(ctx, x, y);
          break;
        case "garden":
          this.drawBotanicalGarden(ctx, x, y, time);
          break;
        case "harvester":
          this.drawRainHarvester(ctx, x, y, time);
          break;
        case "solar":
          this.drawSolarArray(ctx, x, y, time);
          break;
        case "wind":
          this.drawWindTurbine(ctx, x, y, time, b.phase);
          break;
        case "nursery":
          this.drawTreeNursery(ctx, x, y, time);
          break;
        case "compost":
          this.drawCompostHub(ctx, x, y);
          break;
        case "hall":
          this.drawEcoHall(ctx, x, y, time, nightFactor);
          break;
      }
    },

    drawIsoBox(ctx, x, y, w, d, h, leftCol, rightCol, topCol) {
      // Left wall
      ctx.fillStyle = leftCol;
      ctx.beginPath();
      ctx.moveTo(x - w, y);
      ctx.lineTo(x, y + d);
      ctx.lineTo(x, y + d - h);
      ctx.lineTo(x - w, y - h);
      ctx.closePath();
      ctx.fill();

      // Right wall
      ctx.fillStyle = rightCol;
      ctx.beginPath();
      ctx.moveTo(x + w, y);
      ctx.lineTo(x, y + d);
      ctx.lineTo(x, y + d - h);
      ctx.lineTo(x + w, y - h);
      ctx.closePath();
      ctx.fill();

      if (topCol) {
        ctx.fillStyle = topCol;
        ctx.beginPath();
        ctx.moveTo(x, y - d - h);
        ctx.lineTo(x + w, y - h);
        ctx.lineTo(x, y + d - h);
        ctx.lineTo(x - w, y - h);
        ctx.closePath();
        ctx.fill();
      }
    },

    drawEcoCottage(ctx, x, y, time, phase, nightFactor) {
      // Warm cob walls
      this.drawIsoBox(ctx, x, y + 3, 18, 10, 14, "#dfd0b4", "#c5b08f", null);

      // Living moss & wildflower pitched roof
      ctx.fillStyle = "#5aa656";
      ctx.beginPath();
      ctx.moveTo(x - 21, y - 9);
      ctx.lineTo(x, y - 27);
      ctx.lineTo(x, y - 1);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#76c265";
      ctx.beginPath();
      ctx.moveTo(x + 21, y - 9);
      ctx.lineTo(x, y - 27);
      ctx.lineTo(x, y - 1);
      ctx.closePath();
      ctx.fill();

      // Tiny roof blossoms
      ctx.fillStyle = CONFIG.PALETTE.pastelRose;
      ctx.beginPath();
      ctx.arc(x + 7, y - 14, 2, 0, Math.PI * 2);
      ctx.arc(x - 8, y - 12, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Arched wooden door & glowing window
      ctx.fillStyle = "#6e472b";
      ctx.beginPath();
      ctx.arc(x + 8, y + 1, 3.2, Math.PI, 0);
      ctx.lineTo(x + 11.2, y + 7);
      ctx.lineTo(x + 4.8, y + 7);
      ctx.closePath();
      ctx.fill();

      const glow = nightFactor > 0.15 ? "#ffe37a" : "#f7d988";
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x - 9, y - 3, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Chimney & curling smoke
      ctx.fillStyle = "#8c684f";
      ctx.fillRect(x - 10, y - 28, 5, 10);
      const puff = (time * 0.7 + phase) % 1;
      ctx.fillStyle = `rgba(248, 242, 226, ${(0.45 * (1 - puff)).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(x - 7.5 + Math.sin(time * 2 + phase) * 3, y - 30 - puff * 16, 2.5 + puff * 3, 0, Math.PI * 2);
      ctx.fill();
    },

    drawOrganicFarm(ctx, x, y) {
      // Terraced earthy crop rows
      const rows = [-6, 0, 6];
      for (const offset of rows) {
        ctx.strokeStyle = "#7a583b";
        ctx.lineWidth = 4.5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x - 20, y + offset);
        ctx.lineTo(x + 2, y + offset - 11);
        ctx.stroke();

        // Lush painted greens & golden wheat tips
        ctx.strokeStyle = "#8ccf63";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x - 19, y + offset - 2);
        ctx.lineTo(x + 1, y + offset - 13);
        ctx.stroke();
      }
      // Golden harvest accents
      ctx.fillStyle = CONFIG.PALETTE.pastelButter;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(x - 12 + i * 7, y - 2 - i * 2.5, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    },

    drawBotanicalGarden(ctx, x, y, time) {
      // Curved stone walkway
      ctx.fillStyle = "#cfc7b8";
      ctx.beginPath();
      ctx.ellipse(x, y, 16, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Turquoise mini pond in center
      ctx.fillStyle = CONFIG.PALETTE.waterTurquoise;
      ctx.beginPath();
      ctx.ellipse(x, y, 8, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pastel flower beds around perimeter
      const blooms = [
        { dx: -16, dy: -2, c: CONFIG.PALETTE.pastelRose },
        { dx: 15, dy: -1, c: CONFIG.PALETTE.pastelLavender },
        { dx: -4, dy: -10, c: CONFIG.PALETTE.pastelButter },
        { dx: 5, dy: 9, c: CONFIG.PALETTE.pastelRose }
      ];
      for (const b of blooms) {
        const bob = Math.sin(time * 2 + b.dx) * 0.8;
        ctx.fillStyle = "#5aa656";
        ctx.beginPath();
        ctx.arc(x + b.dx, y + b.dy, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = b.c;
        ctx.beginPath();
        ctx.arc(x + b.dx, y + b.dy - 1.5 + bob, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    },

    drawRainHarvester(ctx, x, y, time) {
      // Cedar frame & turquoise water tank
      this.drawIsoBox(ctx, x, y + 3, 12, 7, 16, "#45b8b8", "#2d9296", "#87e0dd");
      // Slanted leaf-shaped catchment roof
      ctx.fillStyle = "#7a583b";
      ctx.beginPath();
      ctx.moveTo(x - 16, y - 13);
      ctx.lineTo(x + 2, y - 24);
      ctx.lineTo(x + 17, y - 14);
      ctx.lineTo(x - 1, y - 5);
      ctx.closePath();
      ctx.fill();

      // Animated water droplet
      const drop = (time * 1.4) % 1;
      ctx.fillStyle = "#b8f2eb";
      ctx.beginPath();
      ctx.arc(x - 10, y - 10 + drop * 10, 1.8, 0, Math.PI * 2);
      ctx.fill();
    },

    drawSolarArray(ctx, x, y, time) {
      // Timber mounts
      ctx.strokeStyle = "#6e4e37";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 8, y + 2);
      ctx.lineTo(x - 8, y - 8);
      ctx.moveTo(x + 8, y + 2);
      ctx.lineTo(x + 8, y - 8);
      ctx.stroke();

      // Angled sapphire-teal solar panel
      const grad = ctx.createLinearGradient(x - 18, y - 18, x + 18, y);
      grad.addColorStop(0, "#245c7a");
      grad.addColorStop(0.5, "#3282a6");
      grad.addColorStop(1, "#1c4861");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x - 18, y - 6);
      ctx.lineTo(x - 2, y - 19);
      ctx.lineTo(x + 19, y - 9);
      ctx.lineTo(x + 3, y + 4);
      ctx.closePath();
      ctx.fill();

      // Golden sun-glint
      const shimmer = 0.2 + 0.25 * Math.sin(time * 2.5);
      ctx.strokeStyle = `rgba(250, 226, 140, ${shimmer.toFixed(2)})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    },

    drawWindTurbine(ctx, x, y, time, phase) {
      // Graceful tapered tower
      ctx.fillStyle = "#f2eee1";
      ctx.beginPath();
      ctx.moveTo(x - 3.5, y + 3);
      ctx.lineTo(x - 1.5, y - 34);
      ctx.lineTo(x + 1.5, y - 34);
      ctx.lineTo(x + 3.5, y + 3);
      ctx.closePath();
      ctx.fill();

      // Smooth rotating blades
      ctx.save();
      ctx.translate(x, y - 34);
      ctx.rotate(time * 2.2 + phase);
      ctx.fillStyle = "#ffffff";
      for (let i = 0; i < 3; i++) {
        ctx.rotate((Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(3.5, -8, 0.8, -19);
        ctx.quadraticCurveTo(-1.5, -9, 0, 0);
        ctx.fill();
      }
      ctx.restore();

      ctx.fillStyle = "#7dd88f";
      ctx.beginPath();
      ctx.arc(x, y - 34, 3, 0, Math.PI * 2);
      ctx.fill();
    },

    drawTreeNursery(ctx, x, y, time) {
      // Cozy wooden potting border
      this.drawIsoBox(ctx, x, y + 3, 18, 9, 4, "#856248", "#6b4d38", "#6d8c4d");
      const sway = Math.sin(time * 1.8) * 1.3;
      this.drawPainterlyTree(ctx, x - 9, y - 1, 0.72, sway);
      this.drawPainterlyTree(ctx, x + 8, y - 1, 0.78, sway * 0.9);
      this.drawPainterlyTree(ctx, x, y + 4, 0.85, sway * 1.1);
    },

    drawCompostHub(ctx, x, y) {
      this.drawIsoBox(ctx, x - 6, y + 2, 10, 6, 9, "#7d5b41", "#664933", "#649c4e");
      this.drawIsoBox(ctx, x + 8, y + 4, 9, 5, 7, "#9c785b", "#7d5b41", "#7dd88f");
      // Pastel sorting bin accent
      ctx.fillStyle = CONFIG.PALETTE.pastelButter;
      ctx.beginPath();
      ctx.arc(x - 10, y + 5, 3, 0, Math.PI * 2);
      ctx.fill();
    },

    drawEcoHall(ctx, x, y, time, nightFactor) {
      // Grand stone & timber base
      this.drawIsoBox(ctx, x, y + 4, 22, 12, 15, "#ebe2ce", "#cfc2a8", null);

      // Glass conservatory dome
      const domeGrad = ctx.createRadialGradient(x - 4, y - 22, 2, x, y - 16, 18);
      domeGrad.addColorStop(0, "rgba(184, 242, 235, 0.9)");
      domeGrad.addColorStop(1, "rgba(69, 184, 184, 0.75)");
      ctx.fillStyle = domeGrad;
      ctx.beginPath();
      ctx.arc(x, y - 13, 14, Math.PI, 0);
      ctx.closePath();
      ctx.fill();

      // Warm lantern glow
      const lantern = nightFactor > 0.15 ? "#ffe787" : "#f6cf65";
      ctx.fillStyle = lantern;
      ctx.beginPath();
      ctx.arc(x, y - 28 + Math.sin(time * 2) * 0.4, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#5c4332";
      ctx.fillRect(x - 4, y + 3, 8, 9);
    }
  };

  /* ------------------------------------------------------------------------
     8. Renderer — Depth-Sorted 2.5D Scene & Atmospheric Lighting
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

    getNightFactor() {
      const p = this.state.dayProgress;
      if (p > 0.72 && p < 0.86) return (p - 0.72) / 0.14;
      if (p >= 0.86) return (1 - p) / 0.14;
      return 0;
    }

    render(dt) {
      this.time += dt;
      const ctx = this.ctx;
      const { camera, cols, rows } = this.state;
      const nightFactor = this.getNightFactor();

      // Atmospheric background gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, this.height);
      bgGrad.addColorStop(0, CONFIG.PALETTE.skyTop);
      bgGrad.addColorStop(1, CONFIG.PALETTE.skyBottom);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, this.width, this.height);

      ctx.save();
      ctx.translate(this.width / 2, this.height / 2);
      ctx.scale(camera.zoom, camera.zoom);
      ctx.translate(-camera.x, -camera.y);

      // 1. Isometric Terrain (back-to-front)
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cell = this.state.grid[r][c];
          const pos = IsoMath.toScreen(c, r);
          PainterlyArt.drawTile(ctx, cell, pos.x, pos.y, this.time, r === rows - 1, c === cols - 1);
        }
      }

      // 2. Hover & Selection Diamond Highlights
      this.drawTileHighlights(ctx);

      // 3. Depth-sorted Trees, Rocks, Buildings & Villagers
      const villagersByDepth = this.state.villagers
        .map((v) => ({ v, depth: v.col + v.row }))
        .sort((a, b) => a.depth - b.depth);
      let vIdx = 0;

      for (let sum = 0; sum <= cols + rows - 2; sum++) {
        for (let r = 0; r < rows; r++) {
          const c = sum - r;
          if (c < 0 || c >= cols) continue;
          const cell = this.state.grid[r][c];
          const pos = IsoMath.toScreen(c, r);

          if (cell.building) {
            PainterlyArt.drawBuilding(ctx, cell.building, pos.x, pos.y, this.time, nightFactor);
          } else {
            PainterlyArt.drawNaturalFeature(ctx, cell, pos.x, pos.y, this.time);
          }
        }

        while (vIdx < villagersByDepth.length && villagersByDepth[vIdx].depth <= sum + 0.5) {
          this.drawVillager(ctx, villagersByDepth[vIdx].v);
          vIdx++;
        }
      }

      // 4. Drifting Cloud Shadows over the Valley
      ctx.save();
      for (const cloud of this.state.clouds) {
        ctx.fillStyle = "rgba(18, 36, 28, 0.09)";
        ctx.beginPath();
        ctx.ellipse(cloud.x, cloud.y, cloud.rx, cloud.ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 5. Ambient Pollen / Butterflies / Evening Fireflies
      this.drawAmbientMotes(ctx, nightFactor);

      // 6. Particles & Floating Text
      this.drawFX(ctx);

      ctx.restore();

      // 7. Atmospheric Sunlight & Golden Hour / Twilight Lighting
      this.drawAtmosphericLighting(ctx, nightFactor);
    }

    drawVillager(ctx, v) {
      const pos = IsoMath.toScreen(v.col, v.row);
      const bob = Math.abs(Math.sin(this.time * 6 + v.col * 3)) * 1.5;

      ctx.fillStyle = "rgba(20, 40, 24, 0.25)";
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y + 1, 4.5, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = v.outfit;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y - 4 - bob, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#f7d3b5";
      ctx.beginPath();
      ctx.arc(pos.x, pos.y - 9 - bob, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    drawTileHighlights(ctx) {
      const { hoveredTile, selectedTile, activeTool } = this.state;

      if (selectedTile) {
        const pos = IsoMath.toScreen(selectedTile.col, selectedTile.row);
        PainterlyArt.drawDiamondPath(ctx, pos.x, pos.y, CONFIG.TILE_W, CONFIG.TILE_H);
        ctx.strokeStyle = CONFIG.PALETTE.pastelButter;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      if (hoveredTile) {
        const { col, row } = hoveredTile;
        const cell = this.state.getCell(col, row);
        const pos = IsoMath.toScreen(col, row);
        const ty = cell?.tile === "water" ? pos.y + CONFIG.WATER_DROP : pos.y;

        let stroke = "rgba(248, 242, 226, 0.78)";
        let fill = "rgba(248, 242, 226, 0.14)";

        if (activeTool.startsWith("build:")) {
          const valid = this.sim.canPlaceBuilding(col, row, activeTool.split(":")[1]).ok;
          stroke = valid ? "rgba(125, 216, 143, 0.95)" : "rgba(229, 122, 110, 0.95)";
          fill = valid ? "rgba(125, 216, 143, 0.24)" : "rgba(229, 122, 110, 0.24)";
        }

        PainterlyArt.drawDiamondPath(ctx, pos.x, ty, CONFIG.TILE_W, CONFIG.TILE_H);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
    }

    drawAmbientMotes(ctx, nightFactor) {
      for (const m of this.state.ambientMotes) {
        const pos = IsoMath.toScreen(m.col, m.row);
        const y = pos.y - m.height + Math.sin(m.phase) * 5;
        if (nightFactor > 0.2) {
          // Warm firefly glow at dusk/night
          ctx.fillStyle = `rgba(250, 226, 140, ${(0.45 + 0.4 * Math.sin(m.phase * 2)).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(pos.x, y, 2.3, 0, Math.PI * 2);
          ctx.fill();
        } else if (m.isButterfly) {
          const wing = 2 + Math.abs(Math.sin(m.phase * 4)) * 2;
          ctx.fillStyle = m.tint;
          ctx.beginPath();
          ctx.ellipse(pos.x - 1.5, y, wing, 1.5, -0.3, 0, Math.PI * 2);
          ctx.ellipse(pos.x + 1.5, y, wing, 1.5, 0.3, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = "rgba(250, 235, 175, 0.38)";
          ctx.beginPath();
          ctx.arc(pos.x, y, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    drawFX(ctx) {
      for (const p of this.state.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.font = "bold 13px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      for (const ft of this.state.floatingTexts) {
        ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
        ctx.fillStyle = "rgba(18, 30, 22, 0.85)";
        ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;
    }

    drawAtmosphericLighting(ctx, nightFactor) {
      // Soft golden sunbeam wash from upper-left during daytime
      const sunAlpha = Math.max(0.04, 0.14 * (1 - nightFactor));
      const sunGrad = ctx.createRadialGradient(0, 0, 40, 0, 0, this.width * 0.78);
      sunGrad.addColorStop(0, `rgba(255, 228, 150, ${sunAlpha.toFixed(3)})`);
      sunGrad.addColorStop(1, "rgba(255, 228, 150, 0)");
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, this.width, this.height);

      // Golden hour / twilight atmospheric tint
      const p = this.state.dayProgress;
      if (p > 0.58 && p <= 0.74) {
        const golden = Math.sin(((p - 0.58) / 0.16) * Math.PI) * 0.14;
        ctx.fillStyle = `rgba(245, 168, 82, ${golden.toFixed(3)})`;
        ctx.fillRect(0, 0, this.width, this.height);
      }
      if (nightFactor > 0.01) {
        ctx.fillStyle = `rgba(18, 34, 56, ${(nightFactor * 0.34).toFixed(3)})`;
        ctx.fillRect(0, 0, this.width, this.height);
      }

      // Gentle painterly vignette
      const vig = ctx.createRadialGradient(
        this.width * 0.5, this.height * 0.5, this.width * 0.32,
        this.width * 0.5, this.height * 0.5, this.width * 0.75
      );
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(10, 20, 15, 0.32)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, this.width, this.height);
    }
  }

  /* ------------------------------------------------------------------------
     9. InputHandler — Isometric Picking, Pan & Zoom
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
    }

    pickTile(clientX, clientY) {
      const world = this.renderer.screenToWorld(clientX, clientY);
      const iso = IsoMath.toGrid(world.x, world.y);
      const col = Math.round(iso.col);
      const row = Math.round(iso.row);
      return this.state.getCell(col, row) ? { col, row } : null;
    }

    bindEvents() {
      this.canvas.addEventListener("mousedown", (e) => {
        if (e.button !== 0) return;
        this.isDragging = true;
        this.dragMoved = false;
        this.lastMouse = { x: e.clientX, y: e.clientY };
      });

      window.addEventListener("mousemove", (e) => {
        if (this.isDragging) {
          const dx = e.clientX - this.lastMouse.x;
          const dy = e.clientY - this.lastMouse.y;
          if (Math.hypot(dx, dy) > 4) this.dragMoved = true;

          this.state.camera.x -= dx / this.state.camera.zoom;
          this.state.camera.y -= dy / this.state.camera.zoom;
          this.clampCamera();
          this.lastMouse = { x: e.clientX, y: e.clientY };
        }

        this.state.hoveredTile = e.target === this.canvas ? this.pickTile(e.clientX, e.clientY) : null;
      });

      window.addEventListener("mouseup", (e) => {
        if (!this.isDragging) return;
        this.isDragging = false;
        if (!this.dragMoved && e.target === this.canvas) {
          const picked = this.pickTile(e.clientX, e.clientY);
          if (picked) this.handleTileClick(picked.col, picked.row);
        }
      });

      this.canvas.addEventListener("wheel", (e) => {
        e.preventDefault();
        const delta = e.deltaY < 0 ? CONFIG.CAMERA.ZOOM_STEP : -CONFIG.CAMERA.ZOOM_STEP;
        this.adjustZoom(delta);
      }, { passive: false });

      window.addEventListener("keydown", (e) => {
        this.keys.add(e.key.toLowerCase());
        if (e.key === " ") {
          e.preventDefault();
          this.state.speed = this.state.speed === 0 ? 1 : 0;
          this.bus.emit("ui:refresh");
        } else if (e.key === "Escape") {
          this.state.activeTool = "select";
          this.state.selectedTile = null;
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
      const center = IsoMath.toScreen(this.state.cols / 2 - 0.5, this.state.rows / 2 - 0.5);
      this.state.camera.x = center.x;
      this.state.camera.y = center.y;
      this.state.camera.zoom = 1.05;
    }

    clampCamera() {
      const maxX = this.state.cols * CONFIG.TILE_W * 0.55;
      const maxY = this.state.rows * CONFIG.TILE_H;
      this.state.camera.x = Math.max(-maxX, Math.min(maxX, this.state.camera.x));
      this.state.camera.y = Math.max(-100, Math.min(maxY + 100, this.state.camera.y));
    }

    handleTileClick(col, row) {
      const cell = this.state.getCell(col, row);
      if (!cell) return;

      const tool = this.state.activeTool;
      if (tool === "select") {
        this.state.selectedTile = { col, row };
        this.bus.emit("inspector:open", cell);
      } else if (tool === "gather") {
        this.sim.gatherTile(col, row);
      } else if (tool === "demolish") {
        this.sim.demolishTile(col, row);
      } else if (tool.startsWith("build:")) {
        this.sim.placeBuilding(col, row, tool.split(":")[1]);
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
        this.showToast("Valley saved to browser storage!");
      });

      document.getElementById("btn-reset").addEventListener("click", () => {
        localStorage.removeItem(CONFIG.STORAGE_KEY);
        this.state.reset(true);
        this.sim.recalculateStats();
        this.showToast("Generated a fresh Eco Valley!");
      });

      document.getElementById("btn-close-inspector").addEventListener("click", () => {
        this.el.inspector.classList.add("hidden");
        this.state.selectedTile = null;
      });

      const toggleHelp = (show) => this.el.helpModal.classList.toggle("hidden", !show);
      document.getElementById("btn-help").addEventListener("click", () => toggleHelp(true));
      document.getElementById("btn-close-help").addEventListener("click", () => toggleHelp(false));
      document.getElementById("btn-start-playing").addEventListener("click", () => toggleHelp(false));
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
      this.bus.on("inspector:open", (cell) => this.openInspector(cell));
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
      if (p < 0.25) return "Golden Dawn";
      if (p < 0.58) return "Sunlit Day";
      if (p < 0.75) return "Golden Hour";
      return "Starlit Dusk";
    }

    openInspector(cell) {
      const tileDef = CONFIG.TILES[cell.tile.toUpperCase()];
      this.el.inspector.classList.remove("hidden");
      this.el.inspectorStats.innerHTML = "";
      this.el.inspectorActions.innerHTML = "";

      if (cell.building) {
        const bDef = CONFIG.BUILDINGS[cell.building.id];
        this.el.inspectorTitle.textContent = `${bDef.icon} ${bDef.name}`;
        this.el.inspectorDesc.textContent = bDef.desc;
        this.addStatRow("Terrain", tileDef.name);
        this.addStatRow("Built", `Day ${cell.building.builtDay}`);
        this.addStatRow("Eco Harmony", `+${bDef.ecoImpact}`);
        if (bDef.popCap) this.addStatRow("Housing", `+${bDef.popCap} Villagers`);

        const clearBtn = document.createElement("button");
        clearBtn.className = "ctrl-btn danger";
        clearBtn.textContent = "🧹 Clear (50% Refund)";
        clearBtn.addEventListener("click", () => {
          this.sim.demolishTile(cell.col, cell.row);
          this.el.inspector.classList.add("hidden");
        });
        this.el.inspectorActions.appendChild(clearBtn);
      } else {
        this.el.inspectorTitle.textContent = tileDef.name;
        this.el.inspectorDesc.textContent = tileDef.desc;
        this.addStatRow("Valley Coords", `${cell.col}, ${cell.row}`);
        this.addStatRow("Buildable", tileDef.buildable ? "Yes" : "No");

        if (tileDef.gatherable) {
          const gatherBtn = document.createElement("button");
          gatherBtn.className = "ctrl-btn";
          gatherBtn.textContent = `🪓 Gather (+${tileDef.gatherable.amount} ${tileDef.gatherable.resource})`;
          gatherBtn.addEventListener("click", () => {
            this.sim.gatherTile(cell.col, cell.row);
            this.openInspector(cell);
          });
          this.el.inspectorActions.appendChild(gatherBtn);
        }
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
     11. Game — Main Loop & Bootstrap
     ------------------------------------------------------------------------ */
  class Game {
    constructor() {
      this.canvas = document.getElementById("game-canvas");
      this.bus = new EventBus();
      this.state = new GameState(this.bus);
      this.sim = new SimulationSystem(this.state, this.bus);
      this.renderer = new Renderer(this.canvas, this.state, this.sim);
      this.input = new InputHandler(this.canvas, this.state, this.renderer, this.sim, this.bus);
      this.ui = new UIManager(this.state, this.sim, this.input, this.bus);

      this.loadSavedState();
      window.addEventListener("resize", () => this.renderer.resize());

      this.lastTime = performance.now();
      requestAnimationFrame((t) => this.loop(t));
    }

    loadSavedState() {
      const saved = localStorage.getItem(CONFIG.STORAGE_KEY);
      if (saved) {
        try {
          if (this.state.deserialize(saved)) {
            this.ui.showToast("Loaded saved Eco Valley!");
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

      this.input.update(dt);
      this.sim.update(dt);
      this.renderer.render(dt);

      requestAnimationFrame((t) => this.loop(t));
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    window.ecoVillageGame = new Game();
  });
})();
