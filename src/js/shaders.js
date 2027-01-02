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
/* The pen of the engraver. grain: the turn of this point, the darkest laid first; dark: how much shadow there is. Close by
   it gives strokes that widen as the light goes. Far away the grain is even, and a shadow is a solid black. */
float engrave(float grain,float dark){float w=clamp(fwidth(grain)*.75,.05,.30);return smoothstep(-w,w,dark*1.12-.06-grain);}
/* The same pen on a row of straight strokes. a: across them, one unit for each. */
float rows(float a,float dark){float w=clamp(fwidth(a)*1.5,.06,.5);return smoothstep(-w,w,dark*1.12-.06-abs(fract(a)*2.-1.));}
`;

/** Bodies: a matter computed in Blender, lit by the star, by the sky of the place and by every explosion. */
export const MESH = {
  attributes: ["aAt", "aShade", "aNormal", "aSkin"],
  vertex: `
in vec3 aAt;in vec2 aShade;in vec4 aNormal;in vec2 aSkin;
uniform mat4 uView,uModel;uniform float uScale,uTime,uWave,uCoil;uniform vec3 uJoint,uBend;
out vec3 vAt,vWorld,vNormal,vRaw;out vec2 vShade,vSkin,vTurn;out float vKind;
void main(){
  vAt=aAt*uScale;vec3 p=vAt,own=aNormal.xyz;vTurn=vec2(1.,0.);
  /* A limb turns around its hinge. What says how much is written where its normal would be: see joints.js. */
  if(uJoint.z>0.){own.xy=vec2(0.);vec2 o=vec2(aNormal.x<0.?-uJoint.x:uJoint.x,uJoint.y);float a=aNormal.x*(uBend.x*sin(uBend.y+aNormal.y*6.2832)+uBend.z);
    vTurn=vec2(cos(a),sin(a));p.xy=o+mat2(vTurn.x,vTurn.y,-vTurn.y,vTurn.x)*(p.xy-o);}
  p.x+=uWave*sin(uTime*3.+p.y*2.)*p.y*p.y*.05;
  /* Above zero the body gathers: shorter, wider, head and tail toward the eye. Below zero it springs. */
  p*=vec3(1.+.20*uCoil,1.-.26*uCoil,1.+.20*uCoil);p.z+=uCoil*.20*p.y*p.y;
  vec4 w=uModel*vec4(p,1.);vWorld=w.xyz;vRaw=own;vNormal=mat3(uModel)*own;vShade=aShade;vKind=aNormal.w;vSkin=aSkin;gl_Position=uView*w;
}`,
  fragment: `${LIGHT}
