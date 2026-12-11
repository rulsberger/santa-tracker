import RenderNode from '@arcgis/core/views/3d/webgl/RenderNode';
import SpatialReference from '@arcgis/core/geometry/SpatialReference';
import { renderCoordinateTransformAt } from '@arcgis/core/views/3d/webgl';
import tracker from '../../stores/tracker';
import readiness from '../../stores/readiness';
import { smoothedGround, smoothedSleigh } from '../../stores/glide';
import { routeHeading, santaModelRequested, markSantaModelFailed } from '../TrackerMap/layers';
import { easeHeading } from './follow';
import { createGroundTracker } from './ground';
import type { Route } from '../../eta/route';
import type * as THREE from 'three';

const MODEL_URL = `${import.meta.env.BASE_URL}models/santa.glb`;
/** His height in meters (15 ft); the model is normalized to one unit tall. */
const SCALE = 4.6;
/** Meters above the sampled ground his feet sit at, absorbing small terrain-sample differences. */
const LIFT_M = 0;
/** Minimum time between ground probes; each reads one pixel back from the GPU. */
const PROBE_GAP_MS = 100;
/** Share of the measured gap closed per probe, so a stray reading cannot jerk him. */
const PROBE_GAIN = 0.3;
/** Readings beyond this are a tree, car or roof in front of his feet, not the ground. */
const PROBE_MAX_RISE_M = 6;
/** The probe never moves him more than this from the ground service's height. */
const PROBE_MAX_OFFSET_M = 15;
/** Reads the SDK depth at his feet and packs the 24-bit value into RGB. */
const PROBE_FRAGMENT = /* glsl */ `
uniform highp sampler2D uSdkDepth;
uniform vec2 uPixel;
void main() {
  float z = texelFetch(uSdkDepth, ivec2(uPixel), 0).r;
  float v = floor(z * 16777215.0 + 0.5);
  float r = floor(v / 65536.0);
  float g = floor((v - r * 65536.0) / 256.0);
  float b = v - r * 65536.0 - g * 256.0;
  gl_FragColor = vec4(r, g, b, 255.0) / 255.0;
}
`;
/** The model faces +Z; after the Y-up to Z-up turn that is south, so turn half a circle to face north. */
const FACING_OFFSET_DEG = 180;
/** Gestures played in turn on the upper body while he keeps walking. `&clip=<name>` pins a single full-body clip. */
const GESTURES = ['wave_hello', 'thumbs_up', 'wave_hello', 'ho_ho_ho_laugh'];
/** Seconds of plain walking between gestures. */
const WALK_GAP_SECONDS = 4;
/** Seconds to blend a gesture's upper body in and out over the walk. */
const GESTURE_BLEND_SECONDS = 0.3;
/** Bones a gesture drives; the legs, hips and spine stay with the walk. glTF track names have their dots stripped. */
const UPPER_BODY =
  /^(clavicle|upper_arm|forearm|hand|thumb|index|middle|ring|pinky|neck|head|jaw|beard|mustache|hat|pompom)/;
const isUpperTrack = (track: THREE.KeyframeTrack) => UPPER_BODY.test(track.name);

export { santaModelRequested };

/**
 * Default is solid (no occlusion by the scene). `?depth=ghost` shows the occluded parts as a screen-door, icy tint,
 * `?depth=hide` drops them entirely, `?depth=show` is a diagnostic that paints him with the measured depth ratios
 * (R = scene/his depth, G = the same with the depth texture flipped vertically, B = his distance / 200 m).
 */
const OCCLUSION_MODES = { off: 0, hide: 1, show: 2, ghost: 3 } as const;
const occlusionMode = () => {
  const q = new URLSearchParams(window.location.search).get('depth');
  return q && q in OCCLUSION_MODES ? OCCLUSION_MODES[q as keyof typeof OCCLUSION_MODES] : OCCLUSION_MODES.off;
};

/** Experimental: `?probe` lets a depth probe at his feet adjust his height to the mesh. Off by default (it overshot). */
const probeEnabled = new URLSearchParams(window.location.search).has('probe');

