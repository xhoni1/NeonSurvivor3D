uniform float uT; varying vec3 vUV; varying vec4 vCol;
void main(){
  float k=vUV.z,u=vUV.x,ac=abs(vUV.y); vec3 c=vCol.rgb; vec4 o=vec4(0.);
  if(k<.5){ float core=exp(-ac*ac*16.),gl=exp(-ac*ac*2.2); o.rgb=mix(c,vec3(1.),core)*(core*1.5+gl*.55); }
  else if(k<1.5){ float fl=.75+.25*sin(uT*80.+u*40.); float core=exp(-ac*ac*22.),gl=exp(-ac*ac*3.); o.rgb=mix(c,vec3(1.),core)*(core*1.8+gl*.5)*fl; }
  else if(k<2.5){ float f=pow(max(u,0.),1.5); float g=exp(-ac*ac*3.5); o.rgb=mix(c,vec3(1.),f*.6*exp(-ac*ac*9.))*f*g*1.5; }
  else if(k<3.5){ float cell=floor(u*46.+floor(uT*16.)); float h=hash11(cell*1.7+floor(vUV.y*2.+2.)*7.3); float on=step(.42,h)*step(ac,.96); o.rgb=c*on*1.5+vec3(1.)*step(.88,h)*on; }
  else if(k<4.5){ float m=smoothstep(1.,.5,ac); o=vec4(0.,0.,0.,m*.9); }
  else if(k<5.5){ float rim=smoothstep(.15,1.,ac); float body=smoothstep(1.,.88,ac); vec3 cc=mix(vec3(1.),c,rim); o=vec4(cc*body*(.7+rim*.6),body*.3); }
  else if(k<6.5){ // energy beam: white-hot core, coloured gradient, flowing noise + travelling pulses
    float fl=fbm(vec2(u*16.-uT*8.,ac*2.6+uT*.6)); float core=exp(-ac*ac*(24.+fl*14.)); float mid=exp(-ac*ac*5.2)*(.6+.8*fl); float halo=exp(-ac*ac*1.5)*.34;
    float pulse=smoothstep(.55,1.,sin(u*34.-uT*34.)*.5+.5)*mid*.45; float endF=smoothstep(0.,.05,u)*smoothstep(1.,.72,u);
    vec3 hot=mix(c,vec3(1.),.75); o.rgb=(mix(c*1.15,hot,core)*(core*2.1+mid*.95+pulse)+c*halo)*endF; }
  else if(k<7.5){ // wisp / tendril: thin glowing thread with drifting sparkles
    float th=exp(-ac*ac*13.); float sp=step(.9,hash11(floor(u*70.+uT*18.)+floor(vUV.y*2.)))*exp(-ac*ac*3.); float fl=.75+.25*sin(uT*30.+u*50.);
    o.rgb=(mix(c,vec3(1.),th*.7)*th*1.7+vec3(1.)*sp*1.2+c*exp(-ac*ac*2.)*.3)*fl*smoothstep(0.,.05,u)*smoothstep(1.,.85,u); }
  else { // plasma lightning: white-hot jagged core, coloured corona, crackle
    float cr=vn(vec2(u*45.-uT*22.,ac*3.+uT*5.)); float core=exp(-ac*ac*(34.+cr*30.)); float cor=exp(-ac*ac*5.)*(.5+cr*.8); float fl=.7+.3*sin(uT*70.+u*25.);
    o.rgb=(mix(c,vec3(1.),.85)*core*2.6+c*cor*.9)*fl*smoothstep(0.,.03,u)*smoothstep(1.,.97,u); }
  o*=vCol.a; vec4 fo=o; if(!(fo.r<1e4&&fo.g<1e4&&fo.b<1e4&&fo.a<1e4)) discard; gl_FragColor=clamp(fo,vec4(0.),vec4(24.));
}
