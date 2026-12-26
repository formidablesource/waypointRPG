import * as THREE from 'three';

export type TownHouseArchetype =
  | 'COTTAGE'
  | 'GABLED_TOWNHOUSE'
  | 'MANOR_HALL'
  | 'TAVERN_INN'
  | 'SMITHY_HALL'
  | 'HARBOR_BOATHOUSE';

function addTownShadowDisc(group: THREE.Group, radius: number, shadowTex: THREE.Texture): void {
  const disc = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.62,
    }),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.02;
  group.add(disc);
}

function enableShadows(group: THREE.Group): void {
  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      if (m.material instanceof THREE.MeshBasicMaterial) return;
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
}

function makeHouseMaterials(roofColor: number) {
  return {
    plaster: new THREE.MeshStandardMaterial({ color: 0xe7dbc4, roughness: 0.9, metalness: 0.0 }),
    plasterWarm: new THREE.MeshStandardMaterial({ color: 0xd9cbb1, roughness: 0.91, metalness: 0.0 }),
    stone: new THREE.MeshStandardMaterial({ color: 0x626770, roughness: 0.92, metalness: 0.03 }),
    timber: new THREE.MeshStandardMaterial({ color: 0x563923, roughness: 0.85, metalness: 0.02 }),
    timberDark: new THREE.MeshStandardMaterial({ color: 0x3b2617, roughness: 0.87, metalness: 0.02 }),
    roof: new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.74, metalness: 0.06 }),
    slateTrim: new THREE.MeshStandardMaterial({ color: 0x343a46, roughness: 0.65, metalness: 0.14 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xd3a348, metalness: 0.82, roughness: 0.25 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x2b3038, metalness: 0.85, roughness: 0.35 }),
    windowGlow: new THREE.MeshStandardMaterial({
      color: 0xffd78a,
      emissive: 0xd98a22,
      emissiveIntensity: 0.72,
      roughness: 0.28,
    }),
    hearthFlame: new THREE.MeshStandardMaterial({
      color: 0xffae3d,
      emissive: 0xff5a1f,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    }),
    foliage: new THREE.MeshStandardMaterial({ color: 0x4b7438, roughness: 0.88 }),
  };
}

/**
 * Rich multi-part 3D house & town building generator covering 6 architectural archetypes.
 */
