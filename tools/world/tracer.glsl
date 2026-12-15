/* ---------- sky ---------- */
vec4 ctex(int i,vec2 u){ return i==0?texture(uC0,u):i==1?texture(uC1,u):i==2?texture(uC2,u):texture(uC3,u); }
vec3 sky(vec3 d,bool disc){
  float e=max(d.y,0.); vec3 c=mix(hor,zen,1.-exp(-e*4.2)); c=mix(c,zen*.55,smoothstep(.45,1.,e));
  float s=max(dot(d,sunD),0.); c+=sunC*(.05*pow(s,6.)+.09*pow(s,60.));
  if(stars>0.&&d.y>0.){ vec3 q=d*170.; vec3 i=floor(q); float h=h3(i+3.); if(h>.9955) c+=stars*smoothstep(.45,.0,length(fract(q)-.5))*vec3(.8,.95,1.2)*(h-.9955)*420.; }
  if(disc) c+=sunDisc*sunC*(smoothstep(.9986,.9992,s)*4.+.5*pow(s,900.));
  float az=atan(d.x,-d.z), el=asin(clamp(d.y,-1.,1.));
  for(int i=0;i<nC;i++){ vec4 k=C[i]; float asp=CT[i]<2?.767:.578; vec2 u=vec2((mod(az-k.x+PI,2.*PI)-PI)/k.z+.5,(el-k.y)/(k.z*asp));
    if(u.x<.0||u.x>1.||u.y<.0||u.y>1.) continue; float ed=smoothstep(0.,.12,u.x)*smoothstep(1.,.88,u.x)*smoothstep(0.,.1,u.y); if(k.w>.5) u.x=1.-u.x;
    vec4 t=ctex(CT[i],vec2(u.x,1.-u.y)); float l=pow(dot(t.rgb,vec3(.3,.5,.2)),2.2); vec3 cc=mix(cloudD,cloudL,smoothstep(.25,.95,l)); cc+=sunC*.03*pow(s,4.);
    cc=mix(hor,cc,smoothstep(-.02,.22,el)*.75+.25); c=mix(c,cc,t.a*ed); }
  return c; }

/* ---------- water ---------- */
float wave(vec2 p,int n){ float a=0.,f=.16*1.,w=1.,s=0.,W=0.; for(int i=0;i<n;i++){ vec2 d=vec2(sin(a),cos(a)); float x=dot(d,p)*f+float(i)*1.7; float v=exp(sin(x)-1.); p-=d*v*cos(x)*w*.9/f*.16; s+=v*w; W+=w; w*=.8; f*=1.22; a+=1232.4; } return s/W; }
vec3 wnor(vec2 p,float t){ float e=.02+t*.0016; int n=t<60.?26:t<200.?18:12; float k=1.25*rough/(1.+t*.0035); float h=wave(p,n); return normalize(vec3((h-wave(p+vec2(e,0),n))*k,e,(h-wave(p+vec2(0,e),n))*k)); }

float map(vec3 p){ D=1e5; M=0; scene(p); return D; }
vec3 nor(vec3 p,float t){ float e=max(.0012,t*.0005); vec2 k=vec2(1,-1); return normalize(k.xyy*map(p+k.xyy*e)+k.yyx*map(p+k.yyx*e)+k.yxy*map(p+k.yxy*e)+k.xxx*map(p+k.xxx*e)); }
float march(vec3 ro,vec3 rd,float mx,int n){ float t=.002; for(int i=0;i<n;i++){ float d=map(ro+rd*t); if(d<.0007*t+.0006) return t; t+=d*.94; if(t>mx) break; } return -1.; }
float vis(vec3 p,vec3 d,float mx){ float t=.03; for(int i=0;i<70;i++){ float h=map(p+d*t); if(h<.0012+.0003*t) return (M==GLASS)?.75:0.; t+=max(h,.012); if(t>mx) break; } return 1.; }

