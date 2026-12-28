'use strict';
/* render.js — cel-shaded drawing: sky, terrain, grass, plants, creatures, water, shadows. */

const GLC = `
uniform mat4 uVP,uSVP;uniform vec3 uCam,uSun,uSunC,uAmb,uHor,uZen,uGlow;uniform float uT,uFog,uNight,uSh;
uniform sampler2DShadow uShadow;uniform sampler2D uNoise;
float shadowAt(vec3 P,float zb){
  float cl=mix(1.,smoothstep(.36,.52,texture(uNoise,(P.xz+uT*vec2(5.,3.))*.00085).g),.55*uSh);
  vec3 c=(uSVP*vec4(P,1.)).xyz*.5+.5;vec2 e=abs(c.xy-.5);
  if(max(e.x,e.y)>.49||c.z>1.||uSh<.01)return cl;
  float o=.00062,z=c.z-zb,s=texture(uShadow,vec3(c.xy,z))*.4+(texture(uShadow,vec3(c.xy+vec2(o,o),z))+texture(uShadow,vec3(c.xy+vec2(-o,o),z))+texture(uShadow,vec3(c.xy+vec2(o,-o),z))+texture(uShadow,vec3(c.xy-o,z)))*.15;
  return min(cl,mix(s,1.,smoothstep(.40,.49,max(e.x,e.y))));}
float shadowAt(vec3 P){return shadowAt(P,.0011);}
/* lantern light on your own land. It is painted into one small picture (see yard.js), so a hundred lanterns cost no more than one */
uniform sampler2D uLamp;
vec3 lampAt(vec3 P,vec3 N){float n=smoothstep(.10,.62,uNight);if(n<.01||max(abs(P.x),abs(P.z))>${YM}.)return vec3(0.);vec4 q=textureLod(uLamp,P.xz/${YM * 2}.+.5,0.);if(q.r<.006)return vec3(0.);vec2 d=q.gb*2.-1.;
  float k=smoothstep(.0,.40,q.r)*.40+smoothstep(.20,.30,q.r)*.22+smoothstep(.46,.72,q.r)*.38,w=clamp(dot(N,normalize(vec3(d.x,.55,d.y)))*.60+.48,0.,1.)*smoothstep(${HOME_Y + 4.4},${HOME_Y + 1.5},P.y);return vec3(1.,.64,.31)*(k*w*n*1.08);}
vec3 toon(vec3 a,vec3 N,vec3 P,float sh,float rim){
  vec3 V=normalize(uCam-P);float d=dot(N,uSun),l=smoothstep(-.02,.09,d)*sh,l2=smoothstep(.52,.62,d)*sh,f=1.-max(dot(N,V),0.);
  vec3 c=a*(uAmb*(.80+.20*N.y)+uSunC*(l*.86+l2*.14));
  float rr=smoothstep(.60,.74,f)*rim;c+=(a*.55+.12)*uSunC*rr*(.22+.78*sh*smoothstep(-.5,.4,d));return c+a*lampAt(P,N);}
vec4 mist(vec3 P){vec3 D=P-uCam;float d=length(D);D/=d;float f=1.-exp(-pow(d*uFog,1.35));f*=mix(1.,.62,clamp((P.y-20.)/180.,0.,1.));
  vec3 h=mix(uHor,uGlow,pow(max(dot(D,uSun),0.),5.)*.65);return vec4(mix(h,uZen,.14),clamp(f,0.,.97));}
vec3 haze(vec3 c,vec3 P){vec4 q=mist(P);return mix(c,q.rgb,q.a);}
/* weather: x cloud, y wet ground, z rain on water, w rainbow. seasons: spring, summer, autumn, winter */
/* uSnow: how deep the winter snow lies, and the snow of Frostfell. uSnowM says where each of them may lie */
uniform vec4 uWx,uSea;uniform vec2 uSnow;uniform sampler2D uSnowM;
float deepAt(vec2 w){if(uSnow.x+uSnow.y<.01)return 0.;vec2 m=textureLod(uSnowM,w/${WS}.+.5,0.).rg;return max(uSnow.x*m.r,uSnow.y*m.g);}
float snowAt(vec3 P,float ny){float u=deepAt(P.xz);if(u<.01)return 0.;float n=texture(uNoise,P.xz*.021).r*.6+texture(uNoise,P.xz*.13).r*.4;return smoothstep(.0,.22,u*1.5-n*.72-(1.-ny)*2.2);}
vec3 seas(vec3 c,float n){float gr=clamp((c.g-c.b)*3.2-max(c.r-c.g,0.)*2.,0.,1.);vec3 L=vec3(dot(c,vec3(.30,.60,.10)));c=mix(c,L*vec3(1.42,1.08,.50),uSea.z*gr*(.42+.42*n));c=mix(c,L*vec3(1.20,1.04,.78),uSea.w*gr*.78);return mix(c,c*vec3(.90,1.09,.84),uSea.x*gr*.7);}
`;
const GLH = `uniform highp sampler2D uHeight;const float N_=${WN}.;
float hT(ivec2 p){return texelFetch(uHeight,clamp(p,ivec2(0),ivec2(${WN - 1})),0).r;}
float hB(vec2 w){vec2 g=w/${CELL}.+N_*.5,f=fract(g);ivec2 i=ivec2(floor(g));return mix(mix(hT(i),hT(i+ivec2(1,0)),f.x),mix(hT(i+ivec2(0,1)),hT(i+ivec2(1,1)),f.x),f.y);}
`;
/* A thing that has come loose, like a tree that was cut through. uTip: the way it falls, then the sine and cosine of how far; uPv: how far out and how high its hinge is, the height of the ground it stood on, and 1 while it is loose;
   uMv: how far it has slid; uShed: how many of its leaves are off */
const GLT = `uniform vec4 uTip,uPv;uniform vec3 uMv;uniform float uShed;
vec3 tipped(vec3 v){float a=dot(v.xz,uTip.xy),b=a*uTip.w+v.y*uTip.z;vec2 q=v.xz+uTip.xy*(b-a);return vec3(q.x,v.y*uTip.w-a*uTip.z,q.y);}
vec3 upright(vec3 v){float b=dot(v.xz,uTip.xy),a=b*uTip.w-v.y*uTip.z;vec2 q=v.xz+uTip.xy*(a-b);return vec3(q.x,v.y*uTip.w+b*uTip.z,q.y);}
vec3 toppled(vec3 p){vec3 q=vec3(uTip.x*uPv.x,uPv.y,uTip.y*uPv.x);return tipped(p-q)+q+uMv;}
` /* leaf by leaf: every leaf on the sheet has a shade of its own */,
  SHED = `if(uShed>0.&&fract(floor(t.g*90.)*.61803+floor(vQ.x*16.)*.37+floor(vQ.y*12.)*.71)<uShed*1.04)discard;`;
const GLF =
  GLT +
  `uniform float uLeaf;uniform vec3 uFoc;
/* what a tree's leaves do through the year. h is a number of its own for every tree */
vec3 leafTint(vec3 lt,float h){float gr=clamp((lt.g-max(lt.b,lt.r-.12))*3.,0.,1.)*uLeaf;vec3 au=h<.34?vec3(.93,.56,.18):h<.62?vec3(.84,.33,.18):h<.86?vec3(.95,.74,.26):lt;lt=mix(lt,au,uSea.z*gr);lt=mix(lt,h>.70?vec3(.97,.74,.78):lt*vec3(1.02,1.10,.92),uSea.x*gr);return mix(lt,vec3(.62,.46,.30),uSea.w*gr*.85);}
/* how bare winter leaves it. The woods that are always autumn keep their leaves */
float bareOf(vec3 lt){return uSea.w*min(1.,uLeaf*1.3)*max(clamp((lt.g-max(lt.b,lt.r-.12))*9.,0.,1.),step(.6,lt.b));}
/* 1 where foliage may stand, 0 right in front of the viewer or between them and the rider */
float clearOf(vec3 P,float r0,float r1){vec3 L=uFoc-uCam,q=P-uCam;float n=length(L);L/=max(n,.01);float t=dot(q,L),o=length(q-L*t);return smoothstep(1.,2.8,length(q))*(t<0.?1.:mix(smoothstep(r0,r1,o),1.,smoothstep(n-1.4,n+.2,t)));}
`;
/* Leaf cards. Kind 5 turns to face the viewer, kind 6 hangs where it was put. With DEP it draws only depth, seen from the sun */
const LEAFV = `
uniform float uSx;in vec3 aPos,aNor;in vec4 aCol,aI0,aI1;out vec2 vQ;
void main(){float S=aI1.x,m=floor(aCol.a*255./40.+.5),c=cos(aI0.w),s=sin(aI0.w);int b=int(aCol.r*255.+.5),tile=(b>>2)&7;if(S<.01){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec3 p=aPos*S;p.x*=uSx;p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);vec3 N=vec3(c*aNor.x+s*aNor.z,aNor.y,-s*aNor.x+c*aNor.z);if(uPv.w>.5){p=toppled(p);N=tipped(N);}vec3 P=p+aI0.xyz,V;float ph=aI0.x*.7+aI0.z*.9,sh=aCol.b,sz=0.,ba=bareOf(aI1.yzw);vec2 e=vec2(0.),q;
 #ifdef DEP
 float gu=.4;V=uSun;
 #else
 float gu=texture(uNoise,(aI0.xz+uT*vec2(-7.,-4.))*.007).r;V=normalize(uCam-P);
 #endif
 float id=fract(sin(dot(aPos,vec3(12.98,78.23,37.71)))*437.58);P.xz+=vec2(sin(uT*1.5+ph+aPos.y*.5),cos(uT*1.2+ph))*(.018+.024*gu)*aPos.y*(1.+uWx.x*.8);
 if(m<5.5){int k=b&3,r=b>>5;e=vec2(k==1||k==2?1.:-1.,k>1?1.:-1.);q=e;if((r&1)==1)q=vec2(-q.y,q.x);if((r&2)==2)q=-q;if((r&4)==4)q.x=-q.x;
  sz=aCol.g*2.55*S*(tile==6&&aI1.z>aI1.y*.96?.74:1.);if(id<ba*1.02){tile=8;sz*=1.12;}
  #ifndef DEP
  if(dot(N,V)<-.5-ba)sz=0.;sz*=clearOf(P,.7,2.1);
  #endif
  vec3 F=normalize(V+N*.42),Ri=normalize(cross(vec3(.013,1.,.017),F)),Up=cross(F,Ri);float a=sin(uT*(1.6+id)+id*6.28+ph)*(.05+.11*gu),ca=cos(a),sa=sin(a);vec2 g=vec2(ca*e.x-sa*e.y,sa*e.x+ca*e.y)*sz;vec3 off=Ri*g.x+Up*g.y;P+=off;N=normalize(N+(Ri*e.x+Up*e.y)*.42);
 }else{q=vec2(float(b&1)*2.-1.,aCol.g*2.-1.);float w=aCol.g*S*(tile==3?.17:.045);P+=vec3(sin(uT*1.9+ph+P.x*1.7+P.y*.4),.25*sin(uT*2.3+ph+P.z*2.),cos(uT*1.6+ph+P.z*1.7))*w*(.4+gu*1.3);id=fract(ph+floor(aNor.x*9.)*.37);}
 vQ=(vec2(float(tile&3),float(tile>>2))+q*.485+.5)*vec2(.25,.33333333);
`;
/* horse vertices: skinned, with hair that streams on the wind */
const HATT = ['aP', 'aN', 'aW', 'aB', 'aC', 'aF', 'aR'],
  HV = `in vec3 aP;in vec3 aN;in vec4 aW;in vec4 aB;in vec4 aC;in vec2 aF;in vec3 aR;uniform mat4 uB[32];uniform float uScale;uniform vec3 uWind;out vec3 vR,vN,vP;out vec4 vC;out float vT;flat out float vM;
void main(){ivec4 b=ivec4(aB+.5);mat4 m=uB[b.x]*aW.x+uB[b.y]*aW.y+uB[b.z]*aW.z+uB[b.w]*aW.w;float k=aF.x,sp=min(length(uWind.xz)/24.,1.15);vec3 q=aP;bool hr=aF.y>3.5&&aF.y<4.5;if(hr&&aC.z>0.){q.x*=1.-.80*sp;q.y+=aC.z*.35*.92*sp;}
 vec3 n=normalize(mat3(m)*aN),p=(m*vec4(q,1.)).xyz;vM=aF.y;if(hr&&k>0.){float id=aC.y*40.;p+=uWind*.0102*pow(k,1.25)*aC.w*uScale;p.y+=(sin(uT*15.-k*5.+id)*.085*sp+.17*sp*k)*k*aC.w*uScale;p.x+=(sin(uT*12.-k*4.5+id*1.7)*.11*sp+sin(uT*1.6+id)*.02)*k*aC.w*uScale;}
 vR=aR;vN=n;vP=p;vC=aC;vT=k;gl_Position=uVP*vec4(p,1.);}`;
