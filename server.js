/* Pirate Intelligence. This file is run unchanged by StarHermit's Jint authority
   and the engine's local practice worker. All mutations are validated here. */
var TASKS = ['helm','lookout','guns','repair','cook','forage','rest'];
var PLACES = [
 {id:'saltwick',name:'Saltwick',kind:'port',x:-22,z:8,tag:'A respectable den of thieves',buy:8,sell:15},
 {id:'mossjaw',name:'Mossjaw Cay',kind:'island',x:12,z:17,tag:'Timber, treasure & terrible mosquitoes',jobs:['timber','treasure','forage','herbs']},
 {id:'gallows',name:'Gallows Reach',kind:'port',x:25,z:-19,tag:'Rum dear. Manners optional.',buy:13,sell:23},
 {id:'rattle',name:'Rattlebone Isle',kind:'island',x:-22,z:-23,tag:'Something shiny under something dead',jobs:['timber','treasure','ruins']},
 {id:'wreck',name:'The Crooked Wreck',kind:'wreck',x:32,z:23,tag:'Salvage for the morally flexible',jobs:['salvage']},
 {id:'brasshaven',name:'Brasshaven',kind:'port',x:-44,z:36,tag:'Canvas, foundries and ambitious invoices',buy:14,sell:10},
 {id:'winterwake',name:'Winterwake',kind:'port',x:38,z:-45,tag:'Cold water. Warm purses.',buy:24,sell:19},
 {id:'cinder',name:'Cinder Shoal',kind:'island',x:48,z:-2,tag:'Black sand and a sailor’s buried wages',jobs:['treasure','powder','forage']},
 {id:'whisper',name:'Whispering Key',kind:'island',x:-45,z:-38,tag:'A grove that remembers every visitor',jobs:['timber','herbs','ruins']}
];

var GOODS = {
 spice:{name:'Spice',saltwick:[8,6],gallows:[26,23],brasshaven:[14,10],winterwake:[24,19]},
 cloth:{name:'Sailcloth',saltwick:[17,12],gallows:[10,8],brasshaven:[8,6],winterwake:[20,16]},
 medicine:{name:'Medicine',saltwick:[24,18],gallows:[35,29],brasshaven:[30,23],winterwake:[42,36]}
};
var FITTINGS = {
 hull:{name:'Reinforced hull',cost:250,max:3},sails:{name:'Cutlass canvas',cost:140,max:3},
 guns:{name:'Brass gun sights',cost:180,max:3},hold:{name:'Cargo racks',cost:120,max:3},
 berths:{name:'Decent hammocks',cost:100,max:3},pump:{name:'Bilge pump',cost:150,max:3}
};
var HULLS = {
 brig:{name:'Brig',hull:100,hold:50,speed:1,turn:1,guns:2,power:1,price:0,note:'Balanced hull with two gun posts.'},
 runner:{name:'Runner',hull:80,hold:40,speed:1.25,turn:1.2,guns:1,power:.85,price:225,note:'Fast and nimble, with one gun post and less cargo space.'},
 gunship:{name:'Gunship',hull:135,hold:65,speed:.82,turn:.75,guns:3,power:1.18,price:325,note:'Reinforced hull and three gun posts, with slower handling.'}
};
var FACTIONS = {
 saltwick:{name:'Saltwick Factors',good:'cloth',count:10,title:'Canvas for the Factors',reward:185},
 gallows:{name:'Gallows Apothecaries',good:'medicine',count:5,title:'A Physic for the Reach',reward:230},
 brasshaven:{name:'Brasshaven Foundry',good:'spice',count:10,title:'Spice for the Furnace',reward:200}
};
var VOYAGE_STAGES=[
 'Deliver 5 spice to Gallows Reach.',
 'Defeat the Condemned Cargo ambusher south of Gallows Reach.',
 'Send a salvage party to the Crooked Wreck and bring it home.'
];
var BOOK = {
 condemned:{id:'condemned',title:'The Condemned Cargo',desc:VOYAGE_STAGES[0],reward:430},
 courier:{id:'courier',title:'A Very Discreet Delivery',desc:'Deliver 5 spice to Gallows Reach.',reward:180},
 timber:{id:'timber',title:'Wood You Kindly',desc:'Gather a stock of 50 timber.',reward:110},
 hunter:{id:'hunter',title:'Red Sky, Red Wake',desc:'Sink one hostile ship.',reward:220},
 treasure:{id:'treasure',title:'Dead Men’s Loose Change',desc:'Return from a treasure expedition.',reward:160},
 survey:{id:'survey',title:'Ink on the Chart',desc:'Visit every destination on the expanded chart.',reward:260},
 relief:{id:'relief',title:'The Apothecary’s Problem',desc:'Deliver 5 medicine to Gallows Reach.',reward:240},
 cloth:{id:'cloth',title:'Not a Stitch to Spare',desc:'Deliver 10 sailcloth to Saltwick.',reward:190},
 veteran:{id:'veteran',title:'A Reputation for Trouble',desc:'Defeat three raiders after accepting.',reward:420},
 daily:{id:'daily',title:'A Fresh Barrel of Trouble',desc:'Port job: bring 5 spice to the other port. One job per sea day.',reward:100}
};
Object.keys(FACTIONS).forEach(function(port){
 var f=FACTIONS[port],id='faction-'+port;
 BOOK[id]={id:id,title:f.title,desc:'Deliver '+f.count+' '+GOODS[f.good].name.toLowerCase()+' to '+place(port).name+'.',reward:f.reward,port:port};
});
function migrate(w){
 if(!w.markets)w.markets={saltwick:{spice:60,cloth:25,medicine:30},gallows:{spice:25,cloth:60,medicine:15}};
 PLACES.filter(function(p){return p.kind==='port';}).forEach(function(p){if(!w.markets[p.id])w.markets[p.id]={spice:40,cloth:40,medicine:25};});
 if(!w.raiders.some(function(e){return e.id==='lantern';})){w.raiders.push({id:'lantern',name:'The Taxman’s Lantern',npc:true,x:-32,z:26,homeX:-32,homeZ:26,hull:120,maxHull:120,heading:1,lastShot:w.time,respawn:0},{id:'frostbite',name:'The Frostbite',npc:true,x:34,z:-35,homeX:34,homeZ:-35,hull:150,maxHull:150,heading:2,lastShot:w.time,respawn:0});}
 if(w.marketWatch===undefined)w.marketWatch=Math.floor(w.time/60);
 migrateCombat(w);
 Object.keys(w.ships).forEach(function(id){var s=w.ships[id];
  s.clock=w.time;if(!s.upgrades)s.upgrades={hull:0,sails:0,guns:0,hold:0,berths:0,pump:0};
  if(!s.goods)s.goods={cloth:0,medicine:0};
  if(!s.standing)s.standing={repairAt:75,restAt:70,avoidStorm:false,autoFire:true};
  if(!s.visited)s.visited=[];if(!s.badges)s.badges=[];if(!s.requests)s.requests=[];
  if(!s.reputation)s.reputation=0;if(!s.fire)s.fire=0;if(!s.leak)s.leak=0;
  if(!s.stats)s.stats={trades:0,expeditions:0,rescues:0};if(!s.stats.captures)s.stats.captures=0;if(!s.controlMode)s.controlMode='course';if(!s.rigDamage)s.rigDamage=0;
  if(!s.lastBrain)s.lastBrain={};if(!s.missionsDone)s.missionsDone=[];
  if(!s.dailyDone)s.dailyDone=[];
  if(!s.hullType)s.hullType='brig';
  if(!s.prizes)s.prizes=[];
  if(!s.factionRegard)s.factionRegard={};
  if(!s.trophies)s.trophies=[];
  if(!s.mealUntil)s.mealUntil=0;
  s.crew.forEach(function(c){if(!c.contextPreferences)c.contextPreferences={};if(!c.injury)c.injury=0;if(!c.preferred)c.preferred='auto';if(!c.orderRevision)c.orderRevision=0;if(c.trust===undefined)c.trust=50;if(!c.bonds)c.bonds={};if(!c.stories)c.stories=[];if(!c.reason)c.reason='Following the standing directive.';});
 });
}
function holdSize(s){return HULLS[s.hullType].hold+(s.upgrades.hold||0)*15;}
function usedHold(s){return s.cargo+s.goods.cloth+s.goods.medicine;}
function portPrice(w,p,good){var base=GOODS[good][p.id],stock=w.markets[p.id][good];var shift=Math.floor(marketTime(w)/240)>0?(stock<15?3:stock>65?-2:0):0;return {buy:Math.max(2,base[0]+shift),sell:Math.max(1,Math.min(base[0]-3,base[1]+shift))};}
function stationCount(s,task,except){return s.crew.filter(function(c){return c.id!==except&&!c.away&&c.task===task;}).length;}
function crewEffect(c){return (1-c.fatigue/250)*(1-c.injury/200)*(.9+c.trust/500);}
function taskEffect(s,task){var party=s.crew.filter(function(c){return !c.away&&c.task===task;});if(!party.length)return 0;var base=party.reduce(function(sum,c){return sum+crewEffect(c);},0)/party.length;return base*(party.length>1&&(party[0].bonds[party[1].id]||50)>=65?1.05:1);}
function capacity(s,task){return {helm:1,cook:1,lookout:2,guns:HULLS[s.hullType].guns,repair:2,forage:2,rest:6}[task]||0;}
function available(w,s,c){var tasks=emergency(w,s)?TASKS:c.ordinary;return tasks.filter(function(t){return t===c.task||stationCount(s,t,c.id)<capacity(s,t);});}
function contextKey(w,s){return s.directive+':'+(emergency(w,s)?'danger':'calm');}
function learn(w,s,c,task,amount){var key=contextKey(w,s);if(!c.contextPreferences[key])c.contextPreferences[key]={};c.contextPreferences[key][task]=clamp((c.contextPreferences[key][task]||0)+amount,-3,6);}
function reason(w,s,c,task){
 if(w.time<c.manualUntil)return 'Direct order takes priority until the next watch ('+Math.ceil(c.manualUntil-w.time)+'s).';
 if(c.injury>20&&task==='rest')return 'Recovering from an expedition injury.';
 if(task==='repair'&&(s.fire>0||s.leak>0))return s.fire>0?'Fighting the deck fire.':'Pumping and patching the bilge.';
 if(task==='rest'&&c.fatigue>=s.standing.restAt)return 'Fatigue has reached the captain’s rest threshold.';
 if(task==='helm'&&(s.destination||s.controlMode==='manual'))return 'The ship needs one sailor on the helm.';
 if(task==='repair'&&s.hull/s.maxHull*100<s.standing.repairAt)return 'Hull below the captain’s repair threshold.';
 if(task==='guns'&&emergency(w,s))return 'A hostile is close. Keeping the guns ready.';
 if(task==='cook'&&s.food<65)return 'Provisions are running down.';
 if(c.preferred===task)return 'Following a preferred duty from the orders book.';
 return 'Following '+s.directive+'; balancing learned habits with free stations.';
}
function coordinate(w,s){
 // Explicit captain orders and fresh model proposals reserve their stations first.
 var held=s.crew.filter(function(c){return !c.away&&(w.time<c.manualUntil||w.time-(s.lastBrain[c.id]===undefined?-999:s.lastBrain[c.id])<=18);});
 var counts={};held.forEach(function(c){counts[c.task]=(counts[c.task]||0)+1;c.reason=reason(w,s,c,c.task);});
 s.crew.forEach(function(c){if(c.away||held.indexOf(c)>=0)return;var t=choose(w,s,c,counts);c.brain='instinct';c.reason=reason(w,s,c,t);counts[t]=(counts[t]||0)+1;if(c.task!==t){c.task=t;log(s,w.time,c.name.split(' ')[0],crewSays(c,t));}});
 var needs=[];
 if((s.destination||s.controlMode==='manual')&&!stationCount(s,'helm',''))needs.push({task:'helm',text:'We need a helmsman before the ship can make way.'});
 if((s.fire>0||s.leak>0||s.hull<s.maxHull*.65)&&!stationCount(s,'repair',''))needs.push({task:'repair',text:s.fire>0?'Fire on deck: send someone to damage control.':s.leak>0?'Bilge rising: send someone to repairs.':'Hull needs a carpenter.'});
 if(s.food<35&&!stationCount(s,'cook',''))needs.push({task:'cook',text:'Galley unattended while provisions run low.'});
 if(!harbourSafe(s)&&w.raiders.some(function(e){return e.hull>0&&distance(s,e)<17;})&&!stationCount(s,'guns',''))needs.push({task:'guns',text:'No gun crew ready. Review the nearest threat.'});
 s.requests=needs.map(function(n){var candidate=s.crew.filter(function(c){return !c.away&&c.ordinary.indexOf(n.task)>=0;}).sort(function(a,b){return a.fatigue-b.fatigue;})[0];return {task:n.task,text:n.text,crewId:candidate?candidate.id:'',from:n.task==='repair'?'Peg':n.task==='cook'?'Tallow':n.task==='helm'?'Pip':'Fuse'};});
 s.crew.forEach(function(c){c.allowedTasks=available(w,s,c);});
}
function badge(s,time,id,text){if(s.badges.indexOf(id)>=0)return;s.badges.push(id);s.reputation+=10;log(s,time,'Captain’s log',text,'reward');}
function progress(w,s){
 if(s.visited.length>=PLACES.length)badge(s,w.time,'chart','Every corner of the chart has a story now.');
 if(s.stats.trades>0)badge(s,w.time,'trader','First honest profit. Approximately honest.');
 if(s.kills>0)badge(s,w.time,'raider','First enemy sunk. Your reputation has arrived.');
 if(s.stats.expeditions>=3)badge(s,w.time,'shore','Three expeditions returned with stories and all their boots.');
 if(s.gold>=1000)badge(s,w.time,'fortune','A thousand gold in the strongbox. Try not to tell everyone.');
}
// Fish shoals drift slowly around fixed grounds. Foragers fishing over one land
// three times the catch. Everyone sees the same shoals: the client draws them
// from the view.
var SHOAL_GROUNDS=[{x:4,z:9},{x:-31,z:-6},{x:40,z:13},{x:-12,z:-33},{x:18,z:-31},{x:-36,z:22},{x:30,z:-8}];
function shoals(time){return SHOAL_GROUNDS.map(function(g,i){var a=time/70+i*1.7;return {x:Math.round((g.x+Math.sin(a)*3.5)*100)/100,z:Math.round((g.z+Math.cos(a*.8)*3)*100)/100,r:3};});}
function nearShoal(w,s){var list=shoals(w.time);for(var i=0;i<list.length;i++)if(distance(s,list[i])<list[i].r+4)return true;return false;}
var JOBS={
 timber:{label:'Chop timber',title:'The old grove',text:'Easy driftwood lies on the beach. An old grove inland promises more, but the ground is treacherous.',safe:'Take the driftwood · guaranteed timber',risk:'Enter the grove · extra timber, possible injury',skill:'Carpenter'},
 treasure:{label:'Seek treasure',title:'A chest below the tide',text:'A marked chest is wedged in a flooded cave. Loose coins glint safely on the ledge.',safe:'Take the loose coins · no injury risk',risk:'Dive for the chest · richer reward, possible injury',skill:'Navigator'},
 salvage:{label:'Salvage wreck',title:'The wreck’s powder room',text:'A sealed locker rattles below a damaged beam. Deck salvage is within easy reach.',safe:'Strip the deck · guaranteed supplies',risk:'Open the locker · extra shot, possible injury',skill:'Gunner'},
 forage:{label:'Hunt & gather',title:'Boar country',text:'Fruit hangs heavy on the shore trees. Fresh boar tracks lead into the scrub.',safe:'Pick fruit and crabs · guaranteed provisions',risk:'Hunt the boar · a feast for the crew, possible injury',skill:'First mate'},
 herbs:{label:'Gather herbs',title:'The healer’s garden',text:'Common herbs grow by the stream. Rarer ones cling to a cliff above the falls.',safe:'Cut the stream herbs · a little medicine',risk:'Climb for the rare ones · a full crate, possible fall',skill:'Cook'},
 powder:{label:'Dig saltpetre',title:'The smoking vent',text:'Crusted saltpetre rings a cooled lava pool. The thick seams sit right beside a vent that still hisses.',safe:'Scrape the crust · enough for some shot',risk:'Mine beside the vent · plenty of powder, possible burns',skill:'Gunner'},
 ruins:{label:'Explore ruins',title:'The drowned temple',text:'Old stones lean over a dark stair. Offerings lie on the steps; something gleams further down.',safe:'Sketch the carvings · renown and spirit',risk:'Descend the stair · relics and gold, possible injury',skill:'Navigator'}
};
function encounter(a){var j=JOBS[a.job]||JOBS.salvage;return {title:j.title,text:j.text,safe:j.safe,risk:j.risk,skill:j.skill};}
function expeditionChance(s,ids,job){var party=s.crew.filter(function(c){return ids.indexOf(c.id)>=0;}),skill=encounter({job:job}).skill,trained=party.some(function(c){return c.role===skill;}),bond=((party[0].bonds[party[1].id]||50)+(party[1].bonds[party[0].id]||50))/2;return clamp((trained?.88:.62)+(bond>=65?.05:0)-(party.some(function(c){return c.fatigue>75;})?.15:0)-(party.some(function(c){return c.injury>20;})?.10:0),.2,.95);}
function bondParty(s,party,amount,text){party.forEach(function(c){party.forEach(function(other){if(c.id!==other.id)c.bonds[other.id]=clamp((c.bonds[other.id]||50)+amount,0,100);});c.stories.push(text);if(c.stories.length>5)c.stories.shift();});}
function finishAway(w,s,random){
 var a=s.away,party=s.crew.filter(function(c){return a.crewIds.indexOf(c.id)>=0;}),trained=party.some(function(c){return c.role===encounter(a).skill;}),risk=a.choice==='risk',success=!risk||random<(a.successChance===undefined?(trained?.88:.62):a.successChance);
 s.away=null;party.forEach(function(c){c.away=false;c.fatigue=clamp(c.fatigue+8,0,100);cxp(c,18);});
 if(a.job==='salvage'&&a.place==='wreck'&&s.mission?.id==='condemned'&&s.mission.stage===2)s.mission.salvaged=true;
 if(a.job==='timber'){var wood=25+(risk&&success?20:0);s.timber+=wood;log(s,w.time,'Peg',wood+' timber aboard. '+(risk?'That grove had opinions.':'Driftwood never argues.'),'reward');}
 else if(a.job==='treasure'){var gold=risk?(success?200:35):75;s.gold+=gold;s.completed.push('treasure');log(s,w.time,'Brisk',gold+' gold recovered. '+(risk?'The cave kept its dignity.':'A dry pair of boots is its own treasure.'),'reward');}
 else if(a.job==='forage'){var food=risk&&success?55:30;s.food=Math.min(100,s.food+food);s.morale=clamp(s.morale+(risk&&success?8:3),0,100);log(s,w.time,'Tallow',risk&&success?'Roast boar tonight. Nobody ask how Brisk caught it.':'Fruit, crabs and one very offended parrot. Provisions up.','reward');}
 else if(a.job==='herbs'){var want=risk&&success?7:3,room=Math.max(0,holdSize(s)-usedHold(s)),got=Math.min(want,room);s.goods.medicine+=got;if(got<want)s.gold+=(want-got)*8;s.crew.forEach(function(c){c.injury=Math.max(0,c.injury-(risk&&success?15:6));});log(s,w.time,'Tallow',got+' crates of medicine from the herbs'+(got<want?', and the rest brewed and sold on the spot':'')+'. Bruises are already improving.','reward');}
 else if(a.job==='powder'){s.ammo+=risk&&success?30:14;log(s,w.time,'Fuse',(risk&&success?30:14)+' rounds of shot packed with fresh powder. My eyebrows will grow back.','reward');}
 else if(a.job==='ruins'){var renown=risk&&success?15:6,coin=risk?(success?90:0):20;s.reputation+=renown;s.gold+=coin;s.morale=clamp(s.morale+6,0,100);xp(s,risk&&success?40:15);log(s,w.time,'Pip','The temple carvings are on the chart now'+(coin?'. '+coin+' gold in old coins, too.':'.'),'reward');}
 else{s.ammo+=12+(risk&&success?14:0);s.timber+=10+(risk&&success?8:0);log(s,w.time,'Pip','Salvage aboard: shot, timber and a suspicious smell.','reward');}
 if(risk&&!success){var hurt=party[0];hurt.injury=clamp(hurt.injury+35,0,100);hurt.fatigue=clamp(hurt.fatigue+20,0,100);log(s,w.time,hurt.name.split(' ')[0],'Back aboard with a sprain. Rest or a port doctor will help.','danger');}
 bondParty(s,party,success?5:-2,(success?'Returned together from ':'Kept one another afloat at ')+(place(a.place)||{name:'the shore'}).name+'.');party.forEach(function(c){c.trust=clamp(c.trust+(success?1:0),0,100);});s.stats.expeditions++;s.reputation+=risk&&success?8:3;xp(s,35);
}

