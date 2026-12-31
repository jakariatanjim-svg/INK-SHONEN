import * as THREE from 'three';

// Shared rendering upgrades for the track and the car:
// cascaded shadow maps, parallax occlusion mapping and leaf translucency.
// Patches are chained, so several can be applied to one material.

const pomMaterials = [];

// Adds a shader patch without replacing one that is already there.
function chainPatch(material, name, patch) {
  const previous = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    if (previous) previous(shader, renderer);
    patch(shader);
  };
  const previousKey = material.customProgramCacheKey;
  material.customProgramCacheKey = function () {
    return (previousKey ? previousKey.call(this) : '') + '|' + name;
  };
  material.needsUpdate = true;
}

// Sun shadows: one shadow map covering the track. CSM was tried here, but its shader
// patch caused WebGL errors that stopped some meshes (including the car) from drawing.
export function setupSunShadows(sun) {
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0005;
}

// Parallax occlusion mapping. The height map is ray-marched in tangent space,
// and the shifted UV is used for the colour, normal and roughness maps.
const POM_FUNCTIONS = `
uniform sampler2D pomHeightMap;
uniform float pomScale;
vec2 pomCompute(vec2 uv) {
  vec3 N = normalize(vNormal);
  vec3 dp1 = dFdx(vViewPosition);
  vec3 dp2 = dFdy(vViewPosition);
  vec2 duv1 = dFdx(uv);
  vec2 duv2 = dFdy(uv);
  vec3 dp2perp = cross(dp2, N);
  vec3 dp1perp = cross(N, dp1);
  vec3 T = dp2perp * duv1.x + dp1perp * duv2.x;
  vec3 B = dp2perp * duv1.y + dp1perp * duv2.y;
  float invmax = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-12));
  vec3 V = normalize(vViewPosition);
  vec3 Vt = vec3(dot(V, T), dot(V, B), dot(V, N)) * invmax;
  vec2 delta = -Vt.xy / max(Vt.z, 0.25) * pomScale;
  const float layers = 16.0;
  float layerDepth = 1.0 / layers;
  vec2 step = delta / layers;
  float curDepth = 0.0;
  vec2 curUv = uv;
  float h = texture2D(pomHeightMap, curUv).r;
  for (int i = 0; i < 16; i++) {
    if (curDepth >= 1.0 - h) break;
    curUv += step;
    h = texture2D(pomHeightMap, curUv).r;
    curDepth += layerDepth;
  }
  // Refine between the last two layers so the edges of the relief stay smooth.
  vec2 prevUv = curUv - step;
  float after = (1.0 - h) - curDepth;
  float before = (1.0 - texture2D(pomHeightMap, prevUv).r) - (curDepth - layerDepth);
  float weight = clamp(after / (after - before + 1e-5), 0.0, 1.0);
  return mix(curUv, prevUv, weight);
}
`;

export function applyParallax(material) {
  material.userData.pomUniform = { value: 0 };
  pomMaterials.push(material);
  chainPatch(material, 'pom', (shader) => {
    shader.uniforms.pomHeightMap = { value: material.userData.pomHeight };
    shader.uniforms.pomScale = material.userData.pomUniform;
    shader.fragmentShader = shader.fragmentShader.replace(
      'void main() {',
      `${POM_FUNCTIONS}\nvoid main() {\n  vec2 pomUv = pomCompute(vMapUv);\n#define vMapUv pomUv\n#define vNormalMapUv pomUv\n#define vRoughnessMapUv pomUv\n`,
    );
  });
}

// Leaf translucency: light from behind shines through the leaf, so a backlit canopy glows.
export function applyLeafTranslucency(material) {
  chainPatch(material, 'leaf', (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
for (int i = 0; i < NUM_DIR_LIGHTS; i++) {
  float backlit = pow(clamp(dot(normalize(vViewPosition), -directionalLights[i].direction), 0.0, 1.0), 3.0);
  reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[i].color * backlit * 0.9;
}
#endif
`,
    );
  });
}

// Adds the per-material patches (parallax and leaf translucency) to the track and car materials.
export function setupGraphics(scene) {
  const materials = new Set();
  scene.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) materials.add(m);
  });
  materials.forEach((m) => {
    if (m.userData.pomHeight) applyParallax(m);
    if (m.userData.leaf) applyLeafTranslucency(m);
  });
  // Every light must be on layer 1 so the car-only pass can light the car.
  scene.traverse((o) => { if (o.isLight) o.layers.enable(1); });
}

export function updateGraphics() {
  for (const m of pomMaterials) {
    m.userData.pomUniform.value = m.userData.pomEnabled === false ? 0 : (m.userData.pomScale || 0);
  }
}
