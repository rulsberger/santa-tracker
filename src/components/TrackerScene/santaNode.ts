import RenderNode from '@arcgis/core/views/3d/webgl/RenderNode';
import SpatialReference from '@arcgis/core/geometry/SpatialReference';
import Point from '@arcgis/core/geometry/Point';
import { renderCoordinateTransformAt } from '@arcgis/core/views/3d/webgl';
import tracker from '../../stores/tracker';
import readiness from '../../stores/readiness';
import { smoothedSleigh } from '../../stores/glide';
import { routeHeading, santaModelRequested, markSantaModelFailed } from '../TrackerMap/layers';
import { easeHeading } from './follow';
import type { Route } from '../../eta/route';
import type * as THREE from 'three';

const MODEL_URL = `${import.meta.env.BASE_URL}models/santa.glb`;
/** His height in meters (15 ft); the model is normalized to one unit tall. */
const SCALE = 4.6;
/** Meters above the sampled ground his feet sit at, absorbing small terrain-sample differences. */
const LIFT_M = 0.3;
/** The model faces +Z; after the Y-up to Z-up turn that is south, so turn half a circle to face north. */
const FACING_OFFSET_DEG = 180;
/** A parade routine, one pass of each clip: walking along, with waves, a thumbs up and a laugh. `&clip=<name>` pins a clip. */
const ROUTINE = [
  'walk_forward',
  'wave_hello',
  'walk_forward',
  'thumbs_up',
  'walk_forward',
  'wave_hello',
  'walk_forward',
  'ho_ho_ho_laugh'
];
const CROSSFADE_SECONDS = 0.25;

export { santaModelRequested };

/**
 * Spike: draws the animated Santa glTF with Three.js inside the SceneView's own WebGL context through a RenderNode.
 * Returns a disposer. Position and heading come from the same smoothed sleigh the follow camera uses.
 */
export const startSantaNode = (view: __esri.SceneView, getRoute: () => Route): (() => void) => {
  let disposed = false;
  readiness.setSantaPending(true);
  let heading = 0;
  let lastHeadingAt = performance.now();
  let ground = 0;
  let groundAt = 0;
  let groundPending = false;
  let groundKnown = false;
  let nodeRef: RenderNode | undefined;
  let target: THREE.WebGLRenderTarget | undefined;
  let offscreen: THREE.WebGLRenderTarget | undefined;
  let quadScene: THREE.Scene | undefined;
  let quadCamera: THREE.OrthographicCamera | undefined;

  type Ready = {
    three: typeof THREE;
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    group: THREE.Group;
    sun: THREE.DirectionalLight;
    ambient: THREE.AmbientLight;
    mixer: THREE.AnimationMixer;
    actions: { action: THREE.AnimationAction; seconds: number }[];
    current: number;
    last: number;
  };
  let ready: Ready | undefined;
  let nextClipAt = 0;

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
    camera.matrixAutoUpdate = false;
    camera.matrixWorldAutoUpdate = false;
    const mixer = new three.AnimationMixer(gltf.scene);
    const forced = new URLSearchParams(window.location.search).get('clip');
    const steps = forced ? [forced] : ROUTINE;
    // Each step lasts one pass of its clip.
    const actions = steps
      .map((name) => three.AnimationClip.findByName(gltf.animations, name))
      .filter((clip): clip is THREE.AnimationClip => !!clip)
      .map((clip) => ({ action: mixer.clipAction(clip), seconds: clip.duration }));
    if (!actions.length && gltf.animations[0]) {
      actions.push({ action: mixer.clipAction(gltf.animations[0]), seconds: gltf.animations[0].duration });
    }
    actions[0]?.action.play();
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
      actions,
      current: 0,
      last: performance.now()
    };
    nextClipAt = performance.now() + (actions[0]?.seconds ?? 0) * 1000;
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

    if (!groundPending && now - groundAt > 500) {
      groundAt = now;
      groundPending = true;
      const point = new Point({ longitude: pos.lon, latitude: pos.lat, spatialReference: SpatialReference.WGS84 });
      // The elevation service, not the view's sampler: while terrain tiles stream in, the sampler returns coarse
      // tiles (hundreds of meters off) or "no data" (~3e37), which puts him far above or below the camera.
      view.map?.ground
        ?.queryElevation(point)
        .then((r) => {
          const z = (r.geometry as Point).z;
          if (z != null && Number.isFinite(z) && Math.abs(z) < 9000) {
            ground = z;
            groundKnown = true;
          }
        })
        .catch((): void => undefined)
        .finally(() => (groundPending = false));
    }
    if (!groundKnown) return input;
    heading = easeHeading(heading, routeHeading(getRoute(), snap.mHigh), now - lastHeadingAt);
    lastHeadingAt = now;

    const { three, renderer, scene, camera, group, sun, ambient, mixer, actions } = ready;
    if (actions.length > 1 && now >= nextClipAt) {
      const from = actions[ready.current].action;
      ready.current = (ready.current + 1) % actions.length;
      actions[ready.current].action.reset().play().crossFadeFrom(from, CROSSFADE_SECONDS, false);
      nextClipAt = now + actions[ready.current].seconds * 1000;
    }
    const enu = renderCoordinateTransformAt(
      view,
      [pos.lon, pos.lat, ground + LIFT_M],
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
    if (pm[11] === -1) {
      const dist = new three.Vector3().setFromMatrixPosition(camera.matrixWorld).length();
      const near = Math.max(0.1, dist - SCALE * 4);
      const far = dist + SCALE * 4;
      pm[10] = -(far + near) / (far - near);
      pm[14] = (-2 * far * near) / (far - near);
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
