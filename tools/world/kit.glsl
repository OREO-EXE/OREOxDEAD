#version 300 es
// OREO.EXE world kit: a small path tracer over signed distance fields.
// Every environment on the site is a scene() written against this file, so
// they all share one ocean, one sky, one set of materials and one lens.
precision highp float; precision highp int;
uniform vec2 uRes; uniform vec2 uJit; uniform int uFrame; uniform int uMode; uniform bool uTall;
uniform sampler2D uC0, uC1, uC2, uC3;
out vec4 o;
#define PI 3.14159265
#define R2(a) mat2(cos(a),sin(a),-sin(a),cos(a))

/* ---------- random + noise ---------- */
uint st;
float rnd(){ st=st*747796405u+2891336453u; uint w=((st>>((st>>28u)+4u))^st)*277803737u; w=(w>>22u)^w; return float(w)/4294967296.; }
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vn(vec2 x){ vec2 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y); }
float vn3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }

/* ---------- world state, set by each scene's setup() ---------- */
vec3 camP, camT; float fov=40.; float focusD=30., lens=0.;
vec3 sunD=vec3(.5,.6,.4), sunC=vec3(5.2,4.7,3.9);
vec3 zen=vec3(.012,.1,.56), hor=vec3(.27,.6,1.08), deep=vec3(.004,.045,.17), shal=vec3(.02,.42,.5);
vec3 cloudL=vec3(1.5,1.5,1.5), cloudD=vec3(.36,.52,.86);
float fogK=.0016, rough=1., stars=0., sunDisc=1., expo=1.;
bool water=true;
vec3 winE=vec3(.02,.03,.05), lampFoam=vec3(0); float caps=0., lampR=.5, lampGain=1., nearK=8.;
int nC=0; vec4 C[6]; int CT[6];           // clouds: azimuth, elevation, width, flip
int nL=0; vec3 LP[8]; vec3 LC[8];         // lamps
void cloud(int tex,float az,float el,float w,float flip){ C[nC]=vec4(az,el,w,flip); CT[nC]=tex; nC++; }
void lamp(vec3 p, vec3 c){ LP[nL]=p; LC[nL]=c; nL++; }

/* ---------- materials ---------- */
#define TERRAIN 1
#define LEAF 2
#define PLANK 3
#define DARKWOOD 4
#define PLASTER 5
#define ROOF 6
#define BRASS 7
#define SAIL 8
#define HULL 9
#define ROCK 10
#define LAMP 11
#define GLASS 12
#define ROPE 13
#define CYAN 14
#define IRON 15
#define FLAG 16
#define SAND 17
#define TRUNK 18
#define BOOK 19
#define RED 20
#define WINDOW 21
#define STONE 22
#define PALM 23
#define PAPER 24
#define EMBER 25
#define CANVAS 26

float D; int M; vec3 L;
void U(float d,int m,vec3 l){ if(d<D){ D=d; M=m; L=l; } }
bool nearB(vec3 p,float r){ float b=length(p)-r; if(b>1.6){ U(b,0,p); return false; } return true; }

/* ---------- primitives ---------- */
float box(vec3 p,vec3 b){ vec3 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.); }
float rbox(vec3 p,vec3 b,float r){ return box(p,b-r)-r; }
float cyl(vec3 p,float r,float h){ vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h); return min(max(d.x,d.y),0.)+length(max(d,0.)); }
float cone(vec3 p,float r1,float r2,float h){ vec2 q=vec2(length(p.xz),p.y); vec2 k1=vec2(r2,h),k2=vec2(r2-r1,2.*h); vec2 ca=vec2(q.x-min(q.x,(q.y<0.)?r1:r2),abs(q.y)-h); vec2 cb=q-k1+k2*clamp(dot(k1-q,k2)/dot(k2,k2),0.,1.); float s=(cb.x<0.&&ca.y<0.)?-1.:1.; return s*sqrt(min(dot(ca,ca),dot(cb,cb))); }
float cap(vec3 p,vec3 a,vec3 b,float r){ vec3 pa=p-a,ba=b-a; return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.))-r; }
float tor(vec3 p,float R,float r){ return length(vec2(length(p.xz)-R,p.y))-r; }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
vec2 pol(vec2 p,float n){ float a=2.*PI/n, t=mod(atan(p.y,p.x)+a*.5,a)-a*.5; return length(p)*vec2(cos(t),sin(t)); }
float gable(vec3 p,vec3 b,float h){ // roof prism, ridge along z
  p.x=abs(p.x); vec2 n=normalize(vec2(h,b.x)); float d=dot(p.xy-vec2(b.x,0.),n); return max(max(d,-p.y),abs(p.z)-b.z); }

