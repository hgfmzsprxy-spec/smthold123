// Brings the soldier on the hero banner to life by bending his picture on the GPU:
// the rifle and hands kick back hard, the head follows softer, and the bottom edge never moves.
// Positions are in pixels of the full 2560 x 1034 artwork, sizes of the kick included.
const LAYER = { x: 1060, width: 1420, height: 1034 };
const KICK = { gun: 21, head: 13, body: 9, climb: 0.0125 }; // pixels, pixels, pixels, radians
const SHOULDER = [1960, 440];

const VERTEX = `#version 300 es
in vec2 corner;
out vec2 uv;
void main() {
  uv = vec2(corner.x, 1.0 - corner.y);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D art;
uniform vec4 kick;   // gun, head, body, climb
uniform vec2 breath; // chest, sway
const vec2 BACK = vec2(0.9945, 0.1046);
const vec2 SHOULDER = vec2(${SHOULDER[0]}.0, ${SHOULDER[1]}.0);

void main() {
  vec2 p = vec2(${LAYER.x}.0, 0.0) + uv * vec2(${LAYER.width}.0, ${LAYER.height}.0);
  float standing = 1.0 - smoothstep(560.0, 1034.0, p.y);
  float gun = (1.0 - smoothstep(1720.0, 1980.0, p.x)) * (1.0 - smoothstep(560.0, 860.0, p.y));
  float head = smoothstep(1690.0, 1830.0, p.x) * (1.0 - smoothstep(320.0, 500.0, p.y));

  vec2 arm = p - SHOULDER;
  vec2 move = BACK * kick.z * standing;
  move += (BACK * (kick.x - kick.z) + vec2(-arm.y, arm.x) * kick.w) * gun;
  move += BACK * (kick.y - kick.z) * head * (1.0 - gun);
  move += vec2(breath.y, -breath.x) * standing;
  color = texture(art, (p - move - vec2(${LAYER.x}.0, 0.0)) / vec2(${LAYER.width}.0, ${LAYER.height}.0), -0.7);
}`;

// 0 -> 1 in a few hundredths of a second, then a damped return that slightly overshoots.
function recoilCurve(time) {
  const attack = 0.032;
  if (time <= 0 || time > 0.9) return 0;
  if (time < attack) return Math.sin((time / attack) * (Math.PI / 2));
  const after = time - attack;
  return Math.exp(-8.5 * after) * Math.cos(9.5 * after);
}

// Pose of the soldier for a list of shot ages in seconds.
export function getPose(seconds, shotAges) {
  // Shots in quick succession add up, but only to a limit, so he never tips over.
  const total = (delay) => {
    const sum = shotAges.reduce((value, age) => value + recoilCurve(age - delay), 0);
    return sum > 1 ? 1 + Math.tanh((sum - 1) * 0.6) * 0.35 : sum;
  };
  const gun = total(0);
  return {
    gun: gun * KICK.gun,
    head: total(0.022) * KICK.head,
    body: total(0.012) * KICK.body,
    climb: total(0.01) * KICK.climb,
    chest: Math.sin(seconds * 1.55) * 3.4,
    sway: Math.sin(seconds * 0.72 + 1) * 2.4,
  };
}

// Where the muzzle ends up in that pose, so flash and bullet start at the barrel.
export function getMuzzleOffset(pose, muzzle) {
  return {
    x: 0.9945 * pose.gun - (muzzle.y - SHOULDER[1]) * pose.climb + pose.sway,
    y: 0.1046 * pose.gun + (muzzle.x - SHOULDER[0]) * pose.climb - pose.chest,
  };
}

// Returns null when WebGL 2 is missing; the plain picture simply stays in place then.
export function createSoldier(canvas, image) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const kick = gl.getUniformLocation(program, "kick");
  const breath = gl.getUniformLocation(program, "breath");

  return {
    resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio));
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    draw(pose) {
      gl.uniform4f(kick, pose.gun, pose.head, pose.body, pose.climb);
      gl.uniform2f(breath, pose.chest, pose.sway);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}