function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function distance(a,b){var x=a.x-b.x,z=a.z-b.z;return Math.sqrt(x*x+z*z);}
function place(id){for(var i=0;i<PLACES.length;i++)if(PLACES[i].id===id)return PLACES[i];return null;}
function crew(){return [
 {id:'morrow',name:'Mara Morrow',role:'Captain',rank:0,color:'#b25952',trait:'A soft heart. A very sharp cutlass.',ordinary:['helm','lookout','rest'],task:'helm'},
 {id:'brisk',name:'Barnaby Brisk',role:'First mate',rank:1,color:'#dda854',trait:'Runs a tight ship. Keeps a loose tooth.',ordinary:['helm','lookout','repair','rest'],task:'lookout'},
 {id:'fuse',name:'Little Fuse',role:'Gunner',rank:2,color:'#7d88a2',trait:'Small, cheerful, technically on fire.',ordinary:['guns','lookout','rest'],task:'guns'},
 {id:'peg',name:'Peg Coppernail',role:'Carpenter',rank:2,color:'#77a891',trait:'Will fix anything except your attitude.',ordinary:['repair','forage','rest'],task:'repair'},
 {id:'tallow',name:'Auntie Tallow',role:'Cook',rank:2,color:'#c57c9b',trait:'Her soup has a body count.',ordinary:['cook','forage','rest'],task:'cook'},
 {id:'pip',name:'Pip Gulliver',role:'Navigator',rank:2,color:'#8aadaf',trait:'Afraid of the sea. Excellent at maps.',ordinary:['helm','lookout','forage','rest'],task:'lookout'}
 ].map(function(c){c.level=1;c.xp=0;c.fatigue=8;c.preferences={};c.memories=[];c.manualUntil=0;c.away=false;c.brain='instinct';return c;});}
function newShip(id,name,index){return {id:id,name:index===0?'The Mild Inconvenience':String(name||'Captain').slice(0,24)+"’s Bad Idea",ownerName:name,x:-8+index*4,z:1+index*5,heading:0,hull:100,maxHull:100,morale:87,food:75,timber:30,ammo:32,gold:340,cargo:5,level:1,xp:0,crew:crew(),directive:'prosper',destination:null,anchored:true,away:null,mission:null,completed:[],missionsDone:[],kills:0,lastShot:-999,lastBrain:{},delegate:'',log:[{at:0,name:'Mara',text:'A ship, six questionable souls, and absolutely no refunds.',kind:'crew'}]};}
function log(s,t,name,text,kind,crewId){
 var seq=(s.log[s.log.length-1]?.seq||0)+1;
 var entry={at:Math.round(t),name:name,text:String(text).slice(0,180),kind:kind||'crew',seq:seq};
 if(crewId)entry.crewId=crewId;
 s.log.push(entry);if(s.log.length>35)s.log.shift();
}
function dialogueText(value){
 if(typeof value!=='string'||value.length>110||/[\x00-\x1f\x7f<>|]/.test(value))return '';
 var line=value.trim();
 return line.length>=10&&/[a-z]/i.test(line)?line:'';
}
function crewDialogue(s,w,c,line){
 c.lastDialogue=w.time;
 log(s,w.time,c.name.split(' ')[0],line,'dialogue',c.id);
}
const WATCH_BANTER=[
 [['brisk','Captain, what counts as a quiet watch?'],['morrow','I can hear the sea over the crew.']],
 [['tallow','Pip, taste this before I name it.'],['pip','Could you name it from over there?']],
 [['fuse','Peg, I made a new hole for ventilation.'],['peg','And I made you a patch called no.']],
 [['pip','Brisk, do we have a map of the galley?'],['brisk','Just follow the smoke.']],
 [['morrow','Tallow, what are we having for supper?'],['tallow','Second thoughts, Captain.']],
 [['peg','Pip, your chart has a stain on it.'],['pip','I was hoping that was an island.']],
 [['brisk','Fuse, why is your pocket ticking?'],['fuse','That is where I keep my patience.']],
 [['tallow','Peg, can you fix my soup pot?'],['peg','Depends what bent it.']]
];
function banterQuiet(w,s,danger){
 return !s.away&&!s.boarding&&!s.fire&&!s.leak&&s.food>=35&&s.hull>=s.maxHull*s.standing.repairAt/100
  &&(s.anchored||w.weather==='Fair winds'&&s.controlMode!=='manual')
  &&!s.destination?.startsWith('ship:')&&w.time-(s.lastShot??-999)>=18
  &&!danger&&!w.raiders.some(function(r){return r.aim?.target===s.id||r.lastTarget===s.id&&w.time-r.lastShot<18;});
}
function banterSpeaker(s,id,time){
 var c=crewById(s,id);
 return c&&!c.away&&time>=c.manualUntil?c:null;
}
function banterTick(w,s){
 var watch=s.watchBanter||(s.watchBanter={nextAt:w.time+24,cursor:0,reply:null});
 if(!banterQuiet(w,s,emergency(w,s))){
  if(watch.reply){watch.reply=null;watch.nextAt=w.time+20;}
  return;
 }
 if(watch.reply){
  var reply=watch.reply,speaker=banterSpeaker(s,reply.crewId,w.time);
  if(!speaker||speaker.orderRevision!==reply.revision){watch.reply=null;return;}
  if(w.time>=reply.at){
   log(s,w.time,speaker.name.split(' ')[0],reply.generated||reply.fallback,'banter',speaker.id);
   watch.reply=null;
  }
  return;
 }
 if(w.time<watch.nextAt)return;
 for(var n=0;n<WATCH_BANTER.length;n++){
  var index=(watch.cursor+n)%WATCH_BANTER.length,pair=WATCH_BANTER[index];
  var first=banterSpeaker(s,pair[0][0],w.time),second=banterSpeaker(s,pair[1][0],w.time);
  if(!first||!second)continue;
  log(s,w.time,first.name.split(' ')[0],pair[0][1],'banter',first.id);
  watch.reply={id:s.log[s.log.length-1].seq,at:w.time+9,crewId:second.id,revision:second.orderRevision,fallback:pair[1][1]};
  watch.cursor=(index+1)%WATCH_BANTER.length;
  watch.nextAt=w.time+65;
  return;
 }
 watch.nextAt=w.time+8;
}
function xp(s,n){s.xp+=n;while(s.xp>=s.level*100){s.xp-=s.level*100;s.level++;s.maxHull+=10;s.hull=Math.min(s.maxHull,s.hull+15);log(s,s.clock||0,'Shipwright','Ship level '+s.level+'! More hull. More swagger.','reward');}}
function cxp(c,n){c.xp+=n;while(c.xp>=c.level*35){c.xp-=c.level*35;c.level++;}}
function harbourSafe(s){return !!(s.anchored&&near(s,'port'));}
function emergency(w,s){var enemy=false;for(var i=0;i<w.raiders.length;i++){var r=w.raiders[i],d=distance(s,r);if(!harbourSafe(s)&&r.hull>0&&(d<8||d<15&&r.ai&&r.ai!=='patrol'))enemy=true;}var attacked=!harbourSafe(s)&&Object.keys(w.ships).some(function(id){var other=w.ships[id];return id!==s.id&&other.lastTarget===s.id&&w.time-other.lastShot<18&&distance(s,other)<17;});return s.hull<s.maxHull*.45||s.food<12||s.fire>15||s.leak>15||enemy||attacked;}
function canTask(w,s,c,task,issuer,override){if(TASKS.indexOf(task)<0||c.away)return false;if(c.ordinary.indexOf(task)>=0)return true;return (issuer==='morrow'||issuer==='brisk')&&!!override&&emergency(w,s);}
function crewSays(c,task){var lines={morrow:{helm:'My ship. My course. Brisk, try to look reassured.',rest:'The captain is thinking. With her eyes closed.'},brisk:{repair:'One patch now saves a very embarrassing swim.',lookout:'One eye on the horizon. The other on this lot.'},fuse:{guns:'A tiny fuse. A very big argument.',rest:'Wake me if anything explodes. Or before.'},peg:{repair:'I can fix this. Your manners remain beyond me.',forage:'Wood first. Conversation absolutely last.'},tallow:{cook:'Soup is ready. I decline to name the ingredients.',rest:'Stir the pot while I put my feet up.'},pip:{helm:'I know this route. I am still allowed to be nervous.',lookout:'I see land! Preferably the kind that stays still.'}};return lines[c.id]&&lines[c.id][task]||speak(task);}
function speak(task){return {helm:'Aye! Pointy end toward the profit.',lookout:'Eyes up, you magnificent scoundrels!',guns:'Permission to make a bloody great noise?',repair:'This hole was not in the original design.',cook:'Soup’s on! Best not ask what’s in it.',forage:'Back with wood. Or a new curse.',rest:'Wake me for treasure. Or a decent mutiny.'}[task];}
function choose(w,s,c,counts){
 var best='rest',score=-999,habits=c.contextPreferences[contextKey(w,s)]||{};
 for(var i=0;i<c.ordinary.length;i++){
  var t=c.ordinary[i];if(counts&&(counts[t]||0)>=capacity(s,t))continue;
  var v=t==='rest'?(c.fatigue>=s.standing.restAt?12:0)+(c.trust<35?2:0):1;
  if(t==='helm'&&(s.destination||s.controlMode==='manual'))v+=9;
  if(t==='lookout')v+=s.directive==='explore'?5:1;
  if(t==='guns')v+=(s.directive==='hunt'?6:0)+(w.raiders.some(function(e){return e.hull>0&&distance(s,e)<18;})?9:0);
  if(t==='repair')v+=(s.hull<s.maxHull*s.standing.repairAt/100?(s.directive==='survive'?12:9):0)+(s.fire+s.leak>0?20:0);
  if(t==='cook')v+=s.food<65?8:0;
  if(t==='forage')v+=(s.anchored&&s.directive==='prosper'?3:0)+(s.fishing&&s.food<90?3:0);
  if(c.injury>20&&t==='rest')v+=20;
  if(c.preferred===t)v+=3;
  v+=(c.preferences[t]||0)+(habits[t]||0);if(v>score){score=v;best=t;}
 }
 if(emergency(w,s)&&(s.hull<s.maxHull*.4||s.fire>20||s.leak>30)&&c.id!=='morrow'&&s.timber>0&&(!counts||(counts.repair||0)<2))best='repair';
 return best;
}
function windKnots(w){return Math.round(12+3*Math.sin(w.time/90)+(w.weather!=='Fair winds'?8:0));}
function view(w,id){var own=w.ships[id];if(own){own.inHarbour=harbourSafe(own);own.emergency=emergency(w,own);}return {type:'state',schema:1,featureVersion:3,hulls:HULLS,factions:FACTIONS,seaEvent:w.seaEvent||null,wrecks:w.wrecks,oceanKeepsTime:!!w.oceanKeepsTime,crewDialogue:true,banterQuiet:!!own&&banterQuiet(w,own,own.emergency),time:w.time,day:Math.floor(w.time/240)+1,weather:w.weather,wind:Math.sin(w.time/240),windKnots:windKnots(w),places:PLACES,jobs:JOBS,shoals:shoals(w.time),ships:Object.keys(w.ships).map(function(k){var s=w.ships[k];return {id:s.id,name:s.name,ownerName:s.ownerName,x:s.x,z:s.z,hull:s.hull,maxHull:s.maxHull,heading:s.heading,level:s.level,hullType:s.hullType,anchored:s.anchored,fire:s.fire||0,leak:s.leak||0,lastShot:s.lastShot,lastTarget:s.lastTarget||'',vx:s.vx||0,vz:s.vz||0,look:lookOf(s)};}),raiders:w.raiders.filter(function(e){return !e.ambushOwner||e.ambushOwner===id;}),shots:w.shots,fx:w.fx,loot:w.loot,myShip:own||null,goods:GOODS,fittings:FITTINGS,workshop:{kinds:MOD_KINDS,palette:MOD_PALETTE,emblems:MOD_EMBLEMS},contracts:BOOK,markets:w.markets,prices:PLACES.filter(function(p){return p.kind==='port';}).map(function(p){var prices={};Object.keys(GOODS).forEach(function(g){prices[g]=portPrice(w,p,g);});return {id:p.id,goods:prices};})};}
function result(ctx,w){var b=[];for(var i=0;i<ctx.players.length;i++)b.push({to:[ctx.players[i].id],data:view(w,ctx.players[i].id)});var keys=Object.keys(w.ships);for(var j=0;j<keys.length;j++){var s=w.ships[keys[j]];if(s.delegate&&ctx.players.some(function(p){return p.id===s.delegate;}))b.push({to:[s.delegate],data:{type:'brain_context',ownerId:s.id,time:w.time,ship:s,emergency:emergency(w,s),nearbyEnemies:w.raiders.filter(function(r){return r.hull>0&&distance(s,r)<17;}).map(function(r){return {name:r.name,hull:r.hull};})}});}return {ok:true,sessionState:w,broadcast:b};}
function near(s,kind){var best=null,d=999;for(var i=0;i<PLACES.length;i++){var p=PLACES[i],n=distance(s,p);if((!kind||p.kind===kind)&&n<d){d=n;best=p;}}return d<7?best:null;}
function cargoCount(s,good){return good==='spice'?s.cargo:s.goods[good];}
function takeCargo(s,good,count){if(good==='spice')s.cargo-=count;else s.goods[good]-=count;}
function voyageStage(m,stage){m.stage=stage;m.objective=VOYAGE_STAGES[stage];}
function mission(w,s){
 var m=s.mission;if(!m)return;
 var port=near(s,'port'),faction=FACTIONS[BOOK[m.id]?.port];
 if(m.id==='condemned'&&m.stage===0&&s.anchored&&port?.id==='gallows'&&s.cargo>=5){
  s.cargo-=5;voyageStage(m,1);
  m.ambusher='ambush:'+s.id;
  specialRaider(w,m.ambusher,'The Condemned Cargo',25,-32,85,'ambush').ambushOwner=s.id;
  log(s,w.time,'Contract','Delivery paid in bad news: an ambusher waits south of Gallows Reach.','travel');
 }
 var done=
 (m.id==='condemned'&&m.stage===2&&m.salvaged)||
 (faction&&s.anchored&&port?.id===m.destination&&cargoCount(s,faction.good)>=faction.count)||
 (m.id==='timber'&&s.timber>=50)||(m.id==='hunter'&&s.kills>m.start)||(m.id==='veteran'&&s.kills>=m.start+3)||
 (m.id==='courier'&&s.anchored&&port&&port.id==='gallows'&&s.cargo>=5)||
 (m.id==='treasure'&&s.completed.indexOf('treasure')>=0)||(m.id==='survey'&&s.visited.length>=PLACES.length)||
 (m.id==='relief'&&s.anchored&&port&&port.id==='gallows'&&s.goods.medicine>=5)||
 (m.id==='cloth'&&s.anchored&&port&&port.id==='saltwick'&&s.goods.cloth>=10)||
 (m.id==='daily'&&s.anchored&&port&&port.id===m.destination&&s.cargo>=5);
 if(done){if(m.id==='courier'||m.id==='daily')s.cargo-=5;if(m.id==='relief')s.goods.medicine-=5;if(m.id==='cloth')s.goods.cloth-=10;
 if(faction){takeCargo(s,faction.good,faction.count);s.factionRegard[port.id]=(s.factionRegard[port.id]||0)+20;}
 s.gold+=m.reward;xp(s,70);s.reputation+=15;
 if(m.id==='daily'){s.dailyDone.push(m.day);if(s.dailyDone.length>32)s.dailyDone.shift();}else s.missionsDone.push(m.id);
 log(s,w.time,'Contract',m.title+' complete! +'+m.reward+' gold.','reward');s.mission=null;}}