/* ---------- land ---------- */
// r: shore radius, h: height of the high ground, s: seed
float landH(vec2 q,float r,float h,float s){
  float l=length(q), n=fbm(q*(5./r)+s*7.3), w=r*(.72+.5*n);
  float beach=(w-l)*.16; beach=beach>0.?min(beach,.5+beach*.15):beach*1.4-beach*beach*3.;
  float m=smoothstep(w*.78,w*.42,l);
  float rk=fbm(q*(7./r)+s)*.75+fbm(q*(24./r)-s)*.07;
  return beach+m*h*(.45+rk)-.15;
}
void land(vec3 p,float r,float h,float s){
  float l=length(p.xz)-r*1.25; if(l>2.||p.y>h*1.5+3.){ U(max(l,p.y-h*1.4),TERRAIN,p); return; }
  U((p.y-landH(p.xz,r,h,s))*.3,TERRAIN,p);
}
// tree canopy scattered over land()
void grove(vec3 p,float r,float h,float s,float c,float lim){
  if(length(p.xz)>r*1.1||p.y>h*1.5+c*2.) return;
  vec2 id=floor(p.xz/c); 
  for(int i=0;i<2;i++) for(int j=0;j<2;j++){
    vec2 g=id+vec2(i,j)-vec2(step(fract(p.x/c),.5),step(fract(p.z/c),.5));
    float a=h1(g+s); vec2 q=(g+.5+.5*(vec2(a,h1(g*1.7+s))-.5))*c; float y=landH(q,r,h,s);
    if(a<.28||y<.9||length(q)<lim) continue;
    float R=c*(.34+.2*h1(g+9.)); vec3 k=p-vec3(q.x,y+R*.75,q.y); k.y*=.85;
    float b=length(k)-R; if(b<.6) b+=(vn3(p*(3.2/R))-.5)*R*.42+(vn3(p*(8./R))-.5)*R*.16;
    U(b*.62,LEAF,vec3(a,k.y/R,0.));
  }
}
void palm(vec3 p,float h,float lean,float s){
  if(!nearB(p-vec3(lean*.6,h*.6,0),h*.75+2.6)) return;
  vec3 q=p; q.xz=R2(s)*q.xz; float t=clamp(q.y/h,0.,1.); q.x-=lean*t*t;
  U((length(q.xz)-mix(.3,.15,t)-.03*abs(sin(q.y*7.)))*.7>abs(q.y-h*.5)-h*.5?(length(q.xz)-mix(.3,.15,t)-.03*abs(sin(q.y*7.)))*.7:abs(q.y-h*.5)-h*.5,TRUNK,q);
  vec3 c=q-vec3(0,h,0); 
  for(int k=0;k<2;k++){ vec3 e=c; e.xz=R2(float(k)*.39+s)*e.xz; e.xz=pol(e.xz,8.);
    float x=e.x, len=h*.42+.9; float dr=e.y-(k==0?.55:1.25)*x*(k==0?.35:.5)+x*x*(k==0?.2:.16)*3.2/len-.05; 
    float u=clamp(x/len,0.,1.); float w=.55*sqrt(max(u*(1.-u),0.))*1.9*(.75+.25*sin(x*16.-abs(e.z)*9.));
    float f=max(max(abs(dr+abs(e.z)*.45)-.035,abs(e.z)-w),max(x-len,-x)); U(f*.42,PALM,e); }
  for(int i=0;i<3;i++){ float a=float(i)*2.1; U(length(c-vec3(cos(a)*.26,-.18,sin(a)*.26))-.17,TRUNK,c); }
}
void rocks(vec3 p,float r,float s){ if(!nearB(p,r*1.5)) return; float d=length(p*vec3(1,.9,1.2))-r*.8; d+=(vn3(p*(2.1/r)+s)-.5)*r*.9+(vn3(p*(6./r)+s)-.5)*r*.25; U(d*.55,ROCK,p); }