const SH = {
  terrain: [
    `${GLH}uniform mat4 uVP;in vec3 aPos;in vec4 aI0;out vec3 vP;void main(){vec2 w=aI0.xy+aPos.xy*aI0.z;ivec2 t=ivec2(round(w/${CELL}.+N_*.5));float h=hT(t)-aPos.z*aI0.z*.05;vP=vec3(w.x,h,w.y);gl_Position=uVP*vec4(vP,1.);}`,
    `${GLC}uniform sampler2D uGround,uNorm,uYard;in vec3 vP;out vec4 o;
    vec2 h22(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
    /* the paths you have laid. Returns how much of this spot is path, and mixes it into the colour */
    float laid(vec3 P,float n1,float d,inout vec3 c){
      vec2 yu=P.xz/${YM * 2}.+.5;vec4 y=texture(uYard,yu);if(y.a<.01&&y.r<.3)return 0.;float w=texture(uNoise,P.xz*.71).r,e=y.r+(w-.5)*.085+(n1-.5)*.03,k=smoothstep(.478,.522,e);c=mix(c,vec3(.50,.41,.28)*(.86+.28*w),y.a*(1.-k)*.42);if(k<.005)return 0.;
      vec4 t=texelFetch(uYard,ivec2(yu*${YN}.),0);float kind=floor(t.g*255./40.+.5),near=1.-smoothstep(20.,60.,d),rim=smoothstep(.60,.53,e);vec3 p;
      if(kind<1.5){p=mix(vec3(.745,.67,.54),vec3(.84,.775,.65),smoothstep(.25,.75,w));float n8=1.-smoothstep(9.,26.,d);if(n8>.01){vec2 q=P.xz*13.,g0=floor(q),f0=fract(q),id=g0;float a1=9.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 o=vec2(i,j),r=o+.5+(h22(g0+o)-.5)*.8-f0;float s=dot(r,r);if(s<a1){a1=s;id=g0+o;}}vec2 h=h22(id+5.);float z=sqrt(a1);p*=1.+n8*((h.x-.5)*.20-.13*smoothstep(.36,.62,z)+.05*step(.86,h.y)-.10*step(h.y,.08));}p*=1.-.15*rim;}
      else if(kind<2.5){vec2 q=P.xz*2.55,g0=floor(q),f0=fract(q),id=g0;float a1=9.,a2=9.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 o=vec2(i,j),r=o+.5+(h22(g0+o)-.5)*.72-f0;float s=dot(r,r);if(s<a1){a2=a1;a1=s;id=g0+o;}else if(s<a2)a2=s;}
        float gap=sqrt(a2)-sqrt(a1);vec2 h=h22(id+7.);vec3 st=mix(vec3(.60,.585,.55),vec3(.735,.70,.63),h.x)*(.90+.20*h.y);if(h.y>.82)st*=vec3(1.02,.95,.88);p=mix(vec3(.655,.63,.575),mix(vec3(.40,.40,.31),st*(.90+.17*smoothstep(.10,.34,gap)),smoothstep(.045,.135,gap)),near);p*=1.-.15*rim;}
      else{float a=t.b*3.14159,cs=cos(a),sn=sin(a);vec2 q=vec2(cs*P.x-sn*P.z,sn*P.x+cs*P.z)*vec2(4.7,2.35),g;float r=floor(q.x);q.y+=mod(r,2.)*.5;g=floor(q);vec2 f=fract(q),h=h22(g+3.);float m=min(min(f.x,1.-f.x)*.62,min(f.y,1.-f.y)*1.25);vec3 st=mix(vec3(.70,.37,.27),vec3(.82,.50,.35),h.x)*(.88+.22*h.y);p=mix(vec3(.735,.455,.335),mix(vec3(.62,.55,.45),st*(.93+.10*smoothstep(.05,.2,m)),smoothstep(.020,.060,m)),near);p*=1.-.16*rim;}
      c=mix(c,p*(1.+(n1-.5)*.16),k);return k;}
    void main(){
    vec2 uv=(vP.xz/${CELL}.+.5)/${WN}.+.5;vec4 g=texture(uGround,uv),m=texture(uNorm,uv);vec3 N;N.xz=m.xy*2.-1.;N.y=sqrt(max(.02,1.-dot(N.xz,N.xz)));
    float n1=texture(uNoise,vP.xz*.047).r,n2=texture(uNoise,vP.xz*.0093+.3).r,d=distance(vP,uCam),near=exp(-d*.012);
    vec3 c=seas(g.rgb,n2)*(1.+(n2-.5)*.24)*(1.+(n1-.5)*mix(.10,.34,near));
    if(m.z>.02){float st=texture(uNoise,vec2(vP.y*.031+n2*.12,.37+(vP.x+vP.z)*.0012)).r,cr=texture(uNoise,vec2((vP.x-vP.z)*.028,vP.y*.017)).b;c*=mix(1.,.80+st*.34,m.z);c*=mix(1.,.86+.24*step(.42,cr),m.z*.8);}
    float n3=texture(uNoise,vP.xz*.31).r,pk=0.;c*=1.+(n3-.5)*.30*exp(-d*.05)*(1.-g.a*.6);if(max(abs(vP.x),abs(vP.z))<${YM}.)pk=laid(vP,n1,d,c);float s=shadowAt(vP,.00014),sn=snowAt(vP,N.y)*(1.-.55*pk);c*=1.-.26*uWx.y*(1.-sn);c=mix(c,vec3(.765,.825,.925)*(.90+.10*n1+.10*n2),sn);
    vec3 r=toon(c,N,vP,s,.0);float pu=uWx.y*smoothstep(.55,1.,uWx.y)*smoothstep(.985,.998,N.y)*smoothstep(.60,.66,texture(uNoise,vP.xz*.041+.6).r)*(1.-sn);if(pu>.01&&d<90.){vec3 V=normalize(uCam-vP);float fr=pow(1.-max(V.y,0.),2.);r=mix(r,mix(r*.75,mix(uHor,uZen,.4),.25+.6*fr),pu*smoothstep(90.,50.,d));}
    o=vec4(haze(r,vP),1.);}`,
  ],
  grass: [
    `${GLC}${GLH}uniform sampler2D uGround,uNorm,uYard;uniform vec4 uGr;uniform vec4 uPush[8],uLog[3];uniform vec3 uLogR;in vec3 aPos;out vec3 vP,vC;out float vH;
    float hsh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y*7.);}
    void main(){float n=uGr.w;vec2 id=vec2(mod(float(gl_InstanceID),n),floor(float(gl_InstanceID)/n)),cell=floor(uGr.xy/uGr.z)+id-floor(n*.5);
    float a=hsh(cell),b=hsh(cell+71.3),e=hsh(cell+13.7);vec2 w=(cell+vec2(a,b))*uGr.z;vec2 uv=(w/${CELL}.+.5)/${WN}.+.5;vec4 g=textureLod(uGround,uv,0.);g.rgb=seas(g.rgb,textureLod(uNoise,w*.0093+.3,0.).r);
    vec2 q=(w-uGr.xy)/(uGr.z*n*.5);float ed=max(abs(q.x),abs(q.y)),fade=1.-smoothstep(.62,.98,ed);
    if(g.a<.05||g.a*1.25<e||fade<.01||(max(abs(w.x),abs(w.y))<${YM}.&&textureLod(uYard,w/${YM * 2}.+.5,0.).a>.24+.5*b)){gl_Position=vec4(2.,2.,2.,1.);return;}
    float h=hB(w),sz=(.30+.62*g.a)*(.72+.6*b)*fade,ca=cos(a*6.283),sa=sin(a*6.283);vec2 p=mat2(ca,sa,-sa,ca)*aPos.xz*(1.+.35*g.a);
    float gu=texture(uNoise,(w+uT*vec2(-7.,-4.))*.011).r,t=aPos.y*aPos.y;vec2 wd=vec2(.8,.45)*(gu-.28)*1.15+vec2(sin(uT*2.6+w.x*.9),cos(uT*2.2+w.y*.8))*.07;
    float fl=1.;for(int i=0;i<8;i++){vec2 dv=w-uPush[i].xy;float dd=length(dv),k=(1.-smoothstep(uPush[i].z*.3,uPush[i].z,dd));wd+=dv/max(dd,.1)*k*.8;fl=min(fl,1.-k*.6);}
    /* pressed down along a trunk that lies in it */
    for(int i=0;i<3;i++){float R=uLogR[i];if(R<.01)break;vec2 b=uLog[i].zw,dv=w-uLog[i].xy;dv-=b*clamp(dot(dv,b)/dot(b,b),0.,1.);float dd=length(dv),k=1.-smoothstep(R,R+.75,dd);wd+=dv/max(dd,.1)*k*.9;fl=min(fl,1.-k*.78);}
    float sn=snowAt(vec3(w.x,h,w.y),textureLod(uNorm,uv,0.).y<0.?1.:.97);sz*=1.-.45*sn;wd*=1.+uWx.x*.7;p+=wd*t*sz;vec3 P=vec3(w.x+p.x,h+aPos.y*sz*fl-.03,w.y+p.y);vP=P;vH=aPos.y;
    vec4 m=textureLod(uNorm,uv,0.);vec3 N;N.xz=m.xy*2.-1.;N.y=sqrt(max(.02,1.-dot(N.xz,N.xz)));
    float s=shadowAt(P+vec3(0.,.1,0.),.0003),l=smoothstep(-.02,.12,dot(N,uSun))*s;
    vec3 tip=g.rgb*vec3(1.16,1.14,.92)+vec3(.05,.05,.0),base=g.rgb*vec3(.80,.86,.78);vec3 al=mix(base,tip,t)*(1.+(b-.5)*.16);
    al*=1.+smoothstep(.54,.72,gu)*t*.26;al=mix(al,vec3(.76,.82,.92),sn*(.35+.55*t));if(e<(.035+.05*uSea.x)*(1.-uSea.w)&&g.a>.3){vec3 fc=a<.4?vec3(1.,.97,.9):a<.72?vec3(1.,.84,.32):vec3(.86,.66,.95);al=mix(al,fc,step(.7,aPos.y));}
    vec3 V=normalize(P-uCam);float back=pow(max(dot(V,uSun),0.),3.)*t*.42*s;
    vC=haze(al*(uAmb+uSunC*(l*.92+back)+lampAt(P,vec3(0.,1.,0.))),P);gl_Position=uVP*vec4(P,1.);}`,
    `in vec3 vP,vC;in float vH;out vec4 o;void main(){o=vec4(vC,1.);}`,
  ],
  prop: [
    `${GLC}${GLF}uniform float uSx;in vec3 aPos,aNor;in vec4 aCol,aI0,aI1;out vec3 vP,vN,vC;out float vM,vY;flat out float vK,vW;
    void main(){float m=floor(aCol.a*255./40.+.5),c=cos(aI0.w),s=sin(aI0.w);vec3 p=aPos*aI1.x;p.x*=uSx;p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);vN=vec3(c*aNor.x+s*aNor.z,aNor.y,-s*aNor.x+c*aNor.z);
    vY=p.y;if(uPv.w>.5){if(aCol.a*255.-m*40.>2.){gl_Position=vec4(2.,2.,2.,1.);return;}p=toppled(p);vN=tipped(vN);}vec3 P=p+aI0.xyz;float ph=aI0.x*.7+aI0.z*.9;if(m==1.)P.xz+=vec2(sin(uT*1.5+ph+aPos.y*.5),cos(uT*1.2+ph))*.026*aPos.y;if(m==4.)P+=vec3(sin(uT*3.+ph+aPos.x*2.+aPos.y*2.),0.,cos(uT*2.6+ph+aPos.x*3.))*.07*min(1.,abs(aPos.y)*.6);
    vec3 lt=aI1.yzw;if(uLeaf>.01&&m==1.)lt=leafTint(lt,fract(ph*7.13));
    vC=(m==1.||m==3.)?aCol.rgb*lt:aCol.rgb;vP=P;vM=m;vK=fract(ph);vW=bareOf(aI1.yzw);if(m==1.&&aCol.a*255.>45.){vC=aCol.rgb*mix(lt,vec3(.62,.57,.56),vW);vW=0.;}gl_Position=uVP*vec4(P,1.);}`,
    `${GLC}${GLF}uniform float uCut;uniform vec4 uGh;in vec3 vP,vN,vC;in float vM,vY;flat in float vK,vW;out vec4 o;
    vec4 fin(vec3 c){return uGh.a>0.?vec4(mix(c,uGh.rgb,uGh.a),.80):vec4(c,1.);}
    void main(){vec3 N=normalize(vN),c=vC;float rim=.45,di=fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))));if(di<uCut)discard;
    /* a trunk, a post or a wall that comes between you and the rider thins out */
    if((vM<.5||vM>1.5)&&di>clearOf(vP,.30,1.05)+.02)discard;
    /* the dark heart of a crown: hardly seen in leaf, gone in winter, and out of the way when it would hide the rider */
    if(vM>.5&&vM<1.5){vec3 a=abs(N);vec2 q=a.y>.62?vP.xz:(a.x>a.z?vP.zy:vP.xy);float n=texture(uNoise,q*.30+vK).b;if(n+.02<max(vW,uShed)*1.3||n*.8+.1>clearOf(vP,.9,2.6))discard;c*=.72+n*.60;N=normalize(N+vec3(n-.5,(n-.5)*.6,.5-n)*.9);rim=.2;}
    if(uShed>0.&&vM>2.5&&vM<3.5&&texture(uNoise,vP.xz*.6+vP.y*.37).b+.02<uShed*1.3)discard;
    /* bark, streaked and mossy at the foot; and birch bark, white with dark marks */
    if(vM>4.5){vec3 nb=N;float hb=vP.y;if(uPv.w>.5){nb=upright(N);hb=vY+uPv.z;}float u=atan(nb.z,nb.x),b1=texture(uNoise,vec2(u*.42+vK*3.,hb*.085)).r,b2=texture(uNoise,vec2(u*1.05+vK,hb*.21+.3)).r;if(vM<5.5){c*=mix(.66,1.14,smoothstep(.36,.60,b1*.6+b2*.4));c=mix(c,vec3(.36,.44,.20),smoothstep(.46,.62,b2*.55+b1*.45+.16-vY*.13)*(.75-.45*deepAt(vP.xz)));}
      else{float k=texture(uNoise,vec2(u*.10+vK*5.,hb*.62)).r,k2=texture(uNoise,vec2(u*.30+vK*2.,hb*1.5)).r;c*=mix(.86,1.05,b1);c=mix(c,vec3(.17,.15,.15),max(smoothstep(.36,.31,k)*smoothstep(.62,.40,k2),smoothstep(.62,.40,vY*.55+b2*.7)*.92));}rim=.35;}
    if(vM>1.5&&vM<2.5){o=fin(haze(c*mix(1.02,1.35,uNight),vP));return;}
    if(uSnow.x+uSnow.y>.01)c=mix(c,vec3(.80,.86,.95),snowAt(vP,1.)*smoothstep(.45,.70,N.y+(texture(uNoise,vP.xz*.5).r-.5)*.3));c*=1.-.14*uWx.y;o=fin(haze(toon(c,N,vP,shadowAt(vP+N*.06),rim),vP));}`,
  ],
  leaf: [
    `${GLC}${GLF}${LEAFV}
 vec3 T=leafTint(aI1.yzw,fract(ph*7.13));float bl=tile==6?1.:0.;if(tile==8){T=vec3(.40,.31,.25);sh=.35+.5*sh;}if(tile==6&&T.g>T.r*.96){float h=fract(ph*5.7+floor(aPos.x*3.)*.31);T=h<.36?vec3(.98,.62,.68):h<.66?vec3(1.,.93,.86):h<.86?vec3(.98,.80,.40):vec3(.86,.36,.40);}
 T=T*(.90+.20*id)+vec3(.045,.02,-.03)*(id-.5);float d=distance(P,uCam),dl=dot(N,uSun),bk=pow(max(dot(-V,uSun),0.),3.),w=shadowAt(P+N*.30*S+uSun*.55,.0012);if(tile==2)w=w*.62+.38;
 vK=vec4((.30+.44*dl+.56*(sh-.42)+.16*bk)*(.34+.66*w)-(1.-w)*.10,.62,0.,mix(.50,.24,smoothstep(12.,130.,d)));if(m>5.5)vK.w=mix(1.3,vK.w,clearOf(P,.7,2.3));
 float snow=max(snowAt(vec3(P.x,0.,P.z),1.),aI0.w>50.?1.:0.);vK.z=tile==8?snow*(.40+.22*max(N.y,0.)):snow*(.02+.50*max(N.y,0.)+.26*sh);
 float gn=smoothstep(-.05,.10,T.g-max(T.r-.10,T.b));vec3 LL=lampAt(P,N),D=T*mix(vec3(.70,.50,.62),vec3(.42,.58,.60),gn)*(uAmb*.88+uSunC*.12)+T*LL*.45,B=T*(uAmb*.84+uSunC*.62+LL*.85),H=(T*1.06+vec3(.05,.05,-.01))*(uAmb*.92+uSunC*(1.+.25*bk)+LL*1.1),Sn=vec3(.80,.87,.96)*(uAmb*(.84+.16*N.y)+uSunC*.78*smoothstep(-.1,.35,dl)*w);
 float wet=1.-.14*uWx.y;vec4 fg=mist(P);vD=mix(D*wet,fg.rgb,fg.a);vB=mix(B*wet,fg.rgb,fg.a);vH=mix(H*wet,fg.rgb,fg.a);vS=mix(Sn,fg.rgb,fg.a);vF=vec2(bl,1.-fg.a);gl_Position=uVP*vec4(P,1.);}`.replace(
      'out vec2 vQ;',
      'out vec2 vQ;out vec3 vD,vB,vH,vS;out vec4 vK;flat out vec2 vF;',
    ),
    `uniform sampler2D uLeafT;uniform float uShed;in vec2 vQ;in vec3 vD,vB,vH,vS;in vec4 vK;flat in vec2 vF;out vec4 o;void main(){vec4 t=texture(uLeafT,vQ);if(t.r<vK.w-.12)discard;${SHED}float l=vK.x+(t.g-.5)*vK.y;vec3 c=mix(vD,vB,smoothstep(.20,.32,l));c=mix(c,vH,smoothstep(.62,.74,l));c*=1.+(((.84+.32*t.g)*(1.+t.b*.10*(1.-vF.x))-1.)*vF.y);c=mix(c,c*vec3(1.12,.84,.34),step(.75,t.b)*vF.x*vF.y);
    if(vK.z>.01)c=mix(c,vS,smoothstep(.50,.60,vK.z+(t.g-.5)*.95));o=vec4(c,clamp((t.r-vK.w)/max(fwidth(t.r),.004)+.5,0.,1.));}`,
  ],
  dleaf: [
    `#define DEP
${GLT}uniform mat4 uSVP;uniform vec3 uSun;uniform vec4 uWx,uSea;uniform float uT,uLeaf;float bareOf(vec3 lt){return uSea.w*min(1.,uLeaf*1.3)*max(clamp((lt.g-max(lt.b,lt.r-.12))*9.,0.,1.),step(.6,lt.b));}${LEAFV}gl_Position=uSVP*vec4(P,1.);}`,
    `uniform sampler2D uLeafT;uniform float uShed;in vec2 vQ;void main(){vec4 t=texture(uLeafT,vQ);if(t.r<.42)discard;${SHED}}`,
  ],
  skin: [
    `${GLC}uniform mat4 uB[24];in vec3 aPos,aNor,aCol;in vec4 aBone,aWt;in vec2 aMat;out vec3 vP,vN,vR,vC;flat out float vM;
    void main(){mat4 M=uB[int(aBone.x)]*aWt.x+uB[int(aBone.y)]*aWt.y+uB[int(aBone.z)]*aWt.z+uB[int(aBone.w)]*aWt.w;vec4 P=M*vec4(aPos,1.);vP=P.xyz;vN=mat3(M)*aNor;vR=aPos;vC=aCol;vM=floor(aMat.x+.003);gl_Position=uVP*P;}`,
    `${GLC}in vec3 vP,vN,vR,vC;flat in float vM;out vec4 o;void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 c=vC;if(vM==3.){vec3 V=normalize(uCam-vP);c=mix(c,vec3(1.),step(.90,dot(N,normalize(V+vec3(.2,.5,0.)))));}if(vM>10.5)c*=.95+.07*sin(vR.y*300.);o=vec4(haze(toon(c,N,vP,shadowAt(vP+N*.08+uSun*.09),.6),vP),1.);}`,
  ],
  horse: [
    `${GLC}HVERT`,
    `${GLC}in vec3 vR,vN,vP;in vec4 vC;in float vT;flat in float vM;out vec4 o;
    uniform vec3 uCA,uCB,uCM,uL1,uL2,uB1,uB2,uB3,uEyeP,uNosC,uNosD;uniform vec4 uCP,uPat,uSock;uniform float uBP,uMot,uGlo,uWetH;uniform vec4 uDL,uDR;uniform vec3 uRib;const vec3 MUD=vec3(.43,.32,.21);
    float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
    float spots(vec3 q,float dens,float sd,float soft){vec3 b=floor(q-.5);float m=0.;for(int i=0;i<8;i++){vec3 c=b+vec3(i&1,(i>>1)&1,i>>2);float h=h31(c+sd);if(h<dens){vec3 e=vec3(h31(c+sd+11.),h31(c+sd+23.),h31(c+sd+37.));float r=.20+.27*fract(h*91.7);vec3 d=q-c-.25-.5*e;d.y*=.80;m=max(m,smoothstep(r,r-soft,length(d)));}}return m;}
    float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
    const vec3 WHITE=vec3(.96,.94,.90);
    /* light on a coat: softer than the rest of the world, so the muscle under it shows. oc: how open the spot is, cv: swelling above .5 or fold below, gs: shine */
    vec3 hide(vec3 a,vec3 N,vec3 P,float sh,float rim,float oc,float cv,float gs){
      vec3 V=normalize(uCam-P);float d=dot(N,uSun),f=1.-max(dot(N,V),0.),l=mix(smoothstep(-.18,.50,d),smoothstep(-.04,.12,d),.50)*sh,l2=smoothstep(.30,1.,d)*sh;
      a*=1.+clamp((cv-.5)*.62,-.26,.12);vec3 c=a*(uAmb*(.79+.21*N.y)*mix(.48,1.,oc)+uSunC*(l*.82+l2*.18)*mix(.80,1.,oc));
      float hp=max(dot(N,normalize(V+uSun*1.1+vec3(0.,.25,0.))),0.);float dk=1.-smoothstep(.10,.55,dot(a,vec3(.3,.6,.1)));c+=(a*.80+.05+vec3(.16,.17,.20)*dk)*uSunC*gs*(1.+.8*dk)*oc*(pow(hp,14.)*.55+pow(hp,70.)*.45)*(.30+.70*l)+vec3(.030,.034,.044)*dk*oc*(.5+.5*N.y);
      c+=a*lampAt(P,N)*(.35+.65*oc);float rr=smoothstep(.62,.86,f)*rim*oc*.75;c+=(a*.55+.10)*uSunC*rr*(.22+.78*sh*smoothstep(-.5,.4,d));
      vec3 hi=max(c-.74,0.);return min(c,vec3(.74))+.26*(1.-exp(-hi/.26));/* white coats keep their shape in full sun */}
    vec3 blanket(vec2 q){vec2 p=vec2((q.x-.5)*2.,q.y);float e=min(min(p.y,1.-p.y)*.8,(1.-abs(p.x))*1.5);vec3 c=uB1;float k=uBP;vec2 g=vec2(p.x*7.,p.y*4.);
      if(k==1.)c=mod(floor(g.x)+floor(g.y),2.)<1.?uB1:uB2;
      if(k==2.){float s=fract(p.x*4.5);c=s<.42?uB1:s<.55?uB3:s<.9?uB2:uB3;}
      if(k==3.){float s=fract(p.x*3.6+abs(fract(p.y*3.)-.5)*.75);c=s<.34?uB1:s<.5?uB3:s<.84?uB2:uB3;}
      if(k==4.){vec2 f=abs(fract(g*vec2(.5,.5))-.5);float s=f.x+f.y;c=s<.18?uB3:s<.38?uB2:uB1;}
      if(k==5.){float s=fract(p.x*4.+sin(p.y*12.)*.13);c=s<.5?uB1:s<.68?uB3:uB2;}
      if(k==6.){float a=step(.62,fract(g.x*.6)),b=step(.62,fract(g.y*.75));c=mix(uB1,uB2,(a+b)*.5);if(abs(fract(g.x*.6)-.3)<.035||abs(fract(g.y*.75)-.3)<.045)c=uB3;}
      if(k==7.){vec2 i=floor(g*vec2(.7,.8)),f=fract(g*vec2(.7,.8))-.5;f+=(vec2(h31(vec3(i,1.)),h31(vec3(i,4.)))-.5)*.5;float s=abs(f.x)*abs(f.y);c=mix(uB1,uB2,p.y*.5+.2);if(length(f)<.24&&s<.0035)c=uB3;}
      if(k==8.){vec2 f=fract(g*vec2(.55,.8)+vec2(0.,floor(g.x*.55)*.5))-.5;float s=abs(f.x)*1.7+f.y*f.y*2.6;c=s<.34?(abs(f.x)<.03?uB3:uB2):uB1;}
      if(e<.055)c=uB3;else if(e<.085)c=uB2;return c*(.95+.08*sin(q.x*260.)*sin(q.y*120.));}
    void main(){
      float fw=fwidth(vC.x);if(vM>3.5&&vM<4.5){float s=fract(vC.x*7.+vC.y*13.),q=fract(sin(floor(vC.x*7.+vC.y*13.)*91.7+vC.y*311.)*437.5);if(vT>.64+.36*q||(vT>.45&&abs(s-.5)>.50-.30*(vT-.45)*(1.-smoothstep(.045,.13,fw))))discard;}
      vec3 N=normalize(vN),V=normalize(uCam-vP),c;float f=-vR.z,y=vR.y,gl=0.,rim=.8,sheen=-1.,oc=vC.z,cv=vC.w;
      if(vM<.5){float hd=vC.x,lg=vC.y,low=lg*smoothstep(.52,.30,y),sd=uPat.y,k=uPat.x,n=n3(vR*4.6+sd),fine=n3(vR*62.);vec3 q=vR+(vec3(n3(vR*7.+sd),n3(vR*7.+9.),n3(vR*7.+21.))-.5)*.032+sd;
        /* face coordinates: u down the nose, w up off it */
        vec3 A=vec3(abs(vR.x),f-.650,y-1.272)/.93;float u=A.y*.69-A.z*.724,w=A.y*.724+A.z*.69;A+=vec3(0.,.650,1.272);
        c=uCA;c=mix(c,c*1.12+.03,smoothstep(-.1,-.8,N.y)*.0+smoothstep(.70,.55,y)*(1.-lg)*.35);
        if(k==1.){float z=n3(vR*2.7+sd)*.72+n3(vR*6.6+sd*2.)*.28;c=mix(uCA,uCB,smoothstep(.0,.022,z-uPat.z));}
        else if(k==5.){float s=max(spots(q*11.5,.66,3.,.10),spots(q*21.,.30+.25*max(hd,low),9.,.14));c=mix(uCB,uCA,s);}
        else if(k==2.){float m=smoothstep(.06,-.05,f+(n-.5)*.34)*smoothstep(.50,.60,y+(n-.5)*.20);c=mix(c,mix(uCB,uCA*.82,spots(q*12.5,.60,5.,.10)),m);}
        else if(k==8.){float g=.20+.42*smoothstep(.45,-.25,f);float s=max(spots(q*17.,g,7.,.14),spots(q*29.,g*.7,15.,.18)*.85);c=mix(c,uCB,s*(1.-low*.6));}
        else if(k==4.){float bone=clamp(max(hd*.75*smoothstep(.34,.10,u)*smoothstep(-.13,-.06,w),low)+smoothstep(.62,.30,abs(f+.36)*4.)*smoothstep(.80,.94,y)*.4,0.,1.);float ro=clamp((.66-.62*bone)+(n-.5)*.7,.04,.92);c=mix(c,uCB,smoothstep(1.-ro-.3,1.-ro+.3,fine*.6+.2)*.8);}
        else if(k==3.){float s=spots(q*13.,.80,31.,.30);c=mix(c,uCB,s*.55*(1.-low)*smoothstep(.45,.75,y)+hd*.30);}
        else if(k==9.){float s=spots(q*11.,.13,41.,.10);c=mix(uCB,uCA,max(s,low*.25*step(.6,fine)));}
        else if(k==6.){float s=max(spots(q*19.,.30,7.,.14),spots(q*34.,.22,13.,.2));c=mix(uCA,uCB,(1.-y)*.55+n*.22);c=mix(c,vec3(1.),s*.95);gl=s*.85;}
        else if(k==7.){float s=smoothstep(.66,.08,y+(n-.5)*.24)*lg;c=mix(uCA,uCB,s);gl=s*s*.7;}
        c=mix(c,uCP.rgb,max(low*uCP.a,hd*uCP.a*smoothstep(.24,.36,u)*.8));c*=1.+(n-.5)*.08;
        float bz=uPat.w,bw=(.017+.013*exp(-pow((u-.120)/.035,2.))+.010*smoothstep(.24,.36,u)+(n-.5)*.012)*(bz>.03?1.5:.62),wb=0.;
        if(bz>0.)wb=hd*step(A.x,bw)*smoothstep(-.060,-.045,w)*smoothstep(.055,.070,u);if(bz<0.)wb=hd*smoothstep(1.,.86,length(vec2(A.x/.026,(u-.112)/.034)))*step(-.06,w);c=mix(c,WHITE,wb);
        float sk=f>0.?(vR.x<0.?uSock.x:uSock.y):(vR.x<0.?uSock.z:uSock.w);c=mix(c,WHITE,lg*step(y+(n-.5)*.05,sk));
        /* soft muzzle, mottled in the spotted breeds */
        float mz=hd*smoothstep(.310,.400,u+(n-.5)*.05);vec3 skin=mix(mix(uCP.rgb*.6+.05,vec3(.25,.21,.21),.6),vec3(.80,.62,.58),uMot*smoothstep(.50,.56,n3(vR*22.))*.75);c=mix(c,skin,mz*.72*(1.-.45*wb));
        if(hd>.5){vec3 e=A-uEyeP;float ed=length(e);c=mix(c,vec3(.19,.15,.14),smoothstep(.040,.024,ed)*.80);
          vec3 q2=A-uNosC;float l=dot(q2,uNosD),nd=length(vec2(l*.46,length(q2-l*uNosD))),nk=smoothstep(.0205,.0130,nd);c=mix(c,vec3(.14,.09,.09),nk*.95);
          float ml=-.0890-.008*smoothstep(.385,.362,u);c*=1.-.55*smoothstep(.0036,.0012,abs(w-ml))*smoothstep(.360,.370,u);
          float in1=smoothstep(-.012,.018,w)*smoothstep(1.232,1.258,A.z)*smoothstep(.10,.55,dot(normalize(vN),vec3(0.)))*0.;c=mix(c,c*.5,in1);}
        float hoof=lg*smoothstep(.004,-.003,y-.049-(f>0.?f-.369:f+.516)*.30),st=smoothstep(-.1,.35,sin((vR.x+f*1.3)*300.));c=mix(c,mix(vec3(.30,.25,.22),mix(vec3(.33,.28,.24),vec3(.70,.63,.55),st),uMot),hoof);if(hoof>.5)rim=.3;
        /* mud and dust, by side and by part, and the shine that a good brushing brings up */
        vec4 D=vR.x>0.?uDR:uDL;D=mix(D,(uDL+uDR)*.5,smoothstep(.05,.0,abs(vR.x)));float fz=f+(n3(vR*8.+5.)-.5)*.20,a0=smoothstep(.16,.38,fz),a2=smoothstep(-.02,-.24,fz),am=mix(mix(D.y,D.x,a0),D.z,a2);am=mix(am,D.w,lg*smoothstep(.62,.50,y));
        if(am>.01){float pn=n3(vR*9.+3.)*.5+n3(vR*23.)*.32+n3(vR*70.)*.18,cv=smoothstep(1.0-am*.92,1.08-am*.86,pn+am*.14);c=mix(c,mix(c,MUD*1.25,.45),smoothstep(.0,.8,am)*.55);c=mix(c,MUD*(.86+.3*n3(vR*40.)),cv*.93);rim*=1.-cv*.7;}
        c*=1.-.24*uWetH;sheen=(.16+uGlo*.55)*(1.-smoothstep(.05,.35,am))+uWetH*.6;if(hoof>.5)sheen=.12;}
      else if(vM<1.5){float a=vC.y*2.-1.,b=vC.z*2.-1.,rr=length(vec2(a,b));c=mix(vec3(.34,.20,.12),vec3(.15,.09,.06),smoothstep(.25,.78,rr));c=mix(vec3(.05,.04,.05),c,smoothstep(.80,1.02,length(vec2(a/.60,b/.42))));c=mix(c,uMot>.5?vec3(.86,.83,.80):vec3(.15,.11,.10),smoothstep(.74,.80,rr));c*=1.-.35*smoothstep(.15,.62,b);
        float hl=max(step(.955,dot(N,normalize(V+vec3(0.,.55,0.)+uSun*.35))),0.);c=mix(c,vec3(1.),hl);gl=max(hl,.25);rim=0.;}
      else if(vM<4.5){float s=mix(h31(vec3(floor(vC.x*14.),floor(vC.y*90.),3.)),.35+.3*h31(vec3(floor(vC.y*90.),7.,3.)),smoothstep(.03,.10,fw));c=mix(uCM,MUD,(uDL.x+uDR.x)*.16)*(.80+.34*s)*(1.-.2*uWetH);if(dot(N,V)<0.)N=-N;if(uPat.x>=6.&&uPat.x<7.5)gl=.30*uNight+.10;rim=.5;sheen=.10;oc=1.;cv=.5;}
      else if(vM<6.5){c=uL1*vC.z;if(dot(N,V)<0.)N=-N;}else if(vM<7.5)c=uL2;else if(vM<8.5){c=blanket(vC.xy);if(dot(N,V)<0.)N=-N;}else if(vM<9.5){c=uL1*.66;if(dot(N,V)<0.)N=-N;}else if(vM<10.5)c=mix(uL1*.92,uL2,step(vC.y,.60)*step(.50,vC.y));else if(vM<11.5){float s=vC.x;c=uCM*(.74+.55*s);rim=.5;}else c=uRib*(.80+.35*vC.x);
      float sw=shadowAt(vP+N*.05);vec3 r=sheen>=0.?hide(c,N,vP,sw,rim,oc,cv,sheen):toon(c,N,vP,sw,rim);r=mix(r,c*1.2,gl);o=vec4(haze(r,vP),1.);}`,
    HATT,
  ],
  dhorse: [
    `uniform mat4 uVP;uniform float uT;HVERT`,
    `in vec4 vC;in float vT;flat in float vM;void main(){if(vM>3.5&&vM<4.5&&vT>.8)discard;}`,
    HATT,
  ],
  sky: [
    `out vec2 vQ;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vQ=p;gl_Position=vec4(p,1.,1.);}`,
    `${GLC}uniform mat4 uIVP;in vec2 vQ;out vec4 o;float hsh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y*7.);}
    void main(){vec4 a=uIVP*vec4(vQ,1.,1.);vec3 D=normalize(a.xyz/a.w-uCam);float y=max(D.y,0.),s=max(dot(D,uSun),0.);
    vec3 c=mix(uHor,uZen,pow(smoothstep(0.,.75,y),.62));c=mix(c,uGlow,pow(s,5.)*.55*(1.-y*.6));
    c+=uSunC*(smoothstep(.9988,.9992,s)*1.6+pow(s,220.)*.5)*mix(1.,.8,uNight);
    if(uNight>.05&&D.y>0.){vec2 q=D.xz/(D.y+.35)*46.;vec2 i=floor(q),f=fract(q)-.5;float h=hsh(i);c+=step(.93,h)*smoothstep(.12,.02,length(f-(vec2(hsh(i+3.),hsh(i+9.))-.5)*.6))*uNight*(.6+.4*sin(uT*2.+h*90.));}
    if(D.y>.015){vec2 q=D.xz/(D.y+.12)*.085+uT*vec2(.0011,.0006);float n=texture(uNoise,q).g*.62+texture(uNoise,q*2.7+.2).g*.28+texture(uNoise,q*7.3).g*.10,m=texture(uNoise,q-uSun.xz*.012).g*.62+texture(uNoise,(q-uSun.xz*.012)*2.7+.2).g*.28+.05,k0=.505-.30*uWx.x,d=smoothstep(k0,k0+.06+.10*uWx.x,n)*smoothstep(.015,.14,D.y);
      float lt=smoothstep(-.02,.055,n-m+.01);vec3 cc=mix(uAmb*.78+uHor*.34,mix(vec3(1.),uGlow,.2)*(uSunC*.80+uAmb*.78),lt);c=mix(c,mix(cc,uAmb*.62+uHor*.42+(n-.5)*.35*uSunC,uWx.x*.85),d*.94);}
    if(uWx.w>.01&&D.y>-.02){float rb=acos(clamp(dot(D,normalize(vec3(-uSun.x,-.10,-uSun.z))),-1.,1.)),t=(rb-.66)/.085;if(t>0.&&t<1.){vec3 rc=clamp(vec3(abs(t*5.-4.6)<1.6?1.:.45,1.-abs(t-.52)*2.2,1.-t*1.7),0.,1.);rc=t>.8?vec3(1.,.45,.40):t>.62?vec3(1.,.80,.42):t>.44?vec3(.70,.95,.52):t>.24?vec3(.45,.78,1.):vec3(.72,.58,.98);c=mix(c,c*.6+rc*.52,uWx.w*.55*smoothstep(0.,.12,t)*smoothstep(1.,.88,t)*smoothstep(-.02,.10,D.y));}}
    o=vec4(c,1.);}`,
  ],
  water: [
    `uniform mat4 uVP;uniform vec3 uCam;out vec3 vP;void main(){vec2 p=vec2(gl_VertexID%2==0?-1.:1.,gl_VertexID<2?-1.:1.)*3600.;vP=vec3(p.x+floor(uCam.x/100.)*100.,0.,p.y+floor(uCam.z/100.)*100.);gl_Position=uVP*vec4(vP,1.);}`,
    `${GLC}uniform sampler2D uNorm;in vec3 vP;out vec4 o;void main(){vec2 uv=(vP.xz/${CELL}.+.5)/${WN}.+.5;vec2 e=abs(uv-.5);float dp=max(e.x,e.y)>.497?1.:texture(uNorm,uv).a;
    float a=texture(uNoise,vP.xz*.021+uT*vec2(.011,.006)).r,b=texture(uNoise,vP.xz*.034-uT*vec2(.007,.012)).r;float r=a+b-1.;vec3 N=normalize(vec3(r*.34,1.,(a-b)*.34)),V=normalize(uCam-vP);
    vec3 sh=vec3(.44,.80,.76),de=vec3(.10,.37,.50);vec3 c=mix(sh,de,smoothstep(.02,.55,dp))*(uAmb*.62+uSunC*.56);float fr=pow(1.-max(dot(N,V),0.),3.5);c=mix(c,mix(uHor,uZen,.35),fr*.78);
    float d=distance(vP,uCam);c+=smoothstep(.20,.24,abs(r))*.05*(uSunC)*exp(-d*.006);
    float fo=smoothstep(.055,.02,dp+(a-.5)*.07+sin(uT*.8+vP.x*.05)*.008);c=mix(c,vec3(.97)*(uAmb*.6+uSunC*.6),fo*.85);
    if(uWx.z>.01&&d<70.){vec2 q=vP.xz*1.3,i=floor(q),fq=fract(q)-.5;float hh=fract(sin(dot(i,vec2(12.98,78.23)))*43758.5),ti=fract(uT*1.4+hh*7.),rr=length(fq-(vec2(fract(hh*91.),fract(hh*57.))-.5)*.4);c+=.22*uWx.z*(uAmb)*smoothstep(.05,.0,abs(rr-ti*.34))*(1.-ti)*step(.35,fract(hh*13.));}
    vec3 H_=normalize(V+uSun);c+=uSunC*smoothstep(.985,.993,dot(normalize(N+vec3((a-.5)*.3,0.,(b-.5)*.3)),H_))*.9*shadowAt(vP);
    o=vec4(haze(c,vP),mix(.55,.95,smoothstep(0.,.25,dp)+fo+fr*.4));}`,
  ],
  part: [
    `uniform mat4 uVP;uniform vec3 uRi,uUp,uCam;in vec4 aI0,aI1;out vec4 vC;out vec2 vQ;void main(){vec2 q=vec2(gl_VertexID%2==0?-1.:1.,gl_VertexID<2?-1.:1.);vQ=q;vC=aI1;vC.a*=smoothstep(2.,6.5,distance(aI0.xyz,uCam));gl_Position=uVP*vec4(aI0.xyz+(uRi*q.x+uUp*q.y)*aI0.w,1.);}`,
    `in vec4 vC;in vec2 vQ;out vec4 o;void main(){float d=length(vQ);if(d>1.)discard;o=vec4(vC.rgb,vC.a*smoothstep(1.,.72,d));}`,
  ],
  rain: [
    `uniform mat4 uVP;uniform vec3 uCam,uVel,uOff,uRi,uUp;uniform float uT,uKind;out vec2 vQ;out float vA;float h(float n){return fract(sin(n)*43758.5453);}
    void main(){float i=float(gl_InstanceID);vec3 r=vec3(h(i*1.31+.7),h(i*2.17+3.1),h(i*3.73+9.2)),B=vec3(30.,18.,30.),p=r*B+uOff;if(uKind>.5)p.xz+=vec2(sin(uT*1.1+i),cos(uT*.9+i*1.7))*.7;p=mod(p-uCam+B*.5,B)-B*.5+uCam;
    vec2 q=vec2(gl_VertexID%2==0?-1.:1.,gl_VertexID<2?-1.:1.);vQ=q;float d=distance(p,uCam);vA=smoothstep(.8,2.4,d)*smoothstep(15.,9.,d);vec3 P;
    if(uKind>.5)P=p+(uRi*q.x+uUp*q.y)*(.020+.026*h(i*7.7));else{vec3 v=normalize(uVel),sd=normalize(cross(v,p-uCam));P=p+v*q.y*(.22+.20*h(i*5.1))+sd*q.x*(.0045+.0006*d);}gl_Position=uVP*vec4(P,1.);}`,
    `uniform vec4 uC;uniform float uKind;in vec2 vQ;in float vA;out vec4 o;void main(){float a=uC.a*vA;if(uKind>.5){float d=length(vQ);if(d>1.)discard;a*=smoothstep(1.,.6,d);}else a*=1.-abs(vQ.y)*.6;o=vec4(uC.rgb,a);}`,
  ],
  print: [
    `${GLC}${GLH}in vec4 aI0,aI1;out vec2 vQ;out vec3 vP;out vec4 vC;void main(){vec2 q=vec2(gl_VertexID%2==0?-1.:1.,gl_VertexID<2?-1.:1.);float s=sin(aI0.w),c=cos(aI0.w);vec2 w=aI0.xz+vec2(c*q.x+s*q.y,-s*q.x+c*q.y)*aI1.x;vP=vec3(w.x,hB(w)+.035,w.y);vQ=q;vC=aI1;gl_Position=uVP*vec4(vP,1.);gl_Position.z-=.0006*gl_Position.w;}`,
    `${GLC}in vec2 vQ;in vec3 vP;in vec4 vC;out vec4 o;void main(){if(vC.z>1.5){float k=1.-dot(vQ,vQ);if(k<=0.)discard;o=vec4(uAmb*.08,vC.y*k*k);return;}float d=length(vQ*vec2(1.12,1.));if(d>.95||(vQ.y<-.15&&abs(vQ.x)<.24+(-vQ.y-.15)*.22))discard;vec3 c=(vC.z>.5?vec3(.36,.46,.66):vec3(.17,.12,.08))*(uAmb*.7+uSunC*.45);o=vec4(haze(c,vP),vC.y*smoothstep(.95,.70,d)*smoothstep(60.,34.,distance(vP,uCam)));}`,
  ],
  /* light from the lighthouse: a long thin fan turned to face the camera. uB0: where the lamp is, and which way it points; uB1: how bright */
  /* the same fan stood on end makes the column over the next gate of a race: uB2 is its colour, and 1 when it stands; uB0.w is then its height */
  beam: [
    `uniform mat4 uVP;uniform vec3 uCam;uniform vec4 uB0,uB2;uniform float uB1;out vec2 vQ;out float vA;void main(){float t=float(gl_VertexID>>1)/8.,s=gl_VertexID%2==0?-1.:1.,u=uB2.w;vec3 d=mix(vec3(sin(uB0.w),-.045,cos(uB0.w)),vec3(0.,1.,0.),u),p=uB0.xyz+d*mix(1.4+t*t*150.,t*uB0.w,u),v=normalize(p-uCam),q=normalize(cross(d,v));float w=mix(.55+t*t*9.,1.1+distance(p.xz,uCam.xz)*.012,u);p+=q*s*w;vQ=vec2(s,t);vA=uB1*smoothstep(.04,.45,length(cross(d,v)))*mix(smoothstep(3.,14.,distance(p,uCam)),smoothstep(9.,24.,distance(p.xz,uCam.xz)),u);gl_Position=uVP*vec4(p,1.);}`,
    `uniform vec4 uB2;in vec2 vQ;in float vA;out vec4 o;void main(){float e=1.-abs(vQ.x);o=vec4(uB2.rgb,vA*e*e*(3.-2.*e)*pow(1.-vQ.y,1.3));}`,
  ],
  dprop: [
    `${GLT}uniform mat4 uSVP;in vec3 aPos;in vec4 aCol,aI0,aI1;void main(){float c=cos(aI0.w),s=sin(aI0.w);vec3 p=aPos*aI1.x;p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);if(uPv.w>.5){float m=floor(aCol.a*255./40.+.5);if(aCol.a*255.-m*40.>2.||uShed>.5&&(m==1.||m==3.)){gl_Position=vec4(2.,2.,2.,1.);return;}p=toppled(p);}gl_Position=uSVP*vec4(p+aI0.xyz,1.);}`,
    `void main(){}`,
  ],
  dskin: [
    `uniform mat4 uSVP;uniform mat4 uB[24];in vec3 aPos;in vec4 aBone,aWt;void main(){mat4 M=uB[int(aBone.x)]*aWt.x+uB[int(aBone.y)]*aWt.y+uB[int(aBone.z)]*aWt.z+uB[int(aBone.w)]*aWt.w;gl_Position=uSVP*M*vec4(aPos,1.);}`,
    `void main(){}`,
  ],
};