/** Meters of slack so his feet, which stand on the ground the SDK also drew, are not cut by depth quantization. */
const OCCLUSION_BIAS_M = 0.4;
/** The ghost tolerates more: on slopes his feet sink into the mesh a bit, and that should read as standing, not ghosted. */
const OCCLUSION_GHOST_BIAS_M = 2.0;
/** Extra slack per meter of distance, as the SDK's 24-bit depth gets coarser far away. */
const OCCLUSION_BIAS_PER_M = 0.002;

const OCCLUSION_DECLARATIONS = /* glsl */ `
uniform highp sampler2D uSdkDepth;
uniform vec2 uSdkNearFar;
uniform vec2 uOurNearFar;
uniform int uOcclusion;
float santaLinearDepth(float z, vec2 nf) {
  float ndc = z * 2.0 - 1.0;
  return 2.0 * nf.x * nf.y / ((nf.y + nf.x) - ndc * (nf.y - nf.x));
}
`;

/** Drops fragments that lie behind what the SDK already drew (buildings, trees, terrain) at the same pixel. */
const OCCLUSION_TEST = /* glsl */ `
bool santaOccluded = false;
float santaRatio = 3.0;
float santaFlip = 3.0;
int santaSizeY = 0;
float santaDist = 0.0;
if (uOcclusion != 0) {
  float sdkZ = texelFetch(uSdkDepth, ivec2(gl_FragCoord.xy), 0).r;
  if (sdkZ < 1.0) {
    float sdkLinear = santaLinearDepth(sdkZ, uSdkNearFar);
    float ourLinear = santaLinearDepth(gl_FragCoord.z, uOurNearFar);
    santaRatio = sdkLinear / ourLinear;
    ivec2 sdkSize = textureSize(uSdkDepth, 0);
    float flipZ = texelFetch(uSdkDepth, ivec2(int(gl_FragCoord.x), sdkSize.y - 1 - int(gl_FragCoord.y)), 0).r;
    santaFlip = flipZ < 1.0 ? santaLinearDepth(flipZ, uSdkNearFar) / ourLinear : 3.0;
    santaSizeY = sdkSize.y;
    santaDist = ourLinear;
    float bias = uOcclusion == 3 ? ${OCCLUSION_GHOST_BIAS_M.toFixed(2)} : ${OCCLUSION_BIAS_M.toFixed(2)};
    santaOccluded = ourLinear > sdkLinear + bias + sdkLinear * ${OCCLUSION_BIAS_PER_M};
  }
  if (santaOccluded && uOcclusion == 1) discard;
}
`;

const OCCLUSION_TINT = /* glsl */ `
if (uOcclusion == 2) {
  gl_FragColor.rgb = vec3(clamp(santaRatio / 2.0, 0.0, 1.0), clamp(santaFlip / 2.0, 0.0, 1.0), clamp(santaDist / 200.0, 0.0, 1.0));
}
if (santaOccluded) {
  if (uOcclusion == 2) {
    // debug colors above
  } else {
    // Screen-door transparency: the offscreen target has no blending to rely on.
    ivec2 px = ivec2(gl_FragCoord.xy);
    if (((px.x + px.y) & 1) == 1) discard;
    gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.6, 0.85, 1.0), 0.7);
  }
}
`;

/**
 * Spike: draws the animated Santa glTF with Three.js inside the SceneView's own WebGL context through a RenderNode.
 * Returns a disposer. Position and heading come from the same smoothed sleigh the follow camera uses.
 */
