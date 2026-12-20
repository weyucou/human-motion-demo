import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { readFileSync } from 'fs';

const data = readFileSync('./models/Soldier.glb');
const loader = new GLTFLoader();

loader.parse(data.buffer, '', (gltf) => {
  console.log('Animations:', gltf.animations.map((a, i) => `${i}: ${a.name}`));
  console.log('Scene children:', gltf.scene.children.map(c => c.name));
}, (err) => console.error(err));
