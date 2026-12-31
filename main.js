import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js";
const mount=document.querySelector("#world"),loading=document.querySelector("#loading");
const scene=new THREE.Scene();scene.background=new THREE.Color("#83c5f1");scene.fog=new THREE.FogExp2("#a8cde0",.0048);
const camera=new THREE.PerspectiveCamera(52,innerWidth/innerHeight,.1,260);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance"});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;mount.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xeaf4e5,0x425c4b,2.0));const sun=new THREE.DirectionalLight(0xffe8bd,3.2);sun.position.set(-35,48,24);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-65;sun.shadow.camera.right=65;sun.shadow.camera.top=65;sun.shadow.camera.bottom=-65;scene.add(sun);
const material=(c,r=0.9)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
const groundMat=material("#557b55"),pathMat=material("#bba77d"),gold=material("#c9a65a",.55),dark=material("#20392e"),leaf=material("#28583e");
const ground=new THREE.Mesh(new THREE.PlaneGeometry(190,190,1,1),groundMat);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
function mesh(geo,mat,x,y,z,cast=true){const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;scene.add(o);return o}
function box(w,h,d,x,y,z,m){return mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z)}
function path(x,z,w,d){const p=mesh(new THREE.PlaneGeometry(w,d),pathMat,x,.025,z,false);p.rotation.x=-Math.PI/2;return p}
const obstacles=[];
function tree(x,z,s=1){obstacles.push({x,z,r:1.02*s,type:"tree"});mesh(new THREE.CylinderGeometry(.16*s,.25*s,1.8*s,8),material("#60442c"),x,.9*s,z);for(let j=0;j<3;j++){const c=mesh(new THREE.ConeGeometry((1.25-j*.2)*s,2.2*s,9),material(j===0?"#1d4935":j===1?"#286044":"#34704a"),x,(2.0+j*.85)*s,z);c.rotation.y=j*.4}}
function bush(x,z,s=1){obstacles.push({x,z,r:.72*s,type:"bush"});const b=mesh(new THREE.IcosahedronGeometry(.75*s,1),material("#356d48"),x,.6*s,z);b.scale.y=.8}
function label(text,x,y,z,w=10){const c=document.createElement("canvas");c.width=768;c.height=160;const g=c.getContext("2d");g.fillStyle="#14251fe8";g.fillRect(0,0,768,160);g.strokeStyle="#d2b46e";g.lineWidth=5;g.strokeRect(4,4,760,152);g.fillStyle="#f4e6bf";g.font="bold 42px Arial";g.textAlign="center";g.textBaseline="middle";g.fillText(text,384,82);const t=new THREE.CanvasTexture(c);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true}));s.position.set(x,y,z);s.scale.set(w,w*.21,1);scene.add(s)}
// Landscape layers and a distant tree line create a finished sense of place.
for(let i=0;i<18;i++){const h=4+(i%4)*1.4;const hill=mesh(new THREE.SphereGeometry(1,24,14),material(i%2?"#789477":"#6b896e"),-70+i*8,-1,-82-(i%3)*7,false);hill.scale.set(9,h,12)}

for(let i=0;i<55;i++){const x=-78+(i%11)*15.5,z=-68+Math.floor(i/11)*10;tree(x,z,.8+(i%4)*.14)}
// Dense tropical perimeter planting, kept outside the main walking routes.
let seed=417;function random(){seed=(seed*16807)%2147483647;return(seed-1)/2147483646}
for(let i=0;i<96;i++){
  const side=i%4,along=-76+random()*152;
  const x=side===0?-48-random()*27:side===1?48+random()*27:along;
  const z=side===2?-72-random()*18:side===3?42+random()*18:along;
  tree(x,z,.72+random()*.62);
  if(i%2===0)bush(x+(random()-.5)*2,z+(random()-.5)*2,.55+random()*.55);
}
// Layered soft white clouds give the sky depth; slow drift keeps the world alive.
const cloudGroups=[];
const cloudMat=new THREE.MeshStandardMaterial({color:"#ffffff",roughness:1,transparent:true,opacity:.92});
for(let i=0;i<13;i++){
  const cloud=new THREE.Group();
  const width=2.1+random()*2.8;
  for(let j=0;j<5;j++){
    const puff=new THREE.Mesh(new THREE.SphereGeometry(.9+random()*.5,12,9),cloudMat);
    puff.position.set((j-2)*width*.48,random()*.38,random()*.55);
    puff.scale.set(1.25,.52+random()*.2,.72);
    cloud.add(puff);
  }
  cloud.position.set(-105+random()*210,31+random()*15,-95+random()*150);
  scene.add(cloud);cloudGroups.push(cloud);
}