export function createTownHouseVariant(
  archetype: TownHouseArchetype,
  roofColor: number,
  shadowTex: THREE.Texture,
): THREE.Group {
  const g = new THREE.Group();
  const mats = makeHouseMaterials(roofColor);

  if (archetype === 'GABLED_TOWNHOUSE') {
    addTownShadowDisc(g, 4.4, shadowTex);

    const stonePlinth = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.45, 4.2), mats.stone);
    stonePlinth.position.y = 0.225;

    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.35, 3.8), mats.stone);
    lowerBody.position.y = 0.45 + 1.175;

    // Overhanging 2nd-story half-timber jetty
    const jettyFloor = new THREE.Mesh(new THREE.BoxGeometry(5.35, 0.22, 4.35), mats.timberDark);
    jettyFloor.position.y = 2.88;

    const upperBody = new THREE.Mesh(new THREE.BoxGeometry(5.25, 2.25, 4.25), mats.plaster);
    upperBody.position.y = 4.1;

    // Half-timber vertical & cross beams
    for (const bx of [-2.4, -0.8, 0.8, 2.4]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.3, 4.32), mats.timber);
      post.position.set(bx, 4.1, 0);
      g.add(post);
    }

    // Pitched hipped/gabled roof + dormer
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.55, 4), mats.roof);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.06, 1, 0.88);
    roof.position.y = 6.38;

    const dormer = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, 1.3), mats.plasterWarm);
    dormer.position.set(0, 5.65, 1.55);
    const dormerRoof = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.72, 4), mats.roof);
    dormerRoof.rotation.y = Math.PI / 4;
    dormerRoof.position.set(0, 6.42, 1.55);
    const dormerWin = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.55, 0.1), mats.windowGlow);
    dormerWin.position.set(0, 5.68, 2.2);

    // Chimney + Double door + Warm Mullioned Windows + Stoop
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.8, 6.8, 0.8), mats.stone);
    chimney.position.set(-1.75, 3.4, -1.25);

    const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.85, 0.16), mats.timberDark);
    door.position.set(0, 1.38, 1.92);
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.25, 0.7), mats.stone);
    step.position.set(0, 0.12, 2.25);

    for (const wx of [-1.45, 1.45]) {
      const lowW = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.82, 0.12), mats.windowGlow);
      lowW.position.set(wx, 1.7, 1.91);
      const upW = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.9, 0.12), mats.windowGlow);
      upW.position.set(wx, 4.15, 2.13);
      const shutterL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.92, 0.1), mats.timber);
      shutterL.position.set(wx - 0.5, 4.15, 2.14);
      g.add(lowW, upW, shutterL);
    }

    g.add(
      stonePlinth,
      lowerBody,
      jettyFloor,
      upperBody,
      roof,
      dormer,
      dormerRoof,
      dormerWin,
      chimney,
      door,
      step,
    );
    enableShadows(g);
    return g;
  }

  if (archetype === 'MANOR_HALL') {
    addTownShadowDisc(g, 5.8, shadowTex);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.65, 5.4), mats.stone);
    plinth.position.y = 0.325;

    const hallBody = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.6, 4.8), mats.plasterWarm);
    hallBody.position.y = 0.65 + 1.8;

    // Wing bay projection on front right
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.8, 5.5), mats.stone);
    wing.position.set(2.1, 0.65 + 1.9, 0.25);

    const mainRoof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.9, 4), mats.roof);
    mainRoof.rotation.y = Math.PI / 4;
    mainRoof.scale.set(1.22, 1, 0.88);
    mainRoof.position.y = 5.5;

    const wingRoof = new THREE.Mesh(new THREE.ConeGeometry(2.45, 2.2, 4), mats.roof);
    wingRoof.rotation.y = Math.PI / 4;
    wingRoof.scale.set(0.95, 1, 1.35);
    wingRoof.position.set(2.1, 5.35, 0.25);

    // Arched portico + pillars
    const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.28, 1.3), mats.timberDark);
    porchRoof.position.set(-1.3, 2.65, 2.85);
    for (const px of [-2.15, -0.45]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.1, 8), mats.timber);
      col.position.set(px, 1.65, 3.3);
      g.add(col);
    }
    const doubleDoor = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.0, 0.18), mats.timberDark);
    doubleDoor.position.set(-1.3, 1.65, 2.42);

    // Twin chimneys & golden crest
    for (const cx of [-2.9, 0.6]) {
      const chim = new THREE.Mesh(new THREE.BoxGeometry(0.75, 6.9, 0.75), mats.stone);
      chim.position.set(cx, 3.45, -1.55);
      g.add(chim);
    }
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), mats.brass);
    crest.position.set(0, 7.1, 0);

    // Glowing tall windows
    for (const [wx, wy, wz] of [
      [-2.7, 2.2, 2.42],
      [-0.1, 2.2, 2.42],
      [2.1, 2.3, 3.02],
      [2.1, 3.55, 3.02],
    ]) {
      const wMesh = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.95, 0.1), mats.windowGlow);
      wMesh.position.set(wx, wy, wz);
      g.add(wMesh);
    }

    g.add(plinth, hallBody, wing, mainRoof, wingRoof, porchRoof, doubleDoor, crest);
    enableShadows(g);
    return g;
  }

  if (archetype === 'TAVERN_INN') {
    addTownShadowDisc(g, 5.2, shadowTex);

    const base = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.3, 4.4), mats.stone);
    base.position.y = 1.15;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.15, 4.8), mats.plaster);
    upper.position.y = 3.38;
    const belt = new THREE.Mesh(new THREE.BoxGeometry(6.92, 0.24, 4.92), mats.timberDark);
    belt.position.y = 2.32;

    const roof = new THREE.Mesh(new THREE.ConeGeometry(5.1, 2.6, 4), mats.roof);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.18, 1, 0.88);
    roof.position.y = 5.65;

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.95, 6.6, 0.95), mats.stone);
    chimney.position.set(2.3, 3.3, -1.4);

    const door = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.8, 0.16), mats.timberDark);
    door.position.set(0, 0.95, 2.22);

    // Swinging iron bracket tavern sign
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.05), mats.iron);
    bracket.position.set(-1.35, 2.7, 2.75);
    const swingSign = new THREE.Group();
    swingSign.name = 'swing_sign';
    swingSign.position.set(-1.35, 2.65, 3.12);
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 0.85), mats.timber);
    board.position.y = -0.35;
    const mugEmblem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.26, 8), mats.brass);
    mugEmblem.position.set(0, -0.35, 0);
    swingSign.add(board, mugEmblem);

    // Outdoor ale barrels & bench
    for (const bx of [1.85, 2.55]) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.72, 10), mats.timber);
      barrel.position.set(bx, 0.36, 2.55);
      const hoop = new THREE.Mesh(new THREE.CylinderGeometry(0.345, 0.345, 0.08, 10), mats.iron);
      hoop.position.set(bx, 0.55, 2.55);
      g.add(barrel, hoop);
    }

    for (const wx of [-1.95, 1.95]) {
      const lw = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.75, 0.12), mats.windowGlow);
      lw.position.set(wx, 1.35, 2.22);
      const uw = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 0.12), mats.windowGlow);
      uw.position.set(wx, 3.4, 2.42);
      g.add(lw, uw);
    }

    g.add(base, upper, belt, roof, chimney, door, bracket, swingSign);
    enableShadows(g);
    return g;
  }

  if (archetype === 'SMITHY_HALL') {
    addTownShadowDisc(g, 4.6, shadowTex);

    const floorSlab = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.24, 4.4), mats.stone);
    floorSlab.position.y = 0.12;

    // Open timber pavilion posts
    for (const px of [-2.4, 2.4]) {
      for (const pz of [-1.85, 1.85]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.75, 0.24), mats.timberDark);
        post.position.set(px, 1.5, pz);
        g.add(post);
      }
    }

    // Back wall & heavy stone forge chimney
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.7, 0.35), mats.stone);
    backWall.position.set(0, 1.5, -1.9);
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.5, 5.6, 1.35), mats.stone);
    chimney.position.set(-1.35, 2.8, -1.4);
    const embers = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.45, 0.7), mats.hearthFlame);
    embers.position.set(-1.35, 1.05, -0.82);

    // Pitched slate smithy roof
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.3, 2.1, 4), mats.slateTrim);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.18, 1, 0.92);
    roof.position.y = 3.92;

    // Quenching trough & weapon display rack
    const trough = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.55, 0.68), mats.timber);
    trough.position.set(1.35, 0.42, 1.05);
    const rack = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 0.18), mats.timberDark);
    rack.position.set(1.35, 0.84, -1.45);

    g.add(floorSlab, backWall, chimney, embers, roof, trough, rack);
    enableShadows(g);
    return g;
  }

  if (archetype === 'HARBOR_BOATHOUSE') {
    addTownShadowDisc(g, 4.7, shadowTex);

    // Raised timber pier pilings
    for (const px of [-2.2, 0, 2.2]) {
      for (const pz of [-1.6, 1.6]) {
        const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.9, 8), mats.timberDark);
        pile.position.set(px, 0.35, pz);
        g.add(pile);
      }
    }
    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.22, 4.4), mats.timber);
    deck.position.y = 0.75;

    const shedBody = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.45, 3.4), mats.plasterWarm);
    shedBody.position.set(0, 2.08, -0.2);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 2.05, 4), mats.roof);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.14, 1, 0.86);
    roof.position.set(0, 4.25, -0.2);

    const cargoCrate = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.75), mats.timber);
    cargoCrate.position.set(-1.6, 1.24, 1.45);
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.55, 8), mats.timberDark);
    bollard.position.set(1.85, 1.12, 1.65);

    const door = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.75, 0.14), mats.timberDark);
    door.position.set(0, 1.72, 1.52);
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.7, 0.12), mats.windowGlow);
    win.position.set(1.35, 2.15, 1.52);

    // Moored wooden skiff at front
    const skiff = new THREE.Group();
    skiff.position.set(0.35, 0.22, 2.85);
    skiff.rotation.y = 0.18;
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.28, 2.3, 6), mats.timber);
    hull.rotation.z = Math.PI / 2;
    hull.scale.set(0.65, 1, 1.25);
    const prow = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.65, 5), mats.timberDark);
    prow.rotation.z = -Math.PI / 2;
    prow.position.x = 1.4;
    skiff.add(hull, prow);

    g.add(deck, shedBody, roof, cargoCrate, bollard, door, win, skiff);
    enableShadows(g);
    return g;
  }

  // Default upgraded COTTAGE with stone plinth, timber framing, stoop, chimney, flower box
  addTownShadowDisc(g, 3.9, shadowTex);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.42, 3.9), mats.stone);
  plinth.position.y = 0.21;
  const body = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.85, 3.6), mats.plaster);
  body.position.y = 0.42 + 1.425;
  const beam = new THREE.Mesh(new THREE.BoxGeometry(4.96, 0.22, 3.76), mats.timberDark);
  beam.position.y = 3.18;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.85, 2.35, 4), mats.roof);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.12, 1, 0.88);
  roof.position.y = 4.42;
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.7, 5.1, 0.7), mats.stone);
  chimney.position.set(-1.55, 2.55, -1.05);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.68, 0.14), mats.timberDark);
  door.position.set(0, 1.26, 1.82);
  const stoop = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.22, 0.58), mats.stone);
  stoop.position.set(0, 0.11, 2.1);

  for (const wx of [-1.35, 1.35]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.12), mats.windowGlow);
    win.position.set(wx, 1.98, 1.81);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.22, 0.24), mats.timber);
    box.position.set(wx, 1.46, 1.92);
    const greens = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.18, 0.18), mats.foliage);
    greens.position.set(wx, 1.6, 1.92);
    g.add(win, box, greens);
  }

  g.add(plinth, body, beam, roof, chimney, door, stoop);
  enableShadows(g);
  return g;
}

