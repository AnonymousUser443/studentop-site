import * as THREE from 'three';
import gsap from 'gsap';

const sites = [
  [-3.65, 0.42],
  [-1.35, -0.62],
  [1.25, 0.42],
  [3.65, -0.65],
] as const;

const baseAzimuth = 0.39;
const baseElevation = 0.78;
const surface = 0.05;

const surfaceMaterial = (color: string, metalness = 0) => new THREE.MeshStandardMaterial({
  color, roughness: 0.69, metalness,
});

function roundedSlab(width: number, depth: number, height: number, radius: number, material: THREE.Material) {
  const x = width / 2 - radius;
  const z = depth / 2 - radius;
  const shape = new THREE.Shape();
  shape.moveTo(-x, -z - radius);
  shape.lineTo(x, -z - radius);
  shape.quadraticCurveTo(x + radius, -z - radius, x + radius, -z);
  shape.lineTo(x + radius, z);
  shape.quadraticCurveTo(x + radius, z + radius, x, z + radius);
  shape.lineTo(-x, z + radius);
  shape.quadraticCurveTo(-x - radius, z + radius, -x - radius, z);
  shape.lineTo(-x - radius, -z);
  shape.quadraticCurveTo(-x - radius, -z - radius, -x, -z - radius);

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: height, bevelEnabled: true, bevelSize: 0.031, bevelThickness: 0.031, bevelSegments: 2, curveSegments: 8,
  });
  geometry.rotateX(-Math.PI / 2);
  const piece = new THREE.Mesh(geometry, material);
  piece.castShadow = true;
  piece.receiveShadow = true;
  return piece;
}

function box(parent: THREE.Object3D, material: THREE.Material, size: [number, number, number], at: [number, number, number]) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...at);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function piping(parent: THREE.Object3D, points: THREE.Vector3[], radius: number, material: THREE.Material) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 30, radius, 8, false), material);
  parent.add(mesh);
  return mesh;
}

function grid() {
  const positions: number[] = [];
  for (let x = -5; x <= 5; x += 0.5) positions.push(x, surface, -3, x, surface, 3);
  for (let z = -3; z <= 3; z += 0.5) positions.push(-5, surface, z, 5, surface, z);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: '#567064', transparent: true, opacity: 0.18 }));
}

function label(index: number) {
  const source = document.createElement('canvas');
  source.width = 96;
  source.height = 96;
  const context = source.getContext('2d')!;
  context.fillStyle = '#244638';
  context.strokeStyle = '#ead09a';
  context.lineWidth = 4;
  context.beginPath();
  context.arc(48, 48, 38, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  context.fillStyle = '#f9efd5';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = '600 48px Georgia';
  context.fillText(String(index + 1), 48, 49);
  const texture = new THREE.CanvasTexture(source);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false }));
  sprite.scale.set(0.59, 0.59, 1);
  sprite.renderOrder = 2;
  return sprite;
}

