// Original, local-space arcade models. Each is built and uploaded once.
// A vertex tag animates the light, tether and energy shard without a dynamic mesh.
import {v3,m4,clamp} from './engine/math.js';
import {ARC,arcCharge} from './game/weapons.js';

const ink=0x141926, carbon=0x283041, steel=0x586782, rim=0x96a9bb, ivory=0xe7e4d7;
const gold=0xff8122, mint=0x46ffe4, teal=0x078b9d, violet=0x7944d9, ice=0xb485ff;
const sides=[-1,1];
const LIGHT=1, POWER=2, TETHER=3, SHARD=4, SLIDE=5;

class Mesh {
  data=[];
  face(points,color,tag){
    const [a,b,c]=points;
    const n=v3.norm(v3.cross(v3.sub(b,a),v3.sub(c,a)));
    const attrs=[...n,(color>>16)/255,((color>>8)&255)/255,(color&255)/255,tag];
    for(let i=2;i<points.length;i++){
      for(const p of [a,points[i-1],points[i]])this.data.push(...p,...attrs);
    }
  }
  // Join equal-length rings, including the two end caps.
  loft(rings,color,tag=0){
    this.face(rings[0],color,tag);
    for(let i=1;i<rings.length;i++){
      const a=rings[i-1],b=rings[i];
      for(let j=0;j<a.length;j++){
        const k=(j+1)%a.length;
        this.face([a[j],b[j],b[k],a[k]],color,tag);
      }
    }
    this.face(rings.at(-1),color,tag);
  }
  // Each section is [forward, left, height, full width, full depth].
  shell(sections,color,tag=0,across=false){
    this.loft(sections.map(([x,y,z,w,h])=>{
      const a=w/2,b=h/2,d=Math.min(a,b)*.48;
      return [[-a,-b+d],[-a+d,-b],[a-d,-b],[a,-b+d],[a,b-d],[a-d,b],[-a+d,b],[-a,b-d]]
        .map(([u,v])=>[x+(across?u:0),y+(across?0:u),z+v]);
    }),color,tag);
  }
  block(x,y,z,l,w,h,color,tag=0){
    const d=Math.min(l,w,h)*.13;
    this.shell([[x,y,z,w-d,h-d],[x+d,y,z,w,h],[x+l-d,y,z,w,h],[x+l,y,z,w-d,h-d]],color,tag);
  }
  line(a,b,r,color,tag=0,edges=8){
    const u=v3.norm(v3.sub(b,a));
    const v=v3.norm(v3.cross(u,Math.abs(u[2])>.9?[1,0,0]:[0,0,1])),w=v3.cross(u,v);
    this.loft([a,b].map(p=>Array.from({length:edges},(_,i)=>{
      const t=2*Math.PI*i/edges;
      return v3.ma(v3.ma(p,r*Math.cos(t),v),r*Math.sin(t),w);
    })),color,tag);
  }
  badge(x,z,color){
    this.block(x,0,z,.26,1.82,.85,ink);
    for(const s of sides)this.line([x-.02,s*.55,z+.18],[x-.02,0,z-.15],.066,color,LIGHT);
    for(const s of sides)this.line([x-.02,s*.73,z],[x+.03,s*.73,z],.065,rim);
  }
}

