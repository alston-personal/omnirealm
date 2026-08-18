// 7x7 Squad Tactical Combat Engine with Siege Weapons, Obstacles & Combos

class CombatUnit {
  constructor(avatar, isPlayer = true, x = 0, y = 0, role = 'warrior') {
    this.id = 'unit_' + Math.random().toString(36).substring(2, 7);
    this.avatar = avatar;
    this.name = avatar.name;
    this.isPlayer = isPlayer;
    this.role = role; // warrior, sniper, assassin, boss, minion
    this.x = x;
    this.y = y;
    this.stats = { ...avatar.stats };
    this.ap = 2; // Action points per turn
    this.maxAp = 2;
    this.relics = [];
    this.statuses = {};
    this.knockbackMod = 1;
    this.lifestealMod = 1;
    this.waterDamageMod = 1;
    this.thunderFireMod = 1;
    this.wallSmashDamage = 200;
    this.edgeFallDamage = 250;
  }

  isDead() {
    return this.stats.currentHp <= 0;
  }

  calcDamage(basePower, activeMutation, isSpell = false) {
    let power = basePower * (this.stats.atk / 100);
    if (activeMutation && activeMutation.id === 'tidal_stifling') {
      if (this.avatar.element.id === 'water') power *= this.waterDamageMod;
      if (this.avatar.element.id === 'thunder' || this.avatar.element.id === 'fire') power *= this.thunderFireMod;
    }
    let isCrit = false;
    const roll = Math.random() * 100;
    if (roll < this.stats.critRate) {
      power *= 1.6;
      isCrit = true;
    }
    return { amount: Math.floor(power), isCrit };
  }
}

class CombatEngine {
  constructor() {
    this.gridSize = 7; // 7x7 Tactical Battlefield
    this.grid = [];
    this.obstacles = []; // Rock walls, wooden crates
    this.siegeWeapons = []; // Aether cannon, Ballista, Warp gate
    this.pathways = []; // Terrain roads & hazardous shortcuts
    this.fogMatrix = []; // Fog of War state matrix (0=Unexplored, 1=Discovered, 2=Visible)
    this.traps = [];
    this.hazards = [];
    this.playerSquad = []; // 3-Hero Squad
    this.enemySquad = []; // Boss + 2 Minions
    this.selectedUnit = null; // Current commanded hero
    this.selectedCard = null;
    this.currentRealm = null;
    this.activeMutation = null;
    this.turn = 1;
    this.isPlayerTurn = true;
    this.isGameOver = false;
    this.playerHand = [];
    this.logMessages = [];
    this.onStateChange = null;
    this.tacticalHint = '👉 請點選我方英雄進行移動或戰術攻擊！';
  }

