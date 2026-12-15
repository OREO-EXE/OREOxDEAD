// One entry per environment. setup() places camera, light, sky; scene(p) is geometry.
// uTall is true for the portrait (phone) framing of the same place.
// The set follows one day at sea: noon, evening, night, dawn, and noon again.
const far = `cloud(1,.75,-.02,1.05,1.); cloud(0,-.8,-.03,.75,0.); cloud(2,-.2,.02,.34,0.); cloud(3,.14,.015,.26,1.);`
const isle = (fn) => `void scene(vec3 p){ ${fn} land(p-vec3(-190,0,-260),46.,24.,1.); land(p-vec3(170,0,-330),40.,22.,4.); }`
export const scenes = {
  hero: `
void setup(){ noon(); camP=uTall?vec3(-2.,3.4,46.):vec3(-9.,2.6,36.); camT=uTall?vec3(1.,15.5,0.):vec3(-5.5,8.6,0.); fov=uTall?50.:44.; nearK=20.;
  cloud(1,.62,-.02,1.15,1.); cloud(0,-.75,-.03,.7,0.); cloud(2,-.2,.02,.34,0.); cloud(3,.1,.015,.26,1.); }
void scene(vec3 p){ vec3 q=p-(uTall?vec3(0,-.1,0):vec3(10.5,-.1,0.)); q.xz=R2(.42)*q.xz; q.yz=R2(.045)*q.yz; ship(q);
  land(p-vec3(-120,0,-230),42.,20.,1.); land(p-vec3(-60,0,-330),30.,14.,4.); }`,

  deck: `
void setup(){ noon(); sunD=vec3(.55,.6,.25); camP=vec3(0.,5.4,9.); camT=uTall?vec3(0.4,6.1,0.):vec3(.6,5.75,0.); fov=uTall?66.:56.; nearK=3.; cloud(0,-.35,-.03,.8,0.); cloud(1,.72,-.02,.85,1.); cloud(2,.2,.02,.3,0.); lamp(vec3(-2.05,6.7,1.2),vec3(2.5,1.3,.5)); lampR=.45; }
void scene(vec3 p){ float w=5.4*(1.-pow(clamp((4.-p.z)/22.,0.,1.),2.2)); float up=.05*max(-p.z,0.)*.6; vec3 q=p; q.y-=up;
  U(max(box(q-vec3(0,2.85,-6.),vec3(9.,.15,18.)),abs(p.x)-w)*.8,PLANK,p.xzy); float r=abs(abs(p.x)-w); U(max(max(r-.16,abs(q.y-3.5)-.65),max(-18.-p.z,p.z-14.))*.7,HULL,vec3(p.z,-.3,0.)); U(max(max(r-.28,abs(q.y-4.22)-.09),max(-18.-p.z,p.z-14.))*.7,DARKWOOD,p);
  float z=mod(p.z,1.5)-.75; U(max(max(r-.1,abs(q.y-4.7)-.5),max(abs(z)-.07,max(-17.-p.z,p.z-14.)))*.7,DARKWOOD,p); U(max(max(r-.18,abs(q.y-5.22)-.08),max(-17.5-p.z,p.z-14.))*.7,DARKWOOD,p);
  vec3 m=p-vec3(-3.1,0,.2); U(length(m.xz)-.62,DARKWOOD,vec3(atan(m.z,m.x)*2.,m.y*.35,0)); for(int i=0;i<5;i++) U(tor(m-vec3(0,4.3+float(i)*.13,0),.66,.07),ROPE,p); U(abs(cyl(m-vec3(0,8.3,0),.68,.12))-.03,BRASS,p); U(cap(p,vec3(-2.6,7.5,.5),vec3(-2.05,7.35,1.2),.05),IRON,p); lantern(p-vec3(-2.05,6.7,1.2),.55);
  barrel(p-vec3(-4.35,3.,-2.4),.62); barrel(p-vec3(-3.5,3.05,-3.3),.55); crate(p-vec3(3.9,3.1,-4.2),.55); U(tor(p-vec3(2.9,3.22,-1.4),.45,.09),ROPE,p); U(tor(p-vec3(2.9,3.38,-1.4),.4,.09),ROPE,p);
  U(cap(p,vec3(0,4.3,-16.),vec3(0,7.6,-27.),.28),DARKWOOD,p); U(cap(p,vec3(0,7.3,-26.),vec3(0.,24.,-9.),.04),ROPE,p); U(cone(p-vec3(0,14.,-9.),.42,.3,12.),DARKWOOD,p); sail(vec3(-(p.z+9.6),p.y-18.,p.x),5.6,5.8,8.6,1.5); vec3 s=p; s.x=abs(s.x); for(int i=0;i<3;i++) U(cap(s,vec3(5.0-float(i)*.22,4.6,-5.-float(i)*1.1),vec3(.6,17.,-9.),.035),ROPE,p);
  land(p-vec3(95,0,-240),44.,24.,3.); }`,

  // the sea chart: the same four project islands, seen from the crow's-nest of the sky
  chart: `
void setup(){ noon(); sunD=vec3(-.6,.55,.2); camP=uTall?vec3(0,235.,215.):vec3(0,128.,172.); camT=uTall?vec3(0,0.,-6.):vec3(0,0.,24.); fov=uTall?46.:53.; nearK=110.; rough=1.5; fogK=uTall?.0005:.0011; shal=vec3(.03,.6,.66); caps=.6; }
void scene(vec3 p){ if(uTall){ odinI(p-vec3(-42,0,72)); tekI(p-vec3(40,0,22)); apkI(p-vec3(-42,0,-40)); rigI(p-vec3(38,0,-98)); shipS(p-vec3(0,0,104),.55); } else { odinI(p-vec3(-98,0,32)); tekI(p-vec3(-34,0,-30)); apkI(p-vec3(36,0,30)); rigI(p-vec3(104,0,-28)); vec3 q=p-vec3(-34,0,64); q.xz=R2(.35)*q.xz; shipS(q,.6); } }`,

  odin: `
void setup(){ noon(); sunD=vec3(-.65,.42,.6); winE=vec3(1.1,.6,.25); camP=uTall?vec3(-24.,9.,92.):vec3(-34.,7.,74.); camT=uTall?vec3(0,27.,0):vec3(19.,17.,0.); fov=uTall?42.:40.; nearK=42.; ${far} }
${isle("odinI(p); vec3 s=p-vec3(-44,0,18); s.xz=R2(-.5)*s.xz; shipS(s,.62);")}`,

  tekmerion: `
void setup(){ noon(); sunD=vec3(.7,.45,.5); camP=uTall?vec3(16.,14.,92.):vec3(26.,12.,72.); camT=uTall?vec3(0,24.,0):vec3(-21.,15.5,0.); fov=uTall?42.:40.; nearK=42.; cloud(1,-.95,-.02,1.1,0.); cloud(0,.55,-.03,.7,1.); cloud(3,-.1,.02,.3,0.); }
${isle("tekI(p);")}`,

  apkxdead: `
void setup(){ evening(); sunC*=1.15; sunD=vec3(.8,.22,-.15); hor=vec3(.16,.3,.5); zen=vec3(.01,.06,.28); cloudL=vec3(.95,.75,.75); camP=uTall?vec3(-5.,8.,66.):vec3(-9.,6.5,48.); camT=uTall?vec3(0,16.,0):vec3(12.,8.6,0.); fov=uTall?46.:44.; nearK=24.; lampGain=.8; lampR=1.6; lampFoam=vec3(.02,.05,.07); ${far}
  lamp(vec3(0,7.4,0),vec3(46.,9.,3.)); for(int i=0;i<4;i++){ float a=float(i)*1.5708-.39; lamp(vec3(cos(a)*13.2,11.8,sin(a)*13.2),vec3(5.,42.,60.)); } }
${isle("apkI(p);")}`,

  rigel: `
void setup(){ evening(); sunD=vec3(-.5,.2,-.75); camP=uTall?vec3(-30.,13.,62.):vec3(-24.,11.5,52.); camT=uTall?vec3(-1.,13.,0):vec3(-19.,9.,0.); fov=uTall?54.:54.; nearK=28.; lampR=1.4; lampGain=1.1; lampFoam=vec3(.05,.04,.04); cloud(1,.9,-.02,1.1,1.); cloud(0,-.35,-.03,.8,0.); cloud(2,.3,.02,.3,0.);
  for(int i=0;i<6;i++) lamp(rigP(i)+vec3(0,2.4+(8.+float(i)*1.9)*.87,0),vec3(60.,36.,14.)); }
${isle("rigI(p);")}`,

  security: `
void setup(){ evening(); sunD=vec3(-.8,.1,-.6); sunC*=.7; camP=uTall?vec3(8.,6.,84.):vec3(20.,5.,58.); camT=uTall?vec3(0,20.,0):vec3(-9.,14.,0.); fov=uTall?42.:44.; nearK=34.; lampR=.6; ${far} lamp(vec3(-2.9,6.5,15.9),vec3(26.,14.,5.)); lamp(vec3(2.9,6.5,15.9),vec3(26.,14.,5.)); }
${isle("seaFort(p);")}`,

  linux: `
void setup(){ night(); camP=uTall?vec3(-4.,9.,58.):vec3(-15.,6.5,38.); camT=uTall?vec3(0,11.,0):vec3(-13.5,7.2,0.); fov=uTall?46.:50.; nearK=22.; lampR=.6; lampFoam=vec3(.05,.04,.03); ${far} for(int i=0;i<5;i++) lamp(vec3(float(i-2)*6.,10.5,0.),vec3(40.,21.,7.5)); }
void scene(vec3 p){ shipyard(p); vec3 s=p-vec3(42,0,-60); shipS(s,.8); }`,

  robotics: `
void setup(){ night(); hor=vec3(.03,.13,.27); camP=uTall?vec3(6.,8.,70.):vec3(17.,7.5,43.); camT=uTall?vec3(0,14.,0):vec3(-16.,10.8,0.); fov=uTall?42.:50.; nearK=26.; lampR=2.; ${far} lamp(vec3(0,10.4,1.),vec3(9.,90.,125.)); lamp(vec3(-15.1,9.,8.8),vec3(22.,11.,4.)); lamp(vec3(16.5,9.,8.8),vec3(22.,11.,4.)); lamp(vec3(-9.,9.5,2.5),vec3(3.,22.,30.)); lamp(vec3(8.5,9.5,2.5),vec3(3.,22.,30.)); }
${isle("workRig(p);")}`,

  ai: `
void setup(){ night(); camP=uTall?vec3(-5.,6.,64.):vec3(-13.,4.8,45.); camT=uTall?vec3(0,17.,0):vec3(-13.,12.6,0.); fov=uTall?48.:50.; nearK=26.; lampR=.75; lampFoam=vec3(.01,.05,.07); ${far} for(int i=0;i<8;i++) lamp(orbP(i),vec3(4.5,40.,56.)); }
${isle("mindGrove(p);")}`,

  aerospace: `
void setup(){ night(); zen=vec3(.003,.012,.06); camP=uTall?vec3(12.,6.,78.):vec3(24.,5.,52.); camT=uTall?vec3(-1.,20.,0):vec3(-17.,15.,0.); fov=uTall?46.:50.; nearK=30.; lampR=.6; ${far} for(int i=0;i<4;i++){ float a=-.5+float(i)*1.0472+.2; lamp(vec3(cos(a)*11.,8.,abs(sin(a))*9.+2.),vec3(38.,26.,13.)); } lamp(vec3(0,5.4,8.),vec3(3.,26.,36.)); lamp(vec3(9.,20.,26.),vec3(150.,150.,150.)); }
${isle("launchPad(p);")}`,

  lab: `
void setup(){ night(); sunC*=1.6; camP=uTall?vec3(3.,10.,58.):vec3(10.,8.,37.); camT=uTall?vec3(0,9.,0):vec3(-13.,7.4,0.); fov=uTall?44.:50.; nearK=22.; lampR=1.3; lampFoam=vec3(.02,.04,.05); ${far} lamp(vec3(0,11.4,-3.),vec3(8.,70.,96.)); lamp(vec3(8.5,3.6,5.),vec3(70.,18.,6.)); lamp(vec3(-8.,5.2,7.),vec3(10.,44.,30.)); }
${isle("basaltLab(p);")}`,

  // below deck, by lantern light, with the night sea in the stern windows
  workshop: `
void setup(){ night(); expo=1.15; camP=uTall?vec3(0.,6.3,7.4):vec3(1.6,6.2,6.6); camT=uTall?vec3(-.6,5.7,-5.):vec3(.9,5.8,-5.); fov=uTall?70.:60.; nearK=3.; lampR=.42; sunC*=2.2; sunD=vec3(-.35,.3,-.8); cloud(0,-.4,-.04,.8,0.); cloud(3,.25,.02,.4,0.); lamp(vec3(-1.6,7.5,-1.6),vec3(9.5,5.6,2.9)); lamp(vec3(-5.6,5.5,-3.9),vec3(4.2,2.5,1.25)); lamp(vec3(5.6,7.3,-2.6),vec3(2.6,1.55,.8)); lamp(vec3(0.,7.6,6.5),vec3(1.6,3.2,6.5)); }
void scene(vec3 p){ U(box(p-vec3(0,2.85,0),vec3(9,.15,9)),PLANK,p); U(box(p-vec3(0,9.2,0),vec3(9,.15,9)),PLANK,p.zxy); float z=mod(p.z+1.2,2.4)-1.2; U(box(vec3(p.x,p.y-8.82,z),vec3(9.,.24,.18)),DARKWOOD,p);
  vec3 w=p-vec3(-1.2,6.35,-5.); float ox=mod(w.x+1.15,2.3)-1.15; if(abs(w.x)>3.4) ox=abs(w.x)-2.3; float hole=min(max(abs(ox)-.95,abs(w.y+.2)-1.2),length(vec2(ox,w.y-1.))-.95); hole=max(hole,abs(w.x)-3.4); U(max(box(p-vec3(0,6.,-5.),vec3(9.,3.3,.16)),-hole),PLANK,p); U(max(abs(hole)-.1,abs(w.z)-.26)*.9,DARKWOOD,p); if(abs(w.x)<3.4) U(max(min(abs(ox),min(abs(w.y+.25),abs(w.y-.75)))-.035,max(hole,abs(w.z)-.06)),DARKWOOD,p);
  U(box(vec3(abs(p.x)-7.6,p.y-6.,p.z),vec3(.15,3.3,9.)),PLANK,p.yzx); U(box(p-vec3(0,6.,9.),vec3(9.,3.3,.15)),PLANK,p);
  vec3 t=p-vec3(-1.4,0,-3.7); U(rbox(t-vec3(0,4.5,0),vec3(4.1,.1,.95),.03),PLANK,t.zxy); U(box(vec3(abs(t.x)-3.6,t.y-3.7,abs(t.z)-.7),vec3(.13,.75,.13)),DARKWOOD,p); U(box(t-vec3(0,3.5,0),vec3(3.6,.06,.7)),DARKWOOD,p);
  { vec3 c=t-vec3(.6,4.63,.15); c.xz=R2(.12)*c.xz; U(box(c,vec3(1.1,.012,.6)),PAPER,c); U(cap(c,vec3(-1.1,.06,-.6),vec3(-1.1,.06,.6),.07),PAPER,c); U(cyl(c-vec3(.55,.08,.1),.2,.07),BRASS,c); U(cyl(c-vec3(.55,.155,.1),.16,.005),CANVAS,c); U(cap(c,vec3(-.5,.05,-.3),vec3(.1,.05,.25),.025),IRON,c); }
  { vec3 c=t-vec3(-2.2,4.6,.2); U(cap(c,vec3(0,.08,0),vec3(.9,.08,.35),.045),PLANK,c); vec3 h=c-vec3(.95,.12,.37); h.xz=R2(-.37)*h.xz; U(rbox(h,vec3(.1,.1,.27),.02),IRON,h); } { vec3 c=t-vec3(2.7,4.6,-.1); U(cone(c-vec3(0,.35,0),.28,.2,.35),BRASS,c); U(length(c-vec3(0,.95,0))-.33,GLASS,c); U(length(c-vec3(0,.95,0))-.2,ROOF,c); }
  vec3 s=p-vec3(5.4,0,-4.5); float sy=mod(s.y-3.1,1.05)-.1; if(s.y>3.&&s.y<8.4) U(box(vec3(s.x,sy,s.z),vec3(1.9,.06,.42)),DARKWOOD,p); U(box(vec3(abs(s.x)-1.9,s.y-5.8,s.z),vec3(.08,2.8,.45)),DARKWOOD,p); float bx=floor(s.x/.2), by=floor((s.y-3.)/1.05); float bh=.28+.14*h1(vec2(bx,by)); if(abs(s.x)<1.7&&s.y>3.&&s.y<8.2&&h1(vec2(bx,by)*1.7)>.2) U(max(box(vec3(s.x-(bx+.5)*.2,sy-.08-bh,s.z-.05),vec3(.08,bh,.3)),-1.)*.8,BOOK,vec3(bx,by,0)); else if(abs(s.x)<1.9) U(.12,BOOK,vec3(0));
  { vec3 c=p-vec3(-6.1,6.6,-4.7); c=vec3(c.x,c.z,c.y); U(tor(c,.85,.08),DARKWOOD,c); U(tor(c,.28,.07),BRASS,c); vec3 k=c; k.xz=pol(k.xz,8.); U(cap(k,vec3(.2,0,0),vec3(1.16,0,0),.045),DARKWOOD,c); }
  lantern(p-vec3(-1.6,7.5,-1.6),.5); U(cap(p,vec3(-1.6,7.9,-1.6),vec3(-1.6,8.7,-1.6),.02),IRON,p); U(box(p-vec3(-5.6,4.8,-3.9),vec3(.6,.06,.5)),DARKWOOD,p); lantern(p-vec3(-5.6,5.15,-3.9),.5); barrel(p-vec3(-5.6,3.,-3.9),.88); lantern(p-vec3(5.6,7.6,-3.2),.3); barrel(p-vec3(-6.3,3.,-1.6),.75); crate(p-vec3(3.,3.,-4.1),.5); U(tor(p-vec3(-4.6,3.15,-1.4),.42,.1),ROPE,p); U(tor(p-vec3(-4.6,3.33,-1.4),.38,.1),ROPE,p); }`,

  // the route, at first light, from above
  route: `
void setup(){ dawn(); camP=uTall?vec3(0,58.,120.):vec3(0,46.,108.); camT=uTall?vec3(0,14.,0):vec3(0,16.,0.); fov=uTall?56.:50.; nearK=60.; caps=.5; rough=1.2; cloud(0,-.62,-.03,.8,0.); cloud(1,.72,-.03,.8,1.); cloud(2,-.1,.03,.3,0.); lampR=1.4; lamp(vec3(-58.,25.,36.),vec3(70.,38.,14.)); }
void scene(vec3 p){ vec3 a=p-vec3(-58,0,34); land(a,26.,10.,3.); grove(a,26.,10.,3.,3.2,6.); U(cyl(a-vec3(0,5.,2.),3.6,5.4),STONE,a); lighthouse(a-vec3(0,10.2,2.),17.); house(a-vec3(13.,3.6,9.),vec3(1.8,1.4,2.2),1.5); house(a-vec3(9.,4.6,13.),vec3(1.7,1.4,2.),1.5);
  vec3 b=p-vec3(62,0,-34); land(b,30.,15.,6.); grove(b,30.,15.,6.,3.6,5.); tower(b-vec3(0,10.,0),3.4,14.,4.,1.); tower(b-vec3(7.,8.,4.),2.2,10.,3.,1.); land(p-vec3(-74,0,-150),40.,24.,9.); land(p-vec3(40,0,-260),44.,26.,2.); vec3 s=p-vec3(4.,0,18.); s.xz=R2(1.15)*s.xz; shipS(s,.85); }`,

  // morning: the harbour, the light still burning
  harbour: `
void setup(){ dawn(); sunD=vec3(-.75,.3,-.28); hor=vec3(.34,.56,.9); zen=vec3(.012,.1,.5); expo=.9; cloudL=vec3(1.5,1.2,1.05); camP=uTall?vec3(10.,6.,62.):vec3(17.,5.4,46.); camT=uTall?vec3(-5.,15.,0):vec3(3.5,9.5,0.); fov=uTall?50.:48.; nearK=24.; lampR=1.4; cloud(0,-.5,-.03,.9,0.); cloud(1,.8,-.02,1.,1.); cloud(3,.2,.02,.28,0.); lamp(vec3(-17.,30.6,-4.),vec3(60.,36.,14.)); }
void scene(vec3 p){ vec3 a=p-vec3(-20,0,-8); land(a,32.,11.,7.); grove(a,32.,11.,7.,3.4,9.5); U(cyl(a-vec3(3.,6.,4.),4.6,5.2),STONE,a); lighthouse(a-vec3(3.,11.,4.),22.5); U(cyl(a-vec3(18.,1.2,17.),9.,1.2),STONE,a); house(a-vec3(14.,2.3,14.),vec3(2.3,1.9,2.9),2.); house(a-vec3(20.,2.3,12.),vec3(2.,1.6,2.4),1.8); house(a-vec3(9.5,2.6,17.),vec3(1.9,1.6,2.2),1.7); pier(p-vec3(4.,0,11.),26.,1.5); vec3 q=p-vec3(5.5,1.1,12.2); q.x=mod(p.x-5.5+4.5,9.)-4.5; if(p.x>1.&&p.x<30.) post(q,2.9); crate(p-vec3(9.,1.2,10.4),.5); barrel(p-vec3(11.,1.2,10.3),.5); boat(p-vec3(17.,.1,14.6)); vec3 s=p-vec3(22,0,-3); s.xz=R2(.2)*s.xz; shipS(s,.85); land(p-vec3(150,0,-250),44.,24.,3.); }`,

  // journey's end: the ship at anchor off a quiet beach, noon again
  cove: `
void setup(){ noon(); sunD=vec3(-.45,.6,.5); camP=uTall?vec3(0,7.,48.):vec3(0,6.6,46.); camT=uTall?vec3(1.,12.,0):vec3(0.,9.2,0.); fov=uTall?54.:48.; nearK=24.; shal=vec3(.03,.6,.62); caps=.3; rough=.7; cloud(0,-.62,-.03,.95,0.); cloud(1,.78,-.02,1.05,1.); cloud(2,-.06,.02,.3,0.); }
void scene(vec3 p){ float b=(p.z-17.-5.*sin(p.x*.055+.6)-2.*fbm(p.xz*.12))*.13; b=min(b,.9+b*.25)+.1*fbm(p.xz*.5); float sd=max(abs(p.x)-17.,0.); b+=.0032*sd*sd*smoothstep(4.,26.,p.z); U((p.y-b)*.75,SAND,p); vec3 q=p; palm(p-vec3(-20.,1.2,22.),11.,3.4,.2); palm(p-vec3(-25.,1.6,17.),9.,2.2,-.5); palm(p-vec3(-23.5,1.8,27.),13.5,3.,.7); palm(p-vec3(21.,1.4,21.),10.5,-3.2,-.2); palm(p-vec3(23.5,1.8,27.),13.,-2.6,.4); rocks(p-vec3(-21,0,10),2.6,2.); rocks(p-vec3(-25,0,6),3.4,5.); rocks(p-vec3(24,0,9),2.8,8.);
  boat((p-vec3(-8.,1.15,27.))*mat3(.86,-.18,.48,.2,.98,.0,-.47,.1,.88)); vec3 s=p-vec3(uTall?3.:13.,0,-26.); s.xz=R2(.38)*s.xz; ship(s); land(p-vec3(-90,0,-200),40.,22.,4.); land(p-vec3(100,0,-300),40.,22.,8.); }`,
}