function gale(w){return w.weather!=='Fair winds';}
function boardingRange(w){return gale(w)?4:7;}
function gunneryRange(w){return gale(w)?11:17;}
function boardError(w,s,e){
 if(!e||e.id===s.id||e.hull<=0)return 'No target afloat.';
 if(e.special==='beast')return 'You cannot grapple a sea beast.';
 if(harbourSafe(s)||harbourSafe(e))return 'Harbour guns protect anchored ships. Leave port before boarding.';
 if(distance(s,e)>boardingRange(w))return gale(w)?'The squall breaks the approach. Close within 40 m to grapple.':'Close within 70 m to board.';
 if(e.hull>e.maxHull*.45)return 'Weaken the target to 45% hull before boarding.';
 return null;
}
function releaseBoarders(s,e){
 var b=s.boarding,party=s.crew.filter(function(c){return b.crewIds.indexOf(c.id)>=0;});
 s.boarding=null;
 if(e?.boardedBy===s.id)e.boardedBy='';
 party.forEach(function(c){c.away=false;c.fatigue=clamp(c.fatigue+15,0,100);});
 return party;
}
function finishBoarding(w,s,random){
 var b=s.boarding,e=combatant(w,b.target),party=releaseBoarders(s,e);
 // Additional damage, a retreat into harbour or a squall can end the approach.
 var error=boardError(w,s,e);
 if(error){log(s,w.time,'Brisk','Boarders recalled. '+error,'combat');return;}
 if(random>=b.chance){
  party.forEach(function(c){c.injury=clamp(c.injury+20,0,100);});
  bondParty(s,party,2,'Survived the boarding of '+e.name+'.');
  log(s,w.time,'Brisk','Boarders repelled. Everyone made it back, somewhat bruised.','danger');
  if(!e.npc)log(e,w.time,'Brisk','Our crew repelled the boarders.','combat');
  return;
 }
 var gold=e.npc?200:Math.min(200,Math.floor(e.gold*.25));
 if(e.npc){e.hull=0;e.respawn=w.time+120;resolveSpecial(w,s,e);}
 else{e.gold-=gold;recoverShip(w,e,true);}
 s.gold+=gold;s.timber+=15;s.ammo+=8;s.kills++;s.stats.captures++;s.reputation+=20;xp(s,100);
 bondParty(s,party,8,'Took '+e.name+' together.');
 if(s.prizes.length<6){
  var type=e.hullType||(e.temper==='runner'?'runner':e.temper==='gunner'?'gunship':'brig');
  s.prizes.push({id:++w.fxSeq,name:e.name,type:type,ready:false,price:Math.round(HULLS[type].hull*1.7)});
  log(s,w.time,'Brisk',e.name+' is yours. Take command now or bring the prize to port.','reward');
 }
 log(s,w.time,'Brisk','Prize taken! '+gold+' gold, timber and shot recovered.','reward');
}
function recoverShip(w,s,boarded){
 if(s.boarding){var target=combatant(w,s.boarding.target);if(target?.boardedBy===s.id)target.boardedBy='';}
 s.crew.forEach(function(c){if(c.away)c.injury=clamp(c.injury+10,0,100);c.away=false;});
 s.away=null;s.boarding=null;s.boardedBy='';if(!boarded)s.gold=Math.floor(s.gold*.75);s.hull=s.maxHull*.65;s.fire=0;s.leak=0;s.rigDamage=0;s.x=-24;s.z=8;s.anchored=true;s.destination=null;s.steerThrottle=0;s.steerTurn=0;s.steerUntil=w.time;
 log(s,w.time,'Harbourmaster',boarded?'Boarders took the prize. Your crew salvaged your original hull and towed it home.':'Crew recovered and towed home. Lost 25% gold. Try floating next time.','combat');
}
function selectHull(w,s,type,repair){
 var change=HULLS[type].hull-HULLS[s.hullType].hull;
 s.hullType=type;s.maxHull+=change;
 s.hull=repair?s.maxHull:clamp(s.hull+change,1,s.maxHull);
 var guns=gunCrew(s);
 guns.slice(HULLS[type].guns).forEach(function(c){c.task='rest';c.manualUntil=0;s.lastBrain[c.id]=-999;});
 coordinate(w,s);
}
function shipwright(w,s,m){
 var atPort=harbourSafe(s),type=m.hullType,prize=s.prizes.find(function(p){return p.id===m.prize;});
 if(s.boarding||s.away||s.boardedBy)return 'Bring all hands aboard before changing hulls.';
 if(m.action==='commission'){
  if(!atPort)return 'Commission hulls at a port.';
  if(!own(HULLS,type)||type===s.hullType)return 'Choose a different hull.';
  var price=HULLS[type].price||150;
  if(s.gold<price)return 'Not enough gold to commission that hull.';
  if(usedHold(s)>HULLS[type].hold+s.upgrades.hold*15)return 'Sell cargo before moving into the smaller hold.';
  s.gold-=price;selectHull(w,s,type,true);s.prizes.forEach(function(p){p.inUse=false;});return null;
 }
 if(!prize)return 'No prize by that name is on your register.';
 if(m.action==='sell'){
  if(!atPort)return 'Anchor at port to sell a prize.';
  if(prize.inUse)return 'Change hulls before selling your active prize.';
  s.gold+=prize.price;s.prizes.splice(s.prizes.indexOf(prize),1);return null;
 }
 if(m.action==='take'){
  if(prize.inUse)return 'You are already sailing that prize.';
  if(!atPort&&prize.ready)return 'Return to port to take this prize out again.';
  if(usedHold(s)>HULLS[prize.type].hold+s.upgrades.hold*15)return 'There is too much cargo for this prize.';
  selectHull(w,s,prize.type,atPort);
  if(!atPort)s.hull=Math.min(s.hull,s.maxHull*.65);
  s.prizes.forEach(function(p){p.inUse=p===prize;});
  log(s,w.time,'Shipwright','Sailing aboard the captured '+prize.name+'.','travel');
  return null;
 }
 return 'Unknown shipwright order.';
}
/* ---- Gunnery: cannonballs that fly, land and can be dodged ----
   A broadside launches three balls from one battery (port or starboard). Each
   ball aims where the target is predicted to be when it lands and is resolved
   only when it lands, against wherever every ship actually is by then. Turning
   bow-on, stopping or speeding up therefore dodges. Shots along a ship's length
   rake it. Each battery reloads on its own; gunners stock the shot racks, and
   an empty rack makes the next reload slower. Raiders use the same rules and
   run out their guns before firing, so a quick turn can spoil their aim. */
var BALL_SPEED=12,HULL_HALF=1.25,BEAM_HALF=.55;
var TEMPERS={
 brawler:{range:7,speed:1.55,turn:.55,reload:8,ball:5,ammo:'grape',flee:.25,label:'closes to board you'},
 gunner:{range:12,speed:1.35,turn:.45,reload:9,ball:6,ammo:'round',flee:.3,label:'keeps range and pounds your hull'},
 runner:{range:14,speed:1.95,turn:.6,reload:10,ball:5,ammo:'chain',flee:.5,label:'fast, shy and full of loot'}
};
var RAIDER_TEMPERS={redwake:'brawler',taxman:'gunner',lantern:'runner',frostbite:'gunner'};
/* The model's +x side is port: heading 0 sails south (+z), and a sailor facing
   south has west (-x) on the starboard hand. */