vec3 wood(vec3 l,vec3 a,vec3 b){ float w=.34, i=floor(l.x/w); float g=fbm(vec2(l.x*9.+i*31.,l.y*.9+i*7.)); vec3 c=mix(a,b,g*.9+.25*h1(vec2(i,floor(l.y*.22+h1(vec2(i,3.))*5.)))); float s=abs(fract(l.x/w)-.5); return c*mix(.28,1.,smoothstep(.5,.465,s)); }
void shade(int m,vec3 p,vec3 n,vec3 l,out vec3 a,out vec3 e,out float sp,out float ro){
  a=vec3(.5); e=vec3(0); sp=0.; ro=.4;
  if(m==TERRAIN){ float f=fbm(p.xz*1.3), g=smoothstep(.62,.8,n.y+(f-.5)*.2)*smoothstep(.75,1.25,p.y+f*.5);
    float str=vn3(vec3(p.xz*.35,p.y*2.2)); vec3 rk=mix(vec3(.2,.19,.23),vec3(.5,.43,.37),str*.7+f*.35); vec3 sd=mix(vec3(.6,.47,.29),vec3(.74,.61,.41),f); sd*=mix(.5,1.,smoothstep(-.05,.35,p.y));
    a=mix(mix(rk,sd,smoothstep(1.3,.6,p.y)*smoothstep(.5,.8,n.y)),mix(vec3(.06,.2,.05),vec3(.2,.38,.07),fbm(p.xz*.6)),g); }
  else if(m==LEAF) a=mix(vec3(.012,.1,.05),vec3(.1,.27,.05),clamp(l.y*.55+.35+.5*(l.x-.5),0.,1.));
  else if(m==PLANK) a=wood(l,vec3(.2,.1,.048),vec3(.42,.245,.13)); 
  else if(m==DARKWOOD) a=mix(vec3(.11,.05,.025),vec3(.24,.12,.055),fbm(vec2(l.x*4.+l.z*7.,l.y*3.)));
  else if(m==PLASTER){ a=mix(vec3(.6,.6,.6),vec3(.76,.74,.69),fbm(p.xy*1.4+p.z)); if(l.z==-7.&&(fract(l.y*3.4)>.62)&&l.y<.78) a=vec3(.03,.16,.5); }
  else if(m==ROOF){ a=mix(vec3(.015,.11,.36),vec3(.04,.22,.55),fbm(p.xz*2.+p.y*4.)); a*=.7+.3*step(.2,fract(p.y*3.)); sp=.06; ro=.35; }
  else if(m==BRASS){ a=vec3(.86,.55,.16); sp=.7; ro=.22; }
  else if(m==SAIL){ float f=fbm(l.xy*.7); a=mix(vec3(.66,.61,.5),vec3(.8,.75,.64),f); a*=1.-.16*smoothstep(.03,.0,abs(fract(l.x*.55)-.5)); }
  else if(m==CANVAS) a=vec3(.8,.72,.56);
  else if(m==HULL){ vec3 w=wood(vec3(l.y,l.x,0.),vec3(.012,.05,.16),vec3(.025,.1,.28)); a=l.y>-1.1?wood(vec3(l.y,l.x,0.),vec3(.4,.2,.08),vec3(.62,.36,.16)):w; if(p.y<.1) a*=.5; sp=.05; ro=.3; }
  else if(m==ROCK){ float f=fbm(p.xz*1.1+p.y); a=mix(vec3(.13,.13,.17),vec3(.42,.39,.38),f); a*=mix(.45,1.,smoothstep(.0,.7,p.y)); }
  else if(m==STONE) a=mix(vec3(.42,.43,.47),vec3(.66,.65,.64),fbm(p.xz*2.+p.y*3.));
  else if(m==LAMP) e=vec3(8.,4.9,2.1);
  else if(m==CYAN) e=vec3(.5,4.6,6.4);
  else if(m==EMBER) e=vec3(8.,1.5,.5);
  else if(m==GLASS){ a=vec3(.1,.2,.25); sp=1.; ro=.02; }
  else if(m==ROPE) a=vec3(.46,.34,.2);
  else if(m==IRON){ a=vec3(.1,.12,.16); sp=.3; ro=.3; }
  else if(m==FLAG){ float d=length(l.xy*vec2(1.,1.08)); a=d<.5?vec3(.85):vec3(.012,.02,.05); if(d<.56&&d>.5) a=vec3(.85); float d2=min(length(l.xy-vec2(-.18,.08)),length(l.xy-vec2(.2,.04))); if(d2<.1) a=vec3(.02); }
  else if(m==SAND){ float f=fbm(p.xz*2.); a=mix(vec3(.6,.47,.29),vec3(.76,.63,.43),f); a*=mix(.48,1.,smoothstep(.02,.32,p.y+f*.1)); }
  else if(m==TRUNK) a=mix(vec3(.2,.12,.06),vec3(.42,.28,.15),fract(l.y*1.1));
  else if(m==PALM) a=mix(vec3(.02,.11,.03),vec3(.09,.25,.045),clamp(l.x*.3,0.,1.));
  else if(m==BOOK){ float h=h1(l.xy); a=h<.3?vec3(.03,.12,.35):h<.55?vec3(.35,.08,.05):h<.8?vec3(.5,.32,.1):vec3(.06,.22,.2); }
  else if(m==RED) a=vec3(.6,.07,.04);
  else if(m==PAPER) a=vec3(.84,.74,.54);
  else if(m==WINDOW){ a=vec3(.02,.05,.1); sp=.5; ro=.05; float h=h1(l.xy+l.z); e=winE*(l.z==2.?1.:step(.35,h)*(.5+h)); }
}
vec3 hemi(vec3 n){ float a=rnd()*2.*PI,z=rnd()*2.-1.,r=sqrt(1.-z*z); return normalize(n+vec3(r*cos(a),r*sin(a),z)*.999); }
vec3 ball(){ float a=rnd()*2.*PI,z=rnd()*2.-1.,r=sqrt(1.-z*z)*1.; return vec3(r*cos(a),r*sin(a),z)*pow(rnd(),.333); }
vec3 direct(vec3 p,vec3 n,float back){ vec3 c=vec3(0);
  if(sunC.x+sunC.y>.01){ vec3 d=normalize(sunD+ball()*.018); float k=dot(n,d); k=k>0.?k:-k*back; if(k>0.) c+=sunC*k*vis(p+n*(back>0.?.11:.012)*sign(dot(n,d)),d,160.); }
  if(nL>0){ int i=min(int(rnd()*float(nL)),nL-1); vec3 q=LP[i]+ball()*.12-p; float r=length(q); q/=r; float k=max(dot(n,q),0.); if(k>0.) c+=float(nL)*LC[i]*k/(r*r+.2)*vis(p+n*.012,q,max(r-lampR,.05)); }
  return c; }
