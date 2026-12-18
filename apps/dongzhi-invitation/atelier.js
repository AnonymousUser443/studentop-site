// Joint coordinates refer to each painted plate before compression. One GL
// context serves the opening, the projected show and the little album leaves.
const atelier=(()=>{
 const joints=`
 vec2 hinge(vec2 p,vec2 o,float a){
   return rot(a)*(p-o)+o-p;
 }
 // Shallow rotation of a card about a vertical spine, projected at distance f.
 vec2 hingeY(vec2 p,vec2 o,float a,float f){
   vec2 d=p-o;
   return vec2(d.x*cos(a),d.y)*f/(f+d.x*sin(a))-d;
 }
 float band(float q,float x,float y,float r){
   return smoothstep(x-r,x,q)*(1.-smoothstep(y,y+r,q));
 }
 vec2 articulate(vec2 uv,float t,vec2 look,float tap){
  float breath=sin(1.79*t),wind=sin(t*1.18+.49)*.61+sin(2.14*t)*.39;
  if(part==4||part==11){
   // A single transform keeps the hand shapes and both grips on the lantern.
   // Bind the same motion to each cuff and let it die at the elbow.
   vec2 size=vec2(1672.,941.),p=uv*size;
   vec2 o=vec2(1010.,656.);
   float lift=pose.x+.77*tap;
   vec2 carry=vec2(-11.*lift+3.5*wind,-7.5*sin(t*1.79-.4)-41.*lift);
   carry+=hinge(p,o,.011*sin(1.6*t)+.039*lift);
   carry+=(p-o)*(.041*lift);
   if(part==11){
    vec2 q=p;
    float tail=smoothstep(1278.,1645.,p.x);
    float f=t*2.62-(p.x-1270.)*.0107-smoothstep(680.,738.,p.y)*.94;
    q+=tail*vec2(7.*cos(f),17.*sin(f)+9.*sin(.69*f+1.)-14.*pose.w);
    float thread=smoothstep(734.,766.,p.y)*band(p.x,886.,940.,18.);
    q+=thread*hinge(p,vec2(918.,738.),.076*sin(t*2.68-.6)+.117*pose.w);
    q+=thread*smoothstep(841.,858.,p.y)*hinge(p,vec2(916.,845.),.138*sin(t*2.68-1.5)+.17*pose.w);
    return (q+carry)/size;
   }
   vec2 q=p;
   float head=band(p.x,956.,1373.,71.)*(1.-smoothstep(426.,510.,p.y));
   vec2 face=vec2(1225.,438.);
   q+=head*(hinge(p,face,.026*sin(t*1.35-.19)+.052*look.x-.052*lift)+vec2(7.*look.x,-5.*breath+5.*look.y+4.*lift));
   q+=head*hingeY(p,face,.047*sin(t*.91)+look.x*.115,1690.);
   q.x+=(1.-smoothstep(12.,98.,p.y))*(13.*sin(t*2.38-.7)+12.*pose.w);
   q.y+=local(p-vec2(1416.,219.),vec2(78.,154.))*9.*sin(2.59*t-p.x*.022);
   q.x+=local(p-vec2(1051.,406.),vec2(40.,58.))*(7.*sin(t*2.56-.44)+5.*pose.w);
   q.y-=4.*breath*local(p-vec2(1200.,501.),vec2(386.,151.));
   float scarf=smoothstep(1364.,1682.,p.x)*band(p.y,323.,469.+(p.x-1421.)*.43,67.);
   float z=t*2.38-(p.x-1350.)*.0107-.69*smoothstep(363.,474.,p.y);
   q.y+=scarf*(26.*sin(z)+12.*sin(1.62*z-.73)-17.*pose.w);
   // Lock both grips to the painted cuffs. Only relax the displacement
   // beyond the inner green seam, towards the silk at the bottom edge.
   float left=band(p.x,789.,908.,116.)*band(p.y,687.,818.,102.);
   float right=band(p.x,1160.,1296.,128.)*band(p.y,701.,833.,103.);
   q=mix(q,p+carry,max(left,right));
   return q/size;
  }
  if(part==5){
   // The accordion is rigid at the eye and opens along the folds. The two
   // leaf fins are phase-offset. Gravity pulls the tag back under the gill.
   vec2 size=vec2(1774.,887.),p=uv*size,q=p;
   float air=pose.x,tail=smoothstep(986.,1712.,p.x);
   float a=2.73*t-5.54*uv.x-1.19*smoothstep(.36,.6,uv.y);
   float flex=.24+.76*air+.35*abs(tap);
   q.y+=tail*flex*(74.*sin(a)+24.*sin(a*1.73+1.)-76.*pose.w);
   q.x+=tail*flex*(34.*cos(a)-38.*sin(a*.87)*sin(a*.87));
   q+=tail*hingeY(p,vec2(1016.,420.),(.2+.19*air)*sin(a*.83),1990.);
   float crest=(1.-smoothstep(54.,194.,p.y))*smoothstep(450.,875.,p.x);
   q+=crest*vec2(13.*sin(t*2.35),15.*cos(t*2.35));
   float fin=smoothstep(608.,737.,p.y)*band(p.x,570.,833.,84.);
   q+=fin*vec2(16.*sin(a-.4),19.*cos(a-.4));
   float stretch=.018*sin(t*1.96-.34)+.046*tap;
   q.x+=max(0.,min(p.x,1030.)-401.)*stretch;
   float tag=smoothstep(565.,632.,p.y)*(1.-smoothstep(469.,547.,p.x));
   q+=tag*hinge(p,vec2(404.,573.),-turn+.12*sin(t*2.5-.21)+.19*air*sin(t*2.)+.32*pose.w);
   return q/size;
  }
  if(part==6){
   vec2 size=vec2(1570.,1002.),p=uv*size,q=p;
   float tip=smoothstep(897.,1433.,p.x);
   float tail=tip*(1.-smoothstep(505.,670.,p.y))+.65*(1.-smoothstep(21.,201.,p.y))*band(p.x,1110.,1212.,107.);
   q+=tail*vec2(24.*sin(t*2.12-3.95*uv.x),48.*sin(t*2.49-5.7*uv.x)+31.*pose.w);
   q+=tail*hinge(p,vec2(1369.,383.),.125*cos(t*2.15));
   float head=1.-smoothstep(650.,940.,p.x);
   q+=head*(1.-smoothstep(543.,692.,p.y))*hinge(p,vec2(599.,590.),.037*sin(1.51*t)+.067*look.x-.049*tap);
   q.y+=(1.-smoothstep(49.,425.,p.x))*23.*sin(3.41*t+.007*p.x);
   q.y+=local(p-vec2(1197.,712.),vec2(104.,64.))*21.*sin(3.22*t);
   q.y+=local(p-vec2(605.,669.),vec2(68.,35.))*6.5*sin(3.1*t);
   // The seal and paws lead the body by a fraction of a beat.
   float post=smoothstep(618.,694.,p.y)*(1.-smoothstep(790.,910.,p.x));
   q+=post*(hinge(p,vec2(586.,695.),-.048*sin(t*2.14)-.082*pose.w)
     +hingeY(p,vec2(586.,695.),.21*sin(t*1.78)+.23*tap,910.)+vec2(7.*look.x,-13.*breath+19.*tap));
   return q/size;
  }
  if(part==7){
   vec2 size=vec2(1777.,885.),p=uv*size,q=p;
   float head=(1.-smoothstep(461.,566.,p.y))*smoothstep(943.,1055.,p.x)*(1.-smoothstep(1438.,1595.,p.x));
   vec2 neck=vec2(1271.,510.);
   q+=head*(hinge(p,neck,.031*sin(1.22*t)-.053*tap+.036*look.x)+vec2(6.*look.x,-8.*breath+5.*look.y));
   q.x+=14.*sin(2.49*t-.31)*(1.-smoothstep(0.,125.,p.y));
   q.y+=local(p-vec2(1463.,258.),vec2(87.,181.))*13.*sin(t*2.66-.012*p.x);
   q.x+=local(p-vec2(1035.,457.),vec2(49.,63.))*(10.*sin(2.85*t)+6.*pose.w);
   float scarf=smoothstep(1448.,1777.,p.x)*band(p.y,459.,626.,93.);
   q.y+=scarf*(22.*sin(2.51*t-uv.x*11.)+11.*cos(3.73*t-uv.x*16.));
   vec2 o=vec2(839.,554.);
   float hold=smoothstep(351.,398.,p.y)*(1.-smoothstep(719.,885.,p.y))*
     (1.-smoothstep(1110.,1240.,p.x));
   hold*=1.-(1.-smoothstep(484.,523.,p.y))*smoothstep(959.,1023.,p.x);
   q+=hold*(hinge(p,o,.036*sin(t*1.83)+.122*tap)
       +hingeY(p,o,.156*sin(t*1.33)+.123*look.x,1180.)+vec2(9.*wind-12.*tap,-10.*sin(t*1.79-.42)-39.*tap));
   return q/size;
  }
  if(part==8||part==10){
   bool right=part==8;
   vec2 size=right?vec2(1353.,1163.):vec2(1536.,1024.);
   vec2 p=uv*size,q=p;
   float jaw=right?smoothstep(.28,.45,uv.x):1.-smoothstep(.48,.62,uv.x);
   float nose=jaw*(1.-smoothstep(.48,.802,uv.y));
   float tail=(right?1.-smoothstep(.246,.4,uv.x):smoothstep(.57,.74,uv.x))*(1.-smoothstep(.49,.89,uv.y));
   float a=2.05*t+uv.y*2.8;
   vec2 base=right?vec2(442.,982.):vec2(1062.,753.);
   q+=tail*hinge(p,base,.11*sin(a)+.077*sin(1.53*a)+.15*pose.w);
   q+=tail*vec2(17.*cos(a+.74),26.*sin(a*1.43));
   vec2 neck=right?vec2(906.,660.):vec2(413.,492.);
   float stretch=right?sin(t*1.78-.51):sin(1.61*t+.57);
   vec2 reach=right?vec2(20.*stretch+42.*pose.w,-17.*breath-41.*pose.w)
                    :vec2(-25.*stretch-52.*pose.w,-18.*stretch+16.*pose.w);
   q+=nose*(hinge(p,neck,.047*stretch+(right?-.087:.069)*pose.w+.04*look.y)+reach);
   q.y+=jaw*local(uv-vec2(right?.58:.34,.44),vec2(.188,.136))*13.*sin(t*3.06);
   q.x+=local(uv-vec2(right?.89:.12,.63),vec2(.085,.107))*18.*sin(3.35*t);
   return q/size;
  }
  if(part==9||part==12){
   vec2 size=vec2(1375.,1144.),p=uv*size,q=p;
   vec2 grip=vec2(941.,279.);
   vec2 hand=vec2(12.*sin(t*1.48-.12)+10.*tap,-11.*sin(t*1.79-.53)-36.*tap);
   float a=.054*sin(t*1.47-.95)+.019*sin(t*3.4)+.096*pose.w;
   if(part==12){
    q+=hand+hinge(p,grip,a);
    q+=smoothstep(705.,756.,p.y)*hinge(p,vec2(938.,716.),.087*sin(t*1.47-1.88)-.18*pose.w);
   }else{
    float head=(1.-smoothstep(538.,725.,p.y))*(1.-smoothstep(823.,900.,p.x));
    q+=head*(hinge(p,vec2(637.,581.),.026*sin(t*1.39)+.042*pose.w)+vec2(11.*breath+10.*pose.w,-9.*breath));
    q.x+=(1.-smoothstep(0.,122.,p.y))*14.*sin(t*2.4-.4);
    q.x+=local(p-vec2(427.,620.),vec2(62.,83.))*13.*sin(2.76*t);
    q.y+=(1.-smoothstep(11.,425.,p.x))*smoothstep(486.,684.,p.y)*19.*sin(t*2.21+p.x*.012);
    q+=smoothstep(845.,907.,p.x)*(1.-smoothstep(380.,952.,p.y))*hand;
    q+=band(p.x,910.,966.,31.)*band(p.y,306.,443.,35.)*hinge(p,grip,a);
   }
   return q/size;
  }
  if(part==14){
   // Forehead, ears and muzzle move from the same neck joint. The hoof
   // weights reach zero well above the snow, even during the deeper bow.
   vec2 size=vec2(1119.,1405.),p=uv*size,q=p;
   float crown=(1.-smoothstep(.237,.443,uv.y))*(1.-smoothstep(.32,.54,uv.x));
   vec2 neck=vec2(435.,511.);
   q+=crown*(hinge(p,neck,pose.x)+vec2(-5.*breath,5.*sin(.87*t)));
   float nearEar=(1.-smoothstep(.021,.151,uv.y))*smoothstep(.237,.287,uv.x);
   float farEar=(1.-smoothstep(.027,.112,uv.y))*(1.-smoothstep(.218,.279,uv.x));
   q+=nearEar*hinge(p,vec2(347.,182.),pose.y+.052*sin(t*1.61));
   q+=farEar*hinge(p,vec2(278.,124.),-.67*pose.y-.07*sin(t*1.93));
   q+=local(uv-vec2(.324,.429),vec2(.151,.172))*vec2(-7.*breath,-8.*breath);
   q.y+=local(uv-vec2(.59,.494),vec2(.21,.153))*9.*sin(1.79*t-.41);
   float tail=smoothstep(.807,.917,uv.x)*band(uv.y,.412,.59,.081);
   q+=tail*hinge(p,vec2(963.,555.),-.119*sin(t*1.76)+.28*pose.w);
   return q/size;
  }
  if(part==15){
   // The bough enters at the right edge, so only the small distal twigs bend.
   float tip=smoothstep(.0,.31,1.-uv.x);
   float sway=sin(1.44*t+uv.x*13.)+.38*sin(2.63*t+uv.y*8.);
   return uv+vec2(.0036*sway,.0091*sin(t*1.51-uv.y*14.)-.014*pose.w)*tip;
  }
  if(part==16){
   float tassel=smoothstep(.68,.94,uv.y);
   return uv+vec2(tassel*(.049*sin(t*2.46+pose.y-uv.y*3.8)+.108*pose.w),0.);
  }
  if(part==17){
   // A contraction passes along the upper loop. The lower, soil-facing
   // contour stays put, and the free tip tucks in just before the loop does.
   float front=1.-smoothstep(.164,.37,uv.x);
   float tip=front*smoothstep(.37,.82,uv.y);
   float loop=1.-smoothstep(.46,.72,uv.y);
   float wave=sin(t*1.39-9.4*uv.x-uv.y*2.);
   vec2 q=uv+vec2(.007*wave,.012*sin(t*1.39-9.4*uv.x+.93))*loop;
   q+=tip*vec2(.014*breath+.068*pose.x,-.012*(1.+breath)-.055*pose.x);
   q+=loop*vec2((.54-uv.x)*.104,.067)*pose.w;
   return q;
  }
  return uv;
 }`
 const light=`
  if(part==5){
   // Dye only the vermilion paper. The foil, the eye and the hanging
   // wooden tag keep the colour of the original illustration.
   vec3 paper=pixel.rgb/max(pixel.a,.00392);
   float red=smoothstep(.062,.27,paper.r-paper.g);
   float head=1.-smoothstep(.025,.031,length((tex-vec2(.129,.431))*vec2(1.,.5)));
   float tag=(1.-smoothstep(.248,.301,tex.x))*smoothstep(.635,.664,tex.y);
   float mask=red*(1.-max(head,tag));
   float cool=clamp(pose.z-1.,0.,1.);
   float amber=1.-abs(pose.z-1.);
   float value=clamp((dot(paper,vec3(.3,.59,.11))-.25)*1.52,0.,1.);
   vec3 jade=mix(vec3(.018,.18,.198),vec3(.565,.843,.736),value);
   vec3 honey=mix(vec3(.51,.16,.025),vec3(1.,.856,.33),value);
   vec3 dye=mix(pixel.rgb,honey*pixel.a,amber*mask);
   dye=mix(dye,jade*pixel.a,cool*mask);
   float core=1.-smoothstep(.1,.445,length((tex-vec2(.35,.45))*vec2(1.,.68)));
   float ray=1.-smoothstep(.0,.061,abs(tex.x+.069*tex.y-pose.y*1.28+.17));
   pixel.rgb=dye*(1.-.43*max(0.,-pose.y))+
    pixel.a*vec3(1.,.77,.36)*(max(0.,pose.y)*.122*core+ray*.22)*(1.-.67*cool);
  }
  if(part==11||part==12){
   vec2 origin=part==11?vec2(.59,.67):vec2(.68,.49);
   float light=1.-smoothstep(.025,.196,length((tex-origin)*vec2(1.,.88)));
   pixel.rgb+=pixel.a*light*vec3(.14,.112,.048)*(.43+.37*sin(motion.x*2.14)+.53*motion.w);
   if(part==12)pixel*=1.-pose.x;
  }
  if(part==7&&pose.x>0.){
   // Only replace the two hands and the empty space they enclose. Keep the
   // original head and eyelids while the red paper crosses the mount.
   float edge=length((tex-vec2(.474,.623))*vec2(1.88,1.));
   pixel=mix(pixel,texture2D(writing,tex),pose.x*(1.-smoothstep(.224,.251,edge)));
  }
  if(part==7&&tex.x<.575&&tex.y>.43&&tex.y<.819){
   float paper=smoothstep(.29,.57,(pixel.r-pixel.g)*1.8)*(1.-smoothstep(.49,.71,pixel.g));
   float seam=abs(length((tex-vec2(.476,.622))*vec2(2.,1.))-.205*pose.y);
   pixel.rgb+=vec3(.26,.23,.1)*pixel.a*paper*(1.-smoothstep(.001,.059,seam))*sin(3.14159*pose.y);
  }
 `
 // The hand-painted foreground supplies both hands and the exact hem of the
 // paper. The reconstructed robe covers the entire area behind this cut.
 // Cutting once in the source atlas also keeps this independent of display DPI.
 function piece(im,width,height,path){
  const out=document.createElement('canvas')
  out.width=im.width;out.height=im.height
  const g=out.getContext('2d')
  g.scale(out.width/width,out.height/height)
  g.clip(new Path2D(path))
  g.drawImage(im,0,0,width,height)
  return out
 }
 function gift(){
  const original=art.present,robe=art['winter-robe']
  const body=document.createElement('canvas')
  body.width=robe.width;body.height=robe.height
  const g=body.getContext('2d')
  g.drawImage(robe,0,0)
  // Keep the lining and the ink line where skin disappears into the sleeve.
  // Stop at the tassel cord so it can swing freely in front of the fabric.
  g.scale(body.width/1672,body.height/941)
  g.clip(new Path2D(
   'M696 781Q714 721 784 680L891 707L912 738L912 771L896 773L892 804Q878 837 861 863L782 855Q754 825 696 807Z '+
   'M1158 740L1196 700L1282 713Q1311 732 1333 794L1352 917L1350 941L1204 941L1184 823L1190 783Z'))
  g.drawImage(original,0,0,1672,941)
  const eyes=[1135,341,46,35,1248,298,49,36]
  puppet.bind(4,body,{eyes,rect:[1672,941,0,0,1672,941],lids:art['gift-rest']})
  const carp=piece(original,1672,941,
   'M666 426L1016 413L1044 449L1015 473Q1062 481 1117 518L1106 535Q1113 548 1143 553L1160 584L1147 583L1177 616L1182 610L1201 633L1249 665L1285 680Q1315 679 1344 658Q1401 574 1490 562Q1534 517 1605 501L1659 509L1658 559L1610 543Q1598 546 1539 652Q1500 713 1461 720Q1498 730 1519 763Q1604 746 1622 815L1626 864L1606 861Q1584 798 1517 815Q1465 826 1407 815L1424 831Q1353 830 1304 742L1287 727L1287 828L1251 779Q1190 808 1143 743L1120 758L1110 749L1083 762L1073 748L1057 757L1035 763L1016 749L992 757L977 735L953 747L925 725L920 771L939 779L937 844L920 845L936 920L892 920L907 845L893 845L897 777L914 777L915 736L904 738Q903 751 884 758L815 826L811 741Q791 724 795 712Q771 695 785 679Q728 658 681 608Z')
  puppet.bind(11,carp)
 }
 function present(t,a,entry){
  const tap=pageant.reaction(t),g=pageant.gaze
  const reach=bell(a,1.94,.63)-.19*bell(a,2.86,.39)
  const trail=pageant.reaction(t-.19)+bell(a,2.21,.62)
  const dx=33+g[0]*10+7*sin(.43*t)+39*entry,dy=4*cos(t*.62)+27*entry
  const size=.993+.009*sin(.32*t)+.037*entry
  const frame=[800+dx-800*size,904+dy-900*size,1600*size,900*size]
  puppet.project(t,[[4,...frame],[11,...frame]],tap,g,1600,900,c,[reach,0,0,trail])
  const x=800+dx+size*(146-11*(reach+.77*tap)+3.5*sin(t*1.18))
  const y=904+dy+size*(-319-7.5*sin(t*1.79-.4)-39*(reach+.77*tap))
  glow(x,y,204,'#ffb44a',.073+.034*sin(t*1.64)+.133*max(tap,reach))
  pageant.blessing(x,y,310)
  shine(x-207,y-40-7*reach,10,.35+.27*cos(t*1.8))
 }
 function pouch(arm,prop){
  // The new sleeve includes the red cords, ending just behind the bow.
  // Draw only the cord knot, the bag and its free tassel in front.
  puppet.bind(9,arm)
  puppet.bind(12,piece(prop,1375,1144,
    'M847 410L1018 406L1032 451L1014 476L994 477Q1071 564 1051 610Q1039 650 948 655L951 674Q975 696 952 712L956 743L980 916Q947 935 909 919L925 740L929 713Q906 697 928 672L932 656Q837 649 827 601L820 469L876 466L847 459Z'))
 }
 // Atlas-space placement is shared by the table, album and released lantern.
 // x,y is the first large rosette, just behind the gills.
 function carp(x,y,w,angle=0){
  return [5,x-w*.303,y-w*.222,w,w*.5,angle,.303,.444]
 }
 function shadow(g,x,y,r,k=1){
  if(k<=0)return
  g.save();g.translate(x,y);g.scale(r,.218*r);g.globalAlpha*=clamp(k)
  const s=g.createRadialGradient(0,0,0,0,0,1)
  s.addColorStop(0,'#36190999');s.addColorStop(.66,'#36190957');s.addColorStop(1,'#67391800')
  g.fillStyle=s;g.fillRect(-1,-1,2,2);g.restore()
 }
 return {joints,light,gift,present,carp,shadow,pouch}
})()