function batterySide(s,t){var dx=t.x-s.x,dz=t.z-s.z;return dx*Math.cos(s.heading)-dz*Math.sin(s.heading)>=0?'port':'starboard';}
function abeam(s,t){return Math.abs(Math.sin(Math.atan2(t.x-s.x,t.z-s.z)-s.heading));}
function velocityOf(o){return {x:o.vx||0,z:o.vz||0};}
function gunCrew(s){return s.crew.filter(function(c){return !c.away&&c.task==='guns';});}
function reloadTime(s,stocked){var g=gunCrew(s).length;return Math.max(3.5,(g>=3?5.5:g===2?6.5:8)*(1-.06*(s.upgrades.guns||0)))+(stocked?0:4);}
function combatant(w,id){if(typeof id!=='string')return null;if(Object.prototype.hasOwnProperty.call(w.ships,id))return w.ships[id];for(var i=0;i<w.raiders.length;i++)if(w.raiders[i].id===id)return w.raiders[i];return null;}
function shootable(w,o){return !!o&&o.hull>0&&!o.dived&&!(o.npc?false:harbourSafe(o));}
function addFx(w,fx){fx.id=++w.fxSeq;fx.at=w.time;w.fx.push(fx);if(w.fx.length>60)w.fx.shift();}
function launch(w,from,side,aim,ammo,ballDamage,spread,rand){
 /* Three balls from the battery's three ports along the hull. */
 var f={x:Math.sin(from.heading),z:Math.cos(from.heading)},r={x:Math.cos(from.heading),z:-Math.sin(from.heading)},sign=side==='port'?1:-1;
 for(var i=-1;i<=1;i++){
  var ox=from.x+f.x*i*.7+r.x*sign*.5,oz=from.z+f.z*i*.7+r.z*sign*.5,a=rand()*Math.PI*2,d=Math.sqrt(rand())*spread;
  var tx=aim.x+f.x*i*.35+Math.cos(a)*d,tz=aim.z+f.z*i*.35+Math.sin(a)*d,dist=Math.sqrt((tx-ox)*(tx-ox)+(tz-oz)*(tz-oz));
  w.shots.push({id:++w.fxSeq,by:from.id,side:side,ammo:ammo,x:ox,z:oz,tx:tx,tz:tz,fired:w.time,lands:w.time+.35+dist/BALL_SPEED,damage:ballDamage});
 }
 addFx(w,{kind:'volley',by:from.id,side:side,x:from.x,z:from.z});
}
function aimPoint(from,target,lead){
 var d=distance(from,target),flight=.35+d/BALL_SPEED,v=velocityOf(target);
 return {x:target.x+v.x*flight*lead,z:target.z+v.z*flight*lead};
}
function fire(w,s,target,ammunition,side){
 var e=target?combatant(w,target):null;ammunition=ammunition||'round';
 if(['round','chain','grape'].indexOf(ammunition)<0)return 'Unknown ammunition.';
 if(side!==undefined&&side!=='port'&&side!=='starboard')return 'Unknown battery.';
 if(target&&(!e||e.id===s.id||e.hull<=0||e.ambushOwner&&e.ambushOwner!==s.id))return 'No target afloat.';
 if(!e&&!side)return 'Choose a target or a battery.';
 if(harbourSafe(s)||(e&&!e.npc&&harbourSafe(e)))return 'Harbour guns protect anchored ships. Leave port before fighting.';
 if(s.boarding)return 'Wait for the boarding party.';
 if(e?.dived)return 'Wait for Old Undertow to surface.';
 if(e&&distance(s,e)>gunneryRange(w))return gale(w)?'The squall cuts gun range to 110 m.':'Out of range. Close to 170 m.';
 if(e&&side&&batterySide(s,e)!==side)return 'The target is off the '+batterySide(s,e)+' side.';
 if(e&&!side)side=batterySide(s,e);
 if(e&&s.controlMode==='manual'&&(abeam(s,e)<.45||batterySide(s,e)!==side))return 'Target outside the '+side+' arc. Turn your flank toward it.';
 if(w.time<s.reload[side])return 'The '+side+' battery is reloading.';
 if(s.ammo<2)return 'Out of shot. Resupply in port.';
 var gunners=gunCrew(s);if(!gunners.length)return 'Put someone on the guns first.';
 var skill=taskEffect(s,'guns')*(s.mealUntil>w.time?1.25:1),stocked=s.racks[side]>0,rand=rng(w.shotSeed=(w.shotSeed||0)+1,s.x*13+s.z*7+w.time);
 if(stocked)s.racks[side]--;
 s.ammo-=2;s.reload[side]=w.time+reloadTime(s,stocked);s.lastShot=w.time;s.lastTarget=e?e.id:'';
 var ballDamage=(5+gunners.length*1.6*skill+s.level*.7+(s.upgrades.guns||0)*1.4)*HULLS[s.hullType].power;
 var aim=e?aimPoint(s,e,.85+.15*Math.min(1,skill)):null;
 if(!aim){var sign=side==='port'?1:-1,reach=Math.min(12,gunneryRange(w));aim={x:s.x+Math.cos(s.heading)*sign*reach,z:s.z-Math.sin(s.heading)*sign*reach};}
 var range=e?distance(s,e):Math.min(12,gunneryRange(w)),spread=(.35+range*.055)*(s.controlMode==='manual'?1:1.3)/Math.max(.6,skill);
 launch(w,s,side,aim,ammunition,ballDamage,spread,rand);
 if(!stocked)log(s,w.time,'Little Fuse','Racks empty on the '+side+' side! Hauling shot up from the hold.','combat');
 return null;
}
function hitTest(t,x,z){
 var dx=x-t.x,dz=z-t.z,along=dx*Math.sin(t.heading)+dz*Math.cos(t.heading),across=dx*Math.cos(t.heading)-dz*Math.sin(t.heading);
 var size=t.special==='beast'?2.5:t.hullType==='runner'?.85:t.hullType==='gunship'?1.18:1;
 return Math.abs(along)<HULL_HALF*size&&Math.abs(across)<BEAM_HALF*size;
}
function landShot(w,shot,random){
 var from=combatant(w,shot.by),victims=w.raiders.concat(Object.keys(w.ships).map(function(k){return w.ships[k];})),hit=null;
 for(var i=0;i<victims.length;i++){var v=victims[i];if(v.id!==shot.by&&(!v.ambushOwner||v.ambushOwner===shot.by)&&shootable(w,v)&&hitTest(v,shot.tx,shot.tz)){hit=v;break;}}
 if(!hit){addFx(w,{kind:'splash',by:shot.by,x:shot.tx,z:shot.tz});return;}
 if(from&&from.npc&&hit.npc){addFx(w,{kind:'splash',by:shot.by,x:shot.tx,z:shot.tz});return;}
 var dirX=shot.tx-shot.x,dirZ=shot.tz-shot.z,len=Math.sqrt(dirX*dirX+dirZ*dirZ)||1,along=Math.abs((dirX*Math.sin(hit.heading)+dirZ*Math.cos(hit.heading))/len);
 var raked=along>.85,damage=shot.damage*(raked?1.7:1);
 if(shot.ammo==='chain'){damage*=.5;hit.rigDamage=Math.min(70,(hit.rigDamage||0)+9);}
 if(shot.ammo==='grape'){damage*=.4;hit.shock=Math.min(60,(hit.shock||0)+7);if(!hit.npc){var hurt=hit.crew.filter(function(c){return !c.away;});if(hurt.length){var hc=hurt[Math.floor(random*hurt.length)%hurt.length];hc.injury=clamp(hc.injury+4,0,100);}}}
 if(shot.ammo==='round'&&!hit.npc&&random<.12)hit.fire=Math.min(100,(hit.fire||0)+8);
 if(!hit.npc)hit.leak=Math.min(100,(hit.leak||0)+1);
 if(raked){if(hit.reload){hit.reload.port=Math.max(hit.reload.port,w.time+3);hit.reload.starboard=Math.max(hit.reload.starboard,w.time+3);}}
 hit.hull=Math.max(0,hit.hull-damage);if(hit.npc&&from&&!from.npc){hit.provokedBy=from.id;hit.provokedAt=w.time;}
 addFx(w,{kind:raked?'rake':'hit',by:shot.by,target:hit.id,x:shot.tx,z:shot.tz,amount:Math.round(damage)});
 if(from&&!from.npc){from.combo=w.time-(from.comboAt||-99)<6?(from.combo||0)+1:1;from.comboAt=w.time;if(raked&&w.time-(from.lastRakeLog||-99)>6){from.lastRakeLog=w.time;log(from,w.time,'Little Fuse','Raked her end to end! Her guns are in a muddle.','combat');}}
 if(!hit.npc&&from&&from.npc&&w.time-(hit.lastHitLog||-99)>5){hit.lastHitLog=w.time;log(hit,w.time,'Little Fuse',['Incoming! They’ve scratched the bloody paint!','Hit below the rail! Pumps, please!','That one went through the galley. Lunch is cancelled.'][Math.floor(random*3)%3],'combat');}
 if(hit.hull<=0)sunk(w,from,hit,random);
}
function sunk(w,by,v,random){
 addFx(w,{kind:'sink',by:by?by.id:'',target:v.id,x:v.x,z:v.z});
 if(v.npc){v.respawn=w.time+100;v.ai='patrol';v.aim=null;if(!v.special)spawnLoot(w,v,random);resolveSpecial(w,by,v);}
 if(by&&!by.npc){
  by.kills++;by.reputation+=12;xp(by,65);
  by.streak=w.time-(by.streakAt||-999)<150?Math.min(4,(by.streak||0)+1):1;by.streakAt=w.time;
  var bounty=Math.round(60*(1+.25*(by.streak-1)));by.gold+=bounty;
  log(by,w.time,'Mara',(by.streak>1?'Bounty streak ×'+by.streak+'! ':'')+v.name+' defeated. +'+bounty+' gold.'+(v.npc&&!v.special?' Her cargo is floating free.':''),'reward');
 }
 if(!v.npc){if(w.oceanKeepsTime)recordWreck(w,v);recoverShip(w,v);}
}
var LOOT=[{kind:'gold',amount:45,text:'a strongbox'},{kind:'ammo',amount:8,text:'a keg of shot'},{kind:'timber',amount:10,text:'good timber'},{kind:'cargo',amount:4,text:'a bale of spice'},{kind:'gold',amount:30,text:'a captain’s purse'}];
function recordWreck(w,v){
 w.wrecks.push({id:++w.fxSeq,name:v.name,x:v.x,z:v.z,parts:18});
 if(w.wrecks.length>24)w.wrecks.shift();
}
function spawnLoot(w,v,random){
 if(w.oceanKeepsTime)recordWreck(w,v);
 var n=3+(v.temper==='runner'?2:0);
 for(var i=0;i<n;i++){var l=LOOT[(i+Math.floor(random*5))%LOOT.length],a=i/n*Math.PI*2+random;
  w.loot.push({id:++w.fxSeq,kind:l.kind,amount:l.amount*(v.temper==='runner'?1.5:1)|0,text:l.text,x:v.x+Math.sin(a)*1.4,z:v.z+Math.cos(a)*1.4,until:w.time+90});}
 if(w.loot.length>30)w.loot.splice(0,w.loot.length-30);
}
function collectLoot(w,s){
 for(var i=w.loot.length-1;i>=0;i--){var l=w.loot[i];if(w.time>l.until){w.loot.splice(i,1);continue;}
  if(s.away||distance(s,l)>1.7)continue;
  if(l.kind==='cargo'&&usedHold(s)+l.amount>holdSize(s))continue;
  s[l.kind]=(s[l.kind]||0)+l.amount;w.loot.splice(i,1);addFx(w,{kind:'loot',by:s.id,x:l.x,z:l.z,amount:l.amount,item:l.kind});
  log(s,w.time,'Pip','Fished up '+l.text+'! +'+l.amount+' '+(l.kind==='ammo'?'shot':l.kind==='cargo'?'spice':l.kind)+'.','reward');}
}
function stockRacks(w,s,dt){
 /* Gunners carry shot from the hold to the racks: one volley's worth each
    four seconds per gunner, to the emptier side, never more than is aboard. */
 var g=gunCrew(s).length;if(!g){s.stocking=0;return;}
 s.stocking=(s.stocking||0)+dt*g/4;
 while(s.stocking>=1){s.stocking-=1;var side=s.racks.port<=s.racks.starboard?'port':'starboard';if(s.racks[side]>=3||(s.racks.port+s.racks.starboard+1)*2>s.ammo){s.stocking=0;break;}s.racks[side]++;}
}
function steerTowards(e,desired,turn,dt){var diff=Math.atan2(Math.sin(desired-e.heading),Math.cos(desired-e.heading));e.heading+=clamp(diff,-turn*dt,turn*dt);return Math.abs(diff);}
function raiderTick(w,e,r,dt,random){
 var t=TEMPERS[e.temper]||TEMPERS.gunner,oldX=e.x,oldZ=e.z;
 if(e.hull<=0){if(w.time>=e.respawn){e.hull=e.maxHull;e.rigDamage=0;e.shock=0;e.boardedBy='';e.x=e.homeX;e.z=e.homeZ;e.ai='patrol';e.aim=null;}e.vx=0;e.vz=0;return;}
 if(e.boardedBy){e.vx=0;e.vz=0;e.aim=null;return;}
 /* Raiders prey on ships under way within 15 (anchored ships only within 9;
    runners only fight back), keep after a chosen prey to 22, and always answer
    a captain who shot at them in the last minute, from up to 30. */
 var keys=Object.keys(w.ships),prey=null,best=99;
 for(var k=0;k<keys.length;k++){var s=w.ships[keys[k]],d=distance(s,e),provoked=e.provokedBy===s.id&&w.time-(e.provokedAt||-999)<60;
  if(harbourSafe(s)||s.hull<=0||d>=best||e.ambushOwner&&e.ambushOwner!==s.id)continue;if(provoked?d<30:(e.ai==='engage'||e.ai==='flee')&&e.lastPrey===s.id?d<22:(e.temper!=='runner'&&d<(s.anchored?9:15))){best=d;prey=s;}}
 if(prey)e.lastPrey=prey.id;
 if(e.ai!=='flee'&&e.hull<e.maxHull*t.flee&&prey){e.ai='flee';var victim=prey;if(w.time-(e.lastFleeLog||-99)>30){e.lastFleeLog=w.time;log(victim,w.time,'Pip',e.name+' is running! Chase her down or let her limp off.','combat');}}
 if(e.ai==='flee'&&(!prey||best>22)){e.ai='patrol';}
 if(e.ai!=='flee')e.ai=prey?'engage':'patrol';
 var desired=e.heading,speed=t.speed*(1-(e.rigDamage||0)/100),throttle=1;
 if(e.ai==='patrol'){desired=Math.atan2(e.homeX+Math.sin(w.time*.05+r)*2.5-e.x,e.homeZ+Math.cos(w.time*.04+r)*2.5-e.z);throttle=Math.hypot(e.homeX-e.x,e.homeZ-e.z)>4?.8:.4;}
 else{
  var b=Math.atan2(prey.x-e.x,prey.z-e.z);
  if(e.ai==='flee'){desired=b+Math.PI;throttle=1.15;if(e.hull<e.maxHull*.6)e.hull=Math.min(e.maxHull*.6,e.hull+dt*.4*(best>18?1:0));}
  else{
   var sideSign=Math.sin(b-e.heading)>=0?1:-1;
   if(best>t.range+2)desired=b-sideSign*.45;
   else if(best<t.range-2)desired=b-sideSign*(Math.PI/2+.55);
   else{desired=b-sideSign*Math.PI/2;throttle=.75;}
  }
 }
 var shore=near(e);if(shore&&distance(e,shore)<5.5)desired=Math.atan2(e.x-shore.x,e.z-shore.z);
 if(Math.abs(e.x)>60||Math.abs(e.z)>60)desired=Math.atan2(-e.x,-e.z);
 steerTowards(e,desired,t.turn*(e.ai==='patrol'?.6:1),dt);
 e.x=clamp(e.x+Math.sin(e.heading)*speed*throttle*dt,-65,65);e.z=clamp(e.z+Math.cos(e.heading)*speed*throttle*dt,-65,65);
 e.vx=(e.x-oldX)/Math.max(.001,dt);e.vz=(e.z-oldZ)/Math.max(.001,dt);
 /* Run out the guns, then fire if the target is still in the arc. */
 if(e.ai!=='engage'||!prey){e.aim=null;return;}
 if(e.aim){
  var target=w.ships[e.aim.target];
  if(w.time<e.aim.until)return;
  if(target&&shootable(w,target)&&distance(e,target)<gunneryRange(w)&&abeam(e,target)>.35&&batterySide(e,target)===e.aim.side){
   var ammo=e.temper==='brawler'&&distance(e,target)<9?'grape':t.ammo;
   launch(w,e,e.aim.side,{x:e.aim.x,z:e.aim.z},ammo,t.ball*(1+(e.maxHull-90)/300),.45+distance(e,target)*.05,rng(random,w.time*17+r));
   e.reload[e.aim.side]=w.time+t.reload;e.lastShot=w.time;e.lastTarget=target.id;
  }else if(target&&w.time-(target.lastDodgeLog||-99)>12){target.lastDodgeLog=w.time;log(target,w.time,'Brisk','Ha! '+e.name+' lost her angle. Keep turning!','combat');}
  e.aim=null;return;
 }
 if(best<Math.min(16,gunneryRange(w))&&abeam(e,prey)>.5){var side=batterySide(e,prey);if(w.time>=e.reload[side]){var lay=aimPoint(e,prey,1),v=velocityOf(prey);e.aim={side:side,target:prey.id,until:w.time+1.6,x:lay.x+v.x*1.6,z:lay.z+v.z*1.6};addFx(w,{kind:'runout',by:e.id,side:side,target:prey.id,x:e.x,z:e.z});}}
}
function combatTick(w,dt,random){
 Object.keys(w.ships).forEach(function(id){var s=w.ships[id];s.vx=s.px===undefined||dt<=0?0:(s.x-s.px)/dt;s.vz=s.pz===undefined||dt<=0?0:(s.z-s.pz)/dt;s.px=s.x;s.pz=s.z;stockRacks(w,s,dt);collectLoot(w,s);});
 for(var i=w.shots.length-1;i>=0;i--){if(w.time>=w.shots[i].lands){var shot=w.shots.splice(i,1)[0];landShot(w,shot,rng(random,shot.id)());}}
 for(var r=0;r<w.raiders.length;r++){
  var enemy=w.raiders[r];
  if(enemy.special==='beast')beastTick(w,enemy,dt);
  else if(!enemy.special||enemy.hull>0)raiderTick(w,enemy,r,dt,random);
 }
 while(w.fx.length&&w.time-w.fx[0].at>6)w.fx.shift();
}
function migrateCombat(w){
 if(!w.wrecks)w.wrecks=[];if(!w.shots)w.shots=[];if(!w.fx)w.fx=[];if(!w.loot)w.loot=[];if(!w.fxSeq)w.fxSeq=0;
 w.raiders.forEach(function(e){if(!e.temper)e.temper=RAIDER_TEMPERS[e.id]||'gunner';if(!e.reload)e.reload={port:0,starboard:0};if(!e.ai)e.ai='patrol';if(e.aim===undefined)e.aim=null;});
 Object.keys(w.ships).forEach(function(id){var s=w.ships[id];if(!s.reload)s.reload={port:0,starboard:0};if(!s.racks)s.racks={port:1,starboard:1};});
}
/* ---- Shipwright's workshop: crew-designed runtime mods paid in Plucks ----
   Designs are data, never code: every field is an index into the authored tables
   below, so neither a model nor a client can inject geometry, script or text.
   The crew's model only picks one of the candidates the authority generated.
   A design is applied only when the platform reports a PAID order for this
   captain (platformPluckOrder). The client can link an order id, but a link
   never applies anything by itself, and the game never spends Plucks. */
