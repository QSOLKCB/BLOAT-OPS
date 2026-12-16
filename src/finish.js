// One shared set of targets for every scene. Resolve the default multisample
// buffer once, filter highlights at quarter resolution and leave the HUD sharp.
export function createFinish(gl){
  const program=gl.createProgram();
  function attach(type,source){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,'#version 300 es\n'+source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER,`
    out vec2 uv;
    void main(){
      uv=vec2((gl_VertexID << 1) & 2,gl_VertexID & 2);
      gl_Position=vec4(uv*2.0-1.0,0.0,1.0);
    }`);
  attach(gl.FRAGMENT_SHADER,`
    precision highp float;
    in vec2 uv;
    uniform sampler2D image,light;
    uniform vec2 axis;
    uniform int pass;
    out vec4 result;
    vec3 tap(vec2 p){return texture(image,p).rgb;}
    void main(){
      if(pass==0){
        vec2 d=1.0/vec2(textureSize(image,0));
        vec3 a=.25*(tap(uv+d)+tap(uv-d)+tap(uv+vec2(d.x,-d.y))+tap(uv+vec2(-d.x,d.y)));
        result=vec4(a*smoothstep(.56,1.,max(a.r,max(a.g,a.b))),1.);
      }else if(pass==1){
        vec3 b=tap(uv)*.2;
        for(int i=1;i<=4;i++){
          vec2 d=axis*(2.*float(i)-.5);
          b+=(tap(uv+d)+tap(uv-d))*(.18-.032*float(i));
        }
        result=vec4(b,1.);
      }else{
        vec3 a=tap(uv);
        vec3 b=texture(light,uv).rgb;
        vec2 p=uv-.5;
        a=(a-.24)*1.085+.24;
        a+=.77*b*(1.-a);
        a*=vec3(1.04,1.025,1.02)*(1.-.56*dot(p,p));
        result=vec4(a,1.);
      }
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  const uniform=name=>gl.getUniformLocation(program,name);
  const axis=uniform('axis'),pass=uniform('pass');
  gl.useProgram(program);gl.uniform1i(uniform('image'),0);gl.uniform1i(uniform('light'),1);
  const T=gl.TEXTURE_2D,F=gl.FRAMEBUFFER;
  const targets=Array.from({length:3},(_,i)=>({tex:gl.createTexture(),fb:i?gl.createFramebuffer():null}));
  let width=0,height=0;
  return function finish(){
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
    if(!w||!h)return;
    const x=Math.ceil(w/4),y=Math.ceil(h/4);
    gl.activeTexture(gl.TEXTURE0);
    if(width!==w||height!==h){
      width=w;height=h;
      for(const {tex,fb} of targets){
        gl.bindTexture(T,tex);
        gl.texImage2D(T,0,fb?gl.RGBA8:gl.RGB8,fb?x:w,fb?y:h,0,fb?gl.RGBA:gl.RGB,gl.UNSIGNED_BYTE,null);
        gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(T,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(T,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        if(fb){
          gl.bindFramebuffer(F,fb);
          gl.framebufferTexture2D(F,gl.COLOR_ATTACHMENT0,T,tex,0);
        }
      }
      gl.bindFramebuffer(F,null);
    }
    gl.bindTexture(T,targets[0].tex);
    gl.copyTexSubImage2D(T,0,0,0,0,0,w,h);
    gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.bindVertexArray(null);
    gl.useProgram(program);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(T,null);
    gl.activeTexture(gl.TEXTURE0);
    function draw(mode,from,to,dx=0,dy=0){
      gl.bindFramebuffer(F,targets[to].fb);
      gl.bindTexture(T,targets[from].tex);
      gl.uniform2f(axis,dx,dy);gl.uniform1i(pass,mode);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
    gl.viewport(0,0,x,y);
    draw(0,0,1);draw(1,1,2,1/x,0);draw(1,2,1,0,1/y);
    gl.viewport(0,0,w,h);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(T,targets[1].tex);
    gl.activeTexture(gl.TEXTURE0);draw(2,0,0);
    gl.enable(gl.DEPTH_TEST);
  };
}