  initBattle(realm, mainAvatar, squadAvatars = []) {
    this.currentRealm = realm;
    this.activeMutation = realm.mutation;
    this.isGameOver = false;
    this.turn = 1;
    this.isPlayerTurn = true;
    this.traps = [];
    this.logMessages = [];
    this.selectedCard = null;

    // 1. Setup 7x7 Grid with Map Layout & Pathways
    this.grid = Array(this.gridSize).fill(null).map(() => Array(this.gridSize).fill(null));
    this.pathways = JSON.parse(JSON.stringify(realm.mapLayout.pathways || []));
    this.obstacles = JSON.parse(JSON.stringify(realm.mapLayout.obstacles || []));
    this.siegeWeapons = JSON.parse(JSON.stringify(realm.mapLayout.siegeWeapons || []));
    this.hazards = JSON.parse(JSON.stringify(realm.mapLayout.hazards || []));

    // 2. Setup Fog of War Matrix (預留開視野拓撲)
    this.fogMatrix = Array(this.gridSize).fill(null).map(() => Array(this.gridSize).fill(window.FogState ? window.FogState.VISIBLE : 2));

    // 3. Setup 3-Hero Player Squad (3 人自選先鋒戰隊)
    const hero1 = new CombatUnit(mainAvatar, true, 2, 6, 'warrior'); // Center Vanguard
    const sub1 = squadAvatars[0] || (window.DNA ? window.DNA.synthesizeAvatarSync('赤目武士 #1337', window.DNA.presets[1].imageUrl, '#1337') : null);
    const sub2 = squadAvatars[1] || (window.DNA ? window.DNA.synthesizeAvatarSync('石虎塔羅 #0021', window.DNA.presets[2].imageUrl, '#0021') : null);

    const hero2 = new CombatUnit(sub1, true, 1, 6, 'sniper'); // Left Sniper
    const hero3 = new CombatUnit(sub2, true, 4, 6, 'assassin'); // Right Assassin
    hero3.stats.speed = 3; // Assassin has higher move speed

    this.playerSquad = [hero1, hero2, hero3];
    this.selectedUnit = hero1; // Default select Vanguard

    // 3. Setup Enemy Squad (Overlord Boss + 1 Shield Guard)
    const bossAvatar = {
      name: realm.currentOverlord.name,
      tokenId: realm.currentOverlord.tokenId,
      imageUrl: realm.currentOverlord.avatarImg,
      element: realm.currentOverlord.element,
      stats: {
        maxHp: 2200,
        currentHp: 2200,
        atk: 180,
        def: 50,
        critRate: 20,
        mana: 4,
        maxMana: 12,
        speed: 2
      }
    };
    const boss = new CombatUnit(bossAvatar, false, 3, 0, 'boss');

    const guardAvatar = {
      name: '要塞禁衛軍',
      tokenId: '#GUARD',
      imageUrl: window.DNA ? window.DNA.createSVGAzuki('#475569', '#1e293b', 'Shield') : '',
      element: { name: '大地', color: '#10b981', icon: '🌿' },
      stats: { maxHp: 800, currentHp: 800, atk: 110, def: 60, critRate: 10, mana: 2, maxMana: 6, speed: 2 }
    };
    const guard = new CombatUnit(guardAvatar, false, 3, 1, 'minion');

    this.enemySquad = [boss, guard];

    // Apply Active Mutation to all units
    if (this.activeMutation && this.activeMutation.apply) {
      this.playerSquad.forEach(u => this.activeMutation.apply(u));
      this.enemySquad.forEach(u => this.activeMutation.apply(u));
    }

    // Check & Apply Series NFT Realm Blessings
    this.playerSquad.forEach(hero => {
      if (hero.avatar && hero.avatar.series && hero.avatar.series.applyBlessing) {
        const triggered = hero.avatar.series.applyBlessing(this.playerSquad, realm);
        if (triggered) {
          this.log(`🌟 【系列專屬神域加成激活】${hero.avatar.series.name} 觸發【${hero.avatar.series.blessingName}】！`, 'victory');
          this.log(`📜 加成效果：${hero.avatar.series.blessingDesc}`, 'buff');
        }
      }
    });

    // Initial Hand Cards
    this.playerHand = window.CardDB.getStarterDeck().slice(0, 5);

    this.setTacticalHint(`👉 【第 1 回合開始】已選中【${this.selectedUnit.name}】！點擊綠色高亮格移動、紅色格攻擊！`);
    this.log(`⚔️ 3人小隊進入【${realm.name}】！目標：突破石壁障礙，奪取攻城重砲，圍剿守關霸主！`, 'system');
    this.log(`🌪️ 當前極端環境法則：【${this.activeMutation.name}】`, 'mutation');

    if (window.AudioFX) window.AudioFX.playSummon();
    this.notify();
  }

  setTacticalHint(text) {
    this.tacticalHint = text;
    this.notify();
  }

  notify() {
    if (this.onStateChange) this.onStateChange(this);
  }

