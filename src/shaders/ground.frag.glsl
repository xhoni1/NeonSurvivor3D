uniform float uT; varying vec2 vUV; varying vec4 vC; varying vec4 vP2;
float ln(float x,float w){return exp(-x*x/(w*w));}
void main(){
  float kind=vP2.x,t=vP2.y,seed=vP2.z,rot=vP2.w;
  vec2 q=vUV; float r=length(q); if(r>1.) discard;
  float cs=cos(rot),sn=sin(rot); vec2 p=vec2(q.x*cs-q.y*sn,q.x*sn+q.y*cs);
  float ang=atan(p.y,p.x); vec3 col=vC.rgb; vec3 o=vec3(0.); float da=0.;
  if(kind<.5){ o=col*exp(-r*r*4.); }
  else if(kind<1.5){ float w=.025+.1*(1.-t); float d=r-.88; float rr=exp(-d*d/(w*w)); float soft=exp(-d*d/(w*w*10.))*.4;
    o=mix(col,vec3(1.),rr*.6)*(rr*1.7+soft)*smoothstep(1.,.9,r); }
  else if(kind<2.5){
    float s=ln(r-.93,.018)+ln(r-.72,.014)+.7*ln(r-.42,.012);
    s+=step(.55,fract(ang*12./6.2832))*step(.75,r)*step(r,.88)*.7;
    float a1=ang,a2=ang+3.14159; float sc=6.2832/3.;
    float d1=cos(floor(.5+a1/sc)*sc-a1)*r, d2=cos(floor(.5+a2/sc)*sc-a2)*r;
    s+=ln(d1-.5,.014)*step(r,.6)+ln(d2-.5,.014)*step(r,.6);
    s+=ln(abs(abs(p.x)-abs(p.y)),.022)*step(r,.2)+ln(r-.2,.012);
    float fl=.8+.2*sin(uT*30.+seed*10.);
    o=(col*1.3+vec3(.25))*s*fl; }
  else if(kind<3.5){ float n=fbm(q*4.+seed*7.); float m=smoothstep(1.,.15+n*.45,r); da=m*.7*(1.-t*.6);
    o=col*ln(r-.45-n*.25,.1)*.5*(1.-t); }
  else if(kind<4.5){ float dash=step(.5,fract(ang/6.2832*8.+uT*.5));
    float s=ln(r-.88,.02)*dash+ln(r-.88*(1.-t*.5),.012)*.7;
    s+=(ln(p.x,.02)+ln(p.y,.02))*step(.1,r)*step(r,.42);
    float br=step(.86,max(abs(cos(ang*2.)),0.))*ln(r-.97,.03); s+=br;
    o=(col+vec3(.3))*s*1.4; }
  else if(kind<5.5){ float sp=sin(ang*3.+log(r+.03)*8.-uT*3.5);
    float arms=smoothstep(.1,.95,sp)*(1.-r)*(.4+r); 
    o=col*arms*1.4+vec3(1.,.8,1.)*ln(r-.32,.05)*1.8*(.6+.4*t);
    da=smoothstep(.34,.12,r)*.98; }
  else if(kind<6.5){ vec2 cell=floor(q*9.+seed*13.); float h=hash21(cell); float on=step(.7,h)*step(r,.95)*step(.45,fract(uT*7.+h*9.));
    o=col*on*1.6; }
  else if(kind<7.5){ // rune circle: double ring, tick ring, glyph band, counter-rotating squares, compass spikes
    float a1=ang+uT*.25, a2=ang-uT*.18; float s=0.;
    s+=ln(r-.97,.012)*1.2+ln(r-.93,.007);
    s+=step(.5,fract(a1*48./6.2832))*step(.84,r)*step(r,.9)*.8;
    float inb=step(.58,r)*step(r,.8); vec2 cg=vec2(floor(a2*36./6.2832),floor((r-.58)*14.)); float hh=hash21(cg+seed);
    float gl=inb*step(.5,hh)*step(.3,fract(a2*36./6.2832))*step(fract((r-.58)*14.),.7)*(.6+.4*sin(uT*3.+hh*20.));
    s+=gl*.8+ln(r-.58,.006)+ln(r-.8,.006);
    float sc=6.2832/4.; float aa=ang+uT*.35; float d1=cos(floor(.5+aa/sc)*sc-aa)*r; float bb=ang-uT*.35+.785; float d2=cos(floor(.5+bb/sc)*sc-bb)*r;
    s+=(ln(d1-.46,.008)+ln(d2-.46,.008))*step(r,.58);
    s+=pow(abs(cos(ang*4.+uT*.2)),48.)*step(r,.97)*(1.-r*.6)*.9;
    s+=ln(r-.2,.01)+ln(r-.3,.006);
    float core=exp(-r*r*40.);
    o=(col*1.2+vec3(.3))*(s+core*2.)*(.85+.15*sin(uT*5.+seed)); }
  else { // nebula cloud
    float n=fbm(q*3.2+vec2(uT*.08,seed*9.)+fbm(q*2.+seed)*1.2); float m=smoothstep(1.,.25,r)*smoothstep(.3,.8,n);
    o=col*m*1.1+vec3(.6,.3,.9)*pow(m,3.)*.5; }
  vec4 fo=vec4(o*vC.a,da*vC.a); if(!(fo.r<1e4&&fo.g<1e4&&fo.b<1e4&&fo.a<1e4)) discard; gl_FragColor=clamp(fo,vec4(0.),vec4(24.));
}
