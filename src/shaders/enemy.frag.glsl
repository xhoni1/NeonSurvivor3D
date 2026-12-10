uniform float uT; varying vec3 vC; varying float vF; varying float vS; varying vec3 vMV; varying vec3 vWp; uniform vec4 uL[16]; uniform vec3 uLC[16];
void main(){
  vec3 n=normalize(cross(dFdx(vMV),dFdy(vMV)));
  float fr=pow(max(1.-abs(dot(n,normalize(-vMV))),0.),2.);
  float lit=.5+.5*n.y;
  vec3 c=vC*(.05+.09*lit)+vC*fr*.28;
  { vec3 nw=normalize(cross(dFdx(vWp),dFdy(vWp))); vec3 add=vec3(0.);
    for(int i=0;i<16;i++){ vec4 l=uL[i]; if(l.w>0.){ vec3 tl=vec3(l.x,24.,l.y)-vWp; float d2=length(tl.xz); float att=l.w*exp(-pow(d2/l.z,2.)*2.); float nd=max(dot(nw,normalize(tl)),0.); add+=uLC[i]*att*(.2+.8*nd); } }
    add=min(add,vec3(1.5)); c+=vC*add*.7+add*.1; }
  if(vS>0.){ c=mix(c,vec3(.5,.5,.55),.5); }
  c=mix(c,vec3(1.4),vF);
  gl_FragColor=vec4(c,1.);
}