/* ---------- buildings ---------- */
void house(vec3 p,vec3 b,float rh){ if(!nearB(p-vec3(0,b.y,0),length(b)+rh)) return;
  U(rbox(p-vec3(0,b.y,0),b,.05),PLASTER,p); U(gable(p-vec3(0,b.y*2.,0),b+vec3(.35,0,.35),rh),ROOF,p);
  vec3 w=p; w.z=abs(w.z)-b.z; U(box(w-vec3(0,b.y*1.1,0),vec3(b.x*.22,b.y*.35,.05)),WINDOW,p);
  w=p; w.x=abs(w.x)-b.x; w.z=mod(w.z+.8,1.6)-.8; if(abs(p.z)<b.z-.3) U(box(w-vec3(0,b.y*1.15,0),vec3(.05,b.y*.32,.3)),WINDOW,p); }
// a round tower: radius, height, number of window tiers, dome (0) or cone roof (1)
void tower(vec3 p,float r,float h,float tiers,float roof){ if(!nearB(p-vec3(0,h*.5,0),h*.5+r*2.4)) return;
  float b=cone(p-vec3(0,h*.5,0),r*1.08,r*.94,h*.5);
  float th=h/tiers, ty=mod(p.y,th)-th*.55; vec3 q=p; q.xz=pol(q.xz,10.);
  float win=max(abs(q.z)-r*.13,max(abs(ty)-th*.24,-(q.x-r*.8))); win=min(win,max(length(vec2(q.z,ty-th*.24))-r*.13,-(q.x-r*.8)));
  if(p.y<th*.2) win=9.; U(max(b,-win),PLASTER,p); U(cyl(p-vec3(0,h*.5,0),r*.86,h*.49),WINDOW,vec3(floor(p.y/th),floor(atan(p.z,p.x)*1.6),1.));
  U(max(abs(mod(p.y+th*.5,th)-th*.5)-.07*r,abs(length(p.xz)-r*1.02)-.1*r)+step(h,p.y)*9.,STONE,p);
  U(cyl(p-vec3(0,h,0),r*1.16,.1*r),STONE,p);
  if(roof>.5) U(cone(p-vec3(0,h+r*.95,0),r*1.14,.02,r*.85),ROOF,p); else { U(max(length(p-vec3(0,h,0))-r*.95,h-p.y),ROOF,p); U(cap(p,vec3(0,h,0),vec3(0,h+r*1.5,0),.04*r+.02),BRASS,p); U(length(p-vec3(0,h+r*1.5,0))-.1*r,BRASS,p); } }
void lighthouse(vec3 p,float h){ if(!nearB(p-vec3(0,h*.6,0),h*.75)) return; float r=h*.13;
  U(cone(p-vec3(0,h*.4,0),r,r*.66,h*.4),PLASTER,vec3(p.x,p.y/h,-7.)); U(cyl(p-vec3(0,h*.81,0),r*1.05,h*.012),IRON,p);
  vec3 q=p; q.xz=pol(q.xz,10.); U(box(q-vec3(r,h*.84,0),vec3(.02,h*.03,.02)),IRON,p); U(abs(tor(p-vec3(0,h*.87,0),r,.02)),IRON,p);
  U(cyl(p-vec3(0,h*.87,0),r*.5,h*.055),LAMP,p); U(cone(p-vec3(0,h*.96,0),r*.8,.02,h*.035),ROOF,p); }
