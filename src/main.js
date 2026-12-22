import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import './style.css';

const canvas=document.querySelector('#game');
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x9db5c2); scene.fog=new THREE.Fog(0x9db5c2,75,240);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,500);
const renderer=new THREE.WebGLRenderer({canvas,antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6)); renderer.setSize(innerWidth,innerHeight); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
scene.add(new THREE.HemisphereLight(0xdcecff,0x59606a,2.1));
const sun=new THREE.DirectionalLight(0xffedcf,2.2); sun.position.set(-35,60,25); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); scene.add(sun);
const world=new CANNON.World({gravity:new CANNON.Vec3(0,-9.82,0)}); world.broadphase=new CANNON.SAPBroadphase(world); world.allowSleep=true;
world.defaultContactMaterial.friction=.55;
const matGround=new CANNON.Material('ground'), matCar=new CANNON.Material('car');
world.addContactMaterial(new CANNON.ContactMaterial(matGround,matCar,{friction:.7,restitution:.02}));
const groundBody=new CANNON.Body({mass:0,material:matGround,shape:new CANNON.Plane()}); groundBody.quaternion.setFromEuler(-Math.PI/2,0,0); world.addBody(groundBody);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(500,500),new THREE.MeshStandardMaterial({color:0x555d5b,roughness:1})); ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
const grid=new THREE.GridHelper(180,90,0x6f7773,0x626a67); grid.position.y=.012; scene.add(grid);
function road(x,z,w,d){const m=new THREE.Mesh(new THREE.BoxGeometry(w,.035,d),new THREE.MeshStandardMaterial({color:0x242a30,roughness:.95}));m.position.set(x,.025,z);m.receiveShadow=true;scene.add(m);for(let i=-d/2+3;i<d/2;i+=8){const line=new THREE.Mesh(new THREE.BoxGeometry(.14,.04,3.4),new THREE.MeshBasicMaterial({color:0xe2d8b7}));line.position.set(x,.05,z+i);scene.add(line)}}
road(0,0,12,190); road(-34,0,9,190); road(34,0,9,190); road(0,-42,90,9); road(0,42,90,9);
const buildingMat=[0x9b8c7a,0xb7aa96,0x777e80,0xc0b39c].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.92}));
for(let i=0;i<34;i++){const side=i%2?1:-1,z=-82+Math.floor(i/2)*10.1,x=side*(15+Math.random()*9),w=5+Math.random()*4,h=4+Math.random()*5,d=6+Math.random()*3;const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),buildingMat[i%4]);b.position.set(x,h/2,z);b.castShadow=true;b.receiveShadow=true;scene.add(b);const roof=new THREE.Mesh(new THREE.BoxGeometry(w+.15,.25,d+.15),new THREE.MeshStandardMaterial({color:0x493f3b}));roof.position.set(x,h+.1,z);scene.add(roof)}
const bodyMat=new THREE.MeshStandardMaterial({color:0x1762a0,metalness:.72,roughness:.24});
const car=new THREE.Group();scene.add(car);
const chassis=new THREE.Mesh(new THREE.BoxGeometry(2.05,.62,4.35),bodyMat);chassis.position.y=.92;chassis.castShadow=true;car.add(chassis);
const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.72,.72,2.25),new THREE.MeshStandardMaterial({color:0x17232c,metalness:.35,roughness:.22}));cabin.position.set(0,1.57,-.15);cabin.castShadow=true;car.add(cabin);
const hood=new THREE.Mesh(new THREE.BoxGeometry(1.95,.12,1.1),bodyMat);hood.position.set(0,1.23,-1.55);car.add(hood);
const wheelMeshes=[];for(const x of [-1.04,1.04])for(const z of [-1.42,1.42]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.39,.39,.24,20),new THREE.MeshStandardMaterial({color:0x111418,roughness:.85}));wheel.rotation.z=Math.PI/2;wheel.position.set(x,.52,z);wheel.castShadow=true;car.add(wheel);wheelMeshes.push(wheel);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.25,16),new THREE.MeshStandardMaterial({color:0x9ba5ae,metalness:.8,roughness:.2}));hub.rotation.z=Math.PI/2;hub.position.copy(wheel.position);car.add(hub)}
for(const x of [-.67,.67]){const lamp=new THREE.Mesh(new THREE.BoxGeometry(.48,.2,.08),new THREE.MeshStandardMaterial({color:0xfff0c4,emissive:0x66552c}));lamp.position.set(x,1,-2.2);car.add(lamp)}
const chassisBody=new CANNON.Body({mass:1250,material:matCar,position:new CANNON.Vec3(0,1.05,0),shape:new CANNON.Box(new CANNON.Vec3(1,.48,2.12)),linearDamping:.18,angularDamping:.48});world.addBody(chassisBody);
const keys={};const held={left:false,right:false,gas:false,brake:false,handbrake:false};
addEventListener('keydown',e=>{keys[e.code]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault()});
addEventListener('keyup',e=>keys[e.code]=false);
document.querySelectorAll('[data-control]').forEach(btn=>{const k=btn.dataset.control;const on=e=>{e.preventDefault();held[k]=true};const off=e=>{e.preventDefault();held[k]=false};btn.addEventListener('pointerdown',on);['pointerup','pointercancel','pointerleave'].forEach(ev=>btn.addEventListener(ev,off))});
let steer=0, throttle=0, brake=0, last=performance.now();
const speedEl=document.querySelector('#speed');
function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.033);last=now;
const left=keys.KeyA||keys.ArrowLeft||held.left,right=keys.KeyD||keys.ArrowRight||held.right,gas=keys.KeyW||keys.ArrowUp||held.gas,stop=keys.KeyS||keys.ArrowDown||held.brake,hand=keys.Space||held.handbrake;
steer=THREE.MathUtils.damp(steer,(right?1:0)-(left?1:0),5,dt);throttle=gas?1:0;brake=stop?1:0;
const forward=new CANNON.Vec3(0,0,-1);chassisBody.quaternion.vmult(forward,forward);
const velocity=chassisBody.velocity;const forwardSpeed=velocity.dot(forward);
const force=forward.scale(throttle*7200-brake*forwardSpeed*1700);chassisBody.applyForce(force,chassisBody.position);
const yaw=-steer*forwardSpeed*.42*(hand?1.55:1);chassisBody.angularVelocity.y=yaw;
if(hand){chassisBody.velocity.scale(.992,chassisBody.velocity)}
world.step(1/60,dt,3);
car.position.set(chassisBody.position.x,chassisBody.position.y-.05,chassisBody.position.z);car.quaternion.set(chassisBody.quaternion.x,chassisBody.quaternion.y,chassisBody.quaternion.z,chassisBody.quaternion.w);
const kmh=Math.round(chassisBody.velocity.length()*3.6);speedEl.textContent=String(kmh).padStart(3,'0');
const offset=new THREE.Vector3(0,5.1,9.5).applyQuaternion(car.quaternion);const target=car.position.clone().add(new THREE.Vector3(0,1,0));camera.position.lerp(target.clone().add(offset),1-Math.pow(.001,dt));camera.lookAt(target);
renderer.render(scene,camera)}
requestAnimationFrame(animate);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))});
document.querySelector('#loading').classList.add('hidden');
