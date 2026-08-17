// Tactical Card Database for OmniRealm

class CardDatabase {
  constructor() {
    this.cards = [
      // === 英雄戰技 (Heroic Arts) ===
      {
        id: 'hero_strike',
        name: '以太破空斬',
        type: 'heroic',
        typeName: '英雄戰技',
        cost: 2,
        targetType: 'enemy_adjacent', // Must target adjacent enemy
        range: 1,
        icon: '⚔️',
        desc: '對相鄰敵方造成 240 點傷害，並向後【擊退 1 格】。',
        color: '#ef4444',
        execute: (combat, user, target, tile) => {
          const dmg = user.calcDamage(240, combat.activeMutation);
          combat.dealDamage(user, target, dmg, '物理/戰技');
          combat.knockbackUnit(target, user.x, user.y, 1);
        }
      },
      {
        id: 'hero_elemental_burst',
        name: '元靈天極爆',
        type: 'heroic',
        typeName: '英雄戰技',
        cost: 3,
        targetType: 'enemy_range',
        range: 2,
        icon: '💥',
        desc: '引爆自身元素，對 2 格內敵方造成 320 點屬性傷害。',
        color: '#f59e0b',
        execute: (combat, user, target, tile) => {
          const dmg = user.calcDamage(320, combat.activeMutation, true);
          combat.dealDamage(user, target, dmg, user.avatar.element.name);
          combat.applyStatus(target, 'elemental_burn', 2);
        }
      },

      // === 魔法卡 (Spells) ===
      {
        id: 'spell_teleport',
        name: '時空折躍 (Blink)',
        type: 'spell',
        typeName: '瞬發魔法',
        cost: 2,
        targetType: 'empty_tile',
        range: 3,
        icon: '🌀',
        desc: '瞬間傳送至 3 格內任意空格，並獲得 80 點以太護盾。',
        color: '#38bdf8',
        execute: (combat, user, target, tile) => {
          combat.teleportUnit(user, tile.x, tile.y);
          user.stats.shield = (user.stats.shield || 0) + 80;
          combat.log(`${user.name} 施展【時空折躍】閃現並獲得 80 點護盾！`, 'buff');
        }
      },
      {
        id: 'spell_meteor',
        name: '隕星天降 (Meteor)',
        type: 'spell',
        typeName: '範圍法術',
        cost: 4,
        targetType: 'any_tile',
        range: 4,
        icon: '☄️',
        desc: '轟炸指定 3x3 區域，造成 380 點毀滅巨傷並摧毀地圖障礙。',
        color: '#dc2626',
        execute: (combat, user, target, tile) => {
          combat.castAOE(tile.x, tile.y, 1, (unit) => {
            const dmg = user.calcDamage(380, combat.activeMutation, true);
            combat.dealDamage(user, unit, dmg, '隕石衝擊');
          });
          combat.createHazard(tile.x, tile.y, 'lava_crater', 2);
        }
      },
      {
        id: 'spell_thunder_strike',
        name: '雷霆裁決 (Smite)',
        type: 'spell',
        typeName: '控制法術',
        cost: 3,
        targetType: 'enemy_range',
        range: 3,
        icon: '⚡',
        desc: '召喚神雷轟擊目標造成 260 點傷害，並使其【定身 1 回合】。',
        color: '#eab308',
        execute: (combat, user, target, tile) => {
          const dmg = user.calcDamage(260, combat.activeMutation, true);
          combat.dealDamage(user, target, dmg, '雷霆天譴');
          combat.applyStatus(target, 'stunned', 1);
        }
      },

      // === 陷阱卡 (Trap Cards - 秘密覆蓋) ===
      {
        id: 'trap_gravity_spring',
        name: '引力彈簧陷阱',
        type: 'trap',
        typeName: '伏擊陷阱',
        cost: 2,
        targetType: 'empty_tile',
        range: 3,
        icon: '🪤',
        desc: '秘密覆蓋於空格。敵方踩中時【彈飛 3 格】！若墜落邊緣承受 300 點真實傷害。',
        color: '#a855f7',
        execute: (combat, user, target, tile) => {
          combat.deployTrap(tile.x, tile.y, user, {
            name: '引力彈簧陷阱',
            owner: user,
            onTrigger: (victim) => {
              combat.log(`⚠️ 警報！${victim.name} 踩中了【引力彈簧陷阱】！`, 'danger');
              combat.knockbackUnit(victim, tile.x, tile.y, 3);
              combat.dealDamage(user, victim, 180, '彈簧重創');
            }
          });
        }
      },
      {
        id: 'trap_soul_drain',
        name: '以太抽乾陷阱',
        type: 'trap',
        typeName: '伏擊陷阱',
        cost: 2,
        targetType: 'empty_tile',
        range: 3,
        icon: '🕸️',
        desc: '秘密覆蓋於空格。敵方踩中時【扣除 3 點 Mana】，並為我方回復 220 HP。',
        color: '#10b981',
        execute: (combat, user, target, tile) => {
          combat.deployTrap(tile.x, tile.y, user, {
            name: '以太抽乾陷阱',
            owner: user,
            onTrigger: (victim) => {
              combat.log(`⚠️ 警報！${victim.name} 踩中了【以太抽乾陷阱】！`, 'danger');
              victim.stats.mana = Math.max(0, victim.stats.mana - 3);
              combat.healUnit(user, 220);
            }
          });
        }
      },

      // === 神器卡 (Relics) ===
      {
        id: 'relic_bloodthirster',
        name: '嗜血魔鐮 (Relic)',
        type: 'relic',
        typeName: '神器裝備',
        cost: 3,
        targetType: 'self',
        range: 0,
        icon: '🩸',
        desc: '裝備於自身：普通攻擊與戰技獲得【40% 吸血效果】，攻擊力 +30。',
        color: '#9333ea',
        execute: (combat, user) => {
          user.relics = user.relics || [];
          user.relics.push('bloodthirster');
          user.stats.atk += 30;
          combat.log(`${user.name} 裝備了【嗜血魔鐮】！普攻獲得 40% 吸血！`, 'buff');
        }
      }
    ];
  }

  getStarterDeck() {
    return [
      this.getCard('hero_strike'),
      this.getCard('hero_elemental_burst'),
      this.getCard('spell_teleport'),
      this.getCard('spell_meteor'),
      this.getCard('spell_thunder_strike'),
      this.getCard('trap_gravity_spring'),
      this.getCard('trap_soul_drain'),
      this.getCard('relic_bloodthirster')
    ];
  }

  getCard(id) {
    return this.cards.find(c => c.id === id);
  }
}

const CardDB = new CardDatabase();
window.CardDB = CardDB;
