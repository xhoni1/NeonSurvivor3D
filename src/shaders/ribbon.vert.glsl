attribute vec3 aUV; attribute vec4 aCol;
varying vec3 vUV; varying vec4 vCol;
void main(){ vUV=aUV; vCol=aCol; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }
