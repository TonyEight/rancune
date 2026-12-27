/**
 * Faces that act: the program that moves and paints them, what each person looks like, and what each mood
 * does to a brow, a lid or a mouth.
 *
 * A bust is one sculpted model. The program knows where tools/sculpt.py put the eyes, the lips and the brows
 * (all skulls share these places) and moves the points around them: the jaw turns, the lids slide over the
 * eyeball, the neck bends. Skin, iris, brows and lips are painted from the same places, so they follow.
 */
import { chase, clamp, mix } from "./math.js";
import { LIGHT } from "./shaders.js";

/** Program of the busts. Places are those of the function head() of tools/sculpt.py. */
export const FACE = {
  attributes: ["aAt", "aShade", "aNormal"],
  vertex: `
in vec3 aAt;in vec2 aShade;in vec4 aNormal;
uniform mat4 uView,uModel;uniform float uScale;
uniform vec4 uSkull,uMouth,uLids,uBrow,uNeck;uniform vec2 uYoung;
out vec3 vRest,vWorld,vNormal,vRound;out vec2 vShade;out float vKind;
void turn(inout vec2 v,float a){float c=cos(a),s=sin(a);v=vec2(v.x*c-v.y*s,v.x*s+v.y*c);}
void main(){
  vec3 p=aAt*uScale,n=aNormal.xyz;float kind=aNormal.w,wide=uSkull.x,small=uSkull.y;
  vec3 q=vec3(p.x/wide,p.y<0.?p.y*small:p.y,p.z);vRest=q;float way=q.x<0.?-1.:1.;q.x=abs(q.x);vec3 r=q;
  float skin=1.-smoothstep(.25,.6,abs(kind)),hair=smoothstep(.4,.6,kind);
  /* Brows, cheeks, corners of the mouth, lips. */
  float b=exp(-pow((r.y-.205)/.085,2.))*smoothstep(.095,.150,r.y)*smoothstep(.15,.35,r.z)*skin,in_=1.-smoothstep(.05,.27,r.x);
  float lone=uBrow.w*way;
  q.y+=b*(uBrow.x*.055+max(lone,0.)*.05+uBrow.y*.060*in_-uBrow.z*.038*in_);q.x-=b*uBrow.z*.022*in_*smoothstep(.0,.09,r.x);q.z+=b*uBrow.z*.012*in_;
  float ch=exp(-dot(r-vec3(.29,-.17,.40),r-vec3(.29,-.17,.40))/.018)*skin;q.y+=ch*max(uMouth.y,0.)*.034;q.z+=ch*max(uMouth.y,0.)*.018;
  float face=smoothstep(.30,.46,r.z)*max(skin,hair*uSkull.z);
  vec3 co=r-vec3(.172,-.450,.500);float c=exp(-dot(co,co)/.0085)*face;q+=c*uMouth.y*vec3(.022,uMouth.y>0.?.046:.036,-.008);
  float lip=exp(-(r.x*r.x/.034+pow((r.y+.434)/.095,2.)))*face;q.x*=1.-.42*uMouth.z*lip;q.z+=.040*uMouth.z*lip;
  float up=exp(-(r.x*r.x/.020+pow((r.y+.392)/.034,2.)))*smoothstep(.555,.59,r.z+r.x*.5)*face;q.y+=up*uMouth.w*.026;
  /* Jaw: everything under the line of the lips turns around the ears, with a soft border in the cheeks. */
  float d=-.434-.6*r.x*r.x-r.y,k=mix(.004,.17,smoothstep(.085,.30,r.x))+.05*smoothstep(.10,.17,r.x),w=smoothstep(-k,k,d);
  w*=smoothstep(.06,.34,r.z+.15*smoothstep(-.35,-.6,r.y))*smoothstep(-.98,-.80,r.y)*max(skin,hair*uSkull.z);
  vec2 j=vec2(q.z+.10,q.y+.05);turn(j,-uMouth.x*w);q.z=j.x-.10;q.y=j.y-.05;turn(n.zy,-uMouth.x*w);
  /* The upper teeth come down a little when the mouth opens: behind the lip, nobody would see them. */
  float row=step(abs(r.z-.545+2.1*r.x*r.x),.0225)*step(r.x,.127)*step(-.004,-d)*step(-d,.07)*skin;q.y-=row*.036*smoothstep(.0,.10,uMouth.x)*(1.-smoothstep(.045,.105,r.x));
  /* Lids: they slide over the ball. The ball itself does not move. */
  vec3 e=r-vec3(.215,.018,.405);float R=length(e),lid=smoothstep(.1312,.1340,R)*(1.-smoothstep(.165,.235,R))*step(0.,e.z)*skin;
  if(lid>0.){float a=atan(e.y,e.z),l=length(e.yz),open=clamp(1.-pow(e.x/.150,2.),0.,1.),shut=way>0.?uLids.y:uLids.x;
    float m=a>.05?-shut*(1.-smoothstep(.38,1.15,a)):uLids.z*(1.-smoothstep(.26,.95,-a));float to=a+m*open;
    q.yz+=l*(vec2(sin(to),cos(to))-vec2(sin(a),cos(a)))*lid;}
  /* Larger eyes, and for a child a smaller nose, a fuller cheek and less chin. */
  vec3 ec=vec3(.215,.018,.405);q+=(r-ec)*vec3(1.,1.,.35)*uYoung.x*exp(-dot(r-ec,r-ec)/.034)*(1.-step(.5,abs(kind)));
  if(uYoung.y>0.){float no=exp(-(r.x*r.x/.014+pow((r.y+.17)/.13,2.)))*step(.4,r.z);q.z-=.085*uYoung.y*no;q.y+=.030*uYoung.y*no;
    vec3 cc=r-vec3(.30,-.30,.34);q+=vec3(.55,-.05,.6)*.075*uYoung.y*exp(-dot(cc,cc)/.030)*skin;float chin=smoothstep(-.52,-.72,r.y)*smoothstep(.1,.4,r.z)*skin;q.y+=.055*chin*uYoung.y;q.z-=.03*chin*uYoung.y;
    float lipk=exp(-(r.x*r.x/.05+pow((r.y+.434)/.10,2.)))*face;q.x*=1.-.20*uYoung.y*lipk;}
  q.x*=way;
  p=vec3(q.x*wide,q.y<0.?q.y/small:q.y,q.z);
  /* The head turns on its neck, the coat stays. */
  float h=smoothstep(-1.12,-.70,aAt.y*uScale)*(1.-smoothstep(.3,.5,-kind));vec3 v=p-vec3(0.,-.72,-.16);
  turn(v.yz,uNeck.x*h);turn(n.yz,uNeck.x*h);turn(v.zx,uNeck.y*h);turn(n.zx,uNeck.y*h);turn(v.xy,uNeck.z*h);turn(n.xy,uNeck.z*h);
  vec3 egg=vec3(r.x*way*1.25,(r.y-.05)*.45,r.z+.12);turn(egg.yz,uNeck.x*h);turn(egg.zx,uNeck.y*h);turn(egg.xy,uNeck.z*h);vRound=mat3(uModel)*egg;
  p=v+vec3(0.,-.72,-.16);p.y-=.20*uYoung.y*h;p.y+=uNeck.w*smoothstep(-1.7,-.9,p.y);
  vec4 at=uModel*vec4(p,1.);vWorld=at.xyz;vNormal=mat3(uModel)*n;vShade=aShade;vKind=kind;gl_Position=uView*at;
}`,
  fragment: `${LIGHT}
in vec3 vRest,vWorld,vNormal,vRound;in vec2 vShade;in float vKind;
uniform vec3 uEye,uKeyWay,uKeyLight,uFillWay,uFillLight,uRimLight;uniform float uTime;
uniform vec3 uSkin,uHair,uTips,uCloth,uTrim,uIris,uIris2,uLips,uBrowInk;
uniform vec4 uSkull,uMouth,uLids,uBrow,uPaint,uGaze,uMarks;uniform float uLine;
layout(location=0) out vec4 color;layout(location=1) out vec4 form;
float stroke(float d,float w){return smoothstep(w,w*.25,abs(d));}
void main(){
  vec3 r=vRest,n=normalize(vNormal),v=normalize(uEye-vWorld);float way=r.x<0.?-1.:1.,x=abs(r.x),ao=vShade.x;
  vec3 e=vec3(x,r.y,r.z)-vec3(.215,.018,.405);float R=length(e);
  bool hair=vKind>.5,cloth=vKind<-.4,ball=!hair&&!cloth&&R<.1325&&e.z>.0;
  vec4 g=N(r.xy*.55+.13)*.6+N(r.zy*.55+.4)*.4;float fine=N(r.xy*2.3).a*.5+N(r.zy*2.3+.2).a*.5;
  vec3 base,shadow,add=vec3(0.);float round_=0.,gloss=0.,sharp=20.,soft=.10,wrap=0.,flesh=0.;
  if(ball){
    /* The eye is painted on its ball: white, iris with its fibres, pupil, then the light it catches. */
    vec3 look=normalize(vec3(uGaze.x*way,uGaze.y,1.));look.x+=.05;vec3 dir=e/R;float a=length(dir-normalize(look));
    float I=.435*uPaint.w,P=uGaze.z*I;vec2 f=(dir-look).xy;float an=atan(f.y,f.x)/TAU;
    float fib=N(vec2(an*4.,a*.9)).b;vec3 iris=mix(uIris,uIris*2.6+.05,smoothstep(.2,.95,fib)*smoothstep(I,P,a)+.35*smoothstep(-.02,-.2,f.y));
    bool own=uMarks.x>.5&&way*uMarks.x>.0&&r.x>0.;if(own)iris=uIris2*(.5+1.2*fib);
    iris*=1.-.80*smoothstep(I*.78,I,a);float pupil=own?length(f*vec2(3.4,.75)):a;
    iris*=smoothstep(P*.88,P*1.08,own?pupil*1.1:pupil);
    vec3 white=vec3(.80,.77,.74)*mix(vec3(1.),vec3(.92,.62,.58),.30*smoothstep(.6,1.,x/.36)+.35*uMarks.y);
    if(own)white=vec3(.05,.045,.055);
    base=mix(white,iris,smoothstep(I*1.03,I*.97,a));
    /* The upper lid throws its shadow on the ball. */
    float edge=.36-uLids.x;float over=smoothstep(edge-.02,edge-.24,atan(e.y,e.z));base*=.34+.66*over;
    vec3 c=base*(uKeyLight*(.35+.65*clamp(dot(n,uKeyWay)+.35,0.,1.))+uFillLight*.5);
    float hi=smoothstep(.115,.085,length(dir-normalize(vec3(way*uGaze.x*.5+way*-.16,.17,1.))))+.5*smoothstep(.06,.035,length(dir-normalize(vec3(way*.17,-.15,1.))));
    c+=vec3(1.5,1.5,1.45)*hi*(own?.5:1.)*step(.02,over);if(own)c+=uIris2*1.5*smoothstep(I,P,a)*(.4+fib);
    color=vec4(c,1.);form=vec4(normalize(vNormal).xy*.5+.5,clamp(vWorld.z*.16+.5,0.,1.),1.);return;
  }
  /* Shaved or tight hair is painted on the skull, down to its own line. */
  if(!cloth&&!hair&&R>.17){float line=max(uLine-1.15*max(x-.30,0.)-1.3*max(.24-r.z,0.),mix(-.40,-.06,smoothstep(-.34,.06,r.z)))+.05*(N(vec2(r.x*2.8+r.z*2.,.3)).a-.5);hair=r.y>line+.02*fine&&vShade.y<.3&&(x<.50||r.z<-.17||r.y>.13);}
  if(hair){
    /* Strands: noise stretched along the lock, two sheens, tips of another colour. */
    vec2 lock=abs(vKind)<.5?vec2(r.x*2.2,r.z*.10+r.y*.10):vec2(r.x*1.9+r.z*1.3,r.y*.13+r.z*.09);float s=N(lock).a*.6+N(lock*vec2(2.4,1.6)+.3).b*.4;if(uMarks.w>.5)s=.5+.28*sin((r.y*60.+r.x*14.)+g.r*5.)*.35+.35*(fine-.5);
    base=mix(uHair,uTips,uMarks.w>.5?smoothstep(.52,.6,N(r.xy*.8+r.z*.3).r)*.8:smoothstep(-.1,-.75,r.y)*.9)*(.55+.95*s);shadow=base*vec3(.20,.22,.32);
    float band=dot(n,normalize(uKeyWay+v));gloss=(uMarks.w>.5?.10:1.1)*smoothstep(.54,.62,g.a*.55+s*.45);sharp=14.;add=uFillLight*pow(max(dot(n,normalize(uFillWay+v)),0.),12.)*s*.5;soft=.16;wrap=.12+.0*band;
  }else if(cloth){
    float weave=.86+.14*sin(r.x*230.)*sin(r.y*230.);base=mix(uCloth,uTrim,abs(uPaint.z)*smoothstep(.012,.0,abs(x-.30-.10*(r.y+1.2))-.018)*step(r.y,-.95)*step(0.,r.z));
    base*=weave*(.65+.6*g.g)*(1.-.25*smoothstep(.55,.75,g.b));shadow=base*vec3(.13,.14,.22);gloss=.10;sharp=9.;soft=.05;
    if(vShade.y>.5){base=uTrim;gloss=.9;}
  }else if(vShade.y>.45){base=uTrim;shadow=base*.35;gloss=1.4;sharp=40.;}
  else{
    flesh=1.;round_=.55*smoothstep(-.85,-.6,r.y);base=uSkin;
    /* Blood under the skin: nose, cheeks, ears, lids. Then pores, freckles, tired eyes. */
    float blood=.55*exp(-(x*x/.012+pow((r.y+.215)/.075,2.)))+.55*exp(-(pow((x-.29)/.13,2.)+pow((r.y+.17)/.11,2.)))+.6*smoothstep(.47,.56,x)*step(r.y,.25)+.25*smoothstep(.21,.13,R);
    base=mix(base,base*vec3(1.10,.70,.64),blood*uPaint.x);base*=.985+.03*fine;
    float dots=smoothstep(.70,.78,N(r.xy*1.7+.3).a)*exp(-(pow((x-.20)/.20,2.)+pow((r.y+.13)/.10,2.)));base*=1.-.35*dots*uMarks.z;
    float bag=exp(-(pow((x-.205)/.10,2.)+pow((r.y+.075)/.035,2.)));base*=1.-vec3(.22,.30,.24)*bag*uMarks.y;
    /* Lips, and the dark of the mouth behind them. */
    float line=-.434-.6*x*x,ly=r.y-line,lw=sqrt(clamp(1.-pow(x/.178,2.),0.,1.));
    float lipU=smoothstep(.052*lw,.036*lw,ly)*step(0.,ly),lipL=smoothstep(.064*lw,.044*lw,-ly)*step(ly,0.),lips=(lipU+lipL)*step(.44,r.z)*step(x,.175);
    base=mix(base,uLips*(lipU>.0?.82:1.05)*(.9+.2*fine),lips*.85);gloss=.05+.07*lipL*lips;sharp=22.;
    float arch=.545-2.1*x*x,inside=smoothstep(.030,.008,r.z-arch)*smoothstep(.150,.120,x)*step(abs(ly),.085)*step(.2,r.z);
    float tooth=step(abs(r.z-arch),.024)*(1.-smoothstep(.075,.105,x))*step(.0015,abs(ly))*(1.-.45*smoothstep(.40,.50,abs(fract(x*17.+.5)-.5)));
    if(inside>0.){vec3 deep=mix(vec3(.10,.012,.016),vec3(.34,.09,.09),smoothstep(-.02,-.07,ly)*step(r.z,.50));base=mix(base,mix(deep,vec3(.78,.74,.66),tooth),inside);ao=mix(ao,.62+.3*tooth,inside);gloss*=1.-inside*.5;round_*=1.-inside;}
    /* Brows, drawn hair by hair. */
    float bt=clamp((x-.055)/.355,0.,1.),by=.148+.118*sin(bt*2.35)*uSkull.w-.040*bt*bt,bw=uPaint.y*(.060-.044*bt)*smoothstep(0.,.10,bt+.05);
    float hairs=N(vec2(x*2.6-r.y*2.2,r.y*3.1+x*.6)).a;float brow=smoothstep(bw,bw*.45,abs(r.y-by)+.022*(hairs-.5))*step(.05,x)*step(x,.42)*step(.25,r.z);
    base=mix(base,uBrowInk*.7,brow);
    /* Lashes and the fold of the lid. */
    float a=atan(e.y,e.z),dx=e.x+.0,top=asin(clamp((.052-1.5*(dx+.01)*(dx+.01)+dx*.10)/.147,-1.,1.)),low=asin(clamp((-.036+1.*(dx-.01)*(dx-.01)+dx*.06)/.147,-1.,1.));
    float near=step(R,.162)*step(.1325,R)*step(abs(dx),.126)*step(0.,e.z);
    float lash=near*max(smoothstep(.13,.06,abs(a-top-.02)),.55*smoothstep(.07,.03,abs(a-low+.02))*step(0.,dx));base=mix(base,uBrowInk*.35,lash);
    /* What an emotion folds: the brow, between the eyes, beside the mouth. */
    float lift=max(uBrow.x+uBrow.y*.6,0.),fold=0.;for(int i=0;i<3;i++)fold=max(fold,stroke(r.y-.315-.062*float(i)-.012*sin(r.x*9.+float(i)),.0075)*smoothstep(.34,.12,x));base*=1.-.42*fold*clamp(lift,0.,1.);
    base*=1.-.60*stroke(x-.040-.03*(r.y-.17),.0075)*smoothstep(.055,.02,abs(r.y-.165))*clamp(uBrow.z,0.,1.);
    float laugh=stroke(x-.170-.20*(-.24-r.y)-.45*pow(max(-.24-r.y,0.),2.),.010)*smoothstep(-.20,-.27,r.y)*smoothstep(-.50,-.42,r.y);base*=1.-.38*laugh*clamp(abs(uMouth.y)+uMouth.w*.6,0.,1.);
    if(uMarks.x>.5&&r.x>0.){
      /* The pact, in black ink: the draught marks of a hull. A line that comes down through the eye, and the water rising. */
      float cx=r.x-.232-.02*sin(r.y*7.),mark=smoothstep(.016,.010,abs(cx)-.010*smoothstep(.20,.42,r.y)+.024*smoothstep(.40,.56,r.y)+.020*smoothstep(-.40,-.62,r.y))*(step(.19,r.y)+step(r.y,-.115))*step(-.62,r.y)*step(r.y,.56);
      /* Hers: three tears of ink, each one smaller than the last. */
      if(uMarks.x>1.5){mark=0.;for(int i=0;i<3;i++){float k=.050-.011*float(i),yy=-.190-.105*float(i);vec2 q=vec2(r.x-.215-.022*float(i),r.y-yy);mark=max(mark,smoothstep(k*.42,k*.30,abs(q.x)+abs(q.y)*.42));}
        mark=max(mark,smoothstep(.013,.008,abs(r.y-.330-.35*(r.x-.215))+.05*smoothstep(.05,.17,abs(r.x-.215)))*step(abs(r.x-.215),.17));mark=max(mark,smoothstep(.013,.008,abs(r.y-.385-.35*(r.x-.215))+.05*smoothstep(.02,.11,abs(r.x-.215)))*step(abs(r.x-.215),.11));}
      else for(int i=0;i<4;i++){float yy=-.165-.072*float(i),long_=.185-.040*float(i);mark=max(mark,smoothstep(.017,.011,abs(r.y-yy+.10*cx)+.010*smoothstep(long_*.5,long_,cx))*step(-.01,cx)*step(cx,long_));}
      mark*=step(.135,R)*step(.0,r.z)*(1.-.25*step(.62,fine));base=mix(base,vec3(.028,.024,.034),mark);
      float ve=smoothstep(.945,.985,ridge(r.xy*.95+.2))*smoothstep(.34,.15,length(r.xy-vec2(.215,.02)))*step(.1345,R);add+=uIris2*ve*(.55+.25*sin(uTime*2.6));}
    if(uPaint.z<0.)base*=1.-.30*smoothstep(.35,.7,N(r.xy*3.7).a)*smoothstep(-.28,-.42,r.y)*(1.-lips)*(1.-inside);
    shadow=base*vec3(.60,.45,.48);soft=.045;wrap=.06;
  }
  /* A drawn face has simple shadows: its relief is mixed with the one of an egg. */
  n=normalize(mix(n,normalize(vRound),round_));
  float h=(g.b-.5)*.006*(1.-flesh);vec3 dX=dFdx(vWorld),dY=dFdy(vWorld),r1=cross(dY,n),r2=cross(n,dX);float det=dot(dX,r1);
  n=normalize(abs(det)*n-sign(det)*(dFdx(h)*r1+dFdy(h)*r2)+1e-6);
  /* Skin stays skin: it takes only a part of the colour of the light. */
  vec3 key=mix(uKeyLight,vec3(max(uKeyLight.r,max(uKeyLight.g,uKeyLight.b))*.94),.42*flesh);
  /* Two tones with a clean border, as a painted cel; the border bleeds red on skin. */
  float nl=dot(n,uKeyWay)+wrap-(1.-ao)*.62,lit=smoothstep(-soft*.4,soft*1.6,nl),half_=smoothstep(.30,.62,nl);
  vec3 c=mix(shadow*(key*.52+uFillLight*mix(.85,.55,flesh)),base*key*(1.+.22*flesh)*(.92+.16*half_),lit);
  c+=base*vec3(.55,.07,.04)*flesh*exp(-pow((nl-.015)/.045,2.))*.30;
  vec3 back=mix(uFillLight,vec3(dot(uFillLight,vec3(.33))),.35*flesh);c+=base*back*pow(max(dot(n,uFillWay),0.),1.4)*(1.-.6*lit)*(.4+.6*ao)*1.3;
  c*=mix(.42,1.,smoothstep(.05,.75,ao));
  float s=pow(max(dot(n,normalize(uKeyWay+v)),0.),sharp);c+=uKeyLight*gloss*smoothstep(.25,.6,s)*lit*.8;
  float rim=pow(1.-max(dot(n,v),0.),2.6)*smoothstep(-.15,.45,dot(n,normalize(uFillWay*vec3(1.,.2,-.6)))) ;c+=uRimLight*smoothstep(.22,.42,rim)*(.45+.55*ao);
  c+=add;color=vec4(c,1.);vec3 z=normalize(vNormal);form=vec4(z.xy*.5+.5,clamp(vWorld.z*.16+.5,0.,1.),1.);
}`,
};

