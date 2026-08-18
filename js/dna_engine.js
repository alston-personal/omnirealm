// DNA Engine: Deterministic NFT & Image Parser for OmniRealm

class DNAEngine {
  constructor() {
    this.elements = [
      { id: 'fire', name: '烈焰 (Fire)', color: '#ef4444', icon: '🔥', desc: '攻擊力 +15%，暴擊率 +10%' },
      { id: 'water', name: '潮汐 (Water)', color: '#3b82f6', icon: '💧', desc: 'HP 上限 +20%，受到傷害 -10%' },
      { id: 'thunder', name: '雷霆 (Thunder)', color: '#eab308', icon: '⚡', desc: '速度 +1，普通攻擊附帶連鎖感電' },
      { id: 'nature', name: '自然 (Nature)', color: '#10b981', icon: '🌿', desc: '每回合自動回復 5% 最大生命' },
      { id: 'void', name: '虛空 (Void)', color: '#a855f7', icon: '🌌', desc: '技能吸血 +25%，無視 15% 護甲' },
      { id: 'light', name: '神聖 (Holy)', color: '#f59e0b', icon: '✨', desc: '開局獲得 100 點以太護盾，魔力上限 +1' }
    ];

    this.passives = [
      { name: '天火焚滅 (Flame Burst)', desc: '造成暴擊時，在目標腳下生成燃燒地表 2 回合' },
      { name: '引力大師 (Zero-G Leap)', desc: '所有擊退與推人技能距離 +1 格' },
      { name: '以太過載 (Mana Surge)', desc: '釋放 4 費以上法術後，立即返還 1 點 Mana' },
      { name: '不屈壁壘 (Unbroken Guard)', desc: '生命值低於 30% 時，立即獲得 200 點護盾 (每場限 1 次)' },
      { name: '影步伏擊 (Shadow Ambush)', desc: '踩在陷阱相鄰格子時，暴擊率提升 50%' },
      { name: '雷霆連鎖 (Volt Chain)', desc: '攻擊時對目標周圍 1 格造成 30% 傳導傷害' },
      { name: '靈魂汲取 (Soul Syphon)', desc: '普通攻擊與戰技傷害的 25% 轉化為自身生命' },
      { name: '鏡像神經 (Mirror Reflex)', desc: '受到魔法傷害時，20% 機率完全免疫並反彈 50 點傷害' }
    ];

    this.archetypes = [
      { name: '狂戰尊者 (Berserker)', hpMod: 1.1, atkMod: 1.25, defMod: 0.9, icon: '⚔️' },
      { name: '秘術魔導 (Elementalist)', hpMod: 0.85, atkMod: 1.35, defMod: 0.8, icon: '🔮' },
      { name: '影刃刺客 (Shadow Assassin)', hpMod: 0.9, atkMod: 1.2, defMod: 0.85, icon: '🗡️' },
      { name: '聖靈守衛 (Holy Paladin)', hpMod: 1.3, atkMod: 0.95, defMod: 1.3, icon: '🛡️' }
    ];

    this.presets = this.getPresetNFTs();
  }