function patch(){
  const m=new Mesh();
  m.shell([[-1,0,-5,3.15,2.7],[.7,0,-3,3.4,3.5],[2.3,0,-2.4,3.3,5.3],[4,0,-1,2.75,2.3]],carbon);
  m.shell([[-1.18,0,-5.25,2.68,1.31],[.27,0,-4.18,2.97,3.91],[1.41,0,-3.71,2.95,4.59],[2.67,0,-2.28,2.72,2.79]],carbon);
  m.block(-1.24,0,-6.14,2.93,3.34,.76,ink);
  m.block(-.97,0,-5.68,2.53,3.07,.28,gold);
  m.block(3.2,0,-3.43,3.09,.85,.48,carbon);
  m.line([6.19,0,-3.45],[7.16,0,-1.54],.28,carbon);
  m.block(.15,0,-.85,10.4,3.12,1.75,ink);
  m.block(4.7,0,-1.6,5,2.64,.76,steel);
  m.block(9.7,0,.24,2.9,2.64,2.59,carbon);
  m.line([12.4,0,.35],[13.4,0,.35],.92,steel,0,12);
  m.line([13.38,0,.35],[13.44,0,.35],.69,ink,0,12);
  m.shell([[-.4,0,.58,2.95,2.01],[.18,0,.74,3.36,2.5],[9.6,0,.74,3.36,2.5],[10.1,0,.59,3,2.1]],ivory,SLIDE);
  m.block(-.52,0,.75,2.96,3.52,2.66,steel,SLIDE);
  m.block(-.22,0,1.91,10.38,1.63,.4,carbon,SLIDE);
  m.block(2.68,0,2.09,4.2,1.31,.12,ink,SLIDE);
  m.block(3,0,2.17,3.56,.14,.04,gold,LIGHT);
  m.block(7.6,0,.76,1.56,3.46,2.66,gold,SLIDE);
  m.block(9.3,0,2.18,.82,.43,.6,ink);
  m.block(9.23,0,2.27,.11,.2,.36,gold,LIGHT);
  for(const s of sides){
    m.block(-.1,s*.97,2.16,1.13,.78,.73,ink,SLIDE);
    m.line([-.15,s*.94,2.23],[.05,s*.94,2.23],.128,mint,LIGHT);
    m.block(1,s*1.54,-.67,7.7,.15,.18,gold);
    m.block(.18,s*1.62,-2.31,2.33,.33,1.83,ink);
    for(let i=0;i<5;i++){
      m.line([-.24+i*.45,s*1.762,.31],[.12+i*.45,s*1.762,1.4],.089,ink,SLIDE);
      m.line([3.07+i*.79,s*1.69,.32],[3.43+i*.79,s*1.69,1.36],.166,carbon,SLIDE);
    }
    for(const x of [2.76,7.23])m.line([x,s*1.66,.02],[x,s*1.72,.02],.102,ink,SLIDE,6);
  }
  m.block(-.68,0,-.14,.37,2.42,.31,ink);
  for(let i=-2;i<=2;i++)m.block(-.72,i*.357,-.14,.11,.25,.125,gold,LIGHT);
  for(const s of sides){
    m.block(.18,s*1.69,-1.3,1.98,.22,.32,gold);
    m.line([-.44,s*1.28,.67],[-.62,s*1.28,.67],.136,ink,0,6);
    for(let i=0;i<5;i++)m.block(.34,s*1.794,-1.86-i*.25,1.72,.055,.105,steel);
    for(let i=0;i<4;i++)m.block(4.95+i*.87,s*1.33,-1.64,.56,.14,.33,carbon);
  }
  m.badge(-.65,.84,mint);
  return m;
}

