import * as THREE from 'three';
import type { HeroHairStyle } from '../shared/protocol';
import type {
  HeroBackStyle,
  HeroBeardStyle,
  HeroBuildStyle,
  HeroHeadwearStyle,
  HomesteadHouseStyle,
} from '../shared/assetPlaces';

export interface HeroModelRefs {
  root: THREE.Group;
  body: THREE.Group;
  headGroup: THREE.Group;
  rightArm: THREE.Group;
  leftArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  cloak: THREE.Mesh;
  armorParts: THREE.MeshStandardMaterial[];
  tunicMat: THREE.MeshStandardMaterial;
  steelMat: THREE.MeshStandardMaterial;
  cloakMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshStandardMaterial;
  hairMat: THREE.MeshStandardMaterial;
  hairGroups: Record<Exclude<HeroHairStyle, 'BALD'>, THREE.Group>;
  beardGroups: Record<Exclude<HeroBeardStyle, 'NONE'>, THREE.Group>;
  headwearGroups: Record<'HELM' | 'HOOD' | 'CROWN' | 'WIZARD_HAT' | 'CIRCLET', THREE.Group>;
  backGroups: Record<'CAPE' | 'TRAVELER_PACK' | 'QUIVER' | 'MANTLE', THREE.Object3D>;
  swordBlade: THREE.MeshStandardMaterial;
  weaponSword: THREE.Group;
  weaponClaymore: THREE.Group;
  weaponDagger: THREE.Group;
  weaponBow: THREE.Group;
  weaponStaff: THREE.Group;
  shieldGroup: THREE.Group;
  helmGroup: THREE.Group;
  robeSkirt: THREE.Mesh;
  pauldronsGroup: THREE.Group;
  ghostMats: THREE.MeshStandardMaterial[];
  ring: THREE.Mesh;
}

export interface CreatureModelRefs {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  legs: THREE.Group[];
  tail?: THREE.Mesh;
}

export type TownNpcRole =
  | 'SMITH'
  | 'MERCHANT'
  | 'ALCHEMIST'
  | 'COOK'
  | 'GUARD'
  | 'BANKER'
  | 'QUESTMASTER'
  | 'PRIEST';

export interface TownNpcModelRefs {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  rightArm: THREE.Group;
  leftArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  role: TownNpcRole;
}

export interface EnemyModelRefs {
  root: THREE.Group;
  body: THREE.Group;
  head?: THREE.Object3D;
  leftArm?: THREE.Object3D;
  rightArm?: THREE.Object3D;
  leftLeg?: THREE.Object3D;
  rightLeg?: THREE.Object3D;
  legs?: THREE.Object3D[];
  wingL?: THREE.Object3D;
  wingR?: THREE.Object3D;
  orb?: THREE.Object3D;
  hitMats: THREE.MeshStandardMaterial[];
  telegraph: THREE.Mesh;
}

function addShadowDisc(group: THREE.Group, radius: number, shadowTex: THREE.Texture): void {
  const disc = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    }),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.025;
  group.add(disc);
}

function enableShadows(group: THREE.Group): void {
  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      if (mesh.material instanceof THREE.MeshBasicMaterial) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
}

export function createAdventurerModel(
  cloakColor: string,
  shadowTex: THREE.Texture,
  isSelf = false,
): HeroModelRefs {
  const root = new THREE.Group();
  addShadowDisc(root, 0.85, shadowTex);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.82, 32),
    new THREE.MeshBasicMaterial({
      color: isSelf ? 0xf2c86b : 0x60a5fa,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: isSelf ? 0.55 : 0.45,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  root.add(ring);

  const body = new THREE.Group();
  root.add(body);

  const steelMat = new THREE.MeshStandardMaterial({ color: 0xb6beca, metalness: 0.82, roughness: 0.28 });
  const tunicMat = new THREE.MeshStandardMaterial({ color: 0x3b4963, metalness: 0.1, roughness: 0.78 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x5c3e26, metalness: 0.05, roughness: 0.85 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7a5130, metalness: 0.02, roughness: 0.88 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe3b996, metalness: 0.0, roughness: 0.72 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x3b2618, metalness: 0.05, roughness: 0.85 });
  const cloakMat = new THREE.MeshStandardMaterial({ color: cloakColor, metalness: 0.08, roughness: 0.82, side: THREE.DoubleSide });
  const swordMat = new THREE.MeshStandardMaterial({ color: 0xd9e1ec, metalness: 0.92, roughness: 0.18 });
  const staffOrbMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.1, roughness: 0.15 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc99c47, metalness: 0.85, roughness: 0.26 });

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.17, 0.46, 0);
  const leftBoot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.46, 0.28), leatherMat);
  leftBoot.position.set(0, -0.23, 0.02);
  leftLeg.add(leftBoot);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.17, 0.46, 0);
  const rightBoot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.46, 0.28), leatherMat);
  rightBoot.position.set(0, -0.23, 0.02);
  rightLeg.add(rightBoot);
  body.add(leftLeg, rightLeg);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.72, 10), tunicMat);
  torso.position.y = 0.84;
  body.add(torso);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.12, 10), leatherMat);
  belt.position.y = 0.54;
  body.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.06), brassMat);
  buckle.position.set(0, 0.54, 0.28);
  body.add(buckle);

  const robeSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.43, 0.56, 12), tunicMat);
  robeSkirt.position.y = 0.34;
  robeSkirt.visible = false;
  body.add(robeSkirt);

  const pauldronsGroup = new THREE.Group();
  const leftPauldron = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), steelMat);
  leftPauldron.position.set(-0.36, 1.12, 0);
  const rightPauldron = leftPauldron.clone();
  rightPauldron.position.x = 0.36;
  pauldronsGroup.add(leftPauldron, rightPauldron);
  body.add(pauldronsGroup);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.24, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), skinMat);
  head.position.y = 0.2;
  headGroup.add(head);

  const helmGroup = new THREE.Group();
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.265, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), steelMat);
  helm.position.y = 0.24;
  const crest = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.36), brassMat);
  crest.position.set(0, 0.48, -0.02);
  helmGroup.add(helm, crest);
  headGroup.add(helmGroup);

  // Hair styles on headGroup
  const hairShort = new THREE.Group();
  const shortCap = new THREE.Mesh(new THREE.SphereGeometry(0.252, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
  shortCap.position.y = 0.22;
  shortCap.rotation.x = -0.15;
  const shortBangs = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.1), hairMat);
  shortBangs.position.set(0, 0.36, 0.18);
  const shortBack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.12), hairMat);
  shortBack.position.set(0, 0.18, -0.18);
  hairShort.add(shortCap, shortBangs, shortBack);
  headGroup.add(hairShort);

  const hairLong = new THREE.Group();
  const longCap = new THREE.Mesh(new THREE.SphereGeometry(0.255, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  longCap.position.y = 0.22;
  const longBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.16), hairMat);
  longBack.position.set(0, 0.02, -0.18);
  const longSideL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.36, 0.16), hairMat);
  longSideL.position.set(-0.21, 0.06, 0.02);
  const longSideR = longSideL.clone();
  longSideR.position.x = 0.21;
  hairLong.add(longCap, longBack, longSideL, longSideR);
  hairLong.visible = false;
  headGroup.add(hairLong);

  const hairPonytail = new THREE.Group();
  const ponyCap = new THREE.Mesh(new THREE.SphereGeometry(0.252, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.54), hairMat);
  ponyCap.position.y = 0.22;
  ponyCap.rotation.x = -0.12;
  const ponyBand = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.06, 8), brassMat);
  ponyBand.rotation.x = Math.PI / 2;
  ponyBand.position.set(0, 0.26, -0.25);
  const ponyTail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 8), hairMat);
  ponyTail.rotation.x = Math.PI * 0.85;
  ponyTail.position.set(0, 0.1, -0.34);
  hairPonytail.add(ponyCap, ponyBand, ponyTail);
  hairPonytail.visible = false;
  headGroup.add(hairPonytail);

  const hairTopknot = new THREE.Group();
  const knotBase = new THREE.Mesh(new THREE.SphereGeometry(0.246, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.36), hairMat);
  knotBase.position.y = 0.23;
  const knotBand = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.075, 0.06, 8), brassMat);
  knotBand.position.set(0, 0.46, -0.02);
  const knotBun = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), hairMat);
  knotBun.position.set(0, 0.53, -0.02);
  hairTopknot.add(knotBase, knotBand, knotBun);
  hairTopknot.visible = false;
  headGroup.add(hairTopknot);

  const hairGroups: Record<Exclude<HeroHairStyle, 'BALD'>, THREE.Group> = {
    SHORT: hairShort,
    LONG: hairLong,
    PONYTAIL: hairPonytail,
    TOPKNOT: hairTopknot,
  };

  // Beard styles
  const beardStubble = new THREE.Group();
  const stubJaw = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.11, 10, 1, false, -Math.PI * 0.45, Math.PI * 0.9), hairMat);
  stubJaw.position.set(0, 0.08, 0.08);
  beardStubble.add(stubJaw);
  beardStubble.visible = false;
  headGroup.add(beardStubble);

  const beardGoatee = new THREE.Group();
  const goateeChin = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 6), hairMat);
  goateeChin.rotation.x = Math.PI;
  goateeChin.position.set(0, -0.02, 0.21);
  const stache = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.04), hairMat);
  stache.position.set(0, 0.11, 0.24);
  beardGoatee.add(goateeChin, stache);
  beardGoatee.visible = false;
  headGroup.add(beardGoatee);

  const beardFull = new THREE.Group();
  const fullCheeks = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.22), hairMat);
  fullCheeks.position.set(0, 0.08, 0.11);
  const fullDrop = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 7), hairMat);
  fullDrop.rotation.x = Math.PI;
  fullDrop.position.set(0, -0.06, 0.18);
  beardFull.add(fullCheeks, fullDrop);
  beardFull.visible = false;
  headGroup.add(beardFull);

  const beardGroups: Record<Exclude<HeroBeardStyle, 'NONE'>, THREE.Group> = {
    STUBBLE: beardStubble,
    GOATEE: beardGoatee,
    FULL_BEARD: beardFull,
  };

  // Extra Headwear styles
  const hoodGroup = new THREE.Group();
  const hoodCap = new THREE.Mesh(new THREE.SphereGeometry(0.275, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.68), cloakMat);
  hoodCap.position.set(0, 0.22, -0.02);
  hoodCap.rotation.x = -0.18;
  const hoodTip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 7), cloakMat);
  hoodTip.rotation.x = -Math.PI * 0.55;
  hoodTip.position.set(0, 0.26, -0.28);
  hoodGroup.add(hoodCap, hoodTip);
  hoodGroup.visible = false;
  headGroup.add(hoodGroup);

  const crownGroup = new THREE.Group();
  const crownRing = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.22, 0.09, 12, 1, true), brassMat);
  crownRing.position.y = 0.42;
  crownGroup.add(crownRing);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.11, 5), brassMat);
    spike.position.set(Math.cos(a) * 0.22, 0.5, Math.sin(a) * 0.22);
    crownGroup.add(spike);
  }
  crownGroup.visible = false;
  headGroup.add(crownGroup);

  const wizardHatGroup = new THREE.Group();
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.04, 16), cloakMat);
  hatBrim.position.y = 0.39;
  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.64, 10), cloakMat);
  hatCone.position.set(0, 0.68, -0.03);
  hatCone.rotation.x = -0.12;
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.235, 0.07, 10), brassMat);
  hatBand.position.y = 0.44;
  wizardHatGroup.add(hatBrim, hatCone, hatBand);
  wizardHatGroup.visible = false;
  headGroup.add(wizardHatGroup);

  const circletGroup = new THREE.Group();
  const circletBand = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.022, 6, 18), brassMat);
  circletBand.rotation.x = Math.PI / 2;
  circletBand.position.y = 0.37;
  const circletGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), staffOrbMat);
  circletGem.position.set(0, 0.37, 0.24);
  circletGroup.add(circletBand, circletGem);
  circletGroup.visible = false;
  headGroup.add(circletGroup);

  const headwearGroups: Record<'HELM' | 'HOOD' | 'CROWN' | 'WIZARD_HAT' | 'CIRCLET', THREE.Group> = {
    HELM: helmGroup,
    HOOD: hoodGroup,
    CROWN: crownGroup,
    WIZARD_HAT: wizardHatGroup,
    CIRCLET: circletGroup,
  };

  body.add(headGroup);

  const cloak = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.92, 0.06), cloakMat);
  cloak.position.set(0, 0.78, -0.28);
  cloak.rotation.x = 0.16;
  body.add(cloak);

  // Back Gear Variants
  const travelerPack = new THREE.Group();
  const packBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.26), leatherMat);
  packBody.position.set(0, 0.88, -0.36);
  const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.54, 8), cloakMat);
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, 1.2, -0.36);
  const packBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.05), brassMat);
  packBuckle.position.set(0, 0.92, -0.49);
  travelerPack.add(packBody, bedroll, packBuckle);
  travelerPack.visible = false;
  body.add(travelerPack);

  const quiverGroup = new THREE.Group();
  const quiverTube = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.66, 8), leatherMat);
  quiverTube.position.set(-0.14, 0.95, -0.31);
  quiverTube.rotation.z = -0.32;
  for (let i = 0; i < 3; i++) {
    const fletch = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 4), brassMat);
    fletch.position.set(-0.22 + i * 0.05, 1.32, -0.31 + (i - 1) * 0.03);
    quiverGroup.add(fletch);
  }
  quiverGroup.add(quiverTube);
  quiverGroup.visible = false;
  body.add(quiverGroup);

  const mantleGroup = new THREE.Group();
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.085, 7, 14, Math.PI * 1.45), cloakMat);
  collar.rotation.x = Math.PI / 2;
  collar.rotation.z = Math.PI * 0.78;
  collar.position.set(0, 1.18, -0.02);
  const longCape = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.04, 0.07), cloakMat);
  longCape.position.set(0, 0.72, -0.3);
  longCape.rotation.x = 0.18;
  mantleGroup.add(collar, longCape);
  mantleGroup.visible = false;
  body.add(mantleGroup);

  const backGroups: Record<'CAPE' | 'TRAVELER_PACK' | 'QUIVER' | 'MANTLE', THREE.Object3D> = {
    CAPE: cloak,
    TRAVELER_PACK: travelerPack,
    QUIVER: quiverGroup,
    MANTLE: mantleGroup,
  };

  const rightArm = new THREE.Group();
  rightArm.position.set(0.4, 1.1, 0);
  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.45, 8), leatherMat);
  rUpper.position.y = -0.2;
  rightArm.add(rUpper);

  // Sword
  const weaponSword = new THREE.Group();
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 6), leatherMat);
  hilt.rotation.x = Math.PI / 2;
  hilt.position.set(0, -0.36, 0.16);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.06), brassMat);
  guard.position.set(0, -0.36, 0.28);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.98), swordMat);
  blade.position.set(0, -0.36, 0.78);
  weaponSword.add(hilt, guard, blade);
  rightArm.add(weaponSword);

  // Claymore (greatsword)
  const weaponClaymore = new THREE.Group();
  const cHilt = hilt.clone();
  const cGuard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.08), brassMat);
  cGuard.position.set(0, -0.36, 0.28);
  const cBlade = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 1.48), swordMat);
  cBlade.position.set(0, -0.36, 1.02);
  weaponClaymore.add(cHilt, cGuard, cBlade);
  weaponClaymore.visible = false;
  rightArm.add(weaponClaymore);

  // Dagger / Kryss
  const weaponDagger = new THREE.Group();
  const dHilt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.16, 6), leatherMat);
  dHilt.rotation.x = Math.PI / 2;
  dHilt.position.set(0, -0.36, 0.14);
  const dGuard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.045), brassMat);
  dGuard.position.set(0, -0.36, 0.22);
  const dBlade = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.06, 0.42), swordMat);
  dBlade.position.set(0, -0.36, 0.44);
  const dTip = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.14, 4), swordMat);
  dTip.rotation.x = Math.PI / 2;
  dTip.position.set(0, -0.36, 0.71);
  weaponDagger.add(dHilt, dGuard, dBlade, dTip);
  weaponDagger.visible = false;
  rightArm.add(weaponDagger);

  // Bow
  const weaponBow = new THREE.Group();
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.035, 6, 16, Math.PI), woodMat);
  arc.position.set(0, -0.2, 0.22);
  arc.rotation.y = Math.PI / 2;
  const bowString = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.92, 4), swordMat);
  bowString.position.set(0, -0.2, 0.22);
  weaponBow.add(arc, bowString);
  weaponBow.visible = false;
  rightArm.add(weaponBow);

  // Staff
  const weaponStaff = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.55, 6), woodMat);
  pole.position.set(0, -0.05, 0.24);
  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), staffOrbMat);
  orb.position.set(0, 0.78, 0.24);
  weaponStaff.add(pole, orb);
  weaponStaff.visible = false;
  rightArm.add(weaponStaff);

  body.add(rightArm);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.4, 1.1, 0);
  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.45, 8), leatherMat);
  lUpper.position.y = -0.2;
  leftArm.add(lUpper);

  const shieldGroup = new THREE.Group();
  const shieldRim = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.62, 0.08), steelMat);
  shieldRim.position.set(-0.1, -0.28, 0.18);
  const shieldCore = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.54, 0.09), leatherMat);
  shieldCore.position.set(-0.1, -0.28, 0.19);
  const shieldEmblem = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.1), brassMat);
  shieldEmblem.position.set(-0.1, -0.26, 0.2);
  shieldGroup.add(shieldRim, shieldCore, shieldEmblem);
  leftArm.add(shieldGroup);
  body.add(leftArm);

  enableShadows(root);

  return {
    root,
    body,
    headGroup,
    rightArm,
    leftArm,
    leftLeg,
    rightLeg,
    cloak,
    armorParts: [tunicMat, steelMat],
    tunicMat,
    steelMat,
    cloakMat,
    skinMat,
    hairMat,
    hairGroups,
    beardGroups,
    headwearGroups,
    backGroups,
    swordBlade: swordMat,
    weaponSword,
    weaponClaymore,
    weaponDagger,
    weaponBow,
    weaponStaff,
    shieldGroup,
    helmGroup,
    robeSkirt,
    pauldronsGroup,
    ghostMats: [steelMat, tunicMat, leatherMat, woodMat, skinMat, hairMat, cloakMat, swordMat, brassMat, staffOrbMat],
    ring,
  };
}

