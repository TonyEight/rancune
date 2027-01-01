/**
 * Faces that act: the program that moves and paints them, what each person looks like, and what each mood
 * does to a brow, a lid or a mouth.
 *
 * The seven heads are one mesh with seven shapes (people.js), so one set of muscles moves them all, and one point
 * is the same corner of the mouth for everybody. The paint is laid on the average face for that reason: skin,
 * iris, brows and lips stay on their features whatever the face does. Hair and clothes are models of their own.
 */
import { chase, clamp, mix } from "./math.js";
import { LIGHT } from "./shaders.js";

/** Movement of the heads, shared by the picture and by the shadows. The heads come from people.js. */
const MOVE = `
in vec3 aAt;in vec2 aShade;in vec4 aNormal;in vec3 aRest;in float aBind;
uniform mat4 uView,uModel,uSun;uniform float uScale,uHead,uTotal,uMuscle[12];uniform highp sampler2D uMuscles;
uniform vec4 uNeck,uBrow;
invariant gl_Position;
out vec3 vRest,vWorld,vNormal,vRound;out vec2 vShade;out float vKind;out vec3 vSun;
void turn(inout vec2 v,float a){float c=cos(a),s=sin(a);v=vec2(v.x*c-v.y*s,v.x*s+v.y*c);}
vec3 pull(int line,int id){int i=line*int(uTotal)+id;return texelFetch(uMuscles,ivec2(i&1023,i>>10),0).xyz;}
void main(){
  vec3 p=aAt*uScale,n=aNormal.xyz;float kind=aNormal.w,cloth=(1.-uHead)*step(kind,-.4);vRest=uHead>.5?aRest:p;
  /* The hair follows the skull. A beard is fastened to the point of the jaw under it. */
  int id=int(aBind)-1;
  if(id>=0)for(int i=0;i<12;i++){float w=uMuscle[i];if(i==8)w+=max(uBrow.w*sign(vRest.x),0.);
    if(abs(w)>.002){vec3 d=pull(2*i,id);p+=w*d;n+=w*pull(2*i+1,id);
      /* A lid turns around the ball: halfway, a straight line would cut through it. */
      if(i==5)p+=normalize(vec3(abs(vRest.x),vRest.yz)-vec3(.216,.018,.405))*vec3(sign(vRest.x),1.,1.)*length(d)*.9*w*(1.-w);}}
  /* The head turns on its neck, the coat stays. */
  float h=smoothstep(-1.12,-.70,vRest.y)*(1.-cloth);vec3 v=p-vec3(0.,-.72,-.16);
  turn(v.yz,uNeck.x*h);turn(n.yz,uNeck.x*h);turn(v.zx,uNeck.y*h);turn(n.zx,uNeck.y*h);turn(v.xy,uNeck.z*h);turn(n.xy,uNeck.z*h);
  vec3 egg=vec3(vRest.x*1.25,(vRest.y-.05)*.45,vRest.z+.12);turn(egg.yz,uNeck.x*h);turn(egg.zx,uNeck.y*h);turn(egg.xy,uNeck.z*h);vRound=mat3(uModel)*egg;
  p=v+vec3(0.,-.72,-.16);p.y+=uNeck.w*smoothstep(-1.7,-.9,p.y);
  vec4 at=uModel*vec4(p,1.);vWorld=at.xyz;vNormal=mat3(uModel)*n;vShade=aShade;vKind=kind;
  vSun=(uSun*vec4(vWorld+normalize(vNormal)*.020*length(uModel[0].xyz),1.)).xyz;gl_Position=uView*at;
}`;

/** Names of the locations of the program. */
const PLACES = ["aAt", "aShade", "aNormal", "aRest", "aBind"];

/** What is cut out of a face: ears under long hair, the chest under the coat, and lashes one by one. */
const CUT = `bool cut(vec3 r,float kind){float x=abs(r.x);if(uHead<.5)return false;
  if(kind<.5)return r.y<-1.42||uSkull.x<.5&&x>.50&&r.z<.12&&r.y>-.40&&r.y<.30;
  return kind>6.5&&length(vec3(x,r.y,r.z)-vec3(.216,.018,.405))>.128+.055*uLash-abs(fract(x*38.)-.5)*.030;}
`;

/**
 * How far each point is, and nothing else: for the light first, then for the eye. The painting is long, so it only
 * happens where this pass has left the nearest point.
 */
export const FACE_DEPTH = {
  attributes: PLACES,
  vertex: MOVE,
  fragment: `
in vec3 vRest;in float vKind;uniform vec2 uSkull;uniform float uLash,uHead;
${CUT}void main(){if(cut(vRest,vKind))discard;}`,
};

