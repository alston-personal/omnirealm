// Tactical AI for Enemy Squad (Overlord Boss + Minions)

class TacticalAI {
  constructor() {
    this.taunts = [
      '「全軍注意，瞄準敵方前鋒，給我轟下去！」',
      '「你們休想靠近王座半步！」',
      '「以太領域的守護者們，發動突擊！」'
    ];
  }

  async executeSquadTurn(combat, enemySquad, playerSquad) {
    if (combat.isGameOver) return;

    for (const enemy of enemySquad) {
      if (enemy.isDead()) continue;

      combat.log(`👑 [敵方行動] ${enemy.name} 正在移動調度……`, 'boss');
      await combat.sleep(400);

      const livingPlayers = playerSquad.filter(p => !p.isDead());
      if (livingPlayers.length === 0) break;

      // Find closest player target
      let closestPlayer = livingPlayers[0];
      let minDist = 999;
      livingPlayers.forEach(p => {
        const d = combat.getDistance(enemy.x, enemy.y, p.x, p.y);
        if (d < minDist) {
          minDist = d;
          closestPlayer = p;
        }
      });

      // 1. If Boss has mana & distance <= 4, cast high impact spell
      if (enemy.role === 'boss' && enemy.stats.mana >= 4 && minDist <= 4 && Math.random() > 0.4) {
        const meteor = window.CardDB.getCard('spell_meteor');
        if (meteor) {
          combat.log(`${enemy.name}: 「天降隕石，毀滅吧！」`, 'taunt');
          await combat.sleep(300);
          meteor.execute(combat, enemy, closestPlayer, { x: closestPlayer.x, y: closestPlayer.y });
          enemy.stats.mana -= meteor.cost;
          await combat.sleep(500);
        }
      }

      // 2. Melee Attack if adjacent
      if (minDist === 1 && enemy.ap >= 1) {
        combat.executeNormalAttack(enemy, closestPlayer);
        await combat.sleep(400);
      }

      // 3. Move closer to nearest hero
      if (minDist > 1 && enemy.ap >= 1) {
        const step = this.findStepCloser(combat, enemy, closestPlayer);
        if (step) {
          combat.moveUnit(enemy, step.x, step.y);
          enemy.ap -= 1;
          await combat.sleep(300);

          // Check if now adjacent after move
          const newDist = combat.getDistance(enemy.x, enemy.y, closestPlayer.x, closestPlayer.y);
          if (newDist === 1 && enemy.ap >= 1) {
            combat.executeNormalAttack(enemy, closestPlayer);
            await combat.sleep(400);
          }
        }
      }
    }

    await combat.sleep(300);
    combat.endAITurn();
  }

  findStepCloser(combat, fromUnit, targetUnit) {
    const directions = [
      { dx: 0, dy: 1 },
      { dx: 0, dy: -1 },
      { dx: 1, dy: 0 },
      { dx: -1, dy: 0 },
      { dx: 1, dy: 1 },
      { dx: -1, dy: -1 },
      { dx: 1, dy: -1 },
      { dx: -1, dy: 1 }
    ];

    let bestStep = null;
    let minD = 999;

    directions.forEach(({ dx, dy }) => {
      const nx = fromUnit.x + dx;
      const ny = fromUnit.y + dy;
      if (combat.isTileWalkable(nx, ny)) {
        const d = combat.getDistance(nx, ny, targetUnit.x, targetUnit.y);
        if (d < minD) {
          minD = d;
          bestStep = { x: nx, y: ny };
        }
      }
    });

    return bestStep;
  }
}

const AI = new TacticalAI();
window.AI = AI;