export function createTownNpcModel(role: TownNpcRole, shadowTex: THREE.Texture): TownNpcModelRefs {
  const root = new THREE.Group();
  addShadowDisc(root, 0.72, shadowTex);

  const body = new THREE.Group();
  root.add(body);

  const palette: Record<TownNpcRole, { tunic: number; trim: number; hat?: number }> = {
    SMITH: { tunic: 0x5c3624, trim: 0x8f9aa8 },
    MERCHANT: { tunic: 0x2c5c82, trim: 0xdab266, hat: 0x234461 },
    ALCHEMIST: { tunic: 0x4b336e, trim: 0x38bdf8, hat: 0x392556 },
    COOK: { tunic: 0xb8ad98, trim: 0x8c5c32, hat: 0xe6dfd0 },
    GUARD: { tunic: 0x3c4b66, trim: 0xc2c9d4, hat: 0xb6beca },
    BANKER: { tunic: 0x2e4d3b, trim: 0xe0ba68, hat: 0x1e3327 },
    QUESTMASTER: { tunic: 0x7a2e2e, trim: 0xf2c86b, hat: 0x521d1d },
    PRIEST: { tunic: 0xded9cf, trim: 0x38bdf8, hat: 0xcfc8b8 },
  };
  const cfg = palette[role];
  const tunicMat = new THREE.MeshStandardMaterial({ color: cfg.tunic, roughness: 0.78, metalness: role === 'GUARD' ? 0.35 : 0.08 });
  const trimMat = new THREE.MeshStandardMaterial({ color: cfg.trim, roughness: 0.4, metalness: 0.65 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x4d3420, roughness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe1b792, roughness: 0.72 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x734b2c, roughness: 0.85 });

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.15, 0.44, 0);
  const lb = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.44, 0.24), leatherMat);
  lb.position.y = -0.22;
  leftLeg.add(lb);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.15, 0.44, 0);
  const rb = lb.clone();
  rightLeg.add(rb);
  body.add(leftLeg, rightLeg);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.68, 10), tunicMat);
  torso.position.y = 0.78;
  body.add(torso);

  const apronOrBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.14, 10), trimMat);
  apronOrBelt.position.y = 0.52;
  body.add(apronOrBelt);

  const head = new THREE.Group();
  head.position.set(0, 1.15, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), skinMat);
  skull.position.y = 0.18;
  head.add(skull);

  if (cfg.hat) {
    if (role === 'GUARD') {
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.245, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), trimMat);
      helm.position.y = 0.22;
      head.add(helm);
    } else if (role === 'ALCHEMIST') {
      const hatMat = new THREE.MeshStandardMaterial({ color: cfg.hat, roughness: 0.8 });
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 12), hatMat);
      brim.position.y = 0.34;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 10), hatMat);
      cone.position.y = 0.55;
      head.add(brim, cone);
    } else if (role === 'QUESTMASTER') {
      const hatMat = new THREE.MeshStandardMaterial({ color: cfg.hat, roughness: 0.78 });
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.14, 10), hatMat);
      cap.position.y = 0.37;
      const feather = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.09), trimMat);
      feather.position.set(0.18, 0.48, -0.04);
      feather.rotation.z = -0.35;
      head.add(cap, feather);
    } else if (role === 'PRIEST') {
      const hoodMat = new THREE.MeshStandardMaterial({ color: cfg.hat, roughness: 0.85 });
      const cowl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.28, 10), hoodMat);
      cowl.position.y = 0.36;
      head.add(cowl);
    } else {
      const hatMat = new THREE.MeshStandardMaterial({ color: cfg.hat, roughness: 0.8 });
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.18, 10), hatMat);
      cap.position.y = 0.38;
      head.add(cap);
    }
  }
  body.add(head);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.34, 1.04, 0);
  const ra = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.42, 8), tunicMat);
  ra.position.y = -0.18;
  rightArm.add(ra);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.34, 1.04, 0);
  const la = ra.clone();
  leftArm.add(la);

  if (role === 'SMITH') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.44, 6), woodMat);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0, -0.34, 0.2);
    const mallet = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.26), trimMat);
    mallet.position.set(0, -0.34, 0.4);
    rightArm.add(handle, mallet);
  } else if (role === 'GUARD') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, 1.85, 6), woodMat);
    pole.position.set(0, 0.12, 0.18);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.32, 6), trimMat);
    tip.position.set(0, 1.15, 0.18);
    rightArm.add(pole, tip);
  } else if (role === 'ALCHEMIST') {
    const flask = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), trimMat);
    flask.position.set(0, -0.34, 0.16);
    rightArm.add(flask);
  } else if (role === 'COOK') {
    const spoon = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 6), woodMat);
    spoon.rotation.x = Math.PI * 0.38;
    spoon.position.set(0, -0.32, 0.22);
    rightArm.add(spoon);
  } else if (role === 'BANKER') {
    const ledger = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.3), trimMat);
    ledger.position.set(0, -0.3, 0.2);
    leftArm.add(ledger);
  } else if (role === 'QUESTMASTER') {
    const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.32, 8), trimMat);
    scroll.rotation.x = Math.PI * 0.4;
    scroll.position.set(0, -0.3, 0.18);
    rightArm.add(scroll);
  } else if (role === 'PRIEST') {
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.75, 6), woodMat);
    staff.position.set(0, 0.1, 0.18);
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.7 }),
    );
    orb.position.set(0, 1.06, 0.18);
    rightArm.add(staff, orb);
  }

  body.add(rightArm, leftArm);
  enableShadows(root);
  return { root, body, head, rightArm, leftArm, leftLeg, rightLeg, role };
}

export function createPracticeDummy(shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, 0.8, shadowTex);
  const wood = new THREE.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 0.88, metalness: 0.05 });
  const straw = new THREE.MeshStandardMaterial({ color: 0xd0a95f, roughness: 0.92, metalness: 0.0 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x5c6370, roughness: 0.42, metalness: 0.72 });

  const base1 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.2), wood);
  base1.position.y = 0.06;
  const base2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 1.1), wood);
  base2.position.y = 0.06;

  const pivot = new THREE.Group();
  pivot.name = 'dummy_pivot';
  pivot.position.y = 0.12;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.6, 8), wood);
  post.position.y = 0.68;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.82, 10), straw);
  torso.position.y = 0.93;
  const arms = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.35, 8), wood);
  arms.rotation.z = Math.PI / 2;
  arms.position.y = 1.16;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), straw);
  head.position.y = 1.58;
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 6, 16), iron);
  band.rotation.x = Math.PI / 2;
  band.position.y = 1.62;
  pivot.add(post, torso, arms, head, band);

  g.add(base1, base2, pivot);
  enableShadows(g);
  return g;
}

export function createArcaneObelisk(shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, 1.0, shadowTex);
  const stone = new THREE.MeshStandardMaterial({ color: 0x6f7480, roughness: 0.82, metalness: 0.1 });
  const crystal = new THREE.MeshStandardMaterial({
    color: 0x4ca9ff,
    emissive: 0x1c65b5,
    emissiveIntensity: 0.9,
    roughness: 0.18,
    metalness: 0.4,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.0, 0.34, 6), stone);
  plinth.position.y = 0.17;
  const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), crystal);
  spire.scale.set(0.75, 2.2, 0.75);
  spire.position.y = 1.65;
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.05, 8, 28), new THREE.MeshStandardMaterial({ color: 0xdab266, metalness: 0.85, roughness: 0.25 }));
  halo.position.y = 1.55;
  halo.rotation.x = Math.PI * 0.36;
  halo.name = 'spin_halo';

  g.add(plinth, spire, halo);
  enableShadows(g);
  return g;
}

export function createOreVein(shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, 1.25, shadowTex);
  const rock = new THREE.MeshStandardMaterial({ color: 0x5c6068, roughness: 0.9, metalness: 0.08 });
  const vein = new THREE.MeshStandardMaterial({ color: 0xaab4c4, roughness: 0.26, metalness: 0.88 });

  const main = new THREE.Mesh(new THREE.DodecahedronGeometry(0.88, 0), rock);
  main.scale.set(1.2, 0.95, 1.0);
  main.position.y = 0.55;
  const side = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 0), rock);
  side.position.set(0.68, 0.38, 0.24);
  const seam1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), vein);
  seam1.position.set(-0.22, 0.92, 0.52);
  const seam2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), vein);
  seam2.position.set(0.42, 0.72, -0.35);
  const seam3 = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), vein);
  seam3.position.set(-0.55, 0.55, -0.2);

  g.add(main, side, seam1, seam2, seam3);
  enableShadows(g);
  return g;
}

export function createOakTree(shadowTex: THREE.Texture, scale = 1): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, 1.5 * scale, shadowTex);
  const bark = new THREE.MeshStandardMaterial({ color: 0x5e412c, roughness: 0.92, metalness: 0.0 });
  const leafDark = new THREE.MeshStandardMaterial({ color: 0x3b6a34, roughness: 0.84, metalness: 0.0 });
  const leafWarm = new THREE.MeshStandardMaterial({ color: 0x5a8e42, roughness: 0.78, metalness: 0.0 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.44, 2.2, 8), bark);
  trunk.position.y = 1.1;
  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35, 1), leafDark);
  c1.position.set(0, 2.85, 0);
  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 1), leafWarm);
  c2.position.set(0.65, 3.25, 0.35);
  const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), leafWarm);
  c3.position.set(-0.62, 2.95, -0.3);

  g.add(trunk, c1, c2, c3);
  g.scale.setScalar(scale);
  enableShadows(g);
  return g;
}