function addModules(parent: THREE.Group) {
  const dark = surfaceMaterial('#31584e');
  const jade = surfaceMaterial('#598578');
  const pale = surfaceMaterial('#d5dfc6');
  const parchment = surfaceMaterial('#e9d8af');
  const bronze = surfaceMaterial('#bf9150', 0.21);
  const wire = new THREE.MeshBasicMaterial({ color: '#e3b86e' });

  return sites.map(([x, z], index) => {
    const site = new THREE.Group();
    site.position.set(x, surface + 0.01, z);
    parent.add(site);

    const pad = roundedSlab(1.68, 1.53, 0.12, 0.16, pale);
    site.add(pad);
    const outlineMaterial = new THREE.MeshBasicMaterial({ color: '#efb950', transparent: true, depthWrite: false });
    const outline = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.022, 8, 64), outlineMaterial);
    outline.rotation.x = -Math.PI / 2;
    outline.position.y = 0.03;
    site.add(outline);

    const marker = label(index);
    marker.position.set(0, 0.23, 1.02);
    site.add(marker);

    const model = new THREE.Group();
    model.position.y = 0.15;
    site.add(model);

    if (index === 0) {
      // A pinned brief and loose pieces each sit on their own task slot.
      box(model, dark, [1.2, 0.68, 0.13], [0, 0.38, -0.33]);
      box(model, parchment, [0.98, 0.51, 0.028], [0, 0.39, -0.25]);
      for (let row = 0; row < 3; row += 1) {
        box(model, jade, [0.49 - row * 0.08, 0.024, 0.014], [-0.06, 0.52 - row * 0.12, -0.23]);
        box(model, bronze, [0.059, 0.059, 0.015], [-0.39, 0.52 - row * 0.12, -0.23]);
      }
      box(model, jade, [0.33, 0.14, 0.37], [-0.39, 0.07, 0.26]);
      box(model, parchment, [0.35, 0.09, 0.29], [0.04, 0.045, 0.34]);
      box(model, bronze, [0.26, 0.18, 0.32], [0.46, 0.09, 0.14]);
    } else if (index === 1) {
      // A small working mock-up with a screen, a base, and a plug-in block.
      box(model, dark, [1.30, 0.14, 0.92], [0, 0.07, -0.04]);
      box(model, jade, [0.15, 0.44, 0.17], [-0.05, 0.34, -0.27]);
      box(model, dark, [1.07, 0.68, 0.13], [-0.05, 0.66, -0.29]);
      box(model, jade, [0.91, 0.54, 0.025], [-0.05, 0.68, -0.21]);
      box(model, parchment, [0.21, 0.31, 0.018], [-0.30, 0.67, -0.191]);
      box(model, pale, [0.43, 0.105, 0.018], [0.09, 0.78, -0.191]);
      box(model, pale, [0.43, 0.11, 0.018], [0.09, 0.60, -0.191]);
      box(model, bronze, [0.27, 0.22, 0.22], [0.43, 0.25, 0.24]);
      box(model, pale, [0.55, 0.043, 0.23], [-0.13, 0.16, 0.24]);
    } else if (index === 2) {
      // Two modules connected by exposed runs above the pad.
      for (const side of [-1, 1]) {
        box(model, dark, [0.36, 0.79, 0.49], [side * 0.41, 0.395, -0.21]);
        box(model, jade, [0.35, 0.19, 0.43], [side * 0.41, 0.87, -0.21]);
        box(model, parchment, [0.14, 0.066, 0.027], [side * 0.41, 0.58, 0.047]);
        box(model, jade, [0.38, 0.16, 0.37], [side * 0.41, 0.08, 0.31]);
      }
      for (const lane of [-0.13, 0.12]) {
        piping(model, [
          new THREE.Vector3(-0.42, 0.94, lane - 0.2), new THREE.Vector3(-0.27, 1.13, lane - 0.2),
          new THREE.Vector3(0.25, 1.13, lane - 0.2), new THREE.Vector3(0.42, 0.94, lane - 0.2),
        ], 0.044, bronze);
      }
      piping(model, [new THREE.Vector3(-0.41, 0.17, 0.31), new THREE.Vector3(0, 0.1, 0.49), new THREE.Vector3(0.41, 0.17, 0.31)], 0.036, wire);
    } else {
      // A raised inspection panel and its test pieces.
      box(model, jade, [1.03, 0.16, 1.02], [0, 0.08, -0.07]);
      box(model, dark, [0.75, 0.75, 0.16], [0, 0.47, -0.30]);
      box(model, parchment, [0.57, 0.55, 0.03], [0, 0.49, -0.20]);
      const check = new THREE.Vector3(-0.16, 0.48, -0.173);
      const elbow = new THREE.Vector3(-0.036, 0.37, -0.173);
      piping(model, [check, check.clone().lerp(elbow, 0.5), elbow], 0.035, jade);
      const end = new THREE.Vector3(0.18, 0.62, -0.173);
      piping(model, [elbow, elbow.clone().lerp(end, 0.5), end], 0.035, jade);
      for (let slot = -1; slot <= 1; slot += 1) box(model, bronze, [0.19, 0.10, 0.22], [slot * 0.27, 0.2, 0.27]);
    }

    return { model, outline, outlineMaterial };
  });
}

