/**
 * Aurore boréale (effet « aurora ») : deux rideaux de lumière calculés par un shader WebGL.
 * Rien ne tourne au repos : l'aurore se lève en 5 s à l'ouverture puis l'image reste figée ;
 * un mouvement du curseur la fait onduler quelques images, puis elle s'arrête de nouveau.
 * Rendu à 55 % de la définition : c'est une lumière douce, l'agrandissement ne se voit pas.
 */

const VERTEX = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

const FRAGMENT = `precision highp float;
uniform vec2 uR;uniform float uT;uniform vec2 uM;uniform float uF;
uniform vec3 uA;uniform vec3 uB;uniform vec3 uC;uniform float uK;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1.,0.)),u.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;mat2 r=mat2(.8,.6,-.6,.8);
 for(int i=0;i<5;i++){v+=a*n(p);p=r*p*2.02+vec2(3.1,1.7);a*=.5;}return v;}
vec2 curtain(vec2 uv,float asp,float t,float seed,float base,float amp,float height,vec2 m){
 float x=uv.x*asp;
 float w=fbm(vec2(x*.55+seed,t*.06+seed));
 float edge=base+amp*(w-.5)+.06*sin(x*1.7+t*.25+seed)+m.y*.05;
 float xw=x+.35*fbm(vec2(x*1.2,uv.y*1.5+t*.05+seed))+m.x*.25;
 float rays=pow(fbm(vec2(xw*22.+seed*7.,uv.y*.9-t*.12)),1.5)*1.8;
 float d=uv.y-edge;
 float a=d>0.?exp(-d/height):exp(d/.018);
 a*=smoothstep(.15,.65,fbm(vec2(xw*.9+seed*3.,t*.05)))*(.35+rays);
 return vec2(clamp(d/(height*2.2),0.,1.),a);
}
vec3 tint(float k){vec3 c=mix(uA,uB,smoothstep(0.,.6,k));return mix(c,uC,smoothstep(.45,1.,k));}
void main(){
 vec2 uv=gl_FragCoord.xy/uR;float asp=uR.x/uR.y;vec2 m=uM-.5;
 vec2 c1=curtain(uv,asp,uT,0.,.5,.3,.34,m);
 vec2 c2=curtain(uv,asp,uT*1.1,5.3,.72,.2,.2,m*.6);
 float side=smoothstep(.06,.5,uv.x);
 float k=uK*uF*side;
 vec3 col=(tint(c1.x)*c1.y+tint(c2.x)*c2.y*.55)*k;
 float a=clamp((c1.y+c2.y*.55)*k,0.,1.);
 float dither=(h(gl_FragCoord.xy+fract(uT))-.5)/255.;
 gl_FragColor=vec4(col+dither,min(a,max(col.r,max(col.g,col.b))));
}`;

/** vert pâle et sarcelle de Bordeciel, pointe d'ambre en haut des rayons */
const PALETTE = { a: [0.36, 0.92, 0.62], b: [0.2, 0.7, 0.78], c: [0.98, 0.6, 0.25], k: 0.58 };
const RISE_MS = 5200;
const RESOLUTION = 0.55;

export class Aurora {
  private gl: WebGLRenderingContext | null;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  private frameId = 0;
  private readonly start = performance.now();
  private mouse = [0.5, 0.5];
  private target = [0.5, 0.5];
  private drift = 0;
  private readonly resize: ResizeObserver;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly still: () => boolean,
  ) {
    this.gl = canvas.getContext("webgl", {
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
    });
    this.setup();
    this.resize = new ResizeObserver(() => {
      this.fit();
      this.kick();
    });
    this.resize.observe(canvas);
    this.fit();
    this.kick();
  }

  /** position du curseur, de 0 à 1 dans la zone de l'aurore (y vers le haut) */
  pointer(x: number, y: number): void {
    this.target = [Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y))];
    this.kick();
  }

  destroy(): void {
    cancelAnimationFrame(this.frameId);
    this.frameId = 0;
    this.resize.disconnect();
    this.gl?.getExtension("WEBGL_lose_context")?.loseContext();
    this.gl = null;
  }

  private setup(): void {
    const gl = this.gl;
    if (gl === null) return;
    const shader = (type: number, source: string): WebGLShader | null => {
      const s = gl.createShader(type);
      if (s === null) return null;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = shader(gl.VERTEX_SHADER, VERTEX);
    const fs = shader(gl.FRAGMENT_SHADER, FRAGMENT);
    const program = gl.createProgram();
    if (vs === null || fs === null || program === null) {
      this.gl = null;
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      this.gl = null;
      return;
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const name of ["uR", "uT", "uM", "uF", "uA", "uB", "uC", "uK"]) {
      this.uniforms[name] = gl.getUniformLocation(program, name);
    }
    gl.uniform3fv(this.uniforms.uA, PALETTE.a);
    gl.uniform3fv(this.uniforms.uB, PALETTE.b);
    gl.uniform3fv(this.uniforms.uC, PALETTE.c);
    gl.uniform1f(this.uniforms.uK, PALETTE.k);
  }

  private fit(): void {
    const scale = RESOLUTION * Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(2, Math.round(this.canvas.clientWidth * scale));
    this.canvas.height = Math.max(2, Math.round(this.canvas.clientHeight * scale));
  }

  private kick(): void {
    if (this.frameId === 0 && this.gl !== null) {
      this.frameId = requestAnimationFrame(() => this.frame());
    }
  }

  private frame(): void {
    this.frameId = 0;
    const gl = this.gl;
    if (gl === null) return;
    const still = this.still();
    const p = still ? 1 : Math.min(1, (performance.now() - this.start) / RISE_MS);
    const eased = 1 - Math.pow(1 - p, 3);
    const dx = this.target[0] - this.mouse[0];
    const dy = this.target[1] - this.mouse[1];
    const k = still ? 1 : 0.09;
    this.mouse = [this.mouse[0] + dx * k, this.mouse[1] + dy * k];
    if (!still) this.drift += (Math.abs(dx) + Math.abs(dy)) * k * 1.6;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform2f(this.uniforms.uR, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.uniforms.uT, 11 + eased * 7 + this.drift);
    gl.uniform2f(this.uniforms.uM, this.mouse[0], this.mouse[1]);
    gl.uniform1f(this.uniforms.uF, still ? 1 : Math.min(1, p / 0.3));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // la boucle s'arrête d'elle-même : fin de l'entrée et curseur rattrapé
    if (!still && (p < 1 || Math.abs(dx) + Math.abs(dy) > 0.002)) this.kick();
  }
}
