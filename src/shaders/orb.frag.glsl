uniform float uT; varying vec3 vObj; varying vec3 vN; varying vec3 vV; varying vec4 vC; varying vec4 vP2;
void main(){
  float kind=vP2.x,t=vP2.y,seed=vP2.z;
  float f=pow(max(1.-abs(dot(normalize(vN+vec3(1e-5)),normalize(vV+vec3(1e-5)))),0.),2.2);
  vec3 col=vC.rgb; vec3 o=vec3(0.); float da=0.;
  if(kind<.5){ // aegis dome: lightning veins
    float n=vn3(vObj*3.5+vec3(0.,uT*.8,seed)); float vein=exp(-abs(n-.5)*22.);
    float n2=vn3(vObj*7.+vec3(uT*1.6,0.,seed*3.)); float vein2=exp(-abs(n2-.5)*30.)*.7;
    o=col*(.05+f*.9)+mix(col,vec3(1.),.6)*(vein+vein2)*.9; }
  else if(kind<1.5){ // erasure: dark glitch sphere
    float band=floor(vObj.y*22.+uT*25.); float h=hash11(band+seed); 
    float cut=step(.86,h);
    float cr=exp(-abs(vn3(vObj*5.+seed)-.5)*26.);
    da=(.93-f*.5)*(1.-cut*.7);
    o=col*(f*1.6+cr*1.1)+vec3(.8,.2,.9)*cut*f*1.2; }
  else if(kind<2.5){ float b=sin(vObj.y*18.-uT*4.)*.5+.5; o=col*(f*1.6+b*.2)+vec3(1.)*pow(max(f,0.),4.); }
  else { // glass energy shell (t = solidity: 1 = bright filled flash, 0 = clear glass)
    if(vObj.y<-.03) discard;
    float h=max(vObj.y,0.); float az=atan(vObj.z,vObj.x);
    float ndv=abs(dot(normalize(vN+vec3(1e-5)),normalize(vV+vec3(1e-5)))); float rim=pow(1.-ndv,2.2);
    float n1=vn3(vec3(vObj.x*3.,h*4.-uT*1.1,vObj.z*3.)+seed); float n2=vn3(vObj*10.+vec3(0.,-uT*2.2,0.)+seed*2.);
    float flow=smoothstep(.45,.9,n1)*.7+smoothstep(.6,.95,n2)*.5;
    float ring=smoothstep(.965,1.,sin(h*26.-uT*.7))*.55; float mer=smoothstep(.975,1.,sin(az*7.+h*4.+uT*.4))*.45;
    float tw=step(.988,hash31(floor(vObj*30.)+floor(uT*4.)));
    vec3 irid=mix(col,col.zyx*vec3(.9,.8,1.)+vec3(.25,.05,.35),rim);
    float baseG=exp(-h*9.); float sol=clamp(t,0.,1.);
    o=irid*(rim*2.2+flow*.55*(1.-sol)+ring+mer+baseG*1.3)+vec3(1.)*(tw*1.4+pow(rim,5.)*.7);
    o+=mix(col,vec3(1.),.65)*sol*(.7+.8*ndv);
    da=(.2+.25*(1.-rim))*smoothstep(0.,.1,h)*(1.-sol*.8); }
  vec4 fo=vec4(o*vC.a,da*vC.a); if(!(fo.r<1e4&&fo.g<1e4&&fo.b<1e4&&fo.a<1e4)) discard; gl_FragColor=min(fo,vec4(24.));
}