export function createPineTree(shadowTex: THREE.Texture, scale = 1): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, 1.3 * scale, shadowTex);
  const bark = new THREE.MeshStandardMaterial({ color: 0x4d3424, roughness: 0.92, metalness: 0.0 });
  const needleDark = new THREE.MeshStandardMaterial({ color: 0x244a34, roughness: 0.85, metalness: 0.0 });
  const needleMid = new THREE.MeshStandardMaterial({ color: 0x2f6043, roughness: 0.8, metalness: 0.0 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 2.0, 8), bark);
  trunk.position.y = 1.0;
  const tier1 = new THREE.Mesh(new THREE.ConeGeometry(1.45, 2.0, 7), needleDark);
  tier1.position.y = 2.2;
  const tier2 = new THREE.Mesh(new THREE.ConeGeometry(1.12, 1.75, 7), needleMid);
  tier2.position.y = 3.25;
  const tier3 = new THREE.Mesh(new THREE.ConeGeometry(0.74, 1.45, 7), needleMid);
  tier3.position.y = 4.25;

  g.add(trunk, tier1, tier2, tier3);
  g.scale.setScalar(scale);
  enableShadows(g);
  return g;
}

export function createCitadelGate(shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, 3.4, shadowTex);
  const stone = new THREE.MeshStandardMaterial({ color: 0x6e737d, roughness: 0.88, metalness: 0.08 });
  const darkStone = new THREE.MeshStandardMaterial({ color: 0x484b54, roughness: 0.85, metalness: 0.12 });
  const goldTrim = new THREE.MeshStandardMaterial({ color: 0xc49b49, roughness: 0.32, metalness: 0.82 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x2b2e36, roughness: 0.45, metalness: 0.85 });
  const bannerMat = new THREE.MeshStandardMaterial({ color: 0x8b2622, roughness: 0.72 });
  const torchEmber = new THREE.MeshStandardMaterial({ color: 0xff8c2b, emissive: 0xdf4a0b, emissiveIntensity: 1.6, roughness: 0.3 });

  // Flanking twin bastions with crenellated tops and wall sconces
  for (const side of [-1, 1]) {
    const bastion = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 4.4, 12), stone);
    bastion.position.set(side * 2.8, 2.2, 0);

    const parapet = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.05, 0.5, 12), darkStone);
    parapet.position.set(side * 2.8, 4.5, 0);

    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 0.4), iron);
    bracket.position.set(side * 2.8, 2.6, 1.05);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 6), torchEmber);
    flame.position.set(side * 2.8, 2.85, 1.25);

    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.8, 0.06), bannerMat);
    flag.position.set(side * 2.8, 2.3, 1.02);
    const flagBar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 8), goldTrim);
    flagBar.rotation.z = Math.PI / 2;
    flagBar.position.set(side * 2.8, 3.25, 1.04);

    g.add(bastion, parapet, bracket, flame, flag, flagBar);
  }

  // Grand stone archway span
  const archSpan = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.38, 8, 24, Math.PI), stone);
  archSpan.position.set(0, 3.3, 0);

  const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 0.85), goldTrim);
  keystone.position.set(0, 4.65, 0);

  const topBattlement = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.5, 0.95), darkStone);
  topBattlement.position.set(0, 4.8, 0);

  // Heavy wrought iron portcullis grill inside arch
  const portcullis = new THREE.Group();
  for (let i = -3; i <= 3; i++) {
    const barV = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.0, 6), iron);
    barV.position.set(i * 0.42, 1.7, 0);
    portcullis.add(barV);
  }
  for (let j = 0; j < 4; j++) {
    const barH = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.8, 6), iron);
    barH.rotation.z = Math.PI / 2;
    barH.position.set(0, 0.8 + j * 0.65, 0);
    portcullis.add(barH);
  }

  g.add(archSpan, keystone, topBattlement, portcullis);
  enableShadows(g);
  return g;
}

export function createForgeStation(shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, 1.7, shadowTex);
  const stone = new THREE.MeshStandardMaterial({ color: 0x625e58, roughness: 0.9, metalness: 0.05 });
  const ember = new THREE.MeshStandardMaterial({ color: 0xff6b21, emissive: 0xd9380b, emissiveIntensity: 1.4, roughness: 0.4 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x3a404c, roughness: 0.34, metalness: 0.86 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x664329, roughness: 0.88 });

  const hearth = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 1.2), stone);
  hearth.position.set(-0.35, 0.55, 0);
  const fire = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.35, 0.72), ember);
  fire.position.set(-0.35, 1.18, 0.05);
  const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.72, 1.2, 4), stone);
  hood.position.set(-0.35, 2.05, -0.2);
  hood.rotation.y = Math.PI / 4;
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.56, 8), wood);
  stump.position.set(1.05, 0.28, 0.25);
  const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.32, 0.34), iron);
  anvil.position.set(1.05, 0.72, 0.25);

  g.add(hearth, fire, hood, stump, anvil);
  enableShadows(g);
  return g;
}

export function createAlchemyStation(shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, 1.4, shadowTex);
  const wood = new THREE.MeshStandardMaterial({ color: 0x6c482b, roughness: 0.84 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc89a45, roughness: 0.28, metalness: 0.85 });
  const flaskBlue = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0c4a6e, emissiveIntensity: 0.8, roughness: 0.15 });
  const flaskGreen = new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x14532d, emissiveIntensity: 0.8, roughness: 0.15 });

  const table = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 1.0), wood);
  table.position.y = 0.84;
  const legGeo = new THREE.BoxGeometry(0.14, 0.8, 0.14);
  for (const lx of [-0.78, 0.78]) {
    for (const lz of [-0.36, 0.36]) {
      const leg = new THREE.Mesh(legGeo, wood);
      leg.position.set(lx, 0.4, lz);
      g.add(leg);
    }
  }
  const f1 = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), flaskBlue);
  f1.position.set(-0.42, 1.12, 0.1);
  const f2 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), flaskGreen);
  f2.position.set(0.08, 1.08, -0.15);
  const alembic = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.38, 8), brass);
  alembic.position.set(0.55, 1.1, 0.05);

  g.add(table, f1, f2, alembic);
  enableShadows(g);
  return g;
}

export function createCookingHearth(shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, 1.4, shadowTex);
  const stone = new THREE.MeshStandardMaterial({ color: 0x625e57, roughness: 0.92, metalness: 0.04 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x2d323b, roughness: 0.36, metalness: 0.85 });
  const fire = new THREE.MeshBasicMaterial({ color: 0xff8c2b });
  const log = new THREE.MeshStandardMaterial({ color: 0x5c3c22, roughness: 0.9 });

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.18, 7, 12), stone);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.16;
  const log1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.95, 6), log);
  log1.rotation.z = Math.PI / 2;
  log1.position.y = 0.18;
  const log2 = log1.clone();
  log2.rotation.y = Math.PI / 2;
  const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), fire);
  flame.position.y = 0.42;
  flame.name = 'torch_flame';
  const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.45, 6), iron);
  postL.position.set(-0.78, 0.72, 0);
  const postR = postL.clone();
  postR.position.x = 0.78;
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.65, 6), iron);
  bar.rotation.z = Math.PI / 2;
  bar.position.y = 1.4;
  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), iron);
  pot.position.y = 0.88;

  g.add(ring, log1, log2, flame, postL, postR, bar, pot);
  enableShadows(g);
  return g;
}

export function createProvisionerStall(shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, 1.9, shadowTex);
  const wood = new THREE.MeshStandardMaterial({ color: 0x735032, roughness: 0.86 });
  const awning = new THREE.MeshStandardMaterial({ color: 0x2f5e85, roughness: 0.78 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xe5b24c, roughness: 0.3, metalness: 0.78 });
  const cloth = new THREE.MeshStandardMaterial({ color: 0xdccaa5, roughness: 0.88 });

  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.9, 1.1), wood);
  counter.position.y = 0.45;
  const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.3, 0.14), wood);
  p1.position.set(-1.1, 1.15, -0.46);
  const p2 = p1.clone();
  p2.position.set(1.1, 1.15, -0.46);
  const p3 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.0, 0.14), wood);
  p3.position.set(-1.1, 1.0, 0.46);
  const p4 = p3.clone();
  p4.position.set(1.1, 1.0, 0.46);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.14, 1.48), awning);
  roof.position.set(0, 2.15, 0);
  roof.rotation.x = 0.18;
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.48), cloth);
  crate.position.set(-0.55, 1.1, 0);
  const brass = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), trim);
  brass.position.set(0.55, 1.15, 0.05);

  g.add(counter, p1, p2, p3, p4, roof, crate, brass);
  enableShadows(g);
  return g;
}

export function createBankChest(shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, 1.2, shadowTex);
  const wood = new THREE.MeshStandardMaterial({ color: 0x5c3720, roughness: 0.82 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xe6b64d, roughness: 0.2, metalness: 0.92 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.35, metalness: 0.85 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.72, 0.82), wood);
  body.position.y = 0.36;
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 1.32, 10, 1, false, 0, Math.PI), wood);
  lid.rotation.z = Math.PI / 2;
  lid.position.y = 0.72;
  const band1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.86, 0.88), iron);
  band1.position.set(-0.42, 0.45, 0);
  const band2 = band1.clone();
  band2.position.x = 0.42;
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.1), gold);
  lock.position.set(0, 0.62, 0.44);
  const coinPile = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.22, 10), gold);
  coinPile.position.set(0.85, 0.11, 0.25);

  g.add(body, lid, band1, band2, lock, coinPile);
  enableShadows(g);
  return g;
}

export function createVirtueShrine(colorHex: number, shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, 1.25, shadowTex);
  const marble = new THREE.MeshStandardMaterial({ color: 0xd9d2c4, roughness: 0.72, metalness: 0.05 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xc29b4d, roughness: 0.28, metalness: 0.82 });
  const gem = new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.9, roughness: 0.15, metalness: 0.35 });

  const dais = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.2, 0.22, 8), marble);
  dais.position.y = 0.11;
  const altar = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.9, 0.55), marble);
  altar.position.y = 0.66;
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 0.65), trim);
  topTrim.position.y = 1.14;
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), gem);
  crystal.position.y = 1.72;
  crystal.name = 'spin_halo';

  g.add(dais, altar, topTrim, crystal);
  enableShadows(g);
  return g;
}

export function createDungeonPortal(shadowTex: THREE.Texture, colorHex = 0x5c8dff): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, 2.2, shadowTex);
  const stone = new THREE.MeshStandardMaterial({ color: 0x555866, roughness: 0.86, metalness: 0.08 });
  const rune = new THREE.MeshStandardMaterial({ color: 0xd8b468, roughness: 0.3, metalness: 0.85 });
  const vortex = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.8, side: THREE.DoubleSide });

  const dais = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.3, 0.28, 12), stone);
  dais.position.y = 0.14;
  const leftP = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.0, 0.7), stone);
  leftP.position.set(-1.3, 1.64, 0);
  const rightP = leftP.clone();
  rightP.position.x = 1.3;
  const arch = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.32, 8, 24, Math.PI), stone);
  arch.position.set(0, 3.05, 0);
  const keystone = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), rune);
  keystone.position.set(0, 4.45, 0.18);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.15, 24), vortex);
  disc.scale.set(1, 1.35, 1);
  disc.position.set(0, 2.15, 0);
  disc.name = 'portal_disc';

  g.add(dais, leftP, rightP, arch, keystone, disc);
  enableShadows(g);
  return g;
}

export function createAuctioneerStall(shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, 1.8, shadowTex);
  const wood = new THREE.MeshStandardMaterial({ color: 0x5a3825, roughness: 0.82 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x3d2417, roughness: 0.85 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.28, metalness: 0.88 });
  const velvet = new THREE.MeshStandardMaterial({ color: 0x8b1e22, roughness: 0.75 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc89842, roughness: 0.32, metalness: 0.82 });
  const paper = new THREE.MeshStandardMaterial({ color: 0xf3ecd8, roughness: 0.9 });
  const tunicMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.75 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe1b792, roughness: 0.72 });

  // Main counter & auction podium
  const desk = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.95, 0.85), wood);
  desk.position.set(0, 0.475, 0);
  const deskTrim = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.95), darkWood);
  deskTrim.position.set(0, 0.95, 0);
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.02, 0.88), velvet);
  cloth.position.set(0, 0.99, 0);

  // Scales of Commerce
  const scalePole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.48, 6), brass);
  scalePole.position.set(-0.6, 1.24, 0.1);
  const scaleBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.32, 6), brass);
  scaleBeam.rotation.z = Math.PI / 2;
  scaleBeam.position.set(-0.6, 1.44, 0.1);
  for (const s of [-1, 1]) {
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.04, 0.03, 8), gold);
    pan.position.set(-0.6 + s * 0.14, 1.34, 0.1);
    g.add(pan);
  }

  // Auction gavel & strike block
  const block = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.04, 8), darkWood);
  block.position.set(0.45, 1.01, 0.15);
  const gavelHead = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 6), brass);
  gavelHead.rotation.z = Math.PI / 2;
  gavelHead.position.set(0.45, 1.06, 0.15);
  const gavelHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6), wood);
  gavelHandle.position.set(0.45, 1.05, 0.22);
  gavelHandle.rotation.x = Math.PI / 2;

  // Stacks of trade ledger books
  const book1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.3), darkWood);
  book1.position.set(-0.15, 1.03, -0.1);
  const book2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.28), paper);
  book2.position.set(-0.14, 1.08, -0.09);
  book2.rotation.y = 0.15;

  // Standing Auctioneer behind the counter
  const manGroup = new THREE.Group();
  manGroup.position.set(0, 0, -0.55);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.22, 0.72, 8), tunicMat);
  torso.position.y = 0.85;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), skinMat);
  head.position.y = 1.32;
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 10), darkWood);
  hatBrim.position.y = 1.45;
  const hatCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.18, 10), darkWood);
  hatCap.position.y = 1.55;
  const goldChain = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 6, 12), gold);
  goldChain.position.set(0, 1.05, 0.15);
  goldChain.rotation.x = Math.PI * 0.4;
  manGroup.add(torso, head, hatBrim, hatCap, goldChain);

  g.add(desk, deskTrim, cloth, scalePole, scaleBeam, block, gavelHead, gavelHandle, book1, book2, manGroup);
  enableShadows(g);
  return g;
}

