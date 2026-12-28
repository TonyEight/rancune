/**
 * Programs that run on the graphics card.
 *
 * The world is first drawn as light (Mesh, Sky, City, Effects), then the Ink program turns that light
 * into flat paint, solid blacks and engraved hatching, twelve times per second like a drawn animation.
 * What the player must read at a glance (bullets, marks, constellation) is drawn after the ink.
 */

/** Six ways to colour light: the enemy, Algol, bone, then the three other stars. */
export const LIGHT = `
uniform sampler2D uNoise;
#define TAU 6.2831853
vec4 N(vec2 p){return textureLod(uNoise,p,0.);}
vec3 fire(float t){t=max(t,0.);return vec3(t,.165*pow(t,1.75),.085*pow(t,1.9));}
vec3 cold(float t){t=max(t,0.);return vec3(.62*pow(t,1.25),.82*pow(t,1.08),t);}
vec3 bone(float t){t=max(t,0.);return vec3(t,.93*t,.82*t);}
vec3 gold(float t){t=max(t,0.);return vec3(t,.62*t,.07*pow(t,2.));}
vec3 violet(float t){t=max(t,0.);return vec3(.56*pow(t,1.15),.13*pow(t,1.8),t);}
vec3 jade(float t){t=max(t,0.);return vec3(.07*pow(t,2.),.88*t,.56*pow(t,1.15));}
vec3 hue(float c,float t){return c<.5?fire(t):c<1.5?cold(t):c<3.5?bone(t):c<4.5?gold(t):c<5.5?violet(t):jade(t);}
float ridge(vec2 p){vec2 q=p+.12*(N(p*.7).rg-.5);return 1.-abs(N(q).g*2.-1.);}
`;

/** Bone models, lit by the star, by Algol and by every explosion. */
export const MESH = {
  attributes: ["aAt", "aShade", "aNormal"],
  vertex: `
in vec3 aAt;in vec2 aShade;in vec4 aNormal;
uniform mat4 uView,uModel;uniform float uScale,uTime,uWave,uCoil;
out vec3 vAt,vWorld,vNormal;out vec2 vShade;out float vKind;
void main(){
  vAt=aAt*uScale;vec3 p=vAt;
  p.x+=uWave*sin(uTime*3.+p.y*2.)*p.y*p.y*.05;
  /* Above zero the body gathers: shorter, wider, head and tail toward the eye. Below zero it springs. */
  p*=vec3(1.+.20*uCoil,1.-.26*uCoil,1.+.20*uCoil);p.z+=uCoil*.20*p.y*p.y;
  vec4 w=uModel*vec4(p,1.);vWorld=w.xyz;vNormal=mat3(uModel)*aNormal.xyz;vShade=aShade;vKind=aNormal.w;gl_Position=uView*w;
}`,
  fragment: `${LIGHT}
in vec3 vAt,vWorld,vNormal;in vec2 vShade;in float vKind;
uniform vec3 uCloth,uLacquer,uEye,uTint,uStain,uSky,uKeyWay,uKeyLight,uFillWay,uFillLight,uRim,uGlow;
uniform vec4 uLamp[4];uniform vec3 uLampLight[4];
uniform vec4 uCut;uniform float uFlash,uStone,uBurn,uGhost,uSeed,uBump,uWear;
layout(location=0) out vec4 color;layout(location=1) out vec4 form;
void main(){
  vec3 w=abs(normalize(vNormal));w/=w.x+w.y+w.z;
  vec3 q=vAt*.42+uSeed;
  vec4 g=N(q.yz)*w.x+N(q.zx)*w.y+N(q.xy)*w.z;
  float edge=1.;
  if(uCut.w<90.){float c=dot(vAt.xy,uCut.xy)-uCut.z+(g.a-.5)*.10;if(c*uCut.w<0.)discard;edge=smoothstep(0.,.10,abs(c));}
  /* Burnt away when it dies, chipped when it is nearly beaten. */
  float lost=max(uBurn,uWear>.6?.33+(uWear-.6)*.42:0.);
  if(lost>0.){float b=g.r*.75+g.b*.25-lost*1.25+.12;if(b<0.)discard;edge=min(edge,smoothstep(0.,.10,b));}
  float glass=smoothstep(.35,.75,abs(vKind)),rift=ridge(q.xy*1.3+q.z),h=(g.b*.6+g.a*.4+.9*rift)*.034*uBump*(1.-glass);
  vec3 n=normalize(vNormal);if(!gl_FrontFacing&&uCut.w<90.)n=-n;
  vec3 dx=dFdx(vWorld),dy=dFdy(vWorld),r1=cross(dy,n),r2=cross(n,dx);float det=dot(dx,r1);
  n=normalize(abs(det)*n-sign(det)*(dFdx(h)*r1+dFdy(h)*r2)+1e-6);
  vec3 v=normalize(uEye-vWorld);
  float ao=vShade.x*vShade.x,mark=.55+.65*g.b;
  /* Two matters on each body: the bare one, and what time laid on it, thicker in the hollows. */
  float old=smoothstep(.50,.62,g.r*.62+g.a*.25+(1.-vShade.x)*.22),grain=N(q.xy*3.7+q.z).a*.5+N(q.zy*3.7+q.x).a*.5;
  float streak=smoothstep(.55,.70,N(vec2(vAt.x*.9+vAt.z*.6,vAt.y*.09)+uSeed).b);
  vec3 base=mix(uTint,uStain,clamp(old*.85+streak*.30,0.,1.))*mark*(.80+.40*grain);
  /* Black glass of the ships, bare steel at its edges, and the orange bands of a rescue vest. */
  base=mix(base,mix(uLacquer,uTint,0.)*(.8+.4*streak),smoothstep(.4,.6,vKind));base=mix(base,uCloth*(.75+.5*grain),smoothstep(.4,.6,-vKind));
  vec3 l=uKeyLight*(pow(max(dot(n,uKeyWay),0.),2.1)+.35*pow(max(dot(n,normalize(uKeyWay+v)),0.),18.));
  l+=uFillLight*pow(max(dot(n,uFillWay),0.),1.3);
  for(int i=0;i<4;i++){vec3 d=uLamp[i].xyz-vWorld;float k=dot(d,d);l+=uLampLight[i]*uLamp[i].w*max(dot(n,normalize(d))*.8+.2,0.)/(1.+k*.35);}
  float rim=pow(1.-max(dot(n,v),0.),3.);
  /* Glass gives back the light in hard flakes, one per facet. */
  l+=glass*(uKeyLight*2.6+uSky*3.)*smoothstep(.86,.90,dot(n,normalize(uKeyWay+v)));
  l+=uSky*(.35+.35*n.y);
  /* Two painted tones, with a clean border between them. */
  float tone=max(l.r,max(l.g,l.b));l*=mix(1.,(smoothstep(.16,.30,tone)*.55+smoothstep(.62,.86,tone)*.40+.18)/(tone+.05)*max(tone,.35),.45);
  vec3 c=base*(l*(.30+.70*ao)*sqrt(ao+.02)*1.75+uSky*.55*(.4+.6*ao)+.07)+uRim*smoothstep(.10,.40,rim)*(.35+.65*ao);
  c+=uGlow*vShade.y*2.2;
  /* Wounds: black cracks that widen as life goes, with the fire of the body at the bottom of them. */
  if(uWear>0.){float deep=smoothstep(1.-.20*uWear,1.-.09*uWear,rift);c=mix(c,vec3(.012,.008,.010),deep*.92)+uGlow*smoothstep(1.-.10*uWear,1.-.02*uWear,rift)*(.35+.75*uWear);}
  if(uStone>0.){float s=smoothstep(uStone*1.5-.35,uStone*1.5-.45,g.r*.6+(vAt.y*.18+.3));float cr=smoothstep(.93,.985,ridge(q.xy*2.2+q.z));vec3 st=vec3(.42,.45,.48)*(.15+dot(l,vec3(.33))*ao*.9)*(1.-cr*.9)+cold(cr*.5*uStone);c=mix(c,st,s);}
  c+=(uCut.w<90.?bone(1.6):uGlow*1.4+bone(.4))*(1.-edge);
  c=mix(c,vec3(1.6,1.5,1.35)*(.35+.65*ao),uFlash);
  color=vec4(c*uGhost,uGhost);
  /* Shape kept apart for the pen: direction of the surface, distance, presence. */
  vec3 s=normalize(vNormal);form=vec4(s.xy*.5+.5,clamp(vWorld.z*.16+.5,0.,1.),1.);
}`,
};

