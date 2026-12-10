attribute vec4 aI0; attribute vec4 aI1; attribute vec4 aI2;
varying vec2 vUV; varying vec4 vC; varying vec4 vP2;
void main(){ vUV=position.xz; vC=aI1; vP2=aI2;
  vec3 wp=vec3(aI0.x+position.x*aI0.w,aI0.y,aI0.z+position.z*aI0.w);
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.); }