export function createBalancePillar(shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, 1.6, shadowTex);
  const marble = new THREE.MeshStandardMaterial({ color: 0x222631, roughness: 0.65, metalness: 0.25 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xdab266, roughness: 0.25, metalness: 0.85 });
  const goodCrystal = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 1.4, roughness: 0.2 });
  const evilCrystal = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.4, roughness: 0.2 });

  // Stepped octagonal base
  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.35, 0.22, 8), marble);
  base1.position.y = 0.11;
  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 0.25, 8), gold);
  base2.position.y = 0.32;

  // Dual intertwined obelisk channels (Good - Emerald / Evil - Crimson)
  const shaftGood = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 2.4, 6), goodCrystal);
  shaftGood.position.set(-0.22, 1.55, 0);
  shaftGood.rotation.z = -0.08;

  const shaftEvil = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 2.4, 6), evilCrystal);
  shaftEvil.position.set(0.22, 1.55, 0);
  shaftEvil.rotation.z = 0.08;

  const spineMarble = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.3, 0.28), marble);
  spineMarble.position.set(0, 1.55, 0);

  // Spinning celestial balance ring
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.04, 6, 24), gold);
  halo.position.set(0, 1.6, 0);
  halo.rotation.x = Math.PI * 0.32;
  halo.name = 'spin_halo';

  // Floating crowned Balance Gem at peak
  const peakGemGood = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), goodCrystal);
  peakGemGood.position.set(-0.12, 3.05, 0);
  peakGemGood.scale.set(0.8, 1.4, 0.8);

  const peakGemEvil = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), evilCrystal);
  peakGemEvil.position.set(0.12, 3.05, 0);
  peakGemEvil.scale.set(0.8, 1.4, 0.8);

  g.add(base1, base2, shaftGood, shaftEvil, spineMarble, halo, peakGemGood, peakGemEvil);
  enableShadows(g);
  return g;
}

export function createPriestModel(shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, 1.2, shadowTex);
  const robeMat = new THREE.MeshStandardMaterial({ color: 0xf5f0e6, roughness: 0.85 });
  const goldTrim = new THREE.MeshStandardMaterial({ color: 0xe5b24c, roughness: 0.3, metalness: 0.85 });
  const auraMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.5, roughness: 0.2 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xecd0be, roughness: 0.7 });

  // Sacred circle plinth
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.14, 12), goldTrim);
  plinth.position.y = 0.07;

  // Flowing priest vestments
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.48, 1.15, 8), robeMat);
  skirt.position.y = 0.65;
  const stole = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.9, 0.34), goldTrim);
  stole.position.set(0, 0.88, 0.06);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.52, 8), robeMat);
  chest.position.y = 1.18;

  const headG = new THREE.Group();
  headG.position.y = 1.52;
  const cowl = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.45, 8), robeMat);
  cowl.rotation.x = -0.1;
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), skin);
  face.position.set(0, -0.06, 0.08);
  headG.add(cowl, face);

  // Resurrection Staff with golden Ankh & radiant aura orb
  const staffG = new THREE.Group();
  staffG.position.set(0.38, 1.15, 0.1);
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.95, 6), goldTrim);
  staff.position.set(0, -0.05, 0.2);

  const ankhCross = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.32, 0.04), goldTrim);
  ankhCross.position.set(0, 0.95, 0.2);
  const ankhBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.04), goldTrim);
  ankhBar.position.set(0, 0.98, 0.2);
  const ankhLoop = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.025, 6, 12), goldTrim);
  ankhLoop.position.set(0, 1.12, 0.2);

  const rezOrb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), auraMat);
  rezOrb.position.set(0, 1.12, 0.2);
  staffG.add(staff, ankhCross, ankhBar, ankhLoop, rezOrb);

  g.add(plinth, skirt, stole, chest, headG, staffG);
  enableShadows(g);
  return g;
}

export function createHerbPlant(shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, 0.9, shadowTex);
  const soil = new THREE.MeshStandardMaterial({ color: 0x4a3728, roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 });
  const darkLeaf = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.72 });
  const flower = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.6, roughness: 0.25 });

  const mound = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.62, 0.12, 8), soil);
  mound.position.y = 0.06;
  g.add(mound);

  // Cluster of flowering medicinal herb stalks
  const angles = [0, 1.25, 2.4, 3.7, 5.0];
  for (let i = 0; i < angles.length; i++) {
    const a = angles[i];
    const dist = 0.18 + (i % 2) * 0.12;
    const px = Math.cos(a) * dist;
    const pz = Math.sin(a) * dist;
    const h = 0.45 + (i % 3) * 0.15;

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, h, 5), darkLeaf);
    stem.position.set(px, h / 2 + 0.08, pz);
    stem.rotation.z = Math.cos(a) * 0.22;
    stem.rotation.x = Math.sin(a) * 0.22;

    for (const lSide of [-1, 1]) {
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.08), leafMat);
      leaf.position.set(px + lSide * 0.08, 0.22 + (i % 2) * 0.1, pz);
      leaf.rotation.z = lSide * 0.4;
      g.add(leaf);
    }

    const bud = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), flower);
    bud.position.set(px, h + 0.1, pz);
    g.add(stem, bud);
  }

  enableShadows(g);
  return g;
}

export function createRepairWorkbench(shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, 1.7, shadowTex);
  const wood = new THREE.MeshStandardMaterial({ color: 0x5a3e28, roughness: 0.85 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x3d2716, roughness: 0.9 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x474e5d, roughness: 0.4, metalness: 0.85 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x8892a0, roughness: 0.3, metalness: 0.9 });
  const stone = new THREE.MeshStandardMaterial({ color: 0x7c818c, roughness: 0.85, metalness: 0.1 });

  // Heavy craftsman workbench
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 0.9), wood);
  tableTop.position.set(0, 0.85, 0);
  for (const lx of [-0.75, 0.75]) {
    for (const lz of [-0.35, 0.35]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 0.14), darkWood);
      leg.position.set(lx, 0.425, lz);
      g.add(leg);
    }
  }

  // Whetstone grinding wheel with wooden axle frame
  const wheelFrame = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.55, 0.4), darkWood);
  wheelFrame.position.set(-0.55, 1.15, -0.1);
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 16), stone);
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(-0.55, 1.35, -0.1);

  // Small benchtop anvil
  const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.2), iron);
  anvil.position.set(0.35, 1.03, 0.1);

  // Ball-peen hammer & smithing tongs on table
  const hammerHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.32, 6), darkWood);
  hammerHandle.rotation.x = Math.PI / 2;
  hammerHandle.position.set(0.35, 0.95, 0.3);
  const hammerHead = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.14), iron);
  hammerHead.position.set(0.35, 0.96, 0.42);

  // Armor stand holding a steel breastplate undergoing repair
  const armorPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.45, 6), darkWood);
  armorPole.position.set(1.15, 0.725, -0.15);
  const cuirass = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.45, 8), steel);
  cuirass.position.set(1.15, 1.05, -0.15);
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), steel);
  helm.position.set(1.15, 1.42, -0.15);

  g.add(tableTop, wheelFrame, wheel, anvil, hammerHandle, hammerHead, armorPole, cuirass, helm);
  enableShadows(g);
  return g;
}

export function createProfessionTrainer(shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, 1.5, shadowTex);
  const wood = new THREE.MeshStandardMaterial({ color: 0x543621, roughness: 0.85 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x362112, roughness: 0.9 });
  const parchment = new THREE.MeshStandardMaterial({ color: 0xf5edd6, roughness: 0.88 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.3, metalness: 0.85 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x515764, roughness: 0.35, metalness: 0.85 });
  const bannerMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.75 });

  // Scholar's carved lectern
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 0.15, 8), darkWood);
  base.position.y = 0.075;
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.85, 8), wood);
  pillar.position.y = 0.52;
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.06, 0.5), wood);
  stand.position.set(0, 1.0, 0);
  stand.rotation.x = -0.32;

  // Open illuminated Guild Codex
  const codexL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.38), parchment);
  codexL.position.set(-0.14, 1.04, 0);
  codexL.rotation.x = -0.32;
  codexL.rotation.y = 0.1;
  const codexR = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.38), parchment);
  codexR.position.set(0.14, 1.04, 0);
  codexR.rotation.x = -0.32;
  codexR.rotation.y = -0.1;

  // Tall Guildmaster Banner
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 2.6, 8), darkWood);
  pole.position.set(-0.7, 1.3, -0.2);
  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), gold);
  finial.position.set(-0.7, 2.65, -0.2);
  const pennant = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.3, 0.04), bannerMat);
  pennant.position.set(-0.7, 1.85, -0.2);

  // Weapon training display rack (crossed practice weapons)
  const rack = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, 0.65), darkWood);
  rack.position.set(0.7, 0.55, -0.1);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 1.0), iron);
  blade.rotation.x = 0.5;
  blade.position.set(0.72, 0.75, -0.1);

  g.add(base, pillar, stand, codexL, codexR, pole, finial, pennant, rack, blade);
  enableShadows(g);
  return g;
}

export function createTownCottage(roofColor: number, shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, 3.8, shadowTex);
  const plaster = new THREE.MeshStandardMaterial({ color: 0xe6dac3, roughness: 0.9, metalness: 0.0 });
  const timber = new THREE.MeshStandardMaterial({ color: 0x5c3d26, roughness: 0.86, metalness: 0.0 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.78, metalness: 0.05 });
  const windowGlow = new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xd98a22, emissiveIntensity: 0.65, roughness: 0.3 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.0, 3.6), plaster);
  body.position.y = 1.5;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 2.3, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 4.15;
  const beam = new THREE.Mesh(new THREE.BoxGeometry(4.92, 0.22, 3.72), timber);
  beam.position.y = 2.95;
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.65, 0.12), timber);
  door.position.set(0, 0.82, 1.81);
  const win1 = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.1), windowGlow);
  win1.position.set(-1.35, 1.75, 1.81);
  const win2 = win1.clone();
  win2.position.x = 1.35;

  g.add(body, roof, beam, door, win1, win2);
  enableShadows(g);
  return g;
}

