// Plasma Shader Animation - Vanilla JS Version
// Works with EJS templates - no React needed

const hexToRgb = (hex) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return [1, 0.5, 0.2];
  return [
    parseInt(result[1], 16) / 255,
    parseInt(result[2], 16) / 255,
    parseInt(result[3], 16) / 255
  ];
};

const vertex = `#version 300 es
precision highp float;
in vec2 position;
in vec2 uv;
out vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const fragment = `#version 300 es
precision highp float;
uniform vec2 iResolution;
uniform float iTime;
uniform vec3 uCustomColor;
uniform float uUseCustomColor;
uniform float uSpeed;
uniform float uDirection;
uniform float uScale;
uniform float uOpacity;
uniform vec2 uMouse;
uniform float uMouseInteractive;
out vec4 fragColor;

void mainImage(out vec4 o, vec2 C) {
  vec2 center = iResolution.xy * 0.5;
  C = (C - center) / uScale + center;
  
  vec2 mouseOffset = (uMouse - center) * 0.0002;
  C += mouseOffset * length(C - center) * step(0.5, uMouseInteractive);
  
  float i, d, z, T = iTime * uSpeed * uDirection;
  vec3 O, p, S;

  for (vec2 r = iResolution.xy, Q; ++i < 60.; O += o.w/d*o.xyz) {
    p = z*normalize(vec3(C-.5*r,r.y)); 
    p.z -= 4.; 
    S = p;
    d = p.y-T;
    
    p.x += .4*(1.+p.y)*sin(d + p.x*0.1)*cos(.34*d + p.x*0.05); 
    Q = p.xz *= mat2(cos(p.y+vec4(0,11,33,0)-T)); 
    z+= d = abs(sqrt(length(Q*Q)) - .25*(5.+S.y))/3.+8e-4; 
    o = 1.+sin(S.y+p.z*.5+S.z-length(S-p)+vec4(2,1,0,8));
  }
  
  o.xyz = tanh(O/1e4);
}

bool finite1(float x){ return !(isnan(x) || isinf(x)); }
vec3 sanitize(vec3 c){
  return vec3(
    finite1(c.r) ? c.r : 0.0,
    finite1(c.g) ? c.g : 0.0,
    finite1(c.b) ? c.b : 0.0
  );
}