/**
 * Central stone well with timber A-frame roof canopy and windlass bucket.
 */
export function createTownWell(shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addTownShadowDisc(g, 1.75, shadowTex);
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6f7580, roughness: 0.9 });
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x5c3e26, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x7b472b, roughness: 0.76 });
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x2a769a, roughness: 0.18, metalness: 0.25 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.48, 0.24, 14), stoneMat);
  base.position.y = 0.12;
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.1, 0.82, 14, 1, true), stoneMat);
  wall.position.y = 0.62;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.12, 8, 16), stoneMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.04;
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.95, 14), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.72;

  for (const px of [-0.92, 0.92]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.75, 0.14), timberMat);
    post.position.set(px, 1.75, 0);
    g.add(post);
  }
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.9, 8), timberMat);
  axle.rotation.z = Math.PI / 2;
  axle.position.y = 2.05;
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.55, 1.05, 4), roofMat);
  canopy.rotation.y = Math.PI / 4;
  canopy.position.y = 2.95;

  g.add(base, wall, rim, water, axle, canopy);
  enableShadows(g);
  return g;
}

/**
 * Timber & stone windmill landmark with rotating sails ('windmill_sails').
 */
export function createWindmillTower(roofColor: number, shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addTownShadowDisc(g, 3.3, shadowTex);
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x706c64, roughness: 0.9 });
  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xe2d5be, roughness: 0.88 });
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x563923, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.75 });
  const clothMat = new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.9, side: THREE.DoubleSide });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.45, 2.1, 8), stoneMat);
  plinth.position.y = 1.05;
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 2.12, 4.4, 8), plasterMat);
  tower.position.y = 4.3;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(1.75, 1.85, 8), roofMat);
  cap.position.y = 7.35;
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.65, 0.25), timberMat);
  door.position.set(0, 0.9, 2.25);

  const hub = new THREE.Group();
  hub.name = 'windmill_sails';
  hub.position.set(0, 5.7, 1.72);
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.65, 8), timberMat);
  axle.rotation.x = Math.PI / 2;
  hub.add(axle);

  for (let i = 0; i < 4; i++) {
    const bladeWrap = new THREE.Group();
    bladeWrap.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.2, 0.12), timberMat);
    spar.position.y = 1.6;
    const sail = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.45, 0.04), clothMat);
    sail.position.set(0.38, 1.85, 0.05);
    bladeWrap.add(spar, sail);
    hub.add(bladeWrap);
  }

  g.add(plinth, tower, cap, door, hub);
  enableShadows(g);
  return g;
}