/** The star and its eye, reused by the sky, the boss and the strike of the Medusa. */
const STAR = `
vec4 star(vec2 p,float seed,float time,float reach,float hot,float open,vec2 look,float pupil,float tint){
  float r=length(p)+1e-5,a=atan(p.y,p.x)/TAU;
  float w=N(vec2(a+seed,r*.06)).r-.5,tt=a+.05*w*clamp(r-1.,0.,3.)+.018*log(r);
  float len=(.10+1.15*pow(N(vec2(tt+seed,.2+time*.012)).r,2.4))*reach;
  float f=N(vec2(tt*3.+seed,log(r)*.30-time*.055)).b,f2=N(vec2(tt*6.,log(r)*.12-time*.03+seed)).a;
  float fil=pow(clamp(1.-abs(f*2.-1.)*1.7,0.,1.),2.)*.95+max(f2-.5,0.)*1.5,d=max(r-1.,0.);
  float cor=(exp(-d/len)*(.10+1.6*fil)+1.5*exp(-d/.022)+.22*exp(-d/.35))*smoothstep(.985,1.004,r)*hot;
  vec3 c=hue(tint,cor*1.35);
  float inside=1.-smoothstep(.975,.99,r);
  vec2 s=p*.23+seed;
  c+=hue(tint,(pow(smoothstep(.90,1.,ridge(s)),2.)*.30*smoothstep(.3,1.,r)+.40*pow(smoothstep(.88,1.,r),3.))*inside*hot);
  if(r<1.&&open>-.5){
    vec2 e=p/.70;float ax=abs(e.x),wob=(N(e*.14+seed).b-.5)*.05,o=max(open,0.);
    float up=.50*o*max(1.-pow(ax,2.1),0.)*1.25+wob*o,low=-.40*o*max(1.-pow(ax,1.7),0.)+wob*o;
    float m=smoothstep(0.,.03,up-e.y)*smoothstep(0.,.03,e.y-low)*step(ax,1.)*step(.02,o);
    vec2 i=e-look*vec2(.42,.16);float ri=length(i),ta=atan(i.y,i.x)/TAU,R=.40;
    float fib=clamp(N(vec2(ta*3.+.04*(N(i*.6).r-.5),ri*.22+seed)).b*1.9-.35,0.,1.4);
    float ir=(1.-smoothstep(R*.93,R*1.03,ri))*(.25+1.5*fib)*(1.-.75*exp(-pow((ri-R*.93)/.035,2.)));
    ir*=smoothstep(pupil,pupil+.03,ri);ir+=.5*exp(-pow((ri-pupil-.05)/.04,2.))*fib;
    ir+=1.5*exp(-(pow((i.x+.13)/.035,2.)+pow((i.y-.13)/.05,2.)));
    float vein=pow(smoothstep(.86,1.,ridge(e*vec2(.30,.42)+seed)),1.5);
    float scl=(.21-.13*vein)*(1.-smoothstep(.45,1.,ax))*step(R*.97,ri),shade=smoothstep(0.,.22,up-e.y)*.75+.25;
    vec3 eye=bone((ir*.52+scl*.62)*shade)*vec3(.95,.98,1.05);
    float lid=.20*exp(-max(low-e.y,0.)/.03)*step(e.y,low)*step(ax,.92)+.13*exp(-pow((e.y-up*1.35-.06)/.025,2.))*(1.-ax*ax)*step(ax,.95);
    float shut=(1.-smoothstep(0.,.06,o))*exp(-pow((e.y+.10*(1.-ax*ax))/.018,2.))*step(ax,.95)*.5;
    c=c*(1.-m)+eye*m+hue(tint,(lid+shut)*(.4+.9*N(e*.5).b))*hot;
  }
  return vec4(c,smoothstep(1.004,.99,r));
}
`;

/** Whole screen without any geometry. */
export const FULL = `
out vec2 vUv;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vUv=p*.5+.5;gl_Position=vec4(p,.9999,1.);}`;