export function createCreatureModel(kind: 'STAG' | 'WOLF' | 'BOAR' | 'BEAR', shadowTex: THREE.Texture): CreatureModelRefs {
  const root = new THREE.Group();
  addShadowDisc(root, kind === 'BEAR' ? 1.15 : 0.85, shadowTex);
  const body = new THREE.Group();
  root.add(body);

  if (kind === 'BOAR') {
    const hide = new THREE.MeshStandardMaterial({ color: 0x4b3325, roughness: 0.9 });
    const bristle = new THREE.MeshStandardMaterial({ color: 0x2b1d15, roughness: 0.95 });
    const tuskMat = new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.45 });
    const snoutMat = new THREE.MeshStandardMaterial({ color: 0x7c5347, roughness: 0.8 });

    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.31, 0.72, 8), hide);
    chest.rotation.x = Math.PI / 2;
    chest.position.set(0, 0.52, 0.14);
    const rump = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.52, 8), hide);
    rump.rotation.x = Math.PI / 2;
    rump.position.set(0, 0.5, -0.34);
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.88), bristle);
    ridge.position.set(0, 0.84, -0.05);
    body.add(chest, rump, ridge);

    const head = new THREE.Group();
    head.position.set(0, 0.54, 0.48);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.34), hide);
    skull.position.set(0, 0.08, 0.08);
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.28, 8), snoutMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.0, 0.32);
    const noseDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.04, 8), bristle);
    noseDisc.rotation.x = Math.PI / 2;
    noseDisc.position.set(0, 0.0, 0.46);
    head.add(skull, snout, noseDisc);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.05), bristle);
      ear.rotation.z = side * -0.45;
      ear.position.set(side * 0.18, 0.24, 0.05);
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.2, 6), tuskMat);
      tusk.position.set(side * 0.12, 0.04, 0.38);
      tusk.rotation.x = 0.45;
      tusk.rotation.z = side * -0.35;
      head.add(ear, tusk);
    }
    body.add(head);

    const legs: THREE.Group[] = [];
    for (const [lx, ly, lz] of [
      [-0.18, 0.36, 0.28],
      [0.18, 0.36, 0.28],
      [-0.17, 0.35, -0.36],
      [0.17, 0.35, -0.36],
    ]) {
      const lp = new THREE.Group();
      lp.position.set(lx, ly, lz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.3, 6), hide);
      leg.position.y = -0.15;
      const hoof = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.12), bristle);
      hoof.position.y = -0.31;
      lp.add(leg, hoof);
      body.add(lp);
      legs.push(lp);
    }

    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.24, 5), bristle);
    tail.position.set(0, 0.54, -0.62);
    tail.rotation.x = 0.8;
    body.add(tail);

    enableShadows(root);
    return { root, body, head, legs, tail };
  }

  if (kind === 'BEAR') {
    const fur = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.9 });
    const furLight = new THREE.MeshStandardMaterial({ color: 0x5c4330, roughness: 0.88 });
    const clawMat = new THREE.MeshStandardMaterial({ color: 0x1e1814, roughness: 0.7 });

    const hump = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 8), fur);
    hump.scale.set(1.05, 0.95, 1.1);
    hump.position.set(0, 0.94, 0.28);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.92, 10), fur);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.86, -0.12);
    body.add(hump, torso);

    const head = new THREE.Group();
    head.position.set(0, 0.96, 0.68);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.38, 0.4), fur);
    skull.position.set(0, 0.08, 0.1);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.28), furLight);
    snout.position.set(0, 0.0, 0.34);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.06), clawMat);
    nose.position.set(0, 0.04, 0.48);
    head.add(skull, snout, nose);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 8), fur);
      ear.rotation.x = Math.PI / 2;
      ear.position.set(side * 0.2, 0.28, 0.04);
      head.add(ear);
    }
    body.add(head);

    const legs: THREE.Group[] = [];
    for (const [lx, ly, lz] of [
      [-0.28, 0.62, 0.32],
      [0.28, 0.62, 0.32],
      [-0.27, 0.6, -0.44],
      [0.27, 0.6, -0.44],
    ]) {
      const lp = new THREE.Group();
      lp.position.set(lx, ly, lz);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.34, 7), fur);
      upper.position.y = -0.15;
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.3, 7), furLight);
      lower.position.y = -0.42;
      const paw = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.22), clawMat);
      paw.position.set(0, -0.56, 0.04);
      lp.add(upper, lower, paw);
      body.add(lp);
      legs.push(lp);
    }

    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 6), fur);
    tail.position.set(0, 0.86, -0.64);
    body.add(tail);

    root.scale.setScalar(1.16);
    enableShadows(root);
    return { root, body, head, legs, tail };
  }

  const fur = new THREE.MeshStandardMaterial({
    color: kind === 'STAG' ? 0x9b673d : 0x5a606d,
    roughness: 0.85,
  });
  const furUnder = new THREE.MeshStandardMaterial({
    color: kind === 'STAG' ? 0xe4d3b6 : 0x8a929f,
    roughness: 0.88,
  });
  const darkDetail = new THREE.MeshStandardMaterial({
    color: kind === 'STAG' ? 0x3d2719 : 0x242830,
    roughness: 0.72,
  });
  const antlerMat = new THREE.MeshStandardMaterial({
    color: 0xdecbb1,
    roughness: 0.65,
    metalness: 0.1,
  });

  // Sculpted torso with chest depth & belly taper
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.65, 8), fur);
  chest.rotation.x = Math.PI / 2;
  chest.position.set(0, 0.76, 0.22);

  const flank = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 0.58, 8), furUnder);
  flank.rotation.x = Math.PI / 2;
  flank.position.set(0, 0.74, -0.32);
  body.add(chest, flank);

  // Head and neck assembly
  const head = new THREE.Group();
  head.position.set(0, 0.86, 0.48);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.52, 8), fur);
  neck.position.set(0, 0.18, 0.08);
  neck.rotation.x = -0.38;

  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.32), fur);
  skull.position.set(0, 0.44, 0.2);

  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.26), kind === 'STAG' ? furUnder : darkDetail);
  muzzle.position.set(0, 0.39, 0.42);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.06), darkDetail);
  nose.position.set(0, 0.42, 0.56);
  head.add(neck, skull, muzzle, nose);

  if (kind === 'STAG') {
    // Alert curved ears
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 5), fur);
      ear.rotation.z = side * -0.55;
      ear.rotation.x = -0.25;
      ear.position.set(side * 0.16, 0.54, 0.12);
      head.add(ear);

      // Branching majestic multi-tine antlers
      const antlerBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.65, 6), antlerMat);
      antlerBeam.position.set(side * 0.14, 0.76, 0.06);
      antlerBeam.rotation.z = side * -0.42;
      antlerBeam.rotation.x = -0.35;

      const browTine = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.24, 5), antlerMat);
      browTine.position.set(side * 0.13, 0.66, 0.2);
      browTine.rotation.x = 0.55;
      browTine.rotation.z = side * -0.2;

      const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.26, 5), antlerMat);
      fork.position.set(side * 0.28, 1.02, -0.05);
      fork.rotation.z = side * 0.45;

      head.add(antlerBeam, browTine, fork);
    }
  } else {
    // WOLF: Alert upright triangular ears & neck ruff
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 4), darkDetail);
      ear.rotation.y = side * 0.3;
      ear.rotation.x = -0.15;
      ear.position.set(side * 0.14, 0.58, 0.14);
      head.add(ear);
    }
    const ruff = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.32, 6), furUnder);
    ruff.rotation.x = Math.PI * 0.78;
    ruff.position.set(0, 0.12, 0.18);
    head.add(ruff);
  }
  body.add(head);

  // Articulated legs with hocks and paws/hooves
  const legs: THREE.Group[] = [];
  const legPositions = [
    [-0.17, 0.56, 0.32],
    [0.17, 0.56, 0.32],
    [-0.16, 0.54, -0.36],
    [0.16, 0.54, -0.36],
  ];
  for (const [lx, ly, lz] of legPositions) {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, ly, lz);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.065, 0.32, 6), fur);
    upper.position.y = -0.14;
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.3, 6), furUnder);
    lower.position.y = -0.38;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.14), darkDetail);
    foot.position.set(0, -0.52, 0.03);
    legPivot.add(upper, lower, foot);
    body.add(legPivot);
    legs.push(legPivot);
  }

  let tail: THREE.Mesh | undefined;
  if (kind === 'WOLF') {
    tail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.52, 6), furUnder);
    tail.position.set(0, 0.62, -0.72);
    tail.rotation.x = 0.55;
    body.add(tail);
  } else {
    const stagTail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 5), furUnder);
    stagTail.rotation.x = -0.6;
    stagTail.position.set(0, 0.72, -0.64);
    body.add(stagTail);
  }

  enableShadows(root);
  return { root, body, head, legs, tail };
}

export function createEnemyModel(
  archetype: 'SKELETON' | 'SPIDER' | 'CULTIST' | 'GOLEM' | 'BANDIT' | 'WRAITH' | 'BOSS_LICH' | 'BOSS_WYRM',
  shadowTex: THREE.Texture,
): EnemyModelRefs {
  const root = new THREE.Group();
  const isBoss = archetype === 'BOSS_LICH' || archetype === 'BOSS_WYRM';
  addShadowDisc(root, isBoss ? 1.8 : 0.9, shadowTex);

  const telegraph = new THREE.Mesh(
    new THREE.RingGeometry(0.5, isBoss ? 4.8 : 1.5, 32),
    new THREE.MeshBasicMaterial({
      color: isBoss ? 0xff4b2b : 0xffaa33,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  telegraph.rotation.x = -Math.PI / 2;
  telegraph.position.y = 0.06;
  root.add(telegraph);

  const body = new THREE.Group();
  root.add(body);

  const hitMats: THREE.MeshStandardMaterial[] = [];
  const makeMat = (color: number, roughness = 0.65, metalness = 0.2, emissive = 0, ei = 0) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity: ei });
    hitMats.push(m);
    return m;
  };

  let head: THREE.Object3D | undefined;
  let leftArm: THREE.Object3D | undefined;
  let rightArm: THREE.Object3D | undefined;
  let leftLeg: THREE.Object3D | undefined;
  let rightLeg: THREE.Object3D | undefined;
  let legs: THREE.Object3D[] | undefined;
  let wingL: THREE.Object3D | undefined;
  let wingR: THREE.Object3D | undefined;
  let orb: THREE.Object3D | undefined;

  if (archetype === 'SKELETON') {
    const bone = makeMat(0xdcd3be, 0.78, 0.05);
    const steel = makeMat(0x6b7280, 0.35, 0.8);
    const lLeg = new THREE.Group();
    lLeg.position.set(-0.15, 0.52, 0);
    const lb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.16), bone);
    lb.position.y = -0.26;
    lLeg.add(lb);
    const rLeg = new THREE.Group();
    rLeg.position.set(0.15, 0.52, 0);
    rLeg.add(lb.clone());

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.68, 0.32), bone);
    torso.position.y = 0.92;

    const headG = new THREE.Group();
    headG.position.y = 1.32;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), bone);
    skull.position.y = 0.18;
    const helm = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.36, 8), steel);
    helm.position.y = 0.42;
    headG.add(skull, helm);

    const rArm = new THREE.Group();
    rArm.position.set(0.36, 1.18, 0);
    const rBone = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.12), bone);
    rBone.position.y = -0.2;
    const sword = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 1.05), steel);
    sword.position.set(0, -0.35, 0.46);
    rArm.add(rBone, sword);

    const lArm = new THREE.Group();
    lArm.position.set(-0.36, 1.18, 0);
    const lBone = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.12), bone);
    lBone.position.y = -0.2;
    lArm.add(lBone);

    body.add(lLeg, rLeg, torso, headG, rArm, lArm);
    head = headG;
    rightArm = rArm;
    leftArm = lArm;
    leftLeg = lLeg;
    rightLeg = rLeg;
  } else if (archetype === 'SPIDER') {
    const shell = makeMat(0x28232d, 0.52, 0.25);
    const eye = makeMat(0xef4444, 0.2, 0.1, 0xef4444, 1.2);
    const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 10), shell);
    abdomen.position.set(0, 0.55, -0.35);
    const thorax = new THREE.Group();
    thorax.position.set(0, 0.48, 0.32);
    const tMesh = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 10), shell);
    const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), eye);
    e1.position.set(-0.12, 0.1, 0.26);
    const e2 = e1.clone();
    e2.position.x = 0.12;
    thorax.add(tMesh, e1, e2);

    legs = [];
    for (let i = 0; i < 4; i++) {
      for (const side of [-1, 1]) {
        const legPivot = new THREE.Group();
        legPivot.position.set(side * 0.26, 0.42, -0.35 + i * 0.24);
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.08, 0.08), shell);
        leg.position.set(side * 0.34, -0.1, 0);
        leg.rotation.z = side * -0.45;
        legPivot.add(leg);
        body.add(legPivot);
        legs.push(legPivot);
      }
    }
    body.add(abdomen, thorax);
    head = thorax;
  } else if (archetype === 'CULTIST') {
    const robe = makeMat(0x3e1a54, 0.85, 0.08);
    const trim = makeMat(0xd19ef5, 0.3, 0.3, 0x7e22ce, 0.75);
    const darkVoid = makeMat(0x0e0717, 0.95, 0.0);
    const eyeGlow = makeMat(0xa855f7, 0.15, 0.1, 0x9333ea, 1.8);
    const woodStaff = makeMat(0x35231c, 0.88, 0.05);

    // Layered flowing occult robes
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.54, 1.25, 8), robe);
    skirt.position.y = 0.68;
    const sash = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 6, 16), trim);
    sash.rotation.x = Math.PI / 2;
    sash.position.y = 1.05;

    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.23, 0.55, 8), robe);
    chest.position.y = 1.22;

    // Deep cowl hood with ominous void and piercing eyes
    const headG = new THREE.Group();
    headG.position.y = 1.54;
    const hoodCowl = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.52, 8), robe);
    hoodCowl.rotation.x = -0.15;
    const faceVoid = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), darkVoid);
    faceVoid.position.set(0, -0.06, 0.1);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), eyeGlow);
    eyeL.position.set(-0.065, -0.05, 0.22);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.065;
    headG.add(hoodCowl, faceVoid, eyeL, eyeR);

    // Left arm holding an occult spellbook
    const lArm = new THREE.Group();
    lArm.position.set(-0.34, 1.25, 0);
    const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.42, 6), robe);
    lSleeve.position.set(-0.05, -0.18, 0.1);
    lSleeve.rotation.x = 0.4;
    const grimoire = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.26), trim);
    grimoire.position.set(-0.06, -0.32, 0.24);
    grimoire.rotation.y = 0.3;
    lArm.add(lSleeve, grimoire);

    // Right arm wielding gnarled occult staff with pulsating void crystal
    const rArm = new THREE.Group();
    rArm.position.set(0.36, 1.25, 0.1);
    const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.42, 6), robe);
    rSleeve.position.set(0.05, -0.18, 0.08);
    const stave = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.85, 6), woodStaff);
    stave.position.set(0.1, -0.15, 0.28);
    const staffHead = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 6, 12), trim);
    staffHead.position.set(0.1, 0.78, 0.28);
    const orbMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), trim);
    orbMesh.position.set(0.1, 0.78, 0.28);
    rArm.add(rSleeve, stave, staffHead, orbMesh);

    body.add(skirt, sash, chest, headG, lArm, rArm);
    head = headG;
    leftArm = lArm;
    rightArm = rArm;
    orb = orbMesh;
  } else if (archetype === 'GOLEM') {
    const ob = makeMat(0x3a404f, 0.68, 0.45);
    const core = makeMat(0xf59e0b, 0.25, 0.2, 0xd97706, 1.1);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 0.72), ob);
    torso.position.y = 1.18;
    const heart = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), core);
    heart.position.set(0, 1.2, 0.36);
    const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.42, 0.48), ob);
    headMesh.position.y = 1.98;
    const fistL = new THREE.Group();
    fistL.position.set(-0.82, 1.3, 0.05);
    const fistLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.9, 0.42), ob);
    fistLMesh.position.y = -0.38;
    fistL.add(fistLMesh);
    const fistR = new THREE.Group();
    fistR.position.set(0.82, 1.3, 0.05);
    const fistRMesh = fistLMesh.clone();
    fistR.add(fistRMesh);
    body.add(torso, heart, headMesh, fistL, fistR);
    head = headMesh;
    leftArm = fistL;
    rightArm = fistR;
    orb = heart;
  } else if (archetype === 'BOSS_LICH') {
    const robe = makeMat(0x281e3b, 0.78, 0.15);
    const bone = makeMat(0xe7dfd0, 0.65, 0.1);
    const aura = makeMat(0x60a5fa, 0.2, 0.3, 0x3b82f6, 1.5);
    const crownMat = makeMat(0xeab308, 0.2, 0.92);
    const cloak = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.7, 10), robe);
    cloak.position.y = 1.5;
    const chest = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.95, 0.65), robe);
    chest.position.y = 2.15;
    const skullG = new THREE.Group();
    skullG.position.y = 2.85;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 12), bone);
    skull.position.y = 0.2;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.42, 0.3, 8), crownMat);
    crown.position.y = 0.6;
    skullG.add(skull, crown);
    const staffArm = new THREE.Group();
    staffArm.position.set(0.95, 2.35, 0.2);
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 6), crownMat);
    staff.position.set(0.1, -0.55, 0.15);
    const staffOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), aura);
    staffOrb.position.set(0.1, 1.1, 0.15);
    staffArm.add(staff, staffOrb);
    body.add(cloak, chest, skullG, staffArm);
    head = skullG;
    rightArm = staffArm;
    orb = staffOrb;
  } else if (archetype === 'BANDIT') {
    const tunic = makeMat(0x882424, 0.8, 0.1);
    const leather = makeMat(0x2d2420, 0.85, 0.12);
    const skin = makeMat(0xdcb49a, 0.72, 0.02);
    const steel = makeMat(0x94a3b8, 0.3, 0.85);

    const lLeg = new THREE.Group();
    lLeg.position.set(-0.16, 0.52, 0);
    const lb = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.52, 6), leather);
    lb.position.y = -0.26;
    lLeg.add(lb);
    const rLeg = new THREE.Group();
    rLeg.position.set(0.16, 0.52, 0);
    rLeg.add(lb.clone());

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.23, 0.66, 8), tunic);
    torso.position.y = 0.88;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.1, 8), leather);
    belt.position.y = 0.64;

    const headG = new THREE.Group();
    headG.position.y = 1.32;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 10), skin);
    skull.position.y = 0.14;
    const cowl = new THREE.Mesh(new THREE.ConeGeometry(0.29, 0.44, 8), leather);
    cowl.position.y = 0.24;
    cowl.rotation.x = -0.14;
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.22), tunic);
    mask.position.set(0, 0.09, 0.11);
    headG.add(skull, cowl, mask);

    const rArm = new THREE.Group();
    rArm.position.set(0.35, 1.15, 0);
    const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.44, 6), leather);
    rSleeve.position.y = -0.18;
    const bladeR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.78), steel);
    bladeR.position.set(0, -0.34, 0.36);
    rArm.add(rSleeve, bladeR);

    const lArm = new THREE.Group();
    lArm.position.set(-0.35, 1.15, 0);
    const lSleeve = rSleeve.clone();
    const bladeL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.68), steel);
    bladeL.position.set(0, -0.34, 0.32);
    lArm.add(lSleeve, bladeL);

    body.add(lLeg, rLeg, torso, belt, headG, rArm, lArm);
    head = headG;
    rightArm = rArm;
    leftArm = lArm;
    leftLeg = lLeg;
    rightLeg = rLeg;
  } else if (archetype === 'WRAITH') {
    const shroud = makeMat(0x162432, 0.78, 0.18);
    const spectral = makeMat(0x38bdf8, 0.22, 0.2, 0x0ea5e9, 1.45);
    const bone = makeMat(0x94a3b8, 0.55, 0.2);

    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.35, 8, 1, true), shroud);
    skirt.position.y = 0.85;
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.58, 8), shroud);
    chest.position.y = 1.35;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), spectral);
    core.position.set(0, 1.35, 0.16);

    const headG = new THREE.Group();
    headG.position.y = 1.72;
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.48, 8), shroud);
    hood.rotation.x = -0.15;
    const visage = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), bone);
    visage.position.set(0, -0.04, 0.08);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), spectral);
    eyeL.position.set(-0.06, -0.02, 0.21);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.06;
    headG.add(hood, visage, eyeL, eyeR);

    const rArm = new THREE.Group();
    rArm.position.set(0.34, 1.42, 0.05);
    const rClaw = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.55, 5), shroud);
    rClaw.rotation.x = Math.PI * 0.72;
    rClaw.position.set(0, -0.16, 0.18);
    const orbMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), spectral);
    orbMesh.position.set(0.04, -0.25, 0.42);
    rArm.add(rClaw, orbMesh);

    const lArm = new THREE.Group();
    lArm.position.set(-0.34, 1.42, 0.05);
    lArm.add(rClaw.clone());

    body.add(skirt, chest, core, headG, rArm, lArm);
    head = headG;
    rightArm = rArm;
    leftArm = lArm;
    orb = orbMesh;
  } else {
    // BOSS_WYRM
    const scaleMat = makeMat(0x7c2320, 0.46, 0.35);
    const goldMat = makeMat(0xe5a542, 0.28, 0.85);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 12), scaleMat);
    belly.scale.set(1.0, 0.85, 1.65);
    belly.position.y = 1.3;
    const neckHead = new THREE.Group();
    neckHead.position.set(0, 1.75, 0.9);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.56, 1.6, 8), scaleMat);
    neck.position.set(0, 0.55, 0.3);
    neck.rotation.x = 0.45;
    const wyrmHead = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.65, 1.35), scaleMat);
    wyrmHead.position.set(0, 1.25, 0.95);
    neckHead.add(neck, wyrmHead);

    const wL = new THREE.Group();
    wL.position.set(-0.6, 2.0, -0.2);
    const wingLMesh = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 1.45), goldMat);
    wingLMesh.position.set(-1.25, 0.15, 0);
    wingLMesh.rotation.z = 0.22;
    wL.add(wingLMesh);

    const wR = new THREE.Group();
    wR.position.set(0.6, 2.0, -0.2);
    const wingRMesh = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 1.45), goldMat);
    wingRMesh.position.set(1.25, 0.15, 0);
    wingRMesh.rotation.z = -0.22;
    wR.add(wingRMesh);

    body.add(belly, neckHead, wL, wR);
    head = neckHead;
    wingL = wL;
    wingR = wR;
  }

  enableShadows(root);
  return { root, body, head, leftArm, rightArm, leftLeg, rightLeg, legs, wingL, wingR, orb, hitMats, telegraph };
}

