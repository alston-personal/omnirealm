// Intelligent Tactical AI for Bosses & Guardian NPCs in OmniRealm

class TacticalAI {
  constructor() {
    this.taunts = {
      opening: [
        '「你的 NFT 覺醒得不錯，但在這片戰場上，我才是絕對主宰！」',
        '「別以為帶了兩張法術就能跨越我的防線！」',
        '「準備好承受這片領域的法則制裁了嗎？」'
      ],
      castSpell: [
        '「感受以太的咆哮吧！」',
        '「禁忌魔法，破空降臨！」',
        '「這一擊你避無可避！」'
      ],
      layTrap: [
        '「（冷笑）我已經在暗處為你備好了驚喜……」',
        '「往前走吧，每一步都可能是你的葬身之地！」'
      ],
      hitPlayer: [
        '「太慢了！你的走位破綻百出！」',
        '「這就是關主級別的威壓！」'
      ],
      lowHp: [
        '「可惡……竟然能把我逼到這種地步！」',
        '「以太領域，重構護盾！」'
      ]
    };
  }

  getRandomTaunt(category) {
    const list = this.taunts[category] || this.taunts.opening;
    return list[Math.floor(Math.random() * list.length)];
  }

  // Execute AI Turn with tactical priorities
  async executeTurn(combat, bossUnit, playerUnit) {
    if (bossUnit.isDead() || playerUnit.isDead()) return;

    combat.log(`👑 [關主回合] ${bossUnit.name} 正在審視戰局……`, 'boss');
    await combat.sleep(500);

    let acted = false;
    let actionsTaken = 0;
    const maxActions = 3;

    while (actionsTaken < maxActions) {
      actionsTaken++;
      const dist = combat.getDistance(bossUnit.x, bossUnit.y, playerUnit.x, playerUnit.y);

      // 1. Check if can cast high-impact spell
      if (bossUnit.stats.mana >= 4 && dist <= 4 && Math.random() > 0.3) {
        const meteor = window.CardDB.getCard('spell_meteor');
        if (meteor) {
          combat.log(`${bossUnit.name}: ${this.getRandomTaunt('castSpell')}`, 'taunt');
          await combat.sleep(400);
          meteor.execute(combat, bossUnit, playerUnit, { x: playerUnit.x, y: playerUnit.y });
          bossUnit.stats.mana -= meteor.cost;
          acted = true;
          await combat.sleep(600);
          continue;
        }
      }

      // 2. Check if can use Heroic Art (Adjacent or Range 2)
      if (bossUnit.stats.mana >= 2 && dist <= 2) {
        const heroStrike = window.CardDB.getCard(dist === 1 ? 'hero_strike' : 'hero_elemental_burst');
        if (heroStrike && bossUnit.stats.mana >= heroStrike.cost) {
          combat.log(`${bossUnit.name} 發動了【${heroStrike.name}】！`, 'boss');
          await combat.sleep(300);
          heroStrike.execute(combat, bossUnit, playerUnit, { x: playerUnit.x, y: playerUnit.y });
          bossUnit.stats.mana -= heroStrike.cost;
          acted = true;
          await combat.sleep(600);
          if (playerUnit.isDead()) break;
          continue;
        }
      }

      // 3. Deploy Trap secretly if distance is 2-3 and has mana
      if (bossUnit.stats.mana >= 2 && dist >= 2 && dist <= 4 && Math.random() > 0.5) {
        const midX = Math.floor((bossUnit.x + playerUnit.x) / 2);
        const midY = Math.floor((bossUnit.y + playerUnit.y) / 2);
        if (combat.isTileEmpty(midX, midY)) {
          const trap = window.CardDB.getCard('trap_gravity_spring');
          trap.execute(combat, bossUnit, null, { x: midX, y: midY });
          bossUnit.stats.mana -= trap.cost;
          combat.log(`${bossUnit.name}: ${this.getRandomTaunt('layTrap')}`, 'taunt');
          acted = true;
          await combat.sleep(500);
          continue;
        }
      }

      // 4. Melee Attack if adjacent
      if (dist === 1 && bossUnit.ap >= 1) {
        combat.executeNormalAttack(bossUnit, playerUnit);
        bossUnit.ap -= 1;
        acted = true;
        await combat.sleep(500);
        if (playerUnit.isDead()) break;
        continue;
      }

      // 5. Move towards player
      if (dist > 1 && bossUnit.ap >= 1) {
        const nextStep = this.calculateBestStep(combat, bossUnit, playerUnit);
        if (nextStep) {
          combat.moveUnit(bossUnit, nextStep.x, nextStep.y);
          bossUnit.ap -= 1;
          acted = true;
          await combat.sleep(400);
          continue;
        }
      }

      // No more valid actions
      break;
    }

    await combat.sleep(300);
    combat.endAITurn();
  }

  // Pathfinding: Move 1 tile closer to target while avoiding known hazards
  calculateBestStep(combat, fromUnit, targetUnit) {
    const directions = [
      { dx: 0, dy: -1 },
      { dx: 0, dy: 1 },
      { dx: -1, dy: 0 },
      { dx: 1, dy: 0 },
      { dx: -1, dy: -1 },
      { dx: 1, dy: 1 },
      { dx: -1, dy: 1 },
      { dx: 1, dy: -1 }
    ];

    let bestStep = null;
    let minDistance = 999;

    directions.forEach(({ dx, dy }) => {
      const nx = fromUnit.x + dx;
      const ny = fromUnit.y + dy;

      if (combat.isTileValid(nx, ny) && combat.isTileEmpty(nx, ny)) {
        const d = combat.getDistance(nx, ny, targetUnit.x, targetUnit.y);
        if (d < minDistance) {
          minDistance = d;
          bestStep = { x: nx, y: ny };
        }
      }
    });

    return bestStep;
  }
}

const AI = new TacticalAI();
window.AI = AI;