/* time of day palettes: hour, sun, ambient, horizon, zenith, glow, night */
const DAY = [
  [0, [0.2, 0.28, 0.48], [0.24, 0.31, 0.5], [0.17, 0.25, 0.44], [0.05, 0.09, 0.24], [0.24, 0.34, 0.56], 1],
  [4.8, [0.2, 0.28, 0.48], [0.25, 0.31, 0.5], [0.2, 0.26, 0.45], [0.06, 0.1, 0.25], [0.28, 0.34, 0.55], 1],
  [6, [0.72, 0.46, 0.3], [0.44, 0.45, 0.6], [0.96, 0.7, 0.56], [0.36, 0.46, 0.74], [1, 0.78, 0.5], 0.25],
  [7.6, [0.7, 0.6, 0.42], [0.5, 0.57, 0.7], [0.9, 0.89, 0.84], [0.36, 0.6, 0.88], [1, 0.9, 0.68], 0],
  [12, [0.66, 0.62, 0.5], [0.53, 0.62, 0.76], [0.76, 0.89, 0.95], [0.24, 0.55, 0.91], [1, 0.97, 0.84], 0],
  [16.2, [0.72, 0.6, 0.4], [0.52, 0.57, 0.68], [0.92, 0.88, 0.76], [0.32, 0.57, 0.86], [1, 0.88, 0.6], 0],
  [18.4, [0.78, 0.42, 0.24], [0.46, 0.42, 0.56], [0.98, 0.62, 0.42], [0.36, 0.38, 0.66], [1, 0.66, 0.36], 0.15],
  [19.8, [0.26, 0.26, 0.42], [0.32, 0.33, 0.52], [0.42, 0.34, 0.52], [0.12, 0.14, 0.34], [0.6, 0.4, 0.46], 0.8],
  [21, [0.2, 0.28, 0.48], [0.24, 0.31, 0.5], [0.17, 0.25, 0.44], [0.05, 0.09, 0.24], [0.24, 0.34, 0.56], 1],
  [24, [0.2, 0.28, 0.48], [0.24, 0.31, 0.5], [0.17, 0.25, 0.44], [0.05, 0.09, 0.24], [0.24, 0.34, 0.56], 1],
];
const R = { P: {}, q: 1, scale: 1, gn: 104, gs: 0.62, shN: 1536, shR: 44, lod: 1 };
function initRender(cv) {
  gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) return false;
  for (const k in SH) R.P[k] = new Prog(SH[k][0].replace('HVERT', HV), SH[k][1], k, SH[k][2]);
  R.cv = cv;
  R.maxVA = gl.getParameter(gl.MAX_VERTEX_ATTRIBS);
  /* noise: r = soft brush, g = clouds, b = leaf dabs */
  const n = 256,
    d = new Uint8Array(n * n * 4),
    leaf = new Float32Array(n * n).fill(0.25),
    rr = rng(77),
    per = (x, y, f, s) => {
      const a = x / n,
        b = y / n,
        g = (X, Y) => noise2(X * f + s, Y * f + s * 2);
      return g(a, b) * (1 - a) * (1 - b) + g(a - 1, b) * a * (1 - b) + g(a, b - 1) * (1 - a) * b + g(a - 1, b - 1) * a * b;
    };
  for (let i = 0; i < 1500; i++) {
    const cx = rr() * n,
      cy = rr() * n,
      a = rr() * TAU,
      L = 5 + rr() * 5,
      w = 2 + rr() * 2,
      v = 0.25 + rr() * 0.75,
      c = Math.cos(a),
      s = Math.sin(a);
    for (let y = -10; y <= 10; y++)
      for (let x = -10; x <= 10; x++) {
        const u = (x * c + y * s) / L,
          q = (y * c - x * s) / w;
        if (u * u + Math.abs(q) < 1) leaf[(((cy + y + n) % n) | 0) * n + (((cx + x + n) % n) | 0)] = v;
      }
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const o = (y * n + x) * 4;
      let a = 0,
        b = 0;
      for (const [f, w] of [
        [4, 0.5],
        [9, 0.3],
        [19, 0.2],
      ])
        a += per(x, y, f, f) * w;
      for (const [f, w] of [
        [3, 0.55],
        [7, 0.25],
        [15, 0.13],
        [31, 0.07],
      ])
        b += per(x, y, f, f + 40) * w;
      d[o] = clamp(a * 1.5 + 0.5, 0, 1) * 255;
      d[o + 1] = clamp(b * 1.5 + 0.5, 0, 1) * 255;
      d[o + 2] = leaf[y * n + x] * 255;
      d[o + 3] = 255;
    }
  R.noise = tex2D(n, n, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, d, gl.LINEAR, gl.REPEAT, true);
  R.leaves = leafSheet();
  /* paths and lamplight on your land */
  const still = (u, s) => {
    gl.activeTexture(gl.TEXTURE0 + u);
    const t = tex2D(s, s, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(s * s * 4), gl.LINEAR, gl.CLAMP_TO_EDGE);
    gl.activeTexture(gl.TEXTURE0);
    return t;
  };
  R.yT = still(6, YN);
  R.lT = still(7, YL);
  /* shadow map */
  R.sTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, R.sTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, R.shN, R.shN, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  for (const [k, v] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
    [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL],
  ])
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  R.sFB = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, R.sFB);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, R.sTex, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  /* terrain patch: 32 x 32 cells with a skirt */
  {
    const v = [],
      ix = [],
      m = 33;
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) v.push(i / 32, j / 32, 0);
    for (let j = 0; j < 32; j++)
      for (let i = 0; i < 32; i++) {
        const a = j * m + i;
        ix.push(a, a + m, a + 1, a + 1, a + m, a + m + 1);
      }
    const edge = (f) => {
      const b = v.length / 3;
      for (let i = 0; i < m; i++) {
        const [x, y] = f(i);
        v.push(x / 32, y / 32, 0, x / 32, y / 32, 1);
      }
      for (let i = 0; i < 32; i++) {
        const a = b + i * 2;
        ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3, a, a + 2, a + 1, a + 2, a + 3, a + 1);
      }
    };
    edge((i) => [i, 0]);
    edge((i) => [i, 32]);
    edge((i) => [0, i]);
    edge((i) => [32, i]);
    R.patch = rawVAO(v, ix);
    R.pInst = instBuf(R.patch.vao, 3, 4, 200);
  }
  {
    const v = [],
      ix = [],
      rn = rng(3);
    for (let b = 0; b < 4; b++) {
      const a = b * 1.7 + 0.4,
        x = Math.cos(a) * 0.16 * (b ? 1 : 0.2),
        z = Math.sin(a) * 0.16 * (b ? 1 : 0.2),
        w = 0.055,
        c = Math.cos(a * 2.1) * w,
        s = Math.sin(a * 2.1) * w,
        h = 0.7 + rn() * 0.4,
        lx = Math.cos(a) * 0.16,
        lz = Math.sin(a) * 0.16,
        o = v.length / 3;
      v.push(
        x - c,
        0,
        z - s,
        x + c,
        0,
        z + s,
        x - c * 0.75 + lx * 0.35,
        h * 0.5,
        z - s * 0.75 + lz * 0.35,
        x + c * 0.75 + lx * 0.35,
        h * 0.5,
        z + s * 0.75 + lz * 0.35,
        x + lx,
        h,
        z + lz,
      );
      ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3, o + 2, o + 3, o + 4);
    }
    R.blade = rawVAO(v, ix);
  }
  R.empty = gl.createVertexArray();
  R.pvao = gl.createVertexArray();
  gl.bindVertexArray(R.pvao);
  R.pbuf = gl.createBuffer();
  R.pdat = new Float32Array(700 * 8);
  gl.bindBuffer(gl.ARRAY_BUFFER, R.pbuf);
  gl.bufferData(gl.ARRAY_BUFFER, R.pdat.byteLength, gl.DYNAMIC_DRAW);
  for (const [l, o] of [
    [3, 0],
    [4, 16],
  ]) {
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, o);
    gl.vertexAttribDivisor(l, 1);
  }
  gl.bindVertexArray(null);
  R.prv = gl.createVertexArray();
  gl.bindVertexArray(R.prv);
  R.prb = gl.createBuffer();
  R.prd = new Float32Array(360 * 8);
  gl.bindBuffer(gl.ARRAY_BUFFER, R.prb);
  gl.bufferData(gl.ARRAY_BUFFER, R.prd.byteLength, gl.DYNAMIC_DRAW);
  for (const [l, o] of [
    [3, 0],
    [4, 16],
  ]) {
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, o);
    gl.vertexAttribDivisor(l, 1);
  }
  gl.bindVertexArray(null);
  /* ropes, reins and traces: rebuilt every frame into one buffer */
  R.tv = gl.createVertexArray();
  gl.bindVertexArray(R.tv);
  R.tb = gl.createBuffer();
  R.td = new Float32Array(6000 * 10);
  gl.bindBuffer(gl.ARRAY_BUFFER, R.tb);
  gl.bufferData(gl.ARRAY_BUFFER, R.td.byteLength, gl.DYNAMIC_DRAW);
  [
    [0, 3, 0],
    [1, 3, 12],
    [2, 4, 24],
  ].forEach(([l, n, o]) => {
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, o);
  });
  gl.bindVertexArray(null);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.CULL_FACE);
  return true;
}
function rawVAO(v, ix) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const vb = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vb);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  const ib = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return { vao, n: ix.length, t: gl.UNSIGNED_SHORT };
}
function instBuf(vao, loc, size, cap) {
  gl.bindVertexArray(vao);
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, cap * size * 4, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(loc, 1);
  gl.bindVertexArray(null);
  return { b, d: new Float32Array(cap * size) };
}
/* instanced plants: one growable buffer per mesh level */
function propInst(mesh, cap) {
  gl.bindVertexArray(mesh.vao);
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, cap * 32, gl.DYNAMIC_DRAW);
  for (const [l, o] of [
    [3, 0],
    [4, 16],
  ]) {
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, o);
    gl.vertexAttribDivisor(l, 1);
  }
  if (mesh.card) {
    gl.bindVertexArray(mesh.card.vao);
    for (const [l, o] of [
      [3, 0],
      [4, 16],
    ]) {
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, o);
      gl.vertexAttribDivisor(l, 1);
    }
  }
  gl.bindVertexArray(null);
  return { b, d: new Float32Array(cap * 8), cap, n: 0 };
}
/* The same mesh without instance buffers, to set down one at a time */
function single(m) {
  const f = (q) => {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, q.vb);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 12);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 28, 24);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, q.ib);
      gl.bindVertexArray(null);
      return { ...q, vao };
    },
    o = f(m);
  if (m.card) o.card = f(m.card);
  return o;
}
function uploadWorld() {
  R.hT = tex2D(WN, WN, gl.R32F, gl.RED, gl.FLOAT, H, gl.NEAREST, gl.CLAMP_TO_EDGE);
  R.gT = tex2D(WN, WN, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, GROUND, gl.LINEAR, gl.CLAMP_TO_EDGE, true);
  R.nT = tex2D(WN, WN, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, NORM, gl.LINEAR, gl.CLAMP_TO_EDGE);
  R.snT = tex2D(SNN, SNN, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, SNOWM, gl.LINEAR, gl.CLAMP_TO_EDGE);
  PROPS.forEach((p) => {
    p.iN = propInst(p.near, Math.min(p.n + 4, 900));
    if (p.far) p.iF = propInst(p.far, p.n + 4);
    if (p.gone) p.iD = propInst(p.gone, p.n + 4);
  });
}
/* tubes: [{pts, r (one radius or one per point), c: colour, glow}] -> triangles */
function tubesUp(T) {
  let n = 0;
  const d = R.td,
    seg = 5;
  for (const t of T) {
    const P = t.pts,
      N = P.length;
    if (N < 2 || n + (N - 1) * seg * 6 > 6000) continue;
    const rings = P.map((p, k) => {
      const a = P[Math.max(k - 1, 0)],
        b = P[Math.min(k + 1, N - 1)],
        f = V3.norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]),
        u = V3.norm(V3.cross(f, Math.abs(f[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
        w = V3.cross(u, f),
        r = Array.isArray(t.r) ? t.r[k] : t.r,
        o = [];
      for (let i = 0; i < seg; i++) {
        const q = (i / seg) * TAU,
          c = Math.cos(q),
          s = Math.sin(q),
          g = [u[0] * c + w[0] * s, u[1] * c + w[1] * s, u[2] * c + w[2] * s];
        o.push([p[0] + g[0] * r, p[1] + g[1] * r, p[2] + g[2] * r, g[0], g[1], g[2]]);
      }
      return o;
    });
    const m = t.glow ? 80 / 255 : 0;
    for (let k = 0; k < N - 1; k++) {
      const tw = t.twist ? 0.82 + 0.26 * ((k >> 0) % 2) : 1;
      for (let i = 0; i < seg; i++) {
        const j = (i + 1) % seg;
        for (const v of [rings[k][i], rings[k + 1][i], rings[k][j], rings[k][j], rings[k + 1][i], rings[k + 1][j]]) {
          d.set(v, n * 10);
          d[n * 10 + 6] = t.c[0] * tw;
          d[n * 10 + 7] = t.c[1] * tw;
          d[n * 10 + 8] = t.c[2] * tw;
          d[n * 10 + 9] = m;
          n++;
        }
      }
    }
  }
  if (n) {
    gl.bindBuffer(gl.ARRAY_BUFFER, R.tb);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, n * 10);
  }
  R.tn = n;
  return n;
}
const drawTubes = () => {
  if (!R.tn) return;
  gl.vertexAttrib4f(3, 0, 0, 0, 0);
  gl.vertexAttrib4f(4, 1, 1, 1, 1);
  gl.bindVertexArray(R.tv);
  gl.drawArrays(gl.TRIANGLES, 0, R.tn);
};
function sunDir(h) {
  const day = h > 5.4 && h < 19.4,
    a = day ? (h - 5.4) / 14 : ((h + 24 - 19.4) % 24) / 10,
    el = Math.sin(a * Math.PI) * (day ? 0.95 : 0.8) + 0.24,
    az = lerp(-1.5, 1.7, a) + 0.5;
  return V3.norm([Math.cos(az) * -1 * (1.1 - el * 0.4) * (a < 0.5 ? 1 : 1), el, Math.sin(az) * 0.75 + 0.35]);
}
function palette(h) {
  let i = 0;
  while (i < DAY.length - 2 && DAY[i + 1][0] <= h) i++;
  const a = DAY[i],
    b = DAY[i + 1],
    t = sstep(0, 1, (h - a[0]) / (b[0] - a[0]));
  return {
    sun: mix3(a[1], b[1], t),
    amb: mix3(a[2], b[2], t),
    hor: mix3(a[3], b[3], t),
    zen: mix3(a[4], b[4], t),
    glow: mix3(a[5], b[5], t),
    night: lerp(a[6], b[6], t),
  };
}
function frustum(m) {
  const p = [];
  for (const [i, s] of [
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [2, 1],
  ]) {
    const v = [m[3] + s * m[i], m[7] + s * m[4 + i], m[11] + s * m[8 + i], m[15] + s * m[12 + i]],
      L = Math.hypot(v[0], v[1], v[2]);
    p.push(v.map((x) => x / L));
  }
  return p;
}
const inFr = (F, x, y, z, r) => {
  for (const p of F) if (p[0] * x + p[1] * y + p[2] * z + p[3] < -r) return false;
  return true;
};
const CHY = new Float32Array(CHN * CHN * 2);
function chunkBounds() {
  for (let j = 0; j < CHN; j++)
    for (let i = 0; i < CHN; i++) {
      let a = 1e9,
        b = -1e9;
      for (let y = 0; y <= 32; y += 4)
        for (let x = 0; x <= 32; x += 4) {
          const h = H[Math.min(j * 32 + y, WN - 1) * WN + Math.min(i * 32 + x, WN - 1)];
          a = Math.min(a, h);
          b = Math.max(b, h);
        }
      CHY[(j * CHN + i) * 2] = a;
      CHY[(j * CHN + i) * 2 + 1] = b;
    }
}
/* one thing from the list of loose items. tip: it lies at an angle; mv, shed: see GLT; far: how far it reaches from where it stands */
const Z4 = [0, 0, 0, 0],
  LOG0 = new Float32Array(12),
  LOG0R = [0, 0, 0];
function itemAt(P, m, s) {
  if (s.tip) P.set({ uTip: s.tip, uPv: s.pv, uMv: s.mv, uShed: s.shed || 0, uLeaf: s.leaf || 0 });
  meshAt(P, m, s.x, s.y, s.z, s.rot, s.s || 1, s.t);
  if (s.tip) P.set({ uPv: Z4, uShed: 0, uLeaf: 1 });
}
function meshAt(P, m, x, y, z, rot = 0, s = 1, t = [1, 1, 1]) {
  gl.vertexAttrib4f(3, x, y, z, rot);
  gl.vertexAttrib4f(4, s, t[0], t[1], t[2]);
  gl.bindVertexArray(m.vao);
  gl.drawElements(gl.TRIANGLES, m.n, m.t, 0);
}

function buildInstances(F, cx, cz, eye) {
  for (const p of PROPS) {
    p.iN.n = 0;
    if (p.iF) p.iF.n = 0;
    if (p.iD) p.iD.n = 0;
  }
  const nearR = 78 * R.lod,
    view = Math.min(1500, 1500 * R.lod);
  for (let j = 0; j < CHN; j++)
    for (let i = 0; i < CHN; i++) {
      const c = j * CHN + i,
        x = i * CHUNK - HALF + 48,
        z = j * CHUNK - HALF + 48,
        d = Math.hypot(x - cx, z - cz);
      if (d > view + 70) continue;
      const y = (CHY[c * 2] + CHY[c * 2 + 1]) / 2,
        ry = (CHY[c * 2 + 1] - CHY[c * 2]) / 2 + 9;
      if (d > 150 && !inFr(F, x, y, z, 72 + ry)) continue;
      for (const p of PROPS) {
        const a = p.start[c],
          b = p.start[c + 1];
        if (a === b || d - 70 > p.max * R.lod) continue;
        if (!p.iF) {
          const q = p.iN,
            n = Math.min(b - a, q.cap - q.n);
          q.d.set(p.d.subarray(a * 8, (a + n) * 8), q.n * 8);
          q.n += n;
          continue;
        }
        if (d > nearR + 80) {
          const q = p.iD && d > 330 * R.lod ? p.iD : p.iF;
          q.d.set(p.d.subarray(a * 8, b * 8), q.n * 8);
          q.n += b - a;
          continue;
        }
        for (let k = a; k < b; k++) {
          const o = k * 8,
            e = Math.hypot(p.d[o] - eye[0], p.d[o + 2] - eye[2]),
            q = e < nearR && p.iN.n < p.iN.cap ? p.iN : p.iF;
          q.d.set(p.d.subarray(o, o + 8), q.n * 8);
          q.n++;
        }
      }
    }
  for (const p of PROPS)
    for (const q of [p.iN, p.iF, p.iD])
      if (q && q.n) {
        gl.bindBuffer(gl.ARRAY_BUFFER, q.b);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, q.d, 0, q.n * 8);
      }
}
function terrainNodes(F, cx, cz) {
  const o = R.pInst.d;
  let n = 0;
  const go = (x, z, s) => {
    const d = Math.hypot(Math.max(Math.abs(cx - x - s / 2) - s / 2, 0), Math.max(Math.abs(cz - z - s / 2) - s / 2, 0));
    if (s > CHUNK && d < s * 0.85 * Math.max(0.7, R.lod)) {
      const h = s / 2;
      go(x, z, h);
      go(x + h, z, h);
      go(x, z + h, h);
      go(x + h, z + h, h);
      return;
    }
    let a = 1e9,
      b = -1e9;
    const i0 = ((x + HALF) / CHUNK) | 0,
      j0 = ((z + HALF) / CHUNK) | 0,
      k = s / CHUNK;
    for (let j = 0; j < k; j++)
      for (let i = 0; i < k; i++) {
        const q = ((j0 + j) * CHN + i0 + i) * 2;
        a = Math.min(a, CHY[q]);
        b = Math.max(b, CHY[q + 1]);
      }
    if (b < -12.5 || !inFr(F, x + s / 2, (a + b) / 2, z + s / 2, Math.hypot(s * 0.71, (b - a) / 2 + 3)) || n >= 200) return;
    o[n * 4] = x;
    o[n * 4 + 1] = z;
    o[n * 4 + 2] = s;
    n++;
  };
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) go(i * 768 - HALF, j * 768 - HALF, 768);
  gl.bindBuffer(gl.ARRAY_BUFFER, R.pInst.b);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, o, 0, n * 4);
  return n;
}

