import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RotateCw, Shield } from 'lucide-react';
import { applyHeroGearVisual, createAdventurerModel, type HeroModelRefs } from '../game/models';
import type { GearVisual } from '../shared/protocol';

interface HeroPreview3DProps {
  gearVisual: GearVisual;
  ghostMode?: boolean;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createRadialShadowTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, 'rgba(0,0,0,0.55)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function HeroPreview3D({ gearVisual, ghostMode = false }: HeroPreview3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HeroModelRefs | null>(null);
  const gearRef = useRef(gearVisual);
  const ghostRef = useRef(ghostMode);
  const rotYRef = useRef(0.32);
  const dragRef = useRef<{ active: boolean; lastX: number }>({ active: false, lastX: 0 });
  const [webglFailed, setWebglFailed] = useState(false);

  gearRef.current = gearVisual;
  ghostRef.current = ghostMode;

  useEffect(() => {
    const host = mountRef.current;
    if (!host) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.75));
    const initW = Math.max(120, host.clientWidth || 160);
    const initH = Math.max(160, host.clientHeight || 200);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.setSize(initW, initH, false);
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(32, initW / initH, 0.1, 20);
    camera.position.set(0, 1.28, 3.85);
    camera.lookAt(0, 0.92, 0);

    const hemi = new THREE.HemisphereLight(0xcfe4ff, 0x382b1d, 0.95);
    const keyLight = new THREE.DirectionalLight(0xffe8c2, 1.85);
    keyLight.position.set(2.8, 4.2, 3.6);
    const rimLight = new THREE.DirectionalLight(0x7cb8ff, 0.9);
    rimLight.position.set(-2.8, 2.4, -2.5);
    scene.add(hemi, keyLight, rimLight);