  // Generate Simple Hash from string
  hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash |= 0; // Convert to 32bit integer
    }
    return Math.abs(hash);
  }

  // Extract average/dominant RGB from image via Canvas
  async extractColorAndHashFromImage(imgElement) {
    return new Promise((resolve) => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = 64;
        canvas.height = 64;
        ctx.drawImage(imgElement, 0, 0, 64, 64);

        const imgData = ctx.getImageData(0, 0, 64, 64).data;
        let r = 0, g = 0, b = 0, count = 0;
        let hashSeed = '';

        for (let i = 0; i < imgData.length; i += 16) {
          r += imgData[i];
          g += imgData[i + 1];
          b += imgData[i + 2];
          count++;
          if (i % 64 === 0) {
            hashSeed += imgData[i].toString(16);
          }
        }

        r = Math.floor(r / count);
        g = Math.floor(g / count);
        b = Math.floor(b / count);

        const hash = this.hashString(hashSeed || imgElement.src);
        resolve({ r, g, b, hash });
      } catch (e) {
        // Fallback for cross-origin or errors
        const fallbackHash = this.hashString(imgElement.src || 'default_seed');
        resolve({ r: 120, g: 100, b: 220, hash: fallbackHash });
      }
    });
  }

  // Determine element based on dominant RGB
  determineElement(r, g, b, hash) {
    if (r > g + 30 && r > b + 30) return this.elements[0]; // Fire
    if (b > r + 30 && b > g + 20) return this.elements[1]; // Water
    if (r > 150 && g > 130 && b < 100) return this.elements[2]; // Thunder/Gold
    if (g > r + 15 && g > b + 15) return this.elements[3]; // Nature
    if (r > 100 && b > 120 && g < 100) return this.elements[4]; // Void/Purple
    // Default by hash modulus
    return this.elements[hash % this.elements.length];
  }

  // Synthesize Complete Character Profile
  async synthesizeAvatar(name, imageUrl, tokenId = null) {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = imageUrl;

    await new Promise((resolve) => {
      if (img.complete) resolve();
      else {
        img.onload = resolve;
        img.onerror = resolve;
      }
    });

    const { r, g, b, hash } = await this.extractColorAndHashFromImage(img);
    const combinedHash = this.hashString((tokenId || '0') + name + hash);

    const element = this.determineElement(r, g, b, combinedHash);
    const archetype = this.archetypes[combinedHash % this.archetypes.length];
    const passive = this.passives[(combinedHash >> 3) % this.passives.length];

    // Compute Base Stats with slight deterministic variance
    const baseHp = 900 + ((combinedHash % 400));
    const baseAtk = 130 + ((combinedHash >> 2) % 70);
    const baseDef = 30 + ((combinedHash >> 4) % 30);
    const baseCrit = 10 + ((combinedHash >> 5) % 20); // 10% ~ 30%

    // Calculate Rarity (B, A, S, SS, SSS)
    const rarityScore = (combinedHash % 100);
    let rarity = 'S 級';
    let rarityColor = '#3b82f6';
    if (rarityScore > 90) { rarity = 'SSS 級 神話'; rarityColor = '#f59e0b'; }
    else if (rarityScore > 75) { rarity = 'SS 級 傳奇'; rarityColor = '#ec4899'; }
    else if (rarityScore > 50) { rarity = 'S 級 史詩'; rarityColor = '#8b5cf6'; }
    else { rarity = 'A 級 稀有'; rarityColor = '#10b981'; }

    return {
      id: 'avatar_' + combinedHash,
      name: name,
      tokenId: tokenId || ('#' + (combinedHash % 9999).toString().padStart(4, '0')),
      imageUrl: imageUrl,
      element: element,
      archetype: archetype,
      rarity: rarity,
      rarityColor: rarityColor,
      dnaHex: '0x' + combinedHash.toString(16).padStart(8, '0').toUpperCase(),
      // Final Computed In-Game Stats
      stats: {
        maxHp: Math.floor(baseHp * archetype.hpMod),
        currentHp: Math.floor(baseHp * archetype.hpMod),
        atk: Math.floor(baseAtk * archetype.atkMod),
        def: Math.floor(baseDef * archetype.defMod),
        critRate: baseCrit, // Percentage
        mana: 3,
        maxMana: 10,
        speed: 2 // Moves per turn
      },
      passive: passive,
      // Color Palette
      palette: {
        primary: element.color,
        accent: `rgb(${r},${g},${b})`
      }
    };
  }

  synthesizeAvatarSync(name, imageUrl, tokenId = null) {
    const combinedHash = this.hashString((tokenId || '0') + name);
    const element = this.elements[combinedHash % this.elements.length];
    const archetype = this.archetypes[combinedHash % this.archetypes.length];
    const passive = this.passives[(combinedHash >> 3) % this.passives.length];

    const baseHp = 900 + (combinedHash % 400);
    const baseAtk = 130 + ((combinedHash >> 2) % 70);
    const baseDef = 30 + ((combinedHash >> 4) % 30);
    const baseCrit = 10 + ((combinedHash >> 5) % 20);

    return {
      id: 'avatar_' + combinedHash,
      name: name,
      tokenId: tokenId || ('#' + (combinedHash % 9999).toString().padStart(4, '0')),
      imageUrl: imageUrl,
      element: element,
      archetype: archetype,
      rarity: 'S 級 史詩',
      rarityColor: '#8b5cf6',
      dnaHex: '0x' + combinedHash.toString(16).padStart(8, '0').toUpperCase(),
      stats: {
        maxHp: Math.floor(baseHp * archetype.hpMod),
        currentHp: Math.floor(baseHp * archetype.hpMod),
        atk: Math.floor(baseAtk * archetype.atkMod),
        def: Math.floor(baseDef * archetype.defMod),
        critRate: baseCrit,
        mana: 3,
        maxMana: 10,
        speed: 2
      },
      passive: passive,
      palette: {
        primary: element.color,
        accent: '#8b5cf6'
      }
    };
  }

  // Pre-configured NFT Presets for Instant Play
  getPresetNFTs() {
    return [
      {
        id: 'preset_bayc',
        name: '無聊猿 #8888 (Bored Ape)',
        tokenId: '#8888',
        tag: '藍籌元祖',
        // High-quality SVG/DataURI Canvas
        imageUrl: this.createSVGApe('#f59e0b', '#7c2d12', 'Laser Eyes 🔥')
      },
      {
        id: 'preset_azuki',
        name: '赤目武士 #1337 (Azuki Spirit)',
        tokenId: '#1337',
        tag: '居合刀客',
        imageUrl: this.createSVGAzuki('#ef4444', '#1e293b', 'Blood Katana 🗡️')
      },
      {
        id: 'preset_tarot',
        name: '石虎塔羅·命運之輪 (Tarot)',
        tokenId: '#0021',
        tag: '神域聖獸',
        imageUrl: this.createSVGTarot('#10b981', '#064e3b', 'Aether Wheel 🔮')
      },
      {
        id: 'preset_cybercat',
        name: '賽博霓虹貓 #404 (Cyber Kitty)',
        tokenId: '#0404',
        tag: '駭客刺客',
        imageUrl: this.createSVGCat('#a855f7', '#312e81', 'Quantum Claws ⚡')
      },
      {
        id: 'preset_wisp',
        name: '以太幽魂 (Aether Wisp)',
        tokenId: '#FREE',
        tag: '新手守護靈',
        imageUrl: this.createSVGWisp('#38bdf8', '#0f172a', 'Pure Soul 💧')
      }
    ];
  }

  // Dynamic SVG Generation for Preset Cards so they always look amazing without external network dependencies!
  createSVGApe(bgColor, furColor, accText) {
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
        <defs>
          <radialGradient id="bg" cx="50%" cy="50%" r="70%">
            <stop offset="0%" stop-color="#fbbf24"/>
            <stop offset="100%" stop-color="#b45309"/>
          </radialGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>
        <rect width="400" height="400" fill="url(#bg)"/>
        <!-- Ape Face Base -->
        <circle cx="200" cy="210" r="120" fill="#78350f" stroke="#451a03" stroke-width="8"/>
        <!-- Ears -->
        <circle cx="90" cy="200" r="40" fill="#78350f" stroke="#451a03" stroke-width="6"/>
        <circle cx="90" cy="200" r="24" fill="#fbbf24"/>
        <circle cx="310" cy="200" r="40" fill="#78350f" stroke="#451a03" stroke-width="6"/>
        <circle cx="310" cy="200" r="24" fill="#fbbf24"/>
        <!-- Mouth Muzzle -->
        <ellipse cx="200" cy="250" rx="75" ry="55" fill="#fde68a" stroke="#78350f" stroke-width="6"/>
        <path d="M 160 260 Q 200 290 240 260" stroke="#78350f" stroke-width="8" fill="none" stroke-linecap="round"/>
        <ellipse cx="185" cy="235" rx="8" ry="12" fill="#78350f"/>
        <ellipse cx="215" cy="235" rx="8" ry="12" fill="#78350f"/>
        <!-- Laser Eyes -->
        <ellipse cx="160" cy="175" rx="22" ry="16" fill="#1e1b4b"/>
        <ellipse cx="240" cy="175" rx="22" ry="16" fill="#1e1b4b"/>
        <!-- Beams -->
        <polygon points="160,175 0,220 0,160" fill="#ef4444" opacity="0.85" filter="url(#glow)"/>
        <polygon points="240,175 400,220 400,160" fill="#ef4444" opacity="0.85" filter="url(#glow)"/>
        <circle cx="160" cy="175" r="9" fill="#fef08a" filter="url(#glow)"/>
        <circle cx="240" cy="175" r="9" fill="#fef08a" filter="url(#glow)"/>
        <!-- Sailor Hat -->
        <path d="M 130 110 Q 200 70 270 110 L 250 80 Q 200 50 150 80 Z" fill="#ffffff" stroke="#1e3a8a" stroke-width="6"/>
      </svg>
    `);
  }

  createSVGAzuki(mainColor, subColor, acc) {
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
        <rect width="400" height="400" fill="#dc2626"/>
        <!-- Sun disk -->
        <circle cx="200" cy="200" r="150" fill="#ffffff" opacity="0.9"/>
        <!-- Anime Face Silhouette -->
        <path d="M 140 120 L 260 120 L 240 270 L 200 310 L 160 270 Z" fill="#fed7aa" stroke="#1c1917" stroke-width="6"/>
        <!-- Hair Spikes -->
        <path d="M 110 130 L 160 60 L 200 100 L 240 50 L 280 110 L 300 170 L 260 150 L 240 110 L 200 130 L 160 110 L 130 160 Z" fill="#09090b"/>
        <!-- Red Glowing Eyes -->
        <polygon points="170,185 190,195 165,200" fill="#ef4444"/>
        <polygon points="230,185 210,195 235,200" fill="#ef4444"/>
        <!-- Face Mask -->
        <path d="M 160 230 L 240 230 L 220 290 L 200 300 L 180 290 Z" fill="#18181b"/>
        <!-- Katana in background -->
        <line x1="60" y1="360" x2="340" y2="40" stroke="#e2e8f0" stroke-width="12" stroke-linecap="round"/>
        <line x1="60" y1="360" x2="110" y2="310" stroke="#7f1d1d" stroke-width="18"/>
      </svg>
    `);
  }

  createSVGTarot(c1, c2, acc) {
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
        <rect width="400" height="400" fill="#064e3b"/>
        <!-- Tarot Mystic Frame -->
        <rect x="25" y="25" width="350" height="350" rx="16" fill="none" stroke="#34d399" stroke-width="6" stroke-dasharray="16,8"/>
        <!-- Sacred Circles -->
        <circle cx="200" cy="200" r="110" fill="none" stroke="#fbbf24" stroke-width="4"/>
        <circle cx="200" cy="200" r="70" fill="#047857" stroke="#34d399" stroke-width="6"/>
        <!-- Leopard Cat Face -->
        <!-- Ears -->
        <polygon points="140,140 120,80 180,110" fill="#d97706" stroke="#78350f" stroke-width="4"/>
        <polygon points="260,140 280,80 220,110" fill="#d97706" stroke="#78350f" stroke-width="4"/>
        <polygon points="140,130 130,95 165,115" fill="#fef08a"/>
        <polygon points="260,130 270,95 235,115" fill="#fef08a"/>
        <!-- Head -->
        <circle cx="200" cy="180" r="60" fill="#f59e0b" stroke="#78350f" stroke-width="5"/>
        <!-- Leopard Spots -->
        <ellipse cx="170" cy="150" rx="8" ry="5" fill="#78350f"/>
        <ellipse cx="230" cy="150" rx="8" ry="5" fill="#78350f"/>
        <ellipse cx="200" cy="140" rx="6" ry="10" fill="#78350f"/>
        <!-- Eyes -->
        <ellipse cx="180" cy="180" rx="10" ry="14" fill="#10b981"/>
        <ellipse cx="220" cy="180" rx="10" ry="14" fill="#10b981"/>
        <line x1="180" y1="170" x2="180" y2="190" stroke="#064e3b" stroke-width="4"/>
        <line x1="220" y1="170" x2="220" y2="190" stroke="#064e3b" stroke-width="4"/>
        <!-- Mystic Star -->
        <path d="M 200 250 L 210 270 L 230 270 L 215 285 L 220 305 L 200 295 L 180 305 L 185 285 L 170 270 L 190 270 Z" fill="#fbbf24"/>
      </svg>
    `);
  }

  createSVGCat(c1, c2, acc) {
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
        <rect width="400" height="400" fill="#18181b"/>
        <!-- Neon Grid Background -->
        <path d="M 0 300 L 400 300 M 0 340 L 400 340 M 50 300 L 0 400 M 150 300 L 100 400 M 250 300 L 300 400 M 350 300 L 400 400" stroke="#a855f7" stroke-width="2" opacity="0.6"/>
        <!-- Cyber Visor Cat Head -->
        <circle cx="200" cy="180" r="85" fill="#3f3f46" stroke="#c084fc" stroke-width="6"/>
        <!-- Mech Ears -->
        <polygon points="135,120 100,50 170,90" fill="#6b21a8" stroke="#e879f9" stroke-width="4"/>
        <polygon points="265,120 300,50 230,90" fill="#6b21a8" stroke="#e879f9" stroke-width="4"/>
        <!-- Cyber Visor -->
        <path d="M 130 160 Q 200 145 270 160 L 260 205 Q 200 220 140 205 Z" fill="#06b6d4" stroke="#67e8f9" stroke-width="4"/>
        <!-- Visor Text / Glitch Line -->
        <line x1="145" y1="180" x2="255" y2="180" stroke="#ec4899" stroke-width="4"/>
        <!-- Antennas / Wire -->
        <path d="M 120 180 Q 90 220 110 260" stroke="#a855f7" stroke-width="4" fill="none"/>
        <circle cx="110" cy="260" r="6" fill="#f43f5e"/>
      </svg>
    `);
  }

  createSVGWisp(c1, c2, acc) {
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
        <rect width="400" height="400" fill="#0f172a"/>
        <!-- Ethereal Spirit Wisp -->
        <circle cx="200" cy="200" r="120" fill="#0284c7" opacity="0.2"/>
        <circle cx="200" cy="200" r="90" fill="#38bdf8" opacity="0.4"/>
        <circle cx="200" cy="190" r="60" fill="#e0f2fe" opacity="0.9"/>
        <!-- Sparkles -->
        <circle cx="180" cy="180" r="10" fill="#0284c7"/>
        <circle cx="220" cy="180" r="10" fill="#0284c7"/>
        <circle cx="183" cy="177" r="4" fill="#ffffff"/>
        <circle cx="223" cy="177" r="4" fill="#ffffff"/>
        <!-- Orbiting Rune -->
        <ellipse cx="200" cy="200" rx="110" ry="40" fill="none" stroke="#7dd3fc" stroke-width="3" stroke-dasharray="10,6" transform="rotate(-25 200 200)"/>
      </svg>
    `);
  }
}

const DNA = new DNAEngine();
window.DNA = DNA;
