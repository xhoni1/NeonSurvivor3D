attribute vec4 aI0; attribute vec4 aI1; attribute vec4 aI2;
varying vec2 vUV; varying vec4 vC; varying vec4 vP2;
void main(){
  float w=aI0.w, h=aI2.x, yaw=aI2.y; float cs=cos(yaw), sn=sin(yaw);
  vec3 lp=vec3(position.x*w, position.y*h, 0.);
  vec3 wp=vec3(lp.x*cs, lp.y, -lp.x*sn)+aI0.xyz;
  vUV=uv; vC=aI1; vP2=aI2;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.); }
