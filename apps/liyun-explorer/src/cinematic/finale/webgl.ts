import type { Face, Point } from './voxels';
import { drawGeometry, mapGeometry, type Geometry } from './assembly';

type View = { eye: Point; right: Point; up: Point; forward: Point; focal: number };
const vertex = `
attribute vec3 aPosition;
attribute vec3 aColor;
attribute float aTexture;
uniform vec3 uEye, uRight, uUp, uForward, uOffset;
uniform vec2 uScale;
varying vec3 vColor, vPosition;
varying float vTexture, vFog, vHeight;
void main() {
  vColor = aColor; vPosition = aPosition; vTexture = aTexture;
  vec3 position = aPosition + uOffset;
  vHeight = position.y;
  if (aTexture < 0.0) {
    gl_Position = vec4(aPosition, 1.0); vFog = 0.0;
  } else {
    vec3 relative = position - uEye;
    float depth = dot(relative, uForward);
    gl_Position = vec4(dot(relative, uRight) * uScale.x,
      dot(relative, uUp) * uScale.y - depth * .02, 1.005 * depth - 1.14, depth);
    vFog = smoothstep(42.0, 183.0, depth);
  }
}`;
const fragment = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vColor, vPosition;
varying float vTexture, vFog, vHeight;
uniform bool uClipGround;
void main() {
  if (uClipGround && vHeight < 0.0) discard;
  vec3 cell = floor((vPosition + vec3(.023, .017, .025)) * 8.3333);
  float variation = fract(sin(dot(cell, vec3(14.931, 8.173, 23.619))) * 437.32);
  vec3 color = vColor * (1.0 + (variation - .57) * max(vTexture, 0.0));
  gl_FragColor = vec4(mix(color, vec3(.53, .57, .47), vFog * .37), 1.0);
}`;

function color(hex: string) {
  return [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16) / 255);
}

export function createWebGlScene(gl: WebGLRenderingContext, terrain: Face[], vegetation: Geometry<Face[]>[], buildings: Geometry<Face[]>[]) {
  const buffer = gl.createBuffer(), program = gl.createProgram();
  if (!buffer || !program) return null;
  function compile(type: number, source: string) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) { gl.deleteShader(shader); return null; }
    gl.attachShader(program!, shader);
    return shader;
  }
  const vert = compile(gl.VERTEX_SHADER, vertex), frag = compile(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (vert) gl.deleteShader(vert);
  if (frag) gl.deleteShader(frag);
  const dispose = () => { gl.deleteBuffer(buffer); gl.deleteProgram(program); };
  if (!vert || !frag || !gl.getProgramParameter(program, gl.LINK_STATUS)) { dispose(); return null; }
  const vertices = (faces: Face[]) => faces.reduce((total, face) => total + Math.max(0, face.points.length - 2) * 3, 0);
  const sceneVertices = [...vegetation, ...buildings].reduce((total, { settled, construction }) => {
    total += vertices(settled);
    for (const { shape, landed } of construction?.motions ?? []) total += vertices(shape) + (landed ? vertices(landed) : 0);
    return total;
  }, vertices(terrain));
  const skyVertices = 18;
  let values: Float32Array | undefined = new Float32Array((skyVertices + sceneVertices) * 7);
  let cursor = 0;
  const shades = new Map<string, number[]>();
  function push([x, y, z]: Point, [r, g, b]: number[], texture: number) {
    const packed = values!;
    packed[cursor++] = x; packed[cursor++] = y; packed[cursor++] = z;
    packed[cursor++] = r; packed[cursor++] = g; packed[cursor++] = b;
    packed[cursor++] = texture;
  }
  function skyBand(a: number, b: number, bottom: string, top: string) {
    const base = color(bottom), peak = color(top), z = .99999;
    push([-1,a,z], base, -1); push([1,a,z], base, -1); push([-1,b,z], peak, -1);
    push([-1,b,z], peak, -1); push([1,a,z], base, -1); push([1,b,z], peak, -1);
  }
  skyBand(-1, -.38, '#273d36', '#987b62');
  skyBand(-.38, .04, '#987b62', '#a1a17d');
  skyBand(.04, 1, '#a1a17d', '#26483f');
  function add(faces: Face[], texture: number) {
    const start = cursor / 7;
    for (const face of faces) {
      let shade = shades.get(face.color);
      if (!shade) {
        shade = color(face.color);
        shades.set(face.color, shade);
      }
      for (let i = 1; i < face.points.length - 1; i++) {
        push(face.points[0], shade, texture); push(face.points[i], shade, texture); push(face.points[i + 1], shade, texture);
      }
    }
    return { start, count: cursor / 7 - start };
  }
  const land = add(terrain, .045);
  const ranges = (objects: Geometry<Face[]>[], texture: number) =>
    objects.map(object => mapGeometry(object, faces => add(faces, texture)));
  const plants = ranges(vegetation, .035), sites = ranges(buildings, .115);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, values, gl.STATIC_DRAW);
  values = undefined;
  gl.useProgram(program);
  for (const [name, size, offset] of [['aPosition',3,0],['aColor',3,12],['aTexture',1,24]] as const) {
    const location = gl.getAttribLocation(program, name);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 28, offset);
    gl.enableVertexAttribArray(location);
  }
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const eye = uniform('uEye'), right = uniform('uRight'), up = uniform('uUp'), forward = uniform('uForward'), scale = uniform('uScale');
  const offset = uniform('uOffset'), clipGround = uniform('uClipGround');
  function drawRange(range: ReturnType<typeof add>, delta: Point, clipsToGround: boolean) {
    if (!range.count) return;
    gl.uniform3f(offset, ...delta);
    gl.uniform1i(clipGround, Number(clipsToGround));
    gl.drawArrays(gl.TRIANGLES, range.start, range.count);
  }
  return {
    draw(view: View, width: number, height: number, time: number) {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform3f(eye, ...view.eye); gl.uniform3f(right, ...view.right);
      gl.uniform3f(up, ...view.up); gl.uniform3f(forward, ...view.forward);
      gl.uniform2f(scale, view.focal * 2 / width, view.focal * 2 / height);
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
      gl.depthMask(false);
      gl.uniform1i(clipGround, 0);
      gl.drawArrays(gl.TRIANGLES, 0, skyVertices);
      gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
      drawRange(land, [0, 0, 0], false);
      for (const plant of plants) drawGeometry(plant, time, drawRange);
      gl.enable(gl.CULL_FACE);
      for (const site of sites) drawGeometry(site, time, drawRange);
    },
    dispose,
  };
}
