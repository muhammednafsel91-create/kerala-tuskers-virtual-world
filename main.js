import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const mount = document.querySelector("#world");
const loading = document.querySelector("#loading");
const scene = new THREE.Scene();
scene.background = new THREE.Color("#a9bca9");
scene.fog = new THREE.Fog("#a9bca9", 55, 150);

const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 220);
camera.position.set(0, 9, 19);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
mount.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xe7f0df, 0x405344, 2.1));
const sun = new THREE.DirectionalLight(0xffedc9, 3.0);
sun.position.set(-24, 38, 18); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); scene.add(sun);

const mat = (color, roughness=1) => new THREE.MeshStandardMaterial({color,roughness});
const ground = new THREE.Mesh(new THREE.PlaneGeometry(150,150),mat("#567d55"));
ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);

function box(w,h,d,x,y,z,color,cast=true){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color));
  m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;scene.add(m);return m;
}
function label(text,x,z,color="#f5e6b7"){
  const c=document.createElement("canvas");c.width=512;c.height=128;
  const ctx=c.getContext("2d");ctx.fillStyle="rgba(14,27,21,.82)";ctx.fillRect(0,0,512,128);
  ctx.strokeStyle="#c9a65a";ctx.lineWidth=4;ctx.strokeRect(3,3,506,122);
  ctx.fillStyle=color;ctx.font="bold 34px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(text,256,64);
  const texture=new THREE.CanvasTexture(c);const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true}));
  sprite.position.set(x,3,z);sprite.scale.set(10,2.5,1);scene.add(sprite);
}
function tree(x,z,s=1){
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18*s,.25*s,1.7*s,7),mat("#59442d"));
  trunk.position.set(x,.85*s,z);trunk.castShadow=true;scene.add(trunk);
  const crown=new THREE.Mesh(new THREE.ConeGeometry(1.25*s,3.5*s,8),mat("#24563d"));
  crown.position.set(x,3.1*s,z);crown.castShadow=true;scene.add(crown);
}
function path(x,z,w,d){
  const p=new THREE.Mesh(new THREE.PlaneGeometry(w,d),mat("#b7a987"));
  p.rotation.x=-Math.PI/2;p.position.set(x,.025,z);scene.add(p);
}

// Main entrance and landscaped grounds
path(0,9,5,34); path(0,-12,5,18);
box(12,.5,1,0,.25,25,"#24382d");box(.5,4,.5,-5,2,25,"#c9a65a");box(.5,4,.5,5,2,25,"#c9a65a");
label("KERALA TUSKERS FC",0,19);
for(let i=0;i<16;i++){tree(-17+(i%4)*2.3,-17+Math.floor(i/4)*8,.8+(i%3)*.12);tree(11+(i%4)*2.3,-17+Math.floor(i/4)*8,.8+(i%3)*.12)}

// Open central lawn
const lawn=new THREE.Mesh(new THREE.CircleGeometry(13,64),mat("#648b5d"));
lawn.rotation.x=-Math.PI/2;lawn.position.set(0,.04,-7);lawn.receiveShadow=true;scene.add(lawn);
const ring=new THREE.Mesh(new THREE.RingGeometry(12.8,13.1,64),new THREE.MeshBasicMaterial({color:"#d7c58e",side:THREE.DoubleSide}));
ring.rotation.x=-Math.PI/2;ring.position.set(0,.06,-7);scene.add(ring);

// Reserved stadium development zone — intentionally not a completed stadium
const zone=box(27,.12,21,0,.12,-39,"#a18b61",false);
const borderMat=new THREE.LineBasicMaterial({color:"#f2d18a"});
const pts=[[-13.5,.3,-49.5],[13.5,.3,-49.5],[13.5,.3,-28.5],[-13.5,.3,-28.5],[-13.5,.3,-49.5]].map(p=>new THREE.Vector3(...p));
scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),borderMat));
for(let i=0;i<4;i++){const post=box(.18,1.8,.18,-12.5+i*8.3,1,-49.1,"#d4b66d");}
label("FUTURE STADIUM ZONE",0,-39,"#ffe6a9");
label("MORE AREAS COMING SOON",0,-58,"#e5eadc");

// Small information pavilion
box(9,.35,6,24,.2,-9,"#d0b77b");box(9,.35,6,24,3.5,-9,"#243a2d");
for(const x of [20,28])for(const z of [-11.5,-6.5])box(.35,3.3,.35,x,1.8,z,"#c7a45d");
label("CLUB GROUNDS",24,-15);