/* coat and tack -> uniforms */
const Z8 = [0, 0, 0, 0, 0, 0, 0, 0],
  HARN = { uL1: [0.3, 0.19, 0.13], uL2: [0.85, 0.68, 0.34] };
const MOTTLED = [2, 4, 5, 8, 9];
function horseLook(h) {
  const c = h.coat,
    s = SADDLES[h.saddle],
    b = BLANKETS[h.blanket];
  const ds = h.dyeS,
    db = h.dyeB,
    D = h.dirt || Z8;
  return {
    uDL: [D[0], D[1], D[2], D[3]],
    uDR: [D[4], D[5], D[6], D[7]],
    uGlo: h.glo || 0,
    uWetH: h.wetH || 0,
    uRib: hex(h.rib || '#e2583c'),
    uCA: hex(c.a),
    uCB: hex(c.b),
    uCM: hex(c.m),
    uCP: [...hex(c.p || '#2a211d'), c.pa || 0],
    uPat: [c.pat || 0, c.seed || 0, c.amt || 0.5, c.blaze || 0],
    uSock: (c.sock || [0, 0, 0, 0]).map((x) => x / 1.55),
    uL1: hex(s ? ds || s.c[0] : '#7a4a2c'),
    uL2: hex(s ? s.c[1] : '#d8b25a'),
    uB1: hex(b ? (db && db[0]) || b.c[0] : '#ffffff'),
    uB2: hex(b ? (db && db[1]) || b.c[1] : '#ffffff'),
    uB3: hex(b ? (db && db[2]) || b.c[2] : '#ffffff'),
    uBP: b ? b.pat : 0,
    uMot: MOTTLED.includes(c.pat) && c.key !== 'roan' && c.key !== 'straw' ? 1 : 0,
    uEyeP: HORSE.EYE.p,
    uNosC: HORSE.NOS.c,
    uNosD: HORSE.NOS.d,
  };
}
let hiT = 0; // close-up meshes are made one at a time so nothing stutters
function drawHorse(P, h, bones, dist, shadow, still) {
  P.set({
    uB: bones,
    uScale: HORSE.WS * (h.sc || 1),
    uWind: still ? [0, 0, 0] : [1.3 - Math.sin(h.yaw) * h.v, 0.4, 1.6 - Math.cos(h.yaw) * h.v],
  });
  if (!shadow) P.set(h.look || (h.look = horseLook(h)));
  const d = (p) => {
      const m = HORSE.get(h.kind, p);
      gl.bindVertexArray(m.vao);
      gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0);
    },
    made = HORSE.MS.kind[h.kind] || {};
  let lod = dist > 42 * R.lod ? 'far' : 'lo';
  if (!shadow && dist < 11 && (still || h._hi)) {
    if (made.hi || still || performance.now() - hiT > 700) {
      if (!made.hi) hiT = performance.now();
      lod = 'hi';
    }
  }
  gl.disable(gl.CULL_FACE);
  d(lod);
  if (dist < 300) d(dist < 60 && (h.mane || h.tail) ? `hair|${h.mane || 'natural'}|${h.tail || 'natural'}` : 'hair');
  if (dist < 120) {
    if (h.blanket) d('blanket');
    if (h.saddle && !h.harn) {
      d('saddle');
      if ((SADDLES[h.saddle] || {}).bags) d('bags');
    }
    if (h.harn) {
      if (!shadow) P.set(HARN);
      d('harness');
      if (!shadow) h.look = null;
    }
  }
}

