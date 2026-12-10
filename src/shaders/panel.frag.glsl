uniform float uT; varying vec2 vUV; varying vec4 vC; varying vec4 vP2;
void main(){
  vec2 q=vUV; float seed=vP2.z, asp=vP2.w;
  float ex=min(q.x,1.-q.x)*asp, ey=min(q.y,1.-q.y); float ed=min(ex,ey);
  float frame=exp(-ed*60.)*1.3+exp(-ed*10.)*.32;
  vec2 g=vec2(q.x*asp*8.,q.y*8.); vec2 cell=floor(g); float h=hash21(cell+seed*3.1);
  vec2 f=fract(g)-.5; float blk=step(.58,h)*step(max(abs(f.x),abs(f.y)),.3)*(.5+.5*sin(uT*2.+h*30.));
  vec2 c=vec2((q.x-.5)*asp,q.y-.5); float r=length(c);
  float emb=exp(-pow((r-.2)*26.,2.))+exp(-pow((r-.11)*30.,2.))+(exp(-abs(c.x)*38.)+exp(-abs(c.y)*38.))*step(r,.2)+exp(-r*r*90.);
  float scan=exp(-pow((fract(q.y-uT*.22+seed*.37)-.5)*8.,2.))*.55;
  float vf=smoothstep(0.,.05,q.y)*smoothstep(1.,.88,q.y);
  float body=(.22+blk*.55+emb*.85+scan)*vf;
  vec3 col=vC.rgb; vec3 o=col*(frame+body*.7)+vec3(1.)*(frame*.25+emb*.12);
  vec4 fo=vec4(o*vC.a,0.); if(!(fo.r<1e4&&fo.g<1e4&&fo.b<1e4&&fo.a<1e4)) discard; gl_FragColor=min(fo,vec4(24.)); }