/** Program of the busts. Whatever is painted on a face is placed on the average face of people.js. */
export const FACE = {
  attributes: PLACES,
  vertex: MOVE,
  fragment: `${LIGHT}
precision highp sampler2DShadow;precision mediump sampler2DArray;uniform sampler2DArray uMatters;
in vec3 vRest,vWorld,vNormal,vRound,vSun;in vec2 vShade;in float vKind;
uniform vec3 uEye,uKeyWay,uKeyLight,uFillWay,uFillLight,uRimLight;uniform float uTime;
uniform vec3 uSkin,uHair,uTips,uCloth,uTrim,uIris,uIris2,uLips,uBrowInk;
uniform vec3 uInk;uniform vec2 uSkull;uniform vec4 uLids,uBrow,uPaint,uGaze,uMarks;uniform float uGone,uChild,uCrease,uLine,uLash,uHead,uSlot;uniform sampler2DShadow uShade;
layout(location=0) out vec4 color;layout(location=1) out vec4 form;
${CUT}float stroke(float d,float w){return smoothstep(w,w*.25,abs(d));}
/* Strokes side by side. a: across them, one unit for each; w: how thick, up to a half. They fade when too thin to be drawn. */
float hatch(float a,float w){float f=fwidth(a);return smoothstep(w+f*.7,w-f*.7,abs(fract(a)-.5))*step(.001,w)*smoothstep(.55,.25,f);}
/* Share of the light stopped by the rest of the person: hair on the brow, nose on the cheek, chin on the neck. */
float veil(){vec3 q=vSun*.5+.5;if(any(lessThan(q,vec3(.01)))||any(greaterThan(q,vec3(.99))))return 0.;q.x=(q.x+uSlot)*.5;q.z-=.0065;float s=0.;
  float turn_=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)*TAU;
  for(int i=0;i<12;i++){float a=float(i)*2.4+turn_,d=sqrt((float(i)+.5)/12.);s+=texture(uShade,q+vec3(cos(a)*d*.0032,sin(a)*d*.0064,0.));}return 1.-s/12.;}
void main(){
  /* What Blender has made for people: pores on skin, hair by hair on hair, threads on clothes. Read first, where every point still counts. */
  float layer=uHead>.5?vKind<.5&&vRest.y>.30?9.:8.:vKind>.5?9.:5.;vec2 skull_=vec2(atan(vRest.x,vRest.y+.25)*2.6,vRest.z*.55),beard=vec2(atan(vRest.x,vRest.z+.25)*2.6,vRest.y*.55),ribbon_=vec2(vShade.y*.20+floor(vRest.x*7.)*.13,(vKind-.6)*1.6);
  vec3 grain=texture(uMatters,vec3(uHead<.5&&vKind>.585?ribbon_:layer>8.5?mix(beard,skull_,step(-.05,vRest.y)):layer<5.5?vRest.xy*3.1+vRest.z*vec2(1.3,.7):vec2(vRest.x+vRest.z*.45,vRest.y+vRest.z*.15)*3.2,layer)).rgb;
  vec3 pores=layer>8.5&&uHead>.5?texture(uMatters,vec3(vec2(vRest.x+vRest.z*.45,vRest.y+vRest.z*.15)*3.2,8.)).rgb:grain;
  if(cut(vRest,vKind))discard;
  vec3 r=vRest,n=normalize(vNormal),v=normalize(uEye-vWorld);float way=r.x<0.?-1.:1.,x=abs(r.x),ao=vShade.x;
  vec3 e=vec3(x,r.y,r.z)-vec3(.216,.018,.405);float R=length(e);
  bool head=uHead>.5,hair=!head&&vKind>.5,cloth=!head&&vKind<-.4,ball=head&&vKind>5.5&&vKind<6.5;
  /* A face that was sold: somebody has wiped it with the flat of the hand, and the skin is smooth underneath. */
  float gone=0.;vec3 wiped=vec3(0.);
  if(uGone>0.&&head&&r.z>.05){float b=N(vec2(r.x*.10+r.y*.05,r.y*.62-r.x*.12)).a,b2=N(vec2(r.x*.05,r.y*1.9-r.x*.36+.3)).b;
    gone=uGone*smoothstep(1.03,.84,length(vec2(x/.56,(r.y+.07)/.60))+.22*(b-.5));
    wiped=mix(uSkin,vec3(dot(uSkin,vec3(.4))),.45)*(.74+.34*b+.16*b2)*(uKeyLight*(.30+.62*clamp(dot(normalize(vec3(r.x*.9,r.y*.5,.75)),uKeyWay)+.25,0.,1.))+uFillLight*.45);}
  if(gone>.5&&(ball||vKind>.5)){color=vec4(wiped,1.);form=vec4(normalize(vNormal).xy*.5+.5,clamp(vWorld.z*.16+.5,0.,1.),.86);return;}
  /* Lashes: ink, cut in points. */
  if(head&&vKind>6.5){color=vec4(uBrowInk*.12,1.);form=vec4(normalize(vNormal).xy*.5+.5,clamp(vWorld.z*.16+.5,0.,1.),.86);return;}
  vec4 g=N(r.xy*.55+.13)*.6+N(r.zy*.55+.4)*.4;float fine=N(r.xy*2.3).a*.5+N(r.zy*2.3+.2).a*.5;
  vec3 base,shadow,add=vec3(0.);float roots=9.,gloss_=0.,round_=0.,gloss=0.,sharp=20.,soft=.10,wrap=0.,flesh=0.;
  if(ball){
    /* The eye is painted on its ball: white, iris with its fibres, pupil, then the light it catches. */
    vec3 look=normalize(vec3(uGaze.x*way,uGaze.y,1.));look.x+=.03;vec3 dir=e/R;float a=length(dir-normalize(look));
    float I=.42*uPaint.w,P=uGaze.z*I;vec2 f=(dir-look).xy;float an=atan(f.y,f.x)/TAU;
    float fib=N(vec2(an*4.,a*.9)).b;vec3 iris=mix(uIris,uIris*2.6+.05,smoothstep(.2,.95,fib)*smoothstep(I,P,a)+.35*smoothstep(-.02,-.2,f.y));
    bool own=uMarks.x>.5&&way*uMarks.x>.0&&r.x>0.;if(own)iris=uIris2*(.5+1.2*fib);
    iris*=1.-.80*smoothstep(I*.78,I,a);float pupil=own?length(f*vec2(3.4,.75)):a;
    iris*=smoothstep(P*.88,P*1.08,own?pupil*1.1:pupil);
    vec3 white=vec3(.80,.77,.74)*(1.-.45*smoothstep(.10,.34,abs(e.x+.01))-.18*smoothstep(-.02,-.07,e.y))*mix(vec3(1.),vec3(.92,.62,.58),.30*smoothstep(.6,1.,x/.36)+.35*uMarks.y);
    if(own)white=vec3(.05,.045,.055);
    base=mix(white,iris,smoothstep(I*1.03,I*.97,a));
    /* The upper lid throws its shadow on the ball. */
    float edge=.30-uLids.x;float over=smoothstep(edge,edge-.20,atan(e.y,e.z));base*=.34+.66*over;
    vec3 c=base*(uKeyLight*(.35+.65*clamp(dot(n,uKeyWay)+.35,0.,1.))+uFillLight*.5);
    float hi=smoothstep(.115,.085,length(dir-normalize(vec3(way*uGaze.x*.5+way*-.16,.17,1.))))+.5*smoothstep(.06,.035,length(dir-normalize(vec3(way*.17,-.15,1.))));
    c+=vec3(1.5,1.5,1.45)*hi*(own?.5:1.)*step(.02,over);if(own)c+=uIris2*1.5*smoothstep(I,P,a)*(.4+fib);
    color=vec4(c,1.);form=vec4(normalize(vNormal).xy*.5+.5,clamp(vWorld.z*.16+.5,0.,1.),1.);return;
  }
  /* Shaved or tight hair is painted on the skull, down to its own line. */
  if(head&&vKind<.5&&uMarks.w<.5){float line=max(uLine-.92*x*x-1.3*max(.24-r.z,0.),mix(-.40,-.06,smoothstep(-.34,.06,r.z)))+.03*(N(vec2(r.x*2.8+r.z*2.,.3)).a-.5);roots=line-r.y;hair=r.y>line+.02*fine&&(x<.505||length(vec2((r.z+.15)/.27,(r.y+.06)/.19))>1.);}
  if(hair){
    if(head)ao=max(ao,.86);
    /* Strands: noise stretched along the lock, two sheens, tips of another colour. */
    /* A ribbon knows its own way: across it, and along it. */
    bool ribbon=!head&&vKind>.585;float along=(vKind-.6)/.4,across=vShade.y-.5;
    vec2 lock=head||!ribbon?vec2(r.x*2.2,r.z*.10+r.y*.12):vec2(across*.42+r.x*.35,along*.14+r.z*.05);
    float s=mix(N(lock).a*.6+N(lock*vec2(2.4,1.6)+.3).b*.4,.30+.42*grain.r+.12*grain.b,ribbon?.55:.92);if(uMarks.w>.5)s=.5+.28*sin((r.y*60.+r.x*14.)+g.r*5.)*.35+.35*(fine-.5);
    base=mix(uHair,uTips,uMarks.w>.5?smoothstep(.52,.6,N(r.xy*.8+r.z*.3).r)*.8:smoothstep(-.1,-.75,r.y)*.9)*(.55+.95*s)*(uMarks.w>.5?1.:.72+.42*grain.g);if(ribbon)base*=mix(.62,1.08,smoothstep(.5,.30,abs(across)))*(.74+.26*smoothstep(0.,.3,along));shadow=base*vec3(.20,.22,.32);
    float band=dot(n,normalize(uKeyWay+v));gloss_=s;gloss=(uMarks.w>.5?.10:ribbon?.85:.35)*smoothstep(.50,.60,s*.90+g.a*.10-.10*abs(across))*(.6+.8*s);sharp=ribbon?9.:14.;add=uFillLight*pow(max(dot(n,normalize(uFillWay+v)),0.),12.)*s*.5;soft=.16;wrap=.12+.0*band;
  }else if(cloth){
    float weave=.62+.62*grain.r;base=mix(uCloth,uTrim,abs(uPaint.z)*smoothstep(.012,.0,abs(x-.30-.10*(r.y+1.2))-.010)*step(r.y,-1.06)*step(0.,r.z));
    base*=weave*(.65+.6*g.g)*(1.-.25*smoothstep(.55,.75,g.b));shadow=base*vec3(.13,.14,.22);gloss=.10;sharp=9.;soft=.05;
    /* Two rows of stitches along the trim. */
    float hem=x-.30-.10*(r.y+1.2),sewn=max(stroke(hem-.030,.0045),stroke(hem+.030,.0045))*step(r.y,-1.06)*step(0.,r.z),dash=smoothstep(.36,.30,abs(fract((r.y+x*.8)*26.)-.5));
    base*=1.-.35*sewn;base=mix(base,uTrim*.55+uCloth*.5,sewn*dash*.85);
    if(vShade.y>.5){base=uTrim;gloss=.9;}
  }else if(!head){base=uTrim;shadow=base*.35;gloss=1.4;sharp=40.;}
  else if(vKind>.5){
    /* Inside the mouth: teeth, tongue, then the dark. */
    bool tooth=vKind>2.5&&vKind<4.5;float gap_=smoothstep(.40,.50,abs(fract(x*29.*(1.-.6*x)+.5)-.5));
    base=tooth?vec3(.92,.88,.80)*(1.-.30*gap_):vKind>4.5?vec3(.50,.17,.16):vec3(.16,.025,.03);shadow=base*vec3(.55,.42,.44);soft=.2;gloss=tooth?.25:.12;wrap=tooth?.45:.1;ao=tooth?.85:mix(.62,ao,.4);}
  else{
    flesh=1.;round_=.06*smoothstep(-.85,-.6,r.y);base=uSkin;
    /* Blood under the skin: nose, cheeks, ears, lids. Then pores, freckles, tired eyes. */
    float blood=.55*exp(-(x*x/.012+pow((r.y+.215)/.075,2.)))+.55*exp(-(pow((x-.29)/.13,2.)+pow((r.y+.17)/.11,2.)))+.6*smoothstep(.47,.56,x)*step(r.y,.25)+.25*smoothstep(.21,.13,R);
    base=mix(base,base*vec3(1.10,.70,.64),blood*uPaint.x);
    /* Three bands, as painters see a face: golden on the brow, red in the middle, cold around the mouth. */
    base*=mix(vec3(1.),vec3(1.03,1.01,.90),smoothstep(.20,.42,r.y));base*=mix(vec3(1.),vec3(.92,.965,1.02),smoothstep(-.34,-.52,r.y)*(1.-smoothstep(-.70,-.80,r.y)));
    float worn_=clamp(1.-.55*uLash-.8*uChild,0.,1.),pore=N(r.xy*4.6+r.z*.7).a,mottle=N(r.xy*.9+.6).g;base*=(.93+.05*pore+.035*mottle)*mix(1.,.72+.44*pores.r,.45+.55*worn_);base=mix(base,base*vec3(1.05,.84,.78),.40*pores.b);
    /* The first hairs come out of the skin one by one. */
    float need=mix(.18,.82,clamp(roots/.095,0.,1.)),tuft=smoothstep(need,need+.12,N(vec2(r.x*7.+r.z*5.,r.y*.55)).a)*step(roots,.12)*step(-.02,roots);base=mix(base,uHair*.75,tuft*(1.-uMarks.w));
    float dots=smoothstep(.70,.78,N(r.xy*1.7+.3).a)*exp(-(pow((x-.20)/.20,2.)+pow((r.y+.13)/.10,2.)));base*=1.-.35*dots*uMarks.z;
    float bag=exp(-(pow((x-.205)/.10,2.)+pow((r.y+.075)/.035,2.)));base*=1.-vec3(.22,.30,.24)*bag*uMarks.y;
    /* Lips, and the dark of the mouth behind them. */
    float line=-.462-.3*x*x,ly=r.y-line,lw=sqrt(clamp(1.-pow(x/.166,2.),0.,1.));
    float bow=.066+.009*exp(-pow((x-.036)/.022,2.))-.008*exp(-pow(x/.014,2.));
    float lipU=smoothstep(bow*lw,bow*lw*.86,ly)*step(0.,ly),lipL=smoothstep(.078*lw,.064*lw,-ly)*step(ly,0.),lips=(lipU+lipL)*step(.40,r.z)*step(x,.166);
    base=mix(base,uLips*(lipU>.0?.72:1.06)*(.9+.2*N(vec2(x*5.,r.y*.8)).a),lips*.80);
    /* Skin shines where it is stretched: ridge and tip of the nose, cheekbones, brow, lower lip. */
    float tight=exp(-(x*x/.0012+pow((r.y+.10)/.15,2.)))+.8*exp(-(pow((x-.30)/.10,2.)+pow((r.y+.09)/.05,2.)))+.5*exp(-(x*x/.030+pow((r.y-.36)/.10,2.)));
    gloss=(.05+.42*tight)*(.25+1.15*pores.g)*(1.-lips)+.50*lipL*lips*smoothstep(.35,.6,N(vec2(x*5.,r.y*.8)).a);sharp=20.;
    /* Under the nose and under the lower lip, a drawn shadow. */
    float pit=smoothstep(1.,.35,length(vec3(x-.068,r.y+.283,r.z-.60)/vec3(.034,.024,.060)));base*=1.-.80*pit;
    base*=1.-.30*exp(-(x*x/.0075+pow((ly+.100)/.018,2.)))*step(.40,r.z);
    /* Brows, drawn hair by hair. */
    float bt=clamp((x-.055)/.355,0.,1.),by=.128+.098*sin(bt*2.25)*uSkull.y-.030*bt*bt,bw=uPaint.y*(.052-.038*bt)*smoothstep(-.06,.14,bt);
    float hairs=N(vec2(x*3.4-r.y*3.0,r.y*1.6+x*.9)).a*.5+N(vec2(x*7.-r.y*6.,r.y*2.+x)).a*.5;float brow=smoothstep(bw,bw*.45,abs(r.y-by)+.022*(.25+.75*min(uPaint.y,1.))*(hairs-.5))*smoothstep(.045,.085,x-.05*(r.y-.13)+.02*(hairs-.5))*step(x,.42)*step(.25,r.z);
    base=mix(base,uBrowInk*.7,brow);
    /* The edge of the lids, the fold above, and a lid slightly made up. */
    float dx=x-.230,top=r.y-(.046-4.2*dx*dx),low_=r.y-(-.023+3.2*(x-.222)*(x-.222)),near=step(.40,r.z)*smoothstep(.115,.095,abs(dx));
    float rimU=smoothstep(.007+.009*uLash,.002+.006*uLash,abs(top-.003-.004*uLash)),rimL=.55*smoothstep(.007,.002,abs(low_+.002))*smoothstep(-.03,.05,dx);
    base=mix(base,uBrowInk*.30,near*max(rimU,rimL));
    base*=1.-.42*near*stroke(top-.034+.6*max(dx,0.)*.1,.0062)*smoothstep(-.085,-.03,dx);
    base*=1.-vec3(.20,.32,.28)*uLash*near*smoothstep(.0,.012,top)*smoothstep(.052,.022,top);
    /* What an emotion folds: the brow, between the eyes, beside the mouth. */
    float worn=clamp(1.-.75*uLash-.8*uChild+.55*uMarks.y,0.,1.),lift=max(uBrow.x+uBrow.y*.6,0.)*worn,fold=0.;for(int i=0;i<3;i++)fold=max(fold,stroke(r.y-.315-.062*float(i)-.012*sin(r.x*9.+float(i)),.0075)*smoothstep(.34,.12,x));base*=1.-.42*fold*clamp(lift,0.,1.);
    base*=1.-.60*stroke(x-.040-.03*(r.y-.17),.0075)*smoothstep(.055,.02,abs(r.y-.165))*clamp(uBrow.z,0.,1.);
    float laugh=stroke(x-.170-.20*(-.24-r.y)-.45*pow(max(-.24-r.y,0.),2.),.010)*smoothstep(-.20,-.27,r.y)*smoothstep(-.50,-.42,r.y);base*=1.-.38*worn*laugh*uCrease;
    if(uMarks.x>.5&&r.x>0.){
      /* The pact, in black ink: the draught marks of a hull. A line that comes down through the eye, and the water rising. */
      float cx=r.x-.232-.02*sin(r.y*7.),mark=smoothstep(.016,.010,abs(cx)-.010*smoothstep(.20,.42,r.y)+.024*smoothstep(.40,.56,r.y)+.020*smoothstep(-.40,-.62,r.y))*(step(.19,r.y)+step(r.y,-.115))*step(-.62,r.y)*step(r.y,.56);
      /* Hers: three tears of ink, each one smaller than the last. */
      if(uMarks.x>1.5){mark=0.;for(int i=0;i<3;i++){float k=.050-.011*float(i),yy=-.190-.105*float(i);vec2 q=vec2(r.x-.215-.022*float(i),r.y-yy);mark=max(mark,smoothstep(k*.42,k*.30,abs(q.x)+abs(q.y)*.42));}
        mark=max(mark,smoothstep(.013,.008,abs(r.y-.330-.35*(r.x-.215))+.05*smoothstep(.05,.17,abs(r.x-.215)))*step(abs(r.x-.215),.17));mark=max(mark,smoothstep(.013,.008,abs(r.y-.385-.35*(r.x-.215))+.05*smoothstep(.02,.11,abs(r.x-.215)))*step(abs(r.x-.215),.11));}
      else for(int i=0;i<4;i++){float yy=-.165-.072*float(i),long_=.185-.040*float(i);mark=max(mark,smoothstep(.017,.011,abs(r.y-yy+.10*cx)+.010*smoothstep(long_*.5,long_,cx))*step(-.01,cx)*step(cx,long_));}
      mark*=step(.0,r.z)*(1.-.25*step(.62,fine));base=mix(base,vec3(.028,.024,.034),mark);
      float ve=smoothstep(.945,.985,ridge(r.xy*.95+.2))*smoothstep(.34,.15,length(r.xy-vec2(.215,.02)));add+=uIris2*ve*(.55+.25*sin(uTime*2.6));}
    if(uPaint.z<0.)base*=1.-vec3(.30,.27,.22)*(.55+.9*smoothstep(.40,.68,N(vec2(r.x*8.,r.y*5.)).a))*smoothstep(-.28,-.42,r.y)*(1.-lips);
    /* The ink of an emotion: strokes under tired eyes, a shade that falls from the brow, blood on the cheeks. */
    float by_hand=.10*(g.g-.5),young=1.-.6*uChild,bare_=1.-lips;
    float under=smoothstep(1.,.35,length(vec2((x-.222)/.105,(r.y+.088+.10*(x-.222))/.040)));
    base*=1.-vec3(.50,.58,.56)*hatch((x*1.0+r.y*.55)*36.+by_hand*4.,.24*under)*uInk.x*young;
    float col=r.x*19.+by_hand*2.,end_=.25-.24*fract(sin(floor(col)*12.99)*43758.5);
    float gloom=hatch(col,.62*smoothstep(end_-.02,end_+.30,r.y))*smoothstep(.0,.25,r.z);
    base*=1.-vec3(.50,.52,.42)*gloom*uInk.y*young;
    float cheek=smoothstep(1.,.45,length(vec2((x-.315)/.105,(r.y+.165)/.052)));
    base=mix(base,base*vec3(.94,.40,.34),hatch((x*1.0-r.y*.62)*27.+by_hand*4.,.22*cheek)*uInk.z*bare_);
    shadow=base*vec3(.60,.45,.48);soft=.065;wrap=.06;
  }
  /* Hardly any of the egg is left in the relief: a face is only real with its own hollows. */
  n=normalize(mix(n,normalize(vRound),round_));
  float h=hair?(grain.g-.5)*.011*(1.-step(.5,uMarks.w)):cloth?(g.b-.5)*.006+(grain.g-.5)*.0035:mix((g.b-.5)*.006,(pores.g-.5)*.012+(N(r.xy*6.+r.z).a-.5)*.004,flesh);vec3 dX=dFdx(vWorld),dY=dFdy(vWorld),r1=cross(dY,n),r2=cross(n,dX);float det=dot(dX,r1);
  n=normalize(abs(det)*n-sign(det)*(dFdx(h)*r1+dFdy(h)*r2)+1e-6);
  /* Skin stays skin: it takes only a part of the colour of the light. */
  vec3 key=mix(uKeyLight,vec3(max(uKeyLight.r,max(uKeyLight.g,uKeyLight.b))*.94),.42*flesh);
  /* Clothes, scarves and metal keep two tones with a clean border, as a painted cel. Skin and hair have a light of their own. */
  float drop=veil()*(head&&vKind>.5?.35:1.);
  float nl=mix(dot(n,uKeyWay)+wrap-(1.-ao)*.62,-.3,drop),lit=smoothstep(-soft*.4,soft*1.6,nl),half_=smoothstep(.30,.62,nl);
  vec3 H=normalize(uKeyWay+v),c;float raw=dot(n,uKeyWay),nh=max(dot(n,H),0.),nv=max(dot(n,v),0.),fres=.04+.96*pow(1.-max(dot(v,H),0.),5.);
  if(flesh>.5){
    /* Light goes through skin: red travels furthest, so the border of a shadow is warm and never sharp. */
    vec3 far_=vec3(.48,.30,.23),in_=clamp((raw+far_)/(1.+far_),0.,1.);in_*=in_*(1.35-.35*in_);vec3 let_=pow(vec3(1.-drop),vec3(.62,.85,.95));
    vec3 hollow=pow(vec3(clamp(ao*1.04,0.,1.)),vec3(.8,1.1,1.2));
    vec3 white_=vec3(dot(key,vec3(.33)));vec3 sun=mix(key,white_,.55)*1.62,air=mix(uFillLight,vec3(dot(uFillLight,vec3(.33))),.35);
    float side=clamp(dot(n,uFillWay)*.5+.5,0.,1.),up=n.y*.5+.5;
    c=base*(sun*in_*let_*(.45+.55*hollow)+air*hollow*(.18+.85*side*side)+white_*vec3(.27,.26,.27)*hollow*(.45+.75*up));
    /* Oil on skin: a wide veil, then small lights broken by the pores. */
    float oil=(.20+gloss*.8)*(.55+.9*pores.g);vec3 shine=sun*let_*smoothstep(0.,.25,raw);
    c+=shine*oil*(pow(nh,14.)*.10+pow(nh,70.)*.34)*(1.+8.*fres);c+=air*pow(1.-nv,4.)*.30*hollow*side;
    c+=base*vec3(.9,.16,.08)*pow(clamp(-raw*.5+.5,0.,1.),2.)*smoothstep(.42,.56,x)*step(r.y,.3)*key*.6;
  }else if(hair&&uMarks.w<.5){
    float a_=!head&&vKind>.585?vShade.y:r.x*3.;vec3 fall=r-vec3(0.,.80,-.10);vec3 T=normalize(fall-n*dot(fall,n)+1e-4);
    float strand=N(vec2(a_*2.1+r.x*1.7,r.y*.10+r.z*.06)).a,strand2=N(vec2(a_*5.3+r.x*3.,r.y*.16)).b;
    vec3 T1=normalize(T+n*(.10+.34*(strand-.5))),T2=normalize(T+n*(-.14+.40*(strand2-.5)));
    float s1=sqrt(max(1.-pow(dot(T1,H),2.),0.)),s2=sqrt(max(1.-pow(dot(T2,H),2.),0.)),open_=1.-drop;
    vec3 tone=base*(.62+.42*strand)*(.86+.28*strand2);float wrap_=clamp(raw*.65+.35,0.,1.);
    c=tone*(key*wrap_*open_*1.25+mix(uFillLight,vec3(dot(uFillLight,vec3(.33))),.5)*(.25+.6*max(dot(n,uFillWay),0.))+.05)*(.25+.75*ao*ao);
    c*=1.-.93*engrave(clamp((strand*.6+strand2*.4-.5)*2.1+.5,0.,1.),clamp(1.02-wrap_*open_*(.35+.65*ao),0.,1.));
    c+=(mix(key,vec3(dot(key,vec3(.33))),.6)*.20*pow(s1,60.)+(base*1.1+.02)*key*pow(s2,18.))*open_*smoothstep(-.1,.3,raw)*(.4+.6*ao)*(.35+1.2*strand*strand2);
  }else c=mix(shadow*(key*.52+mix(uFillLight,vec3(dot(uFillLight,vec3(.33))),.45*flesh)*mix(.85,.55,flesh)),base*key*(1.+.22*flesh)*(.80+.24*half_),lit);
  if(cloth)c*=1.-.90*rows((r.x*.70-r.y*.72+r.z*.4)*17.,clamp(.95-smoothstep(-.45,.55,nl)*(.4+.6*ao),0.,1.));
  float inner=(head?vKind>.5:vKind>.5&&vKind<.585&&!gl_FrontFacing)?.12:1.;
  vec3 back=inner*mix(uFillLight,vec3(dot(uFillLight,vec3(.33))),.35*flesh+(hair?.45:0.));c+=(flesh>.5||hair&&uMarks.w<.5?0.:1.)*base*back*pow(max(dot(n,uFillWay),0.),1.4)*(1.-.6*lit)*(.4+.6*ao)*1.3;
  c*=flesh>.5||hair&&uMarks.w<.5?1.:mix(.42,1.,smoothstep(.05,.75,ao));
  float s=pow(max(dot(n,normalize(uKeyWay+v)),0.),sharp);c+=(flesh>.5||hair&&uMarks.w<.5?0.:1.)*uKeyLight*gloss*smoothstep(.25,.6,s)*lit*.8;
  float rim=pow(1.-max(dot(n,v),0.),2.6)*smoothstep(-.15,.45,dot(n,normalize(uFillWay*vec3(1.,.2,-.6)))) ;c+=(flesh>.5?.35:hair?.5:1.)*inner*uRimLight*smoothstep(.10,.85,rim)*(.45+.55*ao)*(hair?.12+.55*smoothstep(.45,.70,gloss_):1.);
  c+=hair&&uMarks.w<.5?vec3(0.):add;c=mix(c,wiped,gone);color=vec4(c,1.);vec3 z=normalize(vNormal);form=vec4(z.xy*.5+.5,clamp(vWorld.z*.16+.5,0.,1.),flesh>.0?.86:1.);
}`,
};