/* the sky's own colours, pulled about by the weather. wx: {cov, wet, rain, snow, fog, flash, bow, cover, wind: [x, z]} */
const FAIR = { cov: 0, wet: 0, rain: 0, snow: 0, fog: 0, flash: 0, bow: 0, win: 0, fro: 0, wind: [1, 1], sea: [0, 1, 0, 0] };
function weatherPal(p, w) {
  const L = (c) => c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15,
    gy = (c, k, t = [0.96, 1, 1.06], m = 1) => {
      const l = L(c) * m;
      return mix3(c, [l * t[0], l * t[1], l * t[2]], k);
    },
    k = w.cov,
    f = Math.min(1, w.fog);
  const q = {
    ...p,
    sun: p.sun.map((v) => v * (1 - 0.62 * k) * (1 - 0.45 * f)),
    amb: gy(p.amb, 0.5 * k, [0.95, 1, 1.05], 1 - 0.06 * k).map((v) => v + w.flash * 0.3),
    hor: gy(p.hor, Math.max(0.8 * k, 0.6 * f), [0.96, 1, 1.04], 1 - 0.2 * k).map((v) => v + w.flash * 0.28),
    zen: gy(p.zen, 0.8 * k, [0.92, 1, 1.1], 1 + 0.18 * k - 0.1 * f).map((v) => v + w.flash * 0.34),
    glow: gy(p.glow, 0.85 * k, [1, 1, 1], 1 - 0.3 * k),
  };
  if (f > 0.01) q.zen = mix3(q.zen, q.hor, 0.75 * f);
  return q;
}