    const pedestalGeo = new THREE.CylinderGeometry(0.76, 0.86, 0.12, 24);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0x262b38,
      metalness: 0.42,
      roughness: 0.52,
    });
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.y = -0.06;
    const trimGeo = new THREE.TorusGeometry(0.76, 0.025, 8, 32);
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xc99c47,
      metalness: 0.85,
      roughness: 0.25,
    });
    const trim = new THREE.Mesh(trimGeo, trimMat);
    trim.rotation.x = Math.PI / 2;
    trim.position.y = 0.0;
    scene.add(pedestal, trim);

    const shadowTex = createRadialShadowTex();
    const hero = createAdventurerModel(gearRef.current.cloakColor, shadowTex, true);
    hero.ring.visible = false;
    applyHeroGearVisual(hero, gearRef.current);
    scene.add(hero.root);
    heroRef.current = hero;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let resizeRafId = 0;
    let disposed = false;
    let lastW = initW;
    let lastH = initH;

    const ro = new ResizeObserver(() => {
      if (disposed) return;
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      resizeRafId = requestAnimationFrame(() => {
        resizeRafId = 0;
        if (disposed) return;
        const cw = host.clientWidth;
        const ch = host.clientHeight;
        if (cw <= 0 || ch <= 0) return;
        const w = Math.max(120, cw);
        const h = Math.max(160, ch);
        if (w === lastW && h === lastH) return;
        lastW = w;
        lastH = h;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      });
    });
    ro.observe(host);

    const clock = new THREE.Clock();

    const applyGhostState = (ghost: boolean) => {
      for (const m of hero.ghostMats) {
        m.transparent = ghost;
        m.opacity = ghost ? 0.45 : 1.0;
      }
    };
    applyGhostState(ghostRef.current);

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = typeof gl.fenceSync === 'function' ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 8);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.08, clock.getDelta());
      const t = clock.elapsedTime;
      const ms = gearRef.current.moveStyle || 'HEROIC_STRIDE';
      if (!dragRef.current.active) {
        rotYRef.current += dt * 0.25;
      }
      hero.root.rotation.y = rotYRef.current;
      if (ms === 'ARCANE_GLIDE') {
        hero.body.position.y = 0.14 + Math.sin(t * 2.8) * 0.055;
        hero.leftLeg.rotation.x = 0.12 + Math.sin(t * 2.1) * 0.08;
        hero.rightLeg.rotation.x = 0.22 - Math.sin(t * 2.1) * 0.08;
        hero.leftArm.rotation.x = -0.2 + Math.sin(t * 2.2) * 0.08;
        hero.rightArm.rotation.x = -0.18 + Math.cos(t * 2.2) * 0.08;
        hero.cloak.rotation.x = 0.34 + Math.sin(t * 2.6) * 0.06;
      } else if (ms === 'SWIFT_SCOUT') {
        const s = Math.sin(t * 5.8);
        hero.body.position.y = Math.abs(s) * 0.05;
        hero.leftLeg.rotation.x = s * 0.32;
        hero.rightLeg.rotation.x = -s * 0.32;
        hero.leftArm.rotation.x = -s * 0.24;
        hero.rightArm.rotation.x = s * 0.22;
        hero.cloak.rotation.x = 0.28 + s * 0.07;
      } else if (ms === 'HEAVY_MARCH') {
        const s = Math.sin(t * 3.4);
        hero.body.position.y = Math.abs(s) * 0.025;
        hero.leftLeg.rotation.x = s * 0.18;
        hero.rightLeg.rotation.x = -s * 0.18;
        hero.leftArm.rotation.x = -0.1 - s * 0.12;
        hero.rightArm.rotation.x = s * 0.12;
        hero.cloak.rotation.x = 0.16 + Math.sin(t * 1.9) * 0.025;
      } else {
        hero.body.position.y = Math.sin(t * 2.4) * 0.018;
        hero.leftLeg.rotation.x = 0;
        hero.rightLeg.rotation.x = 0;
        hero.leftArm.rotation.x = Math.sin(t * 1.8) * 0.04;
        hero.rightArm.rotation.x = -Math.sin(t * 1.8) * 0.04;
        hero.cloak.rotation.x = 0.16 + Math.sin(t * 2.1) * 0.03;
      }
      hero.headGroup.rotation.y = Math.sin(t * 0.9) * 0.08;
      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      window.clearTimeout(frameId);
      ro.disconnect();
      heroRef.current = null;
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => m.dispose());
        }
      });
      shadowTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    applyHeroGearVisual(hero, gearVisual);
    for (const m of hero.ghostMats) {
      m.transparent = ghostMode;
      m.opacity = ghostMode ? 0.45 : 1.0;
    }
  }, [gearVisual, ghostMode]);

  if (webglFailed) {
    return (
      <div className="flex h-full min-h-[175px] w-full flex-col items-center justify-center rounded border border-[#b08e52]/20 bg-[#0e1118] p-2 text-center">
        <div
          className="mb-2 flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#b08e52]/60"
          style={{ backgroundColor: gearVisual.cloakColor }}
        >
          <Shield className="h-7 w-7 text-[#F4EFE2]" />
        </div>
        <span className="text-[10px] text-[#9BA3B4]">{gearVisual.armorStyle}</span>
      </div>
    );
  }

  return (
    <div className="relative h-full min-h-[188px] w-full overflow-hidden rounded border border-[#b08e52]/25 bg-gradient-to-b from-[#161b27] via-[#10141d] to-[#0a0c11]">
      <div
        ref={mountRef}
        onPointerDown={(e) => {
          dragRef.current = { active: true, lastX: e.clientX };
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active) return;
          const dx = e.clientX - dragRef.current.lastX;
          dragRef.current.lastX = e.clientX;
          rotYRef.current += dx * 0.015;
        }}
        onPointerUp={() => {
          dragRef.current.active = false;
        }}
        onPointerCancel={() => {
          dragRef.current.active = false;
        }}
        className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
        title="Drag to rotate character"
      />
      <button
        type="button"
        onClick={() => {
          rotYRef.current = 0.32;
        }}
        title="Reset angle"
        className="absolute right-1.5 top-1.5 rounded bg-[#14171f]/80 p-1 text-[#9BA3B4] hover:text-[#E5B24C]"
      >
        <RotateCw className="h-3 w-3" />
      </button>
      <div className="pointer-events-none absolute inset-x-0 bottom-1 text-center text-[9px] text-[#8E96A8]">
        Drag to rotate
      </div>
    </div>
  );
}
