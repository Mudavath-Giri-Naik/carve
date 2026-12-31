// Perspective projection of a moving height field. The underlying panorama supplies the sky and horizon haze.
const fragment = `
precision highp float;
uniform vec2 resolution;
uniform float time, hour;
float swell(vec2 p){
  float displacement=0., amplitude=.42, frequency=.72;
  vec2 direction=vec2(.78,.62);
  for(int i=0;i<7;i++){
    float phase=dot(p,direction)*frequency+time*sqrt(frequency)*1.24+float(i)*2.17;
    float crest=exp(sin(phase)-1.);
    displacement+=amplitude*crest;
    p+=direction*(crest*cos(phase)*.55);
    direction=mat2(.29,.957,-.957,.29)*direction;
    frequency*=1.87; amplitude*=.48;
  }
  return displacement;
}
void main(){
  vec2 uv=gl_FragCoord.xy/resolution;
  float depth=.398-uv.y;
  if(depth<=0.) discard;
  vec3 ray=normalize(vec3((uv.x-.5)*2.3,-depth*.85,1.));
  float dist=-1.12/ray.y;
  vec3 point=ray*dist;
  // Refine the surface intersection close to the camera.
  for(int j=0;j<3;j++){dist=mix(dist,(swell(point.xz)*.46-1.12)/ray.y,.72);point=ray*dist;}
  float stepSize=clamp(dist/resolution.x,.015,.7);
  float height=swell(point.xz);
  vec3 normal=normalize(vec3(height-swell(point.xz+vec2(stepSize,0.)),stepSize*1.6,height-swell(point.xz+vec2(0.,stepSize))));
  float day=smoothstep(4.9,7.5,hour)*(1.-smoothstep(18.1,20.8,hour));
  float warm=max(exp(-pow(abs(hour-6.)/1.5,2.)),exp(-pow(abs(hour-18.4)/1.8,2.)));
  vec3 light=normalize(vec3(.57,.09+.4*day*(1.-warm),1.));
  vec3 reflected=reflect(ray,normal);
  float spec=max(dot(reflected,light),0.);
  vec3 base=mix(vec3(.015,.046,.092),vec3(.012,.22,.29),day);
  vec3 sky=mix(vec3(.22,.33,.49),vec3(.47,.73,.85),day);
  sky=mix(sky,vec3(.93,.52,.34),warm*.85);
  vec3 color=mix(base,sky,clamp(.17+reflected.y*.92,0.,.88));
  color+=mix(vec3(.78,.87,1.),vec3(1.,.68,.29),warm)*(pow(spec,70.)*.37+pow(spec,460.)*.95);
  color+=smoothstep(.57,.66,height)*smoothstep(.04,.24,depth)*(.2+.27*day);
  gl_FragColor=vec4(color,smoothstep(.004,.09,depth)*.86);
}`;
export function startSea(canvas: HTMLCanvasElement, getHour: () => number) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    premultipliedAlpha: false,
    antialias: false,
    powerPreference: "low-power",
  });
  if (!gl) return;
  const program = gl.createProgram();
  if (!program) return;
  const shaders = [
    [
      "attribute vec2 position;void main(){gl_Position=vec4(position,0.,1.);}",
      gl.VERTEX_SHADER,
    ],
    [fragment, gl.FRAGMENT_SHADER],
  ] as const;
  for (const [source, type] of shaders) {
    const shader = gl.createShader(type);
    if (!shader) {
      gl.deleteProgram(program);
      return;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const size = gl.getUniformLocation(program, "resolution"),
    time = gl.getUniformLocation(program, "time"),
    hour = gl.getUniformLocation(program, "hour");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0,
    previous = -100,
    visible = true;
  function draw(timestamp: number) {
    frame = 0;
    if (!gl || !visible || document.hidden) return;
    if (timestamp - previous >= 40 || reduced.matches) {
      previous = timestamp;
      const scale = Math.min(1, 1200 / canvas.clientWidth);
      const width = Math.max(1, Math.round(canvas.clientWidth * scale)),
        height = Math.max(1, Math.round(canvas.clientHeight * scale));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.uniform2f(size, width, height);
      gl.uniform1f(time, reduced.matches ? 0 : timestamp * 0.00065);
      gl.uniform1f(hour, getHour());
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (!reduced.matches) frame = requestAnimationFrame(draw);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  });
  observer.observe(canvas);
  const resize = new ResizeObserver(refresh);
  resize.observe(canvas);
  reduced.addEventListener("change", refresh);
  document.addEventListener("visibilitychange", refresh);
  const timer = setInterval(() => {
    if (reduced.matches) refresh();
  }, 15000);
  return () => {
    clearInterval(timer);
    cancelAnimationFrame(frame);
    observer.disconnect();
    resize.disconnect();
    document.removeEventListener("visibilitychange", refresh);
    reduced.removeEventListener("change", refresh);
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
  };
}
