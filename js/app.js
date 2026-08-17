// Main Application Controller & View Routing for OmniRealm

class AppController {
  constructor() {
    this.currentView = 'view-altar'; // view-altar, view-realms, view-battle, view-vault
    this.currentAvatar = null;
    this.reserveAvatars = [];
    this.selectedRealm = null;
    this.userVault = {
      shard: 1200,
      usdc: 25,
      stones: ['熔岩覺醒印記']
    };

    this.init();
  }

  async init() {
    // 1. Setup Audio on first user interaction
    document.addEventListener('click', () => {
      if (window.AudioFX) window.AudioFX.init();
    }, { once: true });

    // 2. Setup Navigation Buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const viewId = e.currentTarget.getAttribute('data-view');
        this.switchView(viewId);
      });
    });

    // 3. Load default starter Avatar
    await this.selectPreset('preset_bayc');

    // 4. Setup Image Upload & Dropzone
    this.setupDropzone();

    // 5. Render Realms & Lineage
    this.renderRealms();

    // 6. Hook Combat State Changes
    window.Combat.onStateChange = (combat) => this.renderCombat(combat);

    // 7. Setup Floating Text Event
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

  // === Altar & NFT Synthesis ===
  async selectPreset(presetId) {
    const preset = window.DNA.presets.find(p => p.id === presetId);
    if (!preset) return;

    document.querySelectorAll('.preset-chip').forEach(c => {
      if (c.getAttribute('data-id') === presetId) c.classList.add('active');
      else c.classList.remove('active');
    });

    this.currentAvatar = await window.DNA.synthesizeAvatar(preset.name, preset.imageUrl, preset.tokenId);
    
    // Prepare a 2nd reserve avatar for multi-wave siege
    const reservePreset = window.DNA.presets.find(p => p.id !== presetId) || window.DNA.presets[0];
    this.reserveAvatars = [await window.DNA.synthesizeAvatar(reservePreset.name, reservePreset.imageUrl, reservePreset.tokenId)];

    this.renderHoloCard(this.currentAvatar);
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
      this.currentAvatar = await window.DNA.synthesizeAvatar(`自訂靈體 (${fileName})`, imgUrl, '#MINT');
      this.renderHoloCard(this.currentAvatar);
      if (window.AudioFX) window.AudioFX.playSummon();
    };
    reader.readAsDataURL(file);
  }

  renderHoloCard(avatar) {
    const cardEl = document.getElementById('main-holo-card');
    if (!cardEl) return;

    cardEl.innerHTML = `
      <div class="card-header-bar">
        <div class="rarity-badge" style="color: ${avatar.rarityColor}; border-color: ${avatar.rarityColor};">${avatar.rarity}</div>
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
        <div class="hero-archetype">${avatar.archetype.icon} ${avatar.archetype.name} · DNA: ${avatar.dnaHex}</div>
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
      </div>
    `;
  }

  // === Realms & Overlord Lineage ===
  renderRealms() {
    const container = document.getElementById('realms-grid-container');
    if (!container) return;

    container.innerHTML = '';
    window.Realms.realms.forEach(realm => {
      const overlord = realm.currentOverlord;
      const card = document.createElement('div');
      card.className = 'glass-panel realm-selection-card';
      card.style.borderTop = `4px solid ${realm.themeColor}`;
      card.style.padding = '20px';
      card.style.display = 'flex';
      card.style.flexDirection = 'column';
      card.style.justifyContent = 'space-between';

      card.innerHTML = `
        <div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
            <h3 style="font-family: var(--font-display); font-size: 18px; color: ${realm.themeColor};">${realm.name}</h3>
            <span style="background: rgba(0,0,0,0.5); padding: 4px 10px; border-radius: 20px; font-size: 11px; color: #fbbf24;">
              💰 懸賞: ${overlord.bountyShard} $SHARD
            </span>
          </div>

          <div style="background: rgba(0,0,0,0.3); border: 1px solid rgba(255,255,255,0.08); border-radius: 10px; padding: 12px; margin-bottom: 16px;">
            <div style="font-size: 11px; color: var(--text-muted); margin-bottom: 4px;">🌪️ 極端環境法則</div>
            <div style="font-size: 13px; font-weight: 700; color: #fff;">${realm.mutation.icon} ${realm.mutation.name}</div>
            <div style="font-size: 11px; color: var(--text-muted); line-height: 1.3; margin-top: 2px;">${realm.mutation.summary}</div>
          </div>

          <!-- Current Overlord Info -->
          <div style="display: flex; align-items: center; gap: 12px; background: rgba(30,41,59,0.5); border-radius: 10px; padding: 10px; margin-bottom: 16px;">
            <img src="${overlord.avatarImg}" style="width: 48px; height: 48px; border-radius: 8px; border: 2px solid ${realm.themeColor}; object-fit: cover;"/>
            <div>
              <div style="font-size: 11px; color: #fbbf24; font-weight: 800;">第 ${overlord.gen} 代 守關霸主</div>
              <div style="font-size: 14px; font-weight: 800; color: #fff;">${overlord.name}</div>
              <div style="font-size: 11px; color: var(--text-muted);">🛡️ 已防守擊退 ${overlord.defenseKills} 位挑戰者</div>
            </div>
          </div>
          
          <div style="font-size: 11px; color: #c084fc; font-style: italic; margin-bottom: 16px;">
            ${overlord.warCry}
          </div>
        </div>

        <button class="btn-cyber gold" style="width: 100%;" onclick="window.App.startBattle('${realm.id}')">
          ⚔️ 發起弒神討伐
        </button>
      `;

      container.appendChild(card);
    });
  }

  // === Start Battle ===
  startBattle(realmId) {
    if (!this.currentAvatar) {
      alert('請先在召喚台選擇或生成你的 NFT 化身！');
      return;
    }
    const realm = window.Realms.realms.find(r => r.id === realmId) || window.Realms.realms[0];
    this.selectedRealm = realm;

    this.switchView('view-battle');
    window.Combat.initBattle(realm, this.currentAvatar, [...this.reserveAvatars]);
  }

  startRandomBattle() {
    const randomRealm = window.Realms.realms[Math.floor(Math.random() * window.Realms.realms.length)];
    this.startBattle(randomRealm.id);
  }

  // === Render Combat UI ===
  renderCombat(combat) {
    // 1. Render Realm Banner
    const bannerTitle = document.getElementById('battle-mutation-title');
    const bannerDesc = document.getElementById('battle-mutation-desc');
    const turnBadge = document.getElementById('battle-turn-indicator');
    if (bannerTitle) bannerTitle.textContent = `${combat.activeMutation.icon} ${combat.activeMutation.name}`;
    if (bannerDesc) bannerDesc.textContent = combat.activeMutation.summary;
    if (turnBadge) turnBadge.textContent = combat.isPlayerTurn ? `第 ${combat.turn} 回合 (你的回合)` : `第 ${combat.turn} 回合 (關主行動)`;

    // 2. Render Player Status
    const p = combat.playerUnit;
    document.getElementById('player-name').textContent = p.name;
    document.getElementById('player-hp-val').textContent = `${p.stats.currentHp}/${p.stats.maxHp}`;
    document.getElementById('player-hp-bar').style.width = `${Math.max(0, (p.stats.currentHp / p.stats.maxHp) * 100)}%`;
    document.getElementById('player-mana-val').textContent = `${p.stats.mana}/${p.stats.maxMana}`;
    document.getElementById('player-mana-bar').style.width = `${Math.max(0, (p.stats.mana / p.stats.maxMana) * 100)}%`;
    document.getElementById('player-ap-badge').textContent = `AP 行動力: ${p.ap}`;
    document.getElementById('player-avatar-img').src = p.avatar.imageUrl;

    // 3. Render Boss Status
    const b = combat.bossUnit;
    document.getElementById('boss-name').textContent = `${b.name} (關主)`;
    document.getElementById('boss-hp-val').textContent = `${b.stats.currentHp}/${b.stats.maxHp}`;
    document.getElementById('boss-hp-bar').style.width = `${Math.max(0, (b.stats.currentHp / b.stats.maxHp) * 100)}%`;
    document.getElementById('boss-mana-val').textContent = `${b.stats.mana}/${b.stats.maxMana}`;
    document.getElementById('boss-mana-bar').style.width = `${Math.max(0, (b.stats.mana / b.stats.maxMana) * 100)}%`;
    document.getElementById('boss-avatar-img').src = b.avatar.imageUrl;

    // 4. Render 6x6 Board Grid
    const board = document.getElementById('combat-grid-board');
    if (board) {
      board.innerHTML = '';
      for (let y = 0; y < combat.gridSize; y++) {
        for (let x = 0; x < combat.gridSize; x++) {
          const tile = document.createElement('div');
          tile.className = 'grid-tile';
          tile.setAttribute('data-x', x);
          tile.setAttribute('data-y', y);

          // Check if unit is here
          if (p.x === x && p.y === y && !p.isDead()) {
            tile.innerHTML = `<div class="unit-token player"><img src="${p.avatar.imageUrl}"/></div>`;
          } else if (b.x === x && b.y === y && !b.isDead()) {
            tile.innerHTML = `<div class="unit-token boss"><img src="${b.avatar.imageUrl}"/></div>`;
          }

          // Check Hazards
          const hazard = combat.hazards.find(h => h.x === x && h.y === y);
          if (hazard) {
            tile.classList.add('hazard');
            if (!tile.innerHTML) tile.textContent = hazard.icon;
          }

          // Check Player's own traps
          const myTrap = combat.traps.find(t => t.x === x && t.y === y && t.owner.isPlayer);
          if (myTrap) {
            tile.classList.add('my-trap');
            if (!tile.innerHTML) tile.textContent = '🪤';
          }

          // Move / Attack Highlights
          if (combat.isPlayerTurn && !combat.isGameOver) {
            const distToPlayer = combat.getDistance(p.x, p.y, x, y);
            if (combat.selectedCard) {
              // Card targeting
              tile.classList.add('targetable');
            } else if (distToPlayer === 1) {
              if (combat.isTileEmpty(x, y) && p.ap >= 1) {
                tile.classList.add('reachable');
              } else if (b.x === x && b.y === y && p.ap >= 1) {
                tile.classList.add('targetable');
              }
            }
          }

          tile.addEventListener('click', () => this.handleTileClick(x, y));
          board.appendChild(tile);
        }
      }
    }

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

    // 6. Render Combat Logs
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

    // 7. Check Game Over Coronation Modal
    if (combat.isGameOver) {
      setTimeout(() => {
        if (combat.bossUnit.isDead()) {
          this.showCoronationModal(combat.currentRealm);
        }
      }, 800);
    }
  }

  // === Player Interaction on Grid ===
  handleTileClick(x, y) {
    const combat = window.Combat;
    if (!combat.isPlayerTurn || combat.isGameOver) return;

    const p = combat.playerUnit;
    const b = combat.bossUnit;

    // 1. If a Card is selected -> Execute Card
    if (combat.selectedCard) {
      const card = combat.selectedCard;
      if (p.stats.mana < card.cost) {
        combat.log(`⚠️ 魔力不足！需要 ${card.cost} Mana，當前只有 ${p.stats.mana}！`, 'danger');
        combat.selectedCard = null;
        this.renderCombat(combat);
        return;
      }

      const targetUnit = combat.getUnitAt(x, y);
      const targetTile = { x, y };

      p.stats.mana -= card.cost;
      card.execute(combat, p, targetUnit, targetTile);

      // Remove card from hand
      const cardIdx = combat.playerHand.indexOf(card);
      if (cardIdx !== -1) combat.playerHand.splice(cardIdx, 1);

      combat.selectedCard = null;
      this.renderCombat(combat);
      return;
    }

    // 2. Normal Action: Move or Melee Attack
    const dist = combat.getDistance(p.x, p.y, x, y);
    if (dist === 1 && p.ap >= 1) {
      if (b.x === x && b.y === y) {
        // Melee Attack Boss
        combat.executeNormalAttack(p, b);
        p.ap -= 1;
      } else if (combat.isTileEmpty(x, y)) {
        // Move to Empty Tile
        combat.moveUnit(p, x, y);
        p.ap -= 1;
      }
      this.renderCombat(combat);
    }
  }

  selectCard(card, idx) {
    const combat = window.Combat;
    if (!combat.isPlayerTurn || combat.isGameOver) return;

    if (combat.selectedCard === card) {
      combat.selectedCard = null;
    } else {
      combat.selectedCard = card;
      if (window.AudioFX) window.AudioFX.playClick();
      combat.log(`👉 選擇了【${card.name}】！請點選目標格子或目標施放。`, 'system');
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
    msg.style.left = `${rect.left - boardRect.left + 10}px`;
    msg.style.top = `${rect.top - boardRect.top}px`;
    msg.style.color = color || '#fff';
    msg.textContent = text;

    board.appendChild(msg);
    setTimeout(() => msg.remove(), 1200);
  }

  // === Coronation & Rewards ===
  showCoronationModal(realm) {
    const modal = document.getElementById('coronation-modal');
    if (!modal) return;

    const bountyWon = realm.currentOverlord.bountyShard || 1000;
    this.userVault.shard += bountyWon;
    this.userVault.usdc += 5;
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