/** Black sky, dying star, drifting ash clouds. */
export const SKY = {
  vertex: FULL,
  fragment: `${LIGHT}${STAR}
in vec2 vUv;out vec4 color;
uniform vec2 uSpan,uLook;uniform vec4 uStar;uniform vec3 uTop,uLow,uCloud;
uniform float uTime,uOpen,uHot,uPupil,uTint,uHaze,uVoid,uReach,uHorizon,uDay,uDrift,uBack,uSeed;uniform vec3 uWall,uLamp,uNeon;
float bank(vec2 q){vec2 w=q+.10*(N(q*.6+3.).rg-.5);return N(w).r*.58+N(w*2.3+.2).g*.27+N(w*5.1).a*.15;}
/* What stands behind a face when it is not the city: a room, rain, lamps out of focus, a burst, water. */
vec3 behind(vec2 p,int kind){
  float n=bank(p*.09+uTime*.003),g=N(p*.23+.4).g;
  if(kind==1){
    vec3 c=uWall*(1.05+.7*n)*mix(.55,1.15,smoothstep(-1.,1.1,p.y))+uTop*.25;float s=uSeed<.5?-1.:1.;p.x=p.x*s-.45*(fract(uSeed*7.)-.3);vec2 w=vec2(p.x+p.y*(.25+.4*fract(uSeed*3.))+.12*sin(uTime*.13),p.y-p.x*.16-.30-.4*fract(uSeed*5.))/(.8+.6*fract(uSeed*11.));
    vec2 q=abs(w)-vec2(.56,.44);float beam=smoothstep(.05,-.05,max(q.x,q.y));float bars=smoothstep(.02,.06,abs(fract(w.x*1.79)-.5))*smoothstep(.02,.05,abs(w.y));
    float leaf=smoothstep(.44,.60,N(w*.33+vec2(uTime*.004,.2)).r);return c+(uLow*.75+uLamp*.22)*beam*bars*(.45+.75*leaf)*(.8+.4*g);}
  if(kind==2){
    vec3 c=mix(uLow*.62,uTop*1.5+.02,smoothstep(-.6,1.,p.y+(n-.5)*.5));
    for(int i=0;i<3;i++){float f=float(i),z=2.6+f*2.1;vec2 q=vec2(p.x*z+p.y*z*.16+f*3.7,p.y*z*.13+uTime*(1.5-.25*f));vec2 id=vec2(floor(q.x*3.),0.);float r=N(id*.0371+f*.13+.002).a;
      float y=fract(q.y+r*7.),x=abs(fract(q.x*3.)-.5);c+=(uCloud*.7+.10)*smoothstep(.10,.0,x)*smoothstep(.0,.05,y)*smoothstep(.34,.06,y)*step(.30,r)*(.9-.22*f);}
    return c;}
  if(kind==3){
    vec3 c=mix(uLow*.42,uTop*1.35,smoothstep(-.7,1.1,p.y))*(.7+.6*n);
    for(int i=0;i<22;i++){vec4 h=N(vec2(float(i)*.137+uSeed,float(i)*.071+.31));vec2 o=vec2((h.r-.5)*4.4*max(uSpan.x,.8),(h.g-.42)*3.4)+vec2(sin(uTime*.12+h.b*9.),cos(uTime*.10+h.a*9.))*.05;
      float R=.07+.17*h.b*h.b*2.2,d=length(p-o),disc_=smoothstep(R,R*.90,d)*(.42+.58*smoothstep(R*.72,R*.98,d));c+=mix(uLamp,uNeon,step(.52,h.a))*disc_*(.16+.34*h.r);}
    return c;}
  if(kind==4){
    vec2 q=p-vec2(0.,.42);float a=atan(q.y,q.x)/TAU,r=length(q),t=floor(uTime*2.5)*.037;float n1=N(vec2(a*6.,t)).a*.6+N(vec2(a*14.,t+.4)).b*.4;
    float ray=smoothstep(.44,.54,n1+.22*(r-.75));vec3 c=mix(uTop*1.2+uWall*.4,uLow*1.15+uLamp*.10,ray);return mix(c,uLamp*.55+uCloud*.6,smoothstep(.60,.66,n1+.16*(r-.9))*.8);}
  float net=pow(ridge(p*.30+vec2(uTime*.012,.1)),7.)*.8+pow(ridge(p*.47-vec2(.1,uTime*.016)),9.)*.7;
  return mix(uTop*1.6,uLow*.72,smoothstep(1.2,-.8,p.y+(n-.5)*.6))+(uCloud*.7+uNeon*.14)*net*(.35+.8*smoothstep(-.8,1.,p.y));
}
void main(){
  if(uBack>.5){vec2 p=(vUv*2.-1.)*uSpan;color=vec4(behind(p,int(uBack+.5)),1.);return;}
  vec2 p=(vUv*2.-1.)*uSpan;float up=(p.y-uHorizon)/(uSpan.y*1.25);
  /* A painted sky: three washes, laid with a wide brush. */
  float wash=up+(N(p*vec2(.05,.11)+.3).r-.5)*.22;
  vec3 mid=mix(uLow,uTop,.62)+uCloud*.06;vec3 c=mix(uLow,mid,smoothstep(-.05,.34,wash));c=mix(c,uTop,smoothstep(.26,.92,wash));float clear=1.;
  vec2 q=p*9.+vec2(uDrift*3.,uTime*.05);vec2 id=floor(q);vec4 h=N(id*.0713+.5/256.);
  float tw=pow(max(h.a-.62,0.)*2.6,3.);c+=vec3(.75,.88,1.)*tw*1.1*(1.-uDay)*smoothstep(.10,.6,up)*exp(-dot(fract(q)-h.rg*.6-.2,fract(q)-h.rg*.6-.2)*90.);
  if(uStar.w>0.){vec2 s=(p-uStar.xy)/uStar.z;if(length(s)<7.){vec4 k=star(s,.37,uTime,uReach,uHot,uOpen,uLook,uPupil,uTint);
    c=c*(1.-k.a)*mix(1.,exp(-max(0.,1.1-length(s))),1.-uDay)+k.rgb*uStar.w*mix(1.,.55,uDay*(1.-k.a));c+=hue(uTint,.20*exp(-length(s)*.75))*uStar.w;clear=1.-k.a*.75*min(uStar.w,1.);}}
  /* Clouds: flat bellies in shadow, tops that catch the light, and a torn edge. */
  vec2 m=vec2(p.x*.030+uDrift*.05,(p.y-uHorizon)*.085)+vec2(uTime*.0016,uTime*.0022);
  float n=bank(m),above=bank(m+vec2(-.008,.022)),cover=mix(.60,.44,clamp(uHaze*1.5,0.,1.))+.10*smoothstep(.1,1.2,up);
  float puff=smoothstep(cover,cover+.07,n)*clear*mix(.45,1.,smoothstep(1.4,.1,up)),lit=smoothstep(.0,.10,n-above+.02);
  vec3 body=mix(mix(uTop,uLow,.42)*.92,uCloud,lit*(.35+.65*smoothstep(1.1,.0,up)));body+=uCloud*.35*smoothstep(cover+.035,cover+.0,n);
  c=mix(c,body,puff*.80);
  float hz=exp(-pow((p.y-uHorizon)/(uSpan.y*.34),2.));c=mix(c,uLow*1.12,hz*(.30+.5*uHaze));
  c*=.86+.28*N(p*.21+.7).g;
  if(uVoid>0.){vec2 s=p/(uSpan.y*.60);float r=length(s),a=atan(s.y,s.x)/TAU;
    vec4 k=star(s,.71,uTime*2.,1.3,1.1,-1.,vec2(0.),.1,1.);float ray=smoothstep(.55,.95,N(vec2(a*4.,uTime*.02)).b)*smoothstep(1.,2.,r);
    c=mix(c,k.rgb+cold(ray*.5),uVoid);}
  color=vec4(c,1.);
}`,
};

