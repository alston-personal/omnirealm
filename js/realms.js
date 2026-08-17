// Battlegrounds, Realm Mutations & Overlord Lineage System for OmniRealm

class RealmSystem {
  constructor() {
    this.storageKey = 'omnirealm_lineage_v1';
    this.realms = [
      {
        id: 'realm_lava',
        name: '熔岩煉獄 (Lava Abyss)',
        themeColor: '#ef4444',
        bgGradient: 'linear-gradient(135deg, #450a0a 0%, #180505 100%)',
        gridHazard: 'lava_pit',
        mutation: {
          id: 'blood_moon',
          name: '血月祭典 (Blood Moon)',
          icon: '🩸',
          summary: '【秒殺狂暴】全員 HP 上限減半 (-50%)，暴擊率提升至 100%，吸血效果翻倍！',
          apply: (hero) => {
            hero.stats.maxHp = Math.floor(hero.stats.maxHp * 0.5);
            hero.stats.currentHp = hero.stats.maxHp;
            hero.stats.critRate = 100;
            hero.lifestealMod = 2.0;
          }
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
          warCry: '「在熔岩之中化為灰燼吧，挑戰者！」',
          avatarImg: window.DNA ? window.DNA.createSVGApe('#dc2626', '#450a0a', 'Lava God') : ''
        },
        history: [
          { gen: 6, name: '@FireDancer', reignHours: 24, kills: 9, overthrownBy: '@Ignis_King' },
          { gen: 5, name: '@MagmaKnight', reignHours: 18, kills: 5, overthrownBy: '@FireDancer' }
        ]
      },
      {
        id: 'realm_zerog',
        name: '失重深淵 (Zero-G Void)',
        themeColor: '#a855f7',
        bgGradient: 'linear-gradient(135deg, #2e1065 0%, #090314 100%)',
        gridHazard: 'void_rift',
        mutation: {
          id: 'zerog_push',
          name: '失重深淵 (Zero-G Void)',
          icon: '🌌',
          summary: '【彈飛墜落】所有擊退距離 ×2！跌出棋盤邊緣承受 300 點墜落重傷！陷阱範圍擴大。',
          apply: (hero) => {
            hero.knockbackMod = 2;
            hero.edgeFallDamage = 300;
          }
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
          { gen: 11, name: '@GravityX', reignHours: 32, kills: 15, overthrownBy: '@Void_Master' },
          { gen: 10, name: '@AbyssWalker', reignHours: 40, kills: 18, overthrownBy: '@GravityX' }
        ]
      },
      {
        id: 'realm_mana',
        name: '魔素暴風 (Mana Tempest)',
        themeColor: '#eab308',
        bgGradient: 'linear-gradient(135deg, #422006 0%, #0f0a02 100%)',
        gridHazard: 'mana_spring',
        mutation: {
          id: 'mana_surge',
          name: '魔素暴走 (Mana Surge)',
          icon: '⚡',
          summary: '【禁咒狂轟】初始 Mana 直接給滿 10 點！每回合補滿手牌，技能冷卻 -1！',
          apply: (hero) => {
            hero.stats.mana = 10;
            hero.stats.maxMana = 15;
            hero.manaPerTurn = 5;
          }
        },
        initialOverlord: {
          gen: 5,
          name: '@ArchMage_Sol',
          avatarName: '命運靈使 #0021',
          tokenId: '#0021',
          element: { name: '神聖', color: '#f59e0b', icon: '✨' },
          reignHours: 19,
          defenseKills: 9,
          bountyShard: 950,
          warCry: '「無窮的以太之力正在我體內沸騰，你擋不住的！」',
          avatarImg: window.DNA ? window.DNA.createSVGTarot('#f59e0b', '#78350f', 'Sol Mage') : ''
        },
        history: [
          { gen: 4, name: '@SpellWeaver', reignHours: 12, kills: 4, overthrownBy: '@ArchMage_Sol' }
        ]
      },
      {
        id: 'realm_tidal',
        name: '潮汐神殿 (Tidal Temple)',
        themeColor: '#0ea5e9',
        bgGradient: 'linear-gradient(135deg, #082f49 0%, #020617 100%)',
        gridHazard: 'whirlpool',
        mutation: {
          id: 'tidal_stifling',
          name: '潮汐逆流 (Tidal Stifling)',
          icon: '🌊',
          summary: '【屬性顛覆】水系傷害降低 70% 且費用 +2！雷系與火系傷害狂暴提升 150%！',
          apply: (hero) => {
            hero.waterDamageMod = 0.3;
            hero.thunderFireMod = 2.5;
          }
        },
        initialOverlord: {
          gen: 4,
          name: '@Kraken_Lord',
          avatarName: '赤目居合武士 #1337',
          tokenId: '#1337',
          element: { name: '雷霆', color: '#eab308', icon: '⚡' },
          reignHours: 14,
          defenseKills: 7,
          bountyShard: 780,
          warCry: '「在雷電與海潮的呼嘯中拔刀吧！」',
          avatarImg: window.DNA ? window.DNA.createSVGAzuki('#0284c7', '#0369a1', 'Tidal Ronin') : ''
        },
        history: [
          { gen: 3, name: '@AquaReaper', reignHours: 16, kills: 6, overthrownBy: '@Kraken_Lord' }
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

  // Crown new Overlord after player victory!
  crownNewOverlord(realmId, victorAvatar, playerName = '玩家 @勇者') {
    const realm = this.realms.find(r => r.id === realmId);
    if (!realm) return;

    const oldOverlord = realm.currentOverlord;
    // Archive old overlord to history
    realm.history.unshift({
      gen: oldOverlord.gen,
      name: oldOverlord.name,
      avatarName: oldOverlord.avatarName,
      reignHours: oldOverlord.reignHours || 1,
      kills: oldOverlord.defenseKills,
      overthrownBy: playerName
    });

    // Setup new reigning Overlord
    realm.currentOverlord = {
      gen: oldOverlord.gen + 1,
      name: playerName,
      avatarName: victorAvatar.name,
      tokenId: victorAvatar.tokenId,
      element: victorAvatar.element,
      reignHours: 0,
      defenseKills: 0,
      bountyShard: 500, // Starting bounty
      warCry: `「我已登頂${realm.name}！誰敢來戰？」`,
      avatarImg: victorAvatar.imageUrl,
      isCurrentPlayer: true
    };

    this.saveState();
    return realm.currentOverlord;
  }

  // Record a defense victory when offline player or Boss defeats challenger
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