function remover(){
  const m=new Mesh();
  m.block(-3,0,-2.3,7,3.65,3.28,carbon);
  m.shell([[-.5,0,-.14,3.3,3.6],[.24,0,0,4.38,4.16],[7.4,0,0,4.38,4.16],[9,0,0,3.2,3.36]],steel);
  m.block(.9,0,.08,1.15,4.51,4.32,teal);
  m.block(7.2,0,-.08,11.83,3.13,3.18,ink);
  m.line([17,0,.4],[23,0,.4],1.18,steel,0,12);
  m.line([8,0,-2.02],[19,0,-2.02],1.37,carbon,0,12);
  for(const x of [9,10,16,17])m.line([x,0,-2.02],[x+.45,0,-2.02],1.46,teal,0,12);
  for(const x of [18,19.1,20.2,21.3])m.line([x,0,.4],[x+.68,0,.4],1.37,ink,0,12);
  m.line([22.98,0,.4],[23.04,0,.4],.86,ink);
  m.block(.46,0,2.09,7.65,2.3,.49,ink);
  for(let i=0;i<11;i++)m.block(7.9+i*.86,0,1.66,.53,1.94,.52,steel);
  for(const s of sides){
    m.block(2.17,s*2.06,.1,4.95,.48,1.76,ink);
    m.block(2.45,s*2.32,.57,4.14,.08,.17,mint,LIGHT);
    m.block(8.6,s*1.6,.13,8.8,.56,2.38,teal);
    for(let i=0;i<8;i++)m.block(9+i*1.02,s*1.8,.13,.62,.24,1.22,ink);
    for(let i=0;i<5;i++)m.line([2.5+i*.83,s*2.29,-.48],[2.84+i*.83,s*2.29,.07],.119,steel);
    m.block(-.38,s*1.42,.59,.65,.67,1.14,carbon);
    m.line([-.42,s*1.42,.79],[0,s*1.42,.79],.136,rim,0,6);
    m.block(3.35,s*1.43,3.17,1.4,.5,1.92,carbon);
    m.block(3.28,s*1.43,3.39,.1,.19,.7,mint,LIGHT);
    m.line([3.92,s*1.43,3.9],[3.92,s*.91,4.48],.34,steel);
  }
  m.block(3.4,0,4.46,1.1,2.12,.58,steel);
  m.block(3.22,0,2.36,1.65,3.33,.6,carbon);
  m.block(18,0,1.96,1,.5,1.32,ink);
  m.block(17.94,0,2.35,.1,.25,.4,mint,LIGHT);
  m.shell([[-2,0,-4.6,2.7,3],[-.25,0,-4.17,2.9,5.5],[1.78,0,-3.48,2.37,4.83],[2.72,0,-2.87,2.17,1.26]],ink);
  m.block(-1.96,0,-5.61,2.43,2.74,1.46,carbon);
  for(const s of sides)for(let i=0;i<3;i++)m.block(-1.44,s*1.38,-5.14-i*.34,1.35,.12,.15,steel);
  m.block(-2.22,0,-6.17,2.81,2.97,.79,steel);
  m.block(4.65,0,-3,3.16,2.32,4.65,carbon);
  m.block(4.46,0,-5.24,3.54,2.55,.66,steel);
  for(const s of sides){
    m.block(4.94,s*1.17,-3.61,2.51,.1,2.18,ink);
    for(let i=0;i<3;i++)m.block(5.1+i*.8,s*1.23,-3.62,.38,.07,1.84,teal);
    m.block(2.36,s*1.72,1.44,4.48,.2,.21,ivory);
    m.block(.08,s*1.28,-.86,2,.78,.96,ink);
    m.line([-.16,s*1.25,-.88],[1.4,s*1.25,-.88],.213,teal);
    for(let j=0;j<3;j++)m.block(2.8+j*1.32,s*1.94,1.16,.91,.26,.28,carbon);
  }
  m.block(-.19,0,1.49,2.16,1.9,.44,ink);
  for(let i=-2;i<=2;i++)m.block(-.24,i*.29,1.53,.19,.19,.13,mint,LIGHT);
  for(const x of [.67,1.27,1.87,2.47])m.block(x,0,2.39,.31,1.78,.13,steel);
  m.badge(-.65,.48,mint);
  return m;
}