/**
 * Coastal harbor lighthouse beacon tower.
 */
export function createLighthouseTower(shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addTownShadowDisc(g, 2.6, shadowTex);
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6b717c, roughness: 0.9 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xeae4d6, roughness: 0.85 });
  const crimsonBand = new THREE.MeshStandardMaterial({ color: 0x8e332c, roughness: 0.78 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x262b33, metalness: 0.8, roughness: 0.35 });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xfff0aa,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.8,
    roughness: 0.15,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.1, 1.8, 10), stoneMat);
  base.position.y = 0.9;
  const shaft1 = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.72, 2.2, 10), whiteMat);
  shaft1.position.y = 2.9;
  const shaftBand = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.44, 1.4, 10), crimsonBand);
  shaftBand.position.y = 4.7;
  const shaft2 = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.29, 1.7, 10), whiteMat);
  shaft2.position.y = 6.25;
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.25, 0.25, 12), ironMat);
  deck.position.y = 7.22;
  const lanternCore = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 1.0, 10), beaconMat);
  lanternCore.name = 'beacon_core';
  lanternCore.position.y = 7.82;
  const dome = new THREE.Mesh(new THREE.ConeGeometry(1.05, 0.9, 10), ironMat);
  dome.position.y = 8.75;

  g.add(base, shaft1, shaftBand, shaft2, deck, lanternCore, dome);
  enableShadows(g);
  return g;
}

