/*
 * CyberPet settings window (github.com/verdoxOP/deskimon src/settings.ts + settings.html),
 * ported to mount inside a desktop window. Behaviour is unchanged; invoke()/listen() come
 * from a TauriBridge, lookups are scoped to the mount root, and the voice-chat toggle is
 * gone because browsers can't see other apps' microphone streams.
 */
import {
  fetchPokemonList,
  fetchGeneration,
  fetchEvolutionFamily,
  flattenEvolutionFamily,
  hasSpecialAnims,
  staticSpriteUrl,
  type PokemonEntry,
} from "@/components/cyberpet/sprites";
import type { TauriBridge, Unlisten } from "@/components/cyberpet/tauri-bridge";

// Bounded-concurrency map: hasSpecialAnims() does a real network fetch
// (cached in localStorage afterward), so running it across a whole
// species list with unlimited concurrency would fire hundreds of
// requests at once.
async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

interface Config {
  activePokemonId: number;
  wanderEnabled: boolean;
  typingEnabled: boolean;
  musicEnabled: boolean;
  vcEnabled: boolean;
  hideOnFullscreen: boolean;
  sleepAfterSecs: number;
  typingDecayMs: number;
  pollIntervalMs: number;
  walkSpeed: number;
  scale: number;
  vcApps: string[];
  wanderBounds: [number, number, number, number] | null;
}

type PetState = "wander" | "sleep" | "typing" | "dance" | "vc";
interface StatePayload {
  state: PetState;
  meta?: { track?: string; vcApp?: string };
}

const SETTINGS_MARKUP = `
<main id="panel">
      <header>
        <h1>CYBER<span>PET</span></h1>
        <p class="sub">// companion control interface</p>
      </header>

      <section class="block">
        <h2>Active Species</h2>
        <div class="filter-row">
          <input id="search" type="text" placeholder="filter species..." />
          <select id="gen-select">
            <option value="0">All (Gen 1–9)</option>
            <option value="1">Gen 1 — Kanto</option>
            <option value="2">Gen 2 — Johto</option>
            <option value="3">Gen 3 — Hoenn</option>
            <option value="4">Gen 4 — Sinnoh</option>
            <option value="5">Gen 5 — Unova</option>
            <option value="6">Gen 6 — Kalos</option>
            <option value="7">Gen 7 — Alola</option>
            <option value="8">Gen 8 — Galar</option>
            <option value="9">Gen 9 — Paldea</option>
          </select>
        </div>
        <label class="toggle small">
          <input type="checkbox" id="filter-special" />
          Only species with bonus animations (Pose, Attack, Rotate, ...)
        </label>
        <div id="grid" class="grid"></div>

        <div id="evo-family" class="hidden">
          <h3>Evolution Family</h3>
          <div id="evo-grid" class="grid"></div>
        </div>
      </section>

      <section class="block">
        <h2>Behaviors</h2>
        <label class="toggle"><input type="checkbox" id="toggle-wander" /> Idle wandering / sleep</label>
        <label class="toggle"><input type="checkbox" id="toggle-typing" /> Typing reaction (keys on this page)</label>
        <label class="toggle"><input type="checkbox" id="toggle-music" /> Music reaction (Music app)</label>
        <label class="toggle"><input type="checkbox" id="toggle-fullscreen" /> Hide during fullscreen (Hyprland)</label>
      </section>

      <section class="block">
        <h2>Wander Area</h2>
        <div id="wander-area-status">Whole screen</div>
        <div class="button-row">
          <button id="draw-area">Draw Area</button>
          <button id="clear-area">Reset to Full Screen</button>
        </div>
      </section>

      <section class="block">
        <h2>Tuning</h2>
        <label class="range">
          Sleep after idle (sec)
          <input id="range-sleep" type="range" min="15" max="900" step="15" />
          <span id="range-sleep-val"></span>
        </label>
        <label class="range">
          Walk speed (px/s)
          <input id="range-speed" type="range" min="10" max="120" step="5" />
          <span id="range-speed-val"></span>
        </label>
        <label class="range">
          Scale
          <input id="range-scale" type="range" min="50" max="300" step="10" />
          <span id="range-scale-val"></span>
        </label>
      </section>

      <footer>
        <div id="status">STATE: <span id="status-val">--</span></div>
        <button id="save">APPLY</button>
      </footer>
    </main>`;

