varying vec4 vCol; varying float vKind; varying float vK; varying vec2 vQ;
void main(){
  vec2 q=vQ; float r=length(q); float a=0.;
  if(vKind>4.5){ float sd=fract(vKind); float an=sd*6.2832+vK*5.; float cs=cos(an),sn=sin(an); vec2 p=vec2(q.x*cs-q.y*sn,q.x*sn+q.y*cs); p.x*=1.+sd*.6;
    float d=max(abs(p.x)*.9+p.y*.5,-p.y*1.1); if(d>.8) discard; float rim=smoothstep(.35,.8,d)+.25;
    vec4 fo=vec4(vCol.rgb*rim*vCol.a*.9,.8*vCol.a); if(!(fo.r<1e4&&fo.g<1e4&&fo.b<1e4&&fo.a<1e4)) discard; gl_FragColor=min(fo,vec4(24.)); return; }
  if(vKind>4.1&&vKind<4.4){ // streak: bright head at +x, tail thinning to -x
    float body=exp(-abs(q.y)*13.)*(.12+.88*smoothstep(-1.,.6,q.x))*smoothstep(1.,.78,q.x);
    float head=exp(-((q.x-.62)*(q.x-.62)*6.+q.y*q.y*45.))*1.3; a=body+head; }
  else if(vKind<.5){ a=exp(-r*r*4.5); }
  else if(vKind<1.5){ a=step(max(abs(q.x),abs(q.y)),.8); }
  else if(vKind<2.5){ a=exp(-abs(q.x)*16.-abs(q.y)*1.6)+exp(-abs(q.y)*16.-abs(q.x)*1.6)+exp(-r*r*12.)*.7; }
  else if(vKind<3.5){ float d=(r-.72)*7.; a=exp(-d*d); }
  else { float ast=sqrt(abs(q.x))+sqrt(abs(q.y)); a=smoothstep(1.15,.45,ast)*1.1+exp(-r*r*16.)*.9; }
  if(a<.01) discard;
  vec4 fo=vec4(vCol.rgb*a*vCol.a,0.); if(!(fo.r<1e4&&fo.g<1e4&&fo.b<1e4&&fo.a<1e4)) discard; gl_FragColor=min(fo,vec4(24.));
}