var MOD_KINDS={
 sail:{item:'mod.sail',price:8,label:'Sail canvas',slot:'ship',patterns:['plain','stripes','chevron','quartered','patched'],noun:['Canvas','Mainsail','Topsail','Storm sail']},
 hull:{item:'mod.hull',price:10,label:'Hull paint',slot:'ship',patterns:['plain','band','chequer','gilded'],noun:['Livery','Paint','Strakes','Trim']},
 flag:{item:'mod.flag',price:5,label:'Colours',slot:'ship',patterns:['plain','split','border'],noun:['Colours','Jack','Pennant','Ensign']},
 clothing:{item:'mod.clothing',price:4,label:'Crew clothing',slot:'crew',patterns:['coat','sash','bandana','tricorn','waistcoat'],noun:['Coat','Sash','Bandana','Tricorn','Waistcoat']},
 weapon:{item:'mod.weapon',price:6,label:'Crew weapon',slot:'crew',patterns:['cutlass','axe','flintlock','harpoon','pin'],noun:['Cutlass','Boarding axe','Flintlock','Harpoon','Belaying pin']},
 /* A makeover: primary is hair colour, pattern the hairstyle, and the emblem slot
    picks a face feature (same eight-entry range as MOD_EMBLEMS) in the secondary colour. */
 look:{item:'mod.look',price:5,label:'Crew makeover',slot:'crew',patterns:['crop','braids','topknot','mane','bald pate'],noun:['Crop','Braids','Topknot','Mane','Shine'],features:['clean face','eyepatch','gold earring','duelling scar','full beard','moustache','goggles','tattoo']}
};
var MOD_PALETTE=[
 {name:'Crimson',hex:'#a8322d'},{name:'Saffron',hex:'#d9a23a'},{name:'Bone',hex:'#efe2bd'},{name:'Midnight',hex:'#1f2c44'},
 {name:'Sea-glass',hex:'#5f9e8f'},{name:'Tar',hex:'#26221f'},{name:'Rust',hex:'#9b5631'},{name:'Plum',hex:'#6b3b5e'},
 {name:'Brass',hex:'#c6a15b'},{name:'Storm',hex:'#6d7f8a'},{name:'Kelp',hex:'#3f5f3a'},{name:'Coral',hex:'#d77a64'}
];
var MOD_EMBLEMS=['none','skull','star','compass','anchor','kraken','sun','moon'];
var MOD_ADJ=['Brazen','Crooked','Lucky','Sullen','Dashing','Thrifty','Ominous','Jolly','Salted','Quarrelsome','Gilded','Ragged'];
/* Each sailor has authored taste: favourite colours, emblems and the work they volunteer for. */
var MOD_TASTE={
 morrow:{colors:[0,5,8],emblems:[1,2],kinds:['flag','sail','clothing','look'],line:'If they must fear us, they may as well admire the tailoring.'},
 brisk:{colors:[3,8,2],emblems:[4,3],kinds:['sail','hull'],line:'Proper canvas. Regulation stitches. Mostly.'},
 fuse:{colors:[0,1,11],emblems:[6,1],kinds:['weapon','flag','look'],line:'What if it was louder? And red? And louder?'},
 peg:{colors:[6,10,5],emblems:[4,0],kinds:['hull','weapon'],line:'Good paint keeps the worm out. Pretty paint keeps the captain quiet.'},
 tallow:{colors:[7,11,2],emblems:[7,6],kinds:['clothing','flag','look'],line:'A sailor in a decent coat eats slower. Less soup gets spilled.'},
 pip:{colors:[4,3,9],emblems:[3,2],kinds:['sail','flag','clothing'],line:'I drew it on the chart first. To scale.'}
};
var MOD_LIMITS={designs:12,briefWait:20,cooldown:45,volunteerEvery:240,orderWindow:960,ordersHeld:12};
function workshop(s){
 if(!s.workshop||typeof s.workshop!=='object')s.workshop={};
 var k=s.workshop;if(!Array.isArray(k.designs))k.designs=[];if(!k.orders||typeof k.orders!=='object')k.orders={};
 if(!k.delivered||typeof k.delivered!=='object')k.delivered={};if(!k.look||typeof k.look!=='object')k.look={};
 if(!k.outfits||typeof k.outfits!=='object')k.outfits={};if(k.brief===undefined)k.brief=null;if(!k.cooldowns)k.cooldowns={};
 if(k.next===undefined)k.next=1;if(k.volunteerAt===undefined)k.volunteerAt=(s.clock||0)+MOD_LIMITS.volunteerEvery;
 return k;
}
function own(o,key){return !!o&&Object.prototype.hasOwnProperty.call(o,key);}
function modSpec(kind,spec){
 /* Re-validates a stored or proposed spec; returns a clean copy or null. */
 var K=own(MOD_KINDS,kind)?MOD_KINDS[kind]:null;if(!K||!spec||typeof spec!=='object')return null;
 var p=spec.primary,q=spec.secondary,pt=spec.pattern,e=spec.emblem,a=spec.adj,n=spec.noun;
 function ok(v,len){return Number.isInteger(v)&&v>=0&&v<len;}
 if(!ok(p,MOD_PALETTE.length)||!ok(q,MOD_PALETTE.length)||!ok(pt,K.patterns.length)||!ok(e,MOD_EMBLEMS.length)||!ok(a,MOD_ADJ.length)||!ok(n,K.noun.length))return null;
 return {primary:p,secondary:q,pattern:pt,emblem:e,adj:a,noun:n};
}
function modName(kind,spec){var K=MOD_KINDS[kind];return 'The '+MOD_ADJ[spec.adj]+' '+MOD_PALETTE[spec.primary].name+' '+K.noun[spec.noun];}
function modDescribe(kind,spec){
 var K=MOD_KINDS[kind],e=MOD_EMBLEMS[spec.emblem];
 if(K.features)return MOD_PALETTE[spec.primary].name.toLowerCase()+' '+K.patterns[spec.pattern]+' and '+(spec.emblem?MOD_PALETTE[spec.secondary].name.toLowerCase()+' '+K.features[spec.emblem]:'a clean face');
 return MOD_PALETTE[spec.primary].name.toLowerCase()+' '+K.patterns[spec.pattern]+' with '+MOD_PALETTE[spec.secondary].name.toLowerCase()+(e==='none'?' trim':' '+e);
}
/* Deterministic per-call generator from the authority's random draw. */
function rng(seed,salt){var r=typeof seed==='function'?seed():Number(seed)||0;var x=Math.floor((r*2147483646+salt*7919+1)%2147483646)+1;return function(){x=(x*48271)%2147483647;return (x-1)/2147483646;};}
function pick(list,random){return list[Math.floor(random()*list.length)%list.length];}
function candidates(kind,c,random){
 var K=MOD_KINDS[kind],t=MOD_TASTE[c.id]||MOD_TASTE.morrow,out=[];
 for(var i=0;i<4;i++){
  var spec={primary:i<2?t.colors[i%t.colors.length]:Math.floor(random()*MOD_PALETTE.length)%MOD_PALETTE.length,
   secondary:pick(t.colors.concat([2,8]),random),pattern:Math.floor(random()*K.patterns.length)%K.patterns.length,
   emblem:i%2?pick(t.emblems,random):Math.floor(random()*MOD_EMBLEMS.length)%MOD_EMBLEMS.length,
   adj:Math.floor(random()*MOD_ADJ.length)%MOD_ADJ.length,noun:0};
  spec.noun=K.slot==='crew'?spec.pattern:Math.floor(random()*K.noun.length)%K.noun.length;
  if(spec.secondary===spec.primary)spec.secondary=(spec.primary+2)%MOD_PALETTE.length;
  out.push(spec);
 }
 return out;
}
function tasteScore(c,spec){var t=MOD_TASTE[c.id]||MOD_TASTE.morrow;return (t.colors.indexOf(spec.primary)>=0?2:0)+(t.colors.indexOf(spec.secondary)>=0?1:0)+(t.emblems.indexOf(spec.emblem)>=0?1.5:0);}
function crewById(s,id){for(var i=0;i<s.crew.length;i++)if(s.crew[i].id===id)return s.crew[i];return null;}
function openBrief(w,s,c,kind,targetId,random,why){
 var k=workshop(s);
 if(k.brief)return 'Finish the current design first.';
 if(!own(MOD_KINDS,kind))return 'Unknown design.';
 if(MOD_KINDS[kind].slot==='crew'){if(!crewById(s,targetId))return 'Choose who it is for.';}else targetId='';
 if(!c||c.away)return 'That sailor is not aboard.';
 if(c.injury>=60||c.fatigue>=85)return c.name.split(' ')[0]+' needs rest before drawing anything.';
 if(w.time<(k.cooldowns[c.id]||0))return c.name.split(' ')[0]+' is still sketching the last idea.';
 k.brief={id:'b'+(k.next++),crewId:c.id,kind:kind,targetId:targetId,openedAt:w.time,decideBy:w.time+MOD_LIMITS.briefWait,candidates:candidates(kind,c,random),reason:why||'captain'};
 k.cooldowns[c.id]=w.time+MOD_LIMITS.cooldown;
 return null;
}
function closeBrief(w,s,index,source){
 var k=workshop(s),b=k.brief;if(!b)return 'No design is on the table.';
 if(!Number.isInteger(index)||index<0||index>=b.candidates.length)return 'Choose one of the sketches.';
 var spec=modSpec(b.kind,b.candidates[index]),c=crewById(s,b.crewId);if(!spec||!c){k.brief=null;return 'The sketch blew overboard.';}
 var design={id:'d'+(k.next++),kind:b.kind,spec:spec,name:modName(b.kind,spec),describe:modDescribe(b.kind,spec),designer:c.id,targetId:b.targetId,
  item:MOD_KINDS[b.kind].item,price:MOD_KINDS[b.kind].price,status:'draft',createdAt:w.time,source:source==='browser'?'browser':'instinct'};
 k.designs.push(design);k.brief=null;if(redeemCredit(w,s,design))log(s,w.time,'Brisk','An already-paid commission covers this one.','workshop');c.fatigue=clamp(c.fatigue+6,0,100);
 while(k.designs.length>MOD_LIMITS.designs){var drop=-1;for(var i=0;i<k.designs.length;i++)if(k.designs[i].status==='draft'){drop=i;break;}if(drop<0)break;k.designs.splice(drop,1);}
 var target=design.targetId?crewById(s,design.targetId):null;
 log(s,w.time,c.name.split(' ')[0],'Sketched '+design.name+(target?' for '+target.name.split(' ')[0]:'')+': '+design.describe+'. '+(MOD_TASTE[c.id]||MOD_TASTE.morrow).line,'workshop');
 return null;
}
function workshopTick(w,s,random){
 var k=workshop(s),b=k.brief;
 if(b&&w.time>=b.decideBy){
  /* Instinct: the sailor picks the sketch closest to their own taste. */
  var c=crewById(s,b.crewId),best=0;if(c)for(var i=1;i<b.candidates.length;i++)if(tasteScore(c,b.candidates[i])>tasteScore(c,b.candidates[best]))best=i;
  closeBrief(w,s,best,'instinct');
 }
 Object.keys(k.orders).forEach(function(id){var o=k.orders[id];if(w.time-o.linkedAt>MOD_LIMITS.orderWindow&&!k.delivered[id]){var d=findDesign(s,o.designId);if(d&&d.status==='ordered'&&d.orderId===id)d.status='draft';delete k.orders[id];}});
 /* Idle, calm, anchored crew volunteer the odd improvement on their own. */
 if(!k.brief&&s.anchored&&!s.away&&!emergency(w,s)&&w.time>=k.volunteerAt){
  k.volunteerAt=w.time+MOD_LIMITS.volunteerEvery;
  var idle=s.crew.filter(function(c){return !c.away&&c.fatigue<60&&w.time>=(k.cooldowns[c.id]||0);});
  if(idle.length){var c2=idle[Math.floor(random()*idle.length)%idle.length],t=MOD_TASTE[c2.id]||MOD_TASTE.morrow,kind=t.kinds[Math.floor(random()*t.kinds.length)%t.kinds.length];
   openBrief(w,s,c2,kind,MOD_KINDS[kind].slot==='crew'?c2.id:'',random,'volunteer');}
 }
}
function findDesign(s,id){var k=workshop(s);for(var i=0;i<k.designs.length;i++)if(k.designs[i].id===id)return k.designs[i];return null;}
function equip(s,d){
 var k=workshop(s);
 if(MOD_KINDS[d.kind].slot==='ship')k.look[d.kind]=d.id;
 else{if(!k.outfits[d.targetId])k.outfits[d.targetId]={};k.outfits[d.targetId][d.kind]=d.id;}
}
function workshopCommand(w,s,m,ctx){
 var k=workshop(s),d;
 if(m.type==='mod.commission'){var c=crewById(s,m.crewId);return openBrief(w,s,c,m.kind,typeof m.targetId==='string'?m.targetId:'',rng(ctx.random,w.time),'captain')||(log(s,w.time,c.name.split(' ')[0],'Give me a moment and some charcoal, Captain.','workshop'),null);}
 if(m.type==='mod.pick'){
  /* From the captain's own socket (their browser brain or their own choice). */
  if(!k.brief||m.briefId!==k.brief.id)return 'That sketch is no longer on the table.';
  return closeBrief(w,s,m.index,m.source==='browser'?'browser':'captain');
 }
 if(m.type==='mod.discard'){d=findDesign(s,m.designId);if(!d||d.status!=='draft')return 'Only unbought sketches can be scrapped.';k.designs.splice(k.designs.indexOf(d),1);return null;}
 if(m.type==='mod.equip'){d=findDesign(s,m.designId);if(!d||d.status!=='owned')return 'Commission it first.';equip(s,d);log(s,w.time,'Peg','Swapped in '+d.name+'.','workshop');return null;}
 if(m.type==='mod.ordered'){
  /* The client created a platform order for this design. Recording the link
     is harmless: nothing is applied until the platform reports it paid. */
  d=findDesign(s,m.designId);
  if(ctx.sessionId==='brine-local')return 'Commissions need a signed-in StarHermit sea.';
  if(!d||d.status==='owned')return 'Nothing to commission.';
  if(typeof m.orderId!=='string'||!/^[0-9a-f-]{36}$/i.test(m.orderId))return 'Invalid order.';
  if(own(k.delivered,m.orderId)||own(k.orders,m.orderId))return 'That order is already linked.';
  if(Object.keys(k.orders).length>=MOD_LIMITS.ordersHeld)return 'Too many commissions awaiting approval.';
  k.orders[m.orderId]={designId:d.id,item:d.item,linkedAt:w.time};d.status='ordered';d.orderId=m.orderId;
  log(s,w.time,'Brisk','Commission sent to StarHermit. Approve '+d.price+' PLK in your dashboard and the yard gets to work.','workshop');
  return null;
 }
 if(m.type==='mod.cancel'){d=findDesign(s,m.designId);if(!d||d.status!=='ordered')return 'Nothing pending.';delete k.orders[d.orderId];d.status='draft';d.orderId='';return null;}
 return 'Unknown command.';
}
/* Called only with a platform-verified paid order (never from a player message). */
function platformPluckOrder(w,order){
 if(!order||typeof order!=='object'||order.status!=='paid'||typeof order.id!=='string'||typeof order.userId!=='string')return false;
 var s=own(w.ships,order.userId)?w.ships[order.userId]:null;if(!s)return false;
 var k=workshop(s);if(own(k.delivered,order.id))return false;
 var link=own(k.orders,order.id)?k.orders[order.id]:null,d=null;
 if(link)d=findDesign(s,link.designId);
 if(!d||d.item!==order.itemKey){
  /* Lost link (closed tab between ordering and linking): oldest matching unbought sketch. */
  d=null;for(var i=0;i<k.designs.length;i++){var x=k.designs[i];if(x.item===order.itemKey&&x.status!=='owned'){d=x;break;}}
 }
 k.delivered[order.id]={at:w.time,item:order.itemKey,designId:d?d.id:''};var held=Object.keys(k.delivered);if(held.length>500)delete k.delivered[held[0]];delete k.orders[order.id];
 if(!d){log(s,w.time,'Brisk','A paid commission arrived with no sketch to match. Ask the crew to draw something and it will be honoured.','workshop');k.credit=k.credit||{};k.credit[order.itemKey]=(k.credit[order.itemKey]||0)+1;return true;}
 d.status='owned';d.orderId=order.id;d.paidAt=w.time;equip(s,d);
 var c=crewById(s,d.designer);if(c){c.trust=clamp(c.trust+3,0,100);cxp(c,10);}s.morale=clamp(s.morale+3,0,100);
 log(s,w.time,c?c.name.split(' ')[0]:'Peg','The yard finished '+d.name+'! '+(d.targetId?crewById(s,d.targetId).name.split(' ')[0]+' is wearing it already.':'She looks magnificent.'),'workshop');
 return true;
}
function redeemCredit(w,s,d){var k=workshop(s);if(k.credit&&k.credit[d.item]>0){k.credit[d.item]--;d.status='owned';d.paidAt=w.time;equip(s,d);return true;}return false;}
function lookOf(s){
 /* Public appearance only: resolved specs, no order ids or private state. */
 var k=workshop(s),out={};
 Object.keys(k.look).forEach(function(kind){var d=findDesign(s,k.look[kind]);if(d&&d.status==='owned')out[kind]={kind:kind,spec:modSpec(kind,d.spec),name:d.name};});
 var crewLook={};Object.keys(k.outfits).forEach(function(cid){var o=k.outfits[cid],r={};Object.keys(o).forEach(function(kind){var d=findDesign(s,o[kind]);if(d&&d.status==='owned')r[kind]={kind:kind,spec:modSpec(kind,d.spec)};});crewLook[cid]=r;});
 out.crew=crewLook;return out;
}
function specialRaider(w,id,name,x,z,hull,kind){
 var e={id:id,name:name,npc:true,special:kind,x:x,z:z,homeX:x,homeZ:z,heading:0,hull:hull,maxHull:hull,
  lastShot:-999,temper:'gunner',ai:'patrol',aim:null,reload:{port:0,starboard:0}};
 w.raiders.push(e);return e;
}
function seaChallenges(w){
 var cycle=Math.floor(w.time/480),start=cycle*480+90,end=start+150;
 if(w.time>=start&&w.time<end&&w.seaEvent?.start!==start){
  w.raiders=w.raiders.filter(function(e){return e.special!=='ghost';});
  var first=specialRaider(w,'ghost-flagship','The Drowned Bell',-16,31,110,'ghost');
  var second=specialRaider(w,'ghost-escort','The Unlit Lantern',-8,36,78,'ghost');
  w.seaEvent={name:'The Drowned Fleet',start:start,end:end,targets:[first.id,second.id],winner:''};
 }
 if(w.seaEvent&&w.time>=w.seaEvent.end){
  w.raiders=w.raiders.filter(function(e){return e.special!=='ghost';});w.seaEvent=null;
 }
 var beast=combatant(w,'undertow');
 if(w.time>=260&&(!beast||beast.hull<=0&&w.time>=beast.respawn)){
  w.raiders=w.raiders.filter(function(e){return e.id!=='undertow';});
  specialRaider(w,'undertow','Old Undertow',-32,-9,165,'beast');
 }
}
function resolveSpecial(w,s,e){
 if(!e.special)return;
 if(e.special==='beast'){
  e.respawn=w.time+480;
  if(s&&s.trophies.indexOf('Old Undertow’s ivory tooth')<0){
   s.trophies.push('Old Undertow’s ivory tooth');s.gold+=225;
   log(s,w.time,'Captain’s log','Old Undertow’s ivory tooth is mounted over the chart. +225 gold.','reward');
  }
 }
 if(e.special==='ambush'&&s?.id===e.ambushOwner&&s.mission?.stage===1){
  voyageStage(s.mission,2);
  log(s,w.time,'Contract','The ambusher carried a chart to the Crooked Wreck. Send a salvage party.','travel');
 }
 if(e.special==='ghost'&&s&&w.seaEvent&&!w.seaEvent.winner&&w.seaEvent.targets.every(function(id){return combatant(w,id)?.hull<=0;})){
  w.seaEvent.winner=s.name;s.gold+=360;s.reputation+=25;
  log(s,w.time,'Captain’s log','The Drowned Fleet is scattered. Its chest held 360 gold.','reward');
 }
}
function beastTick(w,e,dt){
 if(e.hull<=0)return;
 var phase=(w.time-260)%24,dive=phase>=17;
 e.dived=dive;
 var target=null,best=22;
 Object.keys(w.ships).forEach(function(id){
  var s=w.ships[id],d=distance(s,e);
  if(shootable(w,s)&&d<best){target=s;best=d;}
 });
 var charge=target&&phase>=10&&phase<17;
 e.ai=dive?'diving':charge?'charging':target&&phase>=6&&phase<10?'circling':'surfacing';
 var x=charge?target.x:e.homeX+Math.sin(w.time*.12)*6,z=charge?target.z:e.homeZ+Math.cos(w.time*.12)*5;
 steerTowards(e,Math.atan2(x-e.x,z-e.z),charge?.48:.65,dt);
 var speed=charge?3:1.2;e.vx=Math.sin(e.heading)*speed;e.vz=Math.cos(e.heading)*speed;e.x+=e.vx*dt;e.z+=e.vz*dt;
 if(charge&&best<2.7&&w.time-e.lastShot>=7){
  e.lastShot=w.time;e.lastTarget=target.id;
  target.hull=Math.max(0,target.hull-22);target.leak+=8;
  addFx(w,{kind:'hit',by:e.id,target:target.id,x:target.x,z:target.z,amount:22});
  log(target,w.time,'Brisk','Old Undertow rammed us! Turn away while it circles.','danger');
  if(target.hull<=0)sunk(w,e,target,.5);
 }
}
function marketTime(w){return w.time+(w.economyOffset||0);}
function replenishMarkets(w){
 var minute=Math.floor(marketTime(w)/60),elapsed=minute-w.marketWatch;
 if(elapsed<=0)return;
 w.marketWatch=minute;
 Object.keys(w.markets).forEach(function(port){Object.keys(GOODS).forEach(function(good){
  var stock=w.markets[port][good];if(stock<90)w.markets[port][good]=Math.min(90,stock+elapsed*5);
 });});
}
function resumeEconomy(w,ctx){
 if(ctx.room?.metadata?.oceanKeepsTime===true)w.oceanKeepsTime=true;
 var paused=ctx.pausedMs||0;
 if(w.oceanKeepsTime&&w.lastPauseMs!==undefined&&paused>w.lastPauseMs){
  w.economyOffset=(w.economyOffset||0)+(paused-w.lastPauseMs)/1000;
  replenishMarkets(w);
 }
 w.lastPauseMs=paused;
}
function tick(w,dt,random){
 w.time+=dt;replenishMarkets(w);w.weather=Math.floor(w.time/180)%3===2?'Squall on the horizon':'Fair winds';seaChallenges(w);
 var keys=Object.keys(w.ships);
 for(var k=0;k<keys.length;k++){
  var s=w.ships[keys[k]];s.clock=w.time;workshopTick(w,s,rng(random,w.time+k));if(s.controlMode==='manual'&&w.time>=(s.steerUntil||0)&&s.steerThrottle){s.steerThrottle=0;s.anchored=true;}
  if(s.boarding){
   var victim=combatant(w,s.boarding.target),approach=boardError(w,s,victim);
   if(approach){releaseBoarders(s,victim);log(s,w.time,'Brisk','Boarders recalled. '+approach,'combat');}
   else if(w.time>=s.boarding.finishAt)finishBoarding(w,s,random);
  }
  var hull=HULLS[s.hullType];
  if(s.controlMode==='manual'&&!s.boarding&&!s.away&&w.time<(s.steerUntil||0)&&!s.anchored){
   s.heading-=(s.steerTurn||0)*dt*.6*hull.turn;var oldX=s.x,oldZ=s.z,wind=Math.sin(w.time/240),tail=.75+.25*Math.cos(s.heading-wind),speed=1.7*hull.speed*(1+s.upgrades.sails*.1)*(1-s.rigDamage/120)*tail*(.85+.15*windKnots(w)/12);
   s.x=clamp(s.x+Math.sin(s.heading)*speed*dt*(s.steerThrottle||0),-65,65);s.z=clamp(s.z+Math.cos(s.heading)*speed*dt*(s.steerThrottle||0),-65,65);
   var shore=near(s);if(shore&&shore.kind!=='wreck'&&distance(s,shore)<4.8){s.x=oldX;s.z=oldZ;s.steerThrottle=0;s.anchored=true;if(w.time-(s.lastGrounding===undefined?-999:s.lastGrounding)>10){s.lastGrounding=w.time;s.hull=Math.max(1,s.hull-1);log(s,w.time,'Pip','Mind the reef! Anchor down before we become scenery.','danger');}}if(shore&&distance(s,shore)<6.65&&s.visited.indexOf(shore.id)<0){s.visited.push(shore.id);s.reputation+=3;xp(s,15);log(s,w.time,'Pip','Charted '+shore.name+' from the helm.','travel');}
  }
  if(s.standing.avoidStorm&&s.destination){if(w.weather!=='Fair winds'&&!s.anchored){s.anchored=true;s.sheltered=true;log(s,w.time,'Pip','Holding position until the squall passes.');}else if(w.weather==='Fair winds'&&s.sheltered){s.anchored=false;s.sheltered=false;}}
  if(s.destination&&!s.anchored){var p=place(s.destination);if(!p){p=s.destination.indexOf('wreck:')===0?w.wrecks.find(function(r){return 'wreck:'+r.id===s.destination;}):combatant(w,s.destination.slice(5));if(p?.hull<=0)p=null;}if(!p){s.destination=null;s.anchored=true;continue;}var d=distance(s,p),helm=s.crew.some(function(c){return c.task==='helm'&&!c.away;});var speed=(s.directive==='explore'?2.1:1.7)*hull.speed*(1+s.level*.03)*(1+s.upgrades.sails*.10)*(1-Math.min(.4,s.leak/200))*(1-s.rigDamage/120),stop=s.destination.indexOf('ship:')===0&&gale(w)?3.4:6.5,step=helm?Math.min(Math.max(0,d-stop),dt*speed):0;s.heading=Math.atan2(p.x-s.x,p.z-s.z);if(d>stop){s.x+=(p.x-s.x)/d*step;s.z+=(p.z-s.z)/d*step;}if(d<=stop+.15){s.anchored=true;s.destination=null;log(s,w.time,'Pip','Anchor down at '+p.name+'. Mostly on purpose.','travel');if(place(p.id)&&s.visited.indexOf(p.id)<0){s.visited.push(p.id);s.reputation+=3;xp(s,15);}}}
  s.food=Math.max(0,s.food-dt*.025);s.morale=clamp(s.morale+(s.food>0?.008:-.1)*dt,0,100);
  s.fishing=nearShoal(w,s);
  for(var j=0;j<s.crew.length;j++){var c=s.crew[j];if(c.away)continue;c.fatigue=clamp(c.fatigue+(c.task==='rest'?-.4*(1+s.upgrades.berths*.25):.028)*dt,0,100);if(c.task==='repair'&&s.timber>=.04*dt&&s.hull<s.maxHull){s.hull=Math.min(s.maxHull,s.hull+dt*.3*(1+c.level*.1)*crewEffect(c));s.timber-=dt*.04;}if(c.task==='cook'&&s.food<85)s.food=Math.min(85,s.food+dt*.035*crewEffect(c));if(c.task==='forage'&&s.food<100)s.food=Math.min(100,s.food+dt*(s.fishing?.09:.025)*crewEffect(c));if(c.task==='rest'&&c.injury>0)c.injury=Math.max(0,c.injury-dt*.08*(1+s.upgrades.berths*.4));cxp(c,dt*.07);
  }
  var repairers=stationCount(s,'repair','');
  if(repairers&&s.timber>0){s.fire=Math.max(0,s.fire-dt*repairers*1.5);s.leak=Math.max(0,s.leak-dt*repairers*(1+s.upgrades.pump*.5));s.rigDamage=Math.max(0,s.rigDamage-dt*repairers*.4);}
  if(s.fire>0||s.leak>0)s.hull=Math.max(1,s.hull-dt*(s.fire*.002+s.leak*.001/(1+s.upgrades.pump)));
  if(Math.floor(w.time/8)!==Math.floor((w.time-dt)/8))coordinate(w,s);
  if(s.away&&w.time>=s.away.returnAt)finishAway(w,s,random);
  if(s.standing.autoFire&&s.directive==='hunt'&&Math.floor(w.time/3)!==Math.floor((w.time-dt)/3)){for(var r=0;r<w.raiders.length;r++)if(w.raiders[r].hull>0&&distance(s,w.raiders[r])<17){fire(w,s,w.raiders[r].id);break;}}
  if(gale(w)&&!s.anchored){
   var driftX=clamp(s.x+Math.sin(w.time/240)*dt*.34,-65,65),driftZ=clamp(s.z+Math.cos(w.time/240)*dt*.34,-65,65);
   var reef=near({x:driftX,z:driftZ});
   if(!reef||reef.kind==='wreck'||distance({x:driftX,z:driftZ},reef)>=4.8){s.x=driftX;s.z=driftZ;}
   s.hull=Math.max(1,s.hull-.06*dt);
  }
  if(harbourSafe(s))s.prizes.forEach(function(prize){prize.ready=true;});
  mission(w,s);progress(w,s);
 }
 combatTick(w,dt,random);
 w.raiders=w.raiders.filter(function(e){return e.special!=='ambush'||e.hull>0;});
 keys.forEach(function(id){banterTick(w,w.ships[id]);});
}
globalThis.game={
 persistent:true,tickRateHz:4,replays:true,queues:[{key:'free-sea',teams:1,teamSize:8}],
 createSession:function(ctx){
  var w=ctx.sessionState;
  if(!w||w.schema!==1){w={schema:1,time:0,lastTick:ctx.now-(ctx.pausedMs||0),weather:'Fair winds',ships:{},raiders:[{id:'redwake',name:'The Red Wake',npc:true,x:8,z:-6,homeX:8,homeZ:-6,hull:90,maxHull:90,heading:2,lastShot:0,respawn:0},{id:'taxman',name:'The Tax Collector',npc:true,x:24,z:6,homeX:24,homeZ:6,hull:130,maxHull:130,heading:1,lastShot:0,respawn:0}]};}
  migrate(w);resumeEconomy(w,ctx);w.lastTick=ctx.now-(ctx.pausedMs||0);for(var i=0;i<ctx.players.length;i++)if(!w.ships[ctx.players[i].id])w.ships[ctx.players[i].id]=newShip(ctx.players[i].id,ctx.players[i].displayName||ctx.players[i].name,i);migrate(w);Object.keys(w.ships).forEach(function(id){var s=w.ships[id];s.steerUntil=w.time;s.steerThrottle=0;s.steerTurn=0;if(s.controlMode==='manual')s.anchored=true;});return result(ctx,w);
 },
 onMembershipChange:function(ctx){var w=ctx.sessionState;if(ctx.membership.change==='joined'&&!w.ships[ctx.membership.userId]){if(Object.keys(w.ships).length>=16)return {ok:false,error:'This sea has room for 16 captains.'};w.ships[ctx.membership.userId]=newShip(ctx.membership.userId,ctx.membership.name,Object.keys(w.ships).length);}migrate(w);return result(ctx,w);},
 onPlayerMessage:function(ctx){
  var w=ctx.sessionState;migrate(w);var m=ctx.message.data,id=ctx.message.from,s=w.ships[id];
  if(!m||typeof m!=='object'||typeof m.type!=='string')return {ok:false,error:'Invalid command.'};
  if(m.type==='snapshot'&&ctx.sessionId==='brine-local')return {ok:true,broadcast:[{to:[id],data:{type:'snapshot',world:w}}]};
  if(m.type==='sync')return result(ctx,w);
  if(m.type==='decision'&&m.ownerId!==id){s=w.ships[m.ownerId];if(!s||s.delegate!==id)return {ok:false,error:'This captain has not delegated crew decisions to you.'};}
  if(!s)return {ok:false,error:'No ship assigned to this participant.'};
  var error=null;
  if(m.type==='sail'){var p=place(m.destination);if(!p)error='Unknown destination.';else if(s.away||s.boarding)error='Wait for the away party to return.';else{s.controlMode='course';s.destination=p.id;s.sheltered=false;s.anchored=false;if(w.time>=s.crew[0].manualUntil)s.crew[0].task='helm';log(s,w.time,'Mara','Set course for '+p.name+'. Try not to hit it.','travel');}}
  else if(m.type==='sail-wreck'){
   var wreck=w.wrecks.find(function(r){return r.id===m.id;});
   if(!wreck)error='That wreck is no longer on the chart.';
   else if(s.away||s.boarding)error='Wait for the away party.';
   else{s.controlMode='course';s.destination='wreck:'+wreck.id;s.sheltered=false;s.anchored=false;if(w.time>=s.crew[0].manualUntil)s.crew[0].task='helm';}
  }
  else if(m.type==='pursue'){var target=(typeof m.target==='string'&&own(w.ships,m.target)?w.ships[m.target]:null)||w.raiders.filter(function(e){return e.id===m.target&&e.hull>0;})[0];if(!target||target.id===s.id||target.ambushOwner&&target.ambushOwner!==s.id||!Number.isFinite(target.x))error='No target afloat.';else if(s.away||s.boarding)error='Wait for the away party.';else{s.controlMode='course';s.destination='ship:'+target.id;s.anchored=false;if(w.time>=s.crew[0].manualUntil)s.crew[0].task='helm';log(s,w.time,'Mara','Close with '+target.name+'. Looking charming is optional.','combat');}}
  else if(m.type==='anchor'&&s.boarding)error='Wait for the boarding party.';
  else if(m.type==='anchor'){s.sheltered=false;s.anchored=!s.anchored;if(!s.anchored&&!s.destination)s.anchored=true;log(s,w.time,'Brisk',s.anchored?'Anchor down. Mind your toes.':'Heave away!');}
  else if(m.type==='directive'){if(['prosper','hunt','explore','survive'].indexOf(m.value)<0)error='Unknown directive.';else{s.directive=m.value;log(s,w.time,'Captain’s orders','Standing directive: '+m.value+'.');coordinate(w,s);}}
  else if(m.type==='crew-banter-reply'){
   var reply=s.watchBanter?.reply,c=reply&&banterSpeaker(s,reply.crewId,w.time),text=dialogueText(m.text);
   if(reply&&reply.id===m.id&&c&&c.orderRevision===reply.revision&&w.time<reply.at&&text&&
      !reply.generated&&banterQuiet(w,s,emergency(w,s)))reply.generated=text;
   return result(ctx,w);
  }
  else if(m.type==='crew-dialogue'){
   var speaker=crewById(s,m.crewId),line=dialogueText(m.text);
   if(!speaker||speaker.away||speaker.orderRevision!==m.revision)error='That sailor is unavailable for a shipboard remark.';
   else if(!line)error='Invalid crew dialogue.';
   else if(w.time<(speaker.lastDialogue??-999)+20)error='Give that sailor a moment before speaking again.';
   else crewDialogue(s,w,speaker,line);
  }
  else if(m.type==='order'||m.type==='decision'){
   var c=s.crew.filter(function(c){return c.id===m.crewId;})[0];
   if(!c)error='Unknown crew member.';
   else if(m.type==='decision'&&w.time<(s.lastBrain[c.id]===undefined?-999:s.lastBrain[c.id])+5)error='Decision already made for this watch.';
   else if(m.type==='decision'&&w.time<c.manualUntil)error='A direct order is still in effect.';
   else if(m.type==='decision'&&available(w,s,c).indexOf(m.task)<0)error='That duty station is already staffed.';
   else if(s.hullType!=='brig'&&m.task==='guns'&&c.task!=='guns'&&stationCount(s,'guns',c.id)>=capacity(s,'guns'))error='That hull has no free gun post.';
   else if(!canTask(w,s,c,m.task,m.issuer,!!m.override))error='Outside '+c.role.toLowerCase()+" duties. An officer may override only during danger (low hull, low food, or nearby enemy).";
   else{c.task=m.task;if(m.type==='order'){c.manualUntil=w.time+35;c.orderRevision++;c.reason='Following a direct captain’s order.';learn(w,s,c,m.task,.5);c.preferences[m.task]=clamp((c.preferences[m.task]||0)+.7,0,6);c.memories.push({task:m.task,directive:s.directive,emergency:emergency(w,s),text:String(m.note||'Direct order: '+m.task).slice(0,120)});if(c.memories.length>10)c.memories.shift();log(s,w.time,c.name.split(' ')[0],(m.override?'By the first mate’s warrant! ':'')+crewSays(c,m.task));}else{s.lastBrain[c.id]=w.time;c.reason='Model proposal validated against duties and the current watch.';c.brain=m.source==='browser'&&id===s.id?'browser LLM':'local LLM';
    var spoken=dialogueText(m.dialogue);
    if(spoken&&w.time>=(c.lastDialogue??-999)+20)crewDialogue(s,w,c,spoken);
    else log(s,w.time,c.name.split(' ')[0],crewSays(c,m.task));}}
  }
  else if(m.type==='delegate'){if(typeof m.userId!=='string'||m.userId.length>80)error='Invalid brain delegate ID.';else{s.delegate=m.userId;log(s,w.time,'Brisk',m.userId?'Local brain officer authorised for crew decisions.':'Local brain officer disconnected.');}}
  else if(m.type==='rename'){var name=typeof m.name==='string'?m.name.trim():'';if(name.length<3||name.length>40||/[\x00-\x1f\x7f]/.test(name))error='A ship name needs 3 to 40 printable characters.';else{s.name=name;log(s,w.time,'Captain’s log','Rechristened '+name+'. Keep the old name away from the taxman.');}}
  else if(m.type==='helm-mode'){
   if(s.away||s.boarding)error='Wait for all crew to return before taking the helm.';
   else if(m.mode!=='manual'&&m.mode!=='course')error='Unknown helm mode.';
   else{s.controlMode=m.mode;s.destination=null;s.anchored=true;s.steerTurn=0;s.steerThrottle=0;if(m.mode==='manual'){s.crew[0].task='helm';s.crew[0].manualUntil=w.time+35;s.crew[0].orderRevision++;}log(s,w.time,'Mara',m.mode==='manual'?'My watch. Hands on the helm.':'Back to charted courses.');}
  }
  else if(m.type==='helm-input'){
   if(s.controlMode!=='manual'||s.away||s.boarding)error='Take the manual helm with the crew aboard first.';
   else if([-1,0,1].indexOf(m.turn)<0||[0,1].indexOf(m.throttle)<0)error='Invalid helm input.';
   else{s.steerTurn=m.turn;s.steerThrottle=m.throttle;s.steerUntil=w.time+2;s.anchored=m.throttle===0;}
  }
  else if(m.type==='board'){
   var e=combatant(w,m.target),ids=Array.isArray(m.crewIds)?m.crewIds:[],party=s.crew.filter(function(c){return ids.indexOf(c.id)>=0&&c.rank>0&&!c.away&&c.injury<40;});
   if(s.away||s.boarding)error='The ship needs its away crew back first.';
   else if(e?.ambushOwner&&e.ambushOwner!==id)error='That voyage belongs to another captain.';
   else error=boardError(w,s,e);
   if(!error){
    if(e.boardedBy)error='Another captain is already boarding that prize.';
    else if(ids.length!==2||party.length!==2)error='Choose two fit sailors and keep the captain aboard.';
    else{
     var chance=clamp(.60+(party.some(function(c){return c.id==='brisk'||c.id==='fuse';})?.15:0)+(e.shock||0)/300-
      (party.some(function(c){return c.fatigue>75;})?.15:0)+(s.mealUntil>w.time?.12:0),.2,.95);
     party.forEach(function(c){c.away=true;});e.boardedBy=s.id;
     s.boarding={target:e.id,crewIds:ids,chance:chance,finishAt:w.time+12};s.anchored=true;s.destination=null;
     log(s,w.time,'Brisk','Grapples away. The boarding party returns in 12 seconds.','combat');
     if(!e.npc)log(e,w.time,'Brisk',s.name+' sent boarders. Break away or reach harbour before they take the deck.','danger');
    }
   }
  }
  else if(m.type==='meal'){
   var cook=crewById(s,'tallow');
   if(cook.away||cook.task!=='cook'||cook.injury>=40)error='Put a fit Tallow on galley duty first.';
   else if(s.mealUntil>w.time)error='The crew is still fortified by its last meal.';
   else if(s.food<18)error='Tallow needs 18 provisions for a hot meal.';
   else{s.food-=18;s.mealUntil=w.time+70;log(s,w.time,'Tallow','A hot stew before steel. Gunnery and boarding are steadier for 70 seconds.','reward');}
  }
  else if(m.type==='hull')error=shipwright(w,s,m);
  else if(m.type==='wreck'){
   var wreck=w.wrecks.find(function(r){return r.id===m.id;});
   if(!wreck||!s.anchored||distance(s,wreck)>7)error='Anchor within 70 m of a persistent wreck to recover her timber.';
   else if(s.away||s.boarding)error='Wait for the away party.';
   else{s.timber+=wreck.parts;w.wrecks.splice(w.wrecks.indexOf(wreck),1);log(s,w.time,'Pip','Recovered '+wreck.parts+' timber from '+wreck.name+'.','reward');}
  }
  else if(m.type==='fire')error=fire(w,s,typeof m.target==='string'&&m.target?m.target:'',m.ammunition,m.side);
  else if(m.type==='away'){
   var p=near(s);if(!s.anchored||!p||p.kind==='port')error='Anchor within 70 m of an island or wreck.';
   else if(s.away||s.boarding)error='The longboat or boarding party is already away.';
   else if(!Object.prototype.hasOwnProperty.call(JOBS,m.job))error='Unknown away job.';
   else if((p.jobs||[]).indexOf(m.job)<0)error=p.kind==='wreck'?'Only salvage can be gathered from this wreck.':m.job==='salvage'?'Salvage is available at the Crooked Wreck.':JOBS[m.job].label+' is not possible on '+p.name+'.';
   else{var ids=Array.isArray(m.crewIds)?m.crewIds:[],party=s.crew.filter(function(c){return ids.indexOf(c.id)>=0&&!c.away&&c.rank>0;});if(party.length!==2||ids.length!==2)error='Choose two different crew, keeping the captain aboard.';else{if(party.some(function(c){return c.injury>40;}))return {ok:false,error:'An injured sailor needs rest or a port doctor before another expedition.'};party.forEach(function(c){c.away=true;});s.away={job:m.job,place:p.id,departAt:w.time,returnAt:w.time+22,choice:null,successChance:expeditionChance(s,ids,m.job),encounterAt:w.time+6,encounter:encounter({job:m.job}),crewIds:party.map(function(c){return c.id;})};log(s,w.time,'Brisk','Longboat away: '+JOBS[m.job].label.toLowerCase()+'. Back in 22 seconds.','travel');}}
  }
  else if(m.type==='expedition-choice'){
   if(!s.away)error='No expedition is underway.';
   else if(w.time<s.away.encounterAt)error='The longboat has not reached the encounter yet.';
   else if(s.away.choice)error='The expedition has already made its choice.';
   else if(['safe','risk'].indexOf(m.choice)<0)error='Choose a safe or risky approach.';
   else{s.away.choice=m.choice;if(m.choice==='risk')s.away.returnAt+=8;log(s,w.time,'Longboat',m.choice==='risk'?'Taking the risky path. Back eight seconds later.':'Taking the safe haul. All boots accounted for.');}
  }
  else if(m.type==='trade'){
   var p=near(s,'port');if(!p||!s.anchored)error='Drop anchor near a port to trade.';
   else if(m.item==='supplies'){if(s.gold<65)error='Need 65 gold.';else{s.gold-=65;s.food=100;s.ammo+=20;s.timber+=20;s.hull=Math.min(s.maxHull,s.hull+20);log(s,w.time,'Quartermaster','65 gold: provisions, shot, timber, and a quick patch.','reward');}}
   else if(m.item==='buy'||m.item==='sell'){
    var good=m.good===undefined?'spice':m.good;
    if(!Object.prototype.hasOwnProperty.call(GOODS,good))error='Unknown cargo.';
    else{var price=portPrice(w,p,good),count=good==='spice'?s.cargo:s.goods[good];
     if(m.item==='buy'){if(s.gold<price.buy*5)error='Not enough gold.';else if(usedHold(s)+5>holdSize(s))error='Cargo hold full.';else if(w.markets[p.id][good]<5)error='Port stock is low. Merchants replenish five crates each minute.';else{s.gold-=price.buy*5;if(good==='spice')s.cargo+=5;else s.goods[good]+=5;w.markets[p.id][good]-=5;s.stats.trades++;}}
     else if(count<1)error='No '+GOODS[good].name.toLowerCase()+' cargo to sell.';
     else{if(good==='spice')s.cargo=0;else s.goods[good]=0;s.gold+=count*price.sell;w.markets[p.id][good]=Math.min(100,w.markets[p.id][good]+count);s.stats.trades++;xp(s,count*2);log(s,w.time,'Quartermaster','Sold '+count+' '+GOODS[good].name.toLowerCase()+' for '+(count*price.sell)+' gold.','reward');}
    }
   }else error='Unknown trade.';
  }
  else if(m.type==='service'){
   if(!s.anchored||!near(s,'port'))error='Port services need a safe anchorage.';
   else if(m.service==='doctor'){if(s.away||s.boarding)error='Wait for the expedition before treating the crew.';else if(s.gold<40)error='Need 40 gold.';else{s.gold-=40;s.crew.forEach(function(c){if(c.injury>0)c.trust=clamp(c.trust+3,0,100);c.injury=0;c.fatigue=Math.max(0,c.fatigue-20);});log(s,w.time,'Port doctor','Every sprain tended. Try using the stairs next time.','reward');}}
   else if(m.service==='repairs'){var cost=Math.max(10,Math.ceil((s.maxHull-s.hull)*.7+s.fire+s.leak+s.rigDamage*.5));if(s.gold<cost)error='Need '+cost+' gold.';else{s.gold-=cost;s.hull=s.maxHull;s.fire=0;s.leak=0;s.rigDamage=0;log(s,w.time,'Shipwright','Hull patched, bilge dry and suspicious smoke extinguished.','reward');}}
   else error='Unknown port service.';
  }
  else if(m.type==='upgrade'){
   var fitting=m.fitting===undefined?'hull':m.fitting;
   if(!Object.prototype.hasOwnProperty.call(FITTINGS,fitting))error='Unknown ship fitting.';
   else if(!s.anchored||!near(s,'port'))error='Upgrade at a port.';
   else{var def=FITTINGS[fitting],level=s.upgrades[fitting]||0,cost=def.cost*(level+1);if(level>=def.max)error='This fitting is fully upgraded.';else if(s.gold<cost)error='Need '+cost+' gold.';else{s.gold-=cost;s.upgrades[fitting]=level+1;if(fitting==='hull'){s.maxHull+=25;s.hull=s.maxHull;}xp(s,100);log(s,w.time,'Shipwright',def.name+' fitted: level '+(level+1)+'.','reward');}}
  }
  else if(m.type==='mission'){
   if(!Object.prototype.hasOwnProperty.call(BOOK,m.id))error='Unknown contract.';
   else if(m.id!=='daily'&&s.missionsDone.indexOf(m.id)>=0)error='This contract has already been paid.';
   else if(s.mission)error='Finish or abandon the current contract.';
   else{var def=BOOK[m.id],port=near(s,'port'),day=Math.floor(w.time/240);
    if(def.port&&(!s.anchored||port?.id!==def.port))error='Accept this faction contract while anchored at its port.';
    else if(m.id==='daily'&&(!s.anchored||!port))error='Pick up the daily job at either port.';
    else if(m.id==='daily'&&s.dailyDone.indexOf(day)>=0)error='Today’s port job is already paid. Return next sea day.';
    else{s.mission={id:def.id,title:def.title,reward:def.reward,start:s.kills};if(def.port)s.mission.destination=def.port;if(m.id==='condemned')voyageStage(s.mission,0);if(m.id==='daily'){s.mission.day=day;s.mission.destination=port.id==='saltwick'?'gallows':'saltwick';}log(s,w.time,'Contract',s.mission.title+' accepted.','travel');}
   }
  }
  else if(m.type==='abandon'){if(s.mission?.ambusher){var ambusher=s.mission.ambusher;w.raiders=w.raiders.filter(function(e){return e.id!==ambusher;});}s.mission=null;}
  else if(m.type==='standing'){
   var rule=m.rule,value=m.value;
   if(rule==='repairAt'&&[50,75,90].indexOf(value)>=0)s.standing.repairAt=value;
   else if(rule==='restAt'&&[60,70,85].indexOf(value)>=0)s.standing.restAt=value;
   else if((rule==='avoidStorm'||rule==='autoFire')&&typeof value==='boolean')s.standing[rule]=value;
   else error='Unknown standing order or value.';
   if(!error){s.crew.forEach(function(c){c.orderRevision++;});coordinate(w,s);log(s,w.time,'Orders book','Standing orders updated.');}
  }
  else if(m.type==='habit'){
   var c=s.crew.filter(function(c){return c.id===m.crewId;})[0];
   if(!c)error='Unknown crew member.';
   else if(m.action==='prefer'&&(m.task==='auto'||c.ordinary.indexOf(m.task)>=0)){c.orderRevision++;c.preferred=m.task;c.reason='Preferred duty updated in the orders book.';}
   else if(m.action==='forget'&&TASKS.indexOf(m.task)>=0){c.orderRevision++;delete c.preferences[m.task];Object.keys(c.contextPreferences).forEach(function(k){delete c.contextPreferences[k][m.task];});log(s,w.time,c.name.split(' ')[0],'Clean slate on '+m.task+', Captain.');}
   else if(m.action==='discourage'){if(w.time-(c.lastFeedback===undefined?-999:c.lastFeedback)<15)error='Give the sailor a watch before more feedback.';else{c.lastFeedback=w.time;c.orderRevision++;c.trust=clamp(c.trust-1,0,100);c.preferences[c.task]=clamp((c.preferences[c.task]||0)-.5,-3,6);learn(w,s,c,c.task,-.5);log(s,w.time,c.name.split(' ')[0],'Understood. Less of that in this situation.');}}
   else error='Unknown habit change.';
  }
  else if(m.type==='praise'){var c=s.crew.filter(function(c){return c.id===m.crewId;})[0];if(!c)error='Unknown crew.';else if(w.time-(c.lastPraise===undefined?-999:c.lastPraise)<15)error='Give them a watch to earn it.';else{c.lastPraise=w.time;c.orderRevision++;c.trust=clamp(c.trust+2,0,100);learn(w,s,c,c.task,.2);c.preferences[c.task]=clamp((c.preferences[c.task]||0)+.35,0,6);s.morale=clamp(s.morale+1,0,100);log(s,w.time,c.name.split(' ')[0],'I’ll remember that, Captain.');}}
  else if(m.type.indexOf('mod.')===0)error=workshopCommand(w,s,m,ctx);
  else if(m.type!=='sync')error='Unknown command.';
  if(error)return {ok:false,error:error};mission(w,s);progress(w,s);s.crew.forEach(function(c){c.allowedTasks=available(w,s,c);});return result(ctx,w);
 },
 onTick:function(ctx){var w=ctx.sessionState;migrate(w);resumeEconomy(w,ctx);var now=ctx.now-(ctx.pausedMs||0),dt=clamp((now-w.lastTick)/1000,0,2);w.lastTick=now;tick(w,dt,ctx.random);return result(ctx,w);}
};
/* Paid Pluck orders reach the authority only through ctx.pluckOrders, which the
   platform fills from its own order rows (spec: pull with acknowledgement).
   An order is acknowledged in the same result that applies it, so applying and
   acknowledging commit together. Owned designs live in playerStates[userId]
   so a paid cosmetic follows the captain to every sea. */