/** The giant star of the boss and the eye of Algol, laid over the scene as a flat disc. */
export const DISC = {
  vertex: `
uniform mat4 uView;uniform vec4 uBox;out vec2 vP;
void main(){vP=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vP*=uBox.w;gl_Position=uView*vec4(uBox.xy+vP*uBox.z,-1.5,1.);}`,
  fragment: `${LIGHT}${STAR}
in vec2 vP;out vec4 color;uniform vec2 uLook;uniform float uTime,uOpen,uHot,uPupil,uTint,uReach,uFade,uCrack,uBurn;
void main(){
  vec2 p=vP;float r=length(p);
  if(uCrack>0.){float k=ridge(p*.35+.4);float cr=smoothstep(1.-.16*uCrack,1.,k);p+=(N(p*.4).rg-.5)*.10*uCrack;
    vec4 s=star(p,.13,uTime,uReach,uHot,uOpen,uLook,uPupil,uTint);color=vec4(s.rgb+bone(cr*2.2*uCrack)*step(r,1.),s.a);}
  else color=star(p,.13,uTime,uReach,uHot,uOpen,uLook,uPupil,uTint);
  float edge=smoothstep(3.9,1.6,r)*uFade;
  if(uBurn>0.){float b=N(p*.22+.3).r-uBurn*1.3+.15;edge*=smoothstep(0.,.05,b);color.rgb+=bone(1.5)*(1.-smoothstep(.05,.14,b))*step(0.,b)*step(r,1.);}
  color*=edge;
}`,
};

/** Emptied city: broken towers seen from above, drowned in burning haze. */
export const CITY = {
  attributes: ["aAt", "aPlace", "aSize"],
  vertex: `
in vec3 aAt;in vec4 aPlace;in vec3 aSize;uniform mat4 uView;uniform float uRise;
out vec3 vWorld,vLocal;out vec4 vSeed;out float vDepth;
void main(){
  vec3 p=aAt;float s=aPlace.w;
  if(aAt.y>.5){vec3 c=fract(sin(vec3(s,s+aAt.x*3.1,s+aAt.z*5.7))*vec3(437.5,913.1,277.3));p.y-=c.y*c.y*.30*step(.45,c.x+.2*c.z);}
  vec3 w=vec3(aPlace.x+p.x*aSize.x,p.y*aSize.y,aPlace.z+p.z*aSize.z);
  w.y+=uRise*(4.+18.*fract(s*7.7))*(1.+.4*sin(s*40.));
  vWorld=w;vLocal=p*aSize;vSeed=vec4(s,aSize);gl_Position=uView*vec4(w,1.);vDepth=gl_Position.w;
}`,
  fragment: `${LIGHT}
in vec3 vWorld,vLocal;in vec4 vSeed;in float vDepth;out vec4 color;
uniform float uTime,uHaze,uTint,uFar,uHot,uDay;uniform vec3 uFlash,uTop,uLow,uCloud,uWall,uLamp,uNeon,uKey,uFill;
void main(){
  vec3 n=normalize(cross(dFdx(vWorld),dFdy(vWorld)));float s=vSeed.x,wallX=abs(n.x),roof=smoothstep(.6,.8,abs(n.y));
  float top=vSeed.z-vLocal.y;vec4 g=N((vLocal.xy+vLocal.z)*.11+s);
  if(top<1.6&&g.b<.52-top*.25)discard;
  vec2 q=vec2(wallX>.5?vLocal.z:vLocal.x,vLocal.y);float k1=fract(s*13.7),k2=fract(s*37.1),k3=fract(s*71.9);
  /* Concrete: each tower has its own paint, darker where the rain ran, bare where it peeled. */
  vec3 paint=uWall*(.72+.65*k2);paint=mix(paint,uWall.gbr*1.05,.30*step(.7,k3));paint=mix(paint,uWall*uLamp*1.1,.45*step(.82,k1));
  float run=N(vec2(q.x*.62+s*3.,q.y*.035+s)).a,peel=smoothstep(.60,.66,N(q*.095+s*2.).r),crack=smoothstep(.955,.985,ridge(q*.19+s));
  paint*=1.-.50*smoothstep(.46,.72,run);paint=mix(paint,paint*1.45+.015,peel*.6);paint*=1.-.55*crack;
  paint=mix(paint,vec3(.42,.17,.07)*(.3+dot(uKey,vec3(.25))),.6*smoothstep(.60,.75,N(vec2(q.x*.8,q.y*.05)+.4+s).b)*step(.45,k2));
  /* Windows, floors, balconies. */
  vec2 grid=k1<.5?vec2(1.9,1.4):vec2(1.15,1.75),u=vec2(q.x*grid.x,q.y*grid.y),id=floor(u),cell=fract(u);vec4 r=N((id+s*91.)*.0831+.5/256.);
  float pane=step(.20,cell.x)*step(cell.x,.86)*step(.30,cell.y)*step(cell.y,.88)*step(.9,top)*(1.-roof),sill=step(cell.y,.11)*(1.-roof),blind=step(cell.y,.30+.58*r.r);
  float on=step(.735,r.a)*pane*(1.-uDay),flick=step(.12,N(vec2(uTime*.4+r.g*7.,.3)).g);
  vec3 glass=mix(uTop*1.2,uCloud*.55,smoothstep(.2,1.,cell.y)*(.4+.8*r.b));
  /* Light: one side takes the sky, the other the street. */
  float day=roof*.95+(1.-roof)*mix(.42,.95,smoothstep(.4,.6,wallX)*step(0.,n.x*1.)+.5*step(.5,abs(n.z)));
  vec3 light=uKey*day*.95+uFill*.62*(1.-.6*day)+uLow*.30;
  vec3 c=paint*light*(1.05-.45*sill);c=mix(c,glass*(.55+.4*r.b),pane*.88);
  vec3 bulb=mix(uLamp,uNeon,step(.80,r.g));c=mix(c,bulb*(.55+.55*r.r)*mix(.45,1.,blind)*(.8+.2*flick),on*.95);
  c+=bulb*.10*exp(-abs(cell.y-.6)*3.)*step(.735,r.a)*(1.-roof)*(1.-uDay);
  c+=(1.-roof)*exp(-max(top,0.)*1.7)*(.25+g.a)*uCloud*.42*uHot;c+=roof*uCloud*.10*g.g;
  /* A sign down some façades, a fire at the foot of others, and the street that glows. */
  float sign_=step(.80,k3)*step(abs(q.x+.8*(k2-.5)),.30)*step(.35,fract(q.y*.55))*step(vSeed.z*.35,q.y)*step(q.y,vSeed.z*.82)*(1.-roof);
  c=mix(c,mix(uNeon,uLamp,step(.5,k2))*(.8+.3*step(.3,N(vec2(uTime*.7,s)).b)),sign_*.92*(1.-uDay*.6));
  c+=step(.84,k1)*exp(-vWorld.y*.42)*(.25+.5*N(vec2(s,uTime*.12)).r)*uLamp*.8*(1.-uDay);
  c+=uLamp*.24*exp(-vWorld.y*.34)*(.4+.9*g.r)*(1.-uDay);
  c+=uFlash*(.25+.75*day)*.8;
  float smoke=N(vWorld.xz*.016+vec2(0.,uTime*.004)).r,haze=1.-exp(-pow(vDepth/uFar,1.9)*(1.+1.5*uHaze));
  haze=clamp(haze+exp(-vWorld.y*.13)*(smoke*1.3-.35)*(.35+.6*uHaze),0.,1.);
  color=vec4(mix(c,uLow*(.62+.55*smoke)+hue(uTint,.05),haze),1.);
}`,
};

