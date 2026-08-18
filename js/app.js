// Main App Controller for OmniRealm 7x7 Squad Battleground

class AppController {
  constructor() {
    this.currentView = 'view-altar';
    this.activeSquadSlot = 0; // 0=Vanguard (前鋒), 1=Sniper (神射), 2=Assassin (刺客)
    this.squadAvatars = [null, null, null];
    this.selectedRealm = null;
    this.userVault = {
      shard: 1500,
      usdc: 30,
      stones: ['熔岩要塞地塊 #01']
    };

    this.init();
  }

  async init() {
    document.addEventListener('click', () => {
      if (window.AudioFX) window.AudioFX.init();
    }, { once: true });

    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const viewId = e.currentTarget.getAttribute('data-view');
        this.switchView(viewId);
      });
    });

    // Initialize 3 Default Squad Avatars
    this.squadAvatars[0] = await window.DNA.synthesizeAvatar(window.DNA.presets[0].name, window.DNA.presets[0].imageUrl, window.DNA.presets[0].tokenId);
    this.squadAvatars[1] = await window.DNA.synthesizeAvatar(window.DNA.presets[1].name, window.DNA.presets[1].imageUrl, window.DNA.presets[1].tokenId);
    this.squadAvatars[2] = await window.DNA.synthesizeAvatar(window.DNA.presets[2].name, window.DNA.presets[2].imageUrl, window.DNA.presets[2].tokenId);

    this.setupDropzone();
    this.renderSquadSlotsUI();
    this.renderHoloCard(this.squadAvatars[0]);
    this.renderRealms();

    window.Combat.onStateChange = (combat) => this.renderCombat(combat);

    window.addEventListener('combat-floating-text', (e) => {
      this.spawnFloatingText(e.detail.x, e.detail.y, e.detail.text, e.detail.color);
    });

    this.updateVaultUI();
  }

  switchView(viewId) {
    if (window.AudioFX) window.AudioFX.playClick();
    this.currentView = viewId;
    document.querySelectorAll('.view-container').forEach(el => el.classList.add('hidden'));
    const target = document.getElementById(viewId);
    if (target) target.classList.remove('hidden');

    document.querySelectorAll('.nav-btn').forEach(btn => {
      if (btn.getAttribute('data-view') === viewId) btn.classList.add('active');
      else btn.classList.remove('active');
    });

    if (viewId === 'view-realms') {
      this.renderRealms();
    }
  }

  updateVaultUI() {
    const shardEl = document.getElementById('vault-shard-count');
    const usdcEl = document.getElementById('vault-usdc-count');
    if (shardEl) shardEl.textContent = this.userVault.shard;
    if (usdcEl) usdcEl.textContent = this.userVault.usdc;
  }

  // === 3-Slot Squad Management ===
  setSquadSlot(slotIndex) {
    this.activeSquadSlot = slotIndex;
    if (window.AudioFX) window.AudioFX.playClick();
    this.renderSquadSlotsUI();
    this.renderHoloCard(this.squadAvatars[slotIndex]);
  }

  renderSquadSlotsUI() {
    const container = document.getElementById('altar-squad-slots');
    if (!container) return;

    const roles = ['👑 槽位 1：前鋒狂戰', '🏹 槽位 2：遠程神射', '🗡️ 槽位 3：游擊刺客'];
    container.innerHTML = '';

    this.squadAvatars.forEach((avatar, idx) => {
      const slot = document.createElement('div');
      slot.className = `squad-slot-tab ${this.activeSquadSlot === idx ? 'active' : ''}`;
      slot.innerHTML = `
        <div class="slot-role-tag">${roles[idx]}</div>
        <div class="slot-hero-name">${avatar ? avatar.name : '未配置'}</div>
      `;
      slot.addEventListener('click', () => this.setSquadSlot(idx));
      container.appendChild(slot);
    });
  }

  // === Preset & Upload Selection for Active Slot ===
  async selectPreset(presetId) {
    const preset = window.DNA.presets.find(p => p.id === presetId);
    if (!preset) return;

    document.querySelectorAll('.preset-chip').forEach(c => {
      if (c.getAttribute('data-id') === presetId) c.classList.add('active');
      else c.classList.remove('active');
    });

    const newAvatar = await window.DNA.synthesizeAvatar(preset.name, preset.imageUrl, preset.tokenId);
    this.squadAvatars[this.activeSquadSlot] = newAvatar;

    this.renderSquadSlotsUI();
    this.renderHoloCard(newAvatar);
    if (window.AudioFX) window.AudioFX.playSummon();
  }

  setupDropzone() {
    const dropzone = document.getElementById('altar-dropzone');
    const fileInput = document.getElementById('altar-file-input');
    if (!dropzone || !fileInput) return;

    dropzone.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) this.processUploadedFile(file);
    });

    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.style.borderColor = 'var(--primary-cyan)';
    });
    dropzone.addEventListener('dragleave', () => {
      dropzone.style.borderColor = '';
    });
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.style.borderColor = '';
      const file = e.dataTransfer.files[0];
      if (file) this.processUploadedFile(file);
    });
  }

  processUploadedFile(file) {
    const reader = new FileReader();
    reader.onload = async (event) => {
      const imgUrl = event.target.result;
      const fileName = file.name.replace(/\.[^/.]+$/, "");
      const newAvatar = await window.DNA.synthesizeAvatar(`自訂靈體 (${fileName})`, imgUrl, '#MINT');
      this.squadAvatars[this.activeSquadSlot] = newAvatar;

      this.renderSquadSlotsUI();
      this.renderHoloCard(newAvatar);
      if (window.AudioFX) window.AudioFX.playSummon();
    };
    reader.readAsDataURL(file);
  }

  renderHoloCard(avatar) {
    const cardEl = document.getElementById('main-holo-card');
    if (!cardEl || !avatar) return;

    const roles = ['前鋒隊長 (Vanguard)', '遠程神射 (Sniper)', '游擊刺客 (Assassin)'];
    const currentRole = roles[this.activeSquadSlot];

    let seriesHtml = '';
    if (avatar.series) {
      seriesHtml = `
        <div class="series-blessing-box">
          <strong>🌟 ${avatar.series.name}</strong>
          <div>${avatar.series.blessingDesc}</div>
        </div>
      `;
    }

    cardEl.innerHTML = `
      <div class="card-header-bar">
        <div class="rarity-badge ${avatar.rarity.id}" style="color: ${avatar.rarity.color};">${avatar.rarity.name}</div>
        <div class="token-id-tag">${avatar.tokenId}</div>
      </div>
      <div class="avatar-image-frame">
        <img src="${avatar.imageUrl}" alt="${avatar.name}"/>
        <div class="element-ribbon">
          <span>${avatar.element.icon}</span>
          <span>${avatar.element.name}</span>
        </div>
      </div>
      <div class="card-body-info">
        <div class="hero-name">${avatar.name}</div>
        <div class="hero-archetype">${avatar.archetype.icon} ${avatar.archetype.name} · 【${currentRole}】</div>
        <div class="stat-grid-mini">
          <div class="stat-box">
            <div class="val">${avatar.stats.maxHp}</div>
            <div class="lbl">生命 (HP)</div>
          </div>
          <div class="stat-box">
            <div class="val">${avatar.stats.atk}</div>
            <div class="lbl">攻擊 (ATK)</div>
          </div>
          <div class="stat-box">
            <div class="val">${avatar.stats.critRate}%</div>
            <div class="lbl">暴擊率</div>
          </div>
        </div>
        <div class="passive-box">
          <strong>⚡ 宿命被動：${avatar.passive.name}</strong>
          <div>${avatar.passive.desc}</div>
        </div>
        ${seriesHtml}
      </div>
    `;
  }

  // === Realms & Carcassonne Topology ===
  renderRealms() {
    const container = document.getElementById('realms-grid-container');
    if (!container) return;

    container.innerHTML = '';
    window.Realms.realms.forEach(realm => {
      const overlord = realm.currentOverlord;
      const chunk = realm.carcassonneChunk;
      const card = document.createElement('div');
      card.className = 'glass-panel realm-selection-card';
      card.style.borderTop = `4px solid ${realm.themeColor}`;
      card.style.padding = '20px';
      card.style.display = 'flex';
      card.style.flexDirection = 'column';
      card.style.justifyContent = 'space-between';

      card.innerHTML = `
        <div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
            <h3 style="font-family: var(--font-display); font-size: 18px; color: ${realm.themeColor};">${realm.name}</h3>
            <span style="background: rgba(0,0,0,0.5); padding: 4px 10px; border-radius: 20px; font-size: 11px; color: #fbbf24;">
              💰 懸賞: ${overlord.bountyShard} $SHARD
            </span>
          </div>

          <!-- Carcassonne Topology Banner -->
          <div style="background: rgba(6, 182, 212, 0.1); border: 1px dashed rgba(6, 182, 212, 0.3); border-radius: 8px; padding: 8px; margin-bottom: 12px; font-size: 11px;">
            <strong style="color: var(--primary-cyan);">🧩 卡卡頌拓撲邊界接孔：</strong>
            <div style="color: var(--text-muted); margin-top: 2px;">
              • 北: ${chunk.edges.north.name} | 南: ${chunk.edges.south.name}<br>
              • 西: ${chunk.edges.west.name} | 東: ${chunk.edges.east.name}
            </div>
          </div>

          <!-- Pathways Strategy Description -->
          <div style="background: rgba(0,0,0,0.3); border-radius: 8px; padding: 10px; margin-bottom: 12px;">
            <div style="font-size: 11px; color: #38bdf8; font-weight: 700;">🛤️ 雙戰略進攻路線：</div>
            <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">
              • <strong>西側石磚大道</strong>：安全推進，直通【以太魔導重砲】遠程轟炸<br>
              • <strong>東側熔岩暗道</strong>：險要捷徑，直通【傳送符文陣】刺客繞後
            </div>
          </div>

          <!-- Overlord Info -->
          <div style="display: flex; align-items: center; gap: 10px; background: rgba(30,41,59,0.5); border-radius: 10px; padding: 10px; margin-bottom: 14px;">
            <img src="${overlord.avatarImg}" style="width: 44px; height: 44px; border-radius: 8px; border: 2px solid ${realm.themeColor}; object-fit: cover;"/>
            <div>
              <div style="font-size: 11px; color: #fbbf24; font-weight: 800;">第 ${overlord.gen} 代 守關霸主</div>
              <div style="font-size: 13px; font-weight: 800; color: #fff;">${overlord.name}</div>
              <div style="font-size: 10px; color: var(--text-muted);">🛡️ 已防守擊退 ${overlord.defenseKills} 位挑戰者</div>
            </div>
          </div>
        </div>

        <button class="btn-cyber gold" style="width: 100%; font-size: 14px;" onclick="window.App.startBattle('${realm.id}')">
          ⚔️ 派遣 3 人先鋒小隊出征
        </button>
      `;

      container.appendChild(card);
    });
  }

  // === Start Battle ===
  startBattle(realmId) {
    if (!this.squadAvatars[0]) {
      alert('請先在召喚台配置隊長！');
      return;
    }
    const realm = window.Realms.realms.find(r => r.id === realmId) || window.Realms.realms[0];
    this.selectedRealm = realm;

    this.switchView('view-battle');
    window.Combat.initBattle(realm, this.squadAvatars[0], [this.squadAvatars[1], this.squadAvatars[2]]);
  }

  // === Render Combat UI ===
  renderCombat(combat) {
    const hintEl = document.getElementById('battle-tactical-hint');
    if (hintEl) hintEl.textContent = combat.tacticalHint;

    // 1. Render 3-Hero Squad on Left Sidebar
    const squadContainer = document.getElementById('player-squad-list');
    if (squadContainer) {
      squadContainer.innerHTML = '';
      combat.playerSquad.forEach(hero => {
        const card = document.createElement('div');
        card.className = `squad-member-card ${hero === combat.selectedUnit ? 'active' : ''} ${hero.isDead() ? 'dead' : ''}`;
        
        const roleIcon = hero.role === 'warrior' ? '🛡️ 前鋒' : (hero.role === 'sniper' ? '🏹 神射' : '🗡️ 刺客');
        card.innerHTML = `
          <img src="${hero.avatar.imageUrl}" class="squad-avatar" alt="${hero.name}"/>
          <div class="squad-info">
            <div class="squad-name">${hero.name}</div>
            <div style="font-size: 10px; color: var(--text-muted);">${roleIcon} · HP: ${hero.stats.currentHp}/${hero.stats.maxHp}</div>
            <div class="squad-ap-tag">AP 行動力: ${hero.ap}/${hero.maxAp} | Mana: ${hero.stats.mana}</div>
          </div>
        `;

        card.addEventListener('click', () => {
          if (!hero.isDead() && combat.isPlayerTurn && !combat.isGameOver) {
            combat.selectHero(hero);
          }
        });

        squadContainer.appendChild(card);
      });
    }

    // 2. Render Overlord Boss Card on Right Sidebar
    const boss = combat.enemySquad.find(e => e.role === 'boss') || combat.enemySquad[0];
    if (boss) {
      document.getElementById('boss-name').textContent = `${boss.name} (關主)`;
      document.getElementById('boss-hp-val').textContent = `${boss.stats.currentHp}/${boss.stats.maxHp}`;
      document.getElementById('boss-hp-bar').style.width = `${Math.max(0, (boss.stats.currentHp / boss.stats.maxHp) * 100)}%`;
      document.getElementById('boss-mana-val').textContent = `${boss.stats.mana}/${boss.stats.maxMana}`;
      document.getElementById('boss-mana-bar').style.width = `${Math.max(0, (boss.stats.mana / boss.stats.maxMana) * 100)}%`;
      document.getElementById('boss-avatar-img').src = boss.avatar.imageUrl;
    }

    // 3. Render 7x7 Grid with Visible Pathways & Carcassonne Frame
    const board = document.getElementById('combat-grid-board');
    if (board) {
      board.innerHTML = '';
      const selected = combat.selectedUnit;

      for (let y = 0; y < combat.gridSize; y++) {
        for (let x = 0; x < combat.gridSize; x++) {
          const tile = document.createElement('div');
          tile.className = 'grid-tile';
          tile.setAttribute('data-x', x);
          tile.setAttribute('data-y', y);

          // Apply Pathway Terrain Class
          const pathway = combat.pathways.find(p => p.x === x && p.y === y);
          if (pathway) {
            tile.classList.add(pathway.type.replace('_', '-'));
          }

          // Render Unit
          const unit = combat.getUnitAt(x, y);
          if (unit) {
            const isSel = (unit === selected);
            tile.innerHTML = `
              <div class="unit-token ${unit.isPlayer ? 'player' : 'boss'} ${isSel ? 'selected' : ''}">
                <img src="${unit.avatar.imageUrl}"/>
              </div>
            `;
          }

          // Render Obstacle
          const obs = combat.getObstacleAt(x, y);
          if (obs && !unit) {
            tile.classList.add('obstacle-tile');
            tile.innerHTML = `<span style="font-size:24px;">${obs.icon}</span>`;
            tile.title = `${obs.name} (可攻擊破壞)`;
          }

          // Render Siege Weapon
          const weapon = combat.getSiegeWeaponAt(x, y);
          if (weapon) {
            tile.classList.add('weapon-tile');
            if (!unit && !obs) {
              tile.innerHTML = `<span class="gizmo-icon">${weapon.icon}</span>`;
            }
            tile.title = `${weapon.name}: ${weapon.desc}`;
          }

          // Render Hazards
          const hazard = combat.hazards.find(h => h.x === x && h.y === y);
          if (hazard && !unit && !obs) {
            tile.innerHTML = `<span>${hazard.icon}</span>`;
          }

          // Render Player Traps
          const myTrap = combat.traps.find(t => t.x === x && t.y === y && t.owner.isPlayer);
          if (myTrap && !unit && !obs) {
            tile.innerHTML = `<span>🪤</span>`;
            tile.style.boxShadow = 'inset 0 0 10px #a855f7';
          }

          // Highlights for Walkable & Attackable
          if (combat.isPlayerTurn && !combat.isGameOver && selected && selected.ap > 0) {
            const dist = combat.getDistance(selected.x, selected.y, x, y);

            if (combat.selectedCard) {
              tile.classList.add('targetable');
            } else if (dist === 1) {
              if (combat.isTileWalkable(x, y)) {
                tile.classList.add('reachable');
              } else if (unit && !unit.isPlayer) {
                tile.classList.add('targetable');
              } else if (obs && obs.hp < 999) {
                tile.classList.add('targetable');
              }
            }
          }

          tile.addEventListener('click', () => this.handleTileClick(x, y));
          board.appendChild(tile);
        }
      }
    }

    // 4. Render Siege Weapon Operation Button
    this.renderSiegeControl(combat);

    // 5. Render Hand Cards
    const handContainer = document.getElementById('combat-hand-cards');
    if (handContainer) {
      handContainer.innerHTML = '';
      combat.playerHand.forEach((card, idx) => {
        const cardEl = document.createElement('div');
        cardEl.className = 'hand-card';
        if (combat.selectedCard === card) cardEl.classList.add('selected');
        cardEl.style.borderColor = card.color;

        cardEl.innerHTML = `
          <div class="card-top">
            <div class="card-cost">${card.cost}</div>
            <div class="card-type-tag" style="color: ${card.color};">${card.typeName}</div>
          </div>
          <div class="card-mid">
            <div class="icon">${card.icon}</div>
            <div class="title">${card.name}</div>
          </div>
          <div class="card-desc-mini">${card.desc}</div>
        `;

        cardEl.addEventListener('click', () => this.selectCard(card, idx));
        handContainer.appendChild(cardEl);
      });
    }

    // 6. Render Logs
    const logContainer = document.getElementById('combat-log-list');
    if (logContainer) {
      logContainer.innerHTML = '';
      combat.logMessages.forEach(log => {
        const div = document.createElement('div');
        div.className = `log-item ${log.type}`;
        div.textContent = `[${log.time}] ${log.text}`;
        logContainer.appendChild(div);
      });
      logContainer.scrollTop = logContainer.scrollHeight;
    }

    // 7. Check Game Over
    if (combat.isGameOver) {
      const livingEnemies = combat.enemySquad.filter(e => !e.isDead());
      if (livingEnemies.length === 0) {
        setTimeout(() => this.showCoronationModal(combat.currentRealm), 700);
      }
    }
  }

  renderSiegeControl(combat) {
    const controlPanel = document.getElementById('siege-action-bar');
    if (!controlPanel) return;

    const hero = combat.selectedUnit;
    if (!hero || hero.isDead()) {
      controlPanel.innerHTML = '';
      return;
    }

    const weapon = combat.getSiegeWeaponAt(hero.x, hero.y);
    if (weapon) {
      controlPanel.innerHTML = `
        <div style="background: rgba(245,158,11,0.2); border: 1.5px solid #fbbf24; border-radius: 10px; padding: 10px 16px; display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 10px;">
          <div>
            <strong style="color: #fbbf24; font-size: 14px;">🎯 已就位：【${weapon.name}】</strong>
            <div style="font-size: 11px; color: var(--text-muted);">${weapon.desc}</div>
          </div>
          <button class="btn-cyber gold" style="padding: 8px 18px; font-size: 13px;" onclick="window.Combat.operateSiegeWeapon(window.Combat.selectedUnit, window.Combat.getSiegeWeaponAt(window.Combat.selectedUnit.x, window.Combat.selectedUnit.y))">
            🚀 啟動操作 (消耗 1 AP)
          </button>
        </div>
      `;
    } else {
      controlPanel.innerHTML = '';
    }
  }

  handleTileClick(x, y) {
    const combat = window.Combat;
    if (!combat.isPlayerTurn || combat.isGameOver) return;

    const hero = combat.selectedUnit;
    if (!hero || hero.isDead()) return;

    // Switch Active Hero
    const clickedHero = combat.playerSquad.find(u => u.x === x && u.y === y && !u.isDead());
    if (clickedHero) {
      combat.selectHero(clickedHero);
      return;
    }

    // Execute Card Target
    if (combat.selectedCard) {
      const card = combat.selectedCard;
      if (hero.stats.mana < card.cost) {
        combat.log(`⚠️ 魔力不足！需要 ${card.cost} Mana，當前只有 ${hero.stats.mana}！`, 'danger');
        combat.selectedCard = null;
        this.renderCombat(combat);
        return;
      }

      const targetUnit = combat.getUnitAt(x, y);
      hero.stats.mana -= card.cost;
      card.execute(combat, hero, targetUnit, { x, y });

      const cardIdx = combat.playerHand.indexOf(card);
      if (cardIdx !== -1) combat.playerHand.splice(cardIdx, 1);

      combat.selectedCard = null;
      this.renderCombat(combat);
      return;
    }

    // Move or Attack
    const dist = combat.getDistance(hero.x, hero.y, x, y);
    if (dist === 1 && hero.ap >= 1) {
      const targetUnit = combat.getUnitAt(x, y);
      const targetObs = combat.getObstacleAt(x, y);

      if (targetUnit && !targetUnit.isPlayer) {
        combat.executeNormalAttack(hero, targetUnit);
      } else if (targetObs && targetObs.hp < 999) {
        combat.attackObstacle(hero, targetObs);
      } else if (combat.isTileWalkable(x, y)) {
        combat.moveUnit(hero, x, y);
        hero.ap -= 1;
      }
      this.renderCombat(combat);
    }
  }

  selectCard(card, idx) {
    const combat = window.Combat;
    if (!combat.isPlayerTurn || combat.isGameOver) return;

    if (combat.selectedCard === card) {
      combat.selectedCard = null;
      combat.setTacticalHint(`👉 已取消卡牌選擇。請選取格子移動或攻擊！`);
    } else {
      combat.selectedCard = card;
      if (window.AudioFX) window.AudioFX.playClick();
      combat.setTacticalHint(`🔮 已選擇【${card.name}】！請點選目標敵方或格子施放！`);
    }
    this.renderCombat(combat);
  }

  endTurn() {
    window.Combat.endPlayerTurn();
  }

  spawnFloatingText(gridX, gridY, text, color) {
    const board = document.getElementById('combat-grid-board');
    if (!board) return;

    const tile = board.querySelector(`[data-x="${gridX}"][data-y="${gridY}"]`);
    if (!tile) return;

    const rect = tile.getBoundingClientRect();
    const boardRect = board.getBoundingClientRect();

    const msg = document.createElement('div');
    msg.className = 'floating-msg';
    msg.style.left = `${rect.left - boardRect.left + 8}px`;
    msg.style.top = `${rect.top - boardRect.top}px`;
    msg.style.color = color || '#fff';
    msg.textContent = text;

    board.appendChild(msg);
    setTimeout(() => msg.remove(), 1200);
  }

  showCoronationModal(realm) {
    const modal = document.getElementById('coronation-modal');
    if (!modal) return;

    const bountyWon = realm.currentOverlord.bountyShard || 1500;
    this.userVault.shard += bountyWon;
    this.userVault.usdc += 10;
    this.updateVaultUI();

    document.getElementById('coronation-realm-name').textContent = realm.name;
    document.getElementById('reward-shard-amount').textContent = `+${bountyWon} $SHARD`;
    modal.classList.remove('hidden');
  }

  closeCoronationModal() {
    const modal = document.getElementById('coronation-modal');
    if (modal) modal.classList.add('hidden');
    this.switchView('view-realms');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.App = new AppController();
});
