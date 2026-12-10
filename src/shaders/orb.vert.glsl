attribute vec4 aI0; attribute vec4 aI1; attribute vec4 aI2;
varying vec3 vObj; varying vec3 vN; varying vec3 vV; varying vec4 vC; varying vec4 vP2;
void main(){
  vec3 wp=position*aI0.w+aI0.xyz; vObj=position; vN=normalize(position); vV=normalize(cameraPosition-wp); vC=aI1; vP2=aI2;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.); }