// Main grounds: clean paved approach, planted borders and entrance.
path(0,11,7,48);path(0,-13,7,22);path(0,0,38,3);
for(const side of [-1,1]){for(let i=0;i<8;i++){tree(side*(8.5+(i%2)*1.4),-25+i*6,.85+(i%3)*.12);bush(side*6.1,-23+i*5,.7)}}
box(15,.55,1.1,0,.28,30,dark);box(.55,4.8,.65,-6.8,2.4,30,gold);box(.55,4.8,.65,6.8,2.4,30,gold);box(14,.55,.7,0,4.8,30,dark);label("KERALA TUSKERS FC",0,6.1,29.5,12);
for(let i=0;i<5;i++){const lamp=box(.16,3,.16,(i-2)*8,1.5,5,dark);const light=new THREE.PointLight(0xffd88b,.45,9);light.position.set((i-2)*8,3,5);scene.add(light)}
// Central landscaped plaza with circular paving and seating.
const plaza=mesh(new THREE.CircleGeometry(15,72),material("#6d9165"),0,.05,-5,false);plaza.rotation.x=-Math.PI/2;
const ring=mesh(new THREE.RingGeometry(14.6,15,72),gold,0,.07,-5,false);ring.rotation.x=-Math.PI/2;
for(let i=0;i<8;i++){const a=i*Math.PI/4;const b=box(3,.45,.75,Math.cos(a)*11,.28,-5+Math.sin(a)*11,material("#b8a77e"));b.rotation.y=-a}
label("CLUB GREENS",0,3.2,-5,8);
// Future stadium area is clearly marked, not represented as an existing stadium.
const zone=box(31,.12,24,0,.12,-43,material("#9b8966"));const edge=new THREE.LineBasicMaterial({color:"#e7ca83"});const points=[[-15.5,.22,-55],[15.5,.22,-55],[15.5,.22,-31],[-15.5,.22,-31],[-15.5,.22,-55]].map(p=>new THREE.Vector3(...p));scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),edge));label("FUTURE STADIUM ZONE",0,3.3,-43,14);for(let i=-1;i<=1;i++){box(.22,1.6,.22,i*10,1,-54,gold)}
// Club pavilion with roof, open sides and warm lights.
box(10,.35,7,24,.2,-8,material("#c6b27e"));box(10,.45,7,24,4,-8,dark);for(const x of [19.5,28.5])for(const z of [-11,-5])box(.4,3.8,.4,x,2,-0+z,gold);box(10,.22,7,24,4.32,-8,gold);label("CLUB PAVILION",24,5.6,-8,9);
// Player character with torso, kit, limbs and animated stride.
const player=new THREE.Group();scene.add(player);const skin=material("#a96e4c"),shirt=material("#183f35"),shorts=material("#172720"),sock=material("#e7e2ce"),shoe=material("#171b19"),trim=material("#d8b65f",.55);
function part(parent,geo,mat,x,y,z){const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
part(player,new THREE.CapsuleGeometry(.36,.55,5,12),shirt,0,1.35,0);part(player,new THREE.SphereGeometry(.29,20,16),skin,0,2.05,0);part(player,new THREE.CylinderGeometry(.19,.22,.18,16),shorts,0,.86,0);part(player,new THREE.BoxGeometry(.12,.58,.38),trim,0,1.4,.34);
const arms=[],legs=[];for(const s of [-1,1]){const arm=new THREE.Group();arm.position.set(s*.43,1.58,0);part(arm,new THREE.CapsuleGeometry(.105,.55,4,8),shirt,0,-.27,0);part(arm,new THREE.SphereGeometry(.11,12,10),skin,0,-.62,0);player.add(arm);arms.push(arm);const leg=new THREE.Group();leg.position.set(s*.17,.78,0);part(leg,new THREE.CapsuleGeometry(.13,.52,4,8),shorts,0,-.32,0);part(leg,new THREE.CapsuleGeometry(.12,.28,4,8),sock,0,-.68,0);part(leg,new THREE.BoxGeometry(.25,.13,.42),shoe,0,-.88,.12);player.add(leg);legs.push(leg)}
player.position.set(0,0,19);
// Load the uploaded custom GLB model. Keep the procedural character as a fallback.
let characterMixer=null,customModel=null,walkBones=[],blinkTargets=[],characterActions={},currentAnimState="";
let modelBaseY=0;
const characterLoader=new GLTFLoader();
characterLoader.load("./assets/models/ktfc_character_casual.glb.glb",gltf=>{
  const model=gltf.scene;
  model.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(model);
  const size=bounds.getSize(new THREE.Vector3());
  const center=bounds.getCenter(new THREE.Vector3());
  const scale=2.2/Math.max(size.y,0.001);
  model.scale.setScalar(scale);
  model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
  model.rotation.y=Math.PI;
  model.traverse(o=>{
    if(o.isMesh){o.castShadow=true;o.receiveShadow=true}
    if(o.isBone){
      const n=o.name.toLowerCase().replace(/[^a-z]/g,"");
      let side=n.includes("left")||/^(lupper|lfore|larm|lthigh|lleg|lcalf|lshin|lhip)/.test(n)?"left":n.includes("right")||/^(rupper|rfore|rarm|rthigh|rleg|rcalf|rshin|rhip)/.test(n)?"right":"";
      if(!side)return;
      const isLeg=/(upleg|thigh|upperleg|hip)/.test(n);
      const isArm=/(upperarm|arm|forearm)/.test(n);
      const isLower=/(calf|shin|lowerleg|leg)/.test(n);
      if(isLeg||isArm||isLower)walkBones.push({bone:o,side,kind:isArm?"arm":isLower?"lower":"leg",rest:o.rotation.x});
    }
  });
  const clips=gltf.animations||[];
  const hasWalkClip=clips.some(c=>/walk|locomotion|move/i.test(c.name));
  const hasRunClip=clips.some(c=>/run|sprint/i.test(c.name));
  const hasUsableRig=walkBones.length>=4;
  // A static/unrigged GLB cannot be made to walk by rotating its root.
  // Keep the articulated procedural character visible instead of showing a frozen model.
  if(!hasUsableRig&&!hasWalkClip&&!hasRunClip){
    console.warn("GLB has no usable walking rig/clip; using animated fallback character.");
    customModel=null;
    modelBaseY=0;
    return;
  }
  player.add(model);customModel=model;modelBaseY=model.position.y;
  player.children.forEach(o=>{if(o!==model)o.visible=false});
  if(clips.length){characterMixer=new THREE.AnimationMixer(model);for(const clip of clips){const n=clip.name.toLowerCase();const state=/run|sprint/.test(n)?"run":/walk|move|locomotion/.test(n)?"walk":/idle|stand|breath/.test(n)?"idle":"extra";if(state!=="extra"&&!characterActions[state])characterActions[state]=characterMixer.clipAction(clip)}const first=characterActions.idle||characterActions.walk||characterActions.run;if(first){first.play();currentAnimState=first===characterActions.walk?"walk":first===characterActions.run?"run":"idle"}}
  console.info("Custom KTFC character loaded; walk bones:",walkBones.length);
},undefined,error=>console.error("Could not load custom character GLB; using fallback",error));
const keys=new Set();let sprintHeld=false,jumpVelocity=0,onGround=true;let cameraMode=0;const cameraButton=document.querySelector("#camera-button");const cameraModes=["FOLLOW","SIDE","CINEMA","WIDE"];cameraButton?.addEventListener("click",()=>{cameraMode=(cameraMode+1)%cameraModes.length;cameraButton.textContent=cameraModes[cameraMode]});const jumpButton=document.querySelector("#jump-button"),sprintButton=document.querySelector("#sprint-button");function jump(){if(onGround){jumpVelocity=7.2;onGround=false;jumpButton?.classList.add("pressed")}}jumpButton?.addEventListener("pointerdown",e=>{e.preventDefault();jumpButton.setPointerCapture?.(e.pointerId);jump()});jumpButton?.addEventListener("pointerup",()=>jumpButton.classList.remove("pressed"));jumpButton?.addEventListener("pointercancel",()=>jumpButton.classList.remove("pressed"));sprintButton?.addEventListener("pointerdown",e=>{e.preventDefault();sprintButton.setPointerCapture?.(e.pointerId);sprintHeld=true;sprintButton.classList.add("pressed")});function stopSprint(){sprintHeld=false;sprintButton?.classList.remove("pressed")}sprintButton?.addEventListener("pointerup",stopSprint);sprintButton?.addEventListener("pointercancel",stopSprint);sprintButton?.addEventListener("lostpointercapture",stopSprint);addEventListener("keydown",e=>{keys.add(e.key.toLowerCase());if(e.key===" ")jump();if(e.key.startsWith("Arrow"))e.preventDefault()});addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));
let yaw=0,pitch=-.17,zoom=13.5,drag=false,lastX=0,lastY=0;const canvas=renderer.domElement;
canvas.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"){drag=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId)}});canvas.addEventListener("pointerup",()=>drag=false);canvas.addEventListener("pointermove",e=>{if(!drag)return;yaw-=(e.clientX-lastX)*.004;pitch=THREE.MathUtils.clamp(pitch+(e.clientY-lastY)*.003,-.55,.2);lastX=e.clientX;lastY=e.clientY});canvas.addEventListener("wheel",e=>zoom=THREE.MathUtils.clamp(zoom+e.deltaY*.012,7.5,21),{passive:true});
let tf=0,ts=0;const stick=document.querySelector("#stick-area"),knob=document.querySelector("#stick-knob");let stickId=null;
function setStick(e){const r=stick.getBoundingClientRect(),max=32;let x=e.clientX-(r.left+r.width/2),y=e.clientY-(r.top+r.height/2),l=Math.hypot(x,y);if(l>max){x=x/l*max;y=y/l*max}ts=x/max;tf=-y/max;knob.style.transform=`translate(${x}px,${y}px)`}
stick.addEventListener("pointerdown",e=>{stickId=e.pointerId;stick.setPointerCapture(e.pointerId);setStick(e)});stick.addEventListener("pointermove",e=>{if(e.pointerId===stickId)setStick(e)});function resetStick(){stickId=null;tf=ts=0;knob.style.transform="translate(0,0)"}stick.addEventListener("pointerup",resetStick);stick.addEventListener("pointercancel",resetStick);
// Dedicated right-hand look zone on touch screens.
const look=document.querySelector("#look-area");let lookId=null,lx=0,ly=0;look.addEventListener("pointerdown",e=>{lookId=e.pointerId;lx=e.clientX;ly=e.clientY;look.setPointerCapture(e.pointerId)});look.addEventListener("pointermove",e=>{if(e.pointerId!==lookId)return;yaw-=(e.clientX-lx)*.006;pitch=THREE.MathUtils.clamp(pitch+(e.clientY-ly)*.004,-.55,.2);lx=e.clientX;ly=e.clientY});look.addEventListener("pointerup",()=>lookId=null);look.addEventListener("pointercancel",()=>lookId=null);
const clock=new THREE.Clock();function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);for(const cloud of cloudGroups){cloud.position.x+=dt*.42;if(cloud.position.x>118)cloud.position.x=-118;}if(characterMixer)characterMixer.update(dt);const f=(keys.has("w")||keys.has("arrowup")?1:0)-(keys.has("s")||keys.has("arrowdown")?1:0)+tf;const s=(keys.has("d")||keys.has("arrowright")?1:0)-(keys.has("a")||keys.has("arrowleft")?1:0)+ts;const moving=Math.abs(f)+Math.abs(s)>.08;if(keys.has("shift"))sprintHeld=true;else if(!sprintButton?.matches(":active"))sprintHeld=false;function blockedAt(x,z){for(const obstacle of obstacles){if(obstacle.type==="bush"&&player.position.y>.48)continue;const dx=x-obstacle.x,dz=z-obstacle.z,min=obstacle.r+.48;if(dx*dx+dz*dz<min*min)return true}return false}
if(moving){const d=new THREE.Vector3(s,0,-f).normalize().applyAxisAngle(new THREE.Vector3(0,1,0),yaw);const step=dt*(sprintHeld?15:10.5),nx=THREE.MathUtils.clamp(player.position.x+d.x*step,-42,42),nz=THREE.MathUtils.clamp(player.position.z+d.z*step,-64,35);if(!blockedAt(nx,nz)){player.position.x=nx;player.position.z=nz}else{if(!blockedAt(nx,player.position.z))player.position.x=nx;if(!blockedAt(player.position.x,nz))player.position.z=nz}player.rotation.y=Math.atan2(d.x,-d.z)}if(!onGround||jumpVelocity!==0){player.position.y+=jumpVelocity*dt;jumpVelocity-=19*dt;if(player.position.y<=0){player.position.y=0;jumpVelocity=0;onGround=true;jumpButton?.classList.remove("pressed")}}const phase=clock.elapsedTime*(sprintHeld?13.2:9.5);const stride=moving?Math.sin(phase)*(sprintHeld?1.05:.78):0;if(characterMixer){const desired=moving?(sprintHeld?"run":"walk"):"idle";const next=characterActions[desired]||characterActions.walk||characterActions.idle;if(next&&desired!==currentAnimState){const previous=characterActions[currentAnimState];next.reset().fadeIn(.18).play();previous?.fadeOut(.18);currentAnimState=desired}}legs[0].rotation.x=stride;legs[1].rotation.x=-stride;arms[0].rotation.x=-stride*.82;arms[1].rotation.x=stride*.82;if(customModel){customModel.position.y=modelBaseY;customModel.rotation.z=moving?Math.sin(phase)*.012:0;for(const item of walkBones){const wave=Math.sin(phase+(item.side==="right"?Math.PI:0));const amount=item.kind==="arm"?(sprintHeld?.95:.72):item.kind==="lower"?.12:(sprintHeld?.95:.72);item.bone.rotation.x=item.rest+(moving?wave*amount:0)}}if(blinkTargets.length){const blinkPhase=clock.elapsedTime%4.1;const blink=Math.max(0,1-Math.abs(blinkPhase-.10)/.095);for(const target of blinkTargets)target.mesh.morphTargetInfluences[target.index]=blink}const target=new THREE.Vector3(player.position.x,player.position.y+1.45,player.position.z);let camYaw=yaw,camPitch=pitch,camZoom=zoom;if(cameraMode===1){camYaw+=Math.PI/2;camPitch=-.08;camZoom=10.5}else if(cameraMode===2){camYaw+=.68;camPitch=-.30;camZoom=8.2}else if(cameraMode===3){camPitch=-.08;camZoom=19}const offset=new THREE.Vector3(Math.sin(camYaw)*Math.cos(camPitch),Math.sin(-camPitch),Math.cos(camYaw)*Math.cos(camPitch)).multiplyScalar(camZoom);camera.position.lerp(target.clone().add(offset),cameraMode===2?.055:.09);camera.lookAt(target);const d1=Math.hypot(player.position.x,player.position.z+43);document.querySelector("#location-name").textContent=d1<19?"FUTURE STADIUM ZONE":Math.hypot(player.position.x-24,player.position.z+8)<10?"CLUB PAVILION":"MAIN GROUNDS";renderer.render(scene,camera)}
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}addEventListener("resize",resize);document.querySelector("#help-button").onclick=()=>document.querySelector("#help-modal").classList.remove("hidden");document.querySelector("#close-help").onclick=()=>document.querySelector("#help-modal").classList.add("hidden");document.querySelector("#help-modal").addEventListener("click",e=>{if(e.target.id==="help-modal")e.currentTarget.classList.add("hidden")});camera.position.set(0,9,20);animate();setTimeout(()=>loading.classList.add("done"),800);
/* Welcome -> immersive play mode */
const enterButton=document.querySelector("#enter-world");
enterButton?.addEventListener("click",async()=>{document.body.classList.add("playing");try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen?.();try{await screen.orientation?.lock?.("landscape")}catch(e){console.info("Landscape lock unavailable",e)}}catch(e){console.info("Fullscreen unavailable",e)}setTimeout(()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()},380)});
/* Fullscreen is user-triggered, as required by mobile browsers. */
const fullscreenButton=document.querySelector("#fullscreen-button");
fullscreenButton?.addEventListener("click",async()=>{
  try{
    if(!document.fullscreenElement){
      await document.documentElement.requestFullscreen?.();
      // On supported Android browsers, switch to landscape for a wider play view.
      try{await screen.orientation?.lock?.("landscape")}catch(e){console.info("Landscape lock is not supported here",e)}
      fullscreenButton.textContent="⤢";
      fullscreenButton.setAttribute("aria-label","Exit fullscreen");
    }else{
      await document.exitFullscreen?.();
    }
  }catch(e){console.info("Fullscreen is not available in this browser",e)}
});
document.addEventListener("fullscreenchange",()=>{
  if(!document.fullscreenElement){
    try{screen.orientation?.unlock?.()}catch(e){}
    if(fullscreenButton){fullscreenButton.textContent="⛶";fullscreenButton.setAttribute("aria-label","Fullscreen landscape play")}
  }
});
/* PWA install prompt */
let installPrompt=null;const installButton=document.querySelector("#install-button");
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;installButton.hidden=false});
installButton?.addEventListener("click",async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;installButton.hidden=true});
window.addEventListener("appinstalled",()=>{installButton.hidden=true});
/* Register the service worker from the repository sub-path. */
if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("./service-worker.js").catch(err=>console.warn("PWA worker registration failed",err)))}