void main() {
  vec4 o = vec4(0.0);
  mainImage(o, gl_FragCoord.xy);
  vec3 rgb = sanitize(o.rgb);
  
  float intensity = (rgb.r + rgb.g + rgb.b) / 3.0;
  vec3 customColor = intensity * uCustomColor;
  vec3 finalColor = mix(rgb, customColor, step(0.5, uUseCustomColor));
  
  float alpha = length(rgb) * uOpacity;
  fragColor = vec4(finalColor, alpha);
}`;

class Plasma {
  constructor(containerSelector, options = {}) {
    this.container = document.querySelector(containerSelector);
    if (!container) {
      console.error('Plasma: container not found:', containerSelector);
      return;
    }

    this.options = {
      color: options.color || '#ffffff',
      speed: options.speed || 1,
      direction: options.direction || 'forward',
      scale: options.scale || 1,
      opacity: options.opacity || 1,
      mouseInteractive: options.mouseInteractive !== false
    };

    this.mousePos = { x: 0, y: 0 };
    this.init();
  }

  init() {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2', {
        alpha: true,
        antialias: false
      });

      if (!gl) {
        console.error('Plasma: WebGL2 not supported');
        return;
      }

      this.gl = gl;
      this.canvas = canvas;
      canvas.style.display = 'block';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      this.container.appendChild(canvas);

      this.setupShaders();
      this.setupGeometry();
      this.setupUniforms();
      this.setupEventListeners();
      this.setupResize();
      this.animate();
    } catch (e) {
      console.error('Plasma init error:', e);
    }
  }

  setupShaders() {
    const vertexShader = this.gl.createShader(this.gl.VERTEX_SHADER);
    this.gl.shaderSource(vertexShader, vertex);
    this.gl.compileShader(vertexShader);

    if (!this.gl.getShaderParameter(vertexShader, this.gl.COMPILE_STATUS)) {
      console.error('Vertex shader error:', this.gl.getShaderInfoLog(vertexShader));
    }

    const fragmentShader = this.gl.createShader(this.gl.FRAGMENT_SHADER);
    this.gl.shaderSource(fragmentShader, fragment);
    this.gl.compileShader(fragmentShader);

    if (!this.gl.getShaderParameter(fragmentShader, this.gl.COMPILE_STATUS)) {
      console.error('Fragment shader error:', this.gl.getShaderInfoLog(fragmentShader));
    }

    this.program = this.gl.createProgram();
    this.gl.attachShader(this.program, vertexShader);
    this.gl.attachShader(this.program, fragmentShader);
    this.gl.linkProgram(this.program);

    if (!this.gl.getProgramParameter(this.program, this.gl.LINK_STATUS)) {
      console.error('Program link error:', this.gl.getProgramInfoLog(this.program));
    }

    this.gl.useProgram(this.program);
  }

  setupGeometry() {
    const positions = new Float32Array([-1, -1, 1, -1, -1, 1]);
    const positionBuffer = this.gl.createBuffer();
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, positionBuffer);
    this.gl.bufferData(this.gl.ARRAY_BUFFER, positions, this.gl.STATIC_DRAW);

    const positionLocation = this.gl.getAttribLocation(this.program, 'position');
    this.gl.enableVertexAttribArray(positionLocation);
    this.gl.vertexAttribPointer(positionLocation, 2, this.gl.FLOAT, false, 0, 0);
  }

  setupUniforms() {
    const customColorRgb = hexToRgb(this.options.color);
    const directionMultiplier = this.options.direction === 'reverse' ? -1.0 : 1.0;

    this.uniforms = {
      iTime: this.gl.getUniformLocation(this.program, 'iTime'),
      iResolution: this.gl.getUniformLocation(this.program, 'iResolution'),
      uCustomColor: this.gl.getUniformLocation(this.program, 'uCustomColor'),
      uUseCustomColor: this.gl.getUniformLocation(this.program, 'uUseCustomColor'),
      uSpeed: this.gl.getUniformLocation(this.program, 'uSpeed'),
      uDirection: this.gl.getUniformLocation(this.program, 'uDirection'),
      uScale: this.gl.getUniformLocation(this.program, 'uScale'),
      uOpacity: this.gl.getUniformLocation(this.program, 'uOpacity'),
      uMouse: this.gl.getUniformLocation(this.program, 'uMouse'),
      uMouseInteractive: this.gl.getUniformLocation(this.program, 'uMouseInteractive')
    };

    this.gl.uniform3f(this.uniforms.uCustomColor, customColorRgb[0], customColorRgb[1], customColorRgb[2]);
    this.gl.uniform1f(this.uniforms.uUseCustomColor, 1.0);
    this.gl.uniform1f(this.uniforms.uSpeed, this.options.speed * 0.4);
    this.gl.uniform1f(this.uniforms.uDirection, directionMultiplier);
    this.gl.uniform1f(this.uniforms.uScale, this.options.scale);
    this.gl.uniform1f(this.uniforms.uOpacity, this.options.opacity);
    this.gl.uniform1f(this.uniforms.uMouseInteractive, this.options.mouseInteractive ? 1.0 : 0.0);
  }

  setupEventListeners() {
    if (!this.options.mouseInteractive) return;

    this.handleMouseMove = (e) => {
      const rect = this.container.getBoundingClientRect();
      this.mousePos.x = e.clientX - rect.left;
      this.mousePos.y = e.clientY - rect.top;
      this.gl.uniform2f(this.uniforms.uMouse, this.mousePos.x, this.mousePos.y);
    };

    this.container.addEventListener('mousemove', this.handleMouseMove);
  }

  setupResize() {
    const resizeCanvas = () => {
      const rect = this.container.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));
      
      this.canvas.width = width * (window.devicePixelRatio || 1);
      this.canvas.height = height * (window.devicePixelRatio || 1);
      this.canvas.style.width = width + 'px';
      this.canvas.style.height = height + 'px';

      this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      this.gl.uniform2f(this.uniforms.iResolution, this.canvas.width, this.canvas.height);
    };

    resizeCanvas();
    this.resizeObserver = new ResizeObserver(resizeCanvas);
    this.resizeObserver.observe(this.container);
  }

  animate() {
    const startTime = performance.now();

    const loop = (currentTime) => {
      let timeValue = (currentTime - startTime) * 0.001;

      if (this.options.direction === 'pingpong') {
        const pingpongDuration = 10;
        const segmentTime = timeValue % pingpongDuration;
        const isForward = Math.floor(timeValue / pingpongDuration) % 2 === 0;
        const u = segmentTime / pingpongDuration;
        const smooth = u * u * (3 - 2 * u);
        const pingpongTime = isForward ? smooth * pingpongDuration : (1 - smooth) * pingpongDuration;
        this.gl.uniform1f(this.uniforms.iTime, pingpongTime);
      } else {
        this.gl.uniform1f(this.uniforms.iTime, timeValue);
      }

      this.gl.drawArrays(this.gl.TRIANGLES, 0, 6);
      this.animationId = requestAnimationFrame(loop);
    };

    this.animationId = requestAnimationFrame(loop);
  }

  destroy() {
    if (this.animationId) cancelAnimationFrame(this.animationId);
    if (this.resizeObserver) this.resizeObserver.disconnect();
    if (this.handleMouseMove && this.options.mouseInteractive) {
      this.container.removeEventListener('mousemove', this.handleMouseMove);
    }
    if (this.canvas && this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas);
    }
  }
}

window.Plasma = Plasma;