export function createLootDropMesh(rarity: 'COMMON' | 'MAGIC' | 'RARE' | 'EPIC' | 'GOLD'): THREE.Group {
  const g = new THREE.Group();
  const colorMap: Record<string, number> = {
    GOLD: 0xfacc15,
    COMMON: 0xe2e8f0,
    MAGIC: 0x38bdf8,
    RARE: 0xa78bfa,
    EPIC: 0xf97316,
  };
  const c = colorMap[rarity] ?? 0xfacc15;
  const mat = new THREE.MeshStandardMaterial({
    color: c,
    emissive: c,
    emissiveIntensity: 0.75,
    roughness: 0.22,
    metalness: 0.75,
  });
  const gem = new THREE.Mesh(
    rarity === 'GOLD' ? new THREE.CylinderGeometry(0.28, 0.28, 0.12, 12) : new THREE.OctahedronGeometry(0.28, 0),
    mat,
  );
  gem.position.y = 0.4;
  gem.name = 'loot_gem';
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.18, 2.6, 8, 1, true),
    new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }),
  );
  beam.position.y = 1.3;
  g.add(gem, beam);
  return g;
}

export function applyHeroGearVisual(
  refs: HeroModelRefs,
  vis: {
    weaponStyle: 'SWORD' | 'CLAYMORE' | 'DAGGER' | 'BOW' | 'STAFF' | 'NONE';
    weaponColor: string;
    hasShield: boolean;
    hasHelm: boolean;
    armorStyle: 'ROBE' | 'CLOTH' | 'LEATHER' | 'PLATE';
    armorColor: string;
    cloakColor: string;
    skinColor?: string;
    hairStyle?: HeroHairStyle;
    hairColor?: string;
    tunicColor?: string;
    buildStyle?: HeroBuildStyle;
    beardStyle?: HeroBeardStyle;
    headwearStyle?: HeroHeadwearStyle;
    backStyle?: HeroBackStyle;
  },
): void {
  refs.weaponSword.visible = vis.weaponStyle === 'SWORD';
  refs.weaponClaymore.visible = vis.weaponStyle === 'CLAYMORE';
  refs.weaponDagger.visible = vis.weaponStyle === 'DAGGER';
  refs.weaponBow.visible = vis.weaponStyle === 'BOW';
  refs.weaponStaff.visible = vis.weaponStyle === 'STAFF';
  refs.shieldGroup.visible = vis.hasShield;

  // Determine active headwear (explicit customizer headwear or equipped helm)
  const resolvedHeadwear: HeroHeadwearStyle =
    vis.headwearStyle && vis.headwearStyle !== 'NONE'
      ? vis.headwearStyle
      : vis.hasHelm
        ? 'HELM'
        : 'NONE';

  refs.headwearGroups.HELM.visible = resolvedHeadwear === 'HELM';
  refs.headwearGroups.HOOD.visible = resolvedHeadwear === 'HOOD';
  refs.headwearGroups.CROWN.visible = resolvedHeadwear === 'CROWN';
  refs.headwearGroups.WIZARD_HAT.visible = resolvedHeadwear === 'WIZARD_HAT';
  refs.headwearGroups.CIRCLET.visible = resolvedHeadwear === 'CIRCLET';

  const hidesHair = resolvedHeadwear === 'HELM' || resolvedHeadwear === 'HOOD' || resolvedHeadwear === 'WIZARD_HAT';

  // Back gear style
  const resolvedBack: HeroBackStyle = vis.backStyle || 'CAPE';
  refs.backGroups.CAPE.visible = resolvedBack === 'CAPE';
  refs.backGroups.TRAVELER_PACK.visible = resolvedBack === 'TRAVELER_PACK';
  refs.backGroups.QUIVER.visible = resolvedBack === 'QUIVER';
  refs.backGroups.MANTLE.visible = resolvedBack === 'MANTLE';

  // Beard style
  const resolvedBeard: HeroBeardStyle = vis.beardStyle || 'NONE';
  refs.beardGroups.STUBBLE.visible = resolvedBeard === 'STUBBLE';
  refs.beardGroups.GOATEE.visible = resolvedBeard === 'GOATEE';
  refs.beardGroups.FULL_BEARD.visible = resolvedBeard === 'FULL_BEARD';

  // Body build proportions
  const build: HeroBuildStyle = vis.buildStyle || 'STANDARD';
  if (build === 'SLENDER') {
    refs.body.scale.set(0.88, 1.04, 0.88);
  } else if (build === 'BROAD') {
    refs.body.scale.set(1.16, 1.0, 1.12);
  } else {
    refs.body.scale.set(1, 1, 1);
  }

  refs.robeSkirt.visible = vis.armorStyle === 'ROBE';
  refs.pauldronsGroup.visible = vis.armorStyle === 'PLATE';
  refs.swordBlade.color.set(vis.weaponColor || '#d9e1ec');
  refs.cloakMat.color.set(vis.cloakColor || '#2b4f8c');

  if (vis.skinColor) refs.skinMat.color.set(vis.skinColor);
  if (vis.hairColor) refs.hairMat.color.set(vis.hairColor);
  const activeHair: HeroHairStyle = vis.hairStyle || 'SHORT';
  for (const [styleKey, grp] of Object.entries(refs.hairGroups) as [Exclude<HeroHairStyle, 'BALD'>, THREE.Group][]) {
    grp.visible = !hidesHair && activeHair === styleKey;
  }

  const resolvedTunicColor =
    vis.armorStyle === 'PLATE'
      ? vis.armorColor || '#7c8698'
      : vis.tunicColor || vis.armorColor || '#3b4963';
  refs.tunicMat.color.set(resolvedTunicColor);
  if (vis.armorStyle === 'PLATE') {
    refs.tunicMat.metalness = 0.78;
    refs.tunicMat.roughness = 0.28;
    refs.steelMat.color.set('#cfd7e3');
  } else if (vis.armorStyle === 'LEATHER') {
    refs.tunicMat.metalness = 0.1;
    refs.tunicMat.roughness = 0.8;
    refs.steelMat.color.set('#969eaa');
  } else if (vis.armorStyle === 'ROBE') {
    refs.tunicMat.metalness = 0.06;
    refs.tunicMat.roughness = 0.86;
    refs.steelMat.color.set('#b8c2d1');
  } else {
    refs.tunicMat.metalness = 0.04;
    refs.tunicMat.roughness = 0.88;
    refs.steelMat.color.set('#8f9aa8');
  }
}

export function createTownLantern(shadowTex: THREE.Texture): { group: THREE.Group; globeMat: THREE.MeshStandardMaterial } {
  const g = new THREE.Group();
  addShadowDisc(g, 0.55, shadowTex);
  const iron = new THREE.MeshStandardMaterial({ color: 0x2c313b, metalness: 0.82, roughness: 0.35 });
  const globeMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a3,
    emissive: 0xffa63d,
    emissiveIntensity: 0.4,
    roughness: 0.2,
  });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.25, 6), iron);
  base.position.y = 0.12;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 6), iron);
  post.position.y = 1.75;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.06), iron);
  arm.position.set(0.24, 3.25, 0);
  const globe = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), globeMat);
  globe.position.set(0.46, 3.0, 0);
  g.add(base, post, arm, globe);
  enableShadows(g);
  return { group: g, globeMat };
}