void lantern(vec3 p,float s){ if(!nearB(p,s*1.6)) return; p/=s; float d=cyl(p,.3,.36); U(d*s,LAMP,p); d=min(cyl(p-vec3(0,.42,0),.4,.05),cyl(p+vec3(0,.42,0),.4,.05)); d=min(d,cone(p-vec3(0,.58,0),.36,.06,.12)); vec3 q=p; q.xz=pol(q.xz,6.); d=min(d,box(q-vec3(.36,0,0),vec3(.025,.42,.025))); d=min(d,length(vec2(length(p.xy-vec2(0,.8))-.13,p.z))-.025); U(d*s,BRASS,p); }
void barrel(vec3 p,float h){ if(!nearB(p-vec3(0,h,0),h*1.4)) return; float r=h*(.72-.16*pow(abs(p.y/h-1.),2.)); U(max(length(p.xz)-r,abs(p.y-h)-h)*.8,PLANK,vec3(atan(p.z,p.x)*h*.7,p.y*.1,p.y)); float a=abs(abs(p.y-h)-h*.5); U(max(length(p.xz)-r-.03,a-.05*h)*.8,IRON,p); }
void crate(vec3 p,float s){ if(!nearB(p-vec3(0,s,0),s*1.9)) return; vec3 q=p-vec3(0,s,0); float d=rbox(q,vec3(s*.94),.01); U(d,PLANK,q.yxz*1.4); vec3 a=abs(q); float f=max(box(q,vec3(s)),-min(min(max(a.x,a.y),max(a.y,a.z)),max(a.x,a.z))+s*.84); U(f,DARKWOOD,q); }

/* ---------- the ship: an original brigantine, bow toward +x, 25 long ---------- */
float hullW(float x,float y){ float t=clamp(x/12.5,-1.,1.); float w=3.3*(1.-pow(max(t,0.),2.6))*(1.-.28*pow(max(-t,0.),3.)); return max(w*mix(.35,1.,smoothstep(-2.6,1.4,y)),.02); }
float sheer(float x){ float t=x/12.5; return 2.5+1.5*t*t*step(0.,t)+.8*t*t*step(t,0.)+1.5*smoothstep(-5.,-5.4,x); }
void sail(vec3 p,float w1,float w2,float h,float b){ // square sail, hangs from y=0 down to -h, belly toward +x
  float v=clamp(-p.y/h,0.,1.), w=mix(w1,w2,v), u=clamp(p.z/w,-1.,1.); float bel=b*(1.-u*u)*sin(PI*min(v*.92+.06,1.)); 
  float foot=h*(1.-.1*(1.-u*u)); U(max(max(abs(p.x-bel)-.035,abs(p.z)-w),max(p.y,-foot-p.y))*.6,SAIL,vec3(p.z,p.y,v)); }