/** What a look does not say. */
const COMMON = {
  /* Width of the skull, length of the lower face, whether the beard follows the jaw, arch of the brows. */
  uSkull: [1, 1, 0, 1],
  /* Redness, thickness of the brows, trim of the coat (under zero: stubble), size of the iris. */
  uPaint: [0.6, 1, 0, 1],
  /* Whether an eye belongs to a star, tiredness, freckles, whether the hair is a scarf. */
  uMarks: [0, 0, 0, 0],
  uIris2: [0, 0, 0],
  /* Larger eyes, then how much of a child is left in the face. */
  uYoung: [0.14, 0],
  /* Height of the hairline painted on the skull. */
  uLine: 0.6,
};

/** Everyone who has a face. The colours are those of the light they send back, from 0 to 1. */
export const LOOKS = {
  ilan: {
    ...COMMON,
    uSkin: [0.74, 0.5, 0.375],
    uHair: [0.075, 0.055, 0.05],
    uTips: [0.12, 0.085, 0.07],
    uCloth: [0.115, 0.15, 0.2],
    uTrim: [0.95, 0.38, 0.06],
    uIris: [0.17, 0.12, 0.07],
    uIris2: [0.45, 0.85, 1.25],
    uLips: [0.56, 0.29, 0.25],
    uBrowInk: [0.05, 0.035, 0.03],
    uPaint: [0.6, 1.15, -1, 1],
    uMarks: [1, 1, 0, 0],
  },
  nova: {
    ...COMMON,
    uYoung: [0.2, 0.15],
    uLine: 0.56,
    uSkull: [0.95, 1, 0, 0.85],
    uSkin: [0.82, 0.6, 0.5],
    uHair: [0.3, 0.052, 0.035],
    uTips: [0.72, 0.17, 0.05],
    uCloth: [0.2, 0.05, 0.055],
    uTrim: [0.75, 0.7, 0.62],
    uIris: [0.1, 0.17, 0.12],
    uIris2: [1.5, 0.22, 0.08],
    uLips: [0.62, 0.24, 0.23],
    uBrowInk: [0.16, 0.04, 0.03],
    uPaint: [0.75, 0.85, 0.6, 1],
    uMarks: [2, 0.55, 1, 0],
  },
  suri: {
    ...COMMON,
    uYoung: [0.18, 0.1],
    uSkull: [0.97, 1, 0, 1.05],
    uSkin: [0.34, 0.185, 0.12],
    uHair: [0.055, 0.04, 0.045],
    uTips: [0.085, 0.06, 0.065],
    uCloth: [0.1, 0.42, 0.4],
    uTrim: [1, 0.68, 0.22],
    uIris: [0.09, 0.05, 0.03],
    uLips: [0.4, 0.14, 0.13],
    uBrowInk: [0.03, 0.02, 0.02],
    uPaint: [0.45, 0.8, 0.8, 1.05],
    uMarks: [0, 0.3, 0, 0],
  },
  dorn: {
    ...COMMON,
    uLine: 0.6,
    uSkull: [0.96, 1, 0, 0.75],
    uSkin: [0.76, 0.56, 0.47],
    uHair: [0.42, 0.42, 0.45],
    uTips: [0.62, 0.61, 0.62],
    uCloth: [0.065, 0.07, 0.11],
    uTrim: [0.95, 0.66, 0.2],
    uIris: [0.16, 0.24, 0.32],
    uLips: [0.55, 0.2, 0.2],
    uBrowInk: [0.22, 0.2, 0.2],
    uPaint: [0.45, 0.6, 1, 0.95],
    uMarks: [0, 0.7, 0, 0],
  },
  awa: {
    ...COMMON,
    uSkin: [0.31, 0.165, 0.105],
    uHair: [0.1, 0.13, 0.42],
    uTips: [0.95, 0.55, 0.12],
    uCloth: [0.12, 0.2, 0.46],
    uTrim: [1, 0.7, 0.25],
    uIris: [0.08, 0.045, 0.03],
    uLips: [0.36, 0.13, 0.12],
    uBrowInk: [0.05, 0.04, 0.04],
    uPaint: [0.4, 0.7, 0.7, 1.05],
    uMarks: [0, 0.3, 0, 1],
  },
  josue: {
    ...COMMON,
    uLine: 0.58,
    uSkull: [1.04, 1, 1, 0.9],
    uSkin: [0.52, 0.32, 0.215],
    uHair: [0.36, 0.35, 0.35],
    uTips: [0.55, 0.54, 0.53],
    uCloth: [0.25, 0.2, 0.13],
    uTrim: [0.5, 0.42, 0.3],
    uIris: [0.13, 0.09, 0.05],
    uLips: [0.42, 0.22, 0.18],
    uBrowInk: [0.2, 0.18, 0.17],
    uPaint: [0.5, 1.3, 0.4, 0.95],
    uMarks: [0, 0.6, 0, 0],
  },
  lou: {
    ...COMMON,
    uYoung: [0.34, 1],
    uSkull: [0.95, 1.16, 0, 0.8],
    uSkin: [0.83, 0.6, 0.47],
    uHair: [0.15, 0.085, 0.06],
    uTips: [0.24, 0.13, 0.08],
    uCloth: [1, 0.33, 0.04],
    uTrim: [0.9, 0.92, 0.85],
    uIris: [0.17, 0.12, 0.07],
    uLips: [0.68, 0.34, 0.31],
    uBrowInk: [0.1, 0.06, 0.045],
    uPaint: [1, 0.62, 0, 1.18],
    uMarks: [0, 0, 0.7, 0],
  },
};
LOOKS.child = LOOKS.lou;

