/* ==========================================================================
   Eco Village — Modular 2D Game Engine (Vanilla JS, Zero Dependencies)
   Architecture:
     1. CONFIG           - Data-driven game constants, tiles, buildings, events
     2. EventBus         - Decoupled pub/sub messaging between systems
     3. MapGenerator     - Procedural 2D tile map generation
     4. GameState        - Serialized world state, camera, resources, entities
     5. SimulationSystem - Economy ticks, villagers, eco-score, day cycle
     6. Renderer         - HTML5 Canvas 2D rendering, sprites, particles, FX
     7. InputHandler     - Mouse, wheel, keyboard pan/zoom/tile interaction
     8. UIManager        - HUD updates, build palette, inspector, modals
     9. Game             - Main loop & lifecycle bootstrap
   ========================================================================== */

(() => {
  "use strict";

  /* ------------------------------------------------------------------------
     1. CONFIG — Extendable Game Data
     ------------------------------------------------------------------------ */
  const CONFIG = {
    STORAGE_KEY: "eco_village_save_v1",
    MAP_COLS: 28,
    MAP_ROWS: 20,
    TILE_SIZE: 48,
    DAY_DURATION_SEC: 24,
    TICK_INTERVAL_SEC: 1.0,

    CAMERA: {
      MIN_ZOOM: 0.55,
      MAX_ZOOM: 2.0,
      ZOOM_STEP: 0.15,
      PAN_SPEED: 420
    },

    INITIAL_RESOURCES: {
      wood: 45,
      materials: 25,
      food: 30,
      water: 30
    },

    TILES: {
      GRASS: {
        id: "grass",
        name: "Meadow",
        desc: "Open green land ideal for eco-friendly construction.",
        color: "#4a8f58",
        accent: "#5aa368",
        buildable: true
      },
      FERTILE: {
        id: "fertile",
        name: "Fertile Soil",
        desc: "Rich loamy earth. Organic Farms produce +50% more food here.",
        color: "#3f7d47",
        accent: "#6b5b3e",
        buildable: true
      },
      FOREST: {
        id: "forest",
        name: "Ancient Woods",
        desc: "Dense trees that boost Eco Score. Use Gather to harvest Wood.",
        color: "#2e6b3e",
        accent: "#1e4d2b",
        buildable: false,
        gatherable: { resource: "wood", amount: 12, turnsInto: "grass" }
      },
      WATER: {
        id: "water",
        name: "Clear River",
        desc: "Freshwater stream. Boosts nearby Farms and Rainwater Harvesters.",
        color: "#2d87a8",
        accent: "#56b4d3",
        buildable: false
      },
      STONE: {
        id: "stone",
        name: "Stone Outcrop",
        desc: "Natural rock formation. Use Gather to collect Materials.",
        color: "#6b7873",
        accent: "#8e9c96",
        buildable: false,
        gatherable: { resource: "materials", amount: 10, turnsInto: "grass" }
      }
    },

    // Add new buildings here in future phases without touching engine code.
    BUILDINGS: {
      cottage: {
        id: "cottage",
        name: "Eco Cottage",
        icon: "🏡",
        desc: "Timber-framed home with a living moss roof. Houses 3 villagers.",
        cost: { wood: 18, materials: 8 },
        popCap: 3,
        energyUse: 1,
        ecoImpact: 1,
        produces: {},
        allowedTiles: ["grass", "fertile"]
      },
      farm: {
        id: "farm",
        name: "Organic Farm",
        icon: "🌾",
        desc: "Grows chemical-free crops. Bonus output on Fertile Soil or near Water.",
        cost: { wood: 14, materials: 4 },
        popCap: 0,
        energyUse: 0,
        ecoImpact: 2,
        produces: { food: 3 },
        allowedTiles: ["grass", "fertile"]
      },
      harvester: {
        id: "harvester",
        name: "Rain Harvester",
        icon: "💧",
        desc: "Collects & filters rainwater. +50% output adjacent to River.",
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
        desc: "Clean photovoltaic panels generating +4 Clean Energy.",
        cost: { wood: 6, materials: 16 },
        popCap: 0,
        energyUse: -4, // Negative = produces energy
        ecoImpact: 3,
        produces: {},
        allowedTiles: ["grass", "fertile"]
      },
      wind: {
        id: "wind",
        name: "Wind Turbine",
        icon: "🌬️",
        desc: "Sleek turbine generating +6 Clean Energy with animated blades.",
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
        desc: "Sustainable forestry that restores Eco Score and yields Wood.",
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
        desc: "Recycles village waste into Materials and boosts Eco Health.",
        cost: { wood: 12, materials: 8 },
        popCap: 0,
        energyUse: 1,
        ecoImpact: 5,
        produces: { materials: 2 },
        allowedTiles: ["grass", "fertile"]
      },
      hall: {
        id: "hall",
        name: "Eco Hall",
        icon: "🏛️",
        desc: "Community hub that inspires sustainability and houses 2 stewards.",
        cost: { wood: 28, materials: 24 },
        popCap: 2,
        energyUse: 2,
        ecoImpact: 8,
        produces: { food: 1, water: 1 },
        allowedTiles: ["grass", "fertile"]
      }
    },

    EVENTS: [
      { id: "sunny", name: "Sunny Skies", desc: "Solar Arrays produce +50% energy!", durationDays: 2, effect: "solarBoost" },
      { id: "rain", name: "Gentle Rain", desc: "Rain Harvesters & Farms thrive (+40% output).", durationDays: 2, effect: "waterBoost" },
      { id: "breeze", name: "Coastal Breeze", desc: "Wind Turbines spin faster (+50% energy).", durationDays: 2, effect: "windBoost" },
      { id: "birds", name: "Songbird Migration", desc: "Biodiversity flourishes (+6 Eco Score).", durationDays: 2, effect: "ecoBoost" }
    ],

    TIERS: [
      { minPop: 0, minEco: 0, name: "Seedling Hamlet" },
      { minPop: 6, minEco: 65, name: "Green Settlement" },
      { minPop: 12, minEco: 75, name: "Harmony Village" },
      { minPop: 20, minEco: 85, name: "Solar Sanctuary" },
      { minPop: 30, minEco: 92, name: "Sustainable Utopia" }
    ]
  };

  /* ------------------------------------------------------------------------
     2. EventBus — Decoupled Pub/Sub
     ------------------------------------------------------------------------ */
  class EventBus {
    constructor() {
      this.listeners = new Map();
    }

    on(event, callback) {
      if (!this.listeners.has(event)) this.listeners.set(event, []);
      this.listeners.get(event).push(callback);
    }

    emit(event, payload) {
      const list = this.listeners.get(event);
      if (!list) return;
      for (const cb of list) cb(payload);
    }
  }

  /* ------------------------------------------------------------------------
     3. MapGenerator — Procedural Terrain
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
            treeSeed: Math.random() * 100
          });
        }
        grid.push(row);
      }

      // Carve a meandering river across the map
      let riverRow = Math.floor(rows * 0.45);
      for (let c = 0; c < cols; c++) {
        const drift = Math.random();
        if (drift < 0.28 && riverRow > 2) riverRow--;
        else if (drift > 0.72 && riverRow < rows - 3) riverRow++;

        grid[riverRow][c].tile = "water";
        if (riverRow + 1 < rows && Math.random() < 0.45) {
          grid[riverRow + 1][c].tile = "water";
        }
      }

      // Mark fertile soil near riverbanks
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (grid[r][c].tile !== "grass") continue;
          if (this.hasAdjacentTile(grid, c, r, "water", 2) && Math.random() < 0.58) {
            grid[r][c].tile = "fertile";
          }
        }
      }

      // Scatter forest clusters (avoiding center starter clearing)
      const cx = Math.floor(cols / 2);
      const cy = Math.floor(rows / 2);
      for (let i = 0; i < 12; i++) {
        const fc = Math.floor(Math.random() * cols);
        const fr = Math.floor(Math.random() * rows);
        const radius = 1 + Math.floor(Math.random() * 2);
        for (let dr = -radius; dr <= radius; dr++) {
          for (let dc = -radius; dc <= radius; dc++) {
            const nr = fr + dr;
            const nc = fc + dc;
            if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
            if (Math.hypot(nc - cx, nr - cy) < 3.2) continue;
            if (grid[nr][nc].tile === "grass" && Math.random() < 0.72) {
              grid[nr][nc].tile = "forest";
            }
          }
        }
      }

      // Scatter stone outcrops
      for (let i = 0; i < 16; i++) {
        const sc = Math.floor(Math.random() * cols);
        const sr = Math.floor(Math.random() * rows);
        if (Math.hypot(sc - cx, sr - cy) < 3.5) continue;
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
     4. GameState — Central State & Persistence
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
      this.ecoScore = 88;
      this.day = 1;
      this.dayProgress = 0; // 0..1
      this.speed = 1;       // 0, 1, 2
      this.activeEvent = null;
      this.eventDaysLeft = 0;

      this.activeTool = "select"; // select | gather | demolish | build:<id>
      this.selectedTile = null;
      this.hoveredTile = null;

      this.villagers = [];
      this.particles = [];
      this.floatingTexts = [];
      this.logs = [
        { day: 1, text: "Welcome! Gather wood & stone, then build cottages & clean energy." }
      ];

      this.camera = {
        x: (this.cols * CONFIG.TILE_SIZE) / 2,
        y: (this.rows * CONFIG.TILE_SIZE) / 2,
        zoom: 1.05
      };

      if (emit) {
        this.bus.emit("state:reset");
        this.bus.emit("ui:refresh");
      }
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

    addFloatingText(worldX, worldY, text, color = "#eef7f0") {
      this.floatingTexts.push({
        x: worldX,
        y: worldY,
        text,
        color,
        life: 1.3,
        maxLife: 1.3
      });
    }

    spawnParticles(worldX, worldY, color = "#58d68d", count = 8) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 18 + Math.random() * 42;
        this.particles.push({
          x: worldX,
          y: worldY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 15,
          size: 2.5 + Math.random() * 3,
          color,
          life: 0.65 + Math.random() * 0.35,
          maxLife: 1.0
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
      this.dayProgress = data.dayProgress || 0;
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

    createVillager(col, row) {
      const c = col ?? Math.floor(this.cols / 2);
      const r = row ?? Math.floor(this.rows / 2);
      const colors = ["#f5cba7", "#f9e79f", "#aed6f1", "#d2b4de", "#a9dfbf"];
      return {
        x: (c + 0.5) * CONFIG.TILE_SIZE,
        y: (r + 0.5) * CONFIG.TILE_SIZE,
        targetX: (c + 0.5) * CONFIG.TILE_SIZE,
        targetY: (r + 0.5) * CONFIG.TILE_SIZE,
        waitTimer: Math.random() * 2,
        shirtColor: colors[Math.floor(Math.random() * colors.length)],
        speed: 26 + Math.random() * 14
      };
    }
  }

  /* ------------------------------------------------------------------------
     5. SimulationSystem — Economy, Villagers, Events & Actions
     ------------------------------------------------------------------------ */
  class SimulationSystem {
    constructor(state, bus) {
      this.state = state;
      this.bus = bus;
      this.tickAccumulator = 0;
    }

    update(dt) {
      this.updateFX(dt);
      if (this.state.speed === 0) return;

      const simDt = dt * this.state.speed;
      this.updateVillagers(simDt);

      // Day/Night cycle
      this.state.dayProgress += simDt / CONFIG.DAY_DURATION_SEC;
      if (this.state.dayProgress >= 1) {
        this.state.dayProgress -= 1;
        this.onNewDay();
      }

      // Economy tick
      this.tickAccumulator += simDt;
      if (this.tickAccumulator >= CONFIG.TICK_INTERVAL_SEC) {
        this.tickAccumulator -= CONFIG.TICK_INTERVAL_SEC;
        this.processEconomyTick();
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
        ft.y -= 22 * dt;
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
        const dx = v.targetX - v.x;
        const dy = v.targetY - v.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 3) {
          v.waitTimer -= dt;
          if (v.waitTimer <= 0) {
            v.waitTimer = 1.5 + Math.random() * 3.5;
            if (buildingCells.length > 0 && Math.random() < 0.75) {
              const dest = buildingCells[Math.floor(Math.random() * buildingCells.length)];
              v.targetX = (dest.c + 0.25 + Math.random() * 0.5) * CONFIG.TILE_SIZE;
              v.targetY = (dest.r + 0.25 + Math.random() * 0.5) * CONFIG.TILE_SIZE;
            } else {
              const rc = Math.max(1, Math.min(this.state.cols - 2, Math.floor(v.x / CONFIG.TILE_SIZE) + Math.floor(Math.random() * 5 - 2)));
              const rr = Math.max(1, Math.min(this.state.rows - 2, Math.floor(v.y / CONFIG.TILE_SIZE) + Math.floor(Math.random() * 5 - 2)));
              if (this.state.grid[rr][rc].tile !== "water") {
                v.targetX = (rc + 0.5) * CONFIG.TILE_SIZE;
                v.targetY = (rr + 0.5) * CONFIG.TILE_SIZE;
              }
            }
          }
        } else {
          v.x += (dx / dist) * v.speed * dt;
          v.y += (dy / dist) * v.speed * dt;
        }
      }
    }

    onNewDay() {
      this.state.day++;

      // Update active event duration
      if (this.state.activeEvent) {
        this.state.eventDaysLeft--;
        if (this.state.eventDaysLeft <= 0) {
          this.state.addLog(`${this.state.activeEvent.name} has ended.`);
          this.state.activeEvent = null;
        }
      } else if (this.state.day >= 2 && Math.random() < 0.45) {
        const ev = CONFIG.EVENTS[Math.floor(Math.random() * CONFIG.EVENTS.length)];
        this.state.activeEvent = ev;
        this.state.eventDaysLeft = ev.durationDays;
        this.state.addLog(`🌤️ ${ev.name}: ${ev.desc}`);
        this.bus.emit("toast", { message: `${ev.name}: ${ev.desc}` });
      }

      // Villager growth when food, water & housing are healthy
      if (
        this.state.population < this.state.popCap &&
        this.state.resources.food >= 8 &&
        this.state.resources.water >= 8
      ) {
        this.state.population++;
        const home = this.findRandomBuilding("cottage") || this.findRandomBuilding("hall");
        this.state.villagers.push(this.state.createVillager(home?.col, home?.row));
        this.state.addLog("🧑‍🌾 A new villager joined your Eco Village!");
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

      // Villager consumption (gentle, balanced)
      const popConsumption = this.state.population * 0.08;
      this.state.resources.wood += gain.wood;
      this.state.resources.materials += gain.materials;
      this.state.resources.food = Math.max(0, this.state.resources.food + gain.food - popConsumption);
      this.state.resources.water = Math.max(0, this.state.resources.water + gain.water - popConsumption);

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
            const mult = this.getBuildingMultiplier(cell, evEffect);
            energyNet += Math.abs(def.energyUse) * mult;
          } else {
            energyNet -= def.energyUse;
          }

          buildingEco += def.ecoImpact;
        }
      }

      this.state.popCap = popCap;
      this.state.netEnergy = Math.round(energyNet);

      // Eco Score: base from remaining forests + eco buildings - energy deficit penalty
      const baseEco = 55 + Math.min(25, forestCount * 0.45) + Math.min(30, buildingEco * 0.9);
      const energyPenalty = this.state.netEnergy < 0 ? Math.abs(this.state.netEnergy) * 3 : 0;
      const eventBonus = evEffect === "ecoBoost" ? 6 : 0;
      this.state.ecoScore = Math.max(0, Math.min(100, Math.round(baseEco - energyPenalty + eventBonus)));
    }

    canPlaceBuilding(col, row, buildingId) {
      const cell = this.state.getCell(col, row);
      const def = CONFIG.BUILDINGS[buildingId];
      if (!cell || !def) return { ok: false, reason: "Invalid tile." };
      if (cell.building) return { ok: false, reason: "Tile already occupied." };
      if (!def.allowedTiles.includes(cell.tile)) {
        return { ok: false, reason: `Cannot build on ${CONFIG.TILES[cell.tile.toUpperCase()].name}.` };
      }
      if (!this.state.canAfford(def.cost)) {
        return { ok: false, reason: "Not enough resources." };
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
      cell.building = {
        id: buildingId,
        builtDay: this.state.day,
        phase: Math.random() * Math.PI * 2
      };

      const wx = (col + 0.5) * CONFIG.TILE_SIZE;
      const wy = (row + 0.5) * CONFIG.TILE_SIZE;
      this.state.spawnParticles(wx, wy, "#58d68d", 10);
      this.state.addFloatingText(wx, wy - 12, `+ ${def.name}`, "#58d68d");
      this.recalculateStats();
      this.bus.emit("ui:refresh");
      return true;
    }

    gatherTile(col, row) {
      const cell = this.state.getCell(col, row);
      if (!cell) return false;
      const tileDef = CONFIG.TILES[cell.tile.toUpperCase()];
      if (!tileDef?.gatherable) {
        this.bus.emit("toast", { message: "Nothing to gather here. Click Forests or Stone.", warn: true });
        return false;
      }

      const { resource, amount, turnsInto } = tileDef.gatherable;
      this.state.resources[resource] += amount;
      cell.tile = turnsInto;

      const wx = (col + 0.5) * CONFIG.TILE_SIZE;
      const wy = (row + 0.5) * CONFIG.TILE_SIZE;
      this.state.spawnParticles(wx, wy, "#f4d03f", 10);
      this.state.addFloatingText(wx, wy - 10, `+${amount} ${resource}`, "#f4d03f");
      this.recalculateStats();
      this.bus.emit("ui:refresh");
      return true;
    }

    demolishTile(col, row) {
      const cell = this.state.getCell(col, row);
      if (!cell || !cell.building) {
        this.bus.emit("toast", { message: "No building on this tile.", warn: true });
        return false;
      }

      const def = CONFIG.BUILDINGS[cell.building.id];
      // Refund 50% of build cost
      for (const [res, amt] of Object.entries(def.cost)) {
        this.state.resources[res] += Math.floor(amt * 0.5);
      }

      cell.building = null;
      const wx = (col + 0.5) * CONFIG.TILE_SIZE;
      const wy = (row + 0.5) * CONFIG.TILE_SIZE;
      this.state.spawnParticles(wx, wy, "#ec7063", 8);
      this.state.addFloatingText(wx, wy - 10, `Cleared ${def.name}`, "#ec7063");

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
     6. Renderer — Canvas 2D Drawing Pipeline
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
      const { camera, cols, rows } = this.state;
      const ts = CONFIG.TILE_SIZE;

      ctx.clearRect(0, 0, this.width, this.height);
      ctx.fillStyle = "#16261d";
      ctx.fillRect(0, 0, this.width, this.height);

      ctx.save();
      ctx.translate(this.width / 2, this.height / 2);
      ctx.scale(camera.zoom, camera.zoom);
      ctx.translate(-camera.x, -camera.y);

      // 1. Terrain tiles
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          this.drawTile(ctx, this.state.grid[r][c], c * ts, r * ts, ts);
        }
      }

      // 2. Subtle grid lines
      ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
      ctx.lineWidth = 1;
      for (let c = 0; c <= cols; c++) {
        ctx.beginPath();
        ctx.moveTo(c * ts, 0);
        ctx.lineTo(c * ts, rows * ts);
        ctx.stroke();
      }
      for (let r = 0; r <= rows; r++) {
        ctx.beginPath();
        ctx.moveTo(0, r * ts);
        ctx.lineTo(cols * ts, r * ts);
        ctx.stroke();
      }

      // 3. Buildings
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cell = this.state.grid[r][c];
          if (cell.building) {
            this.drawBuilding(ctx, cell.building, c * ts, r * ts, ts);
          }
        }
      }

      // 4. Villagers
      this.drawVillagers(ctx);

      // 5. Hover & Selection highlights
      this.drawOverlays(ctx, ts);

      // 6. Particles & Floating Text
      this.drawFX(ctx);

      ctx.restore();

      // 7. Day/Night ambient tint
      this.drawDaylightOverlay(ctx);
    }

    drawTile(ctx, cell, x, y, ts) {
      const tileDef = CONFIG.TILES[cell.tile.toUpperCase()];
      ctx.fillStyle = tileDef.color;
      ctx.fillRect(x, y, ts, ts);

      if (cell.tile === "water") {
        const wave = Math.sin(this.time * 2.5 + cell.col * 0.8 + cell.row) * 2;
        ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
        ctx.fillRect(x + 8, y + 14 + wave, 14, 3);
        ctx.fillRect(x + 24, y + 30 - wave, 12, 3);
      } else if (cell.tile === "fertile") {
        ctx.fillStyle = "rgba(107, 91, 62, 0.35)";
        ctx.fillRect(x + 6, y + 10, ts - 12, 4);
        ctx.fillRect(x + 6, y + 22, ts - 12, 4);
        ctx.fillRect(x + 6, y + 34, ts - 12, 4);
      } else if (cell.tile === "forest") {
        const sway = Math.sin(this.time * 1.8 + cell.treeSeed) * 1.5;
        this.drawTree(ctx, x + 15 + sway, y + 20, 10);
        this.drawTree(ctx, x + 33 + sway * 0.7, y + 24, 9);
        this.drawTree(ctx, x + 24 + sway * 0.9, y + 35, 11);
      } else if (cell.tile === "stone") {
        ctx.fillStyle = "#8a9691";
        ctx.beginPath();
        ctx.moveTo(x + 10, y + 36);
        ctx.lineTo(x + 18, y + 16);
        ctx.lineTo(x + 32, y + 14);
        ctx.lineTo(x + 39, y + 36);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#adb8b3";
        ctx.beginPath();
        ctx.moveTo(x + 18, y + 16);
        ctx.lineTo(x + 32, y + 14);
        ctx.lineTo(x + 26, y + 26);
        ctx.closePath();
        ctx.fill();
      } else {
        // Subtle meadow blade
        ctx.fillStyle = tileDef.accent;
        ctx.fillRect(x + ((cell.col * 13) % 30) + 8, y + ((cell.row * 17) % 28) + 8, 3, 5);
      }
    }

    drawTree(ctx, cx, cy, r) {
      ctx.fillStyle = "#5c4033";
      ctx.fillRect(cx - 2, cy + 2, 4, 8);
      ctx.fillStyle = "#1d5c32";
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#2e8b4e";
      ctx.beginPath();
      ctx.arc(cx - 2, cy - 2, r * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }

    drawBuilding(ctx, b, x, y, ts) {
      const cx = x + ts / 2;
      const cy = y + ts / 2;

      switch (b.id) {
        case "cottage": {
          // Timber base
          ctx.fillStyle = "#d9c2a3";
          ctx.fillRect(x + 10, y + 20, 28, 20);
          // Mossy green roof
          ctx.fillStyle = "#3b8c52";
          ctx.beginPath();
          ctx.moveTo(x + 6, y + 22);
          ctx.lineTo(cx, y + 8);
          ctx.lineTo(x + 42, y + 22);
          ctx.closePath();
          ctx.fill();
          // Door & warm window
          ctx.fillStyle = "#6e472b";
          ctx.fillRect(cx - 3, y + 29, 6, 11);
          ctx.fillStyle = "#f9e79f";
          ctx.fillRect(x + 14, y + 25, 5, 5);
          break;
        }
        case "farm": {
          ctx.fillStyle = "#6b4f35";
          ctx.fillRect(x + 6, y + 8, 36, 32);
          ctx.fillStyle = "#76b852";
          for (let row = 0; row < 3; row++) {
            ctx.fillRect(x + 9, y + 12 + row * 9, 30, 5);
          }
          ctx.fillStyle = "#f4d03f";
          ctx.fillRect(x + 12, y + 12, 4, 4);
          ctx.fillRect(x + 28, y + 21, 4, 4);
          break;
        }
        case "harvester": {
          ctx.fillStyle = "#85929e";
          ctx.fillRect(x + 12, y + 16, 24, 24);
          ctx.fillStyle = "#3498db";
          ctx.fillRect(x + 15, y + 20, 18, 14);
          ctx.fillStyle = "#aed6f1";
          ctx.beginPath();
          ctx.moveTo(x + 10, y + 16);
          ctx.lineTo(x + 38, y + 12);
          ctx.lineTo(x + 38, y + 17);
          ctx.closePath();
          ctx.fill();
          break;
        }
        case "solar": {
          ctx.fillStyle = "#2c3e50";
          ctx.fillRect(x + 8, y + 14, 32, 22);
          ctx.fillStyle = "#2980b9";
          ctx.fillRect(x + 10, y + 16, 13, 18);
          ctx.fillRect(x + 25, y + 16, 13, 18);
          ctx.strokeStyle = "#85c1e9";
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 10, y + 16, 28, 18);
          break;
        }
        case "wind": {
          // Tower
          ctx.fillStyle = "#ecf0f1";
          ctx.fillRect(cx - 2, y + 18, 4, 24);
          // Rotating blades
          ctx.save();
          ctx.translate(cx, y + 18);
          ctx.rotate(this.time * 2.4 + b.phase);
          ctx.fillStyle = "#ffffff";
          for (let i = 0; i < 3; i++) {
            ctx.rotate((Math.PI * 2) / 3);
            ctx.fillRect(-1.5, 0, 3, 15);
          }
          ctx.restore();
          ctx.fillStyle = "#58d68d";
          ctx.beginPath();
          ctx.arc(cx, y + 18, 3, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case "nursery": {
          ctx.fillStyle = "#5d4037";
          ctx.strokeStyle = "#8d6e63";
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 8, y + 10, 32, 30);
          this.drawTree(ctx, x + 17, y + 22, 6);
          this.drawTree(ctx, x + 31, y + 22, 6);
          this.drawTree(ctx, x + 24, y + 32, 7);
          break;
        }
        case "compost": {
          ctx.fillStyle = "#5c4a38";
          ctx.fillRect(x + 10, y + 14, 28, 24);
          ctx.fillStyle = "#58d68d";
          ctx.beginPath();
          ctx.arc(cx, y + 26, 7, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case "hall": {
          ctx.fillStyle = "#e8dcc4";
          ctx.fillRect(x + 7, y + 16, 34, 24);
          ctx.fillStyle = "#2e8b57";
          ctx.beginPath();
          ctx.moveTo(x + 4, y + 18);
          ctx.lineTo(cx, y + 5);
          ctx.lineTo(x + 44, y + 18);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#f4d03f";
          ctx.beginPath();
          ctx.arc(cx, y + 13, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#5d4037";
          ctx.fillRect(cx - 4, y + 28, 8, 12);
          break;
        }
      }
    }

    drawVillagers(ctx) {
      for (const v of this.state.villagers) {
        ctx.fillStyle = "rgba(0,0,0,0.25)";
        ctx.beginPath();
        ctx.ellipse(v.x, v.y + 5, 4, 2, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = v.shirtColor;
        ctx.beginPath();
        ctx.arc(v.x, v.y, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#f5cba7";
        ctx.beginPath();
        ctx.arc(v.x, v.y - 4.5, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawOverlays(ctx, ts) {
      const { hoveredTile, selectedTile, activeTool } = this.state;

      if (selectedTile) {
        ctx.strokeStyle = "#f4d03f";
        ctx.lineWidth = 2.5;
        ctx.strokeRect(selectedTile.col * ts + 1, selectedTile.row * ts + 1, ts - 2, ts - 2);
      }

      if (hoveredTile) {
        const { col, row } = hoveredTile;
        let color = "rgba(255, 255, 255, 0.55)";

        if (activeTool.startsWith("build:")) {
          const bId = activeTool.split(":")[1];
          const valid = this.sim.canPlaceBuilding(col, row, bId).ok;
          color = valid ? "rgba(88, 214, 141, 0.85)" : "rgba(236, 112, 99, 0.85)";
          ctx.fillStyle = valid ? "rgba(88, 214, 141, 0.2)" : "rgba(236, 112, 99, 0.2)";
          ctx.fillRect(col * ts, row * ts, ts, ts);
        }

        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.strokeRect(col * ts + 1, row * ts + 1, ts - 2, ts - 2);
      }
    }

    drawFX(ctx) {
      for (const p of this.state.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;

      ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      for (const ft of this.state.floatingTexts) {
        ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
        ctx.fillStyle = "#0e1913";
        ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;
    }

    drawDaylightOverlay(ctx) {
      // Smooth dusk/night tint around dayProgress 0.72..0.96
      const p = this.state.dayProgress;
      let alpha = 0;
      if (p > 0.68 && p < 0.84) {
        alpha = ((p - 0.68) / 0.16) * 0.28;
      } else if (p >= 0.84) {
        alpha = ((1 - p) / 0.16) * 0.28;
      }
      if (alpha > 0.01) {
        ctx.fillStyle = `rgba(12, 22, 38, ${alpha.toFixed(3)})`;
        ctx.fillRect(0, 0, this.width, this.height);
      }
    }
  }

  /* ------------------------------------------------------------------------
     7. InputHandler — Camera Pan/Zoom & Tile Clicks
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

        if (e.target === this.canvas) {
          const world = this.renderer.screenToWorld(e.clientX, e.clientY);
          const col = Math.floor(world.x / CONFIG.TILE_SIZE);
          const row = Math.floor(world.y / CONFIG.TILE_SIZE);
          this.state.hoveredTile = this.state.getCell(col, row) ? { col, row } : null;
        } else {
          this.state.hoveredTile = null;
        }
      });

      window.addEventListener("mouseup", (e) => {
        if (!this.isDragging) return;
        this.isDragging = false;
        if (!this.dragMoved && e.target === this.canvas) {
          const world = this.renderer.screenToWorld(e.clientX, e.clientY);
          const col = Math.floor(world.x / CONFIG.TILE_SIZE);
          const row = Math.floor(world.y / CONFIG.TILE_SIZE);
          this.handleTileClick(col, row);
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

      window.addEventListener("keyup", (e) => {
        this.keys.delete(e.key.toLowerCase());
      });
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
      this.state.camera.x = (this.state.cols * CONFIG.TILE_SIZE) / 2;
      this.state.camera.y = (this.state.rows * CONFIG.TILE_SIZE) / 2;
      this.state.camera.zoom = 1.05;
    }

    clampCamera() {
      const maxW = this.state.cols * CONFIG.TILE_SIZE;
      const maxH = this.state.rows * CONFIG.TILE_SIZE;
      this.state.camera.x = Math.max(0, Math.min(maxW, this.state.camera.x));
      this.state.camera.y = Math.max(0, Math.min(maxH, this.state.camera.y));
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
        const bId = tool.split(":")[1];
        this.sim.placeBuilding(col, row, bId);
      }
    }
  }

  /* ------------------------------------------------------------------------
     8. UIManager — DOM HUD, Palette, Inspector & Modals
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

      document.getElementById("btn-zoom-in").addEventListener("click", () => this.input.adjustZoom(0.15));
      document.getElementById("btn-zoom-out").addEventListener("click", () => this.input.adjustZoom(-0.15));
      document.getElementById("btn-center-cam").addEventListener("click", () => this.input.centerCamera());

      document.getElementById("btn-save").addEventListener("click", () => {
        localStorage.setItem(CONFIG.STORAGE_KEY, this.state.serialize());
        this.showToast("Village saved to browser storage!");
      });

      document.getElementById("btn-reset").addEventListener("click", () => {
        localStorage.removeItem(CONFIG.STORAGE_KEY);
        this.state.reset(true);
        this.sim.recalculateStats();
        this.showToast("Started a fresh Eco Village!");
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

      // Update Village Tier
      let tierName = CONFIG.TIERS[0].name;
      for (const t of CONFIG.TIERS) {
        if (this.state.population >= t.minPop && this.state.ecoScore >= t.minEco) {
          tierName = t.name;
        }
      }
      this.el.tier.textContent = tierName;

      // Speed buttons
      [0, 1, 2].forEach((spd) => {
        document.getElementById(`btn-speed-${spd}`).classList.toggle("active", this.state.speed === spd);
      });

      // Active event badge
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
        const bId = btn.dataset.tool.split(":")[1];
        const def = CONFIG.BUILDINGS[bId];
        btn.classList.toggle("unaffordable", !this.state.canAfford(def.cost));
      });
    }

    getTimePhaseLabel() {
      const p = this.state.dayProgress;
      if (p < 0.25) return "Morning";
      if (p < 0.55) return "Afternoon";
      if (p < 0.78) return "Evening";
      return "Night";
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
        this.addStatRow("Eco Impact", `+${bDef.ecoImpact}`);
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
        this.addStatRow("Coordinates", `${cell.col}, ${cell.row}`);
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
     9. Game — Bootstrap & Main Loop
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
            this.ui.showToast("Loaded saved Eco Village!");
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
