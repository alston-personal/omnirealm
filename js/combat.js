// 6x6 Tactical Combat Engine with Grid, Traps, Mutations & Multi-Wave Siege

class CombatUnit {
  constructor(avatar, isPlayer = true, x = 0, y = 0) {
    this.avatar = avatar;
    this.name = avatar.name;
    this.isPlayer = isPlayer;
    this.x = x;
    this.y = y;
    this.stats = { ...avatar.stats };
    this.ap = 2; // Action points per turn
    this.relics = [];
    this.statuses = {};
    this.knockbackMod = 1;
    this.lifestealMod = 1;
    this.waterDamageMod = 1;
    this.thunderFireMod = 1;
    this.edgeFallDamage = 200;
  }

  isDead() {
    return this.stats.currentHp <= 0;
  }

  calcDamage(basePower, activeMutation, isSpell = false) {
    let power = basePower * (this.stats.atk / 100);
    // Mutation Modifiers
    if (activeMutation && activeMutation.id === 'tidal_stifling') {
      if (this.avatar.element.id === 'water') power *= this.waterDamageMod;
      if (this.avatar.element.id === 'thunder' || this.avatar.element.id === 'fire') power *= this.thunderFireMod;
    }
    // Critical Hit Check
    let isCrit = false;
    const roll = Math.random() * 100;
    if (roll < this.stats.critRate) {
      power *= 1.5;
      isCrit = true;
    }
    return { amount: Math.floor(power), isCrit };
  }
}

class CombatEngine {
  constructor() {
    this.gridSize = 6;
    this.grid = []; // 6x6 array
    this.traps = []; // List of placed traps
    this.hazards = []; // List of terrain hazards
    this.playerUnit = null;
    this.bossUnit = null;
    this.currentRealm = null;
    this.activeMutation = null;
    this.turn = 1;
    this.isPlayerTurn = true;
    this.selectedCard = null;
    this.playerHand = [];
    this.isGameOver = false;
    this.onStateChange = null;
    this.logMessages = [];
    this.wave = 1;
    this.maxWaves = 2;
    this.reserveAvatars = [];
  }

  // Initialize a new battle
  initBattle(realm, playerAvatar, reserveAvatars = []) {
    this.currentRealm = realm;
    this.activeMutation = realm.mutation;
    this.isGameOver = false;
    this.turn = 1;
    this.isPlayerTurn = true;
    this.traps = [];
    this.hazards = [];
    this.logMessages = [];
    this.wave = 1;
    this.reserveAvatars = reserveAvatars;

    // Create 6x6 Grid
    this.grid = Array(this.gridSize).fill(null).map(() => Array(this.gridSize).fill(null));

    // Create Units
    this.playerUnit = new CombatUnit(playerAvatar, true, 1, 4);
    
    // Boss Setup with Overlord Buff
    const bossAvatar = {
      name: realm.currentOverlord.name,
      tokenId: realm.currentOverlord.tokenId,
      imageUrl: realm.currentOverlord.avatarImg,
      element: realm.currentOverlord.element,
      stats: {
        maxHp: 1800,
        currentHp: 1800,
        atk: 170,
        def: 40,
        critRate: 20,
        mana: 4,
        maxMana: 12,
        speed: 2
      }
    };
    this.bossUnit = new CombatUnit(bossAvatar, false, 4, 1);

    // Apply Active Mutation to both units
    if (this.activeMutation && this.activeMutation.apply) {
      this.activeMutation.apply(this.playerUnit);
      this.activeMutation.apply(this.bossUnit);
    }

    // Place Random Hazards on Grid
    this.setupRealmHazards(realm);

    // Initial Cards
    this.playerHand = window.CardDB.getStarterDeck().slice(0, 5);

    // Boss pre-places 1 secret trap in high tier
    this.deployTrap(3, 2, this.bossUnit, {
      name: '關主秘置陷阱',
      owner: this.bossUnit,
      onTrigger: (victim) => {
        this.log(`⚠️ 觸發了關主預設的【引力暗雷】！`, 'danger');
        this.knockbackUnit(victim, 3, 2, 2);
        this.dealDamage(this.bossUnit, victim, 200, '關主暗雷');
      }
    });

    this.log(`⚔️ 戰鬥開始！進入【${realm.name}】！`, 'system');
    this.log(`🌪️ 當前極端環境法則：【${this.activeMutation.name}】`, 'mutation');
    this.log(`${this.activeMutation.summary}`, 'mutation_desc');

    if (window.AudioFX) window.AudioFX.playSummon();
    this.notify();
  }