/** Model of each face, when it does not carry the same name. */
export const MODEL = { child: "lou" };

/**
 * What a mood does. up, in, knit: brows raised, raised near the nose, pulled together. lone: one brow only.
 * lid: upper lids, over zero they come down. low: lower lids. smile: under zero, the corners fall. bare: the
 * upper lip rises. jaw: how much the mouth opens on a vowel. nod, tilt, away: the head. eyes: where they look.
 */
export const MOODS = {
  calm: { smile: 0, jaw: 1 },
  sad: { in: 0.9, lid: 0.16, smile: -0.75, jaw: 0.6, nod: 0.13, tilt: 0.05, eyes: [-0.1, -0.3], pace: 0.75 },
  grief: {
    in: 1.25,
    knit: 0.5,
    lid: 0.3,
    low: 0.12,
    smile: -1.1,
    bare: 0.3,
    jaw: 0.7,
    nod: 0.2,
    tilt: 0.09,
    eyes: [0.1, -0.42],
    pace: 0.6,
  },
  angry: { up: -0.35, knit: 1.25, lid: 0.07, low: 0.1, smile: -0.5, bare: 0.8, jaw: 1.35, nod: 0.09, eyes: [0, 0.05], pace: 1.25 },
  hard: { up: -0.25, knit: 0.7, lid: 0.13, low: 0.06, smile: -0.25, jaw: 0.65, nod: -0.05, eyes: [0, -0.06], pace: 0.9 },
  fear: { up: 1, in: 0.8, knit: 0.35, lid: -0.2, low: -0.05, smile: -0.5, jaw: 0.8, nod: -0.07, eyes: [0.12, 0.06], pupil: 0.3, pace: 1.3 },
  shock: { up: 1.35, lid: -0.24, low: -0.06, smile: -0.1, jaw: 1.25, rest: 0.1, nod: -0.09, eyes: [0, 0.03], pupil: 0.26 },
  smile: { up: 0.2, lid: 0.07, low: 0.16, smile: 0.95, jaw: 0.95, tilt: -0.06, eyes: [0.02, 0] },
  tender: { in: 0.4, lid: 0.12, low: 0.12, smile: 0.5, jaw: 0.75, nod: 0.06, tilt: 0.11, eyes: [0.05, -0.1], pace: 0.8, pupil: 0.52 },
  wry: { lone: 0.9, lid: 0.12, low: 0.08, smile: 0.4, jaw: 0.85, tilt: 0.09, eyes: [0.2, 0] },
  doubt: { lone: 0.75, knit: 0.45, lid: 0.06, low: 0.07, smile: -0.25, jaw: 0.75, tilt: -0.09, eyes: [-0.25, 0.04] },
  tired: { in: 0.35, lid: 0.25, smile: -0.35, jaw: 0.55, nod: 0.11, eyes: [-0.12, -0.24], pace: 0.7 },
  ask: { up: 0.6, in: 0.3, lid: -0.05, jaw: 0.9, nod: -0.03, tilt: -0.05, eyes: [0, 0.02] },
  away: { in: 0.3, lid: 0.13, smile: -0.3, jaw: 0.6, turn: 0.28, nod: 0.05, eyes: [0.55, -0.12], pace: 0.75 },
};

