uniform float uT; uniform vec2 uP; uniform vec3 uTint; uniform float uPulse; uniform vec4 uL[16]; uniform vec3 uLC[16]; varying vec3 vW;
void main(){
  vec2 g=vW.xz/50.; vec2 f=abs(fract(g-.5)-.5)/fwidth(g); float line=1.-min(min(f.x,f.y),1.);
  float d=length(vW.xz-uP); float fade=exp(-d*d/(900.*900.));
  vec3 col=vec3(.018,.016,.024)+vec3(.05,.05,.07)*line*.35*fade;
  // dynamic light from effects: panels catch light, grid lines glow, a faint sheen follows the lit area
  float cell=fract(sin(dot(floor(g),vec2(12.9898,78.233)))*43758.5453);
  vec3 add=vec3(0.);
  for(int i=0;i<16;i++){ vec4 l=uL[i]; if(l.w>0.){ float d2=length(vW.xz-l.xy); float att=l.w*exp(-pow(d2/l.z,2.)*2.2); add+=uLC[i]*att; } }
  add=min(add,vec3(1.5)); float panel=.55+.45*cell;
  col+=add*(.075*panel+line*.34)+add*.03*smoothstep(.0,1.,cell)*step(.85,cell);
  gl_FragColor=vec4(col,1.);
}
