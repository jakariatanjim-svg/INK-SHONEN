import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

// Final screen passes: heat haze, sun god rays, and per-object motion blur on the car.
// The car is drawn alone into its own target, so only its pixels get blurred.
const CinematicShader = {
  uniforms: {
    tDiffuse: { value: null },
    tCar: { value: null },
    carVel: { value: new THREE.Vector2() },
    sunUV: { value: new THREE.Vector2(0.5, 0.5) },
    sunStrength: { value: 0 },
    haze: { value: 0 },
    time: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform sampler2D tCar;
    uniform vec2 carVel;
    uniform vec2 sunUV;
    uniform float sunStrength;
    uniform float haze;
    uniform float time;
    varying vec2 vUv;

    void main() {
      vec2 uv = vUv;

      // Heat haze: the sunlit road ahead, in the lower part of the screen, shimmers.
      float band = smoothstep(0.5, 0.12, uv.y) * haze;
      float wave = sin(uv.y * 180.0 + time * 5.0) * sin(uv.x * 23.0 - time * 3.0);
      vec2 warped = uv + vec2(wave * 0.0025 * band, 0.0);
      vec3 col = texture2D(tDiffuse, warped).rgb;

      // God rays: bright pixels are smeared toward the sun's screen position.
      // This does not check occluders, so rays can pass over objects.
      if (sunStrength > 0.0) {
        vec2 stepUv = (sunUV - uv) / 40.0;
        vec2 p = uv;
        vec3 acc = vec3(0.0);
        float w = 1.0;
        for (int i = 0; i < 40; i++) {
          p += stepUv;
          vec3 s = texture2D(tDiffuse, clamp(p, 0.0, 1.0)).rgb;
          float bright = max(max(s.r, s.g), s.b) - 0.85;
          acc += max(bright, 0.0) * w;
          w *= 0.95;
        }
        col += acc * sunStrength * 0.02 * vec3(1.0, 0.93, 0.78);
      }

      // Motion blur on the car only: smear its pixels along its screen velocity.
      vec4 carSharp = texture2D(tCar, uv);
      vec4 car = carSharp;
      float speed = length(carVel);
      if (speed > 0.00005) {
        vec3 sum = vec3(0.0);
        float alpha = 0.0;
        for (int i = 0; i < 9; i++) {
          float t = float(i) / 8.0 - 0.5;
          vec4 s = texture2D(tCar, uv - carVel * t);
          sum += s.rgb * s.a;
          alpha += s.a;
        }
        vec4 blurred = vec4(sum / max(alpha, 0.0001), alpha / 9.0);
        car = mix(carSharp, blurred, clamp(speed * 300.0, 0.0, 1.0));
      }
      col = mix(col, car.rgb, car.a);
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export function createCinematic(renderer, scene, camera, sunDirection) {
  const pr = renderer.getPixelRatio();
  const w = window.innerWidth * pr;
  const h = window.innerHeight * pr;

  const carTarget = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(
    renderer,
    new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }),
  );
  composer.addPass(new RenderPass(scene, camera));
  const pass = new ShaderPass(CinematicShader);
  pass.uniforms.tCar.value = carTarget.texture;
  composer.addPass(pass);
  composer.addPass(new OutputPass());

  const prevViewProj = new THREE.Matrix4();
  const viewProj = new THREE.Matrix4();
  const clearColour = new THREE.Color();
  const v = new THREE.Vector3();
  const toUv = (vec, matrix) => {
    v.copy(vec).applyMatrix4(matrix);
    return new THREE.Vector2(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5);
  };
  let time = 0;
  let first = true;

  function renderCarOnly() {
    const background = scene.background;
    const autoUpdate = renderer.shadowMap.autoUpdate;
    renderer.getClearColor(clearColour);
    const clearAlpha = renderer.getClearAlpha();
    scene.background = null;
    // Shadows were updated by the last full frame, so the car pass does not redo them.
    renderer.shadowMap.autoUpdate = false;
    renderer.setClearColor(0x000000, 0);
    camera.layers.set(1);
    renderer.setRenderTarget(carTarget);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    camera.layers.set(0);
    camera.layers.enable(1);
    renderer.setClearColor(clearColour, clearAlpha);
    scene.background = background;
    renderer.shadowMap.autoUpdate = autoUpdate;
  }

  return {
    // car: { now: [x, z], prev: [x, z] } in world units. Effects can be turned off by flag.
    render({ dt, carNow, carPrev, hazeOn, blurOn, raysOn }) {
      time += dt;
      camera.updateMatrixWorld();
      viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);

      // Motion blur: the car's screen position now, against its position last frame.
      if (blurOn && carNow) {
        renderCarOnly();
        const now = toUv(new THREE.Vector3(carNow[0], 1, carNow[1]), viewProj);
        const before = first
          ? now
          : toUv(new THREE.Vector3(carPrev[0], 1, carPrev[1]), prevViewProj);
        const vel = now.sub(before).multiplyScalar(2.0);
        pass.uniforms.carVel.value.copy(vel);
      } else {
        pass.uniforms.carVel.value.set(0, 0);
        renderer.setRenderTarget(carTarget);
        renderer.setClearColor(0x000000, 0);
        renderer.clear();
        renderer.setRenderTarget(null);
      }

      // God rays: strongest when the sun is in front of the camera.
      const forward = camera.getWorldDirection(new THREE.Vector3());
      const facing = forward.dot(sunDirection);
      if (raysOn && facing > 0.2) {
        const sunPoint = camera.position.clone().addScaledVector(sunDirection, 800);
        const sunUV = toUv(sunPoint, viewProj);
        pass.uniforms.sunUV.value.copy(sunUV);
        pass.uniforms.sunStrength.value = THREE.MathUtils.smoothstep(facing, 0.2, 0.6) * 0.6;
      } else {
        pass.uniforms.sunStrength.value = 0;
      }

      pass.uniforms.haze.value = hazeOn ? 1 : 0;
      pass.uniforms.time.value = time;
      prevViewProj.copy(viewProj);
      first = false;
      composer.render(dt);
    },
    setSize(width, height) {
      const ratio = renderer.getPixelRatio();
      composer.setSize(width, height);
      carTarget.setSize(width * ratio, height * ratio);
    },
  };
}