/* place a wagon. Returns the body matrix */
function cartPose(c) {
  const B = c.bones || (c.bones = new Float32Array(24 * 16)),
    M = M4.chain(
      M4.t(c.x, c.y, c.z),
      M4.ry(c.yaw),
      M4.t(0, 0.62, 0),
      M4.rx(-(c.pitch || 0)),
      M4.rz(c.roll || 0),
      M4.t(0, -0.62 + (c.bob || 0), 0),
    );
  B.set(M, 0);
  B.set(M4.mul(M, M4.chain(M4.t(0, 0.62, 0), M4.rx(c.spin || 0), M4.t(0, -0.62, 0))), 16);
  const n = WHOLE.includes(c.kind) ? (c.load ? 1 : 0) : c.load || 0;
  for (let i = 0; i < 6; i++) {
    const on = i < n,
      h = on ? (c.hop || 0) * (0.5 + 0.5 * Math.sin(i * 2.3 + (c.spin || 0) * 9)) : 0;
    B.set(on ? M4.mul(M, M4.t(0, h, 0)) : M4.mul(M, M4.s(0, 0, 0)), (2 + i) * 16);
  }
  c.m = CART;
  c.more = [...(n ? [LOADS[c.kind] || LOADS.crate] : []), ...(c.hood ? [LOADS.hood] : [])];
  return M;
}