// Simple player avatar
const player=new THREE.Group();scene.add(player);
const body=new THREE.Mesh(new THREE.CapsuleGeometry(.48,.95,4,8),mat("#172c28"));body.position.y=1.15;body.castShadow=true;player.add(body);
const head=new THREE.Mesh(new THREE.SphereGeometry(.34,16,12),mat("#b98258"));head.position.y=2.05;head.castShadow=true;player.add(head);
const stripe=new THREE.Mesh(new THREE.BoxGeometry(.12,.8,.5),mat("#c9a65a"));stripe.position.set(0,1.2,.42);player.add(stripe);
player.position.set(0,0,13);

const keys=new Set();addEventListener("keydown",e=>{keys.add(e.key.toLowerCase());if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(e.key.toLowerCase()))e.preventDefault()});
addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));
let dragging=false,lastX=0,lastY=0,yaw=0,pitch=-.18;
renderer.domElement.addEventListener("pointerdown",e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId)});
renderer.domElement.addEventListener("pointerup",()=>dragging=false);
renderer.domElement.addEventListener("pointermove",e=>{if(!dragging)return;yaw-=(e.clientX-lastX)*.004;pitch=Math.max(-.65,Math.min(.25,pitch+(e.clientY-lastY)*.003));lastX=e.clientX;lastY=e.clientY});
let zoom=19;renderer.domElement.addEventListener("wheel",e=>{zoom=Math.max(10,Math.min(30,zoom+e.deltaY*.015))},{passive:true});

// Mobile virtual joystick. The same movement system works with keyboard and touch.
let touchForward=0,touchSide=0;
const stickArea=document.querySelector("#stick-area");
const stickKnob=document.querySelector("#stick-knob");
let stickPointer=null;
function moveStick(e){
  const r=stickArea.getBoundingClientRect();
  const cx=r.left+r.width/2, cy=r.top+r.height/2;
  const max=31;
  let dx=e.clientX-cx, dy=e.clientY-cy;
  const len=Math.hypot(dx,dy);
  if(len>max){dx=dx/len*max;dy=dy/len*max}
  touchSide=dx/max;touchForward=-dy/max;
  stickKnob.style.transform=`translate(${dx}px,${dy}px)`;
}
stickArea.addEventListener("pointerdown",e=>{stickPointer=e.pointerId;stickArea.setPointerCapture(e.pointerId);moveStick(e)});
stickArea.addEventListener("pointermove",e=>{if(e.pointerId===stickPointer)moveStick(e)});
function releaseStick(){stickPointer=null;touchForward=0;touchSide=0;stickKnob.style.transform="translate(0,0)"}
stickArea.addEventListener("pointerup",releaseStick);
stickArea.addEventListener("pointercancel",releaseStick);

const clock=new THREE.Clock();
function animate(){
  requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);
  const forward=(keys.has("w")||keys.has("arrowup")?1:0)-(keys.has("s")||keys.has("arrowdown")?1:0);
  const side=(keys.has("d")||keys.has("arrowright")?1:0)-(keys.has("a")||keys.has("arrowleft")?1:0);
  if(forward||side){const direction=new THREE.Vector3(side,0,-forward).normalize();direction.applyAxisAngle(new THREE.Vector3(0,1,0),yaw);player.position.addScaledVector(direction,dt*8);player.position.x=THREE.MathUtils.clamp(player.position.x,-32,32);player.position.z=THREE.MathUtils.clamp(player.position.z,-62,28);player.rotation.y=Math.atan2(direction.x,-direction.z)}
  const target=new THREE.Vector3(player.position.x,player.position.y+1.2,player.position.z);
  const offset=new THREE.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(-pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(zoom);
  camera.position.lerp(target.clone().add(offset),.08);camera.lookAt(target);
  const zoneDistance=Math.hypot(player.position.x,player.position.z+39);
  document.querySelector("#location-name").textContent=zoneDistance<17?"FUTURE STADIUM ZONE":Math.hypot(player.position.x-24,player.position.z+9)<9?"CLUB GROUNDS":"MAIN GROUNDS";
  renderer.render(scene,camera);
}
addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
document.querySelector("#help-button").onclick=()=>document.querySelector("#help-modal").classList.remove("hidden");
document.querySelector("#close-help").onclick=()=>document.querySelector("#help-modal").classList.add("hidden");
document.querySelector("#help-modal").addEventListener("click",e=>{if(e.target.id==="help-modal")e.currentTarget.classList.add("hidden")});
animate();setTimeout(()=>loading.classList.add("done"),650);