vec3 trace(vec3 ro,vec3 rd){
  vec3 col=vec3(0),thr=vec3(1); bool spec=true;
  for(int b=0;b<5;b++){
    float tw=water&&rd.y<-.0001&&ro.y>0.?-ro.y/rd.y:1e5; if(tw<0.) tw=1e5; float mx=min(tw,b==0?900.:260.);
    float t=march(ro,rd,mx,b==0?260:110);
    if(t<0.&&tw>9e4){ vec3 s=sky(rd,spec); if(!spec) s=min(s,vec3(3.)); if(b>0) s=min(s,vec3(14.)); col+=thr*s; break; }
    float T=t>0.?t:tw; if(T>4000.){ col+=thr*hor; break; }
    vec3 p=ro+rd*T; float f=1.-exp(-T*fogK); vec3 fc=mix(hor,sky(normalize(vec3(rd.x,.03,rd.z)),false),.5); col+=thr*f*fc; thr*=1.-f;
    if(t<0.){ // the sea
      vec3 n=wnor(p.xz,T); if(dot(n,-rd)<.02) n=normalize(n-rd*(.02-dot(n,rd))*1.2);
      float F=.02+.98*pow(1.-max(dot(n,-rd),0.),5.); 
      float d0=map(vec3(p.x,.0,p.z)); int mm=M; float fo=fbm(p.xz*1.7), ff=fbm(p.xz*5.+3.);
      float foam=smoothstep(.55,.0,d0-.5*(fo-.35))*smoothstep(.3,.62,ff+.35*smoothstep(.5,.0,d0)); foam=max(foam,smoothstep(.1,.0,abs(d0-.95-.7*fo))*smoothstep(.4,.6,ff)*.7);
      float crest=smoothstep(.62,.8,wave(p.xz,10))*smoothstep(.52,.7,fbm(p.xz*.9))*caps; foam=max(foam,crest*smoothstep(.35,.6,ff));
      if(T>250.) foam*=.4;
      vec3 rf=refract(rd,n,.75); vec3 q=p-vec3(0,.01,0); float s=.03; bool hit=false; for(int i=0;i<26;i++){ float h=map(q+rf*s); if(h<.01){hit=true;break;} s+=max(h,.04); if(s>16.) break; }
      vec3 amb=mix(hor,zen,.5); vec3 W=deep*(1.+1.6*max(wave(p.xz,8)-.35,0.)); 
      if(hit){ vec3 al=vec3(.72,.62,.42)*(.8+.4*fbm((q+rf*s).xz*2.)); vec3 ab=exp(-s*vec3(.62,.13,.085)*1.15); W=mix(W+shal*(sunC*.1+amb*.35)*(1.-exp(-s*.5))*exp(-s*.16),al*(sunC*.22*max(sunD.y,0.)+amb*.3),ab); }
      else W+=shal*amb*.035;
      W=mix(W,(sunC*.2*max(sunD.y,.1)+amb*.5+lampFoam)*vec3(.95,1.,1.),foam*.9);
      col+=thr*(1.-F)*W; thr*=F*(1.-foam*.8); ro=p+n*.01; rd=reflect(rd,n); if(rd.y<.004) rd=normalize(vec3(rd.x,.004+abs(rd.y)*.4,rd.z)); spec=true; if(max(thr.x,thr.z)<.012) break; continue; }
    map(p); int m=M; vec3 l=L; vec3 n=nor(p,T); bool in_=dot(n,rd)>0.; if(in_) n=-n; vec3 a,e; float sp,rg; shade(m,p,n,l,a,e,sp,rg);
    if(m==LAMP||m==CYAN||m==EMBER){ col+=thr*(spec?e*lampGain:min(e,vec3(1.))*(nL>0?.15:1.)); break; }
    col+=thr*e;
    if(m==GLASS){ float F=.05+.95*pow(1.-max(dot(n,-rd),0.),4.); if(rnd()<F){ rd=reflect(rd,n); ro=p+n*.02; } else { thr*=vec3(.86,.96,1.); ro=p+rd*.09; } spec=true; continue; }
    float F=sp*(m==BRASS?1.:(.25+.75*pow(1.-max(dot(n,-rd),0.),4.)));
    if(rnd()<F){ rd=normalize(reflect(rd,n)+ball()*rg); if(dot(rd,n)<0.) rd=reflect(rd,n); if(m==BRASS) thr*=a; ro=p+n*.006; spec=true; continue; }
    float back=m==SAIL?.45:(m==PALM||m==LEAF)?.3:0.; col+=min(thr*a*direct(p,n,back),vec3(12.));
    if(b>=3) break; thr*=a; rd=hemi(n); ro=p+n*.006; spec=false;
  }
  return col; }
