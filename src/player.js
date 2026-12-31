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
  // Spawn on Main North-South Approach Road looking North toward Stadium Zone & Phase-1 Roof
  player.position.set(0, 0.04, 72);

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

  // Torso (front faces -Z, back with #10 faces +Z toward trailing third-person camera!)
  const torso = add(fallback, new THREE.BoxGeometry(0.56, 0.68, 0.32), [
    blackJerseyMat, blackJerseyMat, blackJerseyMat, blackJerseyMat, backMat, frontMat,
  ], 0, 1.28, 0);
  // Subtle rounded shoulders + gold collar
  add(fallback, new THREE.CylinderGeometry(0.085, 0.1, 0.14, 10), skinMat, 0, 1.66, 0);
  add(fallback, new THREE.TorusGeometry(0.115, 0.028, 8, 18), goldMat, 0, 1.62, 0).rotation.x = Math.PI / 2;

  // Sculpted Head & Face (front faces -Z)
  const head = new THREE.Group();
  head.position.set(0, 1.88, 0);
  fallback.add(head);

  // Slightly oval cranium
  const skull = add(head, new THREE.SphereGeometry(0.205, 22, 18), skinMat, 0, 0, 0);
  skull.scale.set(0.92, 1.08, 0.98);

  // Ears
  for (const sx of [-1, 1]) {
    const ear = add(head, new THREE.SphereGeometry(0.048, 10, 8), skinMat, sx * 0.185, 0.0, 0.01);
    ear.scale.set(0.52, 1.15, 0.8);
  }

  // Styled dark hair (top sweep + side/back fade)
  const hairCap = add(head, new THREE.SphereGeometry(0.214, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat, 0, 0.03, 0.015);
  hairCap.scale.set(0.96, 1.06, 1.02);
  hairCap.rotation.x = 0.22;
  const quiff = add(head, new THREE.SphereGeometry(0.11, 12, 10), hairMat, -0.02, 0.175, -0.1);
  quiff.scale.set(1.4, 0.65, 1.1);
  quiff.rotation.x = -0.35;

  // Eyebrows
  for (const sx of [-1, 1]) {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.016, 0.02), hairMat);
    brow.position.set(sx * 0.068, 0.072, -0.185);
    brow.rotation.z = sx * -0.08;
    head.add(brow);
  }

  // Realistic blinking eyes (white sclera + dark iris/pupil)
  const eyelids = [];
  for (const sx of [-1, 1]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), scleraMat);
    sclera.position.set(sx * 0.068, 0.028, -0.178);
    sclera.scale.set(1.05, 0.86, 0.55);
    head.add(sclera);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), pupilMat);
    pupil.position.set(sx * 0.068, 0.028, -0.194);
    pupil.scale.set(1, 1, 0.45);
    head.add(pupil);

    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.056, 0.02), skinMat);
    lid.position.set(sx * 0.068, 0.058, -0.194);
    lid.scale.y = 0.01;
    head.add(lid);
    eyelids.push(lid);
  }

  // Sculpted nose & subtle mouth
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.065, 8), skinMat);
  nose.rotation.x = -Math.PI * 0.48;
  nose.position.set(0, -0.015, -0.205);
  head.add(nose);

  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.014, 0.016), lipMat);
  mouth.position.set(0, -0.082, -0.186);
  head.add(mouth);

  // Pelvis / Waistband
  add(fallback, new THREE.CylinderGeometry(0.21, 0.2, 0.16, 14), pantsMat, 0, 0.88, 0);

  // Arms (matte-black jersey sleeves + gold cuffs + skin forearms + hands)
  const arms = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(s * 0.34, 1.54, 0);
    add(arm, new THREE.CapsuleGeometry(0.078, 0.2, 5, 10), blackJerseyMat, 0, -0.12, 0);
    add(arm, new THREE.TorusGeometry(0.076, 0.016, 6, 12), goldMat, 0, -0.24, 0).rotation.x = Math.PI / 2;
    add(arm, new THREE.CapsuleGeometry(0.062, 0.24, 5, 10), skinMat, 0, -0.4, 0);
    add(arm, new THREE.SphereGeometry(0.068, 10, 8), skinMat, 0, -0.57, 0);
    fallback.add(arm);
    arms.push(arm);
  }

  // Legs (dark tapered pants + white sneakers with gold sole accent)
  const legs = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(s * 0.135, 0.82, 0);
    add(leg, new THREE.CapsuleGeometry(0.098, 0.56, 6, 12), pantsMat, 0, -0.34, 0);
    add(leg, new THREE.BoxGeometry(0.145, 0.095, 0.28), sneakerMat, 0, -0.74, -0.065);
    add(leg, new THREE.BoxGeometry(0.15, 0.025, 0.29), goldMat, 0, -0.79, -0.065);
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
          const scale = 2.05 / Math.max(size.y, 0.001);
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

  return {
    group: player,
    update(dt, elapsed, moving, sprinting, groundY = 0.04) {
      if (mixer) mixer.update(dt);
      const freq = sprinting ? 13.0 : 9.4;
      const stride = moving ? Math.sin(elapsed * freq) * (sprinting ? 1.0 : 0.72) : Math.sin(elapsed * 2.0) * 0.025;
      legs[0].rotation.x = stride;
      legs[1].rotation.x = -stride;
      arms[0].rotation.x = -stride * 0.78;
      arms[1].rotation.x = stride * 0.78;
      torso.rotation.y = moving ? Math.sin(elapsed * freq) * 0.05 : 0;

      // Realistic periodic eyelid blink every ~3.8 seconds
      const blinkCycle = elapsed % 3.8;
      const blinkAmount = blinkCycle < 0.16 ? Math.sin((blinkCycle / 0.16) * Math.PI) : 0;
      for (const lid of eyelids) {
        lid.scale.y = Math.max(0.01, blinkAmount * 1.15);
      }

      if (customModel) {
        customModel.position.y = modelBaseY;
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

      const h = Math.max(0, player.position.y - groundY);
      contactShadow.position.set(player.position.x, groundY + 0.025, player.position.z);
      const sc = Math.max(0.55, 1 - h * 0.14);
      contactShadow.scale.set(sc, sc, 1);
      contactShadow.material.opacity = Math.max(0.15, 0.58 - h * 0.12);
    },
  };
}