/* S: {eye, tgt, fov, hour, t, statics, horses, people, items, parts, focus, push, wx, tubes, carts, prints} */
function renderFrame(S) {
  const w = R.cv.width,
    h = R.cv.height,
    asp = w / h,
    V = M4.look(S.eye, S.tgt),
    Pj = M4.persp(S.fov, asp, 0.25, 4200),
    VP = M4.mul(Pj, V),
    F = frustum(VP),
    wx = S.wx || FAIR,
    pal = weatherPal(palette(S.hour), wx),
    sun = sunDir(S.hour);
  const cx = S.eye[0],
    cz = S.eye[2],
    fx = S.focus[0],
    fz = S.focus[2];
  /* shadow camera follows the player, snapped to texels */
  const f = V3.norm(V3.sub(S.tgt, S.eye)),
    c0 = [fx + f[0] * R.shR * 0.45, S.focus[1], fz + f[2] * R.shR * 0.45],
    LV0 = M4.look(sun, [0, 0, 0]),
    q = M4.pt(LV0, ...c0),
    tx = (2 * R.shR) / R.shN;
  q[0] = Math.round(q[0] / tx) * tx;
  q[1] = Math.round(q[1] / tx) * tx;
  const SV = M4.mul(M4.ortho(R.shR, R.shR, 1, 260), M4.mul(M4.t(-q[0], -q[1], -q[2] - 120), LV0)),
    hazeD = (S.fog || 0.00078) * (1 + wx.cov * 0.7 + wx.rain * 1.6 + wx.snow * 3.2) + wx.fog * 0.0135;
  const U = {
    uVP: VP,
    uSVP: SV,
    uCam: S.eye,
    uSun: sun,
    uSunC: pal.sun,
    uAmb: pal.amb,
    uHor: pal.hor,
    uZen: pal.zen,
    uGlow: pal.glow,
    uT: S.t,
    uFog: hazeD,
    uNight: pal.night,
    uSh: 1,
    uWx: [wx.cov, wx.wet, wx.rain, wx.bow],
    uSea: wx.sea,
    uSnow: [wx.win, wx.fro],
    uLeaf: 0,
    uFoc: S.clear || S.focus,
    uCut: 0,
    uGh: [0, 0, 0, 0],
    uSx: 1,
  };
  const bind = (u, t) => {
    gl.activeTexture(gl.TEXTURE0 + u);
    gl.bindTexture(gl.TEXTURE_2D, t);
  };
  buildInstances(F, cx, cz, S.eye);
  const hb = [];
  for (const o of S.horses) {
    o._d = Math.hypot(o.x - cx, o.y - S.eye[1], o.z - cz);
    o._v = o._d < 700 && inFr(F, o.x, o.y + 1.2, o.z, 3);
    if (o._v || o._d < 60) hb.push(o);
  }

  hb.sort((a, b) => a._d - b._d).forEach((o, i) => (o._hi = i < 2));
  const crit = S.fauna || [];
  for (const o of crit) {
    o._d = Math.hypot(o.x - cx, o.y - S.eye[1], o.z - cz);
    o._v = o._d < 130 && inFr(F, o.x, o.y + 0.4, o.z, 1.2);
    o._s = o._d < 32 && Math.hypot(o.x - fx, o.z - fz) < R.shR;
    if (o.m && (o._v || o._s)) poseCritter(o);
  }
  bind(0, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, R.sFB);
  gl.viewport(0, 0, R.shN, R.shN);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.POLYGON_OFFSET_FILL);
  gl.polygonOffset(1.6, 2.5);
  let P = R.P.dprop.use({ uSVP: SV });
  gl.disable(gl.CULL_FACE);
  for (const p of PROPS)
    if (p.cast && p.iN.n) {
      gl.bindVertexArray(p.near.vao);
      gl.drawElementsInstanced(gl.TRIANGLES, p.near.n, p.near.t, 0, p.iN.n);
    }
  for (const s of S.statics) if (Math.hypot(s.x - fx, s.z - fz) < R.shR + s.R) meshAt(P, s.m, s.x, s.y, s.z, s.rot, s.s || 1);
  for (const s of S.items) if (s.sh && Math.hypot(s.x - fx, s.z - fz) < R.shR) itemAt(P, s.m, s);
  bind(5, R.leaves);
  P = R.P.dleaf.use({ uSVP: SV, uSun: sun, uWx: U.uWx, uSea: U.uSea, uT: S.t, uSx: 1 });
  for (const p of PROPS)
    if (p.cast && p.iN.n && p.near.card) {
      P.set({ uLeaf: p.fall || 0 });
      gl.bindVertexArray(p.near.card.vao);
      gl.drawElementsInstanced(gl.TRIANGLES, p.near.card.n, p.near.card.t, 0, p.iN.n);
    }
  P.set({ uLeaf: 1 });
  for (const s of S.items) if (s.sh && s.m.card && Math.hypot(s.x - fx, s.z - fz) < R.shR) itemAt(P, s.m.card, s);
  /* horses first, then riders, who place the stirrups and reins, and only then draw */
  for (const o of hb) {
    o.bones = o.bones || new Float32Array(HORSE.BONES * 16);
    HORSE.pose(o, o.bones);
  }
  for (const c of S.carts || []) cartPose(c);
  /* a rider is drawn only with a horse that was posed for this very picture, and somebody far off or out of sight costs next to nothing */
  for (const o of S.people) {
    const c = o.bench || o.on || o;
    o._d = Math.hypot(o.x - cx, o.y - S.eye[1], o.z - cz);
    o._off = o !== S.people[0] && ((o.on && !o.bench && !(o.on._v || o.on._d < 60)) || (o._d > 26 && !inFr(F, c.x, c.y + 1.6, c.z, 2.4)));
    if (o._off) continue;
    o.bones = o.bones || new Float32Array(24 * 16);
    o.mount = o.bench
      ? M4.mul(cartPose(o.bench), M4.t(o.seat || 0, 1.37 - 0.8, 0.6))
      : o.sit
        ? M4.chain(M4.t(o.x, o.y + o.sit - 0.8, o.z), M4.ry(o.yaw))
        : o.on
          ? M4.mul(HORSE.seatOf(o.on), M4.t(0, -0.8, 0))
          : null;
    posePerson(o, o.bones);
  }
  const tubes = S.tubes ? tubesUp(typeof S.tubes === 'function' ? S.tubes() : S.tubes) : (R.tn = 0),
    carts = S.carts || [];
  P = R.P.dhorse.use({ uVP: SV, uT: S.t });
  for (const o of hb) if (o._d < 75) drawHorse(P, o, o.bones, o._d < 15 ? 20 : 90, true); // at a distance a plainer horse throws the same shadow
  P = R.P.dskin.use({ uSVP: SV });
  const folk = () => {
    for (const o of carts) {
      P.set({ uB: o.bones });
      for (const m of [o.m, ...o.more]) {
        gl.bindVertexArray(m.vao);
        gl.drawElements(gl.TRIANGLES, m.n, m.t, 0);
      }
    }
    for (const o of S.people) {
      if (o.hide || o._off) continue;
      const m = o.mf && (o._d > 19 || !o.m) ? o.mf : o.m;
      P.set({ uB: o.bones });
      gl.bindVertexArray(m.vao);
      gl.drawElements(gl.TRIANGLES, m.n, m.t, 0);
      if (o.held) {
        P.set({ uB: o.toolB });
        gl.bindVertexArray(o.held.vao);
        gl.drawElements(gl.TRIANGLES, o.held.n, o.held.t, 0);
      }
    }
  };
  const beasts = (k) => {
    for (const o of crit)
      if (o[k] && o.m && o.bones) {
        const m = k === '_s' || o._d > 17 ? o.m.far || o.m : o.m;
        P.set({ uB: o.bones });
        gl.bindVertexArray(m.vao);
        gl.drawElements(gl.TRIANGLES, m.n, m.t, 0);
      }
  };
  folk();
  beasts('_s');
  if (tubes) {
    R.P.dprop.use({ uSVP: SV });
    drawTubes();
  }
  gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.enable(gl.CULL_FACE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, w, h);
  gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
  bind(0, R.sTex);
  bind(1, R.noise);
  bind(2, R.hT);
  bind(3, R.gT);
  bind(4, R.nT);
  bind(8, R.snT);

  P = R.P.horse.use(U);
  for (const o of hb) if (o._v) drawHorse(P, o, o.bones, o._d, false);
  P = R.P.skin.use(U);
  gl.disable(gl.CULL_FACE);
  folk();
  beasts('_v');
  if (S.flies) {
    drawFlies(R.P.fly.use(U));
  }
  gl.enable(gl.CULL_FACE);
  P = R.P.prop.use(U);
  if (tubes) {
    gl.disable(gl.CULL_FACE);
    drawTubes();
    gl.enable(gl.CULL_FACE);
  }
  for (const s of S.statics) {
    s._v = Math.hypot(s.x - cx, s.z - cz) < (s.far || 900) && inFr(F, s.x, s.y + 3, s.z, s.R) && !(s.cut > 0.98);
    if (!s._v) continue;
    if (s.cut) {
      P.set({ uCut: s.cut });
      gl.disable(gl.CULL_FACE);
    }
    meshAt(P, s.m, s.x, s.y, s.z, s.rot, s.s || 1);
    if (s.cut) {
      P.set({ uCut: 0 });
      gl.enable(gl.CULL_FACE);
    }
  }
  P.set({ uLeaf: 1 });
  for (const s of S.items) if (inFr(F, s.x, s.y + 1, s.z, s.far || 5)) itemAt(P, s.m, s);
  const plants = (part) => {
    for (const p of PROPS) {
      if (!p.iN.n && !(p.iF && p.iF.n) && !(p.iD && p.iD.n)) continue;
      P.set({ uLeaf: p.fall || 0 });
      for (const [m0, b] of [
        [p.near, p.iN],
        [p.far, p.iF],
        [p.gone, p.iD],
      ])
        if (b && b.n) {
          const m = part ? m0.card : m0;
          if (!m) continue;
          gl.bindVertexArray(m.vao);
          gl.drawElementsInstanced(gl.TRIANGLES, m.n, m.t, 0, b.n);
        }
    }
  };
  plants(0);
  R.P.terrain.use(U);
  const tn = terrainNodes(F, cx, cz);
  gl.bindVertexArray(R.patch.vao);
  gl.drawElementsInstanced(gl.TRIANGLES, R.patch.n, R.patch.t, 0, tn);
  gl.disable(gl.CULL_FACE);
  gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  P = R.P.leaf.use(U);
  plants(1);
  P.set({ uLeaf: 0 });
  for (const s of S.statics) if (s._v && s.m.card) meshAt(P, s.m.card, s.x, s.y, s.z, s.rot, s.s || 1, [0.36, 0.54, 0.24]);
  P.set({ uLeaf: 1 });
  for (const s of S.items) if (s.m.card && inFr(F, s.x, s.y + 1, s.z, s.far || 5)) itemAt(P, s.m.card, s);
  if (S.ghost && S.ghost.m.card) {
    const q = S.ghost;
    P.set({ uLeaf: 0, uSx: q.sx || 1 });
    meshAt(P, q.m.card, q.x, q.y, q.z, q.rot, 1, q.sel ? [1, 0.84, 0.36] : q.bad ? [0.95, 0.34, 0.26] : [0.5, 0.72, 0.44]);
    P.set({ uSx: 1 });
  }
  gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  const gr = R.gn * R.gs * 0.5 * 0.78;
  R.P.grass.use({
    ...U,
    uGr: [cx + f[0] * gr, cz + f[2] * gr, R.gs, R.gn],
    uPush: S.push,
    uLog: S.felled ? S.felled.L : LOG0,
    uLogR: S.felled ? S.felled.R : LOG0R,
  });
  gl.disable(gl.CULL_FACE);
  gl.bindVertexArray(R.blade.vao);
  gl.drawElementsInstanced(gl.TRIANGLES, R.blade.n, R.blade.t, 0, R.gn * R.gn);
  R.P.sky.use({ ...U, uIVP: M4.inv(VP) });
  gl.bindVertexArray(R.empty);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.depthMask(false);
  if (S.ghost) {
    const q = S.ghost;
    P = R.P.prop.use(U);
    P.set({ uSx: q.sx || 1 });
    gl.depthMask(true);
    gl.colorMask(false, false, false, false);
    meshAt(P, q.m, q.x, q.y, q.z, q.rot);
    gl.colorMask(true, true, true, true);
    P.set({ uGh: q.sel ? [1, 0.78, 0.26, 0.5] : q.bad ? [0.95, 0.22, 0.16, 0.55] : [0.8, 1, 0.86, 0.2] });
    meshAt(P, q.m, q.x, q.y, q.z, q.rot);
    P.set({ uGh: U.uGh, uSx: 1 });
    gl.depthMask(false);
  }
  /* a soft dark spot under each foot, stronger the closer the foot is to the ground, so nothing seems to float */
  const spots = [];
  for (const o of hb)
    if (o._v && o._d < 48 && spots.length < 50 && (o.an.lie || 0) < 0.5) {
      for (const q of HORSE.soles(o)) {
        const k = 1 - clamp((q[1] - hAt(q[0], q[2]) - 0.02) / 0.32, 0, 1);
        if (k > 0.1) spots.push([q[0], 0, q[2], 0, 0.19 * o.sc, 0.62 * k * k, 2, 0]);
      }
      spots.push([o.x, 0, o.z, 0, 1.15 * o.sc, 0.2 * (1 - clamp((o.hgt || 0) / 1.5, 0, 1)), 2, 0]);
    }
  for (const o of S.people)
    if (!o.hide && !o.on && !o.bench && spots.length < 58 && Math.hypot(o.x - cx, o.z - cz) < 40)
      spots.push([o.x, 0, o.z, 0, 0.34, 0.42 * (1 - clamp(o.y - hAt(o.x, o.z), 0, 1)), 2, 0]);
  for (const o of crit)
    if (o._v && o._d < 45 && o.in > 0.3 && o.k !== 'fish' && !FAUNA[o.k].wet && o.st !== 'climb' && spots.length < 70)
      spots.push([o.x, 0, o.z, 0, 0.2 * o.sc, 0.42 * (1 - clamp(o.jy || 0, 0, 1)), 2, 0]);
  const marks = [...(S.prints || []).slice(0, 280), ...spots];
  if (marks.length) {
    const n = Math.min(marks.length, 360);
    for (let i = 0; i < n; i++) R.prd.set(marks[i], i * 8);
    gl.bindBuffer(gl.ARRAY_BUFFER, R.prb);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, R.prd, 0, n * 8);
    R.P.print.use(U);
    gl.bindVertexArray(R.prv);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    gl.bindVertexArray(R.empty);
  }
  R.P.water.use(U);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  for (const [L, c] of [
    [S.beams, [1, 0.95, 0.76, 0]],
    [S.cols, [0.45, 0.96, 1, 1]],
  ])
    if (L && L.length) {
      const P = R.P.beam.use({ uVP: VP, uCam: S.eye, uB2: c });
      gl.disable(gl.CULL_FACE);
      gl.bindVertexArray(R.empty);
      for (const [x, y, z, a, k, sn] of L) {
        P.set({ uB0: [x, y, z, a], uB1: k });
        if (sn) P.set({ uB2: [0.02, 0.38, 1, 1] });
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 18);
      }
    }
  if (S.parts.length) {
    const n = Math.min(S.parts.length, 700);
    for (let i = 0; i < n; i++) {
      const p = S.parts[i],
        a = p.a * clamp(p.l / (p.L * 0.4), 0, 1),
        k = i * 8;
      R.pdat[k] = p.x;
      R.pdat[k + 1] = p.y;
      R.pdat[k + 2] = p.z;
      R.pdat[k + 3] = p.s;
      R.pdat[k + 4] = p.c[0];
      R.pdat[k + 5] = p.c[1];
      R.pdat[k + 6] = p.c[2];
      R.pdat[k + 7] = a;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, R.pbuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, R.pdat, 0, n * 8);
    R.P.part.use({ uVP: VP, uCam: S.eye, uRi: [V[0], V[4], V[8]], uUp: [V[1], V[5], V[9]] });
    gl.bindVertexArray(R.pvao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
  }
  for (const [k, a] of [
    [0, wx.rain],
    [1, wx.snow],
  ])
    if (a > 0.02) {
      const v = k ? [wx.wind[0] * 0.9, -1.7, wx.wind[1] * 0.9] : [wx.wind[0] * 2.2, -19, wx.wind[1] * 2.2],
        o = (R.off = R.off || [
          [0, 0, 0],
          [0, 0, 0],
        ]),
        B = [30, 18, 30],
        dt = Math.min(0.1, Math.max(0, S.t - (R.offT ?? S.t)));
      o[k] = o[k].map((q, i) => (q + v[i] * dt) % B[i]);
      R.P.rain.use({
        uVP: VP,
        uCam: S.eye,
        uVel: v,
        uOff: o[k],
        uRi: [V[0], V[4], V[8]],
        uUp: [V[1], V[5], V[9]],
        uT: S.t,
        uKind: k,
        uC: k ? [...mix3(pal.amb, [1, 1, 1], 0.55), 0.92] : [...mix3(pal.amb, [0.85, 0.92, 1], 0.5), 0.42],
      });
      gl.bindVertexArray(R.empty);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round((k ? 900 : 1300) * a * (R.lod < 0.8 ? 0.6 : 1)));
    }
  R.offT = S.t;
  gl.depthMask(true);
  gl.disable(gl.BLEND);
  gl.bindVertexArray(null);
  S.VP = VP;
  return VP;
}