/** Light in motion: sparks, smoke, cuts, flames, trails. Drawn before the ink. */
export const EFFECTS = {
  attributes: ["aCorner", "aAt", "aBox", "aLook", "aSeed"],
  vertex: `
in vec3 aCorner;in vec3 aAt;in vec4 aBox;in vec4 aLook;in float aSeed;uniform mat4 uView;
out vec2 vP;flat out vec4 vLook;flat out float vSeed;flat out vec2 vHalf;
void main(){vP=aCorner.xy;vLook=aLook;vSeed=aSeed;vHalf=aBox.xy;
  float c=cos(aBox.z),s=sin(aBox.z);vec2 q=aCorner.xy*aBox.xy;q.y+=aBox.w*(1.-aCorner.x*aCorner.x)*0.;
  gl_Position=uView*vec4(aAt+vec3(q.x*c-q.y*s,q.x*s+q.y*c,0.),1.);}`,
  fragment: `${LIGHT}
in vec2 vP;flat in vec4 vLook;flat in float vSeed;flat in vec2 vHalf;out vec4 color;uniform float uTime,uBeat;
void main(){
  int kind=int(vLook.x+.5);float t=vLook.y,k=0.,a=0.;vec2 p=vP;
  if(kind==0){k=exp(-p.y*p.y*5.)*pow(1.-abs(p.x),1.5)*2.2;}
  else if(kind==1){
    float r=length(p);vec2 q=p*.16+vSeed;float n=N(q+vec2(0.,-uBeat*.013)).g*.65+N(q*2.1+.3).b*.35;
    float d=1.-r*.95-(1.-n)*.75-t*.62;a=smoothstep(0.,.05,d);k=a*(.10+.9*exp(-max(d,0.)*8.)*(1.-t)+.25*max(p.y,0.));a*=.85;}
  else if(kind==2){
    float x=p.x,bend=p.y*1.;float along=smoothstep(-1.,1.,x)-t*1.35;
    float w=pow(max(1.-x*x,0.),.8);float br=N(vec2(x*.5+vSeed,p.y*.06+vSeed)).b;
    float body=smoothstep(w,w*.55,abs(p.y)*(1.+.5*br));float tear=step(.18+.9*max(t-.35,0.)/.65,br+.25*w);
    float head=smoothstep(-.02,.0,smoothstep(-1.,1.,x)<t*4.?1.:-1.);
    k=body*tear*head*(1.9-1.3*smoothstep(.0,1.,abs(p.y)/max(w,.01)))*(1.-smoothstep(.55,1.,t));}
  else if(kind==3){float r=length(p),e=.90,th=.02+.12*(1.-t);float br=N(vec2(atan(p.y,p.x)/TAU*2.+vSeed,.3)).b;k=smoothstep(th*(.4+br),0.,abs(r-e))*(1.-t)*2.;}
  else if(kind==4){
    vec2 q=p;q.x+=(N(vec2(vSeed+q.y*.10,uBeat*.05)).r-.5)*.9*(q.y+1.)*.5;float y=(q.y+1.)*.5;
    float n=N(vec2(q.x*.10+vSeed,q.y*.14-uBeat*.09)).g;float w=(1.-y)*(.35+.65*n)*smoothstep(0.,.12,y);
    float d=w-abs(q.x)*.8;k=smoothstep(0.,.05,d)*(.45+1.9*smoothstep(.05,.40,d))*(1.-t);}
  else if(kind==5){float r=length(p);k=pow(max(1.-r,0.),2.2)*1.1*(1.-t);}
  else if(kind==6){float n=N(vec2(p.x*vHalf.x*.05+vSeed,uBeat*.11)).b;k=(exp(-pow(p.y*3.2,2.))*.9+exp(-pow(p.y*9.,2.))*1.6)*(.65+.7*n)*(1.-t);}
  else if(kind==7){float r=max(abs(p.x)*.9+abs(p.y)*.5,abs(p.y));float s=step(r,.62+.3*N(vec2(vSeed,p.x*.1)).r);a=s;k=s*(.25+.8*smoothstep(-.4,.7,p.x+p.y))*(1.-t);}
  else if(kind==8){float r=length(p);float br=N(vec2(atan(p.y,p.x)/TAU*3.+vSeed,r*.2)).a;float s=smoothstep(.02,0.,r-.45-.5*br*(1.-t*.4));color=vec4(0.,0.,0.,s*(1.-smoothstep(.6,1.,t)));return;}
  color=vec4(hue(vLook.z,k*vLook.w),a*min(vLook.w,1.));
}`,
};