in vec3 vAt,vWorld,vNormal,vRaw;in vec2 vShade,vSkin,vTurn;in float vKind;
uniform sampler2DArray uSkins,uMatters,uHides,uReliefs;uniform mat4 uModel;
uniform vec3 uCloth,uLacquer,uEye,uTint,uStain,uSky,uTop,uLow,uCloud,uKeyWay,uKeyLight,uFillWay,uFillLight,uRim,uGlow;
uniform vec4 uLamp[4];uniform vec3 uLampLight[4];
uniform vec4 uCut;uniform float uFlash,uStone,uBurn,uGhost,uSeed,uBump,uWear,uMatter,uSkin,uHide,uBleach,uFog,uLite;
layout(location=0) out vec4 color;layout(location=1) out vec4 form;
/* How much each matter gives back: bone, porcelain, copper, rust, metal, cloth, glass, concrete. */
const float GLOSS[8]=float[](.30,.90,.62,.16,.85,.04,1.,.45);
void main(){
  vec3 n=normalize(vNormal),q=vAt*.42+uSeed,base;float gloss,ao,edge=1.,rough,ridge_=0.,grain=1.,glare=0.;
  if(!gl_FrontFacing&&uCut.w<90.)n=-n;
  if(uCut.w<90.||uBurn>0.||uWear>.6){
    vec4 g=N(q.xy+q.z*.7);
    if(uCut.w<90.){float c=dot(vAt.xy,uCut.xy)-uCut.z+(g.a-.5)*.10;if(c*uCut.w<0.)discard;edge=smoothstep(0.,.10,abs(c));}
    /* Burnt away when it dies, chipped when it is nearly beaten. */
    float lost=max(uBurn,uWear>.6?.33+(uWear-.6)*.42:0.);
    if(lost>0.){float b=g.r*.75+g.b*.25-lost*1.25+.12;if(b<0.)discard;edge=min(edge,smoothstep(0.,.10,b));}
  }
  if(uSkin>=0.){
    base=texture(uSkins,vec3(vSkin,uSkin)).rgb;base*=base*uTint;vec4 k=texture(uSkins,vec3(vSkin,uSkin+4.));grain=k.a;
    vec2 e=k.rg*2.-1.;n=normalize(mat3(uModel)*vec3(e,sqrt(max(1.-dot(e,e),0.))*(vRaw.z<0.?-1.:1.)));ao=k.b;gloss=vKind;rough=base.g;ridge_=smoothstep(.22,.75,length(e));
  }else if(uHide>=0.){
    /* An enemy: colour, relief and light engraved in Blender from a mesh a hundred times finer. */
    base=texture(uHides,vec3(vSkin,uHide)).rgb;base*=base;base=mix(base,vec3(dot(base,vec3(.32,.5,.18))),uBleach)*uTint;vec4 k=texture(uReliefs,vec3(vSkin,uHide));grain=k.a;
    vec2 e=mat2(vTurn.x,vTurn.y,-vTurn.y,vTurn.x)*(k.rg*2.-1.);n=normalize(mat3(uModel)*vec3(e,sqrt(max(1.-dot(e,e),0.))*(vRaw.z<0.?-1.:1.)));ao=k.b;gloss=vKind;rough=dot(base,vec3(.4));
  }else{
    float layer=vKind>.5?6.:vKind<-.5?5.:uMatter;
    vec3 w=abs(vRaw);w*=w*w;w/=w.x+w.y+w.z;
    vec3 t=texture(uMatters,vec3(q.yz*1.6,layer)).rgb*w.x+texture(uMatters,vec3(q.zx*1.6,layer)).rgb*w.y+texture(uMatters,vec3(q.xy*1.6,layer)).rgb*w.z;
    vec3 dx=dFdx(vWorld),dy=dFdy(vWorld),r1=cross(dy,n),r2=cross(n,dx);float h=t.g*.10*uBump,det=dot(dx,r1);
    n=normalize(abs(det)*n-sign(det)*(dFdx(h)*r1+dFdy(h)*r2)+1e-6);
    vec3 own=vKind>.5?uLacquer:vKind<-.5?uCloth:uTint;
    /* Two states on each body: the bare matter, and what time laid on it, thicker in the hollows. */
    ao=vShade.x*vShade.x;base=mix(own,uStain,clamp(t.b*1.1+(1.-vShade.x)*.35-.10,0.,1.)*(vKind>.5?.25:.9))*(.30+1.05*t.r);
    gloss=GLOSS[int(layer+.5)]*(1.-.7*t.b);rough=t.r;grain=clamp((N(vec2(q.y*2.1+q.z,q.x*.16+q.z*.1)).a-.5)*1.9+.5,0.,1.);
  }
  vec3 v=normalize(uEye-vWorld),mirror=reflect(-v,n);
  float facing=max(dot(n,v),0.),rim=pow(1.-facing,3.),fine_=step(0.,max(uSkin,uHide)),raw=dot(n,uKeyWay);
  vec3 l=mix(uKeyLight*pow(max(raw,0.),1.5)*1.15,mix(uKeyLight,vec3(dot(uKeyLight,vec3(.33))),.35)*pow(clamp(raw*.80+.20,0.,1.),1.6)*1.9,fine_)+uFillLight*max(dot(n,uFillWay),0.),hot=vec3(0.);
  float sharp=mix(9.,80.,gloss);
  for(int i=0;i<4;i++){if(uLamp[i].w<=0.)continue;vec3 d=uLamp[i].xyz-vWorld;float k=dot(d,d);vec3 to=normalize(d),lamp=uLampLight[i]*uLamp[i].w/(1.+k*.35);l+=lamp*max(dot(n,to)*.8+.2,0.);glare+=max(lamp.r,max(lamp.g,lamp.b))*max(dot(n,to),0.);hot+=lamp*pow(max(dot(mirror,to),0.),sharp)*gloss;}
  l+=uSky*(.30+.35*n.y);
  /* The ships keep a cold light of their own: black glass would drown in the colour of the place. */
  if(uSkin>=0.){l=mix(l,dot(l,vec3(.33))*vec3(.95,1.10,1.25),.42)*1.25;
    /* A strong lamp never bleaches the paint of a hull. */
    l/=1.+.42*max(dot(l,vec3(.33))-.55,0.);hot=mix(hot,dot(hot,vec3(.33))*vec3(.85,1.12,1.38),.75)*1.25;}
  /* So do the bodies, a little: a bronze stays a bronze and a bone a bone, whatever the lamp of the street. */
  if(uHide>=0.){l=mix(l,dot(l,vec3(.33))*vec3(1.08,1.02,.96),.42)*mix(.42,1.22,smoothstep(-.35,.65,raw));ao*=mix(ao,1.,.35);}
  hot+=uKeyLight*pow(max(dot(mirror,uKeyWay),0.),sharp)*(.15+2.6*gloss*gloss)+fine_*uKeyLight*pow(max(dot(mirror,uKeyWay),0.),14.)*gloss*.35;
  /* The sky of the place, seen in whatever shines: dark above, glowing at the horizon, banks of clouds between. */
  if(uLite<.5){float up=mirror.y*.75+mirror.z*.35+(rough-.5)*.25;vec3 sky=mix(uLow*1.1,uTop*1.6,smoothstep(-.35,.75,up))+uCloud*1.2*smoothstep(.50,.62,N(mirror.xy*.42+vAt.xy*.05+uSeed*.1).r);
    if(uSkin>=0.)sky=mix(sky,dot(sky,vec3(.33))*vec3(.55,.95,1.45),.85)*.8;
    /* Two long lamps, one on each side: what makes black glass read as glass. */
    float strip=smoothstep(.10,.02,abs(mirror.x+.34+.16*mirror.y))*.9+smoothstep(.05,.01,abs(mirror.x-.42+.10*mirror.y))*.55;
    hot+=sky*gloss*(.05+.95*pow(1.-facing,2.2)+.10*gloss)+(uKeyLight*.85+uRim*.5)*strip*gloss*gloss*(.45+.55*rough)*(uSkin>=0.?vec3(.9,1.5,2.2):vec3(1.));}
  else hot+=uSky*gloss*(.2+rim);
  vec3 c=base*(l*(.25+.75*ao)*1.75+uSky*.45*(.3+.7*ao)+.05)+hot*(.25+.75*ao)*mix(vec3(1.),base*2.2+.25,.35)+uRim*mix(smoothstep(.10,.40,rim),rim*.9,fine_)*(.35+.65*ao)*(uSkin>=0.?1.5:1.);
  /* Then the pen: it takes the side turned away from the light and the folds, and leaves the border lit from behind. */
  float dark=clamp(1.-smoothstep(-.50,.62,raw)*(.25+.75*ao)-glare*.5,0.,1.);
  c=mix(c*(uSkin>=0.?1.55:1.24),vec3(.012,.011,.016)+uRim*rim*.9,engrave(grain,dark)*.95);
  c+=uGlow*vShade.y*(uSkin>=0.?3.4:2.2)+(uRim*.55+uKeyLight*.12)*ridge_*(.3+.7*ao)*(1.-.72*fine_);
  if(uWear>0.||uStone>0.){
    float rift=ridge(q.xy*1.3+q.z);
    /* Wounds: black cracks that widen as life goes, with the fire of the body at the bottom of them, and soot around. */
    if(uWear>0.){float deep=smoothstep(1.-.20*uWear,1.-.09*uWear,rift);c*=1.-.45*uWear*smoothstep(.55,.95,rift);c=mix(c,vec3(.012,.008,.010),deep*.92)+uGlow*smoothstep(1.-.10*uWear,1.-.02*uWear,rift)*(.35+.75*uWear);}
    if(uStone>0.){float s=smoothstep(uStone*1.5-.35,uStone*1.5-.45,rough*.6+(vAt.y*.18+.3));float cr=smoothstep(.93,.985,ridge(q.xy*2.2+q.z));vec3 st=vec3(.42,.45,.48)*(.15+dot(l,vec3(.33))*ao*.9)*(1.-cr*.9)+cold(cr*.5*uStone);c=mix(c,st,s);}
  }
  c+=(uCut.w<90.?bone(1.6):uGlow*1.4+bone(.4))*(1.-edge);
  c=mix(c,vec3(1.6,1.5,1.35)*(.35+.65*ao),uFlash);
  c=mix(c,uLow*.55,uFog);
  color=vec4(c*uGhost,uGhost);
  /* Shape kept apart for the pen: direction of the surface, distance, presence. */
  vec3 s=normalize(vNormal);form=vec4(s.xy*.5+.5,clamp(vWorld.z*.16+.5,0.,1.),(1.-step(.01,uFog))*mix(1.,.86,fine_));
}`,
};

/** The star and its eye, reused by the sky, the boss and the strike of the Medusa. */
const STAR = `
/* Relief of the crust: height, then two stains to break its colour. */
vec4 crust(vec2 m){vec4 a=N(m*.9),b=N(m*2.6+.2);float cell_=ridge(m*1.15+.4);return vec4(clamp(a.r*.45+b.g*.22+(1.-pow(cell_,3.))*.42,0.,1.),b.r,a.g,0.);}
vec4 star(vec2 p,float seed,float time,float reach,float hot,float open,vec2 look,float pupil,float tint){
  float r=length(p)+1e-5,a=atan(p.y,p.x)/TAU;
  float w=N(vec2(a+seed,r*.06)).r-.5,tt=a+.05*w*clamp(r-1.,0.,3.)+.018*log(r);
  float len=(.10+1.15*pow(N(vec2(tt+seed,.2+time*.012)).r,2.4))*reach;
  float f=N(vec2(tt*3.+seed,log(r)*.30-time*.055)).b,f2=N(vec2(tt*6.,log(r)*.12-time*.03+seed)).a;
  float fil=pow(clamp(1.-abs(f*2.-1.)*1.7,0.,1.),2.)*.95+max(f2-.5,0.)*1.5,d=max(r-1.,0.);
  float cor=(exp(-d/len)*(.10+1.6*fil)+1.5*exp(-d/.022)+.22*exp(-d/.35))*smoothstep(.985,1.004,r)*hot;
  vec3 c=hue(tint,cor*1.35);
  float inside=1.-smoothstep(.975,.99,r);
  if(r<1.){
    /* A ball of cooled crust that turns: real relief, light that goes round it, embers in the joints. */
    float z=sqrt(max(1.-r*r,0.));vec3 b=vec3(p,z);vec2 m=vec2(atan(b.x,b.z)/TAU*2.+time*.008+seed,asin(clamp(p.y,-1.,1.))*.32);
    vec3 rock=vec3(.085,.075,.080)+hue(tint,.035);vec4 q=crust(m),qx=crust(m+vec2(.010,0.)),qy=crust(m+vec2(0.,.010));float wax=.35,own=0.;
    #ifdef CRUST
    if(uCrusted>.5){vec3 k=texture(uMatters,vec3(m,uCrust)).rgb;float kx=texture(uMatters,vec3(m+vec2(.010,0.),uCrust)).g,ky=texture(uMatters,vec3(m+vec2(0.,.010),uCrust)).g;
      q.x=q.x*.35+k.g*.65;qx.x=qx.x*.35+kx*.65;qy.x=qy.x*.35+ky*.65;rock=uSkinTone*(.30+.95*k.r);wax=.25+.5*k.r;own=k.b;}
    #endif
    vec3 nb=normalize(b+(vec3(1.,0.,-b.x)*(q.x-qx.x)+vec3(0.,1.,-b.y)*(q.x-qy.x))*3.4),way=normalize(vec3(-.50,.62,.60));
    float raw=dot(nb,way),lit=pow(clamp((raw+.22)/1.22,0.,1.),1.6),hole=smoothstep(.18,.55,q.x),edge_=pow(1.-z,2.2);
    vec3 skin=rock*(.10+2.3*lit)*(.30+.70*hole)*(.8+.4*q.y);
    skin+=vec3(.9,.86,.80)*pow(max(dot(nb,normalize(way+vec3(0.,0.,1.))),0.),26.)*wax*.55*hole;
    /* The pen goes round the ball, and every hollow of the crust bends it. */
    skin*=mix(1.9,.03,rows(b.y*8.+b.x*b.z*1.1+q.x*1.3,clamp(1.02-lit*1.35*(.35+.65*hole),0.,.94)));
    /* The corona lights the ball from behind, all the way round. */
    skin+=hue(tint,(.10+1.15*max(dot(nb.xy,p),0.))*edge_*(.35+.65*hole)*min(hot,1.3));
    float joint=smoothstep(.40,.14,q.x)*(.45+.9*q.z)+own*.22+pow(smoothstep(.84,1.,ridge(p*.23+seed)),2.)*.9;
    skin+=hue(tint,joint*(.40+.75*edge_)*hot);c+=skin*inside;
  }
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
    float fib2=N(vec2(ta*9.,ri*.35+seed)).a,deep_=smoothstep(R,pupil,ri);
    vec3 iris=mix(bone(1.),hue(tint,1.)*1.15+.10,.50)*ir*(.62+.75*fib2)*(.75+.5*deep_);
    vec3 white=mix(vec3(.80,.76,.72),vec3(.62,.20,.16),vein*.75+.35*smoothstep(.45,1.,ax))*scl*3.1*sqrt(max(1.-dot(e,e)*.75,0.));
    vec3 eye=(iris*.60+white*.62)*shade*shade+vec3(1.2)*smoothstep(.075,.055,length((i-vec2(-.13,.13))*vec2(1.,.8)))*shade+vec3(.35)*smoothstep(.045,.02,length(i-vec2(.15,-.12)))
      +vec3(.55,.5,.5)*smoothstep(.030,.008,abs(e.y-low-.022))*step(ax,.85)*.5;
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
  vec3 mid=mix(uLow,uTop,.50)+uCloud*.16;vec3 c=mix(uLow,mid,smoothstep(-.05,.34,wash));c=mix(c,uTop,smoothstep(.26,.92,wash));float clear=1.;
  vec2 q=p*9.+vec2(uDrift*3.,uTime*.05);vec2 id=floor(q);vec4 h=N(id*.0713+.5/256.);
  float tw=pow(max(h.a-.62,0.)*2.6,3.);c+=vec3(.75,.88,1.)*tw*1.1*(1.-uDay)*smoothstep(.10,.6,up)*exp(-dot(fract(q)-h.rg*.6-.2,fract(q)-h.rg*.6-.2)*90.);
  if(uStar.w>0.){vec2 s=(p-uStar.xy)/uStar.z;if(length(s)<7.){vec4 k=star(s,.37,uTime,uReach,uHot,uOpen,uLook,uPupil,uTint);
    c=c*(1.-k.a)*mix(1.,exp(-max(0.,1.1-length(s))),1.-uDay)+k.rgb*uStar.w*mix(1.,.55,uDay*(1.-k.a));c+=hue(uTint,.20*exp(-length(s)*.75))*uStar.w;clear=1.-k.a*.75*min(uStar.w,1.);}}
  /* Clouds: flat bellies in shadow, tops that catch the light, and a torn edge. */
  vec2 m=vec2(p.x*.030+uDrift*.05,(p.y-uHorizon)*.085)+vec2(uTime*.0016,uTime*.0022);
  float n=bank(m),above=bank(m+vec2(-.008,.022)),cover=mix(.60,.44,clamp(uHaze*1.5,0.,1.))+.10*smoothstep(.1,1.2,up);
  float puff=smoothstep(cover-.05,cover+.20,n)*clear*mix(.45,1.,smoothstep(1.4,.1,up)),lit=smoothstep(.0,.10,n-above+.02);
  vec3 body=mix(mix(uTop,uLow,.42)*.92,uCloud,lit*(.35+.65*smoothstep(1.1,.0,up)));body+=uCloud*.22*smoothstep(cover+.10,cover+.0,n);
  c=mix(c,body,puff*.80);
  /* The pen in the sky: strokes that follow the clouds, and close in circles around the star. */
  float round_=uStar.w>0.?exp(-max(length((p-uStar.xy)/uStar.z)-1.,0.)*.55)*min(uStar.w,1.):0.;
  float along=mix(p.y*24.,length(p-uStar.xy)*24.,round_)+n*19.,night=clamp(mix(.52,.86-.72*lit,puff)+.08*smoothstep(.2,1.1,up)-.25*round_,0.,1.);
  c*=mix(1.,mix(1.26,.46,rows(along,night)),clear*(.35+.65*smoothstep(-.02,.30,up))*(1.-.45*uDay));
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
  fragment: `${LIGHT}
#define CRUST
uniform sampler2DArray uMatters;uniform float uCrust,uCrusted;uniform vec3 uSkinTone;${STAR}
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

/** Emptied city seen from above, drowned in burning haze. Its walls were photographed in Blender: see towers.js. */
export const CITY = {
  attributes: ["aAt", "aMore", "aMatter", "aPlace", "aSize"],
  vertex: `
in vec3 aAt,aMore;in float aMatter;in vec4 aPlace,aSize;uniform mat4 uView;uniform float uRise,uMirror;
out vec3 vWorld,vLocal;out float vDepth;flat out vec4 vSeed;flat out float vBlown,vMatter,vWall;
void main(){
  float s=fract(aPlace.w);bool turned=fract(s*9.7)>.5;
  /* The same building, turned or seen in a mirror, is another building. */
  vec3 p=aAt*(turned?aSize.zyx:aSize.xyz)+aMore;if(turned)p=p.zyx;if(fract(s*5.3)>.5)p.x=-p.x;
  vec3 w=vec3(aPlace.x,0.,aPlace.z)+p;w.y+=uRise*(4.+18.*fract(s*7.7))*(1.+.4*sin(s*40.));
  /* The same tower upside down, under the water: its reflection. */
  if(uMirror>.5)w.y=.70-w.y;
  vWorld=w;vLocal=p;vBlown=floor(aPlace.w)/8.;vMatter=aMatter;vWall=aSize.w;vSeed=vec4(s,aSize.xyz);gl_Position=uView*vec4(w,1.);vDepth=gl_Position.w;
}`,
  fragment: `${LIGHT}
in vec3 vWorld,vLocal;in float vDepth;flat in vec4 vSeed;flat in float vBlown,vMatter,vWall;out vec4 color;uniform sampler2DArray uWalls;uniform float uLite;
uniform float uTime,uHaze,uTint,uFar,uHot,uDay,uMirror;uniform vec2 uScars;uniform vec4 uBand;uniform vec3 uFlash,uTop,uLow,uCloud,uWall,uLamp,uNeon,uKey,uFill;
/* What burns in the sky lights what is under it: place in the picture, reach, strength. See gleams in director.js. */
uniform vec4 uGleam[4],uZones[8];uniform vec3 uGleamLight[4];uniform vec2 uPicture;
/* Size of each picture in the world: four windows across, four floors. */
const vec2 TILE[6]=vec2[6](vec2(3.17,2.8),vec2(2.1,2.8),vec2(2.43,2.8),vec2(2.99,2.99),vec2(2.8,3.5),vec2(2.8,2.8));
void main(){
  vec3 n=normalize(cross(dFdx(vWorld),dFdy(vWorld)));float s=vSeed.x,wallX=abs(n.x),roof=smoothstep(.6,.8,abs(n.y)),up=abs(vWorld.y-.35);
  /* A roof that a star has crushed when she fell: the top is missing, and its edge still glows like a healed wound. */
  float torn=step(fract(s*91.3),uScars.y),edge_=vSeed.z*(.74+.13*fract(s*29.))+(N(vLocal.xz*.045+s*3.).r-.5)*9.-vLocal.y;
  if(torn>.5&&edge_<0.)discard;
  float k1=fract(s*13.7),k2=fract(s*37.1),k3=fract(s*71.9),face=step(vMatter,.5),metal=step(.5,vMatter)*step(vMatter,1.5),lamp=step(2.5,vMatter);
  vec2 q=roof>.5?vLocal.xz+s*17.:vec2(wallX>abs(n.z)?vLocal.z:vLocal.x,vLocal.y);
  /* The swell bends what the water shows, more and more with the height. */
  if(uMirror>.5)q.x+=(N(vec2(vWorld.x*.05,vLocal.y*.16-uTime*.05)).r-.5)*min(up*.5,2.2);
  int wall=roof>.5||face<.5?5:int(vWall+.5);
  vec2 uv=q/TILE[wall]*(face>.5?1.:.37);vec3 t=texture(uWalls,vec3(uv.x,1.-uv.y,float(wall))).rgb;
  /* On a wall the pen draws frames and ledges first, wherever the picture is darker than its surroundings. */
  float grain=.5+(t.r-textureLod(uWalls,vec3(uv.x,1.-uv.y,float(wall)),4.).r)*3.2;
  /* Ledges, slabs and pipes have no picture: a plain matter, stained by the rain. */
  if(face<.5||roof>.5){float g=N(q*.09+s).g;t=vec3(mix(.27,.47,g)-.05*metal,.42,0.);grain=.35+.6*g;}
  float tone=pow(t.r,1.67),sun=t.g*2.*face+1.-face,glass=smoothstep(.62,.85,t.b)*face,cloth_=smoothstep(.30,.46,t.b)*(1.-glass)*face;
  /* Each tower has its own paint, darker where the rain ran. */
  vec3 paint=uWall*(.72+.65*k2);paint=mix(paint,uWall.gbr*1.05,.34*step(.68,k3));paint=mix(paint,uWall*uLamp*1.15,.50*step(.80,k1));paint=mix(paint,vec3(dot(paint,vec3(.33))),.30*roof);
  float run=uLite>.5?.4:N(vec2(q.x*.31+s*3.,q.y*.03+s)).a,wet=smoothstep(.40,.66,run)*(1.-roof);
  paint*=1.-.32*wet;paint=mix(paint,vec3(.42,.17,.07)*(.3+dot(uKey,vec3(.25))),metal*.45+.25*step(.45,k2)*smoothstep(.62,.75,run)*face);
  vec2 cell=fract(uv*4.),id=floor(uv*4.);vec4 r=N((id+s*91.)*.0831+.5/256.);
  /* What people hung at their windows still has its colours. */
  paint=mix(paint,mix(uLamp,uNeon,step(.55,r.b))*(.25+.55*r.g)+uWall*.3,cloth_*.72);
  /* Light: one side takes the sky, the other the street. */
  float day=roof*.95+(1.-roof)*mix(.42,.95,smoothstep(.4,.6,wallX)*step(0.,n.x)+.5*step(.5,abs(n.z)));
  vec3 light=uKey*day*day*(.34+1.25*sun)+uFill*.50*(1.-.6*day)+uLow*.20;
  /* Higher, more sky. At the foot, a wet and dark band where the sea comes and goes. */
  light*=mix(.70,1.18,smoothstep(0.,16.,up));float tide_=smoothstep(1.5,.15,up+.5*N(vec2(q.x*.12+s,.3)).r);
  vec3 c=paint*tone*2.5*light*(1.-.72*tide_);
  /* Then it falls with the rain, and closes the side that the light leaves. */
  grain=clamp(grain+(N(vec2(q.x*.55+s*5.,q.y*.021+s)).a-.5)*1.1,0.,1.);
  c*=mix(1.18,.07,engrave(grain,clamp(1.04-.84*day,0.,1.))*(1.-.5*uDay));
  /* Panes: the sky in them, a room behind one out of four, a hole where a shell went through. */
  float shot=step(r.b,vBlown*1.15)*glass*(1.-roof),on=step(.735,r.a)*(1.-uDay)*(1.-roof),blind=step(cell.y,.40+.55*r.r),flick=step(.12,N(vec2(uTime*.4+r.g*7.,.3)).g);
  vec3 pane=mix(uTop*1.2,uCloud*.62,smoothstep(.15,.95,cell.y+.35*(cell.x-.5))*(.35+.8*r.b))*(.45+.55*sun);pane=mix(pane,(uTop+uCloud)*.42,roof);
  vec3 bulb=mix(uLamp,uNeon,step(.80,r.g));pane=mix(pane,bulb*(.55+.6*r.r)*mix(.42,1.,blind)*(.55+.75*smoothstep(.1,.8,cell.y))*(.8+.2*flick),on*.95);
  c=mix(c,pane*(.45+1.5*tone),glass*.94);c=mix(c,vec3(.010,.009,.012)+uFlash*.5,shot*.94);
  /* One floor in four for each instrument that the player has called: the city is the band. */
  float row=mod(id.y,4.),part_=row<.5?uBand.x:row<1.5?uBand.y:row<2.5?uBand.z:uBand.w;part_*=(1.-roof)*(1.-uDay)*step(.5,fract(s*7.7+.3*r.g));
  c=mix(c,mix(uLamp,vec3(1.1,.95,.70),.55)*(1.1+.4*r.r),part_*glass*(1.-shot)*.9);c+=part_*uLamp*(paint+.05)*1.3*exp(-dot(cell-.5,cell-.5)*5.)*face*(1.-glass);
  /* Wet walls give the horizon back, and a lit window warms the wall around it. */
  c+=(uLow*.55+uCloud*.25)*wet*(1.-glass)*(.08+.4*tone)*(.5+.5*day);
  c+=bulb*(paint+.05)*1.7*exp(-dot(cell-.5,cell-.5)*5.)*on*face*(1.-glass);
  float top=vSeed.z-vLocal.y;c+=(1.-roof)*exp(-max(top,0.)*1.7)*(.25+run)*uCloud*.36*uHot*tone*2.;
  /* What the fights won have left on the walls: cracks filled with pale gold, as one mends a bowl. */
  float crack=abs(N(vec2(q.x*.021+s*5.,q.y*.012+s)).b-.5),held=step(fract(s*57.7),uScars.x)*(1.-roof)*smoothstep(0.,14.,up);
  c+=held*smoothstep(.13,.02,crack)*vec3(.34,.23,.10)*(.3+tone);c=mix(c,vec3(1.25,.98,.56)*(.75+.25*uDay),held*smoothstep(.046,.016,crack)*.9);c+=torn*exp(-max(edge_,0.)*2.6)*vec3(.95,.70,.38);
  /* Lamps, skylights and the signs that nobody reads any more. */
  vec2 g=q*vec2(3.1,2.6);vec4 h=N(floor(g)*.0831+s);float mark=step(.42,h.r)*step(.14,fract(g.x))*step(.16,fract(g.y));
  c=mix(c,mix(uNeon,uLamp,step(.5,k2))*(.35+.75*mark)*(.75+.25*step(.3,N(vec2(uTime*.7,s)).b))*(1.-uDay*.6),lamp);
  /* A fire at the foot of some, and the street that glows. */
  c+=step(.84,k1)*exp(-up*.42)*(.25+.5*N(vec2(s,uTime*.12)).r)*uLamp*.8*(1.-uDay)*(.4+tone);
  c+=uLamp*.30*exp(-up*.34)*(.3+1.4*tone)*(1.-uDay);
  /* Seen from above, each quarter shows what has become of it: lit again, in the dark, burning, or under the sea. */
  if(uZones[0].z>0.)for(int i=0;i<8;i++){if(uZones[i].z<=0.)break;
    vec2 o=uZones[i].xy-gl_FragCoord.xy/uPicture.y;float m=1.-smoothstep(.45,1.,length(o*vec2(1.,1.25))/uZones[i].z+.3*(k2-.5)),now=uZones[i].w,g=dot(c,vec3(.33));if(m<=0.)continue;
    if(now<.5)c*=1.-.35*m;
    else if(now<1.5)c=mix(c,c*1.5+uLamp*(.10+.9*step(.35,r.g)*glass*(1.-roof)),m);
    else if(now<2.5)c=mix(c,vec3(g)*.16,m);
    else if(now<3.5){float f=N(vec2(q.x*.05+s,q.y*.03-uTime*.22)).r;c=mix(c,vec3(g)*.25+vec3(1.6,.42,.06)*smoothstep(.42,.75,f)*exp(-up*.05),m);}
    else c=mix(c,uLow*.5*g+vec3(.01,.05,.06)+vec3(.05,.16,.17)*smoothstep(.5,.62,N(vec2(q.x*.06,q.y*.05-uTime*.1)).g),m);}
  c+=uFlash*(.25+.75*day)*.8;
  /* A fire above: the walls and the roofs turned to it take its colour, wet ones shine, and the mist glows around. */
  vec3 air_=vec3(0.);if(uMirror<.5)for(int i=0;i<4;i++){if(uGleam[i].w<=0.)continue;
    vec2 d=uGleam[i].xy-gl_FragCoord.xy/uPicture.y;float r=dot(d,d)/(uGleam[i].z*uGleam[i].z);if(r>1.)continue;
    float near=(1.-r)*(1.-r)*uGleam[i].w,turned=max(dot(vec3(n.x,abs(n.y),abs(n.z)),normalize(vec3(d,.10))),0.);vec3 g=uGleamLight[i]*near;
    c+=g*((paint*3.+.10)*tone*(.5+2.4*turned)+(.25+wet+1.6*glass)*.14*(.3+turned));air_+=g;}
  float smoke=N(vWorld.xz*.016+vec2(0.,uTime*.004)).r,haze=1.-exp(-pow(vDepth/uFar,1.9)*(1.+1.5*uHaze));
  /* The mist lies far away, between the rows: what is near stands clear of it, down to the water. */
  haze=clamp(haze+exp(-up*.13)*(smoke*1.3-.10)*(.45+.7*uHaze)*smoothstep(38.,125.,vDepth),0.,1.);
  color=vec4(mix(c,uLow*(.62+.55*smoke)+hue(uTint,.05)+air_*(.05+.20*smoke),haze),1.);
}`,
};

/** Black water between the towers: it carries their lights, and every blow digs into it. */
export const WATER = {
  vertex: `
uniform mat4 uView;uniform vec4 uBox;out vec3 vWorld;out float vDepth;
void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vWorld=vec3(uBox.x+p.x*uBox.z,.35,uBox.y+p.y*uBox.w);gl_Position=uView*vec4(vWorld,1.);vDepth=gl_Position.w;}`,
  fragment: `${LIGHT}
