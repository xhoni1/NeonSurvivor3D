uniform sampler2D tDiffuse; uniform float uT,uAb,uGl,uInv,uVig,uAsp,uSeed,uFlash,uExp;
uniform vec3 uErase;
uniform vec4 uShock[4]; uniform vec4 uLens[6]; uniform vec4 uBeam; uniform vec2 uBeamP; uniform vec3 uPinch; uniform vec3 uSlash;
varying vec2 vUv;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
  vec2 uv=vUv; vec2 asp=vec2(uAsp,1.); vec2 d=vec2(0.);
  for(int i=0;i<4;i++){ vec4 s=uShock[i]; if(s.w>0.){ vec2 dd=(uv-s.xy)*asp; float r=length(dd); float m=exp(-pow((r-s.z)/.05,2.))*s.w; d+=normalize(dd+1e-5)*m*.035/asp; } }
  if(uPinch.z>0.){ vec2 dd=(uv-uPinch.xy)*asp; float r=length(dd); d-=normalize(dd+1e-5)*uPinch.z*.09*exp(-r*2.5)/asp; }
  for(int i=0;i<6;i++){ vec4 s=uLens[i]; if(s.w!=0.){ float R=abs(s.z); float ring=s.z<0.?0.:1.; vec2 dd=(uv-s.xy)*asp; float r=length(dd); float m=exp(-pow(r/R,2.))*ring; vec2 n=dd/(r+1e-4); float k=s.w*.5; d-=(n*m*.07+vec2(-n.y,n.x)*m*.045)*k/asp; float rim=exp(-pow((r-R*.85)/(R*.1),2.)); d+=n*rim*.014*k/asp; } }
  if(uBeamP.y>0.){ vec2 ba=uBeam.xy*asp, bb=uBeam.zw*asp, bp=uv*asp; vec2 ab=bb-ba; float bl=length(ab)+1e-4; float bt=clamp(dot(bp-ba,ab)/(bl*bl),0.,1.); float bd=length(bp-(ba+ab*bt)); float bm=exp(-pow(bd/uBeamP.x,2.))*smoothstep(0.,.06,bt)*(1.-smoothstep(.9,1.,bt));
    vec2 bn=vec2(-ab.y,ab.x)/bl; float wv=.5*sin(bt*bl*90.-uT*20.)+.5*sin(bt*bl*37.+uT*11.); d+=bn*(wv*bm*uBeamP.y*.009)/asp; }
  if(uGl>0.){ float row=floor(uv.y*30.+floor(uT*13.)); float gh=hash11(row+uSeed); if(gh>1.-uGl*.3) d.x+=(hash11(row*3.1+uSeed)-.5)*.14*uGl;
    float blk=floor(uv.y*7.+uSeed); if(hash11(blk*5.+floor(uT*9.))>1.-uGl*.15) d.x-=.05*uGl; }
  uv+=d;
  // Fold the scene into a hairline through the projected caster. The HUD is separate.
  float et=uErase.z;
  float paperMask=1.;
  float seam=0.;
  if(et>4.84 && et<6.17){
    vec2 q=(vUv-uErase.xy)*asp;
    float tear=smoothstep(5.30,6.17,et);
    float fold=smoothstep(4.84,5.26,et)*(1.-tear);
    float fiber=hash11(floor(q.x*210.))-.5;
    float rip=sin(tear*3.14159);
    float height=1.-fold;
    float edge=abs(q.y)-rip*(fiber*.083+.062*sin(19.*q.x)+.013*sin(97.*q.x));
    paperMask=1.-smoothstep(height*.68,height*.68+.003,edge);
    seam=(1.-smoothstep(.001,.0035,abs(edge-height*.68)))*fold;
    uv.y=uErase.y+(uv.y-uErase.y)/max(.006,height);
    uv.x+=sign(q.y)*rip*(.105+fiber*.024)/uAsp;
    uv=clamp(uv,vec2(.001),vec2(.999));
  }
  vec2 dir=(vUv-.5)*(uAb+uGl*.012);
  vec3 c=vec3(texture2D(tDiffuse,uv+dir).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-dir).b);
  { float mx=max(c.r,max(c.g,c.b)); if(mx>1.){ float k=1.+(mx-1.)/(1.+(mx-1.)*2.4); c*=k/mx; } }   /* colour-preserving shoulder: stacked HDR glows keep their tint instead of clipping to white */
  c=aces(c*uExp);
  { float lum=dot(c,vec3(.3,.59,.11)); c=mix(c*vec3(.93,.98,1.07),c*vec3(1.06,1.,.93),smoothstep(.22,.8,lum)); c=mix(c,c*c*(3.-2.*c),.18); }   // split-tone grade: cool shadows, warm highlights, gentle contrast
  if(uInv>.5){
    float l=dot(c,vec3(.3,.59,.11));
    vec2 q=(vUv-.5)*asp; float an=atan(q.y,q.x); float r=length(q);
    if(uInv<1.5){ float v=step(.22,l); c=vec3(v); float sl=step(.8,hash11(floor(an*70.)+uSeed))*smoothstep(.12,.55,r); c=max(c,vec3(sl)); }
    else { c=vec3(1.)-c; float sl=step(.88,hash11(floor(an*50.)+uSeed*2.))*smoothstep(.1,.5,r); c=mix(c,vec3(0.),sl); }
  }
  if(uSlash.z>0.){ vec2 q=(vUv-.5)*asp; vec2 dv=vec2(cos(uSlash.x),sin(uSlash.x)); float dist=abs(dot(q,vec2(-dv.y,dv.x)));
    float line=exp(-pow(dist/(.004+.03*(1.-uSlash.y)),2.)); c=mix(c,vec3(uInv>.5?(uInv<1.5?.0:1.):1.)*(uInv>.5?0.:1.),line*uSlash.z*(uInv>.5?1.:.9)); }
  float vg=smoothstep(.25,.95,length(vUv-.5))*uVig; c*=1.-vg;
  c+=vec3(uFlash);
  c=pow(clamp(c,0.,1.),vec3(1./2.2));
  if(et>.9 && et<7.){
    float ink=smoothstep(.9,1.36,et)*(1.-smoothstep(5.65,7.,et));
    float l=dot(c,vec3(.3,.59,.11));
    float grain=hash21(floor(gl_FragCoord.xy))*.035;
    vec3 paper=(vec3(.51,.54,.59)-grain)*smoothstep(.19,.69,l);
    c=mix(c,paper,ink);
    c=mix(vec3(.007),c,paperMask);
    c=max(c,vec3(seam));
  }
  gl_FragColor=vec4(c,1.);
}
