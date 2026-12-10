uniform float uT; varying vec2 vUV; varying vec3 vN; varying vec3 vV; varying vec4 vC; varying vec4 vP2;
void main(){
  float seed=vP2.z,y=vUV.y;
  float rim=abs(dot(normalize(vN+vec3(1e-5)),normalize(vV+vec3(1e-5))));
  float core=pow(clamp(rim,0.,1.),3.),halo=pow(clamp(rim,0.,1.),1.1);
  float ang=vUV.x*6.2832;
  float sp=sin(ang*3.+y*16.-uT*8.+seed*9.);
  float ink=smoothstep(.2,.55,sp)*smoothstep(.0,.35,rim);
  float bolt=exp(-abs(vn(vec2(ang*1.5+seed,y*7.-uT*11.))-.5)*16.)*halo;
  float vf=smoothstep(0.,.03,y)*(1.-smoothstep(.55,1.,y));
  vec3 beam=mix(vC.rgb,vec3(1.),core*.8)*(core*.55+halo*.28+bolt*.9);
  float ia=ink*.95*vf*vC.a;
  vec4 fo=vec4(beam*vf*vC.a*(1.-ia),ia); if(!(fo.r<1e4&&fo.g<1e4&&fo.b<1e4&&fo.a<1e4)) discard; gl_FragColor=min(fo,vec4(24.));
}