/** Signs read at a glance, drawn after the ink and always sharp. */
export const SIGNS = {
  attributes: ["aCorner", "aAt", "aBox", "aLook", "aSeed"],
  vertex: `
in vec3 aCorner;in vec3 aAt;in vec4 aBox;in vec4 aLook;in float aSeed;uniform mat4 uView;
out vec2 vP;flat out vec4 vLook;flat out float vSeed;flat out vec2 vHalf;
void main(){vP=aCorner.xy;vLook=aLook;vSeed=aSeed;vHalf=aBox.xy;float c=cos(aBox.z),s=sin(aBox.z);vec2 q=aCorner.xy*aBox.xy;
  gl_Position=uView*vec4(aAt+vec3(q.x*c-q.y*s,q.x*s+q.y*c,0.),1.);}`,
  fragment: `${LIGHT}
in vec2 vP;flat in vec4 vLook;flat in float vSeed;flat in vec2 vHalf;out vec4 color;uniform float uTime,uBeat,uDay;uniform sampler2D uGlyphs;
const vec3 INK=vec3(.028,.027,.031),BONE=vec3(.95,.92,.85),RED=vec3(.85,.07,.075),PALE=vec3(.82,.91,.97),GOLD=vec3(.93,.66,.18),VIOLET=vec3(.60,.40,.88),JADE=vec3(.27,.70,.55);
vec3 ofHue(float c){if(uDay>.5&&c>.5&&c<3.5)return c<1.5?vec3(.07,.25,.42):c<2.5?INK:BONE;return c<.5?RED:c<1.5?PALE:c<2.5?BONE:c<3.5?INK:c<4.5?GOLD:c<5.5?VIOLET:JADE;}
void main(){
  int kind=int(vLook.x+.5);float t=vLook.y,r=length(vP),w=fwidth(r)*1.2;vec3 c=ofHue(vLook.z);float a=0.;
  if(kind==0){
    float e=r+.05*(N(vec2(atan(vP.y,vP.x)/TAU+vSeed,uBeat*.13)).b-.5);
    /* A thick ink outline keeps a red shot readable on a red city. */
    a=smoothstep(1.,1.-w,e);c=mix(INK,c,smoothstep(.70,.70-w,e));c=mix(c,vLook.z<.5?BONE:INK,smoothstep(.44,.44-w,e));}
  else if(kind==1){
    vec2 q=vP;float s=pow(max(1.-abs(q.x),0.),.7),y=abs(q.y)/max(s,.001),f=fwidth(y)*1.2;a=smoothstep(1.,1.-f,y)*step(.001,s);
    c=mix(INK,c,smoothstep(.66,.66-f,y));c=mix(c,BONE,smoothstep(.36,.36-f,y));}
  else if(kind==2){
    float an=atan(vP.y,vP.x),f=fwidth(r)*1.3;float cut=step(.22,abs(fract(an/TAU*3.+vSeed+uTime*.12)-.5)*1.);
    float ring=smoothstep(.07+f,.07,abs(r-.82))*cut+smoothstep(.035+f,.035,abs(r-.58));
    float q=max(abs(vP.x),abs(vP.y));vec2 d=abs(vP);float eye=smoothstep(f*1.5,0.,d.y-.30*max(1.-d.x*d.x*5.5,0.))*step(d.x,.43);
    a=max(ring,eye);c=mix(c,INK,eye*smoothstep(.13+f,.13,r));}
  else if(kind==3){float n=N(vec2(vP.x*vHalf.x*.09+vSeed,uBeat*.17)).b;float y=abs(vP.y)*(1.15-.5*n),f=fwidth(vP.y)*1.3;a=smoothstep(.55+f,.55,y);c=mix(c,vec3(1.),smoothstep(.22+f,.22,y));a*=step(vP.x*.5+.5,t);}
  else if(kind==4){float th=.014+vSeed,f=fwidth(r)*1.2;a=smoothstep(th+f,th,abs(r-.94));}
  else if(kind==5){float f=fwidth(vP.x);float st=step(.5,fract(vP.x*vHalf.x*1.1-uTime*2.4));a=(.16+.20*st)*smoothstep(1.,.6,abs(vP.y))*t;}
  else if(kind==6){a=smoothstep(1.,.96,r)*t*(.45+.55*step(.5,fract((vP.x*vHalf.x+vP.y*vHalf.y)*2.2)));a+=smoothstep(.05,.03,abs(r-.95));}
  else if(kind==7){float th=.10+vSeed,f=fwidth(r)*1.2;float an=fract(atan(vP.x,vP.y)/TAU+1.);a=smoothstep(th+f,th,abs(r-.86))*step(an,t);}
  else if(kind==8){
    /* A spoil: its drawing in its colour, on a disc of ink. */
    if(uDay>.5)c=vLook.z<1.5?PALE:vLook.z<2.5?BONE:c;
    vec2 q=clamp(vP*.72,-.5,.5)+.5;vec2 cell=vec2(mod(t+.5,5.)-.5,floor((t+.5)/5.));
    float g=texture(uGlyphs,(cell+vec2(q.x,1.-q.y))/vec2(5.,4.)).a;
    a=smoothstep(1.,1.-w,r);c=mix(INK,c,max(smoothstep(.35,.65,g),smoothstep(.09+w,.09,abs(r-.87))));}
  a*=vLook.w;color=vec4(c*a,a);
}`,
};

/** Smaller and smaller copies of the light, for the glow and for the local contrast. */
export const BLUR = {
  vertex: FULL,
  fragment: `
in vec2 vUv;out vec4 color;uniform sampler2D uFrom;uniform vec2 uStep;
void main(){vec4 c=texture(uFrom,vUv)*.227;
  c+=(texture(uFrom,vUv+uStep*1.385)+texture(uFrom,vUv-uStep*1.385))*.316;
  c+=(texture(uFrom,vUv+uStep*3.231)+texture(uFrom,vUv-uStep*3.231))*.0703;color=min(c,vec4(24.));}`,
};

/** Engraved hatching shared by the world and the close-ups. */
const HATCH = `
const vec3 INK=vec3(.028,.027,.031),BONE=vec3(.925,.895,.835),RED=vec3(.80,.07,.075),PALE=vec3(.80,.88,.94),GOLD=vec3(.87,.60,.15),VIOLET=vec3(.52,.33,.80),JADE=vec3(.22,.61,.47);
float hatch(vec2 px,float k,float pitch,float turn,float boil){
  vec2 q=px/pitch;float n=textureLod(uNoise,q*.0075+boil*.37,4.).r-.5,m=textureLod(uNoise,q*.030+boil*.71,1.).a-.5;
  float u=q.x*cos(turn)+q.y*sin(turn)+n*5.+m*.10,t=abs(fract(u)*2.-1.),f=clamp(2.4/pitch,.06,.5);
  return smoothstep(-f,f,k*1.14-t-.02+m*.26)*step(.004,k);
}
`;