export function mountSettings(root: HTMLElement, { invoke, listen }: TauriBridge): () => void {
root.innerHTML = SETTINGS_MARKUP;
const unlisteners: Unlisten[] = [];
const grid = root.querySelector("#grid") as HTMLDivElement;
const search = root.querySelector("#search") as HTMLInputElement;
const genSelect = root.querySelector("#gen-select") as HTMLSelectElement;
const evoFamilyBlock = root.querySelector("#evo-family") as HTMLDivElement;
const evoGrid = root.querySelector("#evo-grid") as HTMLDivElement;
const statusVal = root.querySelector("#status-val") as HTMLSpanElement;
const saveBtn = root.querySelector("#save") as HTMLButtonElement;

const toggleWander = root.querySelector("#toggle-wander") as HTMLInputElement;
const toggleTyping = root.querySelector("#toggle-typing") as HTMLInputElement;
const toggleMusic = root.querySelector("#toggle-music") as HTMLInputElement;
const toggleFullscreen = root.querySelector("#toggle-fullscreen") as HTMLInputElement;

const rangeSleep = root.querySelector("#range-sleep") as HTMLInputElement;
const rangeSleepVal = root.querySelector("#range-sleep-val") as HTMLSpanElement;
const rangeSpeed = root.querySelector("#range-speed") as HTMLInputElement;
const rangeSpeedVal = root.querySelector("#range-speed-val") as HTMLSpanElement;
const rangeScale = root.querySelector("#range-scale") as HTMLInputElement;
const rangeScaleVal = root.querySelector("#range-scale-val") as HTMLSpanElement;

const wanderAreaStatus = root.querySelector("#wander-area-status") as HTMLDivElement;
const drawAreaBtn = root.querySelector("#draw-area") as HTMLButtonElement;
const clearAreaBtn = root.querySelector("#clear-area") as HTMLButtonElement;
const filterSpecial = root.querySelector("#filter-special") as HTMLInputElement;

let config: Config;
let pokemon: PokemonEntry[] = [];
let evoRequestId = 0;
let gridRequestId = 0;

function markActive(id: number) {
  root
    .querySelectorAll(".mon")
    .forEach((n) => n.classList.toggle("active", n.getAttribute("data-id") === String(id)));
}

function selectSpecies(id: number) {
  config.activePokemonId = id;
  markActive(id);
  void loadEvoFamily(id);
}

function makeTile(p: PokemonEntry): HTMLDivElement {
  const el = document.createElement("div");
  el.className = "mon" + (p.id === config.activePokemonId ? " active" : "");
  el.dataset.id = String(p.id);
  el.innerHTML = `<img src="${staticSpriteUrl(p.id)}" loading="lazy" /><span>${p.name}</span>`;
  el.addEventListener("click", () => selectSpecies(p.id));
  return el;
}

function renderGrid(list: PokemonEntry[], filter: string) {
  grid.innerHTML = "";
  const f = filter.trim().toLowerCase();
  for (const p of list) {
    if (f && !p.name.includes(f)) continue;
    grid.appendChild(makeTile(p));
  }
}

// Re-applies both the text filter and (if checked) the "only species with
// bonus animations" filter to whatever `pokemon` currently holds.
async function refreshGrid() {
  const requestId = ++gridRequestId;
  if (!filterSpecial.checked) {
    renderGrid(pokemon, search.value);
    return;
  }
  grid.innerHTML = '<p style="font-size:11px;color:rgba(255,255,255,.5)">Checking animations…</p>';
  const flags = await mapWithConcurrency(pokemon, 12, (p) => hasSpecialAnims(p.id));
  if (requestId !== gridRequestId) return; // superseded by a newer request
  const special = pokemon.filter((_, i) => flags[i]);
  renderGrid(special, search.value);
}

// Traces the full evolution tree for `id` (branches included, e.g. Eevee's
// five stones) and shows every stage as a clickable thumbnail row so
// switching the pet to "the evolved form" doesn't require hunting through
// the whole species list.
async function loadEvoFamily(id: number) {
  const requestId = ++evoRequestId;
  const tree = await fetchEvolutionFamily(id);
  if (requestId !== evoRequestId) return; // superseded by a newer selection

  const members = tree ? flattenEvolutionFamily(tree) : [];
  if (members.length <= 1) {
    evoFamilyBlock.classList.add("hidden");
    return;
  }
  evoGrid.innerHTML = "";
  for (const m of members) {
    evoGrid.appendChild(makeTile(m));
  }
  evoFamilyBlock.classList.remove("hidden");
}

async function loadSpeciesList() {
  const gen = Number(genSelect.value);
  try {
    // 1025 covers the full National Pokedex through Gen 9 (Scarlet/Violet).
    pokemon = gen === 0 ? await fetchPokemonList(1025) : await fetchGeneration(gen);
  } catch {
    pokemon = [];
    grid.innerHTML = '<p style="font-size:11px;color:rgba(255,255,255,.5)">Could not reach pokeapi.co — check your connection.</p>';
    return;
  }
  await refreshGrid();
}

function syncFormFromConfig() {
  toggleWander.checked = config.wanderEnabled;
  toggleTyping.checked = config.typingEnabled;
  toggleMusic.checked = config.musicEnabled;
  toggleFullscreen.checked = config.hideOnFullscreen;
  rangeSleep.value = String(config.sleepAfterSecs);
  rangeSleepVal.textContent = `${config.sleepAfterSecs}s`;
  rangeSpeed.value = String(config.walkSpeed);
  rangeSpeedVal.textContent = `${config.walkSpeed}`;
  rangeScale.value = String(config.scale);
  rangeScaleVal.textContent = `${config.scale}%`;
  updateWanderAreaStatus();
}

function updateWanderAreaStatus() {
  const b = config.wanderBounds;
  wanderAreaStatus.textContent = b ? `Custom area: ${b[2]}×${b[3]} px` : "Whole screen";
}

for (const [input, label, suffix] of [
  [rangeSleep, rangeSleepVal, "s"],
  [rangeSpeed, rangeSpeedVal, ""],
  [rangeScale, rangeScaleVal, "%"],
] as [HTMLInputElement, HTMLSpanElement, string][]) {
  input.addEventListener("input", () => {
    label.textContent = `${input.value}${suffix}`;
  });
}

search.addEventListener("input", () => void refreshGrid());
genSelect.addEventListener("change", () => void loadSpeciesList());
filterSpecial.addEventListener("change", () => void refreshGrid());

saveBtn.addEventListener("click", async () => {
  config.wanderEnabled = toggleWander.checked;
  config.typingEnabled = toggleTyping.checked;
  config.musicEnabled = toggleMusic.checked;
  config.hideOnFullscreen = toggleFullscreen.checked;
  config.sleepAfterSecs = Number(rangeSleep.value);
  config.walkSpeed = Number(rangeSpeed.value);
  config.scale = Number(rangeScale.value);
  await invoke("set_config", { newConfig: config });
});

drawAreaBtn.addEventListener("click", async () => {
  await invoke("open_region_picker");
});

clearAreaBtn.addEventListener("click", async () => {
  config.wanderBounds = null;
  updateWanderAreaStatus();
  await invoke("set_config", { newConfig: config });
});

async function init() {
  config = await invoke<Config>("get_config");
  syncFormFromConfig();
  statusVal.textContent = (await invoke<StatePayload>("get_state")).state.toUpperCase();
  await loadSpeciesList();
  void loadEvoFamily(config.activePokemonId);

  unlisteners.push(await listen<StatePayload>("pet://state", (e) => {
    statusVal.textContent = e.payload.state.toUpperCase();
  }));

  // Drawing a wander area (region.ts -> set_wander_bounds) updates config
  // from outside this window entirely — pick that up here too.
  unlisteners.push(await listen<Config>("pet://config", (e) => {
    config = e.payload;
    updateWanderAreaStatus();
  }));
}

void init();

return () => {
  unlisteners.forEach((unlisten) => unlisten());
  root.innerHTML = "";
};
}