in vec3 vWorld;in float vDepth;out vec4 color;uniform vec3 uTop,uLow,uCloud,uLamp,uNeon,uFlash,uFrom;uniform float uTime,uTint,uHaze,uFar,uDay,uTravel,uLite;uniform vec4 uShock[3],uGleam[4];uniform vec3 uGleamLight[4];uniform vec2 uPicture;
void main(){
  vec2 w=vWorld.xz+vec2(0.,-uTravel);vec3 v=normalize(uFrom-vWorld);
  vec2 a=N(w*.021+vec2(uTime*.010,uTime*.004)).rg-.5,b=N(w*.067-vec2(uTime*.021,uTime*.013)).gb-.5,push=vec2(0.);float foam=0.;
  /* A blow in the sky leaves a crater of rings on the water under it. */
  vec2 uv=gl_FragCoord.xy/uPicture.y;for(int i=0;i<3;i++){vec4 s=uShock[i];if(s.w<=0.)continue;vec2 d=(uv-vec2(s.x*uPicture.x/uPicture.y,s.y))*vec2(1.,1.5);float r=length(d),e=r-s.z*.8;push+=normalize(d+1e-4)*sin(e*70.)*exp(-e*e*60.)*s.w*.8;foam+=smoothstep(.030,.0,abs(e))*s.w*.5;}
  /* Far water is calm: its ripples would only shimmer. */
  vec3 n=normalize(vec3((a+b*.8)*.55/(1.+vDepth*.016)+push,1.).xzy);float f=.05+.95*pow(1.-max(dot(n,v),0.),4.);vec3 r=reflect(-v,n);
  vec3 c=uTop*.35+uLow*.05+mix(uLow*1.15,uTop*1.5,smoothstep(.02,.65,r.y))*f*1.25+uCloud*smoothstep(.52,.62,N(r.xz*.4+w*.004).r)*f*.8;
  /* Long reflections of the lamps, broken by the swell. */
  vec2 lane=vec2(floor(w.x*.42+a.x*2.2),floor(w.y*.05));vec4 h=N(lane*.0831+.5/256.);float cut=smoothstep(.0,.25,b.x+a.y+.12);
  c+=mix(uLamp,uNeon,step(.62,h.g))*step(.60,h.a)*cut*exp(-pow((fract(w.x*.42+a.x*2.2)-.5)*3.2,2.))*(.30+.5*h.r)*(1.-uDay)*smoothstep(120.,30.,vDepth)*smoothstep(46.,14.,abs(vWorld.x-uFrom.x));
  c+=hue(uTint,.10*f)+uFlash*(.25+f)+(uCloud+.12)*foam;
  /* The same fire on the water: a long broken streak under it. */
  for(int i=0;i<4;i++){if(uGleam[i].w<=0.)continue;vec2 d=(uGleam[i].xy-gl_FragCoord.xy/uPicture.y+(a+b).xy*.16)*vec2(2.2,.8);float r=dot(d,d)/(uGleam[i].z*uGleam[i].z);
    c+=uGleamLight[i]*uGleam[i].w*max(1.-r,0.)*max(1.-r,0.)*(.14+.9*smoothstep(-.02,.16,b.x+a.y));}
  float haze=1.-exp(-pow(vDepth/uFar,1.9)*(1.+1.5*uHaze));
  /* Far away it melts into the sky: no edge on the horizon. */
  float shore=1.-smoothstep(90.,290.,vDepth);
  /* What stands above shows through, broken by the swell, and more as the look skims the surface. */
  float show=uLite>.5?0.:(.66+.26*pow(1.-max(dot(n,v),0.),2.))*(1.-smoothstep(120.,200.,vDepth))*(.86+1.1*(a.x+b.y));
  float cover=shore*(1.-clamp(show,0.,.92));color=vec4(mix(c,uLow*.95,clamp(haze,0.,1.))*cover,cover);
}`,
};

/** Scenery of the skies opened by the dark powers: one per star, one per pilot. It covers the city from the place of its owner. */
export const REALM = {
  vertex: FULL,
  fragment: `${LIGHT}${STAR}