/** What a look does not say. */
const COMMON = {
  /* Whether the ears show, arch of the brows. */
  uSkull: [1, 1],
  /* Redness, thickness of the brows, trim of the coat (under zero: stubble), size of the iris. */
  uPaint: [0.6, 1, 0, 1],
  /* Whether an eye belongs to a star, tiredness, freckles, whether the hair is a scarf. */
  uMarks: [0, 0, 0, 0],
  uIris2: [0, 0, 0],
  /* How much of a child is left in the face. */
  uChild: 0,
  /* Whether the face was sold: nothing is left of it. */
  uGone: 0,
  /* Height of the hairline painted on the skull. */
  uLine: 0.55,
  /* Length of the lashes. */
  uLash: 0,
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
    uChild: 0.12,
    uLine: 0.56,
    uLash: 1,
    uSkull: [0, 0.82],
    uSkin: [0.8, 0.55, 0.45],
    uHair: [0.3, 0.052, 0.035],
    uTips: [0.72, 0.17, 0.05],
    uCloth: [0.2, 0.05, 0.055],
    uTrim: [0.75, 0.7, 0.62],
    uIris: [0.1, 0.17, 0.12],
    uIris2: [1.5, 0.22, 0.08],
    uLips: [0.7, 0.2, 0.2],
    uBrowInk: [0.16, 0.04, 0.03],
    uPaint: [0.95, 0.64, 0, 1.1],
    uMarks: [2, 0.2, 0.6, 0],
  },
  suri: {
    ...COMMON,
    uChild: 0.1,
    uLash: 0.75,
    uSkull: [1, 1.05],
    uSkin: [0.34, 0.185, 0.12],
    uHair: [0.055, 0.04, 0.045],
    uTips: [0.085, 0.06, 0.065],
    uCloth: [0.1, 0.42, 0.4],
    uTrim: [1, 0.68, 0.22],
    uIris: [0.09, 0.05, 0.03],
    uLips: [0.29, 0.1, 0.09],
    uBrowInk: [0.03, 0.02, 0.02],
    uPaint: [0.45, 0.62, 0.8, 1.08],
    uMarks: [0, 0.3, 0, 0],
  },
  dorn: {
    ...COMMON,
    uLine: 0.56,
    uLash: 0.45,
    uSkull: [1, 0.85],
    uSkin: [0.7, 0.5, 0.41],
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
    uChild: 0.05,
    uLash: 0.5,
    uSkin: [0.31, 0.165, 0.105],
    uHair: [0.1, 0.13, 0.42],
    uTips: [0.95, 0.55, 0.12],
    uCloth: [0.12, 0.2, 0.46],
    uTrim: [1, 0.7, 0.25],
    uIris: [0.08, 0.045, 0.03],
    uLips: [0.26, 0.1, 0.09],
    uBrowInk: [0.05, 0.04, 0.04],
    uPaint: [0.4, 0.7, 0.7, 1.05],
    uMarks: [0, 0.3, 0, 1],
  },
  josue: {
    ...COMMON,
    uLine: 0.53,
    uSkull: [1, 0.9],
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
    uChild: 1,
    uSkull: [0, 0.8],
    uSkin: [0.78, 0.54, 0.41],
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
  sad: {
    weary: 0.45,
    gloom: 0,
    flush: 0.2,
    in: 0.9,
    lid: 0.16,
    smile: -0.75,
    jaw: 0.6,
    nod: 0.13,
    tilt: 0.05,
    eyes: [-0.1, -0.3],
    pace: 0.75,
  },
  grief: {
    weary: 0.95,
    gloom: 0.15,
    flush: 0.55,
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
  angry: {
    weary: 0.8,
    gloom: 0.6,
    flush: 0,
    up: -0.35,
    knit: 1.25,
    lid: 0.07,
    low: 0.1,
    smile: -0.5,
    bare: 0.8,
    jaw: 1.35,
    nod: 0.09,
    eyes: [0, 0.05],
    pace: 1.25,
  },
  hard: {
    weary: 0.45,
    gloom: 0.35,
    flush: 0,
    up: -0.25,
    knit: 0.7,
    lid: 0.13,
    low: 0.06,
    smile: -0.25,
    jaw: 0.65,
    nod: -0.05,
    eyes: [0, -0.06],
    pace: 0.9,
  },
  fear: {
    weary: 0.75,
    gloom: 0.85,
    flush: 0,
    up: 1,
    in: 0.8,
    knit: 0.35,
    lid: -0.2,
    low: -0.05,
    smile: -0.5,
    jaw: 0.8,
    nod: -0.07,
    eyes: [0.12, 0.06],
    pupil: 0.3,
    pace: 1.3,
  },
  shock: {
    weary: 0.55,
    gloom: 0.4,
    flush: 0,
    up: 1.35,
    lid: -0.24,
    low: -0.06,
    smile: -0.1,
    jaw: 1.25,
    rest: 0.1,
    nod: -0.09,
    eyes: [0, 0.03],
    pupil: 0.26,
  },
  smile: { weary: 0, gloom: 0, flush: 0.55, up: 0.2, lid: 0.07, low: 0.16, smile: 0.95, jaw: 0.95, tilt: -0.06, eyes: [0.02, 0] },
  tender: {
    weary: 0,
    gloom: 0,
    flush: 0.5,
    in: 0.4,
    lid: 0.12,
    low: 0.12,
    smile: 0.5,
    jaw: 0.75,
    nod: 0.06,
    tilt: 0.11,
    eyes: [0.05, -0.1],
    pace: 0.8,
    pupil: 0.52,
  },
  wry: { weary: 0.2, gloom: 0, flush: 0, lone: 0.9, lid: 0.12, low: 0.08, smile: 0.4, jaw: 0.85, tilt: 0.09, eyes: [0.2, 0] },
  doubt: {
    weary: 0.35,
    gloom: 0.1,
    flush: 0,
    lone: 0.75,
    knit: 0.45,
    lid: 0.06,
    low: 0.07,
    smile: -0.25,
    jaw: 0.75,
    tilt: -0.09,
    eyes: [-0.25, 0.04],
  },
  tired: { weary: 0.9, gloom: 0.1, flush: 0, in: 0.35, lid: 0.25, smile: -0.35, jaw: 0.55, nod: 0.11, eyes: [-0.12, -0.24], pace: 0.7 },
  ask: { weary: 0.1, gloom: 0, flush: 0, up: 0.6, in: 0.3, lid: -0.05, jaw: 0.9, nod: -0.03, tilt: -0.05, eyes: [0, 0.02] },
  away: {
    weary: 0.4,
    gloom: 0,
    flush: 0,
    in: 0.3,
    lid: 0.13,
    smile: -0.3,
    jaw: 0.6,
    turn: 0.28,
    nod: 0.05,
    eyes: [0.55, -0.12],
    pace: 0.75,
  },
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

/** The muscles of tools/people.py, in the order of the program. */
export const MUSCLES = ["open", "round", "smile", "frown", "bare", "shut", "wide", "squint", "up", "inner", "knit", "stretch"];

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
      weary: 0,
      gloom: 0,
      flush: 0,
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
      uMuscle: Float32Array.of(
        clamp(f.jaw, 0, 1.3) * 0.55,
        f.round * 0.75,
        Math.max(n.smile, 0) * 0.85,
        Math.max(-n.smile, 0) * 0.85,
        n.bare * 0.6,
        clamp(lid * 1.5 + shut * 0.25),
        clamp(-lid * 4),
        clamp(mix(n.low, 0, shut) * 2.4),
        (n.up + beat * 0.14) * 0.9,
        n.in * 0.9,
        n.knit * 0.9,
        f.wide * 0.6,
      ),
      uInk: [n.weary, n.gloom, n.flush],
      uCrease: clamp(Math.abs(n.smile + f.wide * 0.35) + (n.bare + f.jaw * 0.25) * 0.6),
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