  log(msg, type = 'info') {
    this.logMessages.push({ text: msg, type, time: new Date().toLocaleTimeString() });
    if (this.logMessages.length > 30) this.logMessages.shift();
    this.notify();
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  isTileValid(x, y) {
    return x >= 0 && x < this.gridSize && y >= 0 && y < this.gridSize;
  }

  getObstacleAt(x, y) {
    return this.obstacles.find(o => o.x === x && o.y === y && o.hp > 0);
  }

  getSiegeWeaponAt(x, y) {
    return this.siegeWeapons.find(w => w.x === x && w.y === y);
  }

  getUnitAt(x, y) {
    const pUnit = this.playerSquad.find(u => u.x === x && u.y === y && !u.isDead());
    if (pUnit) return pUnit;
    const eUnit = this.enemySquad.find(u => u.x === x && u.y === y && !u.isDead());
    if (eUnit) return eUnit;
    return null;
  }

  isTileWalkable(x, y) {
    if (!this.isTileValid(x, y)) return false;
    if (this.getObstacleAt(x, y)) return false; // Blocked by rock/crate
    if (this.getUnitAt(x, y)) return false; // Blocked by unit
    return true;
  }

  getDistance(x1, y1, x2, y2) {
    return Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2));
  }

  // === Unit Commands ===
  selectHero(unit) {
    if (unit.isDead() || !unit.isPlayer) return;
    this.selectedUnit = unit;
    this.selectedCard = null;
    if (window.AudioFX) window.AudioFX.playClick();
    this.setTacticalHint(`👉 已選中【${unit.name}】(AP: ${unit.ap})！點擊綠色格移動、紅色格攻擊、金色格操作重砲！`);
    this.notify();
  }

  // Move unit
  moveUnit(unit, targetX, targetY) {
    if (!this.isTileWalkable(targetX, targetY)) return false;
    unit.x = targetX;
    unit.y = targetY;
    if (window.AudioFX) window.AudioFX.playClick();
    this.checkTileTriggers(unit);
    this.notify();
    return true;
  }

  // Knockback mechanics with Wall Collision & Trap triggers
  knockbackUnit(target, fromX, fromY, distance) {
    const dirX = Math.sign(target.x - fromX);
    const dirY = Math.sign(target.y - fromY);
    let totalDist = distance * target.knockbackMod;

    let destX = target.x;
    let destY = target.y;

    for (let step = 1; step <= totalDist; step++) {
      const nextX = target.x + dirX * step;
      const nextY = target.y + dirY * step;

      // 1. Check if hit obstacle wall
      const wall = this.getObstacleAt(nextX, nextY);
      if (wall) {
        this.log(`💥 ${target.name} 被擊退猛烈撞擊【${wall.name}】！觸發破甲真實傷害 ${target.wallSmashDamage} 點！`, 'danger');
        this.dealDamage(null, target, target.wallSmashDamage, '撞牆破甲');
        break;
      }

      // 2. Check if pushed off edge
      if (!this.isTileValid(nextX, nextY)) {
        this.log(`🌌 ${target.name} 被擊退跌出戰場邊緣！承受墜落重傷 ${target.edgeFallDamage} 點！`, 'danger');
        this.dealDamage(null, target, target.edgeFallDamage, '邊緣墜落');
        break;
      }

      destX = nextX;
      destY = nextY;
    }

    target.x = Math.max(0, Math.min(this.gridSize - 1, destX));
    target.y = Math.max(0, Math.min(this.gridSize - 1, destY));
    this.checkTileTriggers(target);
    this.notify();
  }

  // Operate Siege Weapon
  operateSiegeWeapon(unit, weapon) {
    if (unit.ap < weapon.apCost) {
      this.log(`⚠️ 行動力不足！操作【${weapon.name}】需要 ${weapon.apCost} AP！`, 'danger');
      return;
    }

    unit.ap -= weapon.apCost;
    if (window.AudioFX) window.AudioFX.playTrapTrigger();

    if (weapon.type === 'aether_cannon') {
      this.log(`💣 【以太魔導重砲發射】！${unit.name} 扣動扳機，雷霆重砲貫穿正前方全屏直線！`, 'victory');
      // Fire across entire straight column
      for (let ty = 0; ty < this.gridSize; ty++) {
        const obs = this.getObstacleAt(weapon.x, ty);
        if (obs) {
          obs.hp = 0;
          this.log(`💥 重砲轟碎了座標 (${weapon.x+1}, ${ty+1}) 的【${obs.name}】！`, 'buff');
        }
        const hitUnit = this.getUnitAt(weapon.x, ty);
        if (hitUnit && hitUnit !== unit) {
          this.dealDamage(unit, hitUnit, 500, '以太神砲貫穿');
        }
      }
      this.showFloatingText(weapon.x, weapon.y, `🚀 重砲全屏轟擊！`, '#fbbf24');
    } else if (weapon.type === 'siege_ballista') {
      // Snipe enemy Boss or guard
      const target = this.enemySquad.find(e => !e.isDead());
      if (target) {
        this.log(`🏹 【守城巨弩狙擊】！${unit.name} 遠程射穿 ${target.name}！造成 350 傷害並【定身 1 回合】！`, 'buff');
        this.dealDamage(unit, target, 350, '巨弩狙殺');
        this.applyStatus(target, 'stunned', 1);
      }
    } else if (weapon.type === 'warp_gate') {
      this.log(`🌀 ${unit.name} 踏入【傳送符文陣】，瞬間躍遷至 (${weapon.targetX+1}, ${weapon.targetY+1})！`, 'buff');
      unit.x = weapon.targetX;
      unit.y = weapon.targetY;
    }

    this.notify();
  }

  // Attack Obstacle (e.g. Break wooden crate)
  attackObstacle(unit, obstacle) {
    if (unit.ap < 1) return;
    unit.ap -= 1;
    obstacle.hp -= 100;
    if (window.AudioFX) window.AudioFX.playAttack();

    if (obstacle.hp <= 0) {
      this.log(`📦 ${unit.name} 打碎了【${obstacle.name}】！`, 'buff');
      if (obstacle.drops === 'heal_potion') {
        this.healUnit(unit, 250);
        this.log(`✨ 拾得【大生命藥劑】，回復 250 HP！`, 'buff');
      } else if (obstacle.drops === 'mana_crystal') {
        unit.stats.mana = Math.min(unit.stats.maxMana, unit.stats.mana + 3);
        this.log(`💎 拾得【以太魔晶】，充能 +3 Mana！`, 'buff');
      }
    }
    this.notify();
  }

  checkTileTriggers(unit) {
    // 1. Traps
    const trapIndex = this.traps.findIndex(t => t.x === unit.x && t.y === unit.y);
    if (trapIndex !== -1) {
      const trap = this.traps[trapIndex];
      if (trap.owner.isPlayer !== unit.isPlayer) {
        if (window.AudioFX) window.AudioFX.playTrapTrigger();
        trap.data.onTrigger(unit);
        this.traps.splice(trapIndex, 1);
      }
    }

    // 2. Hazards
    const hazard = this.hazards.find(h => h.x === unit.x && h.y === unit.y);
    if (hazard) {
      this.log(`⚠️ ${unit.name} 踩入【${hazard.name}】，承受 ${hazard.dmg} 點環境灼傷！`, 'danger');
      this.dealDamage(null, unit, hazard.dmg, hazard.name);
    }
  }

  dealDamage(source, target, rawDmg, dmgType = '攻擊') {
    let amount = typeof rawDmg === 'object' ? rawDmg.amount : rawDmg;
    const isCrit = typeof rawDmg === 'object' ? rawDmg.isCrit : false;
    const actualDmg = Math.max(30, Math.floor(amount - (target.stats.def || 0) * 0.3));

    target.stats.currentHp = Math.max(0, target.stats.currentHp - actualDmg);

    if (window.AudioFX) {
      isCrit ? window.AudioFX.playSpell() : window.AudioFX.playHit();
    }

    const critIcon = isCrit ? '💥 暴擊! ' : '';
    this.showFloatingText(target.x, target.y, `-${actualDmg} ${critIcon}`, isCrit ? '#f59e0b' : '#ef4444');
    this.log(`${source ? source.name : '環境'} 對 ${target.name} 造成了 ${actualDmg} 點 [${dmgType}] ${critIcon}傷害！`);

    // Lifesteal
    if (source && source.relics && source.relics.includes('bloodthirster')) {
      this.healUnit(source, Math.floor(actualDmg * 0.4));
    }

    if (target.isDead()) {
      this.handleUnitDeath(target);
    }
    this.notify();
  }

  healUnit(unit, amount) {
    unit.stats.currentHp = Math.min(unit.stats.maxHp, unit.stats.currentHp + amount);
    this.showFloatingText(unit.x, unit.y, `+${amount} HP 💚`, '#10b981');
    this.notify();
  }

  executeNormalAttack(attacker, defender) {
    if (attacker.ap <= 0) return;
    attacker.ap -= 1;
    const rawDmg = attacker.calcDamage(150, this.activeMutation);
    if (window.AudioFX) window.AudioFX.playAttack();
    this.dealDamage(attacker, defender, rawDmg, '普通打擊');
    
    // Normal attack pushes target by 1 tile!
    this.knockbackUnit(defender, attacker.x, attacker.y, 1);
  }

  deployTrap(x, y, owner, trapData) {
    if (!this.isTileValid(x, y)) return false;
    this.traps.push({ x, y, owner, data: trapData });
    if (owner.isPlayer) {
      this.log(`🪤 在 (${x+1}, ${y+1}) 秘密埋設了【${trapData.name}】！將敵人踢進去可引爆連招！`, 'buff');
    }
    if (window.AudioFX) window.AudioFX.playSpell();
    this.notify();
    return true;
  }

  applyStatus(unit, statusName, duration) {
    unit.statuses[statusName] = duration;
    this.notify();
  }

  showFloatingText(x, y, text, color) {
    const event = new CustomEvent('combat-floating-text', { detail: { x, y, text, color } });
    window.dispatchEvent(event);
  }

  handleUnitDeath(deadUnit) {
    this.log(`💀 【單位陣亡】${deadUnit.name} 已被擊敗！`, deadUnit.isPlayer ? 'danger' : 'buff');

    const livingPlayers = this.playerSquad.filter(u => !u.isDead());
    const livingEnemies = this.enemySquad.filter(u => !u.isDead());

    if (livingPlayers.length === 0) {
      this.isGameOver = true;
      this.log(`💀 攻城失敗！3 人先鋒小隊已全數陣亡！`, 'danger');
      if (window.AudioFX) window.AudioFX.playDefeat();
      window.Realms.recordDefenseSuccess(this.currentRealm.id);
    } else if (livingEnemies.length === 0) {
      this.isGameOver = true;
      this.log(`👑 弒神大捷！你成功剿滅要塞守軍，加冕為【${this.currentRealm.name}】新一代霸主！`, 'victory');
      if (window.AudioFX) window.AudioFX.playVictory();
      window.Realms.crownNewOverlord(this.currentRealm.id, this.playerSquad[0].avatar, '玩家 @' + this.playerSquad[0].name);
    } else if (deadUnit === this.selectedUnit) {
      // Auto select next alive hero
      this.selectedUnit = livingPlayers[0];
    }
    this.notify();
  }

  endPlayerTurn() {
    if (!this.isPlayerTurn || this.isGameOver) return;
    this.isPlayerTurn = false;
    this.selectedCard = null;
    this.setTacticalHint(`⏳ 關主與守軍正在調動兵力行動中……`);
    this.log(`--- [第 ${this.turn} 回合結束] 關主與要塞守軍開始行動 ---`, 'system');

    // Reset Enemy AP and Mana
    this.enemySquad.forEach(e => {
      e.ap = e.maxAp;
      e.stats.mana = Math.min(e.stats.maxMana, e.stats.mana + 2);
    });

    this.notify();

    setTimeout(() => {
      window.AI.executeSquadTurn(this, this.enemySquad, this.playerSquad);
    }, 500);
  }

  endAITurn() {
    if (this.isGameOver) return;
    this.turn++;
    this.isPlayerTurn = true;

    // Reset Player Squad AP & charge Mana
    this.playerSquad.forEach(p => {
      p.ap = p.maxAp;
      p.stats.mana = Math.min(p.stats.maxMana, p.stats.mana + 2);
    });

    const starter = window.CardDB.getStarterDeck();
    const newCard = starter[Math.floor(Math.random() * starter.length)];
    if (this.playerHand.length < 7) this.playerHand.push(newCard);

    // Auto select first alive hero
    const aliveHero = this.playerSquad.find(u => !u.isDead());
    if (aliveHero) this.selectedUnit = aliveHero;

    this.setTacticalHint(`👉 【第 ${this.turn} 回合】你的回合！選取英雄進行移動、發射重砲或施放卡牌！`);
    this.log(`--- [第 ${this.turn} 回合] 你的回合開始！全員 AP 重置，抽得【${newCard.name}】 ---`, 'system');
    this.notify();
  }
}

const Combat = new CombatEngine();
window.Combat = Combat;