in vec2 vUv;out vec4 color;
uniform vec2 uSpan,uAt;uniform float uKind,uDeep,uOpen,uTime,uBeat,uHue;
float line(float d,float w){return smoothstep(w,w*.4,abs(d));}
float box(vec2 p,vec2 b,float s){vec2 q=abs(p)-b;return smoothstep(s,-s,max(q.x,q.y));}
/* A person standing in a line, seen from behind: head, shoulders, coat. */
float person(vec2 p){float h=smoothstep(.085,.070,length((p-vec2(0.,.40))*vec2(1.1,.95)));float w=mix(.17,.12,smoothstep(-.4,.3,p.y))*smoothstep(.335,.27,p.y);return max(h,smoothstep(.012,-.012,abs(p.x)-w));}
/* An eye in a wall: open from 0 to 1. */
vec2 eye(vec2 p,float o){float ax=abs(p.x),up=.42*o*max(1.-ax*ax*1.1,0.),e=smoothstep(.02,-.02,abs(p.y)-up)*step(ax,.95);float r=length(p);float ir=smoothstep(.30,.27,r)*smoothstep(.10,.13,r);
  return vec2(e*(.35+.9*ir-.35*smoothstep(.13,.10,r)),line(p.y-.02+.08*ax*ax,.05)*step(ax,.9)*(1.-o));}