/** From light to ink, with everything a blow does to the picture. */
export const INK = {
  vertex: FULL,
  fragment: `${LIGHT}${HATCH}
in vec2 vUv;out vec4 color;
uniform sampler2D uScene,uNear,uWide,uForm;uniform vec2 uSize;uniform vec4 uShock[3];uniform vec3 uSpeed,uShatter;
uniform float uTime,uBoil,uPitch,uGain,uImpact,uVoid,uBars,uWipe,uWipeWay,uHurt,uHold,uZoom,uAspect,uFade,uFocus;
vec2 cell(vec2 p,out float edge){vec2 g=floor(p),best=vec2(0.);float d1=9.,d2=9.;
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 c=g+vec2(x,y);vec2 o=N(c*.0371+.21).rg;float d=distance(p,c+.5+(o-.5)*.95);if(d<d1){d2=d1;d1=d;best=c;}else if(d<d2)d2=d;}
  edge=d2-d1;return best;}
void main(){
  vec2 uv=vUv,span=vec2(uAspect,1.);
  float crack=0.,gone=0.;
  if(uShatter.z>0.){float e;vec2 p=(uv-uShatter.xy)*span;float r=length(p);vec2 id=cell(p*5.5+vec2(atan(p.y,p.x)*1.2,0.)*.0+7.,e);
    vec4 h=N(id*.0533+.11);float t=max(uShatter.z-r*.10,0.);vec2 way=normalize((id-7.)/5.5+.001);
    uv-=(way*(.10+.25*h.b)+(h.rg-.5)*.22)*t*t*1.6/span;uv+=vec2(0.,1.)*t*t*t*.5*h.a;crack=smoothstep(.10*min(t*6.,1.),0.,e);gone=step(h.a*.55+.45,t);}
  for(int i=0;i<3;i++){vec4 s=uShock[i];if(s.w>0.){vec2 d=(uv-s.xy)*span;float r=length(d),k=exp(-pow((r-s.z)/.045,2.));uv-=normalize(d+1e-4)/span*k*s.w*.06;}}
  vec3 c=texture(uScene,uv).rgb;
  if(uZoom>.001){vec2 d=(uSpeed.xy-uv)*uZoom;for(int i=1;i<6;i++)c+=texture(uScene,uv+d*float(i)*.2).rgb;c/=6.;}
  vec3 near=texture(uNear,uv).rgb,wide=texture(uWide,uv).rgb;float here=texture(uForm,uv).a;
  /* When someone speaks, the scenery behind goes out of focus, as with a long lens. */
  c=mix(c,near,uFocus*(1.-here));c=c+near*.20+wide*.16;c=1.-exp(-c*uGain);near=1.-exp(-near*uGain*1.3);
  float L=max(c.r,max(c.g,c.b)),B=max(near.r,max(near.g,near.b));L=pow(L,.89);L=clamp(L+.85*(L-pow(B,.89)),0.,1.);
  vec2 px=vUv*uSize;
  if(uSpeed.z>0.){vec2 d=(vUv-uSpeed.xy)*span;float r=length(d),a=atan(d.y,d.x)/TAU;float n=N(vec2(a*5.,uBoil*.23)).a*.6+N(vec2(a*2.,uBoil*.41)).b*.4;
    float ray=smoothstep(.60,.66,n)*smoothstep(.55-.35*uSpeed.z,.95,r+.25*n);L=mix(L,uImpact>.5?1.:step(.5,N(vec2(a*7.,uBoil*.1)).g),ray*uSpeed.z);if(ray>.5)c=mix(c*.35,min(c*2.6+.08,vec3(1.)),L);}
  if(uHold>0.){float g=dot(c,vec3(.4,.35,.25));c=mix(c,vec3(.80,.92,1.06)*g,uHold*.80);L*=1.-.18*uHold;}
  /* Bodies are drawn with a finer pen than the scenery: thinner hatching, lines on every fold, and a
     black outline that detaches them from what is behind. */
  /* Skin says so in its mask: it takes neither the grain of the paper nor the finest lines of the pen. */
  vec4 f=texture(uForm,uv);float flesh=smoothstep(.75,.82,f.a)*smoothstep(.96,.90,f.a),body=mix(f.a,1.,flesh),pen=max(uPitch*.17,1.),fold=0.,halo=0.;vec2 one=pen/uSize;
  for(int i=0;i<8;i++){float a=float(i)*TAU/8.;vec2 d=vec2(cos(a),sin(a));vec4 g=texture(uForm,uv+d*one);
    fold=max(fold,g.a*(smoothstep(.17,.40,distance(g.xy,f.xy))*.9+smoothstep(.028,.070,abs(g.z-f.z))));halo=max(halo,texture(uForm,uv+d*one*3.1).a);}
  fold=clamp(fold,0.,1.)*body;halo=smoothstep(.0,.85,halo)*(1.-body);
  if(flesh>0.){float deep=0.;for(int i=0;i<4;i++){float a=float(i)*TAU/8.;vec2 d=vec2(cos(a),sin(a))*one;vec4 g=texture(uForm,uv+d),l=texture(uForm,uv-d);deep=max(deep,smoothstep(.030,.070,abs(g.z+l.z-2.*f.z))*step(.7,min(g.a,l.a)));}fold=mix(fold,max(deep,fold*.30),flesh);}
  /* Painted first, then inked. The paint keeps its colour in the dark: only the pen is black. */
  float M=max(c.r,max(c.g,c.b)),g0=dot(c,vec3(.32,.5,.18));vec3 paint=max(mix(vec3(g0),c,1.16),0.);
  float steps=mix(6.,9.,body),q0=M*steps,q1=(floor(q0)+smoothstep(.25,.75,fract(q0)))/steps;paint*=mix(1.,q1/(M+.001),.55);
  float paper=N(px/uPitch*.021).a*.6+N(px/uPitch*.0061+.3).g*.4;paint*=mix(.88+.24*paper,.97+.06*paper,flesh);paint=mix(paint,paint*paint*(3.-2.*paint),.45);
  float k=pow(clamp((L-.015)/mix(.30,.26,body),0.,1.),.8),pitch=uPitch*mix(.86,.50,step(.5,body));
  float v=hatch(px,k,pitch,mix(.9,1.15,step(.5,body)),uBoil);
  float cross_=hatch(px+31.,clamp(k*1.5,0.,1.),pitch*1.02,-.55,uBoil+3.);v=mix(v,min(v,cross_),smoothstep(.40,.05,k)*.7);
  float pen_=(1.-v)*mix(.52,.62,body)*(1.-.75*uFocus*(1.-body));pen_*=mix(1.,.62*smoothstep(.62,.22,k),flesh);
  pen_=max(pen_,fold*(1.-.35*smoothstep(.8,1.,L)));pen_=max(pen_,halo*.94);
  vec3 o=mix(paint,INK,pen_);
  if(uVoid>0.){float g=dot(o,vec3(.333));vec3 z=mix(PALE,INK,smoothstep(.25,.6,g));vec3 y=mix(INK,PALE,smoothstep(.3,.6,g));o=mix(o,uVoid>1.?z:y,min(uVoid,1.)*step(o.r-o.b,.35));}
  if(uHurt>0.){float e=length((vUv-.5)*vec2(1.7,1.55));float n=N(vUv*vec2(uAspect,1.)*.9+uBoil*.17).g;float s=smoothstep(.03,0.,1.25-uHurt*.62-e+n*.42);o=mix(o,RED*(.35+.65*hatch(px,.55,uPitch,.9,uBoil)),s);}
  if(uImpact>.5){float s=step(uImpact>2.5?.30:.36,L);
    if(uImpact<1.5)o=mix(BONE,INK,s);else if(uImpact<2.5)o=mix(RED,INK,s);else o=mix(INK,BONE,s);}
  if(uShatter.z>0.)o=mix(mix(o,INK,gone),BONE,crack*(1.-gone));
  if(uWipe>0.){float n=N(vUv*vec2(uAspect,1.)*.55).r*.6+N(vUv*vec2(uAspect,1.)*1.7).b*.25;float d=mix(vUv.y,1.-vUv.y,uWipeWay)*.85+n*.5;float e=d-uWipe*1.6+.02;o=mix(INK,o,smoothstep(0.,.012,e));}
  float bar=step(vUv.y,uBars)+step(1.-uBars,vUv.y);o=mix(o,INK,min(bar,1.));
  o*=uFade;o+=(fract(sin(dot(px,vec2(12.98,78.23))+uBoil)*43758.5)-.5)*.022;
  color=vec4(o,1.);
}`,
};

