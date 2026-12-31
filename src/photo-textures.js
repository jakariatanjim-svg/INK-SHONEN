import * as THREE from 'three';
import manifest from '../scripts/photo-assets.json';

// Poly Haven photoscan maps, listed in scripts/photo-assets.json and saved to public/textures/
// by scripts/fetch-assets.js during the build. The material keeps its procedural texture until
// a file loads, so a missing file (for example in the dev server) does not break anything.
export function loadPhotoscan(material, key, repeat = [1, 1]) {
  const set = manifest[key];
  if (!set) return;
  const loader = new THREE.TextureLoader();
  const prepare = (tex, srgb) => {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = 8;
    return tex;
  };
  const url = (suffix) => `/textures/${set.slug}_${suffix}_${set.res}.jpg`;
  loader.load(url('diff'), (tex) => {
    material.map = prepare(tex, true);
    material.userData.pomEnabled = false;
    material.needsUpdate = true;
  }, undefined, () => {});
  loader.load(url('nor_gl'), (tex) => {
    material.normalMap = prepare(tex, false);
    material.needsUpdate = true;
  }, undefined, () => {});
  loader.load(url('rough'), (tex) => {
    material.roughnessMap = prepare(tex, false);
    material.needsUpdate = true;
  }, undefined, () => {});
}