  setupRealmHazards(realm) {
    if (realm.id === 'realm_lava') {
      this.hazards.push({ x: 2, y: 2, type: 'lava_pit', name: '沸騰熔岩', icon: '🌋', dmg: 100 });
      this.hazards.push({ x: 3, y: 3, type: 'lava_pit', name: '沸騰熔岩', icon: '🌋', dmg: 100 });
    } else if (realm.id === 'realm_zerog') {
      this.hazards.push({ x: 2, y: 3, type: 'void_rift', name: '重力漩渦', icon: '🌀', dmg: 120 });
      this.hazards.push({ x: 3, y: 2, type: 'void_rift', name: '重力漩渦', icon: '🌀', dmg: 120 });
    } else if (realm.id === 'realm_mana') {
      this.hazards.push({ x: 2, y: 3, type: 'mana_spring', name: '魔力泉源', icon: '💎', buffMana: 2 });
    }
  }

  notify() {
    if (this.onStateChange) this.onStateChange(this);
  }

  log(msg, type = 'info') {
    this.logMessages.push({ text: msg, type, time: new Date().toLocaleTimeString() });
    if (this.logMessages.length > 25) this.logMessages.shift();
    this.notify();
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  isTileValid(x, y) {
    return x >= 0 && x < this.gridSize && y >= 0 && y < this.gridSize;
  }

  isTileEmpty(x, y) {
    if (!this.isTileValid(x, y)) return false;
    if (this.playerUnit.x === x && this.playerUnit.y === y && !this.playerUnit.isDead()) return false;
    if (this.bossUnit.x === x && this.bossUnit.y === y && !this.bossUnit.isDead()) return false;
    return true;
  }

  getUnitAt(x, y) {
    if (this.playerUnit.x === x && this.playerUnit.y === y && !this.playerUnit.isDead()) return this.playerUnit;
    if (this.bossUnit.x === x && this.bossUnit.y === y && !this.bossUnit.isDead()) return this.bossUnit;
    return null;
  }

  getDistance(x1, y1, x2, y2) {
    return Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2));
  }

  // Unit Movement
  moveUnit(unit, targetX, targetY) {
    if (!this.isTileValid(targetX, targetY) || !this.isTileEmpty(targetX, targetY)) return false;
    
    unit.x = targetX;
    unit.y = targetY;
    if (window.AudioFX) window.AudioFX.playClick();
    this.checkTileTriggers(unit);
    this.notify();
    return true;
  }

  // Teleport
  teleportUnit(unit, targetX, targetY) {
    if (!this.isTileValid(targetX, targetY) || !this.isTileEmpty(targetX, targetY)) return false;
    unit.x = targetX;
    unit.y = targetY;
    if (window.AudioFX) window.AudioFX.playSpell();
    this.checkTileTriggers(unit);
    this.notify();
    return true;
  }

  // Knockback mechanics (Essential for Zero-G Abyss)
  knockbackUnit(target, fromX, fromY, distance) {
    const dirX = Math.sign(target.x - fromX);
    const dirY = Math.sign(target.y - fromY);
    let totalDist = distance * target.knockbackMod;

    let destX = target.x + dirX * totalDist;
    let destY = target.y + dirY * totalDist;

    // Check if pushed off grid
    if (!this.isTileValid(destX, destY)) {
      this.log(`💥 ${target.name} 被擊退跌出邊緣！承受 ${target.edgeFallDamage} 點墜落重傷！`, 'danger');
      this.dealDamage(null, target, target.edgeFallDamage, '邊緣墜落');
      destX = Math.max(0, Math.min(this.gridSize - 1, destX));
      destY = Math.max(0, Math.min(this.gridSize - 1, destY));
    }

    target.x = destX;
    target.y = destY;
    this.checkTileTriggers(target);
    this.notify();
  }

  // Check Traps & Hazards on tile
  checkTileTriggers(unit) {
    // 1. Traps
    const trapIndex = this.traps.findIndex(t => t.x === unit.x && t.y === unit.y);
    if (trapIndex !== -1) {
      const trap = this.traps[trapIndex];
      // Only trigger if stepped on by enemy of trap owner
      if (trap.owner !== unit) {
        if (window.AudioFX) window.AudioFX.playTrapTrigger();
        trap.data.onTrigger(unit);
        this.traps.splice(trapIndex, 1);
      }
    }

    // 2. Hazards
    const hazard = this.hazards.find(h => h.x === unit.x && h.y === unit.y);
    if (hazard) {
      if (hazard.dmg) {
        this.log(`⚠️ ${unit.name} 踩入【${hazard.name}】，受到 ${hazard.dmg} 點環境灼傷！`, 'danger');
        this.dealDamage(null, unit, hazard.dmg, hazard.name);
      } else if (hazard.buffMana) {
        unit.stats.mana = Math.min(unit.stats.maxMana, unit.stats.mana + hazard.buffMana);
        this.log(`✨ ${unit.name} 踏入【${hazard.name}】，立即充能 +${hazard.buffMana} Mana！`, 'buff');
      }
    }
  }

  // Damage Processing
  dealDamage(source, target, rawDmg, dmgType = '攻擊') {
    let amount = typeof rawDmg === 'object' ? rawDmg.amount : rawDmg;
    const isCrit = typeof rawDmg === 'object' ? rawDmg.isCrit : false;

    // Defense reduction
    const actualDmg = Math.max(20, Math.floor(amount - (target.stats.def || 0) * 0.4));
    
    // Shield absorption
    if (target.stats.shield && target.stats.shield > 0) {
      if (target.stats.shield >= actualDmg) {
        target.stats.shield -= actualDmg;
        this.showFloatingText(target.x, target.y, `🛡️ 護盾吸收 ${actualDmg}`, '#38bdf8');
        this.notify();
        return;
      } else {
        const remaining = actualDmg - target.stats.shield;
        target.stats.shield = 0;
        target.stats.currentHp = Math.max(0, target.stats.currentHp - remaining);
      }
    } else {
      target.stats.currentHp = Math.max(0, target.stats.currentHp - actualDmg);
    }

    if (window.AudioFX) {
      isCrit ? window.AudioFX.playSpell() : window.AudioFX.playHit();
    }

    const critIcon = isCrit ? '💥 暴擊! ' : '';
    this.showFloatingText(target.x, target.y, `-${actualDmg} ${critIcon}`, isCrit ? '#f59e0b' : '#ef4444');
    this.log(`${source ? source.name : '環境'} 對 ${target.name} 造成了 ${actualDmg} 點 [${dmgType}] ${critIcon}傷害！`);

    // Lifesteal processing
    if (source && source.relics && source.relics.includes('bloodthirster')) {
      const heal = Math.floor(actualDmg * 0.4);
      this.healUnit(source, heal);
    }

    // Death check
    if (target.isDead()) {
      this.handleUnitDeath(target);
    }

    this.notify();
  }

  healUnit(unit, amount) {
    unit.stats.currentHp = Math.min(unit.stats.maxHp, unit.stats.currentHp + amount);
    this.showFloatingText(unit.x, unit.y, `+${amount} HP 💚`, '#10b981');
    this.log(`${unit.name} 回復了 ${amount} 點生命值！`, 'buff');
    this.notify();
  }

  // Normal Attack
  executeNormalAttack(attacker, defender) {
    if (attacker.ap <= 0) return;
    const rawDmg = attacker.calcDamage(140, this.activeMutation);
    if (window.AudioFX) window.AudioFX.playAttack();
    this.dealDamage(attacker, defender, rawDmg, '普通物理攻擊');
  }

  // Deploy Trap
  deployTrap(x, y, owner, trapData) {
    if (!this.isTileValid(x, y)) return false;
    this.traps.push({ x, y, owner, data: trapData });
    if (owner.isPlayer) {
      this.log(`🪤 你已在座標 (${x+1}, ${y+1}) 秘密覆蓋了【${trapData.name}】！`, 'buff');
    }
    if (window.AudioFX) window.AudioFX.playSpell();
    this.notify();
    return true;
  }

  // Area of Effect Spell
  castAOE(centerX, centerY, radius, callback) {
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dy = -radius; dy <= radius; dy++) {
        const tx = centerX + dx;
        const ty = centerY + dy;
        if (this.isTileValid(tx, ty)) {
          const unit = this.getUnitAt(tx, ty);
          if (unit) callback(unit);
        }
      }
    }
    if (window.AudioFX) window.AudioFX.playSpell();
  }

  createHazard(x, y, type, duration) {
    this.hazards.push({ x, y, type, name: '隕石坑焦土', icon: '🔥', dmg: 80 });
    this.notify();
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
    if (deadUnit.isPlayer) {
      // Check Multi-Wave Siege: Can summon 2nd hero?
      if (this.wave < this.maxWaves && this.reserveAvatars.length > 0) {
        this.wave++;
        const nextAvatar = this.reserveAvatars.shift();
        this.log(`⚠️ 第 1 隻先鋒陣亡！【車輪圍攻】召喚第 2 隻後援英雄：${nextAvatar.name} 接力進場！`, 'danger');
        this.playerUnit = new CombatUnit(nextAvatar, true, 1, 4);
        if (this.activeMutation && this.activeMutation.apply) {
          this.activeMutation.apply(this.playerUnit);
        }
        if (window.AudioFX) window.AudioFX.playSummon();
        this.notify();
        return;
      }

      this.isGameOver = true;
      this.log(`💀 挑戰失敗！你已被關主 ${this.bossUnit.name} 擊敗！`, 'danger');
      if (window.AudioFX) window.AudioFX.playDefeat();
      window.Realms.recordDefenseSuccess(this.currentRealm.id);
    } else {
      this.isGameOver = true;
      this.log(`👑 弒神勝利！你成功推倒了【${this.currentRealm.name}】的關主！`, 'victory');
      if (window.AudioFX) window.AudioFX.playVictory();
      // Crown Player as new Overlord!
      window.Realms.crownNewOverlord(this.currentRealm.id, this.playerUnit.avatar, '玩家 @' + this.playerUnit.name);
    }
    this.notify();
  }

  // End Player Turn -> AI Turn
  endPlayerTurn() {
    if (!this.isPlayerTurn || this.isGameOver) return;
    this.isPlayerTurn = false;
    this.selectedCard = null;
    this.log(`--- [第 ${this.turn} 回合結束] 關主開始行動 ---`, 'system');

    // Reset Boss AP and charge Mana
    this.bossUnit.ap = 2;
    this.bossUnit.stats.mana = Math.min(this.bossUnit.stats.maxMana, this.bossUnit.stats.mana + 2);

    this.notify();

    // Trigger Tactical AI
    setTimeout(() => {
      window.AI.executeTurn(this, this.bossUnit, this.playerUnit);
    }, 600);
  }

  // End AI Turn -> Start new Player Turn
  endAITurn() {
    if (this.isGameOver) return;
    this.turn++;
    this.isPlayerTurn = true;
    this.playerUnit.ap = 2;
    this.playerUnit.stats.mana = Math.min(this.playerUnit.stats.maxMana, this.playerUnit.stats.mana + 2);

    // Draw 1-2 Cards
    const starter = window.CardDB.getStarterDeck();
    const newCard = starter[Math.floor(Math.random() * starter.length)];
    if (this.playerHand.length < 7) {
      this.playerHand.push(newCard);
    }

    this.log(`--- [第 ${this.turn} 回合] 你的回合開始！Mana +2，抽得【${newCard.name}】 ---`, 'system');
    this.notify();
  }
}

const Combat = new CombatEngine();
window.Combat = Combat;
