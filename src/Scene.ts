import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const keys = [
  [0, [3.7, 1.5, -4.3], [0, 0.66, -0.3], 38],
  [0.12, [3.3, 1.9, -3.9], [0, 0.65, -0.55], 42],
  [0.26, [3.3, 1.9, -3.9], [0, 0.65, -0.55], 42],
  [0.4, [4, 1.65, 2.2], [0, 0.6, 0], 43],
  [0.52, [0, 2.1, 5.7], [0, 0.8, 0.5], 40],
  [0.68, [0, 2.1, 5.7], [0, 0.8, 0.5], 40],
  [0.82, [0, 2.6, 12.7], [0, 1.15, -3], 32],
  [1, [0, 4.62, 9.3], [0, 0, -3], 27],
] as const;
export function tunnel(container: HTMLElement, onReady: () => void) {
  const renderer = new T.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene();
  scene.background = new T.Color("#101319");
  scene.fog = new T.FogExp2("#101319", 0.016);
  const pmrem = new T.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.025);
  scene.environment = environment.texture;
  room.dispose();
  pmrem.dispose();
  const camera = new T.PerspectiveCamera(45, 1, 0.08, 90);
  const mat = (col: string, metal = 0.4, rough = 0.34, em = 0) =>
    new T.MeshStandardMaterial({
      color: col,
      metalness: metal,
      roughness: rough,
      emissive: col,
      emissiveIntensity: em,
    });
  const wall = mat("#20242c", 0.57, 0.35),
    rib = mat("#14161c", 0.6, 0.27),
    white = mat("#eaf2ff", 0.1, 0.27, 5),
    orange = mat("#ff6520", 0.15, 0.2, 4);
  const box = (pos: number[], dim: number[], m: T.Material) => {
    const mesh = new T.Mesh(new T.BoxGeometry(dim[0], dim[1], dim[2]), m);
    mesh.position.set(pos[0], pos[1], pos[2]);
    scene.add(mesh);
    return mesh;
  };
  box([-5.3, 2.45, -4], [0.3, 5.2, 58], wall);
  box([5.3, 2.45, -4], [0.3, 5.2, 58], wall);
  box([0, 5.25, -4], [10.8, 0.3, 58], wall);
  function bar(a: T.Vector3, b: T.Vector3, thick: number, m: T.Material) {
    const mid = a.clone().add(b).multiplyScalar(0.5),
      delta = b.clone().sub(a);
    const o = box(mid.toArray(), [thick, delta.length(), thick], m);
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize());
  }
  for (let z = -32; z <= 24; z += 3) {
    const pts = [
      [-5.05, 0.03],
      [-5.05, 3.55],
      [-3.65, 5],
      [3.65, 5],
      [5.05, 3.55],
      [5.05, 0.03],
    ].map(([x, y]) => new T.Vector3(x, y, z));
    for (let i = 0; i < pts.length - 1; i++) {
      bar(pts[i], pts[i + 1], 0.18, rib);
      bar(
        pts[i].clone().multiply(new T.Vector3(0.978, 0.978, 1)),
        pts[i + 1].clone().multiply(new T.Vector3(0.978, 0.978, 1)),
        0.045,
        white,
      );
    }
  }
  for (const x of [-4.99, 4.99]) box([x, 0.55, -4], [0.045, 0.045, 57], orange);
  const floor = new Reflector(new T.PlaneGeometry(90, 90), {
    color: 0x555961,
    textureWidth: 768,
    textureHeight: 768,
    multisample: 0,
  });
  floor.rotateX(-Math.PI / 2);
  scene.add(floor);
  const hemi = new T.HemisphereLight(0xf0f5ff, 0x292b35, 1.3);
  scene.add(hemi);
  for (const [x, y, z, intensity] of [
    [-3, 4, -3, 25],
    [3, 4, 2, 35],
    [0, 4, -9, 30],
    [0, 4, 8, 35],
  ]) {
    const l = new T.PointLight(0xffffff, intensity, 18, 2);
    l.position.set(x, y, z);
    scene.add(l);
  }
  // Contact shadow on top of the reflective surface.
  const cv = document.createElement("canvas");
  cv.width = cv.height = 256;
  const ctx = cv.getContext("2d")!;
  let grad = ctx.createRadialGradient(128, 128, 15, 128, 128, 122);
  grad.addColorStop(0, "rgba(0,0,0,.9)");
  grad.addColorStop(0.65, "rgba(0,0,0,.6)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(3.2, 5.5),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(cv),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotateX(-Math.PI / 2);
  shadow.position.y = 0.009;
  scene.add(shadow);
  const draco = new DRACOLoader().setDecoderPath("/cinema/draco/");
  let loaded = false,
    disposed = false,
    t = 0;
  let paint: T.MeshPhysicalMaterial | undefined;
  let front: T.Object3D | undefined, rear: T.Object3D | undefined;
  const color = new T.Color("#ff6520");
  new GLTFLoader().setDRACOLoader(draco).load(
    "/cinema/rig-ferrari.glb",
    (g) => {
      if (disposed) return;
      const model = g.scene;
      const names: Record<string, T.Material> = {
        body: (paint = new T.MeshPhysicalMaterial({
          color,
          metalness: 0.62,
          roughness: 0.19,
          clearcoat: 1,
          clearcoatRoughness: 0.085,
          envMapIntensity: 1.25,
        })),
        glass: new T.MeshPhysicalMaterial({
          color: 0x151c26,
          metalness: 0.32,
          roughness: 0.09,
          clearcoat: 1,
        }),
        leds: new T.MeshStandardMaterial({
          color: 0xf1f5ff,
          emissive: 0xbcdfff,
          emissiveIntensity: 2.4,
        }),
      };
      model.traverse((o) => {
        if (o instanceof T.Mesh) {
          const m =
            names[o.name] || (o.name.endsWith("_paint") ? paint : undefined);
          if (m) o.material = m;
        }
      });
      front = model.getObjectByName("FrontHoodHinge");
      rear = model.getObjectByName("RearDeckHinge");
      const bb = new T.Box3().setFromObject(model);
      model.position.y = -bb.min.y + 0.018;
      scene.add(model);
      loaded = true;
      draw(t);
      onReady();
    },
    undefined,
    () => {},
  );
  container.appendChild(renderer.domElement);
  function draw(v: number) {
    t = Math.max(0, Math.min(1, v));
    if (!loaded || disposed) return;
    for (let i = 0; i < keys.length - 1; i++) {
      const [a, p, q, l] = keys[i],
        [z, P, Q, L] = keys[i + 1];
      if (t <= z) {
        let u = (t - a) / (z - a);
        u = u * u * (3 - 2 * u);
        camera.position.copy(new T.Vector3(...p).lerp(new T.Vector3(...P), u));
        camera.lookAt(new T.Vector3(...q).lerp(new T.Vector3(...Q), u));
        camera.fov = (2 * Math.atan(18 / (l + (L - l) * u)) * 180) / Math.PI;
        if (camera.aspect < 1) camera.fov = Math.min(95, camera.fov * 1.5);
        camera.updateProjectionMatrix();
        break;
      }
    }
    const smooth = (a: number, b: number, v: number) => {
      const u = Math.max(0, Math.min(1, (v - a) / (b - a)));
      return u * u * (3 - 2 * u);
    };
    if (front)
      front.rotation.x =
        0.84 * smooth(0.08, 0.18, t) * (1 - smooth(0.26, 0.34, t));
    if (rear)
      rear.rotation.x =
        1.0 * smooth(0.48, 0.6, t) * (1 - smooth(0.68, 0.76, t));
    renderer.render(scene, camera);
  }
  const resize = () => {
    if (disposed) return;
    const { clientWidth: w, clientHeight: h } = container;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    draw(t);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();
  return {
    draw,
    setColor(c: string) {
      color.set(c);
      if (paint) paint.color.copy(color);
      draw(t);
    },
    dispose() {
      disposed = true;
      ro.disconnect();
      draco.dispose();
      scene.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          ms.forEach((m) => m.dispose());
        }
      });
      environment.dispose();
      floor.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
