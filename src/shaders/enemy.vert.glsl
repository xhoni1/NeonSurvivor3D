attribute vec3 aC; attribute float aF; attribute float aS;
uniform float uT;
varying vec3 vC; varying float vF; varying float vS; varying vec3 vMV; varying vec3 vWp;
void main(){
  vec4 lp=vec4(position,1.);
  mat4 M=modelMatrix*instanceMatrix;
  if(aS>0.){ float j=step(.7,fract(sin(floor(uT*22.)+lp.y*9.)*43758.5)); lp.x+=j*.35*sin(uT*90.+lp.y*20.); }
  vec4 wp=M*lp; vWp=wp.xyz; vec4 mv=viewMatrix*wp; vMV=mv.xyz; vC=aC; vF=aF; vS=aS;
  gl_Position=projectionMatrix*mv; }
