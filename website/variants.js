// Demonstrations for the wider library. Each group names exactly the exercises that share a movement,
// so nothing is animated by guesswork. Anything not listed shows its written steps only.
(()=>{
const {add,M,F,mix,ease,stand,front,body,bridge,crunch,pushup,SPEC,FL}=Figures.kit;
const sq=c=>Math.sin(2*Math.PI*c);
const rect=(...a)=>['rect',...a],line=(...a)=>['line',...a],dot=(...a)=>['dot',...a];
const bench=(x,y,w)=>[rect(x,y,w,9),rect(x+8,y+9,7,221-y-9),rect(x+w-15,y+9,7,221-y-9)];
const seat=[rect(112,182,50,8),rect(132,190,9,31)];
const box=(x,y,w)=>rect(x,y,w,221-y);

/* What is held. at: where a cable or band is fixed. */
function held(i,at,front){at=at||[306,214];
 if(i==='bar')return[[front?'longbar':'bar']];
 if(i==='ez')return[[front?'longbar':'bar',11]];
 if(i==='plate')return[front?['plate']:['bar',13]];
 if(i==='smith')return[line(186,8,186,221),['bar']];
 if(i==='db'||i==='db1'||i==='kb'||i==='kb1'||i==='ball'||i==='hammer')return[[i]];
 if(i==='cable'||i==='band')return front?[['cables',at,[360-at[0],at[1]]]]:[line(at[0],at[1],at[0],221),['cable',...at],['grip']];
 if(i==='machine')return[['grip']];
 return[];
}
const G=(spec,i,at,extra=[])=>({...spec,gear:[...extra,...held(i,at,spec.view==='f')]});

/* Put names (separated by |) on a movement. */
const put=(names,spec,note)=>names.split('|').forEach(n=>add(n.trim(),note?{...spec,note}:spec));
/* One arm works while the other rests, or the two take turns. */
function one(spec,rest){const k=spec.keys.map(p=>({...p,a2:rest}));return{...spec,keys:k}}
function turns(spec,period){const[A,B]=spec.keys,flip=s=>Array.isArray(s)&&spec.view==='f'?[180-s[0],180-s[1]]:s;
 return F(c=>{const p=ease((c*2)%1),first=c<.5,x=mix(A,B,first?p:0),y=mix(A,B,first?0:p);return{...x,a2:flip(y.a)}},{view:spec.view,gear:spec.gear,period:period||4.4,box:spec.box,nofloor:spec.nofloor})}
const hold=(pose,o={})=>{const b={...pose,h:[pose.h[0],pose.h[1]+2]};return M(pose,b,{period:4.5,...o})};

/* ---------- pressing ---------- */
const flat=i=>{const P=h=>({h:[200,162],t:180,a:{to:h,b:1},l:{to:[240,FL],b:-1}});return G(M(P([146,101]),P([152,146])),i,0,bench(105,170,110))};
const incline=i=>{const P=h=>({h:[200,172],t:-150,a:{to:h,b:1},l:{to:[236,FL],b:-1}});return G(M(P([150,80]),P([166,130])),i,0,[line(206,184,126,138),rect(176,184,46,8),rect(196,192,8,29)])};
const decline=i=>{const P=h=>({h:[200,152],t:165,a:{to:h,b:1},l:{to:[244,190],b:-1}});return G(M(P([148,106]),P([156,152])),i,0,[line(222,162,116,190),rect(190,166,9,55),rect(128,186,9,35),dot(244,188,7)])};
const floor=i=>{const P=a=>({h:[200,208],t:180,a,l:{to:[240,FL],b:-1}});return G(M(P([-86,-90]),P([4,-92])),i,0)};
const chestStand=i=>G(M(stand({a:{to:[182,88],b:1}}),stand({a:{to:[231,80],b:1}})),i,[34,80]);
const chestSeat=i=>G(M({h:[140,172],t:-92,a:{to:[150,126],b:1},l:{to:[190,FL],b:-1}},{h:[140,172],t:-92,a:{to:[200,120],b:1},l:{to:[190,FL],b:-1}}),i,[60,120],[...seat,line(128,180,126,108)]);
put('Bench Press - Powerlifting|Bench Press with Chains|Wide-Grip Barbell Bench Press|Reverse Band Bench Press|Pin Presses|Board Press|Chain Press|Neck Press|Barbell Guillotine Bench Press|Reverse Triceps Bench Press',flat('bar'),'The flat bench movement; grip and add-ons vary');
put('Bench Press - With Bands',flat('band'));
put('Smith Machine Bench Press|Smith Machine Close-Grip Bench Press',flat('smith'));
put('Close-Grip EZ-Bar Press',flat('ez'));
put('Machine Bench Press|Leverage Chest Press',chestSeat('machine'));
put('Dumbbell Bench Press with Neutral Grip|Close-Grip Dumbbell Press',flat('db'),'Palms or elbows turned as the steps describe');
put('One Arm Dumbbell Bench Press',one(flat('db1'),{to:[186,166],b:1}));
put('Barbell Incline Bench Press - Medium Grip|Smith Machine Incline Bench Press',incline('bar'));
put('Hammer Grip Incline DB Bench Press|Incline Dumbbell Bench With Palms Facing In',incline('db'),'Palms face each other');
put('Leverage Incline Chest Press',incline('machine'));
put('Incline Cable Chest Press',incline('cable'));
put('Decline Barbell Bench Press|Wide-Grip Decline Barbell Bench Press',decline('bar'));
put('Smith Machine Decline Press',decline('smith'));
put('Decline Dumbbell Bench Press',decline('db'));
put('Leverage Decline Chest Press',decline('machine'));
put('Floor Press|Floor Press with Chains',floor('bar'));
put('Dumbbell Floor Press|Leg-Over Floor Press',floor('db'));
put('Alternating Floor Press',turns(floor('db')));
put('One Arm Floor Press',one(floor('bar'),[0,0]));
put('One-Arm Kettlebell Floor Press|Extended Range One-Arm Kettlebell Floor Press',one(floor('kb'),[0,0]));
put('Standing Cable Chest Press',chestStand('cable'));
put('Cable Chest Press',chestSeat('cable'));

/* Flyes, seen from the end of the bench. */
const flye=(i,o)=>({...SPEC['Dumbbell_Flyes'],gear:[...SPEC['Dumbbell_Flyes'].gear.slice(0,2),...held(i,[30,216],true)],...o});
put('Incline Dumbbell Flyes|Incline Dumbbell Flyes - With A Twist',flye('db'),'On an incline bench, seen from the end');
put('Decline Dumbbell Flyes',flye('db'),'On a decline bench, seen from the end');
put('One-Arm Flat Bench Dumbbell Flye',one(flye('db1'),[96,92]));
put('Flat Bench Cable Flyes',flye('cable'));
put('Incline Cable Flye',flye('cable'),'On an incline bench, seen from the end');
const cross=(a1,a2,at,o={})=>({view:'f',...M(front({a:a1}),front({a:a2})),gear:[line(at[0],24,at[0],221),line(360-at[0],24,360-at[0],221),['cables',at,[360-at[0],at[1]]]],...o});
put('Low Cable Crossover',cross([62,62],[18,-62],[34,210]));
put('Cross Over - With Bands',SPEC['Cable_Crossover']);
put('Single-Arm Cable Crossover',one(cross([4,-16],[70,116],[34,28]),[96,92]));
put('Pec Deck (Butterfly)',{view:'f',gear:[rect(150,178,60,9),rect(175,187,10,34),['db']],keys:[{h:[180,170],a:[4,-90],l:[14,96]},{h:[180,170],a:[76,-96],l:[14,96]}]},'Elbows stay level and sweep together');

/* Push-ups and dips. */
put('Plyo Push-up|Push-Ups With Feet On An Exercise Ball|Single-Arm Push-Up|Clock Push-Up|Plyo Kettlebell Pushups|Pushups (Close and Wide Hand Positions)|Drop Push',pushup(),'Basic push-up path; follow the written steps for the twist');
put('Close-Grip Push-Up off of a Dumbbell|Incline Push-Up Close-Grip',pushup(),'Hands close together');
put('Push-Ups With Feet Elevated',SPEC['Decline_Push-Up']);
const inc=()=>{const a=[80,212],o={a:{to:[250,170],b:1},foot:70};return M(body(a,-45,o),body(a,-27,o),{gear:[box(234,174,48)]})};
put('Incline Push-Up|Incline Push-Up Medium|Incline Push-Up Reverse Grip|Incline Push-Up Wide|Incline Push-Up Depth Jump',inc());
put('Suspended Push-Up',{...pushup(),gear:[line(240,6,240,214)]});
put('Parallel Bar Dip|Ring Dips',SPEC['Dips_-_Triceps_Version']);
put('Dip Machine',SPEC['Dips_-_Triceps_Version'],'Machine handles in place of bars');
put('Weighted Bench Dip',SPEC['Bench_Dips']);

/* ---------- shoulders ---------- */
const UP=[-72,-101],RACK=[58,-84];
const ohp=(i,o={})=>G({view:'f',...M(front({a:RACK}),front({a:UP})),...o},i,[120,216]);
const sohp=i=>G({view:'f',...M({h:[180,170],a:RACK,l:[14,96]},{h:[180,170],a:UP,l:[14,96]})},i,[120,216],[rect(150,178,60,9),rect(175,187,10,34)]);
put('Barbell Shoulder Press|Standing Barbell Press Behind Neck|Standing Bradford Press|Bradford/Rocky Presses',ohp('bar'),'Follow the written steps for where the bar goes');
put('Standing Dumbbell Press|Standing Palms-In Dumbbell Press',ohp('db'));
put('Two-Arm Kettlebell Military Press|Kettlebell Arnold Press',ohp('kb'));
put('Seated Barbell Military Press',sohp('bar'));
put('Seated Dumbbell Press',sohp('db'));
put('Kettlebell Seated Press',sohp('kb'));
put('Seated Cable Shoulder Press|Cable Shoulder Press',sohp('cable'));
put('Machine Shoulder (Military) Press|Leverage Shoulder Press',sohp('machine'));
put('Smith Machine Overhead Shoulder Press',sohp('bar'),'The bar runs on fixed rails');
put('Shoulder Press - With Bands',ohp('band'));
put('Dumbbell One-Arm Shoulder Press|Standing Palm-In One-Arm Dumbbell Press',one(ohp('db1'),[96,92]));
put('One-Arm Kettlebell Military Press To The Side|One-Arm Kettlebell Para Press',one(ohp('kb'),[96,92]));
put('Standing Alternating Dumbbell Press|See-Saw Press (Alternating Side Press)',turns(ohp('db')));
put('Alternating Cable Shoulder Press',turns(ohp('cable')));
put('Alternating Kettlebell Press|Kettlebell Seesaw Press',turns(ohp('kb')),'One side presses while the other lowers');

const raise=(i,o={})=>G({view:'f',...M(front({a:[94,90]}),front({a:[2,6]})),...o},i,[130,216]);
put('Seated Side Lateral Raise',G({view:'f',...M({h:[180,170],a:[94,90],l:[14,96]},{h:[180,170],a:[2,6],l:[14,96]})},'db',0,[rect(150,178,60,9),rect(175,187,10,34)]));
put('Lateral Raise - With Bands',raise('band'));
put('Cable Seated Lateral Raise',raise('cable'));
put('One-Arm Side Laterals|Standing Low-Pulley Deltoid Raise',one(raise('db1'),[96,92]));
put('Alternating Deltoid Raise',turns(raise('db')));
put('Power Partials',G({view:'f',...M(front({a:[50,44]}),front({a:[2,6]}))},'db'),'Top half of the raise only');
put('Dumbbell Raise|Dumbbell Scaption',raise('db'),'Raise on the angle the steps describe');
const fr=i=>G(M(stand({a:[88,86]}),stand({a:[-2,-8]})),i,[60,214]);
put('Front Two-Dumbbell Raise',fr('db'));put('Single Dumbbell Raise',fr('db1'));put('Front Cable Raise',fr('cable'));put('Front Plate Raise',fr('plate'));
const over=i=>G(M(stand({a:[88,86]}),stand({a:[-86,-88]})),i);
put('Standing Dumbbell Straight-Arm Front Delt Raise Above Head',over('db'));put('Standing Front Barbell Raise Over Head',over('bar'));
const rear=i=>({...SPEC['Seated_Bent-Over_Rear_Delt_Raise'],gear:[rect(150,178,60,9),rect(175,187,10,34),...held(i,[60,216],true)]});
put('Reverse Flyes|Reverse Flyes With External Rotation|Bent Over Dumbbell Rear Delt Raise With Head On Bench',rear('db'),'Shown from the front, bent over');
put('Cable Rear Delt Fly|Bent Over Low-Pulley Side Lateral',rear('cable'),'Shown from the front, bent over');
put('Reverse Machine Flyes|Sled Reverse Flye',rear('machine'),'Shown from the front');
const apart=i=>({view:'f',keys:[front({a:{to:[189,82],b:1}}),front({a:{to:[258,76],b:1}})],gear:[['span']]});
put('Band Pull Apart|Back Flyes - With Bands',apart('band'));
const upr=i=>G({view:'f',...M(front({a:[93,92]}),front({a:[-8,152]}))},i,[150,216]);
put('Upright Barbell Row|Smith Machine Upright Row',upr('bar'),'Elbows lead and stay above the hands');
put('Standing Dumbbell Upright Row',upr('db'));put('Upright Cable Row',upr('cable'));put('Upright Row - With Bands',upr('band'));
put('Kettlebell Sumo High Pull',upr('kb'));
put('Dumbbell One-Arm Upright Row',one(upr('db1'),[96,92]));put('Smith Machine One-Arm Upright Row',one(upr('db1'),[96,92]),'On fixed rails');
const shrug=i=>G({view:'f',keys:[{...front({a:[93,92]}),torso:55},{...front({a:[93,92]}),torso:64}],period:2.4},i,[150,216]);
put('Barbell Shrug|Barbell Shrug Behind The Back|Smith Machine Behind the Back Shrug|Clean Shrug|Snatch Shrug',shrug('bar'),'Shoulders straight up, arms long');
put('Dumbbell Shrug',shrug('db'));put('Cable Shrugs',shrug('cable'));put('Leverage Shrug|Calf-Machine Shoulder Shrug',shrug('machine'));

/* ---------- arms ---------- */
const curl=(i,at=[268,214])=>G(M(stand({a:[93,88]}),stand({a:[98,-62]})),i,at);
put('Close-Grip Standing Barbell Curl|Wide-Grip Standing Barbell Curl|Drag Curl',curl('bar'),'Grip width or bar path as the steps describe');
put('Reverse Barbell Curl',curl('bar'),'Palms face down');
put('EZ-Bar Curl|Close-Grip EZ Bar Curl|Close-Grip EZ-Bar Curl with Band',curl('ez'));
put('Reverse Plate Curls',curl('plate'),'Palms face down');
put('Standing Inner-Biceps Curl|Zottman Curl',curl('db'),'Turn the wrists as the steps describe');
put('Standing Dumbbell Reverse Curl',curl('db'),'Palms face down');
put('Dumbbell Alternate Bicep Curl',turns(curl('db')));
put('Alternate Hammer Curl',turns(curl('hammer')),'Palms face each other');
put('Cross Body Hammer Curl',turns(curl('hammer')),'Curl across toward the opposite shoulder');
put('Standing Biceps Cable Curl',curl('cable'));put('Reverse Cable Curl',curl('cable'),'Palms face down');
put('Cable Hammer Curls - Rope Attachment',curl('cable'),'Rope held with palms facing');
put('Standing One-Arm Cable Curl',one(curl('cable'),[93,88]));
put('Standing Concentration Curl',one(G(M(stand({t:-40,h:[150,130],a:[92,90],l:{to:[178,FL],b:-1}}),stand({t:-40,h:[150,130],a:[94,-50],l:{to:[178,FL],b:-1}})),'db1'),[60,80]));
const scurl=i=>G(M({h:[140,172],t:-90,a:[93,88],l:{to:[190,FL],b:-1}},{h:[140,172],t:-90,a:[98,-60],l:{to:[190,FL],b:-1}}),i,[268,214],seat);
put('Seated Dumbbell Curl|Seated Dumbbell Inner Biceps Curl',scurl('db'));
put('Seated Close-Grip Concentration Barbell Curl',G(SPEC['Concentration_Curls'],'bar',0,seat));
const slant=(i,o={})=>({...SPEC['Incline_Dumbbell_Curl'],gear:[...SPEC['Incline_Dumbbell_Curl'].gear.slice(0,3),...held(i)],...o});
put('Alternate Incline Dumbbell Curl',turns(slant('db')));
put('Flexor Incline Dumbbell Curls|Incline Inner Biceps Curl|Lying Supine Dumbbell Curl',slant('db'),'Lying back on a bench');
put('Incline Hammer Curls',slant('hammer'),'Palms face each other');
put('Barbell Curls Lying Against An Incline',slant('bar'));
const preach=i=>({...SPEC['Preacher_Curl'],gear:[...seat,line(152,126,188,158),line(172,146,172,221),...held(i,[290,200])]});
put('Cable Preacher Curl',preach('cable'));put('Machine Preacher Curls|Machine Bicep Curl',preach('machine'));
put('One Arm Dumbbell Preacher Curl|Standing One-Arm Dumbbell Curl Over Incline Bench',one(preach('db1'),[42,30]));
put('Two-Arm Dumbbell Preacher Curl|Zottman Preacher Curl',preach('db'));put('Preacher Hammer Dumbbell Curl',preach('hammer'),'Palms face each other');
put('Reverse Barbell Preacher Curls',preach('ez'),'Palms face down');
const spider=i=>G(M({h:[136,150],t:-44,a:[92,90],l:[135,115]},{h:[136,150],t:-44,a:[92,-34],l:[135,115]}),i,0,[line(122,164,182,108),rect(146,142,9,79)]);
put('Spider Curl',spider('ez'));put('Dumbbell Prone Incline Curl',spider('db'));
put('High Cable Curls|Overhead Cable Curl',cross([-2,-6],[-2,-146],[34,60]));
put('Lying Cable Curl|Lying Close-Grip Bar Curl On High Pulley|Lying High Bench Barbell Curl',G(M({h:[190,206],t:180,a:[8,2],l:{to:[232,FL],b:-1}},{h:[190,206],t:180,a:[8,-118],l:{to:[232,FL],b:-1}}),'cable',[318,200]));

const push=(note)=>({...SPEC['Triceps_Pushdown'],note});
put('Triceps Pushdown - Rope Attachment',push('Rope: spread the ends at the bottom'));
put('Triceps Pushdown - V-Bar Attachment|Cable Incline Triceps Extension',push('Elbows stay pinned'));
put('Reverse Grip Triceps Pushdown',push('Palms face up'));
const ext=i=>G(M(stand({a:[-84,-88]}),stand({a:[-84,-232]})),i,[40,214]);
put('Standing Overhead Barbell Triceps Extension|Standing Towel Triceps Extension',ext('bar'));
put('Kettlebell Overhead Triceps Extension',ext('kb'));
put('Triceps Overhead Extension with Rope|Cable Rope Overhead Triceps Extension|Low Cable Triceps Extension|Speed Band Overhead Triceps|Sled Overhead Triceps Extension',ext('cable'));
put('Standing One-Arm Dumbbell Triceps Extension|Dumbbell One-Arm Triceps Extension|One Arm Pronated Dumbbell Triceps Extension|One Arm Supinated Dumbbell Triceps Extension',one(ext('db1'),[95,90]));
put('Standing Low-Pulley One-Arm Triceps Extension',one(ext('cable'),[95,90]));
const sext=i=>G(M({h:[140,172],t:-90,a:[-84,-88],l:{to:[190,FL],b:-1}},{h:[140,172],t:-90,a:[-84,-232],l:{to:[190,FL],b:-1}}),i,[40,214],seat);
put('Seated Triceps Press',sext('db'));put('Machine Triceps Extension',sext('machine'));
const skull=(base,i)=>{const s=base(i),[A]=s.keys;return{...s,keys:[{...A,a:[-102,-98]},{...A,a:[-102,-196]}]}};
put('Lying Triceps Press|Lying Close-Grip Barbell Triceps Extension Behind The Head|Lying Close-Grip Barbell Triceps Press To Chin',skull(flat,'ez'));
put('Lying Dumbbell Tricep Extension',skull(flat,'db'));put('Cable Lying Triceps Extension',skull(flat,'cable'));put('Band Skull Crusher',skull(flat,'band'));
put('Incline Barbell Triceps Extension',skull(incline,'bar'));put('Decline Dumbbell Triceps Extension',skull(decline,'db'));
put('Decline EZ Bar Triceps Extension|Decline Close-Grip Bench To Skull Crusher',skull(decline,'ez'));
const kick=i=>G(M(stand({h:[140,134],t:-18,a:[172,92],l:{to:[168,FL],b:-1}}),stand({h:[140,134],t:-18,a:[172,174],l:{to:[168,FL],b:-1}})),i,[320,160]);
put('Tricep Dumbbell Kickback|Standing Bent-Over One-Arm Dumbbell Triceps Extension',one(kick('db1'),[100,96]));
put('Standing Bent-Over Two-Arm Dumbbell Triceps Extension',kick('db'));
put('Seated Bent-Over One-Arm Dumbbell Triceps Extension|Seated Bent-Over Two-Arm Dumbbell Triceps Extension',G(M({h:[140,172],t:-32,a:[170,92],l:{to:[190,FL],b:-1}},{h:[140,172],t:-32,a:[170,174],l:{to:[190,FL],b:-1}}),'db',0,seat));
put('Kneeling Cable Triceps Extension',G(M({h:[150,170],t:-60,a:[10,-70],l:[62,180],foot:150},{h:[150,170],t:-60,a:[10,12],l:[62,180],foot:150}),'cable',[316,50]));

/* Wrist work, close up. */
const wrist=(i,note)=>({...G(M({h:[140,172],t:-70,a:{to:[206,170],b:1},l:{to:[196,FL],b:-1}},{h:[140,172],t:-70,a:{to:[206,153],b:1},l:{to:[196,FL],b:-1}},{period:1.8}),i,[300,214],seat),box:'68 78 232 152',note});
put('Seated Palm-Up Barbell Wrist Curl|Palms-Up Barbell Wrist Curl Over A Bench',wrist('bar'));
put('Seated Palms-Down Barbell Wrist Curl|Palms-Down Wrist Curl Over A Bench',wrist('bar'));
put('Seated Dumbbell Palms-Up Wrist Curl|Seated Dumbbell Palms-Down Wrist Curl|Palms-Up Dumbbell Wrist Curl Over A Bench|Palms-Down Dumbbell Wrist Curl Over A Bench|Seated One-Arm Dumbbell Palms-Up Wrist Curl|Seated One-Arm Dumbbell Palms-Down Wrist Curl',wrist('db'));
put('Cable Wrist Curl|Seated Two-Arm Palms-Up Low-Pulley Wrist Curl',wrist('cable'));

/* ---------- back ---------- */
const pd={...SPEC['Wide-Grip_Lat_Pulldown']};
put('Full Range-Of-Motion Lat Pulldown|Wide-Grip Pulldown Behind The Neck',pd,'Follow the written steps for bar position');
put('Close-Grip Front Lat Pulldown|Underhand Cable Pulldowns|V-Bar Pulldown',pd,'Narrower grip than shown');
put('One Arm Lat Pulldown',one({...pd,gear:[...pd.gear.slice(0,2),['cables',[240,6],[240,6]]]},[100,92]));
const pdown=()=>G(M(stand({t:-72,h:[164,128],a:[-24,-24],l:{to:[176,FL],b:-1}}),stand({t:-72,h:[164,128],a:[82,82],l:{to:[176,FL],b:-1}})),'cable',[304,20]);
put('Straight-Arm Pulldown|Rope Straight-Arm Pulldown|Cable Incline Pushdown',pdown(),'Arms stay long');
const pull=SPEC['Pullups'];
put('Weighted Pull Ups|Wide-Grip Rear Pull-Up|Rocky Pull-Ups/Pulldowns',pull);
put('Band Assisted Pull-Up',pull,'A band under the feet or knees takes some weight');
put('Mixed Grip Chin|Gironda Sternum Chins|Side To Side Chins',SPEC['Chin-Up'],'Grip and lean as the steps describe');
put('One Arm Chin-Up',one(SPEC['Chin-Up'],[98,94]));
const pullover=i=>({...SPEC['Bent-Arm_Dumbbell_Pullover'],gear:[...bench(105,170,110),...held(i)]});
put('Bent-Arm Barbell Pullover|Wide-Grip Decline Barbell Pullover',pullover('bar'));put('Straight-Arm Dumbbell Pullover|Front Raise And Pullover',pullover('db'));
const brow=i=>{const P=h=>({h:[146,134],t:-24,a:{to:h,b:1},l:{to:[172,FL],b:-1}});return G(M(P([198,170]),P([178,134])),i,[206,218])};
put('Pendlay Row|Reverse Grip Bent-Over Rows|Barbell Rear Delt Row',brow('bar'),'Flat back; grip and elbow path vary');
put('Smith Machine Bent Over Row',brow('smith'));
put('Bent Over Two-Dumbbell Row With Palms In',brow('db'),'Palms face each other');
put('Two-Arm Kettlebell Row',brow('kb'));put('Alternating Kettlebell Row',turns(brow('kb')));
put('Bent Over One-Arm Long Bar Row|Bent Over Two-Arm Long Bar Row|One-Arm Long Bar Row|T-Bar Row with Handle',brow('plate'),'One end of the bar stays on the floor');
put('One-Arm Kettlebell Row',{...SPEC['One-Arm_Dumbbell_Row'],gear:[...bench(196,172,62),['kb']]});
const prone=i=>G(M({h:[136,150],t:-36,a:[92,90],l:[135,115]},{h:[136,150],t:-36,a:[158,88],l:[135,115]}),i,[300,214],[line(120,164,188,114),rect(148,146,9,75)]);
put('Incline Bench Pull|Straight Bar Bench Mid Rows|Lying Cambered Barbell Row',prone('bar'),'Chest rests on the bench');
put('Dumbbell Incline Row|Lying T-Bar Row',prone('db'));put('Leverage High Row|Leverage Iso Row',prone('machine'),'Chest against the machine pad');
put('Suspended Row|Bodyweight Mid Row',SPEC['Inverted_Row_with_Straps']);
const hipull=G(M({h:[150,170],t:-84,a:{to:[212,74],b:1},l:[62,180],foot:150},{h:[150,170],t:-84,a:{to:[176,122],b:1},l:[62,180],foot:150}),'cable',[310,26]);
put('Kneeling High Pulley Row',hipull);put('Kneeling Single-Arm High Pulley Row|Shotgun Row',one(hipull,{to:[150,170],b:1}));
put('Elevated Cable Rows',SPEC['Seated_Cable_Rows']);
put('Seated One-arm Cable Pulley Rows',one(SPEC['Seated_Cable_Rows'],{to:[170,166],b:1}));
const rene=turns({...M(body([107,212],-23,{a:{to:[240,216],b:1},foot:70}),body([107,212],-23,{a:{to:[214,176],b:1},foot:70})),gear:[['db']]});
put('Alternating Renegade Row',rene);
const scared=SPEC['Scapular_Pull-Up'];put('One Handed Hang',one(scared,[96,92]),'A hang: stay long');

/* ---------- squats and legs ---------- */
const sqt=(i,A,B,extra=[])=>({keys:[stand(A),stand({h:[140,174],t:-52,l:{to:[174,FL],b:-1},...B})],gear:[...extra,...i]});
const BK={a:{rel:[4,8],b:1}},FR={a:{rel:[15,2],b:1}},HANG={a:[90,90]};
const back=(e=[])=>sqt([['backbar']],BK,BK,e);
put('Barbell Full Squat|Wide Stance Barbell Squat|Narrow Stance Squats|Squat with Chains|Weighted Squat|Olympic Squat|Speed Squats|Squats - With Bands|Squat with Bands|Reverse Band Power Squat|Squat with Plate Movers',back(),'Back squat; stance and add-ons vary');
put('Smith Machine Squat',back([line(160,8,160,221)]),'The bar runs on fixed rails');
put('Box Squat|Barbell Squat To A Bench|Box Squat with Bands|Box Squat with Chains|Reverse Band Box Squat|Speed Box Squat',back([box(104,186,44)]),'Sit back to the box, then stand');
put('Front Squat (Clean Grip)|Front Squats With Two Kettlebells|Frankenstein Squat',SPEC['Front_Barbell_Squat']);
put('Front Barbell Squat To A Bench',{...SPEC['Front_Barbell_Squat'],gear:[box(106,188,42),['rackbar']]});
put('Zercher Squats',sqt([['bar']],{a:{rel:[18,30],b:1}},{a:{rel:[18,30],b:1}}),'Bar held in the crooks of the elbows');
const oh={a:{rel:[4,-61],b:1}};
put('Overhead Squat',sqt([['bar',20]],oh,{...oh,t:-68,h:[146,176]}));
put('One-Arm Overhead Kettlebell Squats',sqt([['kb']],oh,{...oh,t:-68,h:[146,176]}));
put('Weighted Sissy Squat',{keys:[stand({a:{rel:[20,24],b:1}}),stand({h:[140,158],t:-118,a:{rel:[14,26],b:1},l:{to:[170,FL],b:-1}})],gear:[['plate']]},'Knees travel forward as you lean back');
put('Sit Squats',sqt([], {a:[60,20]},{a:[2,-2]},[box(104,188,42)]));
put('Plie Dumbbell Squat',{view:'f',keys:[front({h:[180,130],a:[88,100],l:[70,96]}),front({h:[180,170],a:[88,100],l:[8,96]})],gear:[['db1']]},'Wide stance, toes turned out');
put('Jefferson Squats',sqt([['bar',20]],{a:[90,90]},{a:[90,90],t:-66}),'The bar sits between the legs');
put('Belt Squat',sqt([],{a:{rel:[24,20],b:1}},{a:{rel:[30,10],b:1}}),'The load hangs from a belt');
const hackm=(i)=>({keys:[{h:[170,134],t:-118,a:{rel:[6,20],b:1},l:{to:[214,208],b:-1}},{h:[145,176],t:-118,a:{rel:[6,20],b:1},l:{to:[214,208],b:-1}}],gear:[line(116,200,66,100),line(196,216,240,200),...i]});
put('Hack Squat|Narrow Stance Hack Squats|Smith Machine Leg Press',hackm([]),'The back rides a pad on a track');
put('Barbell Hack Squat',sqt([['bar']],{a:[104,104]},{h:[150,172],t:-70,a:[112,112]}),'Bar held behind the legs');
put('Narrow Stance Leg Press',SPEC['Leg_Press'],'Feet close together');
const jump=(i=[],arm=true)=>{const l=x=>({to:[x?176:172,x||FL],b:-1});return{keys:[stand({h:[142,170],t:-54,a:arm?[118,108]:{rel:[4,8],b:1},l:l()}),stand({h:[170,100],t:-90,a:arm?[-70,-78]:{rel:[4,8],b:1},l:l(188),foot:50}),stand({h:[170,126],t:-84,a:arm?[60,40]:{rel:[4,8],b:1},l:l()})],period:2,gear:i}};
put('Freehand Jump Squat|Rocket Jump|Star Jump|Frog Hops|Kneeling Jump Squat|Knee Tuck Jump|Double Leg Butt Kick',jump(),'Jump and land softly');
put('Weighted Jump Squat',jump([['backbar']],false));
const lunge=(g,arm,o={})=>{const P=(y,f,b)=>({h:[170,y],t:-90,a:arm,l:{to:f,b:-1},l2:{to:b,b:-1}});return{keys:[P(127,[172,FL],[166,FL]),P(166,[214,FL],[124,208])],period:3.2,gear:g,...o}};
put('Barbell Lunge|Barbell Walking Lunge|Elevated Back Lunge',lunge([['backbar']],{rel:[4,8],b:1}));
put('Dumbbell Rear Lunge',lunge([['db']],[90,90]),'Step back instead of forward');
put('Crossover Reverse Lunge',lunge([],[96,70]),'Step back and across');
const split=(g,arm)=>{const P=y=>({h:[170,y],t:-90,a:arm,l:{to:[214,FL],b:-1},l2:{to:[124,208],b:-1}});return{keys:[P(138),P(168)],gear:g}};
put('Split Squat with Dumbbells',split([['db']],[90,90]));put('Smith Single-Leg Split Squat',split([line(160,8,160,221),['backbar']],{rel:[4,8],b:1}));
put('Split Squats',split([],[96,70]));
const bulg=(g,arm,y=170)=>{const P=h=>({h,t:-84,a:arm,l:{to:[206,FL],b:-1},l2:{to:[114,y],b:-1},foot:0});return{keys:[P([176,132]),P([168,170])],gear:[...bench(78,y+6,44),...g]}};
put('One Leg Barbell Squat',bulg([['backbar']],{rel:[4,8],b:1}),'Rear foot rests on a bench');
put('Suspended Split Squat',{...bulg([],[60,20]),gear:[line(114,8,114,170)]},'Rear foot in a strap');
put('Bulgarian Split Squat',bulg([['db']],[90,90]));
const pistol=SPEC['Kettlebell_Pistol_Squat'];
put('Single-Leg High Box Squat',{...pistol,gear:[box(96,190,44)]});put('Smith Machine Pistol Squat',{...pistol,gear:[line(176,8,176,221),['bar']]});
const stepup=g=>{const q=(o)=>stand({a:[92,90],...o});return{keys:[q({h:[140,126],l:{to:[142,FL],b:-1},l2:{to:[136,FL],b:-1}}),q({h:[156,128],t:-76,l:{to:[196,180],b:-1},l2:{to:[138,210],b:-1}}),q({h:[194,92],l:{to:[198,180],b:-1},l2:{to:[190,180],b:-1}}),q({h:[156,128],t:-76,l:{to:[196,180],b:-1},l2:{to:[138,210],b:-1}})],period:4,gear:[box(180,186,50),...g]}};
put('Dumbbell Step Ups',stepup([['db']]));put('Barbell Step Ups',stepup([['backbar']]));put('Step-up with Knee Raise',stepup([]),'Drive the free knee up at the top');
put('Wall Sit',hold({h:[140,170],t:-90,a:[90,90],l:{to:[184,FL],b:-1}},{gear:[line(126,40,126,221)]}),'A hold: thighs level, back on the wall');
put('Single-Leg Leg Extension',{...SPEC['Leg_Extensions'],keys:SPEC['Leg_Extensions'].keys.map(p=>({...p,l2:[2,96]}))});
const calf=SPEC['Standing_Calf_Raises'],dcalf=SPEC['Standing_Dumbbell_Calf_Raise'];
put('Standing Barbell Calf Raise|Smith Machine Calf Raise|Smith Machine Reverse Calf Raises',calf,'Follow the steps for toe position');
put('Calf Raise On A Dumbbell|Calf Raises - With Bands|Rocking Standing Calf Raise',dcalf);
put('Barbell Seated Calf Raise|Dumbbell Seated One-Leg Calf Raise',SPEC['Seated_Calf_Raise'],'Weight rests on the knees');
put('Calf Press',SPEC['Calf_Press_On_The_Leg_Press_Machine']);

/* ---------- hinge ---------- */
const dl=(i,o={},at)=>G({keys:[stand({a:{to:[175,133],b:1}}),stand({h:[136,166],t:-36,a:{to:[186,190],b:1},l:{to:[174,FL],b:-1}})],...o},i,at);
put('Axle Deadlift|Car Deadlift|Deadlift with Chains|Snatch Deadlift|Clean Deadlift',dl('bar'),'Deadlift pattern; bar and grip vary');
put('Deadlift with Bands|Reverse Band Deadlift|Deficit Deadlift',dl('bar'),'Follow the steps for the setup');
put('Sumo Deadlift|Sumo Deadlift with Bands|Sumo Deadlift with Chains|Reverse Band Sumo Deadlift',dl('bar'),'Wide stance, hands inside the knees');
put('Trap Bar Deadlift|Rickshaw Deadlift',dl('bar'),'Handles sit at your sides');
put('Smith Machine Stiff-Legged Deadlift',{...SPEC['Romanian_Deadlift'],gear:held('smith')});
put('Leverage Deadlift',dl('machine'));put('Cable Deadlifts',dl('cable',{},[268,214]));
put('One-Arm Side Deadlift',one(dl('db1'),[96,92]),'The weight stays at your side');
put('Rack Pulls|Rack Pull with Bands',{keys:[stand({a:{to:[175,133],b:1}}),stand({h:[144,134],t:-40,a:{to:[190,170],b:1},l:{to:[174,FL],b:-1}})],gear:[box(196,184,40),['bar',20]]},'Starts from the rack, above the floor');
put('Stiff-Legged Barbell Deadlift|Romanian Deadlift from Deficit|Wide Stance Stiff Legs',SPEC['Romanian_Deadlift']);
put('Kettlebell One-Legged Deadlift',G({keys:[stand({a:[90,90],l2:{to:[166,FL],b:-1}}),stand({h:[146,132],t:-6,a:[92,90],l:{to:[170,FL],b:-1},l2:{to:[62,128],b:-1}})]},'kb'));
const gm=(g=[['backbar']],x=[])=>({keys:[stand(BK),stand({h:[134,132],t:-8,a:{rel:[4,8],b:1},l:{to:[172,FL],b:-1}})],gear:[...x,...g]});
put('Good Morning|Stiff Leg Barbell Good Morning|Hanging Bar Good Morning',gm(),'Hips back, back flat');
put('Good Morning off Pins',gm(undefined,[box(214,158,30)]));put('Band Good Morning',gm([]),'A band loops under the feet and over the neck');
put('Seated Good Mornings',{keys:[{h:[140,172],t:-90,a:{rel:[4,8],b:1},l:{to:[190,FL],b:-1}},{h:[140,172],t:-26,a:{rel:[4,8],b:1},l:{to:[190,FL],b:-1}}],gear:[...seat,['backbar']]});
const through=G({keys:[stand({a:{to:[168,134],b:1}}),stand({h:[138,134],t:-20,a:{to:[152,172],b:1},l:{to:[174,FL],b:-1}})]},'cable',[34,200]);
put('Pull Through|Band Good Morning (Pull Through)',through,'Facing away from the anchor');
const hyper=x=>({keys:[{h:[170,142],t:-45,a:{rel:[16,20],b:1},l:[135,135],foot:60},{h:[170,142],t:42,a:{rel:[-8,22],b:-1},l:[135,135],foot:60}],gear:[line(160,160,190,221),line(152,168,176,150),dot(110,204,7),...x],period:3.4});
put('Hyperextensions (Back Extensions)|Hyperextensions With No Hyperextension Bench',hyper([]));put('Weighted Ball Hyperextension',hyper([['ball']]));
put('Reverse Hyperextension',{keys:[{h:[170,152],t:180,a:{to:[106,184],b:-1},l:[70,70]},{h:[170,152],t:180,a:{to:[106,184],b:-1},l:[-4,-4]}],gear:bench(92,162,84)});
put('Barbell Glute Bridge',{...SPEC['Butt_Lift_Bridge'],gear:[['hipbar']]});put('Hip Lift with Band|Pelvic Tilt Into Bridge|Physioball Hip Bridge',SPEC['Butt_Lift_Bridge']);
const kb_=i=>G({keys:[stand({t:-66,h:[160,128],a:{to:[240,108],b:1},l:{to:[172,FL],b:-1},l2:{to:[164,FL],b:-1}}),stand({t:-66,h:[160,128],a:{to:[240,108],b:1},l:{to:[172,FL],b:-1},l2:{to:[92,178],b:-1}})]},'none',0,[line(246,60,246,221),...i]);
put('One-Legged Cable Kickback|Glute Kickback|Hip Extension with Bands',kb_([]),'Drive the leg back without arching');
const legc=SPEC['Lying_Leg_Curls'];
put('Seated Leg Curl|Seated Band Hamstring Curl',{keys:[{h:[146,160],t:-98,a:{to:[150,170],b:1},l:[2,14]},{h:[146,160],t:-98,a:{to:[150,170],b:1},l:[2,122]}],gear:[rect(116,170,66,9),line(128,170,116,104),rect(142,179,9,42),['roller']]});
put('Standing Leg Curl',G({keys:[stand({a:{to:[212,96],b:1},l2:{to:[170,FL],b:-1},l:[90,90]}),stand({a:{to:[212,96],b:1},l2:{to:[170,FL],b:-1},l:[92,200]})]},'none',0,[line(220,70,220,221),]));
put('Prone Manual Hamstring',legc,'A partner resists the curl');
put('Ball Leg Curl|Platform Hamstring Slides',{keys:[{h:[178,198],t:167,a:[2,0],l:[-12,8],foot:-70},{h:[170,184],t:152,a:[14,0],l:[-58,66],foot:-20}],gear:[]},'Hips stay up as the heels pull in');
put('Nordic Hamstring Curl|Floor Glute-Ham Raise|Glute Ham Raise',SPEC['Natural_Glute_Ham_Raise']);

/* ---------- olympic and kettlebell ---------- */
const flatf={to:[174,FL],b:-1},K=(o,l=flatf)=>stand({...o,l,l2:l});
const FLOOR=K({h:[136,166],t:-36,a:{to:[186,190],b:1}}),HANGP=K({h:[146,136],t:-48,a:{to:[188,158],b:1}}),TALL=K({a:{to:[176,128],b:1}}),
 CATCH=K({h:[146,160],t:-74,a:{rel:[15,2],b:1}}),RK=K({a:{rel:[15,2],b:1}}),DIP=K({h:[170,142],a:{rel:[14,0],b:1}}),
 OVH=K({a:{rel:[3,-61],b:1}}),DEEP=K({h:[146,172],t:-68,a:{rel:[3,-61],b:1}}),HI=stand({h:[170,120],a:{to:[186,92],b:1},l:{to:[170,210],b:-1},l2:{to:[170,210],b:-1},foot:30}),
 SPLIT=stand({h:[170,146],a:{rel:[3,-61],b:1},l:{to:[210,FL],b:-1},l2:{to:[128,210],b:-1}});
const lift=(keys,i='bar',period=5)=>({keys,period,gear:i==='bar'?[['bar',20]]:[[i]]});
put('Clean|Clean from Blocks|Power Clean from Blocks|Smith Machine Hang Power Clean',SPEC['Power_Clean'],'Catch depth varies by version');
put('Split Clean',lift([FLOOR,TALL,SPLIT&&K({a:{rel:[15,2],b:1}}),RK,TALL]),'Feet split on the catch');
put('Hang Clean|Hang Clean - Below the Knees',lift([HANGP,HI,CATCH,RK,TALL],'bar',4.4));
put('Dumbbell Clean',lift([HANGP,HI,CATCH,RK,TALL],'db',4));
put('Kettlebell Dead Clean|Kettlebell Hang Clean|Alternating Hang Clean|Double Kettlebell Alternating Hang Clean|Two-Arm Kettlebell Clean|One-Arm Kettlebell Clean|One-Arm Open Palm Kettlebell Clean|Open Palm Kettlebell Clean|Bottoms-Up Clean From The Hang Position',lift([HANGP,HI,CATCH,RK,TALL],'kb',4),'Keep the bell close on the way up');
put('Clean Pull|Snatch Pull',lift([FLOOR,TALL,HI,TALL],'bar',3.6),'Pull tall onto the toes');
put('Snatch|Power Snatch|Muscle Snatch|Power Snatch from Blocks|Snatch from Blocks|Split Snatch',lift([FLOOR,HI,DEEP,OVH,TALL]),'Catch depth and foot position vary by version');
put('Hang Snatch|Hang Snatch - Below Knees',lift([HANGP,HI,DEEP,OVH,TALL]));
put('One-Arm Kettlebell Snatch|Double Kettlebell Snatch|One-Arm Kettlebell Split Snatch',lift([HANGP,HI,OVH,OVH,TALL],'kb',4.2));
put('Snatch Balance|Heaving Snatch Balance|Jerk Balance',lift([RK,DIP,DEEP,OVH,RK],'bar',4.4));
put('Split Jerk|Squat Jerk|Rack Delivery',lift([RK,DIP,SPLIT,OVH,RK],'bar',4.4));
put('Power Jerk|Push Press|Push Press - Behind the Neck|Jerk Dip Squat',lift([RK,DIP,OVH,OVH,RK],'bar',4),'Dip, then drive with the legs');
put('Two-Arm Kettlebell Jerk|Double Kettlebell Jerk|Double Kettlebell Push Press|One-Arm Kettlebell Jerk|One-Arm Kettlebell Split Jerk|One-Arm Kettlebell Push Press',lift([RK,DIP,OVH,OVH,RK],'kb',3.6),'Dip, then drive with the legs');
put('Clean and Press|One-Arm Kettlebell Clean and Jerk',lift([FLOOR,CATCH,RK,DIP,OVH,TALL],'bar',6));
put('Circus Bell|Log Lift',lift([FLOOR,CATCH,RK,DIP,OVH,TALL],'bar',6),'Clean the implement, then press it overhead');
put('Kettlebell Thruster',lift([K({h:[142,172],t:-58,a:{rel:[15,2],b:1}}),RK,OVH,RK],'kb',3.4));
put('Vertical Swing',{...SPEC['One-Arm_Kettlebell_Swings']});

/* ---------- core ---------- */
const Cr=(a,b,o={})=>M(crunch(a),crunch(b),o);
put('Crunch - Legs On Exercise Ball',{keys:[crunch(180,{l:[-78,6]}),crunch(214,{l:[-78,6]})],gear:[dot(228,190,31)]});
put('Exercise Ball Crunch',{keys:[{h:[190,162],t:180,a:{rel:[-10,-22],b:-1},l:{to:[228,FL],b:-1}},{h:[190,162],t:216,a:{rel:[-10,-22],b:-1},l:{to:[228,FL],b:-1}}],gear:[dot(160,195,26)]});
put('Weighted Crunches|Crunch - Hands Overhead|Press Sit-Up',Cr(180,214),'Arm position and load as the steps describe');
put('Cross-Body Crunch|Oblique Crunches|Oblique Crunches - On The Floor|Elbow to Knee',Cr(182,212),'Turn one shoulder toward the opposite knee');
put('Tuck Crunch|Cocoons|Butt-Ups',{keys:[crunch(184,{l:[-62,18]}),crunch(218,{l:[-112,-8]})]},'Knees and chest meet');
const situp=(g=[])=>({...Cr(180,262),period:3.2,gear:g});
put('Sit-Up|3/4 Sit-Up|Frog Sit-Ups|Janda Sit-Up|Weighted Sit-Ups - With Bands|Otis-Up',situp(),'Range and foot position as the steps describe');
put('Decline Crunch|Decline Oblique Crunch',{keys:[{h:[184,174],t:163,a:{rel:[-10,-22],b:-1},l:{to:[236,178],b:-1}},{h:[184,174],t:206,a:{rel:[-10,-22],b:-1},l:{to:[236,178],b:-1}}],gear:[line(228,188,106,214),dot(236,176,7)]});
const sup=(a,b,o={})=>({keys:[{h:[180,208],t:180,a:[2,0],l:a},{h:[180,208],t:180,a:[2,0],l:b}],...o});
put('Flat Bench Lying Leg Raise',sup([-4,-4],[-86,-86]),'Legs long, lower back down');
put('Leg Pull-In|Flat Bench Leg Pull-In|Bent-Knee Hip Raise',sup([-8,-8],[-104,6]),'Draw the knees in');
put('Smith Machine Hip Raise',sup([-92,-40],[-118,-70],{gear:[['grip']]}),'Feet under the bar, lift the hips');
put('Decline Reverse Crunch',SPEC['Reverse_Crunch'],'On a decline bench');
const alt=(A,B,period,o={})=>F(c=>{const p=.5-.5*Math.cos(2*Math.PI*c);return{h:[180,208],t:194,a:[4,2],l:mix(A,B,p),l2:mix(B,A,p)}},{period,...o});
put('Flutter Kicks|Scissor Kick',alt([-10,-10],[-42,-42],1.4),'Small, quick, alternating');
put('Alternate Heel Touchers',{keys:[crunch(194,{a:[14,4]}),crunch(206,{a:[26,16]})],period:1.6},'Reach for one heel, then the other');
const seated=(x={})=>({keys:[{h:[160,196],t:-128,a:[104,100],l:{to:[232,190],b:-1}},{h:[160,196],t:-112,a:[96,92],l:{to:[186,186],b:-1}}],...x});
put('Seated Flat Bench Leg Pull-In|Seated Leg Tucks',seated({gear:[rect(134,204,56,8),rect(156,212,9,9)]}));
put('Exercise Ball Pull-In|Suspended Reverse Crunch',{keys:[body([96,186],-6,{a:{to:[240,216],b:1}}),{h:[186,150],t:12,a:{to:[240,216],b:1},l:[150,188]}],gear:[]},'Knees travel to the chest and back');
const vup={keys:[{h:[180,206],t:182,a:[184,184],l:[-4,-4]},{h:[180,206],t:236,a:[-30,-30],l:[-52,-52]}],period:3};
put('Jackknife Sit-Up|V-Up',vup);
put('Toe Touchers',{keys:[{h:[180,208],t:182,a:[-92,-92],l:[-90,-90]},{h:[180,208],t:214,a:[-48,-48],l:[-90,-90]}]});
const hang2=(a,b,o={})=>({keys:[{h:[176,132],t:-91,a:{to:[176,15],b:1},l:a},{h:[170,128],t:-84,a:{to:[176,15],b:1},l:b}],gear:[dot(176,14,5),line(176,14,290,14),line(290,14,290,221)],...o});
put('Hanging Pike',hang2([90,90],[-38,-38]));put('Gorilla Chin/Crunch|Knee/Hip Raise On Parallel Bars',hang2([90,90],[-6,112]),'Knees up as far as control allows');
const cab=a=>({keys:[{h:[150,170],t:-84,a:a,l:[62,180],foot:150},{h:[140,176],t:-14,a:a,l:[58,180],foot:150}],gear:[['cable',236,6],['grip']]});
put('Cable Crunch|Rope Crunch|Kneeling Cable Crunch With Alternating Oblique Twists|Standing Rope Crunch|Cable Seated Crunch|Ab Crunch Machine',cab({rel:[20,-6],b:1}),'Curl the ribs toward the hips');
const roll=(g)=>({keys:[{h:[150,168],t:-52,a:{to:[214,206],b:1},l:[66,180],foot:150},{h:[186,186],t:-6,a:{to:[298,210],b:1},l:[132,180],foot:150}],gear:g,period:3.8});
put('Ab Roller',roll([['bar',12]]));put('Barbell Ab Rollout - On Knees|Barbell Ab Rollout|Barbell Rollout from Bench',roll([['bar',15]]));
put('Suspended Fallout',roll([['cable',240,4],['grip']]));
put('Side Bridge|Side Plank',{...hold(body([84,208],-17,{a:[90,0],a2:[-90,-90],foot:70}))},'A hold on one forearm, hips up');
put('Hollow Body Hold',hold({h:[180,204],t:196,a:[196,192],l:[-16,-16]}),'A hold: lower back pressed down');
const bend=i=>({view:'f',keys:[front({a:[94,92],a2:[86,88]}),front({h:[186,126],a:[108,106],a2:[60,40],lean:1})],gear:[[i]]});
const sidebend=i=>F(c=>{const d=sq(c)*16;return{h:[180,128],top:d,a:[92+d*.6,90+d*.6],a2:[88+d*.6,90+d*.6],l:[93,90]}},{view:'f',period:3.4,gear:held(i,[60,216],true)});
put('Dumbbell Side Bend|Weighted Ball Side Bend|Barbell Side Bend|One-Arm High-Pulley Cable Side Bends',sidebend('db1'),'Bend straight to the side, hips still');
const chop=(a,b)=>({view:'f',keys:[{h:[180,128],a:{to:a,b:1},a2:{to:[a[0]-8,a[1]],b:-1},l:[78,92],l2:[102,88]},{h:[180,128],a:{to:b,b:1},a2:{to:[b[0]-8,b[1]],b:-1},l:[78,92],l2:[102,88]}]});
put('Standing Cable Wood Chop',{...chop([140,42],[226,132]),gear:[line(40,16,40,221),['cables',[40,30],[40,30]]]},'Arms long; the torso turns');
put('Standing Cable Lift|Cable Judo Flip',{...chop([138,136],[228,46]),gear:[line(40,160,40,221),['cables',[40,200],[40,200]]]},'Pull across the body');
put('Medicine Ball Full Twist|Torso Rotation',{...chop([132,96],[236,96]),gear:[['ball']]},'Turn from the ribs, hips steady');
put('Sledgehammer Swings',{...chop([214,30],[150,150]),gear:[['ball']]},'Swing down across the body with control');
put('Pallof Press|Pallof Press With Rotation',G(M(stand({a:{to:[190,92],b:1}}),stand({a:{to:[231,78],b:1}})),'cable',[310,80]),'The cable pulls from the side: do not turn with it');
const tw=SPEC['Russian_Twist'];
put('Cable Russian Twists|Plate Twist',tw);put('Seated Barbell Twist',{...tw,gear:[['span']]},'Rotate with the bar across the shoulders');
put('Superman',{keys:[{h:[180,208],t:181,a:[180,180],l:[0,0]},{h:[180,208],t:196,a:[202,202],l:[-14,-14]}],period:3},'Lift chest, arms and legs together');
put('Bird Dog',F(c=>{const p=ease(c);return{h:[150,166],t:-8,a:mix([90,90],[-6,-6],p),a2:[92,90],l:mix([90,180],[180,180],p),l2:[90,180],foot:150}},{period:4}),'Reach opposite arm and leg, hips level');

/* ---------- conditioning and jumps ---------- */
const gait=(amp,lift,lean,period,g,arms=34)=>F(c=>{const leg=o=>{const u=2*Math.PI*(c+o),th=89-amp*Math.sin(u);return[th,th+8+lift*Math.max(0,Math.cos(u))]},arm=o=>{const a=92+arms*Math.sin(2*Math.PI*(c+o));return[a,a-(arms>25?78:30)]};return{h:[170,(lift>45?120:125)+(lift>45?4:1.5)*Math.cos(4*Math.PI*c)],t:lean,a:arm(0),a2:arm(.5),l:leg(0),l2:leg(.5)}},{period,gear:g});
const mill=[rect(104,213,150,8),line(250,214,278,108)];
put('Running, Treadmill',SPEC['Jogging_Treadmill']);put('Trail Running/Walking',gait(34,62,-80,.85,[]));
put('Walking, Treadmill',gait(22,26,-87,1.3,mill,20));
put('Bicycling|Recumbent Bike|Fan Bike',SPEC['Bicycling_Stationary']);
put('Stairmaster|Step Mill',F(c=>{const leg=o=>{const p=(c+o)%1,u=p<.6?p/.6:(p-.6)/.4;return{to:p<.6?[196-36*u,188+26*u]:[160+36*u,214-26*u-12*Math.sin(Math.PI*u)],b:-1}};return{h:[172,120],t:-80,a:{to:[222,108],b:1},l:leg(0),l2:leg(.5)}},{period:1.8,gear:[line(150,221,228,166),line(214,104,246,110),line(234,106,240,221)]}));
put('Rowing, On Water',SPEC['Rowing_Stationary']);
put('Prowler Sprint|Sled Push|Linear Acceleration Wall Drill',F(c=>{const leg=o=>{const p=(c+o)%1;return{to:p<.6?[160-70*(p/.6),FL]:[90+70*((p-.6)/.4),FL-20*Math.sin(Math.PI*(p-.6)/.4)],b:-1}};return{h:[148,140],t:-34,a:{to:[236,118],b:1},l:leg(0),l2:leg(.5)}},{period:1,gear:[line(240,100,240,214),rect(232,206,60,8),dot(268,196,14)]}),'Drive through the legs');
put('Sled Drag - Harness|Bear Crawl Sled Drags|Backward Drag|Forward Drag with Press',gait(28,34,-66,1.3,[line(166,120,66,206),rect(34,206,48,12)],14),'Lean into the load and keep stepping');
put("Farmer's Walk|Rickshaw Carry|Yoke Walk",gait(20,28,-88,1.2,[['db']],3),'Stand tall and take short steps');
put('Jumping Jacks',{view:'f',keys:[front({a:[92,92],l:[92,90]}),front({a:[-58,-74],l:[72,80]})],period:1});
put('Burpees',{keys:[stand({a:{to:[170,132],b:1},l:{to:[170,FL],b:-1}}),{h:[140,168],t:-28,a:{to:[206,214],b:1},l:{to:[150,FL],b:-1}},{h:[188,178],t:-23,a:{to:[240,216],b:1},l:{to:[108,212],b:1}},{h:[140,168],t:-28,a:{to:[206,214],b:1},l:{to:[150,FL],b:-1}},stand({h:[170,104],a:{to:[172,-10],b:1},l:{to:[170,192],b:-1}})],period:4});
put('Front Box Jump|Box Jump (Multiple Response)|Dumbbell Seated Box Jump|Depth Jump Leap|Linear Depth Jump|Bench Jump',{keys:[stand({h:[104,166],t:-54,a:[128,116],l:{to:[132,FL],b:-1}}),stand({h:[170,70],t:-72,a:[-20,-34],l:{to:[184,132],b:-1}}),stand({h:[204,132],t:-58,a:[50,30],l:{to:[226,180],b:-1}}),stand({h:[214,92],a:[90,90],l:{to:[216,180],b:-1}}),stand({h:[110,126],a:[90,90],l:{to:[112,FL],b:-1}})],period:3.6,gear:[box(196,186,66)]});
put('Standing Long Jump|Quick Leap|Alternate Leg Diagonal Bound',{keys:[stand({h:[80,168],t:-50,a:[132,120],l:{to:[104,FL],b:-1}}),stand({h:[168,108],t:-56,a:[-28,-40],l:{to:[138,170],b:-1}}),stand({h:[250,168],t:-52,a:[30,6],l:{to:[280,FL],b:-1}}),stand({h:[166,126],a:[90,90],l:{to:[166,FL],b:-1}})],period:3.4});
put('Split Jump|Scissors Jump',{keys:[{h:[170,164],t:-90,a:[110,60],l:{to:[214,FL],b:-1},l2:{to:[124,208],b:-1}},{h:[170,112],t:-90,a:[20,-40],l:{to:[186,188],b:-1},l2:{to:[154,188],b:-1}},{h:[170,164],t:-90,a:[110,60],l:{to:[124,208],b:-1},l2:{to:[214,FL],b:-1}},{h:[170,112],t:-90,a:[20,-40],l:{to:[154,188],b:-1},l2:{to:[186,188],b:-1}}],period:2.4},'Switch legs in the air');
put('Medicine Ball Chest Pass|Chest Push (single response)|Chest Push (multiple response)',G(M(stand({h:[166,132],t:-84,a:{to:[186,92],b:1},l:{to:[176,FL],b:-1}}),stand({t:-82,a:{to:[232,80],b:1},l:{to:[176,FL],b:-1}}),{period:1.6}),'ball'),'Explode out, then reset');
put('Overhead Slam|One-Arm Medicine Ball Slam',G(M(stand({h:[170,124],a:[-80,-86],l:{to:[172,FL],b:-1}}),stand({h:[142,160],t:-30,a:[86,84],l:{to:[174,FL],b:-1}}),{period:2}),'ball'),'Slam with the whole body');
put('Standing Two-Arm Overhead Throw|Catch and Overhead Throw',G(M(stand({t:-100,a:[-120,-170]}),stand({t:-78,a:[-40,-30]}),{period:2}),'ball'));
put('Backward Medicine Ball Throw|Medicine Ball Scoop Throw',G(M(stand({h:[142,160],t:-44,a:[82,80],l:{to:[174,FL],b:-1}}),stand({t:-100,a:[-92,-112],l:{to:[174,FL],b:-1}}),{period:2.4}),'ball'));
put('Battling Ropes',F(c=>{const d=sq(c)*20;return{h:[152,148],t:-70,a:{to:[206,122+d],b:1},a2:{to:[206,122-d],b:1},l:{to:[182,FL],b:-1}}},{period:.8,gear:[['cable',330,214]]}));
put('Shadow Boxing',turns(G(M(stand({t:-84,a:{to:[194,80],b:1},l:{to:[190,FL],b:-1},l2:{to:[148,FL],b:-1}}),stand({t:-82,a:{to:[232,74],b:1},l:{to:[190,FL],b:-1},l2:{to:[148,FL],b:-1}})),'none'),1.2));

/* ---------- stretches and rolling ---------- */
put('Standing Toe Touches|Standing Hamstring and Calf Stretch',hold(stand({h:[160,130],t:64,a:[88,90],l:{to:[176,FL],b:-1}})),'Hold, and fold from the hips');
put('Seated Floor Hamstring Stretch|Seated Hamstring|Hamstring Stretch|The Straddle|Seated Hamstring and Calf Stretch',hold({h:[140,208],t:-42,a:[20,14],l:[0,0],foot:-80}),'Hold, back long');
put('Seated Calf Stretch',hold({h:[140,208],t:-60,a:{to:[228,196],b:1},l:[0,0],foot:-100}),'Draw the toes back and hold');
put('Kneeling Hip Flexor|Intermediate Hip Flexor and Quad Stretch|Standing Hip Flexors|Runner\'s Stretch',hold({h:[168,170],t:-88,a:[80,60],l:{to:[218,FL],b:-1},l2:[118,182]}),'Press the hips forward and hold');
put('Quad Stretch|Standing Elevated Quad Stretch',hold(stand({a:{to:[152,128],b:1},a2:[0,-14],l:[98,262],l2:{to:[172,FL],b:-1}})),'Heel toward the seat, knees together');
put('Lying Prone Quadriceps',hold({h:[180,208],t:184,a:{to:[194,176],b:-1},a2:[180,180],l:[0,-132],l2:[0,0]}),'Draw the heel toward the seat');
put("Child's Pose",hold({h:[140,190],t:14,a:[6,0],l:[34,180],foot:150}),'Sit back and reach long');
put('Cat Stretch',M({h:[150,166],t:-4,a:[92,90],l:[90,180],foot:150},{h:[150,160],t:-14,a:[100,96],l:[84,180],foot:150},{period:4}),'Round, then relax the back');
put('One Knee To Chest|Lying Glute',hold({h:[190,206],t:180,a:{to:[182,182],b:1},l:[-118,20],l2:[0,0]}),'Hold one side, then switch');
put('Hug Knees To Chest|Lower Back Curl',hold({h:[190,206],t:184,a:{to:[180,184],b:1},l:[-126,14]}),'Hug in and breathe');
put('Lying Hamstring|90/90 Hamstring|Leg-Up Hamstring Stretch',hold({h:[190,206],t:180,a:{to:[196,164],b:1},l:[-74,-78],l2:[0,0]}),'Keep the raised leg as straight as is comfortable');
put('Front Leg Raises',G({keys:[stand({a:{to:[214,100],b:1},l:[90,90],l2:{to:[170,FL],b:-1}}),stand({a:{to:[214,100],b:1},l:[24,24],l2:{to:[170,FL],b:-1}})],period:2.6},'none',0,[line(222,80,222,221)]),'Controlled swings, standing tall');
put('Calf Stretch Hands Against Wall|Calf Stretch Elbows Against Wall|Standing Gastrocnemius Calf Stretch|Standing Soleus And Achilles Stretch',hold({h:[170,132],t:-64,a:{to:[252,94],b:1},l:{to:[186,FL],b:-1},l2:{to:[112,FL],b:-1}},{gear:[line(258,30,258,221)]}),'Back heel down, lean in');
put('Overhead Triceps|Triceps Stretch|Tricep Side Stretch',hold(stand({a:[-84,104],a2:[-60,200]})),'Elbow up, hand down the back');
put('Behind Head Chest Stretch|Elbows Back',hold(stand({a:[-20,200]})),'Elbows wide and back');
const circ=(r,note,period)=>[F(c=>{const d=r*sq(c),e=r*Math.cos(2*Math.PI*c);return{h:[180,126],a:[d*.6+4,e*.6+2],l:[93,90]}},{view:'f',period}),note];
put('Arm Circles',...circ(26,'Arms out, small circles',1.6));
const fr_=(o)=>({h:[180,126],a:[94,92],l:[93,90],...o});
/* Foam rolling: the body glides over the roller. */
const smr=(pose,at,note)=>[{keys:[pose,{...pose,h:[pose.h[0]+22,pose.h[1]],...(pose.a&&pose.a.to?{a:{to:[pose.a.to[0]+22,pose.a.to[1]],b:pose.a.b}}:{})}],period:3.4,gear:[dot(at,210,11)]},note];
put('Hamstring-SMR',...smr({h:[124,188],t:-100,a:{to:[96,216],b:-1},l:[6,6]},160,'Roll slowly from hip to knee'));
put('Calves-SMR|Peroneals-SMR',...smr({h:[110,188],t:-102,a:{to:[82,216],b:-1},l:[6,6]},176,'Roll slowly along the lower leg'));
put('Quadriceps-SMR',...smr({h:[158,190],t:-8,a:[90,0],l:[176,176],foot:110},132,'Roll slowly along the thigh'));
put('Piriformis-SMR',...smr({h:[140,190],t:-104,a:{to:[108,216],b:-1},l:{to:[204,FL],b:-1}},140,'Sit on the roller and shift side to side'));
put('Lower Back-SMR|Rhomboids-SMR',...smr({h:[176,190],t:196,a:{rel:[-10,-22],b:-1},l:{to:[220,FL],b:-1}},132,'Roll slowly along the back'));
if(window.EXERCISES)Figures.link(window.EXERCISES);
})();