/**
 * Corner citadel stone watchtower with crenellations & town banner.
 */
export function createTownWatchtower(roofColor: number, shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addTownShadowDisc(g, 2.3, shadowTex);
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x676c76, roughness: 0.92 });
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x563923, roughness: 0.85 });
  const bannerMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.8, side: THREE.DoubleSide });

  const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 4.6, 2.6), stoneMat);
  base.position.y = 2.3;
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.55, 3.05), stoneMat);
  parapet.position.y = 4.85;
  for (const cx of [-1.2, 1.2]) {
    for (const cz of [-1.2, 1.2]) {
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.55), stoneMat);
      merlon.position.set(cx, 5.35, cz);
      g.add(merlon);
    }
  }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.2, 6), timberMat);
  pole.position.set(0, 6.2, 0);
  const pennant = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.55, 1.15), bannerMat);
  pennant.position.set(0, 6.95, 0.6);

  g.add(base, parapet, pole, pennant);
  enableShadows(g);
  return g;
}

/**
 * Town plaza wooden noticeboard with pinned parchment decrees.
 */
export function createTownNoticeboard(shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addTownShadowDisc(g, 1.15, shadowTex);
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x583a24, roughness: 0.85 });
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xf2e6cc, roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x71472c, roughness: 0.78 });

  for (const px of [-0.68, 0.68]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.05, 0.14), timberMat);
    post.position.set(px, 1.02, 0);
    g.add(post);
  }
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.98, 0.12), timberMat);
  board.position.set(0, 1.38, 0);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.18, 0.58), roofMat);
  cap.position.set(0, 2.08, 0);

  for (const [nx, ny] of [
    [-0.36, 1.5],
    [0.04, 1.44],
    [0.38, 1.52],
    [-0.18, 1.18],
  ]) {
    const note = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.04), paperMat);
    note.position.set(nx, ny, 0.07);
    note.rotation.z = (nx * 0.14);
    g.add(note);
  }

  g.add(board, cap);
  enableShadows(g);
  return g;
}
