import * as THREE from 'three';

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, anisotropy);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export type PixelSpellKind = 'FIRE' | 'ARCANE' | 'NECRO' | 'HOLY' | 'HEAL' | 'POISON';

function makePixelSpellTexture(kind: PixelSpellKind): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(24);
  ctx.clearRect(0, 0, 24, 24);
  const px = (x: number, y: number, color: string, w = 1, h = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };

  const palettes: Record<PixelSpellKind, [string, string, string]> = {
    FIRE: ['#ff5722', '#ffb300', '#fff8d6'],
    ARCANE: ['#6366f1', '#38bdf8', '#e0f2fe'],
    NECRO: ['#6b21a8', '#c084fc', '#f5d0fe'],
    HOLY: ['#d97706', '#fde047', '#ffffff'],
    HEAL: ['#10b981', '#6ee7b7', '#ecfdf5'],
    POISON: ['#15803d', '#84cc16', '#ecfccb'],
  };
  const [outer, mid, core] = palettes[kind];

  // Outer pixel burst diamond / rune ring
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r = i % 2 === 0 ? 9 : 7;
    px(Math.round(11.5 + Math.cos(a) * r), Math.round(11.5 + Math.sin(a) * r), outer);
  }
  // Cardinal flare arms
  px(11, 1, outer, 2, 3);
  px(11, 20, outer, 2, 3);
  px(1, 11, outer, 3, 2);
  px(20, 11, outer, 3, 2);

  // Mid pixel cluster
  for (let y = 7; y <= 16; y++) {
    for (let x = 7; x <= 16; x++) {
      const dist = Math.abs(x - 11.5) + Math.abs(y - 11.5);
      if (dist <= 5.5) px(x, y, mid);
    }
  }
  // Bright pixel core
  px(10, 9, core, 4, 6);
  px(9, 10, core, 6, 4);
  if (kind === 'HEAL' || kind === 'HOLY') {
    // Pixel plus/ankh accent
    px(11, 5, '#ffffff', 2, 14);
    px(5, 11, '#ffffff', 14, 2);
  } else if (kind === 'NECRO') {
    // Skull eyes accent inside core
    px(10, 11, '#2e1065', 1, 2);
    px(13, 11, '#2e1065', 1, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeWeaponTrailTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128);
  ctx.clearRect(0, 0, 128, 128);
  const grad = ctx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
  grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.35)');
  grad.addColorStop(0.82, 'rgba(255, 255, 255, 0.92)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0.15)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 20, 128, 88);
  // Crisp bright leading edge
  const edge = ctx.createLinearGradient(0, 0, 128, 0);
  edge.addColorStop(0, 'rgba(255, 240, 200, 0)');
  edge.addColorStop(0.75, 'rgba(255, 245, 215, 0.95)');
  edge.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, 128, 20);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface ProceduralTextureSet {
  grass: THREE.CanvasTexture;
  cobble: THREE.CanvasTexture;
  dungeonFloor: THREE.CanvasTexture;
  dungeonWall: THREE.CanvasTexture;
  water: THREE.CanvasTexture;
  wood: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  spellSprites: Record<PixelSpellKind, THREE.CanvasTexture>;
  weaponTrail: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(anisotropy: number): ProceduralTextureSet {
  // 1. Painterly sunlit meadow grass
  const [gc, gctx] = makeCanvas(256);
  gctx.fillStyle = '#5c7c47';
  gctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const x = (i * 73) % 256;
    const y = (i * 139 + (i >> 3) * 19) % 256;
    const w = 4 + (i % 8);
    const h = 4 + ((i * 3) % 7);
    gctx.fillStyle =
      i % 4 === 0
        ? 'rgba(128, 158, 86, 0.34)'
        : i % 3 === 0
          ? 'rgba(72, 102, 54, 0.35)'
          : 'rgba(164, 178, 104, 0.2)';
    gctx.fillRect(x, y, w, h);
  }
  const grass = finalizeTexture(gc, anisotropy, 10, 10, true);

  // 2. Sunlit Britain cobblestone plaza
  const [cc, cctx] = makeCanvas(256);
  cctx.fillStyle = '#756857';
  cctx.fillRect(0, 0, 256, 256);
  const rows = 8;
  const cols = 4;
  const rh = 256 / rows;
  const cw = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw / 2);
    for (let c = -1; c <= cols; c++) {
      const shade = 158 + ((r * 23 + c * 41) % 34);
      const warm = 12 + ((r * 7 + c * 13) % 14);
      cctx.fillStyle = `rgb(${shade + warm}, ${shade + 4}, ${shade - 12})`;
      const x = c * cw + offset + 3;
      const y = r * rh + 3;
      cctx.beginPath();
      cctx.roundRect(x, y, cw - 6, rh - 6, 5);
      cctx.fill();
      cctx.strokeStyle = 'rgba(74, 62, 48, 0.45)';
      cctx.lineWidth = 2;
      cctx.stroke();
    }
  }
  const cobble = finalizeTexture(cc, anisotropy, 4, 4, true);

  // 3. Dungeon limestone flagstones
  const [dc, dctx] = makeCanvas(256);
  dctx.fillStyle = '#1f2330';
  dctx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 4; r++) {
    const off = (r % 2) * 32;
    for (let c = -1; c < 5; c++) {
      const v = 50 + ((r * 19 + c * 31) % 24);
      dctx.fillStyle = `rgb(${v}, ${v + 4}, ${v + 14})`;
      dctx.beginPath();
      dctx.roundRect(c * 64 + off + 3, r * 64 + 3, 58, 58, 4);
      dctx.fill();
      dctx.strokeStyle = 'rgba(12, 14, 22, 0.7)';
      dctx.lineWidth = 3;
      dctx.stroke();
    }
  }
  const dungeonFloor = finalizeTexture(dc, anisotropy, 6, 6, true);

  // 4. Dungeon stone masonry wall
  const [wc, wctx] = makeCanvas(256);
  wctx.fillStyle = '#252a38';
  wctx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) {
    const off = (r % 2) * 32;
    for (let c = -1; c < 5; c++) {
      const v = 58 + ((r * 17 + c * 29) % 26);
      wctx.fillStyle = `rgb(${v + 4}, ${v + 2}, ${v + 10})`;
      wctx.fillRect(c * 64 + off + 2, r * 32 + 2, 60, 28);
    }
  }
  const dungeonWall = finalizeTexture(wc, anisotropy, 2, 1, true);

  // 5. Coastal water texture
  const [aqc, aqctx] = makeCanvas(256);
  aqctx.fillStyle = '#2c6f91';
  aqctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) {
    const y = (i * 19) % 256;
    const x = (i * 53) % 256;
    aqctx.fillStyle = 'rgba(170, 224, 245, 0.16)';
    aqctx.beginPath();
    aqctx.ellipse(x, y, 36, 5, 0, 0, Math.PI * 2);
    aqctx.fill();
  }
  const water = finalizeTexture(aqc, anisotropy, 2, 2, true);

  // 6. Timber wood grain
  const [wdc, wdctx] = makeCanvas(128);
  wdctx.fillStyle = '#735035';
  wdctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 16) {
    wdctx.fillStyle = y % 32 === 0 ? 'rgba(92, 60, 36, 0.35)' : 'rgba(136, 98, 66, 0.25)';
    wdctx.fillRect(0, y, 128, 14);
    wdctx.fillStyle = 'rgba(42, 28, 18, 0.5)';
    wdctx.fillRect(0, y + 14, 128, 2);
  }
  const wood = finalizeTexture(wdc, anisotropy, 2, 2, true);

  // 7. Soft radial contact shadow
  const [sc, sctx] = makeCanvas(128);
  const grad = sctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.5)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(sc);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  contactShadow.needsUpdate = true;

  // 8. Pixel-art Spell Sprites & Weapon Trail
  const spellSprites: Record<PixelSpellKind, THREE.CanvasTexture> = {
    FIRE: makePixelSpellTexture('FIRE'),
    ARCANE: makePixelSpellTexture('ARCANE'),
    NECRO: makePixelSpellTexture('NECRO'),
    HOLY: makePixelSpellTexture('HOLY'),
    HEAL: makePixelSpellTexture('HEAL'),
    POISON: makePixelSpellTexture('POISON'),
  };
  const weaponTrail = makeWeaponTrailTexture();

  return {
    grass,
    cobble,
    dungeonFloor,
    dungeonWall,
    water,
    wood,
    contactShadow,
    spellSprites,
    weaponTrail,
    dispose: () => {
      grass.dispose();
      cobble.dispose();
      dungeonFloor.dispose();
      dungeonWall.dispose();
      water.dispose();
      wood.dispose();
      contactShadow.dispose();
      Object.values(spellSprites).forEach((t) => t.dispose());
      weaponTrail.dispose();
    },
  };
}