export function createSandbox(canvas: HTMLCanvasElement, startCue: number, reducedMotion: boolean) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-6, 6, 4, -4, 0.1, 80);
  const view = { azimuth: baseAzimuth, elevation: baseElevation };
  const target = new THREE.Vector3(0, 0.10, 0);

  scene.add(new THREE.HemisphereLight('#fff9e8', '#5b6e64', 2.1));
  const keyLight = new THREE.DirectionalLight('#fff2ce', 1.85);
  keyLight.position.set(-5, 10, 5.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  Object.assign(keyLight.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 0.5, far: 28 });
  keyLight.shadow.normalBias = 0.035;
  scene.add(keyLight);

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.ShadowMaterial({ color: '#2b3323', opacity: 0.22 }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.57;
  shadow.receiveShadow = true;
  scene.add(shadow);

  const board = new THREE.Group();
  scene.add(board);
  const base = roundedSlab(10.7, 6.45, 0.3, 0.31, surfaceMaterial('#38594b'));
  base.position.y = -0.46;
  const trim = roundedSlab(10.69, 6.44, 0.043, 0.30, surfaceMaterial('#c09352', 0.25));
  trim.position.y = -0.15;
  const top = roundedSlab(10.56, 6.32, 0.101, 0.28, surfaceMaterial('#b1bc9e'));
  top.position.y = -0.107;
  board.add(base, trim, top, grid());

  const routeBase = new THREE.Color('#557468');
  const routeActive = new THREE.Color('#cd963a');
  const routes = sites.slice(0, -1).map(([x, z], index) => {
    const [nextX, nextZ] = sites[index + 1];
    const points = [
      new THREE.Vector3(x, surface + 0.011, z), new THREE.Vector3(x + 0.9, surface + 0.011, z),
      new THREE.Vector3(nextX - 0.85, surface + 0.011, nextZ), new THREE.Vector3(nextX, surface + 0.011, nextZ),
    ];
    const material = new THREE.MeshBasicMaterial({ color: routeBase });
    piping(board, points, 0.052, material);
    return material;
  });

  // Parallel floor traces make the upper surface read as a working plan from any angle.
  const trace = new THREE.LineBasicMaterial({ color: '#5e7869', transparent: true, opacity: 0.56 });
  for (const direction of [-1, 1]) {
    for (let lane = 0; lane < 3; lane += 1) {
      const inset = lane * 0.12;
      const geometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-4.8 + inset, surface, direction * (1.65 + inset)),
        new THREE.Vector3(-4.8 + inset, surface, direction * (2.57 - inset)),
        new THREE.Vector3(4.8 - inset, surface, direction * (2.57 - inset)),
        new THREE.Vector3(4.8 - inset, surface, direction * (1.65 + inset)),
      ]);
      board.add(new THREE.Line(geometry, trace));
    }
  }

  const modules = addModules(board);
  let cueAnimation: gsap.core.Timeline | undefined;
  let cameraAnimation: gsap.core.Tween | undefined;
  let reduced = reducedMotion;
  let active = false;
  let frozen = false;
  let dragging = false;
  let surveyFrame = 0;
  let lastSample = 0;
  let resumeAfter = 0;
  let direction = -1;

  function render(updateShadows = false) {
    const range = 19;
    const groundRange = Math.cos(view.elevation) * range;
    camera.position.set(Math.sin(view.azimuth) * groundRange, Math.sin(view.elevation) * range, Math.cos(view.azimuth) * groundRange);
    camera.lookAt(target);
    if (updateShadows) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
  }

  function survey(now: number) {
    surveyFrame = 0;
    if (!active || frozen || reduced || dragging) return;
    const elapsed = lastSample ? now - lastSample : 0;
    if (lastSample === 0 || elapsed >= 1000 / 30) {
      lastSample = now;
      if (elapsed && now >= resumeAfter) {
        const limit = direction < 0 ? -0.42 : 0.75;
        const remaining = (limit - view.azimuth) * direction;
        if (remaining <= .002) direction *= -1;
        else {
          const speed = THREE.MathUtils.clamp(remaining * 0.28, 0.025, 0.086);
          view.azimuth += direction * Math.min(remaining, Math.min(elapsed, 80) * speed / 1000);
          render();
        }
      }
    }
    surveyFrame = requestAnimationFrame(survey);
  }

  function updateSurvey() {
    if (active && !frozen && !reduced && !dragging) {
      if (!surveyFrame) {
        lastSample = 0;
        surveyFrame = requestAnimationFrame(survey);
      }
    } else if (surveyFrame) {
      cancelAnimationFrame(surveyFrame);
      surveyFrame = 0;
    }
  }

  function resize() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const aspect = width / height;
    const span = 12.55;
    camera.left = -span / 2;
    camera.right = span / 2;
    camera.top = span / aspect / 2;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    render();
  }

  function setCue(cue: number, animate = true) {
    cueAnimation?.kill();
    const motion = animate && !reduced;
    const timeline = gsap.timeline({ paused: true, onUpdate: () => render(true) });
    modules.forEach(({ model, outline, outlineMaterial }, index) => {
      const active = cue === index;
      timeline.to(model.scale, { y: index <= cue ? 1 : 0.09, duration: motion ? 0.56 : 0, ease: 'power3.out' }, 0);
      timeline.to(outlineMaterial, { opacity: active ? 0.95 : index < cue ? 0.38 : 0.08, duration: motion ? 0.4 : 0 }, 0);
      timeline.to(outline.scale, { x: active ? 1.06 : 1, y: active ? 1.06 : 1, duration: motion ? 0.48 : 0 }, 0);
    });
    routes.forEach((route, index) => {
      const { r, g, b } = index < cue ? routeActive : routeBase;
      timeline.to(route.color, { r, g, b, duration: motion ? 0.49 : 0 }, 0);
    });
    cueAnimation = frozen ? timeline : timeline.play();
    render();
  }

  setCue(startCue, false);
  resize();

  return {
    resize,
    setCue,
    setReducedMotion(value: boolean) {
      reduced = value;
      if (value) {
        cueAnimation?.progress(1);
        cameraAnimation?.progress(1);
      }
      updateSurvey();
    },
    setPresentation(visible: boolean, freeze: boolean) {
      const entering = visible && !active;
      active = visible;
      frozen = freeze;
      if (entering) resumeAfter = performance.now() + 450;
      if (freeze) {
        cueAnimation?.pause();
        cameraAnimation?.pause();
      } else if (visible) {
        cueAnimation?.resume();
        cameraAnimation?.resume();
      }
      updateSurvey();
    },
    setDragging(value: boolean) {
      dragging = value;
      if (!value) resumeAfter = performance.now() + 1700;
      updateSurvey();
    },
    orbit(deltaX: number, deltaY: number) {
      cameraAnimation?.kill();
      view.azimuth = THREE.MathUtils.clamp(view.azimuth - deltaX * 0.006, -0.54, 0.87);
      view.elevation = THREE.MathUtils.clamp(view.elevation + deltaY * 0.006, 0.52, 1.13);
      render();
    },
    reset() {
      cameraAnimation?.kill();
      direction = -1;
      resumeAfter = performance.now() + 1800;
      cameraAnimation = gsap.to(view, { azimuth: baseAzimuth, elevation: baseElevation, duration: reduced ? 0 : 0.52, onUpdate: render });
    },
    dispose() {
      cancelAnimationFrame(surveyFrame);
      cueAnimation?.kill();
      cameraAnimation?.kill();
      const resources = new Set<THREE.Material | THREE.BufferGeometry | THREE.Texture>();
      for (const object of scene.children) object.traverse((node) => {
        if (node instanceof THREE.Mesh || node instanceof THREE.Line) resources.add(node.geometry);
        if (node instanceof THREE.Mesh || node instanceof THREE.Line || node instanceof THREE.Sprite) {
          for (const material of [node.material].flat()) {
            resources.add(material);
            if (material instanceof THREE.SpriteMaterial && material.map) resources.add(material.map);
          }
        }
      });
      resources.forEach((resource) => resource.dispose());
      keyLight.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