export function createTreasureChest(isSecret: boolean, shadowTex: THREE.Texture): {
  group: THREE.Group;
  lid: THREE.Mesh;
  lockMat: THREE.MeshStandardMaterial;
  auraRing: THREE.Mesh;
} {
  const group = new THREE.Group();
  addShadowDisc(group, 0.95, shadowTex);
  const wood = new THREE.MeshStandardMaterial({
    color: isSecret ? 0x4b2e5e : 0x6b4226,
    roughness: 0.72,
    metalness: isSecret ? 0.25 : 0.08,
  });
  const trim = new THREE.MeshStandardMaterial({
    color: isSecret ? 0xfacc15 : 0xc89d4c,
    roughness: 0.24,
    metalness: 0.88,
  });
  const lockMat = new THREE.MeshStandardMaterial({
    color: 0xe5b24c,
    emissive: 0xd97706,
    emissiveIntensity: 0.55,
    roughness: 0.2,
    metalness: 0.9,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.62, 0.78), wood);
  body.position.y = 0.31;
  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.39, 0.39, 1.17, 10, 1, false, 0, Math.PI),
    wood,
  );
  lid.rotation.z = Math.PI / 2;
  lid.position.y = 0.62;
  const bandL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.7, 0.82), trim);
  bandL.position.set(-0.36, 0.36, 0);
  const bandR = bandL.clone();
  bandR.position.x = 0.36;
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.1), lockMat);
  lock.position.set(0, 0.54, 0.41);

  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(0.72, 0.92, 24),
    new THREE.MeshBasicMaterial({
      color: isSecret ? 0xfacc15 : 0xf97316,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.05;

  group.add(body, lid, bandL, bandR, lock, auraRing);
  enableShadows(group);
  return { group, lid, lockMat, auraRing };
}

export function createFloorTrap(
  radius: number,
  kind: 'SPIKE' | 'FROST_RUNE' | 'POISON_VENT' = 'SPIKE',
): {
  group: THREE.Group;
  spikes: THREE.Group;
  ringMat: THREE.MeshBasicMaterial;
} {
  const group = new THREE.Group();
  const plateColor = kind === 'FROST_RUNE' ? 0x26384d : kind === 'POISON_VENT' ? 0x293b2d : 0x3b3533;
  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.88, radius * 0.92, 0.08, 8),
    new THREE.MeshStandardMaterial({ color: plateColor, roughness: 0.85, metalness: 0.3 }),
  );
  plate.position.y = 0.04;
  const ringHex = kind === 'FROST_RUNE' ? 0x38bdf8 : kind === 'POISON_VENT' ? 0x4ade80 : 0xef4444;
  const ringMat = new THREE.MeshBasicMaterial({
    color: ringHex,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(radius * 0.72, radius * 0.98, 24), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;

  const spikes = new THREE.Group();
  const spikeMat = new THREE.MeshStandardMaterial({
    color: kind === 'FROST_RUNE' ? 0x7dd3fc : kind === 'POISON_VENT' ? 0x86efac : 0xcbd5e1,
    emissive: kind === 'FROST_RUNE' ? 0x0284c7 : kind === 'POISON_VENT' ? 0x16a34a : 0x000000,
    emissiveIntensity: kind === 'SPIKE' ? 0 : 0.45,
    metalness: kind === 'SPIKE' ? 0.9 : 0.35,
    roughness: 0.25,
  });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const geo =
      kind === 'POISON_VENT'
        ? new THREE.CylinderGeometry(0.08, 0.13, 0.42, 6)
        : new THREE.ConeGeometry(0.11, 0.65, 6);
    const s = new THREE.Mesh(geo, spikeMat);
    s.position.set(Math.cos(a) * radius * 0.42, 0.14, Math.sin(a) * radius * 0.42);
    spikes.add(s);
  }
  spikes.visible = false;
  group.add(plate, ring, spikes);
  return { group, spikes, ringMat };
}

export function createSecretRuneWall(): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x454a5a,
    emissive: 0x6d28d9,
    emissiveIntensity: 0.25,
    roughness: 0.85,
  });
  const slab = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.2, 5.4), wallMat);
  slab.position.y = 1.6;
  const rune = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.85, 6),
    new THREE.MeshBasicMaterial({
      color: 0xa78bfa,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
    }),
  );
  rune.rotation.y = Math.PI / 2;
  rune.position.set(-0.36, 1.8, 0);
  g.add(slab, rune);
  return g;
}

export function createRunicSwitchPillar(): {
  group: THREE.Group;
  orbMat: THREE.MeshStandardMaterial;
  haloMat: THREE.MeshBasicMaterial;
} {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.82, metalness: 0.15 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x8d7b54, roughness: 0.45, metalness: 0.65 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.82, 0.34, 8), stoneMat);
  base.position.y = 0.17;
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.48, 1.15, 8), stoneMat);
  pedestal.position.y = 0.9;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, 0.84), trimMat);
  cap.position.y = 1.54;
  const orbMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.2,
  });
  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), orbMat);
  orb.position.y = 1.98;
  orb.name = 'spin_halo';
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.74, 0.96, 24), haloMat);
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.05;
  group.add(base, pedestal, cap, orb, halo);
  enableShadows(group);
  return { group, orbMat, haloMat };
}

export function createSanctumBarrierGate(): THREE.Group {
  const g = new THREE.Group();
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x2a2f3d, roughness: 0.78, metalness: 0.35 });
  const fieldMat = new THREE.MeshBasicMaterial({
    color: 0x8b5cf6,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.2, 0.6), pillarMat);
  postL.position.set(-3.8, 1.6, 0);
  const postR = postL.clone();
  postR.position.x = 3.8;
  const field = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 2.9), fieldMat);
  field.position.y = 1.5;
  const beam = new THREE.Mesh(
    new THREE.BoxGeometry(7.8, 0.22, 0.22),
    new THREE.MeshBasicMaterial({ color: 0xc084fc }),
  );
  beam.position.y = 2.95;
  g.add(postL, postR, field, beam);
  return g;
}

export function createDungeonAltar(kind: 'RENEWAL' | 'BLOOD'): {
  group: THREE.Group;
  coreMat: THREE.MeshStandardMaterial;
  ringMat: THREE.MeshBasicMaterial;
} {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: kind === 'RENEWAL' ? 0x4b5563 : 0x3b2429,
    roughness: 0.8,
    metalness: 0.12,
  });
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.25, 0.3, 8), stoneMat);
  plinth.position.y = 0.15;
  const table = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.76, 0.9), stoneMat);
  table.position.y = 0.68;
  const basin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.32, 0.26, 8),
    new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.6, roughness: 0.35 }),
  );
  basin.position.y = 1.15;
  const coreHex = kind === 'RENEWAL' ? 0x34d399 : 0xef4444;
  const coreMat = new THREE.MeshStandardMaterial({
    color: coreHex,
    emissive: coreHex,
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });
  const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), coreMat);
  flame.position.y = 1.48;
  flame.name = 'spin_halo';
  const ringMat = new THREE.MeshBasicMaterial({
    color: coreHex,
    transparent: true,
    opacity: 0.44,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.22, 1.46, 24), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  group.add(plinth, table, basin, flame, ring);
  enableShadows(group);
  return { group, coreMat, ringMat };
}

export function createRelicUrn(shadowTex: THREE.Texture): {
  group: THREE.Group;
  body: THREE.Group;
} {
  const group = new THREE.Group();
  addShadowDisc(group, 0.48, shadowTex);
  const body = new THREE.Group();
  const clayMat = new THREE.MeshStandardMaterial({ color: 0x7c5338, roughness: 0.78, metalness: 0.08 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd6b065, roughness: 0.45, metalness: 0.55 });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.58, 10), clayMat);
  pot.position.y = 0.31;
  const bulge = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), clayMat);
  bulge.scale.set(1, 0.82, 1);
  bulge.position.y = 0.34;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 6, 12), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.61;
  body.add(pot, bulge, rim);
  group.add(body);
  enableShadows(group);
  return { group, body };
}

export function createCampsiteModel(kind: 'WAYFARER' | 'BANDIT', shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  addShadowDisc(g, 3.2, shadowTex);

  const wood = new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.88 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x3b2616, roughness: 0.9 });
  const stone = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.88 });
  const canvasMat = new THREE.MeshStandardMaterial({
    color: kind === 'WAYFARER' ? 0xd9c39c : 0x7a2b2b,
    roughness: 0.86,
    side: THREE.DoubleSide,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: kind === 'WAYFARER' ? 0x3b6e52 : 0x2a1f1d,
    roughness: 0.82,
  });
  const fireMat = new THREE.MeshStandardMaterial({
    color: 0xffb347,
    emissive: 0xff5a1f,
    emissiveIntensity: 1.55,
    roughness: 0.25,
  });

  // Stone campfire ring + logs + bright ember flame
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), stone);
    rock.position.set(Math.cos(a) * 0.62, 0.1, Math.sin(a) * 0.62);
    g.add(rock);
  }
  const logA = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.9, 6), darkWood);
  logA.rotation.z = Math.PI / 2;
  logA.rotation.y = 0.55;
  logA.position.y = 0.12;
  const logB = logA.clone();
  logB.rotation.y = -0.55;
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.62, 6), fireMat);
  flame.position.y = 0.4;
  flame.name = 'camp_flame';
  g.add(logA, logB, flame);

  // Two A-frame canvas tents pitched facing the fire
  const buildTent = (px: number, pz: number, rotY: number) => {
    const tent = new THREE.Group();
    tent.position.set(px, 0, pz);
    tent.rotation.y = rotY;
    const prism = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 2.3, 3, 1), canvasMat);
    prism.rotation.x = Math.PI / 2;
    prism.rotation.z = Math.PI / 6;
    prism.scale.set(1.05, 1.0, 0.92);
    prism.position.y = 0.52;
    const ridgePole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.55, 6), wood);
    ridgePole.rotation.x = Math.PI / 2;
    ridgePole.position.y = 1.48;
    const bedroll = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 1.35), trimMat);
    bedroll.position.set(0, 0.07, 0);
    tent.add(prism, ridgePole, bedroll);
    return tent;
  };
  g.add(buildTent(-2.1, -1.6, 0.55));
  if (kind === 'BANDIT') {
    g.add(buildTent(2.2, -1.4, -0.6));
  }

  // Supplies: wooden log bench, barrel & crate
  const logBench = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 1.5, 7), wood);
  logBench.rotation.z = Math.PI / 2;
  logBench.rotation.y = -0.25;
  logBench.position.set(0.3, 0.18, 1.65);
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 0.68), wood);
  crate.position.set(-1.5, 0.31, 1.2);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.28, 0.72, 9), darkWood);
  barrel.position.set(-2.2, 0.36, 0.9);
  g.add(logBench, crate, barrel);

  if (kind === 'WAYFARER') {
    // Tripod cooking kettle over the fire & glowing lantern post
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.3;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.45, 5), darkWood);
      pole.position.set(Math.cos(a) * 0.36, 0.65, Math.sin(a) * 0.36);
      pole.rotation.z = Math.cos(a) * 0.32;
      pole.rotation.x = -Math.sin(a) * 0.32;
      g.add(pole);
    }
    const kettle = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), new THREE.MeshStandardMaterial({ color: 0x2a2f38, metalness: 0.75, roughness: 0.4 }));
    kettle.position.set(0, 0.74, 0);
    g.add(kettle);
  } else {
    // Bandit camp sharpened palisade stakes & red skull pennant
    for (let i = 0; i < 6; i++) {
      const a = -0.8 + i * 0.55;
      const stake = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.65, 6), darkWood);
      stake.position.set(Math.cos(a) * 3.3, 0.75, Math.sin(a) * 3.3);
      stake.rotation.z = -Math.cos(a) * 0.22;
      stake.rotation.x = Math.sin(a) * 0.22;
      g.add(stake);
    }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.9, 6), darkWood);
    pole.position.set(1.3, 1.45, 0.8);
    const banner = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.05, 0.04), canvasMat);
    banner.position.set(1.62, 2.25, 0.8);
    g.add(pole, banner);
  }

  enableShadows(g);
  return g;
}

export function createSteepHillModel(
  radiusX: number,
  radiusZ: number,
  rotY: number,
  height: number,
  groundHex: number,
  treeKind: 'OAK' | 'PINE',
  seed: number,
): THREE.Group {
  const g = new THREE.Group();
  g.rotation.y = rotY;

  const rockMat = new THREE.MeshStandardMaterial({ color: 0x62666f, roughness: 0.92, metalness: 0.06 });
  const darkRockMat = new THREE.MeshStandardMaterial({ color: 0x4b4f58, roughness: 0.94, metalness: 0.08 });
  const turfMat = new THREE.MeshStandardMaterial({ color: groundHex, roughness: 0.9 });
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x563923, roughness: 0.9 });
  const foliageMat = new THREE.MeshStandardMaterial({
    color: treeKind === 'PINE' ? 0x264e32 : 0x3b6e38,
    roughness: 0.86,
  });

  // Base turf collar + steep stepped cliff body (un-climbable crag silhouette)
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.08, height * 0.24, 12), turfMat);
  collar.scale.set(radiusX * 0.96, 1, radiusZ * 0.96);
  collar.position.y = height * 0.1;

  const lowerCliff = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.92, height * 0.48, 10), rockMat);
  lowerCliff.scale.set(radiusX * 0.92, 1, radiusZ * 0.92);
  lowerCliff.position.y = height * 0.34;

  const upperCliff = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.72, height * 0.46, 9), darkRockMat);
  upperCliff.scale.set(radiusX * 0.88, 1, radiusZ * 0.88);
  upperCliff.position.y = height * 0.74;

  const capTurf = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.44, height * 0.14, 9), turfMat);
  capTurf.scale.set(radiusX * 0.86, 1, radiusZ * 0.86);
  capTurf.position.y = height * 0.97;

  g.add(collar, lowerCliff, upperCliff, capTurf);

  // Perimeter granite crag boulders & rock ribs around base so edges look rugged
  const rockCount = 9;
  for (let i = 0; i < rockCount; i++) {
    const a = (i / rockCount) * Math.PI * 2 + (seed % 7) * 0.2;
    const distScale = 0.84 + ((i + seed) % 3) * 0.06;
    const rx = Math.cos(a) * radiusX * distScale;
    const rz = Math.sin(a) * radiusZ * distScale;
    const rw = 1.6 + ((i * 3 + seed) % 4) * 0.55;
    const rh = height * (0.28 + ((i + seed) % 3) * 0.11);
    const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(rw, 0), i % 2 === 0 ? rockMat : darkRockMat);
    boulder.scale.set(1.1, rh / rw, 0.95);
    boulder.position.set(rx, rh * 0.38, rz);
    boulder.rotation.set(((seed + i) % 5) * 0.15, a, 0.12);
    g.add(boulder);
  }

  // Summit spire boulders & 2-3 gnarled ridge trees perched on top
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + (seed % 5) * 0.4;
    const px = Math.cos(a) * radiusX * 0.24;
    const pz = Math.sin(a) * radiusZ * 0.24;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.8, 6), barkMat);
    trunk.position.set(px, height + 0.8, pz);
    g.add(trunk);
    if (treeKind === 'PINE') {
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.05, 2.0, 6), foliageMat);
      c1.position.set(px, height + 2.2, pz);
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.6, 6), foliageMat);
      c2.position.set(px, height + 3.2, pz);
      g.add(c1, c2);
    } else {
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 1), foliageMat);
      crown.position.set(px, height + 2.1, pz);
      g.add(crown);
    }
  }

  enableShadows(g);
  return g;
}