function fork(){
  const m=new Mesh();
  m.shell([[-2,0,-2.5,3.6,3.9],[.7,0,-.2,4.16,3.16],[4,0,-.2,3.12,2.8],[13,0,0,2,1.7]],carbon);
  m.block(.7,0,1,12.1,1.87,.39,ink);
  for(const s of sides){
    const wing=(pts,c,t)=>m.shell(pts.map(([x,y,z,l,h])=>[x,s*y,z,l,h]),c,t,true);
    m.block(.96,s*1.16,.86,9.32,.52,.78,steel);
    m.block(1.28,s*1.17,1.26,8.74,.15,.06,ice,POWER);
    m.block(.18,s*1.94,-.25,2.29,.41,1.61,violet);
    wing([[11,.9,.1,4,2],[11.2,3,.31,4.55,2.6],[10.4,5,.28,3.44,2.4],[8.35,8,.6,2.3,1.61],[7.13,10,1.1,1.5,1.25]],ink);
    wing([[11.24,1.68,.5,3.6,2.11],[11.28,3.15,.46,4,2.55],[10.61,4.49,.47,3.44,2.19]],steel);
    wing([[10.23,4.68,.59,3,1.98],[8.27,7.97,.94,2.2,1.54],[7.38,9.66,1.56,1.22,.91]],violet);
    wing([[12.32,3.87,.32,1.62,1.46],[10.08,8.56,.78,1.32,1.24],[10.63,11.83,2,.15,.21]],rim);
    wing([[11.48,4.4,.5,.28,.39],[9.45,8.54,.97,.25,.38],[10.55,11.69,2,.09,.12]],ice,POWER);
    wing([[8.46,5.25,.64,.43,.46],[6.93,8,.95,.39,.46],[6.54,9.68,1.46,.17,.23]],ice,POWER);
    for(let i=0;i<3;i++)m.line([10.18-i*.45,s*(5.22+i*.7),1.58],[9.42-i*.45,s*(5.22+i*.7),1.58],.116,ivory);
    for(const [x,y,z,r] of [[11,3,1.6,1.12],[7.25,9.89,1.62,.97]]){
      const disk=(h,d,c,t)=>m.line([x,s*y,h],[x,s*y,h+.18],d,c,t,16);
      disk(z-.48,r*1.1,ink);disk(z-.31,r,steel);disk(z-.14,r*.79,ink);
      disk(z+.02,r*.63,ice,POWER);disk(z+.18,r*.42,carbon);disk(z+.34,r*.17,ivory);
    }
    // Luminous seams, scalloped wing armour and recessed shoulder panels.
    wing([[9.17,2,.52,.44,1.21],[9.41,3.63,.52,.55,1.4],[9.21,4.12,.5,.5,1.2]],carbon);
    wing([[8.92,2.18,.53,.14,.29],[9.14,3.42,.53,.17,.29]],ice,POWER);
    wing([[8.61,5.34,.3,.64,.98],[7.47,7.4,.52,.59,.94],[6.58,9.13,1.04,.57,.84]],carbon);
    for(let j=0;j<5;j++){
      const x=8.5-j*.394,y=s*(5.91+j*.657),z=1.03+j*.126;
      m.line([x,y,z],[x-.27,y,z-.62],.104,ink);
    }
    m.line([7.21,s*9.92,1.55],[1,0,1.55],.061,0xffacff,TETHER);
    m.line([7.21,s*9.92,1.32],[1,0,1.32],.026,violet,TETHER);
    m.line([1.36,s*.12,1.58],[3.07,s*.62,2.18],.115,ice,SHARD);
    m.line([12.3,s*.72,1.62],[14.3,0,1.62],.156,ice,SHARD);
  }
  m.line([1,0,1.62],[14.48,0,1.62],.15,0xece8ff,SHARD);
  m.block(-1.44,0,-4.07,2.68,2.65,3.58,ink);
  m.block(-1.6,0,-5.73,2.96,2.87,.78,violet);
  m.block(-.24,0,.01,.55,3.78,2.24,steel);
  m.block(-2.14,0,-2.56,.34,3.68,2.97,ink);
  m.block(-2.21,0,-2.55,.17,2.93,2.41,violet);
  m.block(-2.26,0,-2.55,.16,2.7,2.17,carbon);
  for(let i=0;i<3;i++)m.block(-2.32,0,-2.11-i*.42,.15,1.62-i*.37,.15,ice,POWER);
  for(const s of sides){
    m.block(4.4,s*1.24,-.22,3.77,.4,.68,ink);
    m.block(4.63,s*1.44,-.17,3.11,.08,.19,ice,POWER);
    for(let j=0;j<3;j++)m.block(-.33,s*(1.03+.21*j),.35,.31,.122,.61,ice,POWER);
    m.line([-.39,s*1.61,-.25],[0,s*1.61,-.25],.117,ink,0,6);
  }
  m.badge(-.42,.39,ice);
  return m;
}

const vertex=`#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 color;
layout(location=3) in float tag;
uniform mat4 vp,model;
uniform float charge,kick;
out vec3 N,P,albedo,local;
out float glow;
void main(){
  vec3 p=position;
  float cycle=smoothstep(0.06,1.,charge);
  if(tag==5.)p.x-=kick*.8;
  if(tag==3.)p.x+=(1.-cycle)*max(0.,7.-p.x);
  if(tag==4.){
    p.x=1.+(p.x-1.)*cycle;
    p.yz=mix(vec2(0.,1.62),p.yz,cycle);
  }
  local=position;
  P=(model*vec4(p,1.)).xyz;
  N=mat3(model)*normal;
  albedo=color;
  glow=tag==1.?1.:tag>=2.&&tag<=4.?.12+.88*cycle:0.;
  gl_Position=vp*vec4(P,1.);
}`;
const fragment=`#version 300 es
precision highp float;
in vec3 P,N,albedo,local;
in float glow;
uniform vec3 eye,accent;
uniform float flash;
out vec4 frag;
void main(){
  vec3 v=normalize(eye-P),n=normalize(N);
  if(dot(n,v)<0.)n=-n;
  vec3 l=normalize(vec3(-.45,.53,.86));
  vec3 ref=reflect(-v,n);
  float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
  float glint=pow(max(0.,dot(l,ref)),18.);
  float streak=smoothstep(.88,.995,abs(dot(ref,normalize(vec3(.24,.92,.5)))));
  float grain=fract(52.982*fract(dot(floor(local*94.),vec3(.067,.0058,.043))))-.5;
  float ambient=.46+.13*n.z+.12*smoothstep(-2.,2.,local.z);
  float seams=smoothstep(.938,1.,fract((local.x+local.y*.3)*2.8));
  vec3 lit=albedo*(ambient+.52*max(0.,dot(n,l))+grain*.157-.052*seams);
  lit+=vec3(.56,.76,1.)*(.28*edge+.33*glint+.15*streak);
  lit+=accent*(.12*max(0.,-n.y)+.28*flash)*smoothstep(-1.,8.,local.x);
  frag=vec4(mix(lit,albedo*1.24+.08,glow),1.);
}`;