float bank(vec2 q){return N(q).r*.6+N(q*2.3+.2).g*.28+N(q*5.1).a*.12;}
vec3 scene(vec2 p,int kind){
  float n=bank(p*.09+.3),up=p.y;vec3 c=vec3(0.);
  if(kind==1){
    /* The skin of a giant, so near that it fills the sky. It swells at each beat. */
    vec2 q=(p-vec2(0.,.9))/(1.55+.10*uBeat);float r=length(q),cell_=bank(q*.21+uTime*.004)*.7+ridge(q*.33+uTime*.006)*.3;float in_=smoothstep(1.,.985,r);
    c=mix(vec3(.05,.022,.03),vec3(.30,.13,.07)*(.35+1.5*pow(cell_,2.2))+gold(.34*pow(smoothstep(.62,.95,cell_),2.)),in_);c*=mix(1.,.55+.75*pow(r,4.),in_);
    c+=gold(.55*exp(-abs(r-1.)*16.)+(.20+.5*uBeat)*exp(-max(r-1.,0.)*3.))*(1.-in_*.4);
    float sea=smoothstep(-.42,-.46,up);c=mix(c,vec3(.03,.02,.03)+gold(.30*smoothstep(.56,.72,N(vec2(p.x*.25,p.y*1.6+uTime*.03)).g)*exp(-abs(p.x)*1.4)),sea);
    return c;}
  if(kind==2){
    c=mix(vec3(.05,.07,.07),vec3(.15,.17,.13),smoothstep(1.,-.3,up))+jade(.10*n);
    vec2 m=p-vec2(.42,.62);float r=length(m);c+=bone(.62*smoothstep(.20,.195,r)*(.55+.6*N(m*.5).r))+jade(.16*exp(-r*2.6));
    for(int i=0;i<5;i++){float f=float(i),h=.18-.26*f+.16*sin(p.x*(1.5-.12*f)+f*2.1+uTime*.05*(f+1.))+.10*(N(vec2(p.x*.11+f*.37,.2)).r-.5);float s=smoothstep(.006,-.006,up-h);
      float rib=.5+.5*sin((p.y-h)*60.+N(p*.35+f).r*9.);vec3 sand=mix(vec3(.17,.18,.13),vec3(.045,.05,.05),f/4.)*(.75+.5*rib*exp((up-h)*3.));c=mix(c,sand,s);c+=bone(.30*line(up-h,.012))*(1.-f*.16);
      float x=p.x*2.2+f*1.7,id=floor(x);vec4 g=N(vec2(id*.137+f*.21,.4));vec2 t=vec2((fract(x)-.5)/2.2-.05*(g.r-.5),up-h);t.x-=.22*t.y*t.y*sign(g.g-.5)*4.;float tall=.10+.22*g.b;c=mix(c,vec3(.02,.025,.025),step(.45,g.a)*smoothstep(.022*(1.-t.y/tall)+.004,.004,abs(t.x))*step(0.,t.y)*step(t.y,tall));}
    return c;}
  if(kind==3){
    c=mix(vec3(.015,.018,.05),vec3(.10,.10,.25),smoothstep(-1.,1.1,up));float net=pow(ridge(vec2(p.x*.32,up*.7)+vec2(uTime*.013,.1)),8.)+.7*pow(ridge(vec2(p.x*.5,up)-vec2(.1,uTime*.02)),10.);c+=vec3(.42,.42,.85)*net*smoothstep(.1,1.2,up);
    float a=p.x/(2.4-up);float shaft=smoothstep(.50,.72,N(vec2(a*.55+uTime*.004,.3)).r);c+=vec3(.16,.15,.36)*shaft*smoothstep(-1.1,1.,up);
    for(int i=0;i<3;i++){float f=float(i);vec2 q=p*(3.+f*1.6)+vec2(f*3.1,-uTime*(.10+.05*f));vec4 h=N(floor(q)*.0713+.002);c+=vec3(.6,.6,.95)*smoothstep(.10,.02,length(fract(q)-.2-.6*h.rg))*step(.72,h.a)*.7;}
    float bed=smoothstep(.02,-.02,up+.72-.10*N(vec2(p.x*.2,.6)).r-.06*sin(p.x*4.));return mix(c,vec3(.02,.02,.045),bed);}
  if(kind==4){
    /* A court without a roof: columns that go away, and the beam of a scale. */
    c=mix(vec3(.12,.095,.06),vec3(.055,.05,.06),smoothstep(-.4,1.1,up))+gold(.10*n);float d=1.-abs(p.x)*.55;c+=gold(.32*exp(-length((p-vec2(0.,.12))*vec2(1.,.6))*2.6));
    for(int i=0;i<5;i++){float f=float(i),x=.34*pow(1.55,f),w=.055*pow(1.5,f);float q=abs(p.x)-x,s=smoothstep(.006,-.006,abs(q)-w)*step(-.30-.16*f,up);float fl=.5+.5*cos(q/w*12.);
      c=mix(c,vec3(.20,.165,.11)*(.35+.75*fl)*(1.-.5*smoothstep(-w,w,q))*(1.05-.12*f),s);c+=bone(.20*line(abs(q)-w,.006))*step(-.30-.16*f,up);}
    float floor_=smoothstep(-.30,-.34,up);vec2 g=vec2(p.x/(-up+.02),1./(-up+.02));c=mix(c,vec3(.10,.085,.06)*(.6+.6*step(.5,fract(g.x*1.6+floor(g.y*2.)*.5)))+gold(.16*exp(-abs(p.x)*2.)),floor_);
    float t=.16*sin(uTime*.7);vec2 b=p-vec2(0.,.70);b=mat2(cos(t),sin(t),-sin(t),cos(t))*b;c+=gold(.9*(box(b,vec2(.62,.012),.004)));
    for(int s=-1;s<2;s+=2){vec2 e=p-vec2(float(s)*.62*cos(t),.70+float(s)*.62*sin(t));c+=gold(.45*(line(e.x-.10*(-e.y)/.3,.005)+line(e.x+.10*(-e.y)/.3,.005))*step(-.3,e.y)*step(e.y,0.));vec2 u=e+vec2(0.,.30);c+=gold(.8*smoothstep(.13,.125,length(u*vec2(1.,1.9)))*step(u.y,0.));}
    return c;}
  if(kind==5||kind==9){
    /* The hall where they wait. In the sky of Algol the walls are made of eyes; in the one of Ilan, the line has turned to stone. */
    c=mix(vec3(.035,.05,.065),vec3(.09,.115,.14),smoothstep(-1.,.6,up)*n*1.6);
    if(kind==5){
      vec2 q=p*vec2(2.6,3.6);q.x+=.5*mod(floor(q.y),2.);vec2 id=floor(q);vec4 h=N(id*.0713+.004);vec2 e=(fract(q)-.5)*2.3;float o=clamp(.12+.34*h.r*step(.35,h.b)+uBeat*1.6-h.g*.5*uBeat,0.,1.);vec2 k=eye(e,o);
      c+=cold(k.x*.62*(.55+.6*h.g))+cold(k.y*.17);c*=.55+.45*smoothstep(1.7,.2,length(p*vec2(.8,1.)));return c;}
    vec2 e=(p-vec2(0.,.66))*vec2(.92,1.);vec4 s=star(e/.40,.37,uTime,1.1,.55,.42+.12*sin(uTime*.7),vec2(0.,-.4),.09,1.);c=c*(1.-s.a)+s.rgb*.75;
    for(int i=0;i<4;i++){float f=float(i),z=.42+.30*f,y=-.02-.20*f*f*.45-.10*f;vec2 q=vec2(p.x/z*2.1+f*.5+.13*sin(f*9.),(up-y)/z*1.35);float id=floor(q.x);vec4 h=N(vec2(id*.137+f*.31,.7));q.x=fract(q.x)-.5+(h.r-.5)*.12;q.y+=.06*(h.g-.5)-.02;q.y/=.86+.28*h.b;
      float m=person(q)*step(.08,h.a);vec3 st=mix(vec3(.62,.68,.74),vec3(.17,.20,.24),f/3.)*(.35+1.1*N(vec2(q.x*.5+id*.1,q.y*.4)).a)*(1.25-1.05*smoothstep(-.13,.12,q.x));st*=mix(1.,.35,smoothstep(.1,-1.6,q.y));c=mix(c,st,m);}
    return c;}
  if(kind==6){
    vec2 q=p-vec2(0.,.34);float r=length(q),a=atan(q.y,q.x)/TAU;float ray=step(.5,fract(a*18.+.02*uTime))*.5+.5*N(vec2(a*5.,r*.1)).a;c=mix(vec3(.36,.29,.16),vec3(.62,.50,.27),ray)*(.72+.4*n);c*=1.-.35*smoothstep(.6,2.,r);
    c=mix(c,vec3(.02),smoothstep(.27,.26,r));c+=bone(.8*line(r-.285,.012));for(int i=0;i<3;i++)c=mix(c,vec3(.05,.035,.02),line(r-.5-.22*float(i)-.02*sin(a*TAU*9.+float(i)),.008)*.8);return c;}
  if(kind==7){
    /* A page of the register: lines, a margin, and a hand that keeps writing. */
    float g=.36+.10*n+.05*N(p*.9).a;c=vec3(g,g*.96,g*.86);float y=up*7.+.05*N(vec2(p.x*.2,.3)).r,row=floor(y),f=fract(y);c*=1.-.45*line(f-.10,.035);c=mix(c,vec3(.30,.10,.09),line(p.x+uSpan.x*.72,.008)*.8);
    vec4 h=N(vec2(row*.137,.21));float x=p.x+uSpan.x*.66,end=.5+1.5*h.r*uSpan.x;float w=N(vec2(p.x*.62+row*.31,row*.071)).b;float ink=line(f-.42-.55*(w-.5)-.10*sin(p.x*62.+w*9.),.10)*step(0.,x)*step(x,min(end,fract(uTime*.05+h.g)*3.5))*step(.16,N(vec2(p.x*1.1,row*.3)).a);
    return mix(c,vec3(.05,.05,.06),ink*.9);}
  if(kind==8){
    /* Blades planted in black water, row behind row. */
    c=mix(vec3(.10,.05,.13),vec3(.03,.022,.05),smoothstep(-.3,1.1,up))+violet(.16*n)+vec3(.26,.07,.12)*exp(-pow((up+.02)*3.2,2.))*.6;
    for(int i=0;i<4;i++){float f=float(i),z=.5+.42*f,h0=.02-.17*f;float x=p.x/z*3.1+f*.37;float id=floor(x);vec4 h=N(vec2(id*.137+f*.23,.63));float lean=(h.r-.5)*.55,tall=(.42+.55*h.g)*z;
      for(int m=0;m<2;m++){float s=m==0?1.:-1.;float y=(up-h0)*s;if(y<0.)continue;y*=m==0?1.:1.5;float u=(fract(x)-.5)/3.1*z-lean*y*.5;float w=.022*z*smoothstep(tall,tall*.72,y);float b=smoothstep(w+.003,w-.003,abs(u))*step(y,tall);float hilt=box(vec2(u,y-tall*.18),vec2(.075*z,.010*z),.004);
        vec3 st=mix(vec3(.95,.88,1.),vec3(.20,.14,.26),smoothstep(-w*.2,w*.2,u))*(.42+.19*f);c=mix(c,mix(st,c,m==0?0.:.62+.2*N(vec2(p.x*.5,up*2.+uTime*.06)).g),max(b,hilt)*step(.14,h.a));}}
    return c;}
  if(kind==10){
    /* A room full of threads: they all leave from one point, and every one of them is taut. */
    c=mix(vec3(.13,.125,.12),vec3(.05,.055,.07),smoothstep(-1.,1.,up))*(.7+.6*n);vec2 o=p-vec2(.10,1.25);float a=atan(o.x,-o.y),r=length(o);float cloth_=.5+.5*sin(p.x*5.+N(p*.12).r*7.);c*=.72+.5*cloth_*smoothstep(-.2,-1.,up)+.2;
    for(int i=0;i<3;i++){float f=float(i),q=a*(9.+f*7.)+f*.4;float id=floor(q);vec4 h=N(vec2(id*.091+f*.17,.37));float w=(.5+h.r*.3-.15)+.05*sin(r*14.-uTime*(5.+4.*h.g))*exp(-abs(r-1.2)*2.);float t=line((fract(q)-w)*r/(9.+f*7.),.0055+.002*f);
      c+=mix(bone(.55),vec3(.22,.42,.95),step(.80,h.b))*t*(.45+.6*h.a);float k=r-.7-1.5*h.a;c=mix(c,vec3(.72,.68,.60),smoothstep(.030,.024,length(vec2((fract(q)-w)*r/(9.+f*7.),k*.7)))*step(.5,h.g));}
    return c;}
  /* The lantern room: rings of glass around a light. */
  vec2 q=p-vec2(0.,.05);float r=length(q),a=atan(q.y,q.x)/TAU;c=vec3(.02,.05,.045)+jade(.12*n);float pan=fract(a*16.),ring=fract(r*4.2);c+=vec3(.10,.22,.19)*(.25+.75*N(vec2(floor(a*16.)*.13,floor(r*4.2)*.29)).r)*smoothstep(.2,1.,r);c=mix(c,vec3(.012,.02,.02),max(line(pan-.5,.03/max(r,.3)),line(ring-.5,.05)));
  for(int s=0;s<2;s++){float d=abs(fract(a-uTime*.12+.5*float(s)+.5)-.5);c+=jade(.62*smoothstep(.055,.0,d)*exp(-r*.35));}c+=bone(.9*exp(-r*r*26.));return c;
}
void main(){
  vec2 p=(vUv*2.-1.)*uSpan,o=p-(uAt*2.-1.)*uSpan;float r=length(o),a=atan(o.y,o.x)/TAU;
  float R=uOpen*(length(uSpan)*2.05)*(1.+.16*(N(vec2(a*3.,.3+uTime*.1)).r-.5)*(1.-uOpen)),in_=smoothstep(R,R-.02,r);if(in_<=0.){color=vec4(0.);return;}
  vec3 c=scene(p,int(uKind+.5));
  if(uDeep>.5){
    /* Without an edge, the sky turns over: everything that was dark is light. */
    float g=max(c.r,max(c.g,c.b));vec3 paper=vec3(.94,.92,.86)*(.50+.34*bank(p*.13));c=mix(paper,vec3(.03),smoothstep(.02,.42,g)*.96);c=mix(c,hue(uHue,.75),smoothstep(.42,.75,g)*.7);
    c*=1.-.5*smoothstep(1.1,2.2,length(p*vec2(.9,.75)));}
  c+=hue(uHue,2.2*exp(-abs(r-R)*26.)*(1.-smoothstep(.9,1.,uOpen)));
  color=vec4(c*in_,in_);
}`,
};

/** Light in motion: sparks, cuts, trails, and the books of smoke, fire and water simulated in Blender. Drawn before the ink. */
export const EFFECTS = {
  attributes: ["aCorner", "aAt", "aBox", "aLook", "aSeed"],
  vertex: `
