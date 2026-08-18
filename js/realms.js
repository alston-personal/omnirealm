// Realms & Carcassonne Modular Chunk Protocol + Fog of War Schema for OmniRealm

// 拓撲邊界地形定義 (Carcassonne Edge Types)
const CarcassonneEdge = {
  GRASS_ROAD_GRASS: ['grass', 'road', 'grass'],
  ALL_MOUNTAIN: ['mountain', 'mountain', 'mountain'],
  LAVA_RIVER: ['obsidian', 'lava', 'obsidian'],
  FORTRESS_GATE: ['wall', 'gate', 'wall'],
  VOID_RIFT: ['void', 'vortex', 'void'],
  MANA_CONDUIT: ['mithril', 'mana_spring', 'mithril'],
  TIDAL_CHANNEL: ['sand', 'water_deep', 'sand']
};

// 地形表面類型 (Terrain Tile Types for Strategic Pathways)
const TerrainType = {
  STONE_ROAD: { id: 'stone_road', name: '石磚大道', icon: '🛤️', moveCost: 1, desc: '平整石道，行軍加速' },
  PLAINS: { id: 'plains', name: '草地碎石', icon: '🌿', moveCost: 1, desc: '一般地貌' },
  CHOKEPOINT: { id: 'chokepoint', name: '山隘峽谷', icon: '⛰️', moveCost: 1, desc: '狹窄單行道，一夫當關' },
  LAVA_CRAG: { id: 'lava_crag', name: '熔岩險徑', icon: '🌋', moveCost: 1, desc: '滾燙危險捷徑' }
};

// 戰爭迷霧狀態枚舉 (Fog of War State Schema - 預留未來開視野擴展)
const FogState = {
  UNEXPLORED: 0,   // 全黑未探索 (Blackout)
  DISCOVERED: 1,   // 已探索但非當前視野 (Dim Silhouette)
  VISIBLE: 2       // 當前視野明亮 (Active Vision)
};

