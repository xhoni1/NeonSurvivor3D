attribute vec4 aA; attribute vec4 aB; attribute vec4 aC; attribute vec4 aD;
uniform float uT; uniform float uScale; uniform vec2 uRes;
varying vec4 vCol; varying float vKind; varying float vK; varying vec2 vQ;
void main(){
  float age=uT-aA.w; float life=aB.w; float k=age/life;
  vKind=aD.x; vK=k; vQ=position.xy;
  if(age<0.||k>=1.){ gl_Position=vec4(2.,2.,2.,1.); vCol=vec4(0.); return; }
  float d=max(aD.y,.001);
  float f=(1.-exp(-d*age))/d;
  vec3 p=aA.xyz+aB.xyz*f; p.y+=aD.z*age*age*.5;
  vec4 mv=modelViewMatrix*vec4(p,1.);
  vec4 c0=projectionMatrix*mv;
  if(c0.w<=.01){ gl_Position=vec4(2.,2.,2.,1.); vCol=vec4(0.); return; }
  float fade=1.-k;
  float s=aC.w; bool streak=aD.x>4.1&&aD.x<4.4;
  if(aD.x>4.5) s*=1.; else if(streak) s*=.45+.55*fade; else if(aD.x>3.5) s*=.5+.5*sin(k*3.14159); else if(aD.x>2.5) s*=.4+k*1.4; else if(aD.x>.5&&aD.x<1.5) s*=1.; else s*=.35+.65*fade;
  float px=min(s*uScale/-mv.z,240.);
  vec2 ax=vec2(1.,0.), ay=vec2(0.,1.); float hl=px*.5, hw=px*.5;
  if(streak){ // stretch along the on-screen direction of travel; faster = longer
    vec3 vel=aB.xyz*exp(-d*age); vel.y+=aD.z*age;
    vec4 c1=projectionMatrix*modelViewMatrix*vec4(p+vel*.02,1.);
    vec2 dv=(c1.xy/max(c1.w,.01)-c0.xy/c0.w)*uRes*.5; float sp=length(dv)/.02;
    if(sp>1.){ ax=dv/length(dv); ay=vec2(-ax.y,ax.x); }
    hl=px*.5*(1.+clamp(sp*.05,0.,8.)); hw=px*.3; }
  vec2 off=(ax*position.x*hl+ay*position.y*hw)/uRes*2.;
  gl_Position=vec4(c0.xy+off*c0.w,c0.z,c0.w);
  vCol=vec4(aC.rgb,pow(max(fade,0.),1.4)*aD.w);
}