export class Arsenal {
  constructor(r){
    const gl=r.gl,prog=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(prog,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
    this.program=prog;
    this.u=Object.fromEntries(['vp','model','eye','accent','charge','kick','flash'].map(k=>[k,gl.getUniformLocation(prog,k)]));
    this.models=[patch,remover,fork].map(build=>{
      const data=new Float32Array(build().data),vao=gl.createVertexArray();
      gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
      for(let i=0;i<4;i++){
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i,i===3?1:3,gl.FLOAT,false,40,i*12);
      }
      gl.bindVertexArray(null);
      return {vao,count:data.length/10};
    });
  }
  draw(r,slot,vp,model,eye,charge=1,kick=0,flash=0){
    const gl=r.gl,u=this.u,{vao,count}=this.models[slot];
    gl.useProgram(this.program);
    gl.uniformMatrix4fv(u.vp,false,vp);gl.uniformMatrix4fv(u.model,false,model);
    gl.uniform3fv(u.eye,eye);gl.uniform3fv(u.accent,slot===ARC?[.65,.2,1]:slot?[.18,.87,1]:[1,.5,.12]);
    gl.uniform1f(u.charge,charge);gl.uniform1f(u.kick,kick);gl.uniform1f(u.flash,flash);
    gl.disable(gl.CULL_FACE);gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,count);
    gl.bindVertexArray(null);gl.enable(gl.CULL_FACE);
  }
  inspect(r,slot,turn){
    const gl=r.gl;
    r.resize();
    gl.clearColor(.065,.098,.148,1);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const aspect=r.canvas.width/r.canvas.height;
    const centre=[[-6,0,1.64],[-10,0,.9],[-7,0,.74]][slot];
    const distance=[32,46,51][slot]*Math.max(1,1.38/aspect);
    const tilt=m4.model([distance,0,-.38],[slot===ARC?-36:-16,0,0]);
    const pose=m4.mul(tilt,m4.model([0,0,0],[0,turn,0]));
    const vp=m4.mul(m4.perspective(36,aspect,1,200),m4.view([0,0,0],[0,0,0]));
    this.draw(r,slot,vp,m4.mul(pose,m4.model(centre)),[0,0,0]);
  }
  pickup(r,origin,t){
    const turn=m4.model(v3.add(origin,[0,0,15]),[0,t*35,0],2.1);
    this.draw(r,1,r.vp,m4.mul(turn,m4.model([-10,0,0])),r.eye);
  }
  view(r,g,settings){
    const p=g.player,slot=p.weapon,arc=slot===ARC;
    const age=slot===p.lastWeapon?g.tick-p.lastFire:100;
    const kick=settings.reduced?0:Math.max(0,1-age/11)**2;
    const stride=settings.shake&&!settings.reduced&&!p.aiming&&p.onGround?Math.min(1,Math.hypot(...p.velocity)/300):0;
    const wave=Math.sin(g.tick*.142)*stride;
    const aspect=r.canvas.width/r.canvas.height;
    const x=(arc?11:slot?12.4:11.5)-kick*1.08+(p.aiming?1:0);
    const y=(p.aiming?0:arc?-1.45:slot?-6.63:-5.7)+wave*.33;
    const z=-(arc?6.42:slot?7.28:6.28)-stride*.52+Math.sin(g.tick*.284)*.18*stride;
    const angles=[-kick*4,p.aiming?0:arc?2:slot?8:7,wave*1.5+(p.aiming?0:arc?3:-4)];
    const vp=m4.mul(m4.perspective(73.74,aspect,.5,150),m4.view([0,0,0],[0,0,0]));
    const model=m4.model([x+Math.max(0,1.35-aspect)*11,y,z],angles);
    r.gl.clear(r.gl.DEPTH_BUFFER_BIT);
    this.draw(r,slot,vp,model,[0,0,0],arcCharge(p,g.tick),kick,clamp(1-age/4,0,1)*Number(!settings.reduced));
  }
}