class RealmSystem {
  constructor() {
    this.storageKey = 'omnirealm_lineage_v3';
    this.realms = [
      {
        id: 'realm_lava_fortress',
        name: '熔岩要塞 (Lava Citadel)',
        biome: 'lava',
        themeColor: '#ef4444',
        bgGradient: 'linear-gradient(135deg, #450a0a 0%, #180505 100%)',
        
        // 🧩 卡卡頌拓撲邊界
        carcassonneChunk: {
          chunkId: 'chunk_lava_01',
          gridDimensions: { width: 7, height: 7 },
          edges: {
            north: { name: '北側要塞城門', profile: CarcassonneEdge.FORTRESS_GATE, desc: '石城牆與重裝鋼鐵防禦門' },
            south: { name: '南側石磚大道', profile: CarcassonneEdge.GRASS_ROAD_GRASS, desc: '平原進攻大道' },
            west: { name: '西側玄武岩絕壁', profile: CarcassonneEdge.ALL_MOUNTAIN, desc: '不可逾越的高聳山脈' },
            east: { name: '東側熔岩流通道', profile: CarcassonneEdge.LAVA_RIVER, desc: '滾燙熔岩河貫穿邊境' }
          }
        },

        // 🌫️ 戰爭迷霧與可視視野系統配置 (Fog of War Config - 預留結構)
        fogConfig: {
          enabled: false, // MVP 預設關閉，架構已完整就緒
          defaultHeroVisionRadius: 2,
          sniperVisionBonus: 1,
          revealOnWalk: true
        },

        mutation: {
          id: 'blood_moon',
          name: '血月祭典 (Blood Moon)',
          icon: '🩸',
          summary: '【秒殺狂暴】全員暴擊率 100%，吸血翻倍！擊退撞牆承受額外 200 點破甲真實傷害！',
          apply: (unit) => {
            unit.stats.critRate = 100;
            unit.lifestealMod = 2.0;
            unit.wallSmashDamage = 200;
          }
        },

        // 7x7 地圖路徑化地貌矩陣 (7x7 Pathway Matrix)
        mapLayout: {
          // 雙戰略分支路徑 (Strategic Pathways)
          pathways: [
            // 左路：石磚砲台大道 (X=1 & X=2, Y=6 -> Y=1)
            { x: 1, y: 6, type: 'stone_road' }, { x: 2, y: 6, type: 'stone_road' },
            { x: 1, y: 5, type: 'stone_road' }, { x: 1, y: 4, type: 'stone_road' },
            { x: 1, y: 3, type: 'stone_road' }, { x: 1, y: 2, type: 'stone_road' },
            { x: 2, y: 2, type: 'stone_road' }, { x: 3, y: 1, type: 'stone_road' },
            // 右路：熔岩傳送暗道 (X=4 & X=5, Y=6 -> Y=2)
            { x: 4, y: 6, type: 'stone_road' }, { x: 5, y: 5, type: 'lava_crag' },
            { x: 5, y: 4, type: 'lava_crag' }, { x: 5, y: 3, type: 'lava_crag' },
            { x: 5, y: 2, type: 'lava_crag' }, { x: 4, y: 1, type: 'lava_crag' }
          ],
          obstacles: [
            { x: 0, y: 2, type: 'rock_wall', icon: '🪨', name: '玄武岩壁', hp: 999 },
            { x: 2, y: 3, type: 'rock_wall', icon: '🪨', name: '要塞屏障', hp: 999 },
            { x: 4, y: 3, type: 'rock_wall', icon: '🪨', name: '要塞屏障', hp: 999 },
            { x: 6, y: 2, type: 'rock_wall', icon: '🪨', name: '玄武岩壁', hp: 999 },
            { x: 3, y: 3, type: 'chokepoint_gate', icon: '🚪', name: '隘口鐵閘', hp: 150 },
            { x: 1, y: 4, type: 'wooden_crate', icon: '📦', name: '補給木箱', hp: 100, drops: 'heal_potion' },
            { x: 5, y: 5, type: 'wooden_crate', icon: '📦', name: '魔力木箱', hp: 100, drops: 'mana_crystal' }
          ],
          siegeWeapons: [
            { x: 1, y: 2, type: 'aether_cannon', icon: '💣', name: '以太魔導重砲', desc: '直線全屏貫穿轟炸 (500 傷害 + 轟碎障礙)', apCost: 1 },
            { x: 2, y: 4, type: 'siege_ballista', icon: '🏹', name: '守城巨弩', desc: '超遠程狙殺 (350 傷害 + 定身 1 回合)', apCost: 1 },
            { x: 5, y: 2, type: 'warp_gate', icon: '🌀', name: '傳送符文陣', desc: '瞬間傳送至對角符文', targetX: 2, targetY: 5 }
          ],
          hazards: [
            { x: 3, y: 2, type: 'lava_pit', icon: '🌋', name: '沸騰熔岩', dmg: 120 }
          ]
        },
        initialOverlord: {
          gen: 7,
          name: '@Ignis_King',
          avatarName: '炎獄大尊者 #0999',
          tokenId: '#0999',
          element: { name: '烈焰', color: '#ef4444', icon: '🔥' },
          reignHours: 36,
          defenseKills: 14,
          bountyShard: 1500,
          warCry: '「在重砲與熔岩面前，你的小隊只會化為灰燼！」',
          avatarImg: window.DNA ? window.DNA.createSVGApe('#dc2626', '#450a0a', 'Lava God') : ''
        },
        history: [
          { gen: 6, name: '@FireDancer', reignHours: 24, kills: 9, overthrownBy: '@Ignis_King' }
        ]
      },
      {
        id: 'realm_zerog_abyss',
        name: '失重空島 (Zero-G Void)',
        biome: 'void',
        themeColor: '#a855f7',
        bgGradient: 'linear-gradient(135deg, #2e1065 0%, #090314 100%)',
        carcassonneChunk: {
          chunkId: 'chunk_zerog_01',
          gridDimensions: { width: 7, height: 7 },
          edges: {
            north: { name: '北側虛空裂隙', profile: CarcassonneEdge.VOID_RIFT, desc: '無重力裂谷通道' },
            south: { name: '南側石磚浮橋', profile: CarcassonneEdge.GRASS_ROAD_GRASS, desc: '懸空石板步道' },
            west: { name: '西側黑洞深淵', profile: CarcassonneEdge.VOID_RIFT, desc: '跌落即湮滅之深淵' },
            east: { name: '東側星雲通道', profile: CarcassonneEdge.MANA_CONDUIT, desc: '充斥以太星塵之魔力迴路' }
          }
        },
        fogConfig: {
          enabled: false,
          defaultHeroVisionRadius: 2,
          sniperVisionBonus: 2
        },
        mutation: {
          id: 'zerog_push',
          name: '失重深淵 (Zero-G Void)',
          icon: '🌌',
          summary: '【彈飛墜落】所有擊退位移距離 ×2！跌出邊緣或被推入虛空承受 300 點真實傷害！',
          apply: (unit) => {
            unit.knockbackMod = 2;
            unit.edgeFallDamage = 300;
            unit.wallSmashDamage = 250;
          }
        },
        mapLayout: {
          pathways: [
            { x: 1, y: 6, type: 'stone_road' }, { x: 3, y: 6, type: 'stone_road' }, { x: 5, y: 6, type: 'stone_road' },
            { x: 2, y: 4, type: 'stone_road' }, { x: 4, y: 4, type: 'stone_road' },
            { x: 3, y: 2, type: 'stone_road' }
          ],
          obstacles: [
            { x: 2, y: 1, type: 'rock_wall', icon: '🪨', name: '浮空巨石', hp: 999 },
            { x: 4, y: 1, type: 'rock_wall', icon: '🪨', name: '浮空巨石', hp: 999 },
            { x: 3, y: 3, type: 'rock_wall', icon: '🪨', name: '重力核心', hp: 999 },
            { x: 1, y: 4, type: 'wooden_crate', icon: '📦', name: '虛空寶箱', hp: 100, drops: 'heal_potion' }
          ],
          siegeWeapons: [
            { x: 1, y: 2, type: 'aether_cannon', icon: '💣', name: '引力重力砲', desc: '貫穿轟炸並向後擊退 3 格', apCost: 1 },
            { x: 5, y: 3, type: 'warp_gate', icon: '🌀', name: '星空跳躍門', desc: '跳躍至敵方後方', targetX: 2, targetY: 5 }
          ],
          hazards: [
            { x: 3, y: 2, type: 'void_rift', icon: '🌀', name: '重力漩渦', dmg: 140 }
          ]
        },
        initialOverlord: {
          gen: 12,
          name: '@Void_Master',
          avatarName: '虛空幽靈貓 #0404',
          tokenId: '#0404',
          element: { name: '虛空', color: '#a855f7', icon: '🌌' },
          reignHours: 48,
          defenseKills: 23,
          bountyShard: 2400,
          warCry: '「靠近邊緣的人，連靈魂都會被深淵吸乾！」',
          avatarImg: window.DNA ? window.DNA.createSVGCat('#9333ea', '#3b0764', 'Void Cat') : ''
        },
        history: [
          { gen: 11, name: '@GravityX', reignHours: 32, kills: 15, overthrownBy: '@Void_Master' }
        ]
      }
    ];

    this.loadState();
  }