export const startSantaNode = (view: __esri.SceneView, getRoute: () => Route): (() => void) => {
  let disposed = false;
  readiness.setSantaPending(true);
  let heading = 0;
  let lastHeadingAt = performance.now();
  const groundUnder = createGroundTracker(view);
  let nodeRef: RenderNode | undefined;
  let target: THREE.WebGLRenderTarget | undefined;
  let offscreen: THREE.WebGLRenderTarget | undefined;
  let quadScene: THREE.Scene | undefined;
  let quadCamera: THREE.OrthographicCamera | undefined;
  /**
   * The ground service is a smooth terrain model, while the Google mesh he must stand on can sit several meters
   * higher (or lower). A 1x1 probe reads the SDK depth at his feet and nudges this offset until they meet.
   */
  let groundOffset = 0;
  let probeTarget: THREE.WebGLRenderTarget | undefined;
  let probeScene: THREE.Scene | undefined;
  let probeUniforms: { uSdkDepth: { value: THREE.Texture | null }; uPixel: { value: THREE.Vector2 } } | undefined;
  let probeAt = 0;
  /** Uniforms that let his materials test against the SDK's depth; the texture is a stand-in for the SDK's own. */
  let occlusion:
    | {
        texture: THREE.Texture;
        uniforms: {
          uSdkDepth: { value: THREE.Texture };
          uSdkNearFar: { value: THREE.Vector2 };
          uOurNearFar: { value: THREE.Vector2 };
          uOcclusion: { value: number };
        };
      }
    | undefined;

  type Ready = {
    three: typeof THREE;
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    group: THREE.Group;
    sun: THREE.DirectionalLight;
    ambient: THREE.AmbientLight;
    mixer: THREE.AnimationMixer;
    /** Pinned full-body clip (`&clip=`), when set. */
    pinned?: THREE.AnimationAction;
    walkLegs?: THREE.AnimationAction;
    /** The walk's arms and head, faded out while a gesture owns the upper body. */
    walkUpper?: THREE.AnimationAction;
    gestures: { action: THREE.AnimationAction; seconds: number }[];
    gesture: number;
    /** Time (ms) the current gesture started, or 0 while just walking. */
    gestureStart: number;
    nextGestureAt: number;
    last: number;
  };
  let ready: Ready | undefined;

  const init = async (gl: WebGL2RenderingContext) => {
    const [three, { GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
      import('three'),
      import('three/examples/jsm/loaders/GLTFLoader.js'),
      import('three/examples/jsm/libs/meshopt_decoder.module.js')
    ]);
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const gltf = await loader.loadAsync(MODEL_URL);
    if (disposed) return;
    const renderer = new three.WebGLRenderer({ canvas: gl.canvas as HTMLCanvasElement, context: gl });
    renderer.autoClear = false;
    renderer.outputColorSpace = three.SRGBColorSpace;
    const scene = new three.Scene();
    const group = new three.Group();
    group.matrixAutoUpdate = false;
    gltf.scene.traverse((o) => (o.frustumCulled = false));
    group.add(gltf.scene);
    gltf.scene.updateMatrixWorld(true);
    const size = new three.Box3().setFromObject(gltf.scene, true).getSize(new three.Vector3());
    if (size.y > 0) gltf.scene.scale.multiplyScalar(1 / size.y);
    const sun = new three.DirectionalLight(0xffffff, 1);
    const ambient = new three.AmbientLight(0xffffff, 0.5);
    scene.add(group, sun, sun.target, ambient);
    const camera = new three.PerspectiveCamera();
    const sdkDepth = new three.Texture();
    occlusion = {
      texture: sdkDepth,
      uniforms: {
        uSdkDepth: { value: sdkDepth },
        uSdkNearFar: { value: new three.Vector2(1, 2) },
        uOurNearFar: { value: new three.Vector2(1, 2) },
        uOcclusion: { value: occlusionMode() }
      }
    };
    const shared = occlusion.uniforms;
    gltf.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        material.onBeforeCompile = (shader) => {
          Object.assign(shader.uniforms, shared);
          shader.fragmentShader = shader.fragmentShader
            .replace('void main() {', `${OCCLUSION_DECLARATIONS}\nvoid main() {`)
            .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${OCCLUSION_TEST}`)
            .replace('#include <dithering_fragment>', `#include <dithering_fragment>\n${OCCLUSION_TINT}`);
        };
        material.customProgramCacheKey = () => 'santa-occlusion';
        material.needsUpdate = true;
      }
    });
    camera.matrixAutoUpdate = false;
    camera.matrixWorldAutoUpdate = false;
    const mixer = new three.AnimationMixer(gltf.scene);
    const forced = new URLSearchParams(window.location.search).get('clip');
    const find = (name: string) => three.AnimationClip.findByName(gltf.animations, name);
    const subClip = (clip: THREE.AnimationClip, name: string, keep: (t: THREE.KeyframeTrack) => boolean) =>
      new three.AnimationClip(name, clip.duration, clip.tracks.filter(keep));
    const pinnedClip = forced ? find(forced) : undefined;
    const walk = find('walk_forward');
    let pinned: THREE.AnimationAction | undefined;
    let walkLegs: THREE.AnimationAction | undefined;
    let walkUpper: THREE.AnimationAction | undefined;
    const gestures: Ready['gestures'] = [];
    if (pinnedClip || !walk) {
      const clip = pinnedClip ?? gltf.animations[0];
      if (clip) pinned = mixer.clipAction(clip).play();
    } else {
      walkLegs = mixer.clipAction(subClip(walk, 'walk_legs', (t) => !isUpperTrack(t))).play();
      walkUpper = mixer.clipAction(subClip(walk, 'walk_upper', isUpperTrack)).play();
      for (const name of GESTURES) {
        const clip = find(name);
        if (!clip) continue;
        const action = mixer.clipAction(subClip(clip, `${name}_upper`, isUpperTrack));
        action.setLoop(three.LoopOnce, 1);
        action.clampWhenFinished = false;
        gestures.push({ action, seconds: clip.duration });
      }
    }
    // Stand the first pose on the ground, centered on the point: feet at the origin, body centered horizontally.
    mixer.update(0);
    group.updateMatrixWorld(true);
    const box = new three.Box3().setFromObject(gltf.scene, true);
    const center = box.getCenter(new three.Vector3());
    gltf.scene.position.set(-center.x, -box.min.y, -center.z);
    ready = {
      three,
      renderer,
      scene,
      camera,
      group,
      sun,
      ambient,
      mixer,
      pinned,
      walkLegs,
      walkUpper,
      gestures,
      gesture: -1,
      gestureStart: 0,
      nextGestureAt: performance.now() + WALK_GAP_SECONDS * 1000,
      last: performance.now()
    };
    readiness.setSantaPending(false);
    nodeRef?.requestRender();
  };

  const draw = (node: RenderNode, inputs: __esri.ManagedFBO[]): __esri.ManagedFBO | undefined => {
    const input = inputs.find((i) => i.name === 'opaque-color') ?? inputs[0];
    const gl = node.gl;
    if (!ready) {
      if (!nodeRef) {
        nodeRef = node;
        init(gl).catch((e) => {
          readiness.setSantaPending(false);
          markSantaModelFailed();
          console.error('Santa model failed to load', e);
        });
      }
      return input;
    }
    const now = performance.now();
    const pos = smoothedSleigh(now);
    const snap = tracker.snapshot;
    if (!pos || !snap) return input;

    const ground = smoothedGround(now) ?? groundUnder.at(pos.lon, pos.lat, now);
    if (ground === undefined) return input;
    heading = easeHeading(heading, routeHeading(getRoute(), snap.mHigh), now - lastHeadingAt);
    lastHeadingAt = now;

    const { three, renderer, scene, camera, group, sun, ambient, mixer, gestures, walkUpper } = ready;
    if (gestures.length && walkUpper) {
      if (ready.gestureStart === 0 && now >= ready.nextGestureAt) {
        ready.gesture = (ready.gesture + 1) % gestures.length;
        ready.gestureStart = now;
        gestures[ready.gesture].action.reset().play();
      }
      let weight = 0;
      if (ready.gestureStart !== 0) {
        const current = gestures[ready.gesture];
        const t = (now - ready.gestureStart) / 1000;
        weight = Math.max(0, Math.min(1, t / GESTURE_BLEND_SECONDS, (current.seconds - t) / GESTURE_BLEND_SECONDS));
        current.action.setEffectiveWeight(weight);
        if (t >= current.seconds) {
          current.action.stop();
          ready.gestureStart = 0;
          ready.nextGestureAt = now + WALK_GAP_SECONDS * 1000;
        }
      }
      walkUpper.setEffectiveWeight(1 - weight);
    }
    const enu = renderCoordinateTransformAt(
      view,
      [pos.lon, pos.lat, ground + groundOffset + LIFT_M],
      SpatialReference.WGS84,
      new Array(16)
    );
    if (!enu) return input;
    // The model sits at the origin and its translation moves into the view matrix instead: millions of meters from
    // the globe's center, float32 bone matrices lose about half a meter, which tears a 4.6 m skinned model apart.
    const origin = new three.Matrix4().fromArray(enu);
    const anchor = new three.Matrix4().makeTranslation(enu[12], enu[13], enu[14]);
    const model = origin
      .clone()
      .setPosition(0, 0, 0)
      .multiply(new three.Matrix4().makeRotationZ(((-heading + FACING_OFFSET_DEG) * Math.PI) / 180))
      .multiply(new three.Matrix4().makeRotationX(Math.PI / 2))
      .multiply(new three.Matrix4().makeScale(SCALE, SCALE, SCALE));
    group.matrix.copy(model);

    const cam = node.camera;
    camera.projectionMatrix.fromArray(cam.projectionMatrix);
    camera.matrixWorldInverse.fromArray(cam.viewMatrix).multiply(anchor);
    camera.matrixWorld.copy(camera.matrixWorldInverse).invert();
    camera.matrix.copy(camera.matrixWorld);
    // The SDK's near/far planes span the whole globe, which wrecks depth precision for a 4.6 m model, so fit them to him.
    const pm = camera.projectionMatrix.elements;
    const sdkDepthHandle = (input.getTexture(gl.DEPTH_STENCIL_ATTACHMENT) as unknown as { _glName?: WebGLTexture })
      ?._glName;
    // Where his feet are on screen and in view space, before the near/far refit below, for the ground probe.
    let probePixel: [number, number] | undefined;
    const feet = new three.Vector3().setFromMatrixPosition(camera.matrixWorldInverse);
    if (pm[11] === -1 && feet.z < 0 && sdkDepthHandle && occlusionMode() !== 0) {
      const nx = (pm[0] * feet.x + pm[8] * feet.z) / -feet.z;
      const ny = (pm[5] * feet.y + pm[9] * feet.z) / -feet.z;
      if (Math.abs(nx) < 1 && Math.abs(ny) < 1) {
        probePixel = [
          Math.floor((nx * 0.5 + 0.5) * gl.drawingBufferWidth),
          Math.floor((ny * 0.5 + 0.5) * gl.drawingBufferHeight)
        ];
      }
    }
    if (occlusion) {
      const u = occlusion.uniforms;
      const perspective = pm[11] === -1;
      // Perspective only; the SDK's near/far come from its own, unrefitted projection.
      u.uOcclusion.value = perspective && sdkDepthHandle ? occlusionMode() : 0;
      if (perspective) u.uSdkNearFar.value.set(pm[14] / (pm[10] - 1), pm[14] / (pm[10] + 1));
    }
    if (pm[11] === -1) {
      const dist = new three.Vector3().setFromMatrixPosition(camera.matrixWorld).length();
      const near = Math.max(0.1, dist - SCALE * 4);
      const far = dist + SCALE * 4;
      pm[10] = -(far + near) / (far - near);
      pm[14] = (-2 * far * near) / (far - near);
      occlusion?.uniforms.uOurNearFar.value.set(near, far);
    }
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();

    // Lit independently of the SDK sun so he stays bright at night: a key light from above plus strong ambient.
    sun.color.set(0xffffff);
    sun.intensity = 2;
    sun.position.set(
      enu[8] + enu[4] * 0.5 + enu[0] * 0.3,
      enu[9] + enu[5] * 0.5 + enu[1] * 0.3,
      enu[10] + enu[6] * 0.5 + enu[2] * 0.3
    );
    ambient.color.set(0xffffff);
    ambient.intensity = 2;

    mixer.update((now - ready.last) / 1000);
    ready.last = now;

    node.bindRenderTarget();
    const sdkFbo = gl.getParameter(gl.FRAMEBUFFER_BINDING) as WebGLFramebuffer | null;
    renderer.resetState();
    // Santa gets his own depth buffer so he is never sliced by the SDK's terrain depth or by his own overlapping parts.
    const w = gl.drawingBufferWidth;
    const h = gl.drawingBufferHeight;
    if (!offscreen) {
      offscreen = new three.WebGLRenderTarget(w, h, { samples: 4 });
      const quadMaterial = new three.ShaderMaterial({
        uniforms: { uColor: { value: offscreen.texture } },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: `
          uniform sampler2D uColor;
          varying vec2 vUv;
          void main() { gl_FragColor = texture2D(uColor, vUv); }`,
        transparent: true,
        blending: three.CustomBlending,
        blendEquation: three.AddEquation,
        blendSrc: three.OneFactor,
        blendDst: three.OneMinusSrcAlphaFactor,
        depthTest: false,
        depthWrite: false
      });
      quadScene = new three.Scene();
      quadScene.add(new three.Mesh(new three.PlaneGeometry(2, 2), quadMaterial));
      quadCamera = new three.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    }
    if (offscreen.width !== w || offscreen.height !== h) offscreen.setSize(w, h);
    if (!probeEnabled) groundOffset = 0;
    if (occlusion && sdkDepthHandle) {
      // Bind the SDK's own depth texture into the stand-in; it is only read while drawing into our offscreen target,
      // never while it is attached to the framebuffer being drawn to, so there is no feedback loop.
      const props = renderer.properties.get(occlusion.texture) as {
        __webglTexture?: WebGLTexture;
        __webglInit?: boolean;
      };
      props.__webglTexture = sdkDepthHandle;
      props.__webglInit = true;
    }
    if (probeEnabled && probePixel && occlusion && quadCamera && now - probeAt > PROBE_GAP_MS) {
      probeAt = now;
      if (!probeTarget) {
        probeTarget = new three.WebGLRenderTarget(1, 1, { depthBuffer: false });
        probeUniforms = { uSdkDepth: { value: occlusion.texture }, uPixel: { value: new three.Vector2() } };
        probeScene = new three.Scene();
        probeScene.add(
          new three.Mesh(
            new three.PlaneGeometry(2, 2),
            new three.ShaderMaterial({
              uniforms: probeUniforms,
              vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
              fragmentShader: PROBE_FRAGMENT,
              blending: three.NoBlending,
              depthTest: false,
              depthWrite: false
            })
          )
        );
      }
      probeUniforms!.uPixel.value.set(probePixel[0], probePixel[1]);
      renderer.setRenderTarget(probeTarget);
      renderer.render(probeScene!, quadCamera);
      const rgba = new Uint8Array(4);
      renderer.readRenderTargetPixels(probeTarget, 0, 0, 1, 1, rgba);
      const depth = (rgba[0] * 65536 + rgba[1] * 256 + rgba[2]) / 16777215;
      if (depth < 1) {
        const { x: n, y: f } = occlusion.uniforms.uSdkNearFar.value;
        const ndc = depth * 2 - 1;
        const surface = (2 * n * f) / (f + n - ndc * (f - n));
        const scale = surface / -feet.z;
        const up = new three.Vector3(enu[8], enu[9], enu[10]).transformDirection(camera.matrixWorldInverse);
        // Height of the visible surface above his feet along the ray through them; trees or cars in front give big values.
        const rise = feet
          .clone()
          .multiplyScalar(scale - 1)
          .dot(up);
        if (Math.abs(rise) < PROBE_MAX_RISE_M) {
          groundOffset = Math.max(-PROBE_MAX_OFFSET_M, Math.min(PROBE_MAX_OFFSET_M, groundOffset + rise * PROBE_GAIN));
        }
      }
    }
    renderer.setRenderTarget(offscreen);
    renderer.setClearColor(0x000000, 0);
    renderer.clear(true, true, true);
    renderer.render(scene, camera);

    // Three binds the canvas when drawing to the screen, so wrap the SDK framebuffer in a render target.
    target ??= new three.WebGLRenderTarget(1, 1, { depthBuffer: false });
    renderer.setRenderTarget(target);
    (renderer.properties.get(target) as { __webglFramebuffer?: WebGLFramebuffer | null }).__webglFramebuffer = sdkFbo;
    // cam.viewport is narrower than the framebuffer when the view has padding, but the projection spans the full buffer.
    target.viewport.set(0, 0, w, h);
    target.scissorTest = false;
    renderer.render(quadScene!, quadCamera!);
    node.resetWebGLState();
    // The animation advances every frame, so keep the pipeline drawing.
    node.requestRender();
    return input;
  };

  const Node = RenderNode.createSubclass({
    consumes: { required: ['opaque-color'] },
    produces: 'opaque-color',
    render(this: RenderNode, inputs: __esri.ManagedFBO[]) {
      return draw(this, inputs);
    }
  }) as unknown as new (props: { view: __esri.SceneView }) => RenderNode;
  const node = new Node({ view });
  return () => {
    disposed = true;
    readiness.setSantaPending(false);
    ready?.renderer.dispose();
    (node as unknown as { destroy?: () => void }).destroy?.();
  };
};