void ship(vec3 p){
  if(!nearB(p-vec3(1,9,0),18.)) return;
  float tp=sheer(p.x), w=hullW(p.x,p.y);
  if(p.y<tp+2.){ 
    float out_=max(max((abs(p.z)-w),p.y-tp),max(-2.6-p.y,abs(p.x)-12.4)); float in_=max(max(abs(p.z)-w+.2,tp-.95-p.y),abs(p.x)-12.1);
    U(max(out_,-in_)*.62,HULL,vec3(p.x,p.y-tp,p.z));
    U(max(max(abs(p.z)-w-.1,abs(p.y-tp)-.1),abs(p.x)-12.5)*.62,DARKWOOD,p);
    U(max(abs(p.z)-w-.07,abs(p.y-tp+1.15)-.09)*.62+step(12.4,abs(p.x))*2.,BRASS,p);
    float px=mod(p.x+.9,1.8)-.9; if(p.x>-10.&&p.x<8.) { U(box(vec3(px,p.y-tp+1.75,abs(p.z)-w),vec3(.3,.26,.1))*.7,DARKWOOD,p); U(box(vec3(px,p.y-tp+1.75,abs(p.z)-w),vec3(.21,.18,.13))*.7,WINDOW,vec3(0,0,2.)); }
    U(box(p-vec3(-12.45,tp-1.2,0),vec3(.08,.55,1.7)),BRASS,p); vec3 q=p-vec3(-12.5,tp-1.2,0); q.z=mod(q.z+.35,.7)-.35; if(abs(p.z)<1.6) U(box(q,vec3(.09,.42,.26)),WINDOW,vec3(0,0,2.));
    U(max(box(p-vec3(-8.7,sheer(-6.)-.1,0),vec3(3.3,.1,9.)),abs(p.z)-w+.1),PLANK,p.zxy); U(max(box(p-vec3(0,1.45,0),vec3(12.,.1,9.)),abs(p.z)-w+.1),PLANK,p.zxy);
    U(box(p-vec3(1.,2.,0),vec3(1.2,.5,.9)),DARKWOOD,p);
  }
  U(cap(p,vec3(10.6,3.4,0),vec3(17.2,6.6,0),.2),DARKWOOD,p);
  float mx=p.x<-.2?-4.5:4.2, mh=p.x<-.2?17.:18.5;
  U(cone(p-vec3(mx,mh*.5+1.,0),.27,.13,mh*.5),DARKWOOD,p);
  U(cyl(p-vec3(mx,11.4,0),.8,.1),DARKWOOD,p); U(abs(cyl(p-vec3(mx,11.8,0),.8,.35))-.03,DARKWOOD,p);
  for(int i=0;i<3;i++){ float y=i==0?10.6:i==1?15.2:18.2, yw=i==0?5.1:i==1?4.:2.6; y-=(mx<0.?1.2:0.); U(cap(p,vec3(mx+.35,y,-yw),vec3(mx+.35,y,yw),.1),DARKWOOD,p);
    sail(p-vec3(mx+.5,y-.12,0),yw*.94,i==0?yw*.98:yw*1.14,i==0?5.5:i==1?4.1:2.6,i==0?1.7:1.3); }
  { vec3 q=p-vec3(4.4,16.,0); vec3 a=vec3(12.2,-9.7,0); float v=clamp(-q.y/9.6,0.,1.); float bel=.7*sin(PI*v); // jib
    vec2 n=normalize(vec2(9.7,12.2)); float e=dot(q.xy,n); U(max(max(abs(q.z-bel)-.03,e),max(-9.4-q.y,1.7+v*1.6-q.x))*.6,SAIL,vec3(q.x,q.y,v)); }
  { vec3 q=p-vec3(-4.9,3.9,0); q.xz=R2(.1)*q.xz; float v=clamp(q.y/8.,0.,1.); U(max(max(abs(q.z-.6*sin(PI*v)*sin(PI*clamp(-q.x/6.5,0.,1.)))-.03,q.x),max(-q.x-6.6+v*2.4,max(-q.y,q.y-7.2-q.x*-.22)))*.6,SAIL,q); U(cap(q,vec3(0,-.1,0),vec3(-7.,-.1,0),.09),DARKWOOD,p); }
  float r=cap(p,vec3(4.2,18.8,0),vec3(17.,6.5,0),.03); r=min(r,cap(p,vec3(4.2,18.8,0),vec3(-4.5,17.4,0),.03)); r=min(r,cap(p,vec3(-4.5,17.4,0),vec3(-12.2,5.4,0),.03));
  vec3 q=p; q.z=abs(q.z); for(int i=0;i<4;i++){ float k=float(i)*.75-1.1; r=min(r,cap(q,vec3(4.2,11.4,.6),vec3(4.2+k-.8,2.8,3.2),.03)); r=min(r,cap(q,vec3(-4.5,11.4,.6),vec3(-4.5+k-.8,2.8,3.2),.03)); }
  U(r,ROPE,p);
  { vec3 f=p-vec3(4.2,20.6,0); f.y+=.12*sin(f.x*2.); f.z+=.22*sin(f.x*2.6+.8)*clamp(f.x,0.,1.); U(box(f-vec3(1.45,0,0),vec3(1.4,.85,.02))*.7,FLAG,f-vec3(1.45,0,0)); U(cap(p,vec3(4.2,18.5,0),vec3(4.2,21.6,0),.06),BRASS,p); }
  lantern(p-vec3(-12.6,sheer(-12.4)+.9,0),.75);
}