in vec3 aCorner;in vec3 aAt;in vec4 aBox;in vec4 aLook;in float aSeed;uniform mat4 uView;
out vec2 vP;flat out vec4 vLook;flat out float vSeed;flat out vec2 vHalf;
void main(){vP=aCorner.xy;vLook=aLook;vSeed=aSeed;vHalf=aBox.xy;
  float c=cos(aBox.z),s=sin(aBox.z);vec2 q=aCorner.xy*aBox.xy;q.y+=aBox.w*(1.-aCorner.x*aCorner.x)*0.;
  gl_Position=uView*vec4(aAt+vec3(q.x*c-q.y*s,q.x*s+q.y*c,0.),1.);}`,
  fragment: `${LIGHT}
in vec2 vP;flat in vec4 vLook;flat in float vSeed;flat in vec2 vHalf;out vec4 color;uniform float uTime,uBeat,uLite;uniform vec3 uSoot;uniform sampler2DArray uBooks;
/* One page of a book, softened into the next one. Red hides, green is lit, blue burns. */
vec3 page(float book,float f,vec2 p){
  vec2 q=clamp(p*.5+.5,.01,.99);q.y=1.-q.y;float a=floor(f),b=min(a+1.,35.);
  vec3 x=texture(uBooks,vec3((vec2(mod(a,6.),floor(a/6.))+q)/6.,book)).rgb;
  return uLite>.5?x:mix(x,texture(uBooks,vec3((vec2(mod(b,6.),floor(b/6.))+q)/6.,book)).rgb,f-a);}
