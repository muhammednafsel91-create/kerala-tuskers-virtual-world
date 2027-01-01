import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { createContactShadowTexture, createJerseyTextures } from "./textures.js";

/**
 * Upgraded Kerala Tuskers FC character with sculpted facial features (ears, styled hair,
 * eyebrows, blinking eyes with sclera & pupils, nose, mouth), official matte-black & gold
 * #10 jersey, dark athletic pants, and white sneakers — plus zero-404 auto-loader for
 * `./ktfc_character_casual.glb` if present.
 */
export function createPlayer(scene) {
  const player = new THREE.Group();
  player.name = "KTFCPlayer";
  // Spawn outside/south of the Grand Entrance Arch (z=232), facing North (-Z) straight toward the city gate
  player.position.set(0, 0.04, 254);

  const fallback = new THREE.Group();
  player.add(fallback);

  const skinMat = new THREE.MeshStandardMaterial({ color: "#a56c4b", roughness: 0.62, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: "#171412", roughness: 0.85, metalness: 0.05 });
  const scleraMat = new THREE.MeshStandardMaterial({ color: "#f7f6f2", roughness: 0.25 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: "#141110", roughness: 0.15 });
  const lipMat = new THREE.MeshStandardMaterial({ color: "#7a4434", roughness: 0.6 });
  const blackJerseyMat = new THREE.MeshStandardMaterial({ color: "#141617", roughness: 0.78, metalness: 0.05 });
  const goldMat = new THREE.MeshStandardMaterial({ color: "#d4af37", roughness: 0.3, metalness: 0.72 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: "#17191b", roughness: 0.82, metalness: 0.04 });
  const sneakerMat = new THREE.MeshPhysicalMaterial({ color: "#f2f1ed", roughness: 0.34, clearcoat: 0.45 });

  const jerseyTex = createJerseyTextures();
  const frontMat = new THREE.MeshStandardMaterial({ map: jerseyTex.front, roughness: 0.76, metalness: 0.06 });
  const backMat = new THREE.MeshStandardMaterial({ map: jerseyTex.back, roughness: 0.76, metalness: 0.06 });

  const add = (parent, geo, mat, x, y, z) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // Realistic 1.75m athletic proportions: slim torso + rounded shoulders + tapered waist
  const torso = add(fallback, new THREE.BoxGeometry(0.36, 0.46, 0.20), [
    blackJerseyMat, blackJerseyMat, blackJerseyMat, blackJerseyMat, backMat, frontMat,
  ], 0, 1.18, 0);
  // Smooth rounded shoulder bridge to eliminate boxy silhouette
  const shoulderBridge = add(fallback, new THREE.CapsuleGeometry(0.088, 0.26, 6, 12), blackJerseyMat, 0, 1.375, 0);
  shoulderBridge.rotation.z = Math.PI / 2;
  shoulderBridge.scale.set(1.0, 1.0, 1.08);
  // Neck & subtle gold collar
  add(fallback, new THREE.CylinderGeometry(0.056, 0.068, 0.11, 10), skinMat, 0, 1.465, 0);
  add(fallback, new THREE.TorusGeometry(0.082, 0.018, 8, 16), goldMat, 0, 1.43, 0).rotation.x = Math.PI / 2;

  // Sculpted Head & Face (front faces -Z, crown height ~1.75m!)
  const head = new THREE.Group();
  head.position.set(0, 1.62, 0);
  fallback.add(head);

  // Proportional oval cranium (~0.112m radius x 1.12 = 0.125m -> top of skull = 1.745m)
  const skull = add(head, new THREE.SphereGeometry(0.114, 20, 16), skinMat, 0, 0, 0);
  skull.scale.set(0.90, 1.10, 0.98);

  // Ears
  for (const sx of [-1, 1]) {
    const ear = add(head, new THREE.SphereGeometry(0.026, 8, 6), skinMat, sx * 0.102, 0.0, 0.006);
    ear.scale.set(0.52, 1.15, 0.8);
  }

  // Styled dark hair (top sweep + side/back fade)
  const hairCap = add(head, new THREE.SphereGeometry(0.119, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat, 0, 0.018, 0.008);
  hairCap.scale.set(0.96, 1.06, 1.02);
  hairCap.rotation.x = 0.22;
  const quiff = add(head, new THREE.SphereGeometry(0.06, 10, 8), hairMat, -0.01, 0.098, -0.056);
  quiff.scale.set(1.38, 0.62, 1.08);
  quiff.rotation.x = -0.35;

  // Eyebrows
  for (const sx of [-1, 1]) {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.009, 0.012), hairMat);
    brow.position.set(sx * 0.038, 0.04, -0.104);
    brow.rotation.z = sx * -0.08;
    head.add(brow);
  }

  // Blinking eyes
  const eyelids = [];
  for (const sx of [-1, 1]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), scleraMat);
    sclera.position.set(sx * 0.038, 0.016, -0.10);
    sclera.scale.set(1.05, 0.86, 0.55);
    head.add(sclera);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 6), pupilMat);
    pupil.position.set(sx * 0.038, 0.016, -0.108);
    pupil.scale.set(1, 1, 0.45);
    head.add(pupil);

    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.032, 0.012), skinMat);
    lid.position.set(sx * 0.038, 0.032, -0.108);
    lid.scale.y = 0.01;
    head.add(lid);
    eyelids.push(lid);
  }

  // Nose & mouth
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.036, 8), skinMat);
  nose.rotation.x = -Math.PI * 0.48;
  nose.position.set(0, -0.008, -0.114);
  head.add(nose);

  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.008, 0.01), lipMat);
  mouth.position.set(0, -0.046, -0.104);
  head.add(mouth);

  // Tapered pelvis / waistband
  add(fallback, new THREE.CylinderGeometry(0.156, 0.145, 0.14, 14), pantsMat, 0, 0.90, 0);

  // Slim proportional arms (jersey sleeves + gold cuffs + forearms + hands)
  const arms = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(s * 0.228, 1.375, 0);
    add(arm, new THREE.CapsuleGeometry(0.05, 0.16, 5, 10), blackJerseyMat, 0, -0.10, 0);
    add(arm, new THREE.TorusGeometry(0.048, 0.01, 6, 12), goldMat, 0, -0.195, 0).rotation.x = Math.PI / 2;
    add(arm, new THREE.CapsuleGeometry(0.039, 0.21, 5, 10), skinMat, 0, -0.33, 0);
    add(arm, new THREE.SphereGeometry(0.043, 8, 7), skinMat, 0, -0.47, 0);
    fallback.add(arm);
    arms.push(arm);
  }

  // Proportional legs (hip y = 0.85 -> sneaker soles flush at y = 0.0!)
  const legs = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(s * 0.092, 0.85, 0);
    add(leg, new THREE.CapsuleGeometry(0.068, 0.62, 6, 10), pantsMat, 0, -0.39, 0);
    add(leg, new THREE.BoxGeometry(0.106, 0.072, 0.23), sneakerMat, 0, -0.80, -0.05);
    add(leg, new THREE.BoxGeometry(0.11, 0.018, 0.24), goldMat, 0, -0.84, -0.05);
    fallback.add(leg);
    legs.push(leg);
  }

  // Soft radial grounding shadow
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 1.4),
    new THREE.MeshStandardMaterial({
      color: "#000000", map: createContactShadowTexture(),
      transparent: true, depthWrite: false, opacity: 0.58, roughness: 1.0,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.05;
  scene.add(contactShadow);
  scene.add(player);

  // Auto-load hook for optional ./ktfc_character_casual.glb (zero 404 console error when absent)
  let mixer = null, customModel = null, walkBones = [], modelBaseY = 0, activeState = "";
  const actions = {};

  (async () => {
    try {
      const res = await fetch("./api/optional-model", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (!data?.characterGlb) return;
      new GLTFLoader().load(
        data.characterGlb,
        (gltf) => {
          const model = gltf.scene;
          model.updateMatrixWorld(true);
          const bounds = new THREE.Box3().setFromObject(model);
          const size = bounds.getSize(new THREE.Vector3());
          const center = bounds.getCenter(new THREE.Vector3());
          const scale = 1.75 / Math.max(size.y, 0.001);
          model.scale.setScalar(scale);
          model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
          model.rotation.y = Math.PI;
          walkBones = [];
          model.traverse((obj) => {
            if (obj.isMesh) { obj.castShadow = true; obj.receiveShadow = true; }
            if (obj.isBone) {
              const n = obj.name.toLowerCase().replace(/[^a-z]/g, "");
              const side = n.includes("left") || /^(lupper|lfore|larm|lthigh|lleg|lcalf|lshin|lhip)/.test(n) ? "left"
                : n.includes("right") || /^(rupper|rfore|rarm|rthigh|rleg|rcalf|rshin|rhip)/.test(n) ? "right" : "";
              if (!side) return;
              const isLeg = /(upleg|thigh|upperleg|hip)/.test(n);
              const isArm = /(upperarm|arm|forearm)/.test(n);
              const isLower = /(calf|shin|lowerleg|leg)/.test(n);
              if (isLeg || isArm || isLower) walkBones.push({ bone: obj, side, kind: isArm ? "arm" : isLower ? "lower" : "leg", rest: obj.rotation.x });
            }
          });
          const clips = gltf.animations || [];
          if (!clips.some((c) => /walk|locomotion|move|run|sprint/i.test(c.name)) && walkBones.length < 4) return;
          fallback.visible = false;
          player.add(model);
          customModel = model;
          modelBaseY = model.position.y;
          if (clips.length) {
            mixer = new THREE.AnimationMixer(model);
            for (const clip of clips) {
              const nm = clip.name.toLowerCase();
              const st = /run|sprint/.test(nm) ? "run" : /walk|move|locomotion/.test(nm) ? "walk" : /idle|stand|breath/.test(nm) ? "idle" : "extra";
              if (st !== "extra" && !actions[st]) actions[st] = mixer.clipAction(clip);
            }
            const first = actions.idle || actions.walk || actions.run;
            if (first) { first.play(); activeState = first === actions.walk ? "walk" : first === actions.run ? "run" : "idle"; }
          }
        },
        undefined,
        () => {},
      );
    } catch {
      // Static fallback silently active
    }
  })();

  // Lightweight ground dust puff pool triggered on soft landing & jump takeoff
  const dustCount = 14;
  const dustGeo = new THREE.SphereGeometry(0.11, 6, 5);
  const dustMat = new THREE.MeshStandardMaterial({
    color: "#c8b99e",
    transparent: true,
    opacity: 0.45,
    roughness: 0.95,
    depthWrite: false,
  });
  const dustInst = new THREE.InstancedMesh(dustGeo, dustMat, dustCount);
  dustInst.frustumCulled = false;
  const dustDummy = new THREE.Object3D();
  const dusts = Array.from({ length: dustCount }, () => ({
    life: 0, maxLife: 0.45, x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0,
  }));
  dusts.forEach((_, i) => {
    dustDummy.position.set(0, -10, 0);
    dustDummy.scale.setScalar(0.001);
    dustDummy.updateMatrix();
    dustInst.setMatrixAt(i, dustDummy.matrix);
  });
  dustInst.instanceMatrix.needsUpdate = true;
  scene.add(dustInst);

  function spawnDustPuff(px, py, pz, strength = 1.0) {
    for (let i = 0; i < dustCount; i++) {
      const ang = (i / dustCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const spd = (1.1 + Math.random() * 1.4) * strength;
      const p = dusts[i];
      p.life = 0.34 + Math.random() * 0.22;
      p.maxLife = p.life;
      p.x = px + Math.cos(ang) * 0.14;
      p.y = py + 0.08;
      p.z = pz + Math.sin(ang) * 0.14;
      p.vx = Math.cos(ang) * spd;
      p.vy = 0.45 + Math.random() * 0.55;
      p.vz = Math.sin(ang) * spd;
    }
  }

  let dustPtr = 0;
  function emitFootstepDust(px, py, pz, strength = 0.55) {
    const n = 3;
    for (let i = 0; i < n; i++) {
      const p = dusts[dustPtr];
      dustPtr = (dustPtr + 1) % dustCount;
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.45 + Math.random() * 0.7) * strength;
      p.life = 0.26 + Math.random() * 0.14;
      p.maxLife = p.life;
      p.x = px + Math.cos(ang) * 0.18;
      p.y = py + 0.06;
      p.z = pz + Math.sin(ang) * 0.18;
      p.vx = Math.cos(ang) * spd;
      p.vy = 0.25 + Math.random() * 0.35;
      p.vz = Math.sin(ang) * spd;
    }
  }

  let emoteBlend = 0;
  let lastStrideSign = 0;

  return {
    group: player,
    spawnDustPuff,
    emitFootstepDust,
    update(dt, elapsed, moving, sprinting, groundY = 0.04, emote = null, jumpMeta = null, onFootstep = null) {
      if (mixer) mixer.update(dt);
      const freq = sprinting ? 13.0 : 9.4;
      const stride = moving ? Math.sin(elapsed * freq) * (sprinting ? 1.0 : 0.72) : Math.sin(elapsed * 2.0) * 0.025;

      const phase = jumpMeta?.phase || "ground"; // "ground" | "crouch" | "air" | "land"
      const crouchFactor = jumpMeta?.crouchFactor || 0; // 0..1
      const airVy = jumpMeta?.vy || 0;

      // Character faces -Z (away from behind-the-back camera).
      // Right-hand rule on rotateX: +rx swings hanging arms (0,-L,0) FORWARD toward -Z; -rx tilts UP torso (+Y) FORWARD toward -Z.
      let targetLegLx = stride;
      let targetLegRx = -stride;
      let targetArmLx = -stride * 0.78;
      let targetArmRx = stride * 0.78;
      let targetArmLz = 0;
      let targetArmRz = 0;
      let targetTorsoY = moving ? Math.sin(elapsed * freq) * 0.05 : 0;
      let targetTorsoX = moving && sprinting ? -0.09 : 0;
      let targetTorsoZ = 0;
      let bodyYOffset = 0;

      if (phase === "ground" && moving) {
        const curSign = stride >= 0 ? 1 : -1;
        if (lastStrideSign !== 0 && curSign !== lastStrideSign) {
          if (sprinting) emitFootstepDust(player.position.x, groundY, player.position.z, 0.72);
          onFootstep?.(sprinting);
        }
        lastStrideSign = curSign;
      } else {
        lastStrideSign = 0;
      }

      if (phase === "crouch") {
        // Brief knee-bend anticipation dip before takeoff (arms swing slightly BACKWARD, torso leans slightly FORWARD)
        bodyYOffset = -0.14 * crouchFactor;
        targetLegLx = 0.38 * crouchFactor;
        targetLegRx = 0.38 * crouchFactor;
        targetTorsoX = -0.22 * crouchFactor;
        targetArmLx = -0.52 * crouchFactor;
        targetArmRx = -0.52 * crouchFactor;
      } else if (phase === "air") {
        // Natural mid-air balance & tuck pose: arms swing clearly FORWARD & UPWARD (away from camera!)
        const riseT = THREE.MathUtils.clamp((airVy + 4) / 10, 0, 1);
        targetLegLx = moving ? 0.48 : 0.36 + (1 - riseT) * 0.14;
        targetLegRx = moving ? -0.38 : -0.22 - riseT * 0.12;
        targetArmLx = 1.05 + riseT * 0.72;
        targetArmRx = 1.05 + riseT * 0.72;
        targetArmLz = 0.42;
        targetArmRz = -0.42;
        targetTorsoX = moving ? -0.14 : -0.06;
      } else if (phase === "land") {
        // Soft knee-bend absorption on landing recovery (arms forward for balance)
        bodyYOffset = -0.16 * crouchFactor;
        targetLegLx = 0.42 * crouchFactor + stride * (1 - crouchFactor);
        targetLegRx = 0.30 * crouchFactor - stride * (1 - crouchFactor);
        targetTorsoX = -0.22 * crouchFactor;
        targetArmLx = 0.38 * crouchFactor - stride * 0.45 * (1 - crouchFactor);
        targetArmRx = 0.38 * crouchFactor + stride * 0.45 * (1 - crouchFactor);
        targetArmLz = 0.22 * crouchFactor;
        targetArmRz = -0.22 * crouchFactor;
      }

      const activeEmote = !moving && phase === "ground" && emote ? emote : null;
      emoteBlend = THREE.MathUtils.lerp(emoteBlend, activeEmote ? 1 : 0, 1 - Math.exp(-12 * dt));

      if (activeEmote === "wave") {
        // High clear right-arm wave FORWARD/UP visible from behind & side
        targetArmRx = 2.58;
        targetArmRz = -0.42 + Math.sin(elapsed * 11.5) * 0.52;
        targetArmLx = 0.16;
        targetArmLz = 0.14;
        targetTorsoY = Math.sin(elapsed * 3.0) * 0.1;
        targetTorsoZ = -0.05;
      } else if (activeEmote === "clap") {
        // Crisp rhythmic two-handed clap clearly FORWARD in front of chest (away from camera!)
        const clapWave = Math.sin(elapsed * 13.5);
        const clapOpen = Math.abs(clapWave);
        targetArmLx = 1.42;
        targetArmRx = 1.42;
        targetArmLz = 0.58 - clapOpen * 0.44;
        targetArmRz = -0.58 + clapOpen * 0.44;
        targetTorsoX = (1 - clapOpen) * -0.08;
        bodyYOffset = (1 - clapOpen) * -0.025;
      } else if (activeEmote === "celebrate") {
        // Both arms high overhead FORWARD/UP with energetic cheer bounce
        targetArmLx = 2.78 + Math.sin(elapsed * 10.0) * 0.2;
        targetArmRx = 2.78 + Math.cos(elapsed * 10.0) * 0.2;
        targetArmLz = 0.44;
        targetArmRz = -0.44;
        targetTorsoY = Math.sin(elapsed * 5.2) * 0.16;
        bodyYOffset = Math.max(0, Math.sin(elapsed * 8.4)) * 0.18;
      }

      const ak = 1 - Math.exp(-15 * dt);
      legs[0].rotation.x = THREE.MathUtils.lerp(legs[0].rotation.x, targetLegLx, ak);
      legs[1].rotation.x = THREE.MathUtils.lerp(legs[1].rotation.x, targetLegRx, ak);
      arms[0].rotation.x = THREE.MathUtils.lerp(arms[0].rotation.x, targetArmLx, ak);
      arms[1].rotation.x = THREE.MathUtils.lerp(arms[1].rotation.x, targetArmRx, ak);
      arms[0].rotation.z = THREE.MathUtils.lerp(arms[0].rotation.z, targetArmLz, ak);
      arms[1].rotation.z = THREE.MathUtils.lerp(arms[1].rotation.z, targetArmRz, ak);
      torso.rotation.y = THREE.MathUtils.lerp(torso.rotation.y, targetTorsoY, ak);
      torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, targetTorsoX, ak);
      torso.rotation.z = THREE.MathUtils.lerp(torso.rotation.z, targetTorsoZ, ak);
      fallback.position.y = THREE.MathUtils.lerp(fallback.position.y, bodyYOffset, 1 - Math.exp(-18 * dt));

      // Realistic periodic eyelid blink every ~3.8 seconds
      const blinkCycle = elapsed % 3.8;
      const blinkAmount = blinkCycle < 0.16 ? Math.sin((blinkCycle / 0.16) * Math.PI) : 0;
      for (const lid of eyelids) {
        lid.scale.y = Math.max(0.01, blinkAmount * 1.15);
      }

      if (customModel) {
        customModel.position.y = modelBaseY + bodyYOffset;
        if (mixer) {
          const desired = moving ? (sprinting ? "run" : "walk") : "idle";
          const next = actions[desired] || actions.walk || actions.idle;
          if (next && desired !== activeState) {
            const prev = actions[activeState];
            next.reset().fadeIn(0.18).play();
            prev?.fadeOut(0.18);
            activeState = desired;
          }
        }
        for (const item of walkBones) {
          const wave = Math.sin(elapsed * freq + (item.side === "right" ? Math.PI : 0));
          const amp = item.kind === "arm" ? (sprinting ? 0.9 : 0.65) : item.kind === "lower" ? 0.12 : sprinting ? 0.9 : 0.65;
          item.bone.rotation.x = item.rest + (moving ? wave * amp : 0);
        }
      }

      // Update landing dust puff particles
      let anyDust = false;
      for (let i = 0; i < dustCount; i++) {
        const p = dusts[i];
        if (p.life > 0) {
          anyDust = true;
          p.life -= dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          p.vy -= 1.6 * dt;
          const t = Math.max(0, p.life / p.maxLife);
          const sc = p.life > 0 ? (0.55 + (1 - t) * 1.4) * Math.min(1, t * 2.2) : 0.001;
          dustDummy.position.set(p.x, Math.max(0.05, p.y), p.z);
          dustDummy.scale.setScalar(sc);
          dustDummy.updateMatrix();
          dustInst.setMatrixAt(i, dustDummy.matrix);
        }
      }
      if (anyDust) dustInst.instanceMatrix.needsUpdate = true;

      const h = Math.max(0, player.position.y - groundY + bodyYOffset);
      contactShadow.position.set(player.position.x, groundY + 0.025, player.position.z);
      const sc = Math.max(0.5, 1 - h * 0.15);
      contactShadow.scale.set(sc, sc, 1);
      contactShadow.material.opacity = Math.max(0.14, 0.58 - h * 0.13);
    },
  };
}
