// Drawn movement demonstrations: a jointed figure in SVG, looping without holds or cuts.
(()=>{
const NS='http://www.w3.org/2000/svg',D=Math.PI/180;
const C={skin:'#2b2d2f',far:'#8b8f92',shirt:'#9b3b2d',iron:'#17181a',brass:'#b98a2c',kit:'#8d8574',line:'#6f6a5e',bg:'#efe8d6'};
const UA=32,FA=30,TH=44,SH=44,TORSO=56;
const add=(p,len,a)=>[p[0]+len*Math.cos(a*D),p[1]+len*Math.sin(a*D)];
// Two-bone reach: returns [joint,end] for a limb rooted at S aiming at T.
function ik(S,T,l1,l2,b){const dx=T[0]-S[0],dy=T[1]-S[1],d=Math.min(l1+l2-.1,Math.max(Math.abs(l1-l2)+.1,Math.hypot(dx,dy))),base=Math.atan2(dy,dx)/D;
 const a=Math.acos((l1*l1+d*d-l2*l2)/(2*l1*d))/D,j=add(S,l1,base+b*a);return[j,add(S,d,base)]}
// A limb is [upperAngle,lowerAngle], {to:[x,y],b} or {rel:[dx,dy],b} measured from its root.
function limb(s,root,l1,l2){if(Array.isArray(s)){const j=add(root,l1,s[0]);return[root,j,add(j,l2,s[1])]}
 const T=s.to||[root[0]+s.rel[0],root[1]+s.rel[1]];return[root,...ik(root,T,l1,l2,s.b)]}
function capsule(a,b,r1,r2){const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||.01,t=Math.atan2(dy,dx),o=Math.acos(Math.max(-1,Math.min(1,(r1-r2)/d)));
 const P=(c,r,an)=>`${(c[0]+r*Math.cos(an)).toFixed(1)} ${(c[1]+r*Math.sin(an)).toFixed(1)}`;
 return`M${P(a,r1,t+o)}A${r1} ${r1} 0 ${o<Math.PI/2?1:0} 1 ${P(a,r1,t-o)}L${P(b,r2,t-o)}A${r2} ${r2} 0 ${o>Math.PI/2?1:0} 1 ${P(b,r2,t+o)}Z`}
function node(tag,attrs){const n=document.createElementNS(NS,tag);for(const k in attrs)n.setAttribute(k,attrs[k]);return n}

// Blend numbers inside two poses of the same shape.
function mix(a,b,p){if(typeof a==='number')return a+(b-a)*p;if(Array.isArray(a))return a.map((v,i)=>mix(v,b[i],p));
 if(a&&typeof a==='object'){const o={};for(const k in a)o[k]=k==='b'||b[k]===undefined?a[k]:mix(a[k],b[k],p);return o}return a}
const ease=c=>(1-Math.cos(2*Math.PI*c))/2; // turns smoothly at both ends, never waits

/* ---------- pose builders ---------- */
const FL=214; // ankle height on the floor
const stand=(o={})=>({h:[170,126],t:-90,a:[90,90],l:{to:[170,FL],b:-1},...o});
const front=(o={})=>({h:[180,126],a:[94,92],l:[93,90],...o});
const body=(ankle,ang,o={})=>({h:add(ankle,TH+SH-.5,ang),t:ang,l:[ang+180,ang+180],...o});
const M=(a,b,x={})=>({keys:[a,b],...x});
const F=(fn,x={})=>({fn,...x});
const bench=(x,y,w)=>[['rect',x,y,w,9],['rect',x+8,y+9,7,221-y-9],['rect',x+w-15,y+9,7,221-y-9]];
const pushup=(o={})=>{const a=[107,212],top=body(a,-23,{a:{to:[240,218],b:1},foot:70}),low=body(a,-6,{a:{to:[240,218],b:1},foot:70});return M(top,low,o)};
const lie=(o)=>({h:[200,162],t:180,a:{to:[146,100],b:1},l:{to:[240,FL],b:-1},...o});
const press=(gear,o={})=>M(lie({a:{to:[146,101],b:1}}),lie({a:{to:[152,146],b:1}}),{gear:[...bench(105,170,110),...gear],...o});
const incline=gear=>{const P=h=>({h:[200,172],t:-150,a:{to:h,b:1},l:{to:[236,FL],b:-1}});return M(P([150,80]),P([166,130]),{gear:[['line',206,184,126,138],['rect',176,184,46,8],['rect',196,192,8,29],...gear]})};
const fpress=(gear,a1,a2,o={})=>M(front({a:a1}),front({a:a2}),{view:'f',gear,...o});
const squat=(o,a,b)=>M(stand({...a}),stand({h:[140,174],t:-52,l:{to:[174,FL],b:-1},...b}),o);
const curl=(gear,o={})=>M(stand({a:[93,88]}),stand({a:[98,-62]}),{gear,...o});
const hinge=gear=>M(stand({a:{to:[175,133],b:1}}),stand({h:[136,136],t:-14,a:{to:[194,190],b:1},l:{to:[172,FL],b:-1}}),{gear});
const row=gear=>{const P=h=>({h:[146,134],t:-24,a:{to:h,b:1},l:{to:[172,FL],b:-1}});return M(P([198,170]),P([178,134]),{gear})};
const dip=(t1,t2)=>{const P=(s,t)=>({h:add(s,-TORSO,t),t,a:{to:[182,132],b:1},l:[97,165]});return M(P([180,71],t1),P([194,106],t2),{gear:[['line',182,134,182,221],['dot',182,134,5]]})};
const hang=(hx,o={})=>{const P=y=>({h:[180,y+TORSO],a:{to:[180+hx,30],b:1},l:[92,90]});return M(P(90),P(38),{view:'f',nofloor:true,gear:[['line',110,29,250,29]],...o})};
const invrow=extra=>{const P=ang=>body([70,214],ang,{a:{to:[212,130],b:-1},foot:-70});return M(P(-9),P(-26),{gear:[['line',212,128,212,221],['dot',212,129,5],...extra]})};
const bridge=(sx,sy,t,o)=>({h:add([sx,sy],-TORSO,t),t,...o});
const crunch=(t,o={})=>({h:[180,206],t,a:{rel:[-10,-22],b:-1},l:{to:[228,214],b:-1},...o});
const hipbar=['hipbar'];
const seated=(o={})=>({h:[140,172],t:-90,a:{to:[220,130],b:1},l:{to:[190,FL],b:-1},...o});
const seat=[['rect',112,182,50,8],['rect',132,190,9,31]];
const sq=c=>Math.sin(2*Math.PI*c);

const SPEC={
/* chest */
'Barbell_Bench_Press_-_Medium_Grip':press([['bar']]),
'Dumbbell_Bench_Press':press([['db']]),
'Pushups':pushup(),
'Push-Up_Wide':pushup({note:'Hands wider than the shoulders'}),
'Push-Ups_-_Close_Triceps_Position':pushup({note:'Hands close, elbows by your ribs'}),
'Barbell_Incline_Bench_Press_-_Medium_Grip':incline([['bar']]),
'Incline_Dumbbell_Press':incline([['db']]),
'Decline_Push-Up':M(body([100,160],10,{a:{to:[240,218],b:1},foot:80}),body([100,160],25,{a:{to:[240,218],b:1},foot:80}),{gear:[['rect',70,166,48,55]]}),
'Cable_Crossover':M(front({a:[4,-16]}),front({a:[70,116]}),{view:'f',gear:[['line',34,24,34,221],['line',326,24,326,221],['cables',[34,28],[326,28]]]}),
'Dumbbell_Flyes':M({h:[180,170],a:[-86,-100]},{h:[180,170],a:[4,-42]},{view:'e',note:'Seen from the end of the bench',gear:[['rect',158,172,44,9],['rect',175,181,10,40],['db']]}),
'Dips_-_Chest_Version':dip(-78,-62),
'Dips_-_Triceps_Version':dip(-89,-80),
/* shoulders */
'Standing_Military_Press':fpress([['longbar']],[58,-84],[-72,-101]),
'Dumbbell_Shoulder_Press':fpress([['db']],[30,-88],[-66,-106]),
'Arnold_Dumbbell_Press':fpress([['db']],[86,-92],[-68,-104],{note:'Palms start facing you and turn out as you press'}),
'Side_Lateral_Raise':fpress([['db']],[94,90],[2,6]),
'Front_Dumbbell_Raise':M(stand({a:[88,86]}),stand({a:[-2,-8]}),{gear:[['db']]}),
'Handstand_Push-Ups':M({h:[180,98],t:90,a:{to:[180,216],b:1},l:[-90,-90]},{h:[186,134],t:96,a:{to:[180,216],b:1},l:[-90,-90]},{gear:[['line',164,4,164,221]]}),
'Face_Pull':M(stand({a:{to:[229,70],b:-1}}),stand({a:{to:[186,52],b:-1}}),{gear:[['line',318,20,318,221],['cable',318,66],['grip']]}),
'Seated_Bent-Over_Rear_Delt_Raise':M({h:[180,170],torso:30,a:[84,88],l:[16,96]},{h:[180,170],torso:30,a:[-4,4],l:[16,96]},{view:'f',gear:[['rect',150,178,60,9],['rect',175,187,10,34],['db']]}),
'Push_Up_to_Side_Plank':M(body([107,212],-23,{a:[90,90],a2:[90,90],foot:70}),body([107,212],-23,{a:[-92,-92],a2:[90,90],foot:70}),{period:4,note:'Turn the chest open and reach to the ceiling'}),
/* triceps */
'Triceps_Pushdown':M(stand({a:[100,-18]}),stand({a:[94,86]}),{gear:[['line',214,8,214,30],['cable',214,8],['grip']]}),
'Standing_Dumbbell_Triceps_Extension':M(stand({a:[-84,-88]}),stand({a:[-84,-232]}),{gear:[['db']]}),
'Bench_Dips':(()=>{const P=(s,h)=>({h,t:Math.atan2(s[1]-h[1],s[0]-h[0])/D,a:{to:[158,166],b:1},l:{to:[250,FL],b:-1},foot:-40});return M(P([160,108],[170,163]),P([166,142],[174,197]),{gear:bench(96,170,66)})})(),
'EZ-Bar_Skullcrusher':M(lie({a:[-102,-98]}),lie({a:[-102,-196]}),{gear:[...bench(105,170,110),['bar',11]]}),
'Close-Grip_Barbell_Bench_Press':press([['bar']],{note:'Hands about shoulder width, elbows tucked'}),
/* back */
'Wide-Grip_Lat_Pulldown':M({h:[180,168],a:[-52,-72],l:[14,96]},{h:[180,168],a:[62,-78],l:[14,96]},{view:'f',gear:[['rect',150,178,60,9],['rect',175,187,10,34],['topcable'],['longbar']]}),
'Pullups':hang(46),
'Chin-Up':hang(24,{note:'Palms facing you, hands about shoulder width'}),
'V-Bar_Pullup':hang(8,{note:'Palms facing each other on a close handle'}),
'Scapular_Pull-Up':M({h:[180,146],a:{to:[232,30],b:1},l:[92,90]},{h:[180,137],a:{to:[232,30],b:1},l:[92,90]},{view:'f',nofloor:true,period:2.4,gear:[['line',110,29,250,29]],note:'Arms stay long; only the shoulder blades move'}),
'Bent-Arm_Dumbbell_Pullover':M(lie({a:[-92,-74]}),lie({a:[-184,-168]}),{gear:[...bench(105,170,110),['db']]}),
'Seated_Cable_Rows':M(seated({t:-82,a:{to:[222,136],b:1},l:{to:[214,196],b:-1}}),seated({t:-92,a:{to:[154,144],b:1},l:{to:[214,196],b:-1}}),{gear:[...seat,['line',224,180,224,214],['cable',306,142],['line',306,120,306,221],['grip']]}),
'One-Arm_Dumbbell_Row':(()=>{const P=h=>({h:[140,132],t:-10,a:{to:h,b:1},a2:{to:[222,170],b:1},l:[82,94],l2:{to:[96,FL],b:-1}});return M(P([196,184]),P([170,134]),{gear:[...bench(196,172,62),['db1']]})})(),
'Inverted_Row':invrow([]),
'Inverted_Row_with_Straps':invrow([['line',212,6,212,128]]),
'Bent_Over_Barbell_Row':row([['bar']]),
'Bent_Over_Two-Dumbbell_Row':row([['db']]),
/* biceps */
'Barbell_Curl':curl([['bar',11]]),
'Dumbbell_Bicep_Curl':curl([['db']]),
'Hammer_Curls':curl([['hammer']],{note:'Palms face each other the whole way'}),
'Preacher_Curl':(()=>{const P=f=>seated({t:-76,a:[42,f],l:{to:[190,FL],b:-1}});return M(P(40),P(-72),{gear:[...seat,['line',152,126,188,158],['line',172,146,172,221],['bar',11]]})})(),
'Concentration_Curls':M(seated({t:-52,a:[84,82],a2:{to:[190,168],b:1}}),seated({t:-52,a:[88,-58],a2:{to:[190,168],b:1}}),{gear:[...seat,['db1']]}),
'Incline_Dumbbell_Curl':M({h:[176,176],t:-122,a:[94,90],l:{to:[226,FL],b:-1}},{h:[176,176],t:-122,a:[96,-52],l:{to:[226,FL],b:-1}},{gear:[['line',180,188,132,112],['rect',160,188,40,8],['rect',176,196,8,25],['db']]}),
/* legs */
'Barbell_Squat':squat({gear:[['backbar']]},{a:{rel:[4,8],b:1}},{a:{rel:[4,8],b:1}}),
'Front_Barbell_Squat':squat({gear:[['rackbar']],note:'Elbows high, torso upright'},{a:{rel:[15,2],b:1}},{h:[146,176],t:-70,a:{rel:[15,2],b:1}}),
'Goblet_Squat':squat({gear:[['kb']]},{a:{rel:[18,22],b:1}},{h:[144,176],t:-68,a:{rel:[18,22],b:1}}),
'Bodyweight_Squat':squat({},{a:[60,20]},{a:[2,-2]}),
'Dumbbell_Squat':squat({gear:[['db']]},{a:[90,90]},{a:[90,90]}),
'Kettlebell_Pistol_Squat':M(stand({a:{rel:[20,22],b:1},l2:[74,78]}),stand({h:[142,180],t:-56,a:{rel:[26,16],b:1},l:{to:[172,FL],b:-1},l2:[-4,-2]}),{gear:[['kb']],period:4}),
'Leg_Press':(()=>{const P=f=>({h:[132,176],t:-138,a:{to:[146,180],b:1},l:{to:f,b:-1},foot:-132});return M(P([190,119]),P([162,147]),{gear:[['line',136,188,88,142],['rect',116,186,40,9],['rect',130,195,9,26],['sled']]})})(),
'Calf_Press_On_The_Leg_Press_Machine':(()=>{const P=(f,a)=>({h:[132,176],t:-138,a:{to:[146,180],b:1},l:{to:f,b:-1},foot:a});return M(P([190,119],-140),P([193,116],-60),{period:2.4,gear:[['line',136,188,88,142],['rect',116,186,40,9],['rect',130,195,9,26],['sled']]})})(),
'Dumbbell_Lunges':lunge([['db']],{a:[90,90]}),
'Bodyweight_Walking_Lunge':lunge([],{a:[96,70]}),
'Leg_Extensions':(()=>{const P=s=>({h:[146,160],t:-96,a:{to:[150,170],b:1},l:[2,s]});return M(P(96),P(6),{gear:[['rect',116,170,66,9],['line',128,170,118,104],['rect',142,179,9,42],['roller']]})})(),
/* posterior chain */
'Romanian_Deadlift':hinge([['bar']]),
'Stiff-Legged_Dumbbell_Deadlift':hinge([['db']]),
'Barbell_Deadlift':M(stand({a:{to:[175,133],b:1}}),stand({h:[136,166],t:-36,a:{to:[186,190],b:1},l:{to:[174,FL],b:-1}}),{gear:[['bar',22]]}),
'Barbell_Hip_Thrust':M(bridge(112,166,-149,{a:{rel:[44,30],b:1},l:{to:[214,FL],b:-1}}),bridge(112,166,-180,{a:{rel:[52,4],b:1},l:{to:[214,FL],b:-1}}),{gear:[...bench(78,174,42),hipbar]}),
'Butt_Lift_Bridge':M(bridge(108,208,180,{a:[2,0],l:{to:[206,FL],b:-1}}),bridge(108,208,154,{a:[10,0],l:{to:[206,FL],b:-1}})),
'Single_Leg_Glute_Bridge':M(bridge(108,208,180,{a:[2,0],l:{to:[206,FL],b:-1},l2:[-32,-32]}),bridge(108,208,154,{a:[10,0],l:{to:[206,FL],b:-1},l2:[-26,-26]})),
'Lying_Leg_Curls':M({h:[176,160],t:180,a:{to:[104,190],b:-1},l:[2,0]},{h:[176,160],t:180,a:{to:[104,190],b:-1},l:[2,-112]},{gear:[...bench(92,170,126),['roller']]}),
'Natural_Glute_Ham_Raise':(()=>{const K=[170,206],P=g=>{const h=add(K,TH,g);return{h,t:g,a:{rel:[20,16],b:1},l:[g+180,180],foot:120}};return M(P(-90),P(-32),{period:4,gear:[['rect',108,184,30,16],['rect',150,213,44,8]]})})(),
'One-Arm_Kettlebell_Swings':M(stand({h:[140,142],t:-30,a:[108,104],a2:[60,50],l:{to:[172,FL],b:-1}}),stand({t:-92,a:[2,-2],a2:[70,40]}),{gear:[['kb1']],period:2.2}),
/* olympic */
'Power_Clean':{keys:[stand({h:[136,166],t:-36,a:{to:[186,190],b:1},l:{to:[174,FL],b:-1}}),stand({a:{to:[176,128],b:1}}),stand({h:[156,146],t:-78,a:{rel:[15,2],b:1},l:{to:[174,FL],b:-1}}),stand({a:{rel:[15,2],b:1}}),stand({a:{to:[176,128],b:1}})],period:5,gear:[['bar',20]]},
'Clean_and_Jerk':(()=>{const flat={to:[174,FL],b:-1},K=(o,l=flat,l2=flat)=>stand({...o,l,l2});const rack={rel:[15,2],b:1},over={rel:[3,-61],b:1};
 return{keys:[K({h:[136,166],t:-36,a:{to:[186,190],b:1}}),K({h:[156,148],t:-80,a:rack}),K({a:rack}),K({h:[170,142],a:{rel:[14,0],b:1}}),K({h:[170,146],a:over},{to:[210,FL],b:-1},{to:[128,210],b:-1}),K({a:over}),K({a:{to:[178,128],b:1}})],period:7.5,gear:[['bar',20]]}})(),
'Muscle_Up':(()=>{const P=(s,t,l)=>({h:add(s,-TORSO,t),t,a:{to:[180,46],b:1},l});return{keys:[P([172,106],-84,[92,94]),P([150,74],-70,[60,70]),P([180,48],-68,[80,100]),P([180,-13],-88,[94,98]),P([180,48],-68,[80,100]),P([154,78],-76,[78,86])],period:5,nofloor:true,box:'0 -45 360 310',gear:[['dot',180,46,5],['line',180,46,300,46],['line',300,46,300,262]]}})(),
/* calves */
'Standing_Calf_Raises':calf([['backbar']],{a:{rel:[4,8],b:1}}),
'Standing_Dumbbell_Calf_Raise':calf([['db']],{a:[90,90]}),
'Seated_Calf_Raise':(()=>{const P=(y,f)=>({h:[140,172],t:-90,a:{rel:[36,44],b:1},l:{to:[190,y],b:-1},foot:f});return M(P(211,0),P(200,46),{period:2.4,gear:[...seat,['rect',184,214,28,7],['knee']]})})(),
/* abs */
'Plank':M(body([86,210],-10,{a:[90,0],foot:80}),body([86,210],-11,{a:[90,0],foot:80}),{period:4,note:'A hold: stay straight and keep breathing'}),
'Crunches':M(crunch(180),crunch(212)),
'Reverse_Crunch':M(bridge(120,208,180,{a:[2,0],l:[-90,4]}),{h:[172,194],t:166,a:[6,0],l:[-128,-44]}),
'Dead_Bug':F(c=>{const p=ease((c*2)%1),first=c<.5,P=(on,a,b)=>on?mix(a,b,p):a;return{h:[190,204],t:180,a:P(first,[-90,-90],[-181,-181]),a2:P(!first,[-90,-90],[-181,-181]),l:P(!first,[-90,0],[-12,-6]),l2:P(first,[-90,0],[-12,-6])}},{period:6}),
'Air_Bike':F(c=>{const leg=o=>({to:[232+24*Math.cos(2*Math.PI*(c+o))-18,178+16*sq(c+o)],b:-1});return crunch(204+3*sq(c*2),{l:leg(0),l2:leg(.5)})},{period:2.4}),
'Hanging_Leg_Raise':M({h:[176,132],t:-91,a:{to:[176,15],b:1},l:[90,90]},{h:[170,128],t:-84,a:{to:[176,15],b:1},l:[-2,4]},{gear:[['dot',176,14,5],['line',176,14,290,14],['line',290,14,290,221]]}),
'Russian_Twist':F(c=>{const x=180+52*sq(c);return{h:[180,190],torso:44,a:{to:[x+7,176],b:1},a2:{to:[x-7,176],b:-1},l:[-12,122],l2:[192,58]}},{view:'f',period:3,gear:[['plate']]}),
/* conditioning */
'Mountain_Climbers':F(c=>{const leg=o=>{const p=ease((c+o)%1);return{to:[107+62*p,212-16*Math.sin(Math.PI*p)],b:1}};return body([107,212],-23,{a:{to:[240,218],b:1},l:leg(0),l2:leg(.5),foot:70})},{period:1.3}),
'Bicycling_Stationary':F(c=>{const leg=o=>({to:[192+19*Math.cos(2*Math.PI*(c+o)),186+19*sq(c+o)],b:-1});return{h:[150,128],t:-52,a:{to:[230,116],b:1},l:leg(0),l2:leg(.5)}},{period:1.6,gear:[['wheel',250,190,30],['line',150,136,192,186],['line',192,186,230,116],['line',192,186,250,190],['rect',134,132,30,7],['line',222,114,240,114],['crank',192,186,19]]}),
'Jogging_Treadmill':F(c=>{const leg=o=>{const u=2*Math.PI*(c+o),th=88-30*Math.sin(u);return[th,th+14+58*Math.max(0,Math.cos(u))]},arm=o=>{const u=2*Math.PI*(c+o),a=92+34*Math.sin(u);return[a,a-82]};return{h:[170,120+4*Math.cos(4*Math.PI*c)],t:-82,a:arm(0),a2:arm(.5),l:leg(0),l2:leg(.5)}},{period:.95,gear:[['rect',104,213,150,8],['line',250,214,278,108]]}),
'Elliptical_Trainer':F(c=>{const foot=o=>({to:[174+30*Math.cos(2*Math.PI*(c+o)),204+9*sq(c+o)],b:-1}),hand=o=>({to:[212+18*Math.cos(2*Math.PI*(c+o+.5)),96],b:1});return{h:[168,124],t:-84,a:hand(0),a2:hand(.5),l:foot(0),l2:foot(.5)}},{period:1.8,gear:[['wheel',258,198,22],['line',130,214,258,198],['line',250,215,232,70]]}),
'Rowing_Stationary':M({h:[184,188],t:-66,a:{to:[240,150],b:1},l:{to:[228,192],b:-1}},{h:[132,188],t:-108,a:{to:[134,150],b:1},l:{to:[228,192],b:-1}},{period:2.6,gear:[['line',96,202,262,202],['wheel',272,180,28],['cable',272,170],['grip'],['slide']]}),
'Rope_Jumping':F(c=>{const y=-9*Math.max(0,-Math.cos(2*Math.PI*c));return{h:[180,126+y],a:[72,24],l:[93,90]}},{view:'f',period:.85,gear:[['rope']]})
};
function lunge(gear,o){const P=(y,front,back)=>({h:[170,y],t:-90,l:{to:front,b:-1},l2:{to:back,b:-1},...o}),up=P(127,[172,FL],[166,FL]),down=P(166,[214,FL],[124,208]);
 return M(up,down,{gear,period:3.2})}
function calf(gear,o){const P=f=>{const toe=[186,216],a=add(toe,-16,f);return{h:[a[0],a[1]-87.5],t:-90,l:[90,90],foot:f,...o}};return M(P(4),P(52),{gear:[...gear,['rect',176,217,34,5]],period:2.4})}

/* ---------- drawing ---------- */
function figure(svg,spec){
 const g=()=>svg.appendChild(node('g',{}));
 const back=g(),farG=g(),bodyG=g(),nearG=g(),over=g();
 const path=(parent,fill)=>parent.appendChild(node('path',{fill}));
 const shape=(parent,tag,a)=>parent.appendChild(node(tag,a));
 const stroke=(parent,w,color=C.kit)=>shape(parent,'path',{fill:'none',stroke:color,'stroke-width':w,'stroke-linecap':'round','stroke-linejoin':'round'});
 const view=spec.view||'s',gear=spec.gear||[];
 if(!spec.nofloor)shape(back,'rect',{x:18,y:221,width:324,height:2,fill:C.line});
 for(const[k,...v]of gear){
  if(k==='rect')shape(back,'rect',{x:v[0],y:v[1],width:v[2],height:v[3],rx:3,fill:C.kit});
  if(k==='line')stroke(back,6).setAttribute('d',`M${v[0]} ${v[1]}L${v[2]} ${v[3]}`);
  if(k==='dot')shape(back,'circle',{cx:v[0],cy:v[1],r:v[2],fill:C.iron});
  if(k==='wheel')shape(back,'circle',{cx:v[0],cy:v[1],r:v[2],fill:'none',stroke:C.kit,'stroke-width':6});
 }
 const set=(p,d)=>p.setAttribute('d',d);
 const armParts=(parent,color)=>[path(parent,color),path(parent,color),shape(parent,'circle',{r:4.6,fill:color})];
 const legParts=(parent,color)=>[path(parent,color),path(parent,color),path(parent,color)];
 const arms=[armParts(view==='s'?farG:nearG,view==='s'?C.far:C.skin),armParts(nearG,C.skin)];
 const legs=[legParts(view==='s'?farG:bodyG,view==='s'?C.far:C.skin),legParts(view==='s'?nearG:bodyG,C.skin)];
 const torso=path(bodyG,C.shirt),hips=path(bodyG,C.iron),neck=path(bodyG,C.skin),head=shape(bodyG,'circle',{r:12.5,fill:C.skin});
 const drawArm=(parts,[s,e,h])=>{set(parts[0],capsule(s,e,7.4,5.2));set(parts[1],capsule(e,h,5.4,3.6));parts[2].setAttribute('cx',h[0]);parts[2].setAttribute('cy',h[1])};
 const drawLeg=(parts,[h,k,a],foot)=>{set(parts[0],capsule(h,k,10,6.6));set(parts[1],capsule(k,a,6.8,4));set(parts[2],capsule(a,add(a,14,foot),4.6,3.2))};
 // Moving equipment, created once and updated every frame.
 const moving=gear.map(([k,...v])=>{
  const at=n=>v[n];
  if(k==='bar'){const r=at(0)||15,c=shape(over,'circle',{r,fill:C.iron}),i=shape(over,'circle',{r:4,fill:C.brass});return P=>{for(const n of[c,i]){n.setAttribute('cx',P.hand[0]);n.setAttribute('cy',P.hand[1])}}}
  if(k==='backbar'||k==='rackbar'){const c=shape(over,'circle',{r:15,fill:C.iron}),i=shape(over,'circle',{r:4,fill:C.brass});return P=>{const q=add(P.sh,k==='backbar'?-9:10,P.t+(k==='backbar'?-72:72));for(const n of[c,i]){n.setAttribute('cx',q[0]);n.setAttribute('cy',q[1])}}}
  if(k==='db'||k==='db1'){const ps=(k==='db'&&view!=='s'?[0,1]:[1]).map(n=>({n,h:stroke(over,4,C.brass),e:stroke(over,11,C.iron)}));return P=>ps.forEach(({n,h,e})=>{const[x,y]=view==='s'?P.hand:P.hands[n];set(h,`M${x-10} ${y}L${x+10} ${y}`);set(e,`M${x-10} ${y-5}V${y+5}M${x+10} ${y-5}V${y+5}`)})}
  if(k==='hammer'){const h=stroke(over,4,C.brass),e=stroke(over,11,C.iron);return P=>{const[x,y]=P.hand;set(h,`M${x} ${y-11}V${y+11}`);set(e,`M${x-5} ${y-11}H${x+5}M${x-5} ${y+11}H${x+5}`)}}
  if(k==='kb'||k==='kb1'){const h=stroke(over,4,C.iron),c=shape(over,'circle',{r:10,fill:C.iron});return P=>{const[x,y]=P.hand,d=k==='kb1'?P.dir:90,q=add([x,y],13,d);c.setAttribute('cx',q[0]);c.setAttribute('cy',q[1]);set(h,`M${x} ${y}L${q[0]} ${q[1]}`)}}
  if(k==='longbar'){const b=stroke(back,4,C.iron),e=stroke(over,9,C.iron);return P=>{const[a,c]=P.hands,y=(a[1]+c[1])/2,l=Math.min(a[0],c[0])-34,r=Math.max(a[0],c[0])+34;set(b,`M${l} ${y}H${r}`);set(e,`M${l} ${y-15}V${y+15}M${r} ${y-15}V${y+15}`)}}
  if(k==='grip'){const c=stroke(over,7,C.brass);return P=>{const[x,y]=P.hand;set(c,`M${x} ${y-7}V${y+7}`)}}
  if(k==='cable'){const c=stroke(back,2,C.iron);return P=>set(c,`M${at(0)} ${at(1)}L${P.hand[0]} ${P.hand[1]}`)}
  if(k==='cables'){const c=stroke(back,2,C.iron);return P=>set(c,`M${at(0)[0]} ${at(0)[1]}L${P.hands[0][0]} ${P.hands[0][1]}M${at(1)[0]} ${at(1)[1]}L${P.hands[1][0]} ${P.hands[1][1]}`)}
  if(k==='topcable'){const c=stroke(back,2,C.iron);return P=>set(c,`M180 4L180 ${(P.hands[0][1]+P.hands[1][1])/2}`)}
  if(k==='ball'){const c=shape(over,'circle',{r:12,fill:C.brass,stroke:C.iron,'stroke-width':3});return P=>{const x=view==='s'?P.hand[0]:(P.hands[0][0]+P.hands[1][0])/2,y=view==='s'?P.hand[1]:(P.hands[0][1]+P.hands[1][1])/2;c.setAttribute('cx',x);c.setAttribute('cy',y)}}
  if(k==='span'){const c=stroke(over,4,C.brass);return P=>set(c,`M${P.hands[0][0]} ${P.hands[0][1]}L${P.hands[1][0]} ${P.hands[1][1]}`)}
  if(k==='rope'){const c=stroke(over,2.5,C.brass);return(P,t)=>{const[a,b]=P.hands,y=a[1]+125*Math.cos(2*Math.PI*t);set(c,`M${a[0]} ${a[1]}C${a[0]+55} ${y} ${b[0]-55} ${y} ${b[0]} ${b[1]}`)}}
  if(k==='plate'){const c=shape(over,'circle',{r:13,fill:C.iron}),i=shape(over,'circle',{r:4,fill:C.brass});return P=>{const x=(P.hands[0][0]+P.hands[1][0])/2,y=P.hands[0][1];for(const n of[c,i]){n.setAttribute('cx',x);n.setAttribute('cy',y)}}}
  if(k==='hipbar'){const c=shape(over,'circle',{r:17,fill:C.iron}),i=shape(over,'circle',{r:4,fill:C.brass});return P=>{for(const n of[c,i]){n.setAttribute('cx',P.hip[0]+2);n.setAttribute('cy',P.hip[1]-12)}}}
  if(k==='sled'){const s=stroke(back,8,C.iron),r=stroke(back,3);return P=>{const q=add(P.ankle,9,-45);set(s,`M${q[0]-17} ${q[1]-17}L${q[0]+17} ${q[1]+17}`);set(r,`M${q[0]} ${q[1]}L262 58`)}}
  if(k==='roller'){const c=shape(over,'circle',{r:8,fill:C.brass});return P=>{const q=P.ankle;c.setAttribute('cx',q[0]+(view==='s'?6:0));c.setAttribute('cy',q[1]-2)}}
  if(k==='knee'){const c=stroke(over,11,C.brass),p=stroke(back,4);return P=>{const[x,y]=P.knee;set(c,`M${x-20} ${y-9}H${x+8}`);set(p,`M${x-20} ${y-9}L158 186`)}}
  if(k==='crank'){const c=stroke(back,4,C.iron);return(P,t)=>set(c,`M${add([at(0),at(1)],at(2),t*360)}L${add([at(0),at(1)],at(2),t*360+180)}`)}
  if(k==='slide'){const c=shape(back,'rect',{y:194,width:26,height:8,rx:3,fill:C.iron});return P=>c.setAttribute('x',P.hip[0]-13)}
  return null}).filter(Boolean);
 if(spec.note){const t=shape(svg,'text',{x:180,y:spec.nofloor?260:236,'text-anchor':'middle','font-size':12,fill:'#4a463c'});t.textContent=spec.note}

 return function draw(pose,t){
  const P={};
  if(view==='s'){
   const hip=pose.h,sh=add(hip,TORSO,pose.t),headAt=add(sh,19,pose.t),off=[-5,-3];
   const move=q=>[q[0]+off[0],q[1]+off[1]];
   const a=limb(pose.a,sh,UA,FA),l=limb(pose.l,hip,TH,SH);
   const a2=pose.a2?limb(pose.a2,sh,UA,FA):a.map(move),l2=pose.l2?limb(pose.l2,hip,TH,SH):l.map(move);
   const foot=pose.foot??0,flat=spec.keys?foot:0;
   drawArm(arms[0],a2);drawArm(arms[1],a);drawLeg(legs[0],l2,flat);drawLeg(legs[1],l,flat);
   set(torso,capsule(hip,sh,10.5,13));set(hips,capsule(hip,add(hip,13,pose.t),11,10.6));set(neck,capsule(sh,headAt,5,5));
   head.setAttribute('cx',headAt[0]);head.setAttribute('cy',headAt[1]);
   Object.assign(P,{hip,sh,t:pose.t,hand:a[2],hands:[a2[2],a[2]],dir:pose.a&&Array.isArray(pose.a)?pose.a[1]:90,ankle:l[2],knee:l[1]});
  }else{
   const[hx,hy]=pose.h,len=pose.torso||TORSO,sy=hy-len,mirror=q=>[2*hx-q[0],q[1]];
   const lean=pose.top||0,cx=hx+lean,R=[cx+19,sy+3+lean*.4],L=[cx-19,sy+3-lean*.4];
   const flip=s=>Array.isArray(s)?[180-s[0],180-s[1]]:{to:mirror(s.to),b:-s.b};
   const ar=limb(pose.a,R,UA,FA),al=limb(pose.a2||flip(pose.a),L,UA,FA);
   let lr,ll;
   if(pose.l){lr=limb(pose.l,[hx+9,hy],TH,SH);ll=limb(pose.l2||flip(pose.l),[hx-9,hy],TH,SH)}
   drawArm(arms[0],al);drawArm(arms[1],ar);
   if(lr){drawLeg(legs[1],lr,60);drawLeg(legs[0],ll,120)}
   set(torso,`M${cx-23} ${sy+2-lean*.4}Q${cx} ${sy-9} ${cx+23} ${sy+2+lean*.4}L${hx+13} ${hy}L${hx-13} ${hy}Z`);
   set(hips,capsule([hx-7,hy],[hx+7,hy],9,9));
   const headY=view==='e'?sy-10:sy-18;set(neck,capsule([cx,sy],[cx+lean*.3,headY],5.5,5.5));head.setAttribute('cx',cx+lean*.3);head.setAttribute('cy',headY);
   Object.assign(P,{hip:pose.h,hand:ar[2],hands:[al[2],ar[2]],dir:90});
  }
  moving.forEach(m=>m(P,t));
 };
}

// Across several key poses, turn hand offsets into fixed points so they blend.
const fix=q=>q.a&&q.a.rel?{...q,a:{to:add(q.h,TORSO,q.t).map((v,i)=>v+q.a.rel[i]),b:q.a.b}}:q;
function sample(spec,c){
 if(spec.fn)return spec.fn(c);
 const k=spec.keys;if(k.length===2)return mix({foot:0,...k[0]},{foot:0,...k[1]},ease(c));
 const x=c*k.length,i=Math.floor(x)%k.length,u=x-Math.floor(x),s=u*u*(3-2*u);
 return mix({foot:0,...fix(k[i])},{foot:0,...fix(k[(i+1)%k.length])},(u+s)/2);
}

const live=new Set();let ticking=false;
function tick(ms){
 for(const d of live){if(!d.el.isConnected){live.delete(d);continue}if(d.el.getClientRects().length)d.paint(ms/1000)}
 if(live.size)requestAnimationFrame(tick);else ticking=false;
}
const still=matchMedia('(prefers-reduced-motion: reduce)');
const byName={};
window.Figures={
 get ids(){return Object.keys(SPEC)},
 has:id=>Object.hasOwn(SPEC,id),
 kit:{add:(name,spec)=>{byName[name]=spec},M,F,mix,ease,stand,front,body,bridge,crunch,pushup,SPEC,FL},
 // Attach movements registered by exercise name to their ids. Posed originals keep their own.
 shared:new Set(), // ids drawn with a movement several exercises have in common
 link(exercises){const left=new Set(Object.keys(byName));for(const[id,name]of exercises){const s=byName[name.trim()];if(s){left.delete(name.trim());if(!Object.hasOwn(SPEC,id)){SPEC[id]=s;this.shared.add(id)}}}return[...left]},
 // Returns an element that animates while it is on the page. at: fixed point in the cycle, for checks.
 make(id,label,at){
  const spec=SPEC[id],svg=node('svg',{viewBox:spec.box||(spec.nofloor?'0 -6 360 270':'0 -20 360 260'),class:'demo',role:'img','aria-label':label});
  const draw=figure(svg,spec),period=spec.period||(spec.fn?2.4:3);
  const paint=s=>{const c=(s/period)%1;const pose=sample(spec,c);draw(pose,c)};
  if(at!=null){draw(sample(spec,at),at);return svg}
  paint(0);
  if(!still.matches){live.add({el:svg,paint});if(!ticking){ticking=true;requestAnimationFrame(tick)}}
  return svg;
 }
};
})();