void main(){
  int kind=int(vLook.x+.5);float t=vLook.y,k=0.,a=0.;vec2 p=vP;
  if(kind==0){k=exp(-p.y*p.y*5.)*pow(1.-abs(p.x),1.5)*2.2;}
  else if(kind==1||kind==9){
    /* Ink thrown in water: a dark heart, edges that take the light of the place, embers inside while they last. */
    vec3 g=page(kind==9?0.:1.,min(t,.999)*35.,p);a=smoothstep(.03,.62,g.r)*min(vLook.w,1.)*(1.-smoothstep(.75,1.,t));
    vec3 c=mix(uSoot*.30,uSoot*1.5,g.g*g.g)*(kind==9?.9:.75)+hue(vLook.z,g.g*.16*(1.-t));c=c*a+(kind==9?hue(vLook.z,pow(g.b,1.3)*2.6*vLook.w)+bone(pow(g.b,4.)*1.2):vec3(0.));color=vec4(c,a);return;}
  else if(kind==10){vec3 g=page(3.,min(t,.999)*35.,p);a=smoothstep(.04,.5,g.r)*vLook.w;color=vec4((uSoot*.7+bone(.95)*g.g*g.g)*a,a*.9);return;}
  /* A bank of mist: pale, in shreds that slide, without an edge. */
  else if(kind==11){float n=N(vec2(p.x*.22+vSeed+uTime*.006,p.y*.10+vSeed*3.)).r,m=N(vec2(p.x*.55-uTime*.010+vSeed,p.y*.28)).g;
    a=pow(max(1.-dot(p,p),0.),1.4)*smoothstep(.34,.72,n*.65+m*.35)*vLook.w;color=vec4((uSoot*1.9+bone(.10))*a,a*.8);return;}
  else if(kind==2){
    float x=p.x,bend=p.y*1.;float along=smoothstep(-1.,1.,x)-t*1.35;
    float w=pow(max(1.-x*x,0.),.8);float br=N(vec2(x*.5+vSeed,p.y*.06+vSeed)).b;
    float body=smoothstep(w,w*.55,abs(p.y)*(1.+.5*br));float tear=step(.18+.9*max(t-.35,0.)/.65,br+.25*w);
    float head=smoothstep(-.02,.0,smoothstep(-1.,1.,x)<t*4.?1.:-1.);
    k=body*tear*head*(1.9-1.3*smoothstep(.0,1.,abs(p.y)/max(w,.01)))*(1.-smoothstep(.55,1.,t));}
  else if(kind==3){float r=length(p),e=.90,th=.02+.12*(1.-t);float br=N(vec2(atan(p.y,p.x)/TAU*2.+vSeed,.3)).b;k=smoothstep(th*(.4+br),0.,abs(r-e))*(1.-t)*2.;}
  else if(kind==4){vec3 g=page(2.,mod(uTime*24.+vSeed*36.,35.),p);float hot=pow(g.b,1.15)*(1.-t);color=vec4(hue(vLook.z,(hot*2.0+g.r*.12)*vLook.w)+bone(pow(hot,2.2)*.9*vLook.w),g.r*.12*(1.-t));return;}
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
    /* A mark: a thin outline cut in three, with an ink edge. The enemy stays whole inside. */
    float an=atan(vP.y,vP.x),f=fwidth(r)*1.2,th=.055/vHalf.x;float cut=step(.10,abs(fract(an/TAU*3.+vSeed+uTime*.12)-.5));
    float e=abs(r-.9);a=max(smoothstep(th+f,th,e)*cut,smoothstep(th*2.+f,th*2.,e)*cut*.75);c=mix(INK,c,smoothstep(th+f,th,e));}
  else if(kind==3){float n=N(vec2(vP.x*vHalf.x*.09+vSeed,uBeat*.17)).b;float y=abs(vP.y)*(1.15-.5*n),f=fwidth(vP.y)*1.3;a=smoothstep(.55+f,.55,y);c=mix(c,vec3(1.),smoothstep(.22+f,.22,y));a*=step(vP.x*.5+.5,t);}
  else if(kind==4){float th=.014+vSeed,f=fwidth(r)*1.2;a=smoothstep(th+f,th,abs(r-.94));}
  else if(kind==5){float f=fwidth(vP.x);float st=step(.5,fract(vP.x*vHalf.x*1.1-uTime*2.4));a=(.16+.20*st)*smoothstep(1.,.6,abs(vP.y))*t;}
  else if(kind==6){a=smoothstep(1.,.96,r)*t*(.45+.55*step(.5,fract((vP.x*vHalf.x+vP.y*vHalf.y)*2.2)));a+=smoothstep(.05,.03,abs(r-.95));}
  else if(kind==7){float th=.10+vSeed,f=fwidth(r)*1.2;float an=fract(atan(vP.x,vP.y)/TAU+1.);a=smoothstep(th+f,th,abs(r-.86))*step(an,t);}
  else if(kind==8){
    /* A spoil: its drawing in its colour, on a disc of ink. */
    if(uDay>.5)c=vLook.z<1.5?PALE:vLook.z<2.5?BONE:c;
    /* Its family is a shape: a point that strikes, a shield, a drop that helps. */
    float low=0.,big=.72;if(vSeed>.5){vec2 p=vec2(abs(vP.x),vP.y);big=1.02;
      if(vSeed<1.5){low=.24;r=max(-p.y/.72,p.x*1.825+p.y*1.02);}
      else if(vSeed<2.5){low=-.08;r=max(p.x/.86,max(p.y/.84,p.x*.62-p.y));}
      else{low=.26;float s=(p.y+.26)*.821-p.x*.571;r=(s>0.?p.x*.821+(p.y+.26)*.571:length(p+vec2(0.,.26)))/.72;}
      w=fwidth(r)*1.2;}
    vec2 q=clamp((vP+vec2(0.,low))*big,-.5,.5)+.5;vec2 cell=vec2(mod(t+.5,5.)-.5,floor((t+.5)/5.));
    float g=texture(uGlyphs,(cell+vec2(q.x,1.-q.y))/vec2(5.,4.)).a;
    a=smoothstep(1.,1.-w,r);c=mix(INK,c,max(smoothstep(.35,.65,g),smoothstep((vSeed>.5?.11:.09)+w,vSeed>.5?.11:.09,abs(r-.87))));}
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
uniform sampler2D uScene,uNear,uWide,uForm,uKept;uniform vec2 uSize;uniform vec4 uShock[3],uPiece[12],uMove[12],uRuin;uniform vec3 uSpeed,uShatter;
uniform vec4 uHeat,uField,uEdge,uLight[3];uniform vec2 uFieldAt;uniform float uWalls,uFlood,uDark,uTime,uBoil,uPitch,uGain,uImpact,uVoid,uBars,uWipe,uWipeWay,uHurt,uHold,uZoom,uAspect,uFade,uFocus,uRear;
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
  /* Air that trembles behind the engines. */
  if(uHeat.w>0.){vec2 d=(uv-uHeat.xy)*span/uHeat.z;float k=exp(-d.x*d.x*3.)*smoothstep(.1,-.25,d.y)*smoothstep(-2.6,-.6,d.y);if(k>.01)uv+=(N(uv*span*1.3+vec2(0.,uTime*.55)).rg-.5)*k*uHeat.w*.030;}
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
    fold=max(fold,g.a*(smoothstep(.17,.40,distance(g.xy,f.xy))*.9+smoothstep(.028,.070,abs(g.z-f.z))));halo=max(halo,texture(uForm,uv+d*one*2.1).a);}
  fold=clamp(fold,0.,1.)*body;halo=smoothstep(.0,.85,halo)*(1.-body);
  if(flesh>0.){float deep=0.;for(int i=0;i<4;i++){float a=float(i)*TAU/8.;vec2 d=vec2(cos(a),sin(a))*one;vec4 g=texture(uForm,uv+d),l=texture(uForm,uv-d);deep=max(deep,smoothstep(.030,.070,abs(g.z+l.z-2.*f.z))*step(.7,min(g.a,l.a)));}fold=mix(fold,max(deep,fold*.30),flesh);}
  /* Painted first, then inked. The paint keeps its colour in the dark: only the pen is black. */
  float M=max(c.r,max(c.g,c.b)),g0=dot(c,vec3(.32,.5,.18));vec3 paint=max(mix(vec3(g0),c,1.16),0.);
  float steps=mix(6.,9.,body),q0=M*steps,q1=(floor(q0)+smoothstep(.25,.75,fract(q0)))/steps;paint*=mix(1.,q1/(M+.001),mix(.40,.16,body)*(1.-max(flesh,uFocus)));
  /* The scenery steps back: less light, less colour, cold shadows. What can be hit stays in front. */
  float rear=(1.-body)*uRear;paint=mix(paint,max(mix(vec3(g0),paint,1.14),0.)*(.46+.62*smoothstep(.10,.75,M))+vec3(.004,.008,.020)*(1.-M),rear);
  float paper=N(px/uPitch*.021).a*.6+N(px/uPitch*.0061+.3).g*.4;paint*=mix(.95+.10*paper,.97+.06*paper,flesh);paint=mix(paint,paint*paint*(3.-2.*paint),.45);
  float k=pow(clamp((L-.015)/mix(.30,.26,body),0.,1.),.8),pitch=uPitch*mix(.86,.50,step(.5,body));
  float v=hatch(px,k,pitch,mix(.9,1.15,step(.5,body)),uBoil);
  float cross_=hatch(px+31.,clamp(k*1.5,0.,1.),pitch*1.02,-.55,uBoil+3.);v=mix(v,min(v,cross_),smoothstep(.40,.05,k)*.7);
  /* On a body the hatching only closes the shadows: the matter speaks everywhere else. */
  float pen_=(1.-v)*mix(.15,.50*smoothstep(.42,.10,k),body)*(1.-.75*uFocus*(1.-body));pen_*=(1.-flesh)*(1.-.9*uFocus);
  pen_=max(pen_,fold*mix(.62,.22,flesh)*(1.-.75*uFocus)*(1.-.35*smoothstep(.8,1.,L)));pen_=max(pen_,halo*mix(.94,.45,uFocus));
  vec3 o=mix(paint,INK,pen_);
  /* The place turns over: walls that close, water that rises, light that goes out. */
  if(uWalls+uFlood+uDark>0.){vec2 q=mat2(uField.xy,uField.zw)*(vUv-uFieldAt);float n=N(q*.045+uTime*.004).g-.5;
    if(uWalls>0.){float e=max(max(uEdge.x-q.x,q.x-uEdge.y),max(uEdge.z-q.y,q.y-uEdge.w))+n*.35;vec3 wall=mix(INK,vec3(.15,.15,.17),(1.-hatch(px,.45,uPitch,.7,uBoil))*smoothstep(2.4,0.,e));
      o=mix(o,wall,smoothstep(-.02,.04,e)*.96);o=mix(o,BONE,smoothstep(.09,.03,abs(e))*.9);}
    if(uFlood>0.){float e=uEdge.z-q.y+.16*sin(q.x*1.7+uTime*2.2)+.10*sin(q.x*3.9-uTime*3.1);float in_=smoothstep(0.,.08,e)*uFlood;
      o=mix(o,o*vec3(.22,.55,.52)+vec3(.0,.055,.06)+.10*smoothstep(.72,.80,N(q*.10+vec2(0.,uTime*.03)).b),in_*.92);o=mix(o,PALE,smoothstep(.10,.02,abs(e))*uFlood*.95);}
    if(uDark>0.){float l=0.;for(int i=0;i<3;i++)l=max(l,uLight[i].w*smoothstep(uLight[i].z*1.25,uLight[i].z*.55,length(q-uLight[i].xy)+n*.5));o*=mix(1.,.035+.55*smoothstep(.55,.95,M),uDark*(1.-l));}}
  if(uVoid>0.){float g=dot(o,vec3(.333));vec3 z=mix(PALE,INK,smoothstep(.25,.6,g));vec3 y=mix(INK,PALE,smoothstep(.3,.6,g));o=mix(o,uVoid>1.?z:y,min(uVoid,1.)*step(o.r-o.b,.35));}
  if(uHurt>0.){float e=length((vUv-.5)*vec2(1.7,1.55));float n=N(vUv*vec2(uAspect,1.)*.9+uBoil*.17).g;float s=smoothstep(.03,0.,1.25-uHurt*.62-e+n*.42);o=mix(o,RED*(.35+.65*hatch(px,.55,uPitch,.9,uBoil)),s);}
  if(uImpact>.5){float s=step(uImpact>2.5?.30:.36,L);
    if(uImpact<1.5)o=mix(BONE,INK,s);else if(uImpact<2.5)o=mix(RED,INK,s);else o=mix(INK,BONE,s);}
  if(uShatter.z>0.)o=mix(mix(o,INK,gone),BONE,crack*(1.-gone));
  /* The picture that was kept, in pieces over the field: count, how far the edges wander, grey, light. See ruin.js. */
  if(uRuin.x>0.){vec2 p=(vUv-.5)*span;float top=0.,near_=9.;vec3 got=o;
    for(int i=0;i<12;i++){if(float(i)>=uRuin.x)break;vec4 m=uMove[i];vec2 c=uPiece[i].xy,q=p-c-m.xy;float a=cos(m.z),b=sin(m.z);q=vec2(a*q.x+b*q.y,a*q.y-b*q.x)/m.w;
      vec2 u=(q+c)/span+.5;vec2 side=(.5-abs(u-.5))*span;
      float d=dot(q,q),e=min(side.x,side.y)+.012;for(int j=0;j<12;j++){if(float(j)>=uRuin.x)break;if(j==i)continue;vec2 z=uPiece[j].xy-c,w=q-z;e=min(e,(dot(w,w)-d)/(2.*length(z)));}
      e+=(N((q+c)*1.3+.2).g-.5)*uRuin.y*2.;if(e<0.){near_=min(near_,-e);continue;}if(m.w+float(i)*1e-3<top)continue;top=m.w+float(i)*1e-3;
      vec3 k=texture(uKept,u).rgb;k=mix(k,vec3(dot(k,vec3(.4,.4,.2)))*vec3(.92,.98,1.04),uRuin.z);k*=1.+.35*sin(m.z*2.)-.25*abs(m.z);
      /* A bright edge, then the thickness of the piece in ink. */
      float w=.0045*m.w;k=mix(k,INK,smoothstep(w*3.2,w*2.2,e*m.w));got=mix(k,mix(BONE,vec3(1.),.4)*uRuin.w,smoothstep(w*1.5,w*.7,e*m.w));}
    /* The impact pictures go through the pieces too. */
    if(top>0.&&uImpact>.5){float s=step(.34,dot(got,vec3(.4,.4,.2)));got=uImpact<1.5?mix(BONE,INK,s):uImpact<2.5?mix(RED,INK,s):mix(INK,BONE,s);}
    o=top>0.?got:o*mix(.25,1.,smoothstep(0.,.05,near_));}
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