export function createHomesteadEstate(
  tier: 1 | 2 | 3,
  shadowTex: THREE.Texture,
  houseStyle: HomesteadHouseStyle = 'COTTAGE',
): THREE.Group {
  const g = new THREE.Group();

  const cobbleMat = new THREE.MeshStandardMaterial({ color: 0x6f685c, roughness: 0.9 });
  const plasterMat = new THREE.MeshStandardMaterial({
    color: houseStyle === 'HARBOR_LODGE' ? 0xcfc4b0 : 0xdccbb0,
    roughness: 0.86,
  });
  const timberMat = new THREE.MeshStandardMaterial({
    color: houseStyle === 'HARBOR_LODGE' ? 0x4b3b2d : 0x563923,
    roughness: 0.84,
  });
  const roofHex =
    houseStyle === 'STONE_VILLA'
      ? 0x334155
      : houseStyle === 'HARBOR_LODGE'
        ? 0x264e6e
        : houseStyle === 'TIMBER_MANOR'
          ? 0x6f3224
          : tier === 3
            ? 0x2c4b6e
            : tier === 2
              ? 0x5c3424
              : 0x7c482b;
  const roofMat = new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.76, metalness: 0.06 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x5b616b, roughness: 0.9 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a846, metalness: 0.7, roughness: 0.3 });
  const fireMat = new THREE.MeshStandardMaterial({
    color: 0xffb347,
    emissive: 0xff5a1f,
    emissiveIntensity: 1.7,
    roughness: 0.2,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xffdf9e,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.9,
    roughness: 0.3,
  });

  // Ground courtyard lawn + central flagstone walkway
  const courtyard = new THREE.Mesh(
    new THREE.CylinderGeometry(13.5, 13.8, 0.22, 28),
    new THREE.MeshStandardMaterial({ color: 0x4c6e3c, roughness: 0.94 }),
  );
  courtyard.position.y = -0.11;
  g.add(courtyard);

  const walkway = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 13.5), cobbleMat);
  walkway.position.set(0, 0.02, 2.8);
  g.add(walkway);

  // Homestead House Geometry scaled by Tier & Architecture Style
  const cw = tier === 3 ? 9.4 : tier === 2 ? 7.8 : 6.4;
  const ch =
    houseStyle === 'TIMBER_MANOR'
      ? tier === 3 ? 4.8 : 3.9
      : tier === 3 ? 4.1 : tier === 2 ? 3.4 : 2.9;
  const cd = tier === 3 ? 5.2 : 4.5;

  const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(cw + 0.6, 0.58, cd + 0.6), stoneMat);
  basePlinth.position.set(0, 0.29, -6.5);
  const bodyMat = houseStyle === 'STONE_VILLA' || tier === 3 ? stoneMat : plasterMat;
  const cottageBody = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, cd), bodyMat);
  cottageBody.position.set(0, 0.58 + ch / 2, -6.5);
  g.add(basePlinth, cottageBody);

  // Timber frame trim or Stone Villa corner pilasters
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(cw + 0.18, 0.22, cd + 0.18), timberMat);
  topBeam.position.set(0, 0.58 + ch, -6.5);
  g.add(topBeam);

  if (houseStyle === 'TIMBER_MANOR') {
    const jetty = new THREE.Mesh(new THREE.BoxGeometry(cw + 0.45, 0.2, cd + 0.45), timberMat);
    jetty.position.set(0, 0.58 + ch * 0.52, -6.5);
    const dormer = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 1.5), plasterMat);
    dormer.position.set(0, 0.58 + ch + 0.65, -6.5 + cd * 0.32);
    const dormerRoof = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.9, 4), roofMat);
    dormerRoof.rotation.y = Math.PI / 4;
    dormerRoof.position.set(0, 0.58 + ch + 1.45, -6.5 + cd * 0.32);
    g.add(jetty, dormer, dormerRoof);
  } else if (houseStyle === 'STONE_VILLA') {
    for (const tx of [-cw / 2, cw / 2]) {
      const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.82, ch + 1.5, 8), stoneMat);
      turret.position.set(tx, (ch + 1.5) / 2, -6.5 + cd / 2);
      const tCap = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.2, 8), roofMat);
      tCap.position.set(tx, ch + 2.0, -6.5 + cd / 2);
      g.add(turret, tCap);
    }
  } else if (houseStyle === 'HARBOR_LODGE') {
    const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(cw + 0.5, 0.24, 1.6), timberMat);
    porchDeck.position.set(0, 0.45, -6.5 + cd / 2 + 0.8);
    const porchAwning = new THREE.Mesh(new THREE.BoxGeometry(cw + 0.4, 0.16, 1.55), roofMat);
    porchAwning.position.set(0, 2.55, -6.5 + cd / 2 + 0.78);
    porchAwning.rotation.x = 0.22;
    g.add(porchDeck, porchAwning);
    for (const px of [-cw * 0.38, -1.2, 1.2, cw * 0.38]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 2.05, 8), timberMat);
      col.position.set(px, 1.55, -6.5 + cd / 2 + 1.35);
      g.add(col);
    }
  }

  // Pitched roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(cw * 0.72, ch * 0.78, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.08, 1, (cd / cw) * 1.15);
  roof.position.set(0, 0.58 + ch + ch * 0.34, -6.5);
  g.add(roof);

  // Chimney + warm hearth glow
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.95, ch + 2.1, 0.95), stoneMat);
  chimney.position.set(-cw * 0.32, (ch + 2.1) / 2, -6.8);
  g.add(chimney);

  // Timber porch door & warm glowing windows with wooden shutters
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.0, 0.18), timberMat);
  door.position.set(0, 1.35, -6.5 + cd / 2 + 0.05);
  g.add(door);
  for (const wx of [-cw * 0.28, cw * 0.28]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.16), windowMat);
    win.position.set(wx, 2.0, -6.5 + cd / 2 + 0.04);
    const shutter = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.2, 0.22), timberMat);
    shutter.position.set(wx, 1.5, -6.5 + cd / 2 + 0.14);
    g.add(win, shutter);
  }

  // Interactive Outdoor Stone Hearth Fireplace on porch left-center (0, -3.1)
  const hearth = new THREE.Group();
  hearth.position.set(0, 0, -3.1);
  const hearthBase = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.2, 0.35, 10), stoneMat);
  hearthBase.position.y = 0.17;
  const emberLog = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.9, 6), timberMat);
  emberLog.rotation.z = Math.PI / 2;
  emberLog.position.y = 0.4;
  const hearthFlame = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.78, 7), fireMat);
  hearthFlame.position.y = 0.72;
  hearthFlame.name = 'camp_flame';
  hearth.add(hearthBase, emberLog, hearthFlame);
  addShadowDisc(hearth, 1.3, shadowTex);
  g.add(hearth);

  // Carpentry & Crafting Workbench (-4.1, -2.5)
  const bench = new THREE.Group();
  bench.position.set(-4.1, 0, -2.5);
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 0.95), timberMat);
  tableTop.position.y = 0.86;
  const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 0.35), stoneMat);
  anvil.position.set(0.45, 1.08, 0);
  for (const lx of [-0.75, 0.75]) {
    for (const lz of [-0.32, 0.32]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.85, 0.12), timberMat);
      leg.position.set(lx, 0.42, lz);
      bench.add(leg);
    }
  }
  bench.add(tableTop, anvil);
  addShadowDisc(bench, 1.1, shadowTex);
  g.add(bench);

  // Homestead Vault Storage Chest (4.1, -2.5)
  const chest = new THREE.Group();
  chest.position.set(4.1, 0, -2.5);
  const chestBody = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.72, 0.82), timberMat);
  chestBody.position.y = 0.36;
  const chestLid = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 1.32, 8, 1, false, 0, Math.PI), timberMat);
  chestLid.rotation.z = Math.PI / 2;
  chestLid.position.y = 0.72;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.12, 0.88), brassMat);
  trim.position.y = 0.7;
  chest.add(chestBody, chestLid, trim);
  addShadowDisc(chest, 0.95, shadowTex);
  g.add(chest);

  // Return Waygate Arch at south edge (0, 9.4)
  const gate = new THREE.Group();
  gate.position.set(0, 0, 9.4);
  const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.7, 0.55), stoneMat);
  pillarL.position.set(-1.35, 1.35, 0);
  const pillarR = pillarL.clone();
  pillarR.position.x = 1.35;
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.45, 0.7), stoneMat);
  lintel.position.set(0, 2.75, 0);
  const portalGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 2.35),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42, side: THREE.DoubleSide }),
  );
  portalGlow.position.set(0, 1.35, 0);
  gate.add(pillarL, pillarR, lintel, portalGlow);
  g.add(gate);

  // Courtyard perimeter fence posts
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    if (Math.sin(a) > 0.82 && Math.abs(Math.cos(a)) < 0.32) continue; // opening near exit gate
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.95, 0.22), timberMat);
    post.position.set(Math.cos(a) * 11.4, 0.47, Math.sin(a) * 10.6);
    g.add(post);
  }

  enableShadows(g);
  return g;
}

export function createHomesteadPlotMesh(params: {
  cropColorHex: number;
  stage: 'EMPTY' | 'SEEDLING' | 'SPROUT' | 'BLOOM' | 'RIPE';
  watered: boolean;
  unlocked: boolean;
}): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    color: params.unlocked ? 0x6b472b : 0x3f3c38,
    roughness: 0.86,
  });
  const soilMat = new THREE.MeshStandardMaterial({
    color: !params.unlocked ? 0x4b4a45 : params.watered ? 0x3a2516 : 0x6c4c33,
    roughness: 0.95,
  });

  // Raised garden bed frame
  const bed = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 2.1), woodMat);
  bed.position.y = 0.11;
  const soil = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.24, 1.86), soilMat);
  soil.position.y = 0.12;
  g.add(bed, soil);

  if (!params.unlocked || params.stage === 'EMPTY') {
    enableShadows(g);
    return g;
  }

  const stemMat = new THREE.MeshStandardMaterial({ color: 0x3f8f47, roughness: 0.8 });
  const cropMat = new THREE.MeshStandardMaterial({
    color: params.cropColorHex,
    emissive: params.stage === 'RIPE' ? params.cropColorHex : 0x000000,
    emissiveIntensity: params.stage === 'RIPE' ? 0.35 : 0,
    roughness: 0.6,
  });

  const offsets: [number, number][] = [
    [-0.45, -0.45],
    [0.45, -0.45],
    [-0.45, 0.45],
    [0.45, 0.45],
  ];
  const stemHeight =
    params.stage === 'SEEDLING' ? 0.18 : params.stage === 'SPROUT' ? 0.38 : params.stage === 'BLOOM' ? 0.58 : 0.72;

  for (const [ox, oz] of offsets) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, stemHeight, 6), stemMat);
    stem.position.set(ox, 0.22 + stemHeight / 2, oz);
    g.add(stem);

    if (params.stage === 'BLOOM' || params.stage === 'RIPE') {
      const top = new THREE.Mesh(
        new THREE.DodecahedronGeometry(params.stage === 'RIPE' ? 0.19 : 0.13, 0),
        cropMat,
      );
      top.position.set(ox, 0.24 + stemHeight, oz);
      g.add(top);
    } else if (params.stage === 'SPROUT') {
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.1), stemMat);
      leaf.position.set(ox, 0.22 + stemHeight, oz);
      g.add(leaf);
    }
  }

  enableShadows(g);
  return g;
}

export function createHomesteadFurnitureMesh(templateId: string): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x6b472b, roughness: 0.85 });
  const stone = new THREE.MeshStandardMaterial({ color: 0x646b78, roughness: 0.9 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xd9a846, metalness: 0.65, roughness: 0.35 });

  if (templateId === 'wooden_chair') {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.1, 0.65), wood);
    seat.position.y = 0.48;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.1), wood);
    back.position.set(0, 0.84, -0.28);
    for (const lx of [-0.26, 0.26]) {
      for (const lz of [-0.26, 0.26]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.08), wood);
        leg.position.set(lx, 0.24, lz);
        g.add(leg);
      }
    }
    g.add(seat, back);
  } else if (templateId === 'oak_chest') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.56, 0.62), wood);
    box.position.y = 0.28;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.1, 0.64), brass);
    band.position.y = 0.52;
    g.add(box, band);
  } else if (templateId === 'hearth_brazier') {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.28, 0.45, 8), brass);
    bowl.position.y = 0.45;
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, 0.3, 8), stone);
    ped.position.y = 0.15;
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.52, 6),
      new THREE.MeshStandardMaterial({ color: 0xffb347, emissive: 0xff5a1f, emissiveIntensity: 1.6 }),
    );
    flame.position.y = 0.82;
    g.add(ped, bowl, flame);
  } else if (templateId === 'garden_well') {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.9, 0.72, 12), stone);
    rim.position.y = 0.36;
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.68, 0.06, 12),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2 }),
    );
    water.position.y = 0.62;
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.4, 0.12), wood);
    postL.position.set(-0.72, 1.0, 0);
    const postR = postL.clone();
    postR.position.x = 0.72;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.0, 0.55, 4), wood);
    cap.rotation.y = Math.PI / 4;
    cap.position.y = 1.9;
    g.add(rim, water, postL, postR, cap);
  } else {
    // lantern_post default
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 2.2, 6), stone);
    pole.position.y = 1.1;
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.42, 0.32),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.3 }),
    );
    lamp.position.y = 2.25;
    g.add(pole, lamp);
  }
  enableShadows(g);
  return g;
}