void main(){
  st=uint(gl_FragCoord.x)*1973u+uint(gl_FragCoord.y)*9277u*7u+uint(uFrame)*26699u+1u; rnd();rnd();
  setup(); sunD=normalize(sunD);
  vec2 j=uMode==0?vec2(rnd()+rnd()-1.,rnd()+rnd()-1.)*.8:vec2(0); vec2 u=(2.*(gl_FragCoord.xy+uJit+j)-uRes)/min(uRes.y,uRes.x*(uTall?1.25:9.));
  vec3 f=normalize(camT-camP), r=normalize(cross(f,vec3(0,1,0))), up=cross(r,f); float k=tan(fov*PI/360.);
  vec3 rd=normalize(f+(u.x*r+u.y*up)*k), ro=camP;
  if(uMode==0){ if(lens>0.){ vec3 fp=ro+rd*focusD/dot(rd,f); float a=rnd()*2.*PI; ro+=(r*cos(a)+up*sin(a))*sqrt(rnd())*lens; rd=normalize(fp-ro); }
    vec3 c=trace(ro,rd)*expo; if(!(c.x>=0.&&c.y>=0.&&c.z>=0.)) c=vec3(0); o=vec4(min(c,vec3(30.)),1.); }
  else { // auxiliary map: R nearness, G open water, B lamps
    float tw=water&&rd.y<0.?-ro.y/rd.y:1e5; float t=march(ro,rd,min(tw,900.),260); float T=t>0.?t:tw; int m=0; if(t>0.){ map(ro+rd*t); m=M; }
    o=vec4(clamp(nearK/T,0.,1.),(t<0.&&tw<9e4)?1.:0.,(m==LAMP||m==CYAN||m==EMBER)?1.:0.,1.); }
}