/** Shape of the mouth for each letter: opening, roundness, stretch. */
const SOUNDS = {
  a: [1, 0, 0.15],
  e: [0.55, 0.1, 0.1],
  i: [0.32, 0, 0.45],
  o: [0.62, 0.85, 0],
  u: [0.3, 1, 0],
  y: [0.3, 0.3, 0.3],
  m: [0, 0.1, 0],
  b: [0, 0.1, 0],
  p: [0, 0.1, 0],
  f: [0.12, 0, 0.1],
  v: [0.12, 0, 0.1],
};

/** Angle of the jaw that closes the sculpted lips, then the one of a wide open mouth. */
const JAW = [-0.047, 0.2];

/** Seconds that a spoken letter lasts. */
const LETTER = 0.052;

/** A face at work: it goes from one mood to another, blinks, looks around, and says what it is given. */
export function createFace() {
  const f = {
    who: null,
    t: 0,
    blink: 2,
    words: "",
    said: 0,
    jaw: 0,
    round: 0,
    wide: 0,
    dart: [0, 0],
    next: 1,
    now: {
      up: 0,
      in: 0,
      knit: 0,
      lone: 0,
      lid: 0,
      low: 0,
      smile: 0,
      bare: 0,
      rest: 0,
      nod: 0,
      tilt: 0,
      turn: 0,
      pupil: 0.42,
      ex: 0,
      ey: 0,
    },
    mood: MOODS.calm,
  };

  /**
   * Gives a line to say. words: empty for someone who listens.
   * @param {string} who
   * @param {string} mood
   * @param {string} words
   */
  f.say = (who, mood, words) => {
    const same = f.who === who;
    Object.assign(f, {
      who,
      mood: MOODS[mood] ?? MOODS.calm,
      words: words.normalize("NFD").replace(/[\u0300-\u036f]/g, ""),
      said: 0,
      t: 0,
    });
    // Someone else: the face starts in its mood, without passing through the one of the previous speaker.
    if (!same) f.settle();
    else if (f.blink > 0.4) f.blink = 0.12;
  };

  /** Reaches the mood at once. */
  f.settle = () => {
    for (const k in f.now) f.now[k] = wanted(k);
  };

  const wanted = (k) =>
    k === "ex" ? (f.mood.eyes?.[0] ?? 0) : k === "ey" ? (f.mood.eyes?.[1] ?? 0) : (f.mood[k] ?? (k === "pupil" ? 0.42 : 0));

  /** Whether the words are still being said. */
  f.speaking = () => f.said < f.words.length;

  /**
   * One picture later.
   * @param {number} dt
   * @param {number} time
   */
  f.live = (dt, time) => {
    f.t += dt;
    for (const k in f.now) f.now[k] = chase(f.now[k], wanted(k), k === "nod" || k === "tilt" || k === "turn" ? 3.4 : 8, dt);
    if ((f.blink -= dt) < 0) f.blink = 1.6 + Math.random() * 3.6;
    if ((f.next -= dt) < 0) {
      f.next = 0.5 + Math.random() * 1.8;
      f.dart = Math.random() < 0.45 ? [0, 0] : [(Math.random() - 0.5) * 0.24, (Math.random() - 0.5) * 0.1];
    }
    let [open, round, wide] = [f.mood.rest ?? 0, 0, 0];
    if (f.speaking()) {
      f.said += (dt / LETTER) * (f.mood.pace ?? 1);
      const at = Math.floor(f.said);
      const letter = (f.words[at] ?? " ").toLowerCase();
      // Punctuation closes the mouth, the other consonants keep the shape of the next vowel, smaller.
      if (/[.,;:?!]/.test(letter)) f.said -= (dt / LETTER) * 0.72;
      const sound =
        SOUNDS[letter] ?? (/[a-z]/.test(letter) ? SOUNDS[(f.words[at + 1] ?? " ").toLowerCase()]?.map((v, i) => (i ? v : v * 0.45)) : null);
      [open, round, wide] = sound ?? [0.05, 0, 0];
      open *= f.mood.jaw ?? 1;
    }
    f.jaw = chase(f.jaw, open, 20, dt);
    f.round = chase(f.round, round, 16, dt);
    f.wide = chase(f.wide, wide, 14, dt);
    f.time = time;
  };

  /** What the program needs to draw this instant. */
  f.pose = () => {
    const n = f.now;
    // A lid goes down fast and up slowly.
    const shut = f.blink < 0.16 ? Math.sin(clamp(f.blink / 0.16) * Math.PI) : 0;
    const lid = mix(n.lid - 0.0, 0.5, shut);
    const beat = f.speaking() ? Math.sin(f.said * 0.42) * 0.5 + Math.sin(f.said * 0.19) * 0.5 : 0;
    return {
      uMouth: [mix(JAW[0], JAW[1], clamp(f.jaw, 0, 1.2)), n.smile + f.wide * 0.35, f.round, n.bare + f.jaw * 0.25],
      uLids: [lid, lid, mix(n.low, 0.1, shut), 0],
      uBrow: [n.up + beat * 0.14, n.in, n.knit, n.lone],
      uGaze: [n.ex + f.dart[0], n.ey + f.dart[1], n.pupil, 0],
      uNeck: [
        n.nod + beat * 0.028 + f.jaw * 0.012,
        n.turn + Math.sin(f.time * 0.5) * 0.03 + beat * 0.02,
        n.tilt + Math.sin(f.time * 0.37) * 0.018 + beat * 0.012,
        Math.sin(f.time * 1.5) * 0.008,
      ],
    };
  };
  return f;
}