/** Close-up on a gaze, in a slanted band across the screen: the cut-in of a decisive blow. */
export const GAZE = {
  vertex: FULL,
  fragment: `${LIGHT}${HATCH}
in vec2 vUv;out vec4 color;
uniform vec2 uSize;uniform float uAspect,uTime,uBoil,uPitch,uOpen,uBand,uSlide,uEyeHue,uPossessed,uSkin,uBrow,uTilt,uPupil,uScar,uAge,uLift;uniform vec3 uFlesh,uFill;
float line(float d,float w){return smoothstep(w,w*.35,abs(d));}
/* One eye. s: 1 for the eye on the right of the screen. Returns light, then how much it glows. */
vec3 eye(vec2 p,float s,float own){
  vec2 q=vec2(p.x*s,p.y);q.y-=q.x*.16;float ax=q.x;
  float wide=uOpen*(1.+.45*own);float lidUp=.27*wide*pow(max(1.-pow(abs(ax*.98+.10),2.3),0.),.75),lidLow=-.17*wide*pow(max(1.-pow(abs(ax*.95-.08),2.),0.),.8);
  float in_=smoothstep(0.,.012,lidUp-q.y)*smoothstep(0.,.012,q.y-lidLow)*step(abs(ax),1.02);
  vec2 i=q-vec2(-.02,.045);float r=length(i),R=.245-.03*own,a=atan(i.y,i.x)/TAU;
  float fib=N(vec2(a*3.,r*.8+.2)).b,ir=smoothstep(R,R-.012,r)*(.28+.75*pow(fib,1.4)+.5*smoothstep(.0,.2,-i.y));
  float slit=own>.5?length(i*vec2(3.6,.62)):r;ir*=smoothstep(uPupil,uPupil+.012,slit);ir*=1.-.8*smoothstep(R*.80,R,r);
  float hi=smoothstep(.052,.040,length((i-vec2(-.085,.095))*vec2(1.,.8)))+.6*smoothstep(.026,.016,length(i-vec2(.09,-.09)));
  float white=(.80-.55*smoothstep(.15,1.,abs(ax)))*smoothstep(-.02,.16,lidUp-q.y)*(1.-smoothstep(R,R-.012,r));
  if(own>.5)white*=.04;
  float light=(white+ir*(own>.5?1.9:.85)+hi)*in_;
  return vec3(light,own*ir*in_,in_);
}
void main(){
  vec2 p=(vUv-.5)*vec2(uAspect,1.);float z=max(uAspect*1.06,.52);float mid=(p.y-uLift-p.x*uTilt)/(uBand*min(1.,.5+z*.75));float e=abs(mid)+(N(vec2(p.x*.5+uBoil*.3,.3)).b-.5)*.07;
  float inside=smoothstep(1.,.985,e),border=smoothstep(1.10,1.085,e);if(border<=0.){color=vec4(0.);return;}
  vec2 q=vec2(p.x-uSlide,p.y-uLift-p.x*uTilt)/z*2.95;
  vec2 l=q-vec2(-.92,0.),r=q-vec2(.92,0.);
  vec3 a=eye(l/.74,-1.,0.),b=eye(r/.74,1.,uPossessed);
  float side=smoothstep(-.35,.75,q.x+.25*q.y),n=N(q*.13+.4).g;
  /* Face: the nose ridge, the sockets, the cheeks, then a hard shadow on one side. */
  float nose=exp(-pow((q.x+.05-.05*q.y)/.10,2.))*smoothstep(.55,-.7,q.y)*.75;
  float sock=exp(-pow(length((l-vec2(.10,.08))*vec2(.95,1.9)),2.)*1.7)+exp(-pow(length((r-vec2(-.10,.08))*vec2(.95,1.9)),2.)*1.7);
  float skin=uSkin*(1.05-.85*side)+nose*(1.-.35*side)-sock*.42+.16*smoothstep(-.3,-.8,q.y)*(1.-side)+(n-.5)*.10;
  skin-=uAge*.35*(line(fract((q.y+.1*sin(q.x*3.)-abs(abs(q.x)-.92)*.35)*6.)-.5,.10)*smoothstep(.55,.9,abs(abs(q.x)-.92)+.2)*step(q.y,.1));
  float L=max(skin,0.);
  /* Lids and lashes, thick on top as in a drawn close-up. */
  for(int k=0;k<2;k++){vec2 g=k==0?vec2(-l.x,l.y)/.74:r/.74;g.y-=g.x*.16;float w=pow(max(1.-pow(abs(g.x*.98+.10),2.3),0.),.75);
    float wide=uOpen*(1.+.45*uPossessed*float(k));float up=.27*wide*w,lo=-.17*wide*pow(max(1.-pow(abs(g.x*.95-.08),2.),0.),.8);float th=.030+.055*smoothstep(-.9,.9,g.x);
    float lash=smoothstep(0.,.02,g.y-up+.012)*smoothstep(th+.012,th,g.y-up)*step(abs(g.x),1.08);
    float spike=step(.45,g.x)*smoothstep(.05,0.,abs(fract(g.x*9.)-.5)-.28+(g.y-up)*1.9)*step(up,g.y)*step(g.y,up+.19)*step(g.x,1.12);
    float fold=line(g.y-up*1.28-.085,.016)*step(abs(g.x),.86);float under=line(g.y-lo+.012,.014)*smoothstep(-.6,.5,g.x)*step(abs(g.x),.98);float bag=line(g.y-lo*1.5+.13,.014)*step(abs(g.x-.05),.55)*(.6+uAge);
    L*=1.-max(max(lash,spike),max(max(fold,under)*.9,bag*.7));
    float by=.47+uBrow*(-.20*(1.-smoothstep(-1.,.9,g.x))+.08*g.x)-.10*pow(max(g.x-.1,0.),2.);float bw=(.085+.035*N(vec2(g.x*.9,.7)).a)*smoothstep(-1.12,-.75,g.x)*smoothstep(1.35,.55,g.x);
    float brow=smoothstep(bw,bw-.02,abs(g.y-by))*step(.22,N(vec2(g.x*.35-g.y*.3,g.y*.6)).a+.35*smoothstep(bw,0.,abs(g.y-by)));L*=1.-brow;}
  L=L*(1.-max(a.z,b.z))+a.x*(1.-.25*side)+b.x*(1.-.25*side*(1.-uPossessed));
  if(uScar>0.){float s=q.x-.92-.18*sin(q.y*4.)+.05*N(vec2(q.y*.9,.2)).b;float k=smoothstep(.045,.0,abs(s))*step(.18,abs(q.y+.02))*step(abs(q.y),.75);L=mix(L,.95,k*uScar);}
  float ve=0.;
  if(uPossessed>0.){float d=length((r-vec2(0.,0.))*vec2(.9,1.3));ve=smoothstep(.93,.985,ridge(q*.13+.2))*smoothstep(1.05,.45,d)*(1.-b.z)*uPossessed;L=max(L*(1.-.6*smoothstep(1.3,.5,d)*(1.-b.z)*uPossessed),ve);}
  float k=pow(clamp((L-.06)/.70,0.,1.),.9),v=hatch(vUv*uSize,k,uPitch,.9,uBoil);
  float x=hatch(vUv*uSize+31.,clamp(k*1.25,0.,1.),uPitch,-.55,uBoil+3.);v=mix(v,min(v,x),smoothstep(.55,.15,k)*.7);
  vec3 hueC=uEyeHue<.5?RED:uEyeHue<1.5?PALE:BONE;float glow=max(clamp(b.y*1.5,0.,1.),ve);
  /* The skin keeps its colour, cold on the side of the shadow. The whites of the eyes stay bone. */
  float ball=max(a.z,b.z),tone=.42+.40*smoothstep(.16,.30,L)+.36*smoothstep(.44,.56,L);vec3 flesh=mix(uFlesh*(uFill*.9+.22),uFlesh*1.12,smoothstep(.22,.42,L))*tone*.92*(.9+.2*n);
  vec3 o=mix(flesh,BONE,ball);o=mix(o,hueC*1.15,glow);o=mix(o,INK,(1.-v)*mix(smoothstep(.26,.05,L),1.,ball));
  o=mix(uEyeHue<.5?RED:BONE,o,inside);color=vec4(o*border,border);
}`,
};
