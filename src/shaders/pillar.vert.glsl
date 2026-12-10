attribute vec4 aI0; attribute vec4 aI1; attribute vec4 aI2;
varying vec2 vUV; varying vec3 vN; varying vec3 vV; varying vec4 vC; varying vec4 vP2;
void main(){
  vec3 wp=vec3(position.x*aI0.w,position.y*aI2.x,position.z*aI0.w)+aI0.xyz;
  vUV=uv; vN=normalize(vec3(normal.x,0.,normal.z)); vV=normalize(cameraPosition-wp); vC=aI1; vP2=aI2;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.); }