  loadState() {
    try {
      const saved = localStorage.getItem(this.storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        this.realms.forEach(realm => {
          if (parsed[realm.id]) {
            realm.currentOverlord = parsed[realm.id].currentOverlord;
            realm.history = parsed[realm.id].history;
          } else {
            realm.currentOverlord = realm.initialOverlord;
          }
        });
      } else {
        this.realms.forEach(r => r.currentOverlord = r.initialOverlord);
      }
    } catch(e) {
      this.realms.forEach(r => r.currentOverlord = r.initialOverlord);
    }
  }

  saveState() {
    try {
      const data = {};
      this.realms.forEach(r => {
        data[r.id] = {
          currentOverlord: r.currentOverlord,
          history: r.history
        };
      });
      localStorage.setItem(this.storageKey, JSON.stringify(data));
    } catch(e) {}
  }

  crownNewOverlord(realmId, victorAvatar, playerName = '玩家 @勇者') {
    const realm = this.realms.find(r => r.id === realmId);
    if (!realm) return;

    const oldOverlord = realm.currentOverlord;
    realm.history.unshift({
      gen: oldOverlord.gen,
      name: oldOverlord.name,
      avatarName: oldOverlord.avatarName,
      reignHours: oldOverlord.reignHours || 1,
      kills: oldOverlord.defenseKills,
      overthrownBy: playerName
    });

    realm.currentOverlord = {
      gen: oldOverlord.gen + 1,
      name: playerName,
      avatarName: victorAvatar.name,
      tokenId: victorAvatar.tokenId,
      element: victorAvatar.element,
      reignHours: 0,
      defenseKills: 0,
      bountyShard: 600,
      warCry: `「我已登頂${realm.name}！誰敢來戰？」`,
      avatarImg: victorAvatar.imageUrl,
      isCurrentPlayer: true
    };

    this.saveState();
    return realm.currentOverlord;
  }

  recordDefenseSuccess(realmId) {
    const realm = this.realms.find(r => r.id === realmId);
    if (!realm) return;
    realm.currentOverlord.defenseKills += 1;
    realm.currentOverlord.bountyShard += 100;
    this.saveState();
  }
}

const Realms = new RealmSystem();
window.Realms = Realms;
window.CarcassonneEdge = CarcassonneEdge;
window.TerrainType = TerrainType;
window.FogState = FogState;