globalThis.game.pluckOrders=true;
function wardrobeOf(s){
 var k=workshop(s),owned=k.designs.filter(function(d){return d.status==='owned'&&d.orderId;}).slice(-40).map(function(d){return {orderId:d.orderId,kind:d.kind,spec:d.spec,name:d.name,describe:d.describe,designer:d.designer,targetId:d.targetId,item:d.item,price:d.price,paidAt:d.paidAt};});
 function ref(id){var d=findDesign(s,id);return d&&d.status==='owned'?d.orderId:'';}
 var look={};Object.keys(k.look).forEach(function(kind){var r=ref(k.look[kind]);if(r)look[kind]=r;});
 var outfits={};Object.keys(k.outfits).forEach(function(cid){Object.keys(k.outfits[cid]).forEach(function(kind){var r=ref(k.outfits[cid][kind]);if(r){outfits[cid]=outfits[cid]||{};outfits[cid][kind]=r;}});});
 return {version:1,owned:owned,look:look,outfits:outfits,delivered:Object.keys(k.delivered).slice(-200)};
}
function importWardrobe(w,s,doc){
 if(!doc||typeof doc!=='object'||!Array.isArray(doc.owned))return;var k=workshop(s),byOrder={};
 k.designs.forEach(function(d){if(d.orderId)byOrder[d.orderId]=d;});
 (Array.isArray(doc.delivered)?doc.delivered:[]).forEach(function(id){if(typeof id==='string'&&!own(k.delivered,id))k.delivered[id]={at:w.time,item:'',designId:'',imported:true};});
 doc.owned.forEach(function(o){
  if(!o||typeof o.orderId!=='string'||byOrder[o.orderId]||!own(MOD_KINDS,o.kind))return;var spec=modSpec(o.kind,o.spec);if(!spec)return;
  var target=MOD_KINDS[o.kind].slot==='crew'?(crewById(s,o.targetId)?o.targetId:''):'';if(MOD_KINDS[o.kind].slot==='crew'&&!target)return;
  var d={id:'d'+(k.next++),kind:o.kind,spec:spec,name:modName(o.kind,spec),describe:modDescribe(o.kind,spec),designer:own(MOD_TASTE,o.designer)?o.designer:'peg',targetId:target,item:MOD_KINDS[o.kind].item,price:MOD_KINDS[o.kind].price,status:'owned',orderId:o.orderId,paidAt:Number(o.paidAt)||0,createdAt:w.time,source:'wardrobe'};
  k.designs.push(d);byOrder[o.orderId]=d;
 });
 function find(orderId){return typeof orderId==='string'&&byOrder[orderId]?byOrder[orderId]:null;}
 if(doc.look&&typeof doc.look==='object')Object.keys(doc.look).forEach(function(kind){var d=find(doc.look[kind]);if(d&&d.kind===kind&&!k.look[kind])k.look[kind]=d.id;});
 if(doc.outfits&&typeof doc.outfits==='object')Object.keys(doc.outfits).forEach(function(cid){if(!crewById(s,cid))return;var o=doc.outfits[cid]||{};Object.keys(o).forEach(function(kind){var d=find(o[kind]);if(d&&d.kind===kind&&d.targetId===cid){k.outfits[cid]=k.outfits[cid]||{};if(!k.outfits[cid][kind])k.outfits[cid][kind]=d.id;}});});
}
function settlePlatform(ctx,res){
 if(!res||!res.ok||!res.sessionState||!res.sessionState.ships)return res;
 var w=res.sessionState,states=ctx.playerStates&&typeof ctx.playerStates==='object'?ctx.playerStates:{},changed=false,acks=[];
 (ctx.players||[]).forEach(function(p){var s=own(w.ships,p.id)?w.ships[p.id]:null;if(!s)return;var doc=own(states,p.id)&&states[p.id]?states[p.id].wardrobe:null;if(doc){var n=workshop(s).designs.length;importWardrobe(w,s,doc);if(workshop(s).designs.length!==n)changed=true;}});
 (Array.isArray(ctx.pluckOrders)?ctx.pluckOrders:[]).slice(0,20).forEach(function(o){
  if(!o||typeof o.id!=='string'||typeof o.userId!=='string'||!own(w.ships,o.userId))return;
  if(platformPluckOrder(w,{id:o.id,userId:o.userId,itemKey:o.itemKey,status:'paid'}))changed=true;
  acks.push(o.id);
 });
 var docs={},anyDoc=false;
 (ctx.players||[]).forEach(function(p){var s=own(w.ships,p.id)?w.ships[p.id]:null;if(!s)return;var before=own(states,p.id)&&states[p.id]?states[p.id]:null,wr=wardrobeOf(s);
  if(!before||JSON.stringify(before.wardrobe||null)!==JSON.stringify(wr)){var doc={};if(before)Object.keys(before).forEach(function(key){doc[key]=before[key];});doc.wardrobe=wr;docs[p.id]=doc;anyDoc=true;}});
 if(changed&&ctx.players){var fresh=result(ctx,w);res.broadcast=fresh.broadcast;}
 if(acks.length)res.pluckOrdersDelivered=acks;
 if(anyDoc){res.playerStates=res.playerStates||{};Object.keys(docs).forEach(function(id){res.playerStates[id]=docs[id];});}
 return res;
}
['createSession','onMembershipChange','onPlayerMessage','onTick'].forEach(function(name){var inner=globalThis.game[name];globalThis.game[name]=function(ctx){return settlePlatform(ctx,inner(ctx));};});