/* A still of one horse on a clear background, for menus. */
const POSE0 = () => ({ graze: 0, up: 0, look: 0, nod: 0, ears: 0, pitch: 0 });
function portrait(h, w, hh, opt = {}) {
  const foal = !!h.foal,
    kind = foal ? 'foal' : h.kind,
    o = {
      ...HORSE.still(),
      x: 0,
      y: 0.01,
      z: 0,
      yaw: 0,
      kind,
      sc: Math.min(1.12, HORSE.KIND[kind].z * (h.size || 1)) * (foal ? 0.8 : 1),
      t: 1.2,
      sd: 0,
      an: { ...POSE0(), up: 0.5, look: 0.16, ...(opt.an || {}) },
      ...(opt.st || {}),
    },
    bn = HORSE.pose(o, new Float32Array(HORSE.BONES * 16));
  const a = opt.a ?? 1.0,
    D = opt.d || 5.7 * clamp(o.sc, 0.86, 1.14),
    ey = [Math.sin(a) * D, opt.y || 1.7, Math.cos(a) * D + 0.2],
    VP = M4.mul(M4.persp(opt.fov || 0.47, w / hh, 0.1, 30), M4.look(ey, opt.at || [0, 1.08, 0.14]));
  return toCanvas(w, hh, () => {
    const q = { ...h, kind, sc: o.sc };
    q.look = horseLook(q);
    drawHorse(R.P.horse.use(STUDIO(VP, ey)), q, bn, 0, false, true);
  });
}
const STUDIO = (VP, ey) => ({
  uWx: [0, 0, 0, 0],
  uSea: [0, 1, 0, 0],
  uSnow: [0, 0],
  uLeaf: 0,
  uFoc: [0, -99, 0],
  uCut: 0,
  uVP: VP,
  uSVP: M4.id(),
  uCam: ey,
  uSun: V3.norm([0.75, 0.75, 0.55]),
  uSunC: [0.64, 0.58, 0.46],
  uAmb: [0.56, 0.6, 0.68],
  uHor: [1, 1, 1],
  uZen: [1, 1, 1],
  uGlow: [1, 1, 1],
  uT: 0,
  uFog: 0,
  uNight: 0,
  uSh: 0,
  uGh: [0, 0, 0, 0],
  uSx: 1,
});
/* A still of a building or prop. */
function propShot(m, w, hh, rad, up = 1.6) {
  const D = rad * 2.5,
    a = 0.62,
    ey = [Math.sin(a) * D, D * 0.42 + up, Math.cos(a) * D],
    VP = M4.mul(M4.persp(0.62, w / hh, 0.1, 200), M4.look(ey, [0, up, 0]));
  return toCanvas(w, hh, () => {
    const U = STUDIO(VP, ey),
      P = R.P.prop.use(U);
    meshAt(P, m, 0, 0, 0);
    if (m.card) {
      gl.activeTexture(gl.TEXTURE5);
      gl.bindTexture(gl.TEXTURE_2D, R.leaves);
      gl.disable(gl.CULL_FACE);
      meshAt(R.P.leaf.use(U), m.card, 0, 0, 0, 0, 1, [0.36, 0.54, 0.24]);
      gl.enable(gl.CULL_FACE);
    }
  });
}
function toCanvas(w, hh, paint) {
  if (!R.fb) R.fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, R.fb);
  const ss = 2,
    W = w * ss,
    HH = hh * ss;
  if (R.fbw !== W || R.fbh !== HH) {
    if (R.rc) {
      gl.deleteRenderbuffer(R.rc);
      gl.deleteRenderbuffer(R.rd);
    }
    R.rc = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, R.rc);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, W, HH);
    R.rd = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, R.rd);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, W, HH);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, R.rc);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, R.rd);
    R.fbw = W;
    R.fbh = HH;
  }
  gl.viewport(0, 0, W, HH);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, R.noise);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, R.sTex);
  paint();
  const px = new Uint8Array(W * HH * 4);
  gl.readPixels(0, 0, W, HH, gl.RGBA, gl.UNSIGNED_BYTE, px);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.clearColor(0, 0, 0, 1);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = hh;
  const x = c.getContext('2d'),
    im = x.createImageData(w, hh);
  for (let j = 0; j < hh; j++)
    for (let i = 0; i < w; i++) {
      let r = 0,
        g = 0,
        b = 0,
        al = 0;
      for (let v = 0; v < ss; v++)
        for (let u = 0; u < ss; u++) {
          const k = ((HH - 1 - j * ss - v) * W + i * ss + u) * 4,
            A = px[k + 3] / 255;
          r += px[k] * A;
          g += px[k + 1] * A;
          b += px[k + 2] * A;
          al += A;
        }
      const k = (j * w + i) * 4;
      if (al) {
        im.data[k] = r / al;
        im.data[k + 1] = g / al;
        im.data[k + 2] = b / al;
        im.data[k + 3] = (al / (ss * ss)) * 255;
      }
    }
  x.putImageData(im, 0, 0);
  return c;
}
