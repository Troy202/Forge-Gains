// Warm-up and stretch movements: what each one is, when it belongs, and its drawing.
// Areas: chest, shoulders, arms, back, legs, core. "jump" moves are left out when low impact is on.
(()=>{
const {add,M,F,mix,ease,stand,front,body,SPEC,FL}=Figures.kit;
const sq=c=>Math.sin(2*Math.PI*c);
const line=(...a)=>['line',...a],rect=(...a)=>['rect',...a];
const bench=(x,y,w)=>[rect(x,y,w,9),rect(x+8,y+9,7,221-y-9),rect(x+w-15,y+9,7,221-y-9)];
const bare=id=>({...SPEC[id],gear:[],note:''});
const clean=id=>({...SPEC[id],note:''});

/* Stepping in place. lift: how high the knee comes, curl: how far the heel comes up behind. */
const step=(lift,curl,bob,period,arm)=>F(c=>{
 const leg=o=>{const p=Math.max(0,sq(c+o));return[90-lift*p,90+curl*p]};
 const swing=o=>{const a=90+arm*sq(c+o);return[a,a-55]};
 return{h:[170,126-bob*Math.abs(sq(c))],t:-88,a:swing(0),a2:swing(.5),l:leg(0),l2:leg(.5)}},{period});

const stepJack=F(c=>{const p=ease((c*2)%1),first=c<.5,r=first?p:0,l=first?0:p;
 return{h:[180,126+3*p],a:mix([94,92],[-58,-74],p),l:mix([93,90],[66,76],r),l2:mix([87,90],[114,104],l)}},{view:'f',period:2.2});
const circles=F(c=>{const d=26*sq(c),e=26*Math.cos(2*Math.PI*c);return{h:[180,126],a:[d*.6+4,e*.6+2],l:[93,90]}},{view:'f',period:1.6});
const twist=F(c=>{const s=sq(c),x=180+34*s;return{h:[180,126],top:5*s,a:{to:[x+10,98],b:1},a2:{to:[x-10,98],b:-1},l:[93,90]}},{view:'f',period:2.6});
const hipCircle=F(c=>{const x=14*sq(c),y=4*Math.cos(2*Math.PI*c);return{h:[180+x,130+y],top:-x*.5,a:[56,142],l:{to:[198,FL],b:-1},l2:{to:[162,FL],b:1}}},{view:'f',period:3});
const sideSwing=M(front({a:[56,142],l:[114,112],l2:[87,90]}),front({a:[56,142],l:[42,42],l2:[87,90]}),{view:'f',period:2.2});
const sideLunge=F(c=>{const s=sq(c);return{h:[180+28*s,141+15*Math.abs(s)],a:[72,172],l:{to:[232,FL],b:-1},l2:{to:[128,FL],b:1}}},{view:'f',period:4.4});
const kneeHug=F(c=>{const p=ease((c*2)%1),first=c<.5,on=(o,a,b)=>o?mix(a,b,p):a;
 const down=[90,90],up=[-18,104];
 return{h:[170,126],t:-90,a:{to:mix([174,132],[200,108],p),b:1},l:on(first,down,up),l2:on(!first,down,up)}},{period:4});

const inchworm=(()=>{const foot={to:[108,212],b:-1},at=(h,t,hand)=>({h,t,a:{to:hand,b:1},l:foot});
 const up=at([110,126],-90,[114,130]),fold=at([104,132],56,[168,216]),plank=at([187.5,177.8],-23,[240,218]);
 return{keys:[up,fold,plank,fold],period:8}})();

const wgs=(()=>{const P=a=>({h:[164,170],t:-6,a,a2:[96,92],l:{to:[216,FL],b:-1},l2:{to:[94,210],b:-1},foot:20});
 return M(P([96,92]),P([-90,-90]),{period:4.4})})();

const hinge=M(stand({a:{to:[176,126],b:1}}),stand({h:[148,132],t:-20,a:{to:[154,134],b:1},l:{to:[170,FL],b:-1}}),{period:3});
const rows=M(stand({a:{to:[230,74],b:1}}),stand({a:{to:[182,94],b:1}}),{period:2.4});
const presses=M(stand({a:{to:[186,90],b:1}}),stand({a:{to:[231,76],b:1}}),{period:2.4});
const armSwing=M(front({a:[0,-4]}),front({a:[128,186]}),{view:'f',period:2});
const sweep=M(front({a:[94,92]}),front({a:[-62,-102]}),{view:'f',period:3.4});
const slides=M(front({a:[34,-78]}),front({a:[-58,-82]}),{view:'f',period:3});
const scapPush=(()=>{const P=a=>body([107,212],a,{a:{to:[240,218],b:1},foot:70});return M(P(-23),P(-18),{period:2.4})})();
const incline=(()=>{const P=a=>body([92,212],a,{a:{to:[214,170],b:1},foot:65});return M(P(-38),P(-29),{gear:bench(190,172,62),period:2.8})})();
const birdDog=F(c=>{const p=ease(c);return{h:[150,166],t:-8,a:mix([90,90],[-6,-6],p),a2:[92,90],l:mix([90,180],[180,180],p),l2:[90,180],foot:150}},{period:4});
const catCow=M({h:[150,166],t:-4,a:[92,90],l:[90,180],foot:150},{h:[150,160],t:-14,a:[100,96],l:[84,180],foot:150},{period:4});
const rock=M({h:[170,132],t:-64,a:{to:[252,94],b:1},l:{to:[186,FL],b:-1},l2:{to:[112,FL],b:-1}},{h:[184,136],t:-60,a:{to:[252,94],b:1},l:{to:[186,FL],b:-1},l2:{to:[112,FL],b:-1}},{period:3,gear:[line(258,30,258,221)]});
const legSwing={keys:[stand({a:{to:[214,100],b:1},l:[118,118],l2:{to:[170,FL],b:-1}}),stand({a:{to:[214,100],b:1},l:[30,30],l2:{to:[170,FL],b:-1}})],period:2.2,gear:[line(222,80,222,221)]};

const list=[];
// phase: raise (heart rate), mobility (move the joints), activate (switch muscles on), stretch (held, after).
const move=(phase,id,name,cue,areas,spec,o={})=>{SPEC['wu_'+id]=spec;list.push({id:'wu_'+id,phase,name,cue,areas:areas.split(' '),...o})};

move('raise','march','March in place','Lift the knees and swing the arms. Start easy.','legs core',step(70,0,0,1.5,30),{effort:1});
move('raise','bike','Easy bike','Light resistance. You should be able to talk.','legs',clean('Bicycling_Stationary'),{effort:1,gym:true});
move('raise','row_machine','Easy rowing','Legs, then body, then arms. Keep it gentle.','back arms legs',clean('Rowing_Stationary'),{effort:1,gym:true});
move('raise','elliptical','Easy elliptical','A steady, comfortable pace.','legs shoulders',clean('Elliptical_Trainer'),{effort:1,gym:true});
move('raise','step_jack','Step jacks','Step one foot out as both arms rise. No jumping.','shoulders legs',stepJack,{effort:2});
move('raise','heel','Heel kicks','Bring each heel up toward your seat.','legs',step(0,135,0,1.2,24),{effort:2});
move('raise','jog','Jog in place','Soft feet, relaxed shoulders.','legs core',bare('Jogging_Treadmill'),{effort:3,jump:true});
move('raise','jacks','Jumping jacks','Land softly and keep a steady rhythm.','shoulders legs',{view:'f',keys:[front({a:[92,92],l:[92,90]}),front({a:[-58,-74],l:[72,80]})],period:1},{effort:3,jump:true});
move('raise','rope','Skipping','Small hops, turning from the wrists. A rope is optional.','legs shoulders arms',clean('Rope_Jumping'),{effort:4,jump:true});
move('raise','knees','High knees','Drive the knees to hip height.','legs core',step(92,20,5,.9,40),{effort:4,jump:true});

move('mobility','circles','Arm circles','Small to large. Change direction halfway.','shoulders chest arms',circles);
move('mobility','swing','Arm swings','Open wide, then cross in front of your chest.','chest shoulders back',armSwing);
move('mobility','sweep','Overhead sweeps','Breathe in as the arms rise, out as they lower.','shoulders back chest',sweep);
move('mobility','slides','W to Y raises','Elbows down into a W, then reach up into a Y.','shoulders back',slides);
move('mobility','twist','Torso twists','Turn from the ribs and keep the hips facing forward.','core back',twist);
move('mobility','catcow','Cat and cow','Round your back, then let it dip. Move with your breath.','back core',catCow);
move('mobility','inchworm','Inchworm','Walk your hands out to a plank and back.','core legs shoulders chest',inchworm);
move('mobility','wgs','Lunge and reach','From a long lunge, reach one arm to the ceiling. Change sides halfway.','legs back core shoulders',wgs,{sides:true});
move('mobility','legswing','Front leg swings','Hold a wall. Change legs halfway.','legs',legSwing,{sides:true});
move('mobility','sideswing','Side leg swings','Swing out and across. Change legs halfway.','legs',sideSwing,{sides:true});
move('mobility','hips','Hip circles','Hands on hips. Change direction halfway.','legs core',hipCircle);
move('mobility','hug','Knee hugs','Stand tall and pull one knee up at a time.','legs',kneeHug);
move('mobility','sidelunge','Side lunges','Sit into one hip, keep the other leg straight.','legs',sideLunge);
move('mobility','rock','Ankle rocks','Heel down, drive the front knee toward the wall. Change sides halfway.','legs',rock,{sides:true});
move('mobility','hinge','Hip hinges','Send your hips back with a flat back, then stand.','legs back',hinge);

move('activate','squat','Bodyweight squats','Smooth reps as deep as is comfortable.','legs',clean('Bodyweight_Squat'));
move('activate','lunge','Alternating lunges','Step long, drop the back knee, stand up.','legs',clean('Bodyweight_Walking_Lunge'));
move('activate','bridge','Glute bridges','Press through your heels and squeeze at the top.','legs',clean('Butt_Lift_Bridge'));
move('activate','calf','Calf raises','All the way up, slowly down.','legs',bare('Standing_Dumbbell_Calf_Raise'));
move('activate','scappush','Shoulder blade push-ups','Arms straight. Let the shoulder blades meet, then spread. Knees down is fine.','chest shoulders arms',scapPush);
move('activate','incline','Incline push-ups','Hands on a bench, counter or wall.','chest shoulders arms',incline);
move('activate','press','Air presses','Press forward with control and reach at the end.','chest shoulders arms',presses);
move('activate','rows','Air rows','Pull your elbows back and squeeze your shoulder blades.','back arms',rows);
move('activate','scappull','Shoulder blade pull-ups','Hang from a bar and lift with the shoulder blades only.','back',clean('Scapular_Pull-Up'),{bar:true});
move('activate','birddog','Bird dog','Reach opposite arm and leg. Keep your hips level.','core back',birdDog);
move('activate','deadbug','Dead bug','Lower back stays on the floor.','core',clean('Dead_Bug'));


/* ---------- held stretches for after training. A hold barely moves: just the breath. ---------- */
const hold=(pose,o={})=>M(pose,{...pose,h:[pose.h[0],pose.h[1]+2]},{period:5,...o});
const stretch=(id,name,cue,areas,spec,o={})=>move('stretch',id,name,cue,areas,spec,o);

stretch('toetouch','Standing forward fold','Fold from the hips and let your arms hang. Soft knees are fine.','legs back',hold(stand({h:[158,128],t:34,a:{to:[205,214],b:1},l:{to:[172,FL],b:-1}})));
stretch('hamstring','Seated hamstring stretch','Legs long, reach toward your feet with a flat back.','legs back',hold({h:[140,208],t:-42,a:[20,14],l:[0,0],foot:-80}));
stretch('hipflexor','Kneeling hip flexor stretch','Press your hips forward and stay tall. Change sides halfway.','legs core',hold({h:[168,170],t:-88,a:[80,60],l:{to:[218,FL],b:-1},l2:[118,182]}),{sides:true});
stretch('quad','Standing quad stretch','Heel toward your seat, knees together. Change sides halfway.','legs',hold(stand({a:{to:[141,130],b:1},a2:[0,-14],l:[104,240],l2:{to:[172,FL],b:-1}})),{sides:true});
stretch('calfwall','Wall calf stretch','Back heel down, lean into the wall. Change sides halfway.','legs',hold({h:[170,132],t:-64,a:{to:[252,94],b:1},l:{to:[186,FL],b:-1},l2:{to:[112,FL],b:-1}},{gear:[line(258,30,258,221)]}),{sides:true});
stretch('figure4','Lying figure four','Ankle over the other knee, draw the legs toward you. Change sides halfway.','legs back',hold({h:[190,206],t:180,a:{to:[196,170],b:1},l:[-58,42],l2:[-108,8]}),{sides:true});
stretch('crossarm','Cross-body shoulder stretch','Draw one arm across your chest. Change arms halfway.','shoulders back',hold(front({a:[168,184],a2:{to:[196,92],b:1},l:[93,90],l2:[87,90]}),{view:'f'}),{sides:true});
stretch('triceps','Overhead triceps stretch','Elbow up, hand down your back. Change arms halfway.','arms shoulders',hold(front({a:[-100,152],a2:{to:[190,44],b:-1},l:[93,90],l2:[87,90]}),{view:'f'}),{sides:true});
stretch('chest','Chest opener','Clasp your hands behind you and lift your chest.','chest shoulders',hold(stand({t:-94,a:{to:[126,116],b:1}})));
stretch('biceps','Wall biceps stretch','Palm on a wall behind you, turn your body away. Change arms halfway.','arms chest shoulders',hold(stand({a:{to:[113,84],b:1},a2:[90,90]}),{gear:[line(106,30,106,221)]}),{sides:true});
stretch('sidereach','Overhead side reach','Reach up and over, both feet flat. Change sides halfway.','back core shoulders',hold({h:[180,126],top:26,a:[-62,-52],a2:[-104,-42],l:[93,90],l2:[87,90]},{view:'f'}),{sides:true});
stretch('child','Child\'s pose','Sit back toward your heels and reach your arms long.','back shoulders',hold({h:[134,188],t:8,a:{to:[244,214],b:1},l:{to:[124,211],b:-1},foot:180}));
stretch('cobra','Cobra','Lie face down and press up gently, hips on the floor.','core',hold({h:[160,210],t:-36,a:{to:[206,214],b:1},l:[180,180],foot:180}));
stretch('catstretch','Slow cat and cow','Move slowly and pause where it feels tight.','back core',{...catCow,period:7});

window.WARMUPS=list;
})();
