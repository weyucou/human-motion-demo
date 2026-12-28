import { readFileSync } from 'fs';

// Reads the GLB's JSON chunk directly: GLTFLoader needs browser APIs to load textures.
const data = readFileSync(process.argv[2] ?? './models/Soldier.glb');
const gltf = JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12)));

console.log('Animations:', (gltf.animations ?? []).map((a, i) => `${i}: ${a.name}`));
console.log('Scene children:', gltf.scenes[gltf.scene ?? 0].nodes.map(i => gltf.nodes[i].name));
