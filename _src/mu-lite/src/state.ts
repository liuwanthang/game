// Kiểu dữ liệu và trạng thái toàn cục của game.

interface Item {
  uid: string;
  kind: 'equip' | 'stack';
  // đồ mặc
  slot?: Slot; cls?: string; tier?: number; ilvl?: number; plus?: number; rarity?: number; opts?: string[];
  // vật phẩm xếp chồng
  sid?: string; qty?: number;
}

interface AutoSettings {
  radius: number;            // bán kính tìm quái, tính bằng ô (32px)
  skills: Record<string, boolean>;
  hpPct: number; mpPct: number;
  pickGold: boolean; pickStone: boolean; pickPotion: boolean;
  pickRarity: boolean[];
  pickClassOnly: boolean; pickUpgrades: boolean;
  returnTown: boolean; sellNormal: boolean;
  buyHp: number; buyMp: number;
}

interface Player {
  name: string; cls: ClassId; level: number; exp: number;
  stats: Record<StatKey, number>; free: number; skillPts: number; skills: Record<string, number>;
  mapId: string; x: number; y: number; hp: number; mp: number; gold: number;
  equip: Partial<Record<Slot, Item>>; bag: Item[]; auto: AutoSettings;
  createdAt: number; playTime: number; kills: number; bossTimers?: Record<string, number>;
  riftReadyAt?: number; riftClears?: number[];
  // chỉ dùng khi chạy, không lưu
  buffs?: Record<string, number>; cds?: Record<string, number>; facing?: number; anim?: number; atkAnim?: number;
  moving?: boolean; dead?: boolean; atkTimer?: number; dashT?: number; dashVx?: number; dashVy?: number;
}

interface Mon {
  id: number; def: MonDef; lvl: number; x: number; y: number; hp: number; maxHp: number; atk: number; defn: number;
  speed: number; sx: number; sy: number; tx: number; ty: number; state: 'idle' | 'chase' | 'return' | 'dead';
  atkCd: number; elite: boolean; boss: boolean; respawnAt: number; hit: number; facing: number; anim: number;
  deadT: number; aggro: boolean; skillCd: number; size: number;
  once?: boolean; rift?: boolean; summoned?: boolean;
}

interface Proj {
  x: number; y: number; vx: number; vy: number; life: number; owner: 'p' | 'm'; color: string;
  kind: 'bolt' | 'arrow' | 'fire' | 'pierce' | 'mbolt'; dmg: number; aoe: number; pierce: boolean; hits: Set<number>;
  crit?: boolean; size: number;
}

interface Fx { kind: string; x: number; y: number; t: number; life: number; color: string; r?: number; x2?: number; y2?: number; a?: number; pts?: number[]; }
interface Drop { id: number; x: number; y: number; gold?: number; item?: Item; t: number; }
interface FloatText { x: number; y: number; text: string; color: string; t: number; size: number; }
interface Tele { x: number; y: number; r: number; t: number; warn: number; dmg: number; }
interface Deco { x: number; y: number; kind: string; s: number; c?: string; }
interface Npc { id: string; name: string; x: number; y: number; color: string; open: string; }

interface MapState {
  def: MapDef; w: number; h: number; ground: HTMLCanvasElement; decos: Deco[]; npcs: Npc[];
  entryX: number; entryY: number; bossTimer: number;
}

const G = {
  player: null as Player,
  slot: -1,
  map: null as MapState,
  mons: [] as Mon[],
  projs: [] as Proj[],
  fx: [] as Fx[],
  drops: [] as Drop[],
  texts: [] as FloatText[],
  teles: [] as Tele[],
  strikes: [] as { x: number; y: number; r: number; t: number; k: number; skill: string }[],
  time: 0,
  nextId: 1,
  cam: { x: 0, y: 0, zoom: 1 },
  running: false,
  lastSave: 0,
  deathTimer: 0,
  lastHurt: -99,
  input: { mx: 0, my: 0, keys: {} as Record<string, boolean>, atkHeld: false, jx: 0, jy: 0, moveTo: null as null | { x: number; y: number }, targetId: 0, joyActive: false },
  auto: { on: false, state: 'find', targetId: 0, dropId: 0, anchorX: 0, anchorY: 0, anchorMap: '', wait: 0, stuck: 0, lastDist: 0 },
};

function defaultAuto(cls: ClassId): AutoSettings {
  const skills: Record<string, boolean> = {};
  for (const s of CLASSES[cls].skills) skills[s] = true;
  return {
    radius: 10, skills, hpPct: 40, mpPct: 25,
    pickGold: true, pickStone: true, pickPotion: true, pickRarity: [true, true, true, true, true], pickClassOnly: false, pickUpgrades: true,
    returnTown: true, sellNormal: true, buyHp: 50, buyMp: 50,
  };
}
