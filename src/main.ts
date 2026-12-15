import { showCursor } from "./cursor.js";
import { localizedStyle as __l10nStyle } from "./l10n/font.js";
import { localizedDrawOptions as __l10nDrawOptions } from "./l10n/font.js";
import { withLanguageRender as __l10nRender } from "./l10n/menu.js";
// localization-runtime:attached
import { localizedFont as __l10nFont, setLocalizedStyles as __l10nStyles } from "./l10n/font.js";
import { openLocalizedOptions as __l10nOptions } from "./l10n/menu.js";
// display-localization:attached
import { localizedText as __displayText, localizedOptions as __displayOptions, preserveUserText as __keepDisplayText } from "./l10n/text.js";
import { frame, onStart, onRender, onUpdate, onQuit, onSuspend, onResume, files, runtime } from 'starhermit:engine';
import {scene,renderer,Color,AmbientLight,DirectionalLight,HemisphereLight,PerspectiveCamera,Group,Vector3,Fog,TextureLoader,ACESFilmicToneMapping,PCFShadowMap} from 'starhermit:scene';
import { onAction, onWheel, onPointerButton, onPointerMove, buttons, isDown } from 'starhermit:input';
import { authority } from 'starhermit:script';
import { storage } from 'starhermit:storage';
import * as platform from 'starhermit:platform';
import * as ui from 'starhermit:ui';
import * as draw from 'starhermit:draw';
import {FontFace,fonts} from 'starhermit:canvas';
import {commission,commissions,plucksReady,plucksStatus,openApproval,openWallet,walletReady} from './plucks.js';
import {describeDesign} from './brain/policy.js';
import {CrewVoice} from './crew-voice.js';
import {cue,soundSettings,initAudio,audioUpdate,audioStatus,audioSuspend,audioResume} from './sound.js';
import {audioEvents} from './audio-events.js';
import {seaChart} from './charts.js';
import {combatUpdate,combatLabels,cameraShake,inBattle} from './combat.js';
import {animateCrew} from './crew.js';
import {buildIslands,animateIslands,jobSite,jobSites,siteLabel} from './islands.js';
import {createSeaLife,animateSeaLife,animateUndertow} from './sealife.js';
// Other captains' crews are private; their decks show a plausible watch.
const PEER_CREW={crew:[{task:'helm'},{task:'lookout'},{task:'guns'}]},NPC_CREW={crew:[{task:'helm'},{task:'lookout'},{task:'guns'}]};
import {applyLook,box,mat,crewDoll,makeLongboat,shipModel,createOcean,setShoals,animateEnvironment,animateShip,setWakes,oceanWakeData} from './visuals.js';
import {MaritimeGraphics} from './render/graphics.js';
import {maritimeVolumes} from './render/volumes.js';
import { BrowserBrain } from './brain/browser.js';
import { LOADS, LOAD_ORDER, loadSetting } from './brain/policy.js';
import { METRES, bearing, compass, clock, daylight, windSpeed, boatProgress } from './navigation.js';

import {loadMaritimeKernel} from './maritime-kernel.js';
import {MaritimeMotion} from './maritime-motion.js';

// The renderer, input, UI, storage, practice authority and online sockets are
// all the real StarHermit host API. No browser-only replacement renderer.
const C={ink:'#102d34',panel:'#12323b',cream:'#f1e6ca',gold:'#e6c47e',muted:'#acc1b9',edge:'#5d7a77',red:'#e9927a',green:'#a8cea0',brass:'#b99b57',teak:'#102b34',parchment:'#ead9b1',tar:'#142e32'};
const taskNames:any={helm:'Helm',lookout:'Lookout',guns:'Guns',repair:'Repair',cook:'Galley',forage:'Forage',rest:'Rest'};
const dirs=['prosper','explore','hunt','survive'];
const dirNames=['Make our fortune','See what’s out there','Hunt the bastards','Keep everyone alive'];
let shipNameDraft='',activeSession='',state:any=null,channel:any=null,online=false,network='Local practice · saved on device',me='captain-local';
let selectedPlace='mossjaw',selectedCrew='peg',selectedEnemy='redwake',panel='',tab='voyage',zoom=0,targetZoom=0,deck=0;
let notice='',noticeTime=0,elapsed=0,saveClock=0,orderText='',issuer=0,override=false,job=0,party=['peg','pip'];
let room:any=null,roomSocket:any=null,roomsList:any[]=[],sessionList:any[]=[],joinCode='',worldName='The Quarrelsome Sea',worldPublic=false,delegate='',endpoint='http://127.0.0.1:8080/v1',model='smollm2-135m',apiKeyEnv='',brainMode=0;
let brainConfigs:any=storage.getJson('crew-brains')||{};
// Legacy "tiny" entries configured the localhost launcher. They now select
// the browser default; external endpoints remain an explicit provider.
for(const id of Object.keys(brainConfigs))if(brainConfigs[id]?.mode==='tiny')brainConfigs[id]={mode:'browser'};
let effectsOn=storage.getJson('sound-effects')!==false,seaOn=storage.getJson('sea-ambience')===true,musicOn=storage.getJson('soundtrack-enabled')!==false;
let musicVolume=Number(storage.getJson('music-volume')??.35),effectsVolume=Number(storage.getJson('sfx-volume')??.65);
const browserBrain=new BrowserBrain(),crewVoice=new CrewVoice();
let crewVoicesOn=storage.getJson('crew-voices')!==false;
browserBrain.setLoad(loadSetting(storage.getJson('brain-cpu-load')));
function saveSoundSettings(){storage.setJson('crew-voices',crewVoicesOn);storage.setJson('sound-effects',effectsOn);storage.setJson('sea-ambience',seaOn);storage.setJson('soundtrack-enabled',musicOn);storage.setJson('music-volume',musicVolume);storage.setJson('sfx-volume',effectsVolume);soundSettings(effectsOn,seaOn,musicOn,musicVolume,effectsVolume);crewVoice.settings(crewVoicesOn,effectsVolume);}
function changeVolume(music:boolean,delta:number){if(music)musicVolume=Math.max(0,Math.min(1,Math.round((musicVolume+delta)*100)/100));else effectsVolume=Math.max(0,Math.min(1,Math.round((effectsVolume+delta)*100)/100));saveSoundSettings();}
function brainLoadControl(){
 ui.label(__displayText('Browser brain CPU usage'),{size:12,color:C.gold,weight:'bold'});
 const selected=LOAD_ORDER.indexOf(browserBrain.load);
 const option=ui.select(__displayText('CPU usage · shared by all browser brains'),selected,
  __displayOptions(LOAD_ORDER.map(i=>LOADS[i].name)));
 if(option!==selected){
  const load=LOAD_ORDER[option];
  browserBrain.setLoad(load);
  storage.setJson('brain-cpu-load',load);
 }
 ui.paragraph(__displayText('All browser brains share one inference lane. High targets 75% of one core. Maximum runs up to 16 ms of inference per update with no added idle time. Inference pauses when hidden.'),dialogWidth,{size:11});
}

let labelHits:any[]=[],mobilePanel=false,dialogWidth=530;
const camera=new PerspectiveCamera(45,16/9,.1,2500);
renderer.camera=camera;scene.background=new Color('#92bbb3');scene.fog=new Fog('#92bbb3',850,1650);
const sun=new DirectionalLight('#ffe8bb',1.35*Math.PI);sun.position.set(-20,45,15);const ambient=new AmbientLight('#b3d7d2',.8*Math.PI);const hemisphere=new HemisphereLight('#b3d9de','#6c6247',.55*Math.PI);scene.add(sun,sun.target,ambient,hemisphere);
renderer.antialias='fxaa';renderer.toneMapping=ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.shadowMap.enabled=true;renderer.shadowMap.type=PCFShadowMap;sun.castShadow=true;sun.shadow.mapSize=1024;sun.shadow.bias=-.0003;sun.shadow.normalBias=.12;sun.shadow.radius=2;
let headingFont='serif';let welcomeArt:any=null,crewArt:any=null;new TextureLoader().load('assets/art/quarrelsome-sea.png',texture=>{welcomeArt=texture;});new TextureLoader().load('assets/art/crew-portraits.png',texture=>{crewArt=texture;});
function portrait(c:any,size=36){const i=['morrow','brisk','fuse','peg','tallow','pip'].indexOf(c.id);if(crewArt&&i>=0)ui.style(__l10nStyle({radius:5,border:{width:1,color:C.brass}})).image(__displayText(c.name+' portrait'),crewArt,{width:size,height:size},{min:[i%3/3,Math.floor(i/3)/2],max:[(i%3+1)/3,(Math.floor(i/3)+1)/2]});else ui.label(__displayText('●'),{color:c.color,size:18});}
const places:any[]=[
 {id:'saltwick',name:'Saltwick',kind:'port',x:-22,z:8,tag:'A respectable den of thieves'},
 {id:'mossjaw',name:'Mossjaw Cay',kind:'island',x:12,z:17,tag:'Timber, treasure & terrible mosquitoes',jobs:['timber','treasure','forage','herbs']},
 {id:'gallows',name:'Gallows Reach',kind:'port',x:25,z:-19,tag:'Rum dear. Manners optional.'},
 {id:'rattle',name:'Rattlebone Isle',kind:'island',x:-22,z:-23,tag:'Dead men tell excellent directions',jobs:['timber','treasure','ruins']},
 {id:'wreck',name:'The Crooked Wreck',kind:'wreck',x:32,z:23,tag:'Salvage for the morally flexible',jobs:['salvage']},
 {id:'brasshaven',name:'Brasshaven',kind:'port',x:-44,z:36,tag:'Canvas, foundries and ambitious invoices'},
 {id:'winterwake',name:'Winterwake',kind:'port',x:38,z:-45,tag:'Cold water. Warm purses.'},
 {id:'cinder',name:'Cinder Shoal',kind:'island',x:48,z:-2,tag:'Black sand and a sailor’s buried wages',jobs:['treasure','powder','forage']},
 {id:'whisper',name:'Whispering Key',kind:'island',x:-45,z:-38,tag:'A grove that remembers every visitor',jobs:['timber','herbs','ruins']}
];
const JOB_TEXT:any={timber:'Chop timber · 25–45 wood',treasure:'Seek treasure · 75 safe, up to 200 risky',salvage:'Salvage wreck · shot and timber',forage:'Hunt & gather · provisions and spirit',herbs:'Gather herbs · medicine crates, eases injuries',powder:'Dig saltpetre · 14–30 shot',ruins:'Explore ruins · renown, relics and gold'};
buildIslands(places);scene.traverse((o:any)=>{if(o.castShadow)o.layers.enable(1);});const {sea}=createOcean(places);createSeaLife();
const graphics=new MaritimeGraphics(places,sea,oceanWakeData.wakes,oceanWakeData.crumbs,oceanWakeData.shoals,sun,ambient,hemisphere);
const ships:any={};
let longboat:any=null,shoreParty:any=null,snapshotAt=0,frameDt=1/60,orbitYaw=0,orbitPitch=0,orbiting:{x:number,y:number,moved:number}|null=null;
const motion=new MaritimeMotion(),poses=motion.poses;
function buildShip(id:string,enemy=false){const obj=shipModel(enemy);obj.g.userData.waterCaster=true;obj.g.traverse((o:any)=>{if(o.castShadow)o.layers.enable(1);});scene.add(obj.g);ships[id]=obj;return obj;}
function flash(text:string){notice=text;noticeTime=7;}
function command(c:any){if(!channel||!channel.sendCommand(c))flash('The channel is busy. Try again in a moment.');}
function got(data:any){if(!data)return;if(data.type==='snapshot'&&!online){lastSnapshot=data.world;storage.setJson('practice-world',lastSnapshot);return;}if(data.type!=='state')return;const oldDelegate=state?.myShip?.delegate;for(const event of audioEvents(state,data))cue(event);if(data.myShip)crewVoice.observe(data.myShip,state?.myShip?.id!==data.myShip.id,data.banterQuiet===true);if(!state&&data.myShip)console.info('Authoritative ship ready: '+data.myShip.crew.length+' crew.');state=data;snapshotAt=elapsed;if(state.myShip&&oldDelegate!==state.myShip.delegate)delegate=state.myShip.delegate||'';}
function watch(c:any){c.on('game',got);c.on('error',(e:any)=>flash(String(e)));c.on('open',()=>c.sendCommand({type:'sync'}));c.on('stopped',(e:any)=>{network='Disconnected · '+e;flash('Connection ended: '+e+'. Open World to reconnect.');});}
function local(){if(roomSocket){roomSocket.close();roomSocket=null;}room=null;if(channel)channel.close();state=null;crewVoice.reset();shipNameDraft='';online=false;me='captain-local';const saved:any=storage.getJson('practice-world');channel=authority('server.js',{context:{sessionId:'brine-local',players:[{id:me,name:'Captain'}],sessionState:saved||null},rate:4});watch(channel);network='Local practice · saved on device';}
function connect(id:string){activeSession=id;if(channel)channel.close();state=null;crewVoice.reset();shipNameDraft='';me=platform.player()?.userId||'';online=true;channel=platform.connectGame(id);watch(channel);network='StarHermit · connecting';channel.on('open',()=>{network='StarHermit · persistent world';});channel.on('disconnected',()=>{network='Reconnecting to StarHermit…';});}
async function listWorlds(){try{sessionList=await platform.sessions.list();roomsList=await platform.rooms.browse({inProgress:true});}catch(e){flash(String(e));}}
async function makeWorld(){try{if(roomSocket){roomSocket.close();roomSocket=null;}room=await platform.rooms.create({name:worldName.trim()||'The Quarrelsome Sea',teamCount:1,seatsPerTeam:8,isVisible:worldPublic,metadata:{oceanKeepsTime:worldPublic},joinInProgress:true,backfillAiPlayers:0});room=await platform.rooms.open(room.id);roomSocket=platform.rooms.connect(room.id);roomSocket.on('roster',(r:any)=>{if(!room||r.id!==room.id)return;room=r;if(r.gameSessionId&&(!online||activeSession!==r.gameSessionId))connect(r.gameSessionId);});room=await platform.rooms.start(room.id);if(room.gameSessionId)connect(room.gameSessionId);}catch(e){flash(String(e));}}
async function joinWorld(){try{if(roomSocket){roomSocket.close();roomSocket=null;}room=await platform.rooms.joinByCode(joinCode.trim());roomSocket=platform.rooms.connect(room.id);roomSocket.on('roster',(r:any)=>{if(!room||r.id!==room.id)return;room=r;if(r.gameSessionId&&(!online||activeSession!==r.gameSessionId))connect(r.gameSessionId);});if(room.gameSessionId)connect(room.gameSessionId);else flash('Joined. Waiting for the host to start this sea.');}catch(e){flash(String(e));}}
async function joinOpenWorld(){try{if(roomSocket){roomSocket.close();roomSocket=null;}const found=await platform.rooms.quickJoin({includeInProgress:true});if(!found){flash('No listed sea has an open berth. Create one or join by code.');return;}room=found;if(roomSocket)roomSocket.close();roomSocket=platform.rooms.connect(room.id);roomSocket.on('roster',(r:any)=>{if(!room||r.id!==room.id)return;room=r;if(r.gameSessionId&&(!online||activeSession!==r.gameSessionId))connect(r.gameSessionId);});if(room.gameSessionId)connect(room.gameSessionId);else flash('Joined an open sea. Waiting for its captain to start.');}catch(e){flash(String(e));}}
function updateBrainFields(){const c=brainConfigs[selectedCrew]||{};endpoint=c.base_url||'http://127.0.0.1:8080/v1';model=c.model||'smollm2-135m';apiKeyEnv=c.api_key_env||'';brainMode=c.mode==='endpoint'?1:0;}
function saveBrain(){browserBrain.cancel();brainConfigs[selectedCrew]=brainMode?{mode:'endpoint',base_url:endpoint,model,api_key_env:apiKeyEnv}:{mode:'browser'};storage.setJson('crew-brains',brainConfigs);flash(brainMode?'Endpoint saved. Export it for the companion officer.':'Browser brain saved · '+LOADS[browserBrain.load].name+'.');}
function exportBrains(){saveBrain();files.saveAs('crew-brains.json',JSON.stringify({schema:1,default:{mode:'browser'},browser_cpu:LOADS[browserBrain.load].name,crew:brainConfigs},null,2),{type:'application/json'}).catch(e=>flash(String(e)));}
function meter(name:string,v:number,max:number,color:string,width=215){ui.row(name,()=>{ui.label(__displayText(name),{color:C.muted,size:11});ui.spacer();ui.label(__displayText(Math.round(v)+' / '+max),{size:11,color});},{width});ui.style(__l10nStyle({parts:{fill:{background:color},track:{background:'#3a2716'}},height:5})).progress(v/max,width);}
function button(label:string,fn:()=>void,selected=false,disabled=false){if(ui.style(__l10nStyle(selected?'gold':'soft')).button(__displayText(label),{selected,disabled}))fn();}
function wideButton(label:string,fn:()=>void,selected=false){if(ui.style(__l10nStyle({width:dialogWidth})).button(__displayText(label),{selected,content:()=>ui.paragraph(__displayText(label),dialogWidth-24,{size:12})}))fn();}
let workshopKind='sail',workshopCrew=0,workshopFor=0,preview:any=null;
// A preview is drawn only on this captain's screen and never sent anywhere.
function previewLook(look:any){
 if(!preview||elapsedNow()>preview.until)return look;const d=preview.design,out:any={...(look||{}),crew:{...(look?.crew||{})}};
 if(state.workshop?.kinds?.[d.kind]?.slot==='crew')out.crew[d.targetId]={...(out.crew[d.targetId]||{}),[d.kind]:{kind:d.kind,spec:d.spec}};else out[d.kind]={kind:d.kind,spec:d.spec,name:d.name};
 return out;
}
function elapsedNow(){return performance.now()/1000;}
function workshopPanel(s:any){
 const t=state.workshop,k=s.workshop||{designs:[]},names=s.crew.map((c:any)=>c.name.split(' ')[0]);if(!t)return;
 ui.paragraph(__displayText('Your crew sketch improvements for the ship and each other. Each sailor has their own taste, and their brain picks a favourite sketch. A commission costs Plucks, StarHermit’s currency, and you approve every spend on your StarHermit dashboard. The game can only ask.'),dialogWidth,{size:12});
 const note=plucksStatus(online);if(note)ui.style(__l10nStyle({text:{color:C.gold}})).paragraph(__displayText(note),dialogWidth,{size:11});
 ui.row('Wallet',()=>{button('Get Plucks on StarHermit',()=>openWallet(),false,!walletReady());},{spacing:6});
 if(k.brief){const c=s.crew.find((x:any)=>x.id===k.brief.crewId);ui.heading(__displayText((c?.name.split(' ')[0]||'Crew')+' is sketching '+(t.kinds[k.brief.kind]?.label||'').toLowerCase()),{size:16});
  ui.paragraph(__displayText('Their pick lands in '+Math.max(0,Math.ceil(k.brief.decideBy-state.time))+'s. You may choose for them:'),dialogWidth,{size:11});
  k.brief.candidates.forEach((spec:any,i:number)=>wideButton((i+1)+'. '+describeDesign(t,k.brief.kind,spec),()=>command({type:'mod.pick',briefId:k.brief.id,index:i})));}
 else{
  ui.heading(__displayText('Ask for a sketch'),{size:16});
  const kinds=Object.keys(t.kinds);for(const slot of ['ship','crew'])ui.row('Design kind '+slot,()=>{for(const id of kinds.filter(k=>t.kinds[k].slot===slot))button(t.kinds[id].label+' · '+t.kinds[id].price+' PLK',()=>workshopKind=id,workshopKind===id);},{spacing:5});
  ui.row('Designer',()=>{names.forEach((n:string,i:number)=>button(n,()=>workshopCrew=i,workshopCrew===i,s.crew[i].away));},{spacing:5});
  const crewItem=t.kinds[workshopKind]?.slot==='crew';
  if(crewItem)ui.row('Made for',()=>{names.forEach((n:string,i:number)=>button(n,()=>workshopFor=i,workshopFor===i));},{spacing:5});
  button('Ask '+names[workshopCrew]+' to sketch it',()=>command({type:'mod.commission',crewId:s.crew[workshopCrew].id,kind:workshopKind,targetId:crewItem?s.crew[workshopFor].id:''}),true);
 }
 ui.heading(__displayText('Sketches & commissions'),{size:16});
 if(!k.designs.length)ui.paragraph(__displayText('No sketches yet. Idle crew at anchor volunteer ideas now and then.'),dialogWidth,{size:11});
 for(const d of k.designs.slice().reverse()){
  const by=s.crew.find((c:any)=>c.id===d.designer),target=d.targetId?s.crew.find((c:any)=>c.id===d.targetId):null,worn=d.status==='owned'&&(d.targetId?k.outfits?.[d.targetId]?.[d.kind]===d.id:k.look?.[d.kind]===d.id);
  ui.label(__displayText(d.name+(target?' · for '+target.name.split(' ')[0]:'')+' · '+(worn?'in use':d.status==='owned'?'owned':d.status==='ordered'?'awaiting approval':d.price+' PLK')),{size:13,color:d.status==='owned'?C.green:C.cream});
  ui.style(__l10nStyle({text:{color:C.muted}})).paragraph(__displayText('By '+(by?.name||'the crew')+': '+d.describe+'.'),dialogWidth,{size:11});
  const pending=commissions[d.id];if(pending&&d.status!=='owned'&&(d.status==='ordered'||pending.status!=='pending'))ui.style(__l10nStyle({text:{color:C.gold}})).paragraph(__displayText(pending.message),dialogWidth,{size:11});
  ui.row('Design '+d.id,()=>{
   if(d.status!=='owned')button(preview?.design?.id===d.id&&elapsedNow()<preview.until?'Previewing…':'Preview 30s',()=>{preview={design:d,until:elapsedNow()+30};panel='';});
   if(d.status==='draft'){button('Commission · '+d.price+' PLK',()=>{void commission(d,by?.name.split(' ')[0]||'Crew',command);},true,!plucksReady(online));button('Scrap',()=>command({type:'mod.discard',designId:d.id}));}
   if(d.status==='ordered'){button('Approve on StarHermit',()=>openApproval(d.orderId),true);button('Withdraw',()=>command({type:'mod.cancel',designId:d.id}));}
   if(d.status==='owned'&&!worn)button('Use this',()=>command({type:'mod.equip',designId:d.id}));
  },{spacing:5});
 }
}
function helmControls(){
 ui.grid('Manual helm',()=>{for(const item of [{label:'Port',turn:-1,throttle:1},{label:'Ahead',turn:0,throttle:1},{label:'Starboard',turn:1,throttle:1}]){const result=ui.widget(__displayText(item.label),{role:'button',size:{width:72,height:36},style:'soft',draw:(rect,style)=>draw.text(__displayText(item.label),rect.x+rect.width/2,rect.y+9*frame().scale,__l10nDrawOptions({size:12*frame().scale,color:style.colors.text,align:'center'}))});if(result.pressed||result.activated){touchTurn=item.turn;touchThrottle=item.throttle;}}button('Stop',()=>command({type:'helm-input',turn:0,throttle:0}));},{columns:dialogWidth<380?2:4,width:Math.min(dialogWidth,340),gap:5});
}
function steer(dt:number){
 helmClock+=dt;const s=state?.myShip;
 if(s?.controlMode!=='manual'||s.away||s.boarding){manualSending=false;return;}
 const turn=touchTurn||(!ui.capturingKeys()?Number(isDown('starboard'))-Number(isDown('port')):0),throttle=touchThrottle||(!ui.capturingKeys()&&isDown('sailahead')?1:0);
 if(helmClock>=.4&&(throttle||manualSending)){helmClock=0;command({type:'helm-input',turn,throttle});manualSending=!!throttle;}
}
function route(id:string){selectedPlace=id;command({type:'sail',destination:id});}
function openCrew(id:string){selectedCrew=id;panel='crew';updateBrainFields();}
function doOrder(task:string){command({type:'order',crewId:selectedCrew,task,issuer:issuer?'brisk':'morrow',override,note:orderText});}
function parseOrder(){
 const text=orderText.toLowerCase(),crew=state?.myShip?.crew||[];
 const match=crew.find((c:any)=>text.includes(c.name.split(' ')[0].toLowerCase())||text.includes(c.id));if(match)selectedCrew=match.id;
 let task='';for(const t of ['repair','guns','lookout','helm','cook','forage','rest'])if(text.includes(t))task=t;
 if(/patch|fix|hull/.test(text))task='repair';if(/fire|cannon|shoot/.test(text))task='guns';if(/sleep|nap/.test(text))task='rest';if(/sail|steer/.test(text))task='helm';if(/food|soup/.test(text))task='cook';
 if(!task){flash('Try “Peg, repair the hull”, “Fuse, guns” or “Pip, lookout”.');return;}doOrder(task);orderText='';
}
onStart(()=>{
  void loadMaritimeKernel();
  showCursor();files.fetch('assets/fonts/CormorantGaramond.ttf').then(()=>{fonts.add(new FontFace('Captain','assets/fonts/CormorantGaramond.ttf',{weight:'600'}));headingFont='Captain';__l10nStyles({heading:{text:{font:__l10nFont(headingFont),weight:'bold',color:'#f1e5c8'}}});}).catch(()=>{});initAudio();
 soundSettings(effectsOn,seaOn,musicOn,musicVolume,effectsVolume);crewVoice.settings(crewVoicesOn,effectsVolume);
 ui.setTheme({fontSize:13,headingSize:20,smallSize:11,padding:12,spacing:8,text:C.cream,muted:C.muted,panel:C.panel,control:'#23474b',hovered:'#3d675d',pressed:'#14363d',field:'#0d2933',accent:C.gold,focus:C.gold,outline:C.edge,radius:4});
 // Naval instruments: deep teal leather, aged brass and parchment cards.
 const edge={width:1,color:'#66857b'};
 __l10nStyles({
  '.woodbar':{background:{type:'linear',angle:180,stops:['#193b43','#0c2730']},border:{width:{bottom:2},color:{bottom:C.brass}},shadow:{x:0,y:3,blur:12,color:'#051b2599'}},
  '.woodstrip':{background:'#0d2c36eb',border:{width:{bottom:1},color:{bottom:'#63857b77'}}},
  '.deckbar':{background:{type:'linear',angle:180,stops:['#12343ded','#092630fa']},border:{width:{top:2},color:{top:C.brass}},shadow:{x:0,y:-4,blur:18,color:'#071d2977'}},
  panel:{background:{type:'linear',angle:140,stops:['#183c43f2','#0d2c36f5']},border:{width:1,color:'#819b8277'},radius:9,shadow:[{x:0,y:6,blur:20,color:'#06202b77'},{x:0,y:0,blur:0,spread:1,color:'#091f2877'}]},
  button:{padding:{top:9,bottom:9,start:12,end:12},radius:5,text:{size:12,color:C.cream},border:edge,background:{type:'linear',angle:180,stops:['#30554f','#1d3f44']},shadow:[{x:0,y:1,color:'#d6e7cf22',inset:true},{x:0,y:2,blur:3,color:'#06212a66'}],hovered:{background:'#3d675d',border:{color:C.gold}},pressed:{background:'#14363d'},transition:.12},
  '.gold':{background:{type:'linear',angle:180,stops:['#f1d59a','#d8b66e','#c49b53']},text:{color:'#173135',weight:'bold'},border:{color:'#a58548',width:1},shadow:[{x:0,y:1,color:'#fff6d399',inset:true},{x:0,y:2,blur:4,color:'#06202b77'}],hovered:{background:'#f4d99c'},selected:{background:{type:'linear',angle:180,stops:['#f1d59a','#d5ae66']},text:{color:'#173135'}}},
  '.soft':{background:'#23474bc9',border:{color:'#78927b88',width:1},selected:{background:'#3c5c52',border:{color:C.gold},text:{color:C.gold}}},
  '.flat':{background:'transparent',border:{width:{bottom:1},color:{bottom:'#829d8033'}},radius:0,shadow:[],text:{color:C.muted,size:12},hovered:{background:'#61877222',text:{color:C.gold}}},
  '.card':{background:[{type:'linear',angle:180,stops:['#ead9b1df','#d6c39cdd']},{image:'assets/parchment.png',size:'cover'}],border:{width:1,color:'#9e8a5d'},padding:12,radius:6,shadow:{x:0,y:3,blur:8,color:'#06202b66'},inside:{label:{text:{color:'#27413e'}},paragraph:{text:{color:'#31443c'}}}},
  dialog:{background:{type:'linear',angle:135,stops:['#1c4147','#102e39']},border:{width:2,color:'#c3a66b'},radius:10,width:620,padding:22,shadow:{x:0,y:12,blur:34,color:'#031b26cc'},parts:{backdrop:{background:'#031a26c9'}}},
  textField:{width:250,padding:10,border:{width:1,color:'#78927b'},radius:5,background:'#0d2933',text:{color:C.cream}},select:{width:235,border:{width:1,color:'#78927b'},radius:5,background:'#244b4e'},
  heading:{text:{font:__l10nFont(headingFont),weight:'bold',color:'#f1e5c8'}},
  '.toast':{background:'#e8d6adf5',border:{width:1,color:'#aa8b50'},radius:7,shadow:{x:0,y:5,blur:14,color:'#06202b88'}},
  '.tag':{background:'#10333ce8',border:{width:1,color:'#c6b57b66'},radius:5},
  '.chart':{background:'#103540',border:{width:1,color:'#a8935a99'},radius:7},
  '.instrument':{background:'#102f39d9',border:{width:1,color:'#a8935a77'},radius:7},
 });
 local();if(!storage.getJson('captain-welcomed')){panel='help';storage.setJson('captain-welcomed',true);}const launched=platform.launchContext();if(launched?.sessionId)connect(launched.sessionId);
});
onAction(e=>{if(!e.pressed||ui.capturingKeys())return;if(e.action==='zoomin')targetZoom=1;if(e.action==='zoomout'||e.action==='map')targetZoom=0;if(e.action==='takehelm')command({type:'helm-mode',mode:state?.myShip?.controlMode==='manual'?'course':'manual'});if(e.action==='anchor')command({type:'anchor'});if(e.action==='fire')command({type:'fire',target:selectedEnemy,ammunition:['round','chain','grape'][ammoType]});if(e.action==='fireport')broadside('port');if(e.action==='firestarboard')broadside('starboard');if(e.action==='crew')openCrew(selectedCrew);});
onWheel((_,dy)=>{if(!ui.pointerOver())targetZoom=Math.max(0,Math.min(1,targetZoom-dy*.15));});
// Middle-button drag orbits the camera around the ship; a middle click without dragging recentres it.
onPointerButton(e=>{if(e.button!==1)return;if(e.pressed){if(!ui.pointerOver())orbiting={x:e.x,y:e.y,moved:0};}else{if(orbiting&&orbiting.moved<4){orbitYaw=0;orbitPitch=0;}orbiting=null;}});
onPointerMove((x,y)=>{if(!orbiting)return;if(!(buttons()&2)){orbiting=null;return;}const f=frame(),k=1/Math.max(1,f.scale),dx=(x-orbiting.x)*k,dy=(y-orbiting.y)*k;orbiting.moved+=Math.abs(dx)+Math.abs(dy);orbitYaw-=dx*.008;orbitPitch=Math.max(-.5,Math.min(.75,orbitPitch+dy*.005));orbiting.x=x;orbiting.y=y;});
onPointerButton(e=>{if(e.pressed||e.button!==0||ui.pointerOver())return;for(const l of labelHits)if(e.x>=l.x&&e.x<=l.x+l.w&&e.y>=l.y&&e.y<=l.y+l.h){if(l.crew)openCrew(l.id);else selectedPlace=l.id;return;}});
onUpdate(dt=>{frameDt=Math.min(dt,.1);elapsed+=dt;audioUpdate(dt,state,zoom>.65);crewVoice.tick();noticeTime=Math.max(0,noticeTime-dt);zoom+=(targetZoom-zoom)*Math.min(1,dt*5);saveClock+=dt;if(saveClock>10&&state&&!online){saveClock=0;command({type:'snapshot'});}steer(dt);browserBrain.tick(state,brainConfigs,command,channel);});
onSuspend(()=>{touchTurn=0;touchThrottle=0;manualSending=false;audioSuspend();crewVoice.stop();browserBrain.suspend();});onResume(()=>{audioResume();browserBrain.resume();});
onQuit(()=>{graphics.dispose();if(state&&!online&&lastSnapshot)storage.setJson('practice-world',lastSnapshot);});
let lastSnapshot:any=null,helmClock=0,touchTurn=0,touchThrottle=0,ammoType=0,manualSending=false;
// The practice snapshot is reconstructed only from the authority's explicit
// private export; online session state never comes from device storage.
function labelAt(text:string,x:number,y:number,z:number,color:string,id?:string,crew=false){
 text=__displayText(text);
 const f=frame(),v=new Vector3(x,y,z).project(camera),px=(v.x+1)*f.width/2,py=(1-v.y)*f.height/2;
 if(px<20||px>f.width-20||py<(f.width/ui.preferences().scale<600?280*f.scale:100)||py>f.height-180)return;
 const limit=f.width-40*f.scale;let trimmed=false;while(text.length>3&&draw.measureText(__displayText(__keepDisplayText(text)),__l10nDrawOptions({size:12*f.scale})).width>limit){text=text.slice(0,-2);trimmed=true;}if(trimmed)text+='…';
 const width=draw.measureText(__displayText(__keepDisplayText(text)),__l10nDrawOptions({size:12*f.scale})).width;const safeX=Math.max(width/2+12*f.scale,Math.min(f.width-width/2-12*f.scale,px));
 draw.box(safeX-width/2-9*f.scale,py-6*f.scale,width+18*f.scale,27*f.scale,'tag');
 draw.text(__displayText(__keepDisplayText(text)),safeX,py,__l10nDrawOptions({size:12*f.scale,color,align:'center'}));
 if(id){const hit={x:safeX-width/2-9*f.scale,y:py-6*f.scale,w:width+18*f.scale,h:27*f.scale,id,crew};labelHits.push(hit);ui.target(__displayText(__keepDisplayText(text)),{x:hit.x,y:hit.y,width:hit.w,height:hit.h});}
}
function renderScene(){
 const f=frame(),s=state?.myShip;camera.aspect=f.width/Math.max(1,f.height);camera.updateProjectionMatrix();
 const allShips=state?state.ships.concat(state.raiders):[];
 const surfaceShips=allShips.filter((ship:any)=>ship.special!=='beast');
 const liveShips=surfaceShips.filter((ship:any)=>ship.hull>0);
 motion.smooth(allShips,frameDt);
 const shipPose=s?poses[s.id]||s:{x:0,z:0},focus={x:shipPose.x,z:shipPose.z};
 if(s?.away){const p=places.find(p=>p.id===s.away.place)!,dx=shipPose.x-p.x,dz=shipPose.z-p.z,d=Math.max(.1,Math.hypot(dx,dz)),move=boatProgress(state.time+Math.min(.3,elapsed-snapshotAt),s.away);const site=jobSite(p.id,s.away.job),sx=site?site.x/METRES:p.x+dx/d*2.2,sz=site?site.z/METRES:p.z+dz/d*2.2;focus.x+=(sx-shipPose.x)*move;focus.z+=(sz-shipPose.z)*move;}
 const foe=s&&!s.away&&inBattle(state,me)?battleTarget(s):null,foePose=foe&&(poses[foe.id]||foe);
 const p=s?.away&&places.find(p=>p.id===s.away.place),yaw=p?Math.atan2(shipPose.x-p.x,shipPose.z-p.z):Math.atan2(30,39);
 const [x,y,z,lookX,lookY,lookZ]=motion.view({focus,foeX:foePose?foePose.x-shipPose.x:0,
  foeZ:foePose?foePose.z-shipPose.z:0,hasFoe:!!foe,targetYaw:yaw,dt:frameDt,elapsed,
  zoom,deck,orbitYaw,orbitPitch,shake:cameraShake(),narrow:f.width/ui.preferences().scale<600,away:!!s?.away});
 camera.position.set(x,y,z);camera.lookAt(lookX,lookY,lookZ);camera.updateMatrixWorld();
 sea.visible=!(zoom>.6&&deck>0);
 animateEnvironment(elapsed,frameDt,focus);animateIslands(elapsed);
 if(!state)return;
 setShoals(state.shoals||[]);animateSeaLife(state.time+Math.min(.3,elapsed-snapshotAt),frameDt,focus,liveShips.map((ss:any)=>{const p=poses[ss.id]||ss;return {x:p.x*METRES,z:p.z*METRES,heading:p.heading||0,way:ss.anchored?0:Math.min(1,Math.hypot(ss.vx||0,ss.vz||0)/1.7)};}),state.shoals||[]);
 const storm=state.weather!=='Fair winds',light=daylight(state.time);
 graphics.begin(state.time,frameDt,camera,storm,zoom);
 const undertow=state.raiders.find((r:any)=>r.special==='beast'&&r.hull>0);
 animateUndertow(undertow,undertow&&(poses[undertow.id]||undertow),state.time);
 const all=surfaceShips,visible:any={};let clothBudget=graphics.profile.clothShips;
 for(const ss of all){
  const obj=ships[ss.id]||buildShip(ss.id,!!ss.npc);
  visible[ss.id]=true;
  obj.g.visible=ss.hull>0;
  const hullScale=ss.hullType==='runner'?.85:ss.hullType==='gunship'?1.18:1;
  obj.g.scale.set(hullScale,ss.special==='ghost'?.82:1,hullScale);
 }
 motion.hulls(liveShips,ships,graphics.water?.probe.poses,me,!!s?.away,frameDt,elapsed);
 for(const ss of liveShips){
  const obj=ships[ss.id],mine=ss.id===me,pose=poses[ss.id]||ss;
  const fire=mine?s.fire:ss.fire||0;for(let i=0;i<obj.flames.length;i++){const flame=obj.flames[i];flame.visible=fire>0&&!graphics.profile.fireVolumes;if(fire>0){flame.scale.y=(.35+Math.sin(elapsed*8+i)*.10)*Math.min(2,1+fire/60);flame.position.y=1.6+i*.12+Math.sin(elapsed*5+i)*.12;}}
  const cut=mine&&zoom>.6&&deck>0;maritimeVolumes.shipFire(ss.id,pose.x*METRES,pose.z*METRES,pose.heading||0,fire,!cut);
  const near=Math.hypot(pose.x*METRES-camera.position.x,pose.z*METRES-camera.position.z)<(zoom>.5?520:260);animateShip(obj,elapsed,!ss.anchored&&!cut,mine,light,{simulate:near&&clothBudget-->0,dt:frameDt,wind:state.wind||0,knots:state.windKnots||12,heading:pose.heading||0,speed:ss.anchored?0:Math.hypot(ss.vx||0,ss.vz||0)||(ss.npc?1.2:1.6),storm});if(!ss.npc)applyLook(obj,mine?previewLook(ss.look):ss.look,state.workshop?.palette);
  obj.rig.visible=!cut;obj.furl=obj.nextFurl;{for(const sail of obj.sails){sail.castShadow=graphics.profile.index>=4;if(sail.castShadow)sail.layers.enable(1);else sail.layers.disable(1);sail.visible=true;sail.material.hooks.uniforms.furl.value=obj.furl;}}obj.hull.visible=!cut;obj.guns.visible=cut&&deck===1;obj.hold.visible=cut;obj.section.visible=cut;
  for(let i=0;i<obj.dolls.length;i++){const d=obj.dolls[i],c=mine?s.crew[i]:null;d.visible=(mine?(!c||!c.away):i<3)&&(!cut||(deck===1?['guns','repair'].includes(c?.task):['cook','forage','rest'].includes(c?.task)));}
  animateCrew(obj,mine?s:ss.npc?NPC_CREW:PEER_CREW,elapsed+(mine?0:[...ss.id].reduce((a:number,ch:string)=>a+ch.charCodeAt(0),0)*1.7),frameDt,cut,deck);

 }
 for(const id of Object.keys(ships))if(!visible[id])ships[id].g.visible=false;
 setWakes(liveShips.filter((ss:any)=>!ss.anchored||ss.npc).map((ss:any)=>{const p=poses[ss.id]||ss,v=Math.hypot(ss.vx||0,ss.vz||0);return {id:ss.id,x:p.x*METRES,z:p.z*METRES,heading:p.heading||0,way:ss.npc?v/1.6:(ss.vx===undefined?.8:v/1.8),d:Math.hypot(p.x*METRES-camera.position.x,p.z*METRES-camera.position.z)};}).filter((w:any)=>w.way>.05).sort((a:any,b:any)=>a.d-b.d).slice(0,8),elapsed);
 combatUpdate(state,me,serverNow(),frameDt,poses,ships);
 graphics.finish(frameDt,elapsed,camera,focus,storm,state.wind||0,state.windKnots||12,zoom,!(zoom>.6&&deck>0),liveShips.map((ss:any)=>{const p=poses[ss.id]||ss;return {id:ss.id,x:p.x*METRES,z:p.z*METRES};}));
 if(s?.away){if(!longboat)longboat=makeLongboat();longboat.visible=true;const p=places.find(p=>p.id===s.away.place)!,time=state.time+Math.min(.3,elapsed-snapshotAt),move=boatProgress(time,s.away),pose=poses[s.id]||s,dx=pose.x-p.x,dz=pose.z-p.z,d=Math.max(.1,Math.hypot(dx,dz)),shore={x:p.x+dx/d*3.25,z:p.z+dz/d*3.25};
  longboat.position.set((pose.x+(shore.x-pose.x)*move)*METRES,-1.9,(pose.z+(shore.z-pose.z)*move)*METRES);longboat.rotation.y=Math.atan2(shore.x-pose.x,shore.z-pose.z)+(s.away.returnAt-time<5?Math.PI:0);
  for(const oar of longboat.userData.oars)oar.rotation.y=move<1?Math.sign(oar.position.x)*Math.sin(elapsed*5)*.5:0;
  if(!shoreParty){shoreParty=new Group();for(let i=0;i<2;i++){const doll=crewDoll(i?'#8aadaf':'#77a891',i+2);doll.scale.set(1.8,1.8,1.8);doll.position.set(i?1.4:-1.4,0,0);box(doll,.35,.6,0,.06,.8,.06,'#b69863');box(doll,.35,1,0,.35,.2,.1,'#788983');shoreParty.add(doll);}scene.add(shoreParty);}
  shoreParty.visible=move>=1;{const site=jobSite(p.id,s.away.job);if(site){shoreParty.position.set(site.x,site.y,site.z);shoreParty.rotation.y=Math.atan2(p.x*METRES-site.x,p.z*METRES-site.z)+Math.PI;}else shoreParty.position.set(p.x*METRES+dx/d*24,3,p.z*METRES+dz/d*24);}for(let i=0;i<2;i++){const doll=shoreParty.children[i];doll.rotation.z=Math.sin(elapsed*5+i)*.16;doll.userData.limbs[3].rotation.x=Math.sin(elapsed*5+i);}
  let rower=0;for(const child of longboat.children)if(child instanceof Group&&child.userData.uniform){child.visible=move<1;const c=s.crew.find((c:any)=>c.id===s.away.crewIds[rower++]);for(const part of child.userData.uniform as any[])part.material=mat(c?.color||'#77a891');const [legL,armL,legR,armR]=child.userData.limbs as any[];legL.rotation.x=legR.rotation.x=-1.3;armL.rotation.x=armR.rotation.x=-1.1+Math.sin(elapsed*5)*.55;}for(let i=0;i<2;i++){const c=s.crew.find((c:any)=>c.id===s.away.crewIds[i]);for(const part of shoreParty.children[i].userData.uniform)part.material=mat(c?.color||'#77a891');}
 }else{if(longboat)longboat.visible=false;if(shoreParty)shoreParty.visible=false;}

 labelHits=[];combatLabels((text,x,y,z,color)=>labelAt(text,x,y,z,color));if(zoom>=.65)for(const e of state.raiders)if(e.hull>0&&s&&Math.hypot(e.x-s.x,e.z-s.z)<30){const p=poses[e.id]||e;labelAt(e.name+' · '+(e.ai==='flee'?'fleeing':e.temper||'raider')+' · '+Math.round(e.hull/e.maxHull*100)+'%',p.x*METRES,26,p.z*METRES,e.aim?.target===me?C.red:C.cream,'');}if(s?.away&&zoom>.65&&shoreParty?.visible){labelAt(s.away.crewIds.map((id:string)=>s.crew.find((c:any)=>c.id===id)?.name.split(' ')[0]).join(' & ')+' · '+({timber:'Chopping timber',salvage:'Gathering salvage',treasure:'Seeking treasure',forage:'Hunting & gathering',herbs:'Gathering herbs',powder:'Digging saltpetre',ruins:'Exploring ruins'} as any)[s.away.job],shoreParty.position.x,shoreParty.position.y+6.5,shoreParty.position.z,C.gold);}
 // At anchor by an island, show what there is to do ashore; out at sea, mark fishing grounds.
 const ashore=s&&!s.away&&zoom>.65?landing(s):null;if(ashore)for(const site of jobSites(ashore.id))labelAt(siteLabel(site.job),site.x,site.y+7,site.z,C.cream);
 if(s&&zoom>.65)for(const q of state.shoals||[])if(Math.hypot(q.x-s.x,q.z-s.z)<22)labelAt(s.fishing?'Fish shoal · foragers catch ×3':'Fish shoal',q.x*METRES,3,q.z*METRES,C.green);
 if(zoom>=.35&&zoom<.65){for(const p of places)labelAt((p.kind==='port'?'⚓ ':'')+p.name,p.x*METRES,20,p.z*METRES,selectedPlace===p.id?C.gold:C.cream,p.id);for(const ss of state.raiders)if(ss.hull>0)labelAt(ss.name,(poses[ss.id]?.x||ss.x)*METRES,24,(poses[ss.id]?.z||ss.z)*METRES,C.red);}
 else if(s&&zoom>=.65){labelAt(s.name,shipPose.x*METRES,20,shipPose.z*METRES,C.gold);const speaking=crewVoice.speakingEntry,l=speaking??crewVoice.visibleLog(s.log).at(-1);if(l&&(speaking||state.time-l.at<8))labelAt(l.name+': '+(l.text.length>54?l.text.slice(0,l.text.lastIndexOf(' ',53)>20?l.text.lastIndexOf(' ',53):53)+'…':l.text),shipPose.x*METRES,14,shipPose.z*METRES+6,C.cream);}
}
function instruments(w:number,h:number,scale:number,mobile:boolean){
 const s=state?.myShip;if(!s)return;
 const narrow=w/scale<420,y=mobile?(narrow?230:192):137;draw.box((mobile?9:264)*scale,(y-6)*scale,(mobile?w/scale-18:350)*scale,49*scale,'instrument');
 ui.area({x:(mobile?14:270)*scale,y:y*scale,width:(mobile?w/scale-28:w/scale-585)*scale,height:50*scale},()=>ui.column('Navigation instruments',()=>{
  ui.label(__displayText('Day '+state.day+' · '+clock(state.time)+' · '+(daylight(state.time)>.1?'Daylight':'Night watch')),{size:11,color:C.cream});
  const heading=bearing(poses[s.id]?.heading||s.heading||0),wind=bearing((state.wind||0)+Math.PI);
  ui.label(__displayText('HDG '+Math.round(heading).toString().padStart(3,'0')+'° '+compass(heading)+' · Wind from '+compass(wind)+' '+(state.windKnots||windSpeed(state.time,state.weather!=='Fair winds'))+' kn'),{size:10,color:C.gold});
 },{spacing:3}));
 if(zoom<.35)return;
 const size=narrow?100:132,x=(mobile?w/scale-size-14:w/scale-305-size)*scale,my=(h/scale-180-size)*scale,k=size/132*scale;
 draw.box(x,my,size*scale,size*scale,'tag');draw.text(__displayText('N ↑  ·  SEA MAP'),x+8*k,my+5*k,__l10nDrawOptions({size:10*k,color:C.gold}));
 const point=(p:any)=>({x:x+(66+p.x*.78)*k,y:my+(74+p.z*.78)*k});
 const own=point(poses[s.id]||s),destination=places.find(p=>p.id===s.destination);
 if(destination){const to=point(destination);draw.line(own.x,own.y,to.x,to.y,C.gold,1);}
 for(const p of places){const at=point(p);draw.box(at.x-3*k,at.y-3*k,6*k,6*k,{background:selectedPlace===p.id?C.gold:p.kind==='port'?C.cream:C.green});}
 for(const raider of state.raiders)if(raider.hull>0){const at=point(poses[raider.id]||raider);draw.text(__displayText('×'),at.x,at.y,__l10nDrawOptions({size:12*k,color:C.red,align:'center'}));}
 const roseX=x-33*scale,roseY=my+size*scale-29*scale,r=20*scale;
 draw.circle(roseX,roseY,r+8*scale,'#102f39ef');draw.strokeCircle(roseX,roseY,r+7*scale,C.brass,1.5*scale);draw.strokeCircle(roseX,roseY,r-3*scale,'#8aa39366',.7*scale);
 draw.line(roseX-r,roseY,roseX+r,roseY,C.muted,1);draw.line(roseX,roseY-r,roseX,roseY+r,C.muted,1);
 for(const [name,ox,oy] of [['N',0,-23],['E',24,0],['S',0,21],['W',-24,0]] as [string,number,number][])draw.text(__displayText(name),roseX+ox*scale,roseY+oy*scale,__l10nDrawOptions({size:8*scale,color:C.cream,align:'center'}));
 const head=poses[s.id]?.heading||s.heading||0,wind=state.wind||0;
 draw.polygon([[roseX+Math.sin(head)*r,roseY+Math.cos(head)*r],[roseX+Math.sin(head+2.5)*r*.34,roseY+Math.cos(head+2.5)*r*.34],[roseX+Math.sin(head-2.5)*r*.34,roseY+Math.cos(head-2.5)*r*.34]],C.gold);
 draw.line(roseX-Math.sin(wind)*r,roseY-Math.cos(wind)*r,roseX+Math.sin(wind)*r,roseY+Math.cos(wind)*r,'#8bcadd',1.5*scale);
 draw.line(roseX+Math.sin(wind)*r,roseY+Math.cos(wind)*r,roseX+Math.sin(wind)*r-Math.sin(wind+.7)*7*scale,roseY+Math.cos(wind)*r-Math.cos(wind+.7)*7*scale,'#8bcadd',1.5*scale);
 const angle=poses[s.id]?.heading||s.heading||0,dx=Math.sin(angle)*8*k,dz=Math.cos(angle)*8*k;
 draw.line(own.x,own.y,own.x+dx,own.y+dz,C.gold,3*k);draw.line(own.x+dx,own.y+dz,own.x+dx-Math.sin(angle+.7)*5*k,own.y+dz-Math.cos(angle+.7)*5*k,C.gold,2*k);draw.line(own.x+dx,own.y+dz,own.x+dx-Math.sin(angle-.7)*5*k,own.y+dz-Math.cos(angle-.7)*5*k,C.gold,2*k);
}
function header(w:number,scale:number,mobile:boolean){
 draw.box(0,0,w,76*scale,'woodbar');
 ui.area({x:20*scale,y:10*scale,width:w-40*scale,height:58*scale},()=>ui.row('Header',()=>{
  ui.column('Brand',()=>{ui.heading(__displayText(mobile&&w/scale<600?'Pirate Intel.':'Pirate Intelligence'),{font:__l10nFont(headingFont),size:mobile?(w/scale<400?16:23):28});if(!mobile)ui.label(__displayText('A FINE CREW. A TERRIBLE IDEA.'),{color:C.muted,size:9});},{spacing:1});
  ui.spacer();if(!mobile&&state){for(const [name,val] of [['GOLD',Math.floor(state.myShip?.gold||0)],['TIMBER',Math.floor(state.myShip?.timber||0)],['SHOT',state.myShip?.ammo||0]])ui.column(name as string,()=>{ui.label(__displayText(name as string),{size:9,color:C.muted});ui.label(__displayText(String(val)),{size:21,color:C.gold,weight:'bold'});},{width:80,spacing:2});}
  button('Options',()=>panel='settings');button(mobile?'World':'⚓  World & crew',()=>{panel='world';if(platform.player())listWorlds();});
 },{width:(w-40*scale)/scale,align:'center',spacing:16}));
}
function toolbar(w:number,scale:number,mobile:boolean){
 draw.box(0,76*scale,w,50*scale,'woodstrip');
 ui.area({x:20*scale,y:84*scale,width:w-40*scale,height:40*scale},()=>ui.row('Views',()=>{
  button('Sea chart',()=>{targetZoom=0;},targetZoom<.5);button('Aboard ship',()=>{targetZoom=1;},targetZoom>=.5);
  if(!mobile){ui.label(__displayText('Q / E or scroll to zoom · middle-drag to look around'),{size:11,color:C.muted});ui.spacer();ui.label(__displayText(state?.weather||'Fair winds'),{size:11,color:C.muted});}
  else{ui.spacer();button('Orders',()=>{mobilePanel=!mobilePanel;});}
 },{width:(w-40*scale)/scale,align:'center',spacing:8}));
}
function navPanel(x:number,y:number,width:number,height:number,scale:number){
 const s=state?.myShip;if(!s)return;
 ui.area({x:x*scale,y:y*scale,width:width*scale,height:height*scale},()=>ui.scrollArea('Navigation rail',{width,height},()=>ui.panel('Navigation',()=>{
  ui.label(__displayText('THE QUARRELSOME SEA'),{color:C.gold,size:10,weight:'bold'});ui.heading(__displayText(zoom>.5?'Below the bravado':'Pick your next bad idea'),{size:19});button('Contracts & rumours',()=>panel='missions');button('Sea atlas',()=>panel='atlas');
  if(zoom>.5){ui.paragraph(__displayText('One ship. Three decks. Six entirely individual opinions.'),width-28,{size:12});for(let i=0;i<3;i++)button(['01  Weather deck','02  Gun deck','03  Cargo hold'][i],()=>{deck=i;},deck===i);ui.label(__displayText(['Helm · rigging · lookout','Six guns · powder · patching','Spices · provisions · questionable cargo'][deck]),{color:C.muted,size:10});if(deck===2){ui.label(__displayText('Cargo: '+cargoTotal(s)+' / '+cargoLimit(s)));ui.label(__displayText('Spice '+s.cargo+' · Cloth '+(s.goods?.cloth||0)+' · Medicine '+(s.goods?.medicine||0)));ui.label(__displayText('Provisions: '+Math.round(s.food)));ui.label(__displayText('Timber: '+Math.floor(s.timber)));}ui.style(__l10nStyle('gold')).button(__displayText(s.anchored?'⚓  At anchor':'Under way'),{disabled:true});}
  else{for(const p of places){if(ui.style(__l10nStyle(selectedPlace===p.id?'gold':'flat')).button(__displayText(p.name),{content:()=>{ui.label(__displayText(p.name),{weight:'bold',size:13});ui.label(__displayText(p.kind==='port'?'PORT & TRADING':p.kind==='wreck'?'SALVAGE':'ISLAND & AWAY MISSIONS'),{size:9});}}))selectedPlace=p.id;}
   const p=places.find(p=>p.id===selectedPlace)!;ui.paragraph(__displayText(p.tag),width-28,{size:11});button('Set course  →',()=>route(p.id),true);}
  ui.label(__displayText('SHIP STATUS'),{size:10,color:C.gold,weight:'bold'});meter('Hull',s.hull,s.maxHull,s.hull<40?C.red:C.green,width-28);meter('Crew spirit',s.morale,100,C.gold,width-28);
  ui.label(__displayText('LV '+s.level+'   '+Math.floor(s.xp)+' / '+(s.level*100)+' XP'),{color:C.muted,size:10});
  button('Captain’s log',()=>panel='logbook');
 },{width,padding:14,spacing:10})));
}
function ordersPanel(x:number,y:number,width:number,height:number,scale:number){
 const s=state?.myShip;if(!s)return;
 ui.area({x:x*scale,y:y*scale,width:width*scale,height:height*scale},()=>ui.scrollArea('Captain’s desk rail',{width,height},()=>ui.panel('Captain’s desk',()=>{
  ui.label(__displayText('CAPTAIN’S DESK'),{color:C.gold,size:10,weight:'bold'});ui.heading(__displayText('What’s the plan?'),{size:22});button(s.away?'Longboat · check expedition':landing(s)?.kind==='wreck'?'Longboat · salvage wreck':'Longboat · gather timber',()=>openLongboat(),true);
  let d=ui.select(__displayText('Standing directive'),Math.max(0,dirs.indexOf(s.directive)),__displayOptions(dirNames));if(d!==dirs.indexOf(s.directive))command({type:'directive',value:dirs[d]});
  ui.paragraph(__displayText('Your crew chooses how to get there. Direct orders teach them your habits.'),width-28,{size:11});
  ui.row('Crew header',()=>{ui.label(__displayText('SIX SOULS, ONE CHAIN OF COMMAND'),{color:C.gold,size:9});},{width:width-28});
  for(const c of s.crew){if(ui.id('crew-'+c.id).style(__l10nStyle('flat')).button(__displayText(__keepDisplayText(c.name)),{content:()=>{ui.row('summary-'+c.id,()=>{portrait(c,32);ui.column('name-'+c.id,()=>{ui.label(__displayText(__keepDisplayText(c.name)),{size:12,weight:'bold'});ui.label(__displayText(c.role+' · Lv '+c.level),{size:9,color:C.muted});},{spacing:0});ui.spacer();ui.label(__displayText(c.away?'AWAY':taskNames[c.task]),{size:10,color:c.away?C.gold:C.green});},{width:width-46,spacing:8,align:'center'});}}))openCrew(c.id);}
  if(s.fire>0||s.leak>0)ui.label(__displayText('FIRE '+Math.ceil(s.fire||0)+' · BILGE '+Math.ceil(s.leak||0)),{color:C.red,size:11});
  if(s.requests?.length)ui.paragraph(__displayText(s.requests[0].text),width-28,{size:11});
  button('Standing orders & watch',()=>panel='book');
  ui.row('quick',()=>{button(s.anchored?'Anchor down':'Drop anchor',()=>command({type:'anchor'}));button('Longboat',openLongboat);},{spacing:6});
 },{width,padding:14,spacing:10})));
}
function bottom(w:number,h:number,scale:number,mobile:boolean){
 const s=state?.myShip;if(!s)return;
 const destination=places.find(p=>p.id===s.destination)||state.raiders.concat(state.ships).find((p:any)=>'ship:'+p.id===s.destination)||state.wrecks?.find((p:any)=>'wreck:'+p.id===s.destination);
 const width=w/scale,height=h/scale,bh=mobile?156:167,y=height-bh;
 draw.box(0,y*scale,w,bh*scale,'deckbar');
 ui.area({x:20*scale,y:(y+13)*scale,width:(width-40)*scale,height:(bh-20)*scale},()=>ui.row('Bottom',()=>{
  ui.column('Ship talk',()=>{ui.label(__displayText('OVERHEARD ABOARD'),{size:9,color:C.gold,weight:'bold'});const logs=crewVoice.visibleLog(s.log).slice(-(mobile?2:3));for(const l of logs){ui.paragraph(__displayText(l.name+': “'+l.text+'”'),mobile?width-40:Math.min(480,width*.4),{size:11});}ui.label(__displayText(network),{size:9,color:C.muted});},{width:mobile?width-40:Math.min(490,width*.41),spacing:7});
  if(!mobile){ui.column('Orders and battle',()=>{
   ui.row('command box',()=>{orderText=ui.textField(__displayText('Direct command'),orderText,{width:Math.max(150,width-885),placeholder:__displayText('Peg, repair the hull…'),maxChars:160});button('Give order  ↵',parseOrder,true);},{spacing:8});
   if(s.controlMode==='manual'&&!s.away&&!s.boarding&&!panel)helmControls();
   ui.row('actions',()=>{button(s.away?'Longboat · expedition':landing(s)?.kind==='wreck'?'Go ashore · salvage':landing(s)?'Go ashore · timber':'Longboat',openLongboat,!!landing(s));button('Trade in port',()=>{panel='trade';});button('Fire broadside  [F]',()=>command({type:'fire',target:selectedEnemy,ammunition:['round','chain','grape'][ammoType]}));button('Targets',()=>{panel='combat';});button('Shipyard',()=>{panel='yard';});button('Workshop',()=>{panel='workshop';});},{spacing:8});
   ui.label(__displayText(s.away?'Longboat · '+(!s.away.choice&&state.time>=s.away.encounterAt?'encounter ready · ':'')+'returns in '+Math.max(0,Math.ceil(s.away.returnAt-state.time))+'s':s.destination?'Sailing to '+destination?.name+' · '+Math.round(distanceTo(s,destination||s)*METRES)+' m':s.mission?'CONTRACT: '+s.mission.title:'No contract. The sea is full of bad opportunities.'),{size:10,color:C.muted});
  },{spacing:10});}
 },{spacing:24,width:width-40}));
}
function serverNow(){return state?state.time+Math.min(.5,elapsed-snapshotAt):0;}
function batteryFacing(s:any,t:any){const dx=t.x-s.x,dz=t.z-s.z;return dx*Math.cos(s.heading)-dz*Math.sin(s.heading)>=0?'port':'starboard';}
function battleTarget(s:any){
 const all=state.raiders.concat(state.ships.filter((t:any)=>t.id!==me&&!t.inHarbour));let t=all.find((t:any)=>t.id===selectedEnemy&&t.hull>0&&distanceTo(s,t)<26);
 if(!t){t=state.raiders.filter((e:any)=>e.hull>0).sort((a:any,b:any)=>distanceTo(s,a)-distanceTo(s,b))[0];if(t&&distanceTo(s,t)<26)selectedEnemy=t.id;else t=null;}
 return t;
}
function broadside(side:'port'|'starboard'){
 const s=state?.myShip;if(!s)return;const t=battleTarget(s);
 const aimed=t&&!t.dived&&batteryFacing(s,t)===side&&distanceTo(s,t)<(state.weather==='Fair winds'?17:11);
 command({type:'fire',side,target:aimed?t.id:'',ammunition:['round','chain','grape'][ammoType]});
}
function battleStrip(w:number,h:number,scale:number,mobile:boolean){
 const s=state?.myShip;if(!s||s.away||!inBattle(state,me))return;
 const lw=w/scale,width=Math.min(560,lw-24),x=(lw-width)/2,y=h/scale-(mobile?156:167)-(mobile?92:78);
 draw.box(x*scale,y*scale,width*scale,(mobile?86:72)*scale,'instrument');
 const t=battleTarget(s),now=serverNow(),threat=state.raiders.find((e:any)=>e.hull>0&&e.aim?.target===me);
 const battery=(side:'port'|'starboard')=>{const left=Math.max(0,(s.reload?.[side]||0)-now),racks=s.racks?.[side]||0,facing=t&&batteryFacing(s,t)===side;
  ui.column('battery-'+side,()=>{
   if(ui.style(__l10nStyle(left>0?'soft':facing?'gold':'soft')).button(__displayText((side==='port'?'◀ Port':'Starboard ▶')+(mobile?'':side==='port'?'  [Z]':'  [X]')),{disabled:left>0}))broadside(side);
   ui.label(__displayText(left>0?'Reloading '+left.toFixed(1)+'s':'Loaded'+(facing?' · on target':'')),{size:10,color:left>0?C.muted:facing?C.gold:C.cream});
   ui.label(__displayText('Racks '+'●'.repeat(racks)+'○'.repeat(Math.max(0,3-racks))),{size:10,color:racks?C.cream:C.red});
  },{spacing:2,width:mobile?110:130});};
 ui.area({x:(x+10)*scale,y:(y+7)*scale,width:(width-20)*scale,height:(mobile?76:62)*scale},()=>ui.row('Battle',()=>{
  battery('port');
  ui.column('battle-target',()=>{
   if(threat){ui.label(__displayText('⚠ '+threat.name.replace(/^The /,'')+' has guns run out — turn!'),{size:11,color:C.red,weight:'bold'});}
   else if(t){ui.label(__displayText(t.name+' · '+Math.round(distanceTo(s,t)*METRES)+' m'+(t.temper?' · '+t.temper:'')),{size:11,color:C.cream,weight:'bold'});}
   else ui.label(__displayText('No target in range'),{size:11,color:C.muted});
   if(t)ui.style(__l10nStyle({parts:{fill:{background:t.hull<t.maxHull*.45?C.red:C.gold},track:{background:'#3a2716'}},height:5})).progress(t.hull/t.maxHull,mobile?lw-300:250);
   ui.label(__displayText((s.combo>1&&now-(s.comboAt||0)<6?'Hit streak ×'+s.combo+' · ':'')+(t&&t.hull<=t.maxHull*.45&&!t.ships?'Weak enough to board · ':'')+['Round','Chain','Grape'][ammoType]+' shot · '+s.ammo+' aboard'),{size:10,color:C.muted});
  },{spacing:3,width:mobile?lw-280:260});
  battery('starboard');
 },{width:width-20,spacing:8,align:'center'}));
}
function landing(s:any){return s.anchored?places.find(p=>p.kind!=='port'&&distanceTo(s,p)<7):null;}
function openLongboat(){if(!state?.myShip?.away)job=0;panel='away';}
function distanceTo(s:any,p:any){return p?Math.sqrt((s.x-p.x)**2+(s.z-p.z)**2):999;}

function portNear(s:any){return state?.places?.find((p:any)=>p.kind==='port'&&distanceTo(s,p)<7);}
function cargoTotal(s:any){return s.cargo+(s.goods?.cloth||0)+(s.goods?.medicine||0);}
function cargoLimit(s:any){return (state?.hulls?.[s.hullType]?.hold||50)+(s.upgrades?.hold||0)*15;}
function ordersBook(s:any){
 ui.paragraph(__displayText('Brisk coordinates free stations each watch. Captain orders reserve a station for 35 seconds; fresh model decisions also take priority over instincts.'),dialogWidth,{size:12});
 const orders=s.standing||{repairAt:75,restAt:70,avoidStorm:false,autoFire:true};
 const repair=[50,75,90],rest=[60,70,85];
 let value=ui.select(__displayText('Start repairs below hull'),Math.max(0,repair.indexOf(orders.repairAt)),__displayOptions(['50% · conserve timber','75% · balanced','90% · shipshape']));if(repair[value]!==orders.repairAt)command({type:'standing',rule:'repairAt',value:repair[value]});
 value=ui.select(__displayText('Rest at fatigue'),Math.max(0,rest.indexOf(orders.restAt)),__displayOptions(['60% · easy watches','70% · balanced','85% · long watches']));if(rest[value]!==orders.restAt)command({type:'standing',rule:'restAt',value:rest[value]});
 const shelter=ui.checkbox(__displayText('Wait out squalls at anchor'),orders.avoidStorm);if(shelter!==orders.avoidStorm)command({type:'standing',rule:'avoidStorm',value:shelter});
 const firing=ui.checkbox(__displayText('Fire automatically while hunting'),orders.autoFire);if(firing!==orders.autoFire)command({type:'standing',rule:'autoFire',value:firing});
 ui.label(__displayText('REQUESTS FROM THE CREW'),{size:10,color:C.gold});
 if(!s.requests?.length)ui.paragraph(__displayText('All urgent stations are covered. The crew has the watch.'),dialogWidth,{size:12});
 for(const r of s.requests||[]){ui.paragraph(__displayText((r.from?r.from+': ':'')+r.text),dialogWidth,{size:12});if(r.crewId)button('Assign '+r.crewId+' to '+taskNames[r.task],()=>command({type:'order',crewId:r.crewId,task:r.task,issuer:'brisk',override:false}));}
 ui.label(__displayText('CURRENT WATCH'),{size:10,color:C.gold});
 for(const c of s.crew){ui.label(__displayText(c.name+' · '+(c.away?'ashore':taskNames[c.task])),{size:12,weight:'bold'});ui.paragraph(__displayText(c.away?'The ship is covering this sailor’s duties until the longboat returns.':c.reason||'Following the captain’s directive.'),dialogWidth,{size:11});}
}
function nextVoyage(s:any){
 if(s.away)return {text:s.away.choice?'The longboat is on its way home. Review staffing while the party is away.':'The longboat has an encounter. Open Longboat to choose the safe or risky approach.',label:'Check the longboat',run:()=>panel='away'};
 if(s.fire>0||s.leak>20)return {text:'Damage control first. Review the repair watch, or reach a port for full repairs.',label:'Review damage control',run:()=>panel='book'};
 if(!s.missionsDone?.includes('timber')&&!s.mission)return {text:'Start with Wood You Kindly. It pays for a safe first expedition.',label:'Open contracts',run:()=>panel='missions'};
 if(!s.visited?.includes('mossjaw'))return {text:'Sail to Mossjaw Cay. The crew steers and drops anchor for you.',label:'Set course for Mossjaw',run:()=>route('mossjaw')};
 if((s.stats?.expeditions||0)===0)return {text:'At Mossjaw, send two sailors to gather timber. Peg knows the old grove; Pip knows the return route.',label:'Plan an expedition',run:()=>panel='away'};
 if(!s.visited?.includes('saltwick'))return {text:'Return to Saltwick to sell cargo, resupply and fit an upgrade.',label:'Set course for Saltwick',run:()=>route('saltwick')};
 if((s.stats?.trades||0)===0)return {text:'Try the market: spice travels well from Saltwick to Gallows, sailcloth makes the return trip worthwhile.',label:'Open the market',run:()=>panel='trade'};
 return {text:s.mission?'Work toward '+s.mission.title+'. Check its requirements in the contract book.':'Choose another contract, explore the chart, or prepare to hunt a raider.',label:s.mission?'Review contract':'Browse contracts',run:()=>panel='missions'};
}
function logbook(s:any){
 ui.heading(__displayText('The captain’s record'),{size:21});ui.paragraph(__displayText('Renown '+(s.reputation||0)+' · '+((s.reputation||0)<60?'Unknown to the harbourmaster':(s.reputation||0)<180?'A familiar nuisance':'A name across the Quarrelsome Sea')),dialogWidth,{size:12});
 const next=nextVoyage(s);ui.paragraph(__displayText(next.text),dialogWidth,{size:12});button(next.label,next.run,true);
 ui.label(__displayText('CHARTED BY THIS CREW'),{color:C.gold,size:10});
 for(const p of places)ui.label(__displayText((s.visited?.includes(p.id)?'✓ ':'○ ')+p.name),{size:12,color:s.visited?.includes(p.id)?C.green:C.muted});
 ui.label(__displayText('Expeditions '+(s.stats?.expeditions||0)+' · Captures '+(s.stats?.captures||0)+' · Trades '+(s.stats?.trades||0)),{size:12});
 ui.label(__displayText('MILESTONES'),{color:C.gold,size:10});
 const badges:any={chart:'Every destination visited',trader:'First market trade',raider:'First enemy defeated',shore:'Three expeditions returned',fortune:'1,000 gold in the strongbox'};
 for(const id of Object.keys(badges))ui.label(__displayText((s.badges?.includes(id)?'✓ ':'○ ')+badges[id]),{size:12,color:s.badges?.includes(id)?C.green:C.muted});
 ui.label(__displayText('VOYAGE JOURNAL'),{color:C.gold,size:10});
 for(const entry of crewVoice.visibleLog(s.log).slice().reverse()){ui.label(__displayText('Day '+(Math.floor(entry.at/240)+1)+' · '+entry.name),{size:10,color:C.gold});ui.paragraph(__displayText(entry.text),dialogWidth,{size:12});}
}
function crewDialog(s:any){
 const c=s.crew.find((c:any)=>c.id===selectedCrew)||s.crew[0];
 ui.grid('crew picker',()=>{for(let i=0;i<6;i++)button(s.crew[i].name.split(' ')[0],()=>{selectedCrew=s.crew[i].id;updateBrainFields();},c.id===s.crew[i].id);},{columns:dialogWidth<460?3:6,width:dialogWidth,gap:4});
 portrait(c,72);ui.heading(__displayText(__keepDisplayText(c.name)),{size:24});ui.label(__displayText(c.role),{color:C.gold});ui.paragraph(__displayText(c.trait),dialogWidth,{size:13});
 ui.grid('Crew speech',()=>{
  button('Hear voice',()=>crewVoice.preview(c.id),false,!crewVoicesOn||effectsVolume<=0);
  if(runtime()==='web'&&state.crewDialogue&&(!brainConfigs[c.id]||brainConfigs[c.id].mode==='browser')){
   button('Ask for a remark',()=>{
    if(browserBrain.requestDialogue(c.id))flash(c.name+' is preparing a remark.');
    else flash('Crew remarks need an active browser brain.');
   },false,c.away||state.time<(c.lastDialogue??-999)+20);
  }
 },{columns:dialogWidth<300?1:2,width:dialogWidth,gap:6});
 ui.label(__displayText('LEVEL '+c.level+'   ·   '+Math.floor(c.xp)+' / '+(c.level*35)+' XP   ·   FATIGUE '+Math.round(c.fatigue)+'%'),{color:C.gold,size:11});
 ui.grid('crew tabs',()=>{button('Orders & memory',()=>tab='voyage',tab==='voyage');button('Crew ties',()=>tab='ties',tab==='ties');button('Individual brain',()=>tab='brain',tab==='brain');},{columns:dialogWidth<380?1:3,width:dialogWidth,gap:6});
 if(tab==='brain'){
  ui.paragraph(__displayText('Browser brains share one tiny model while keeping each character’s personality, preferences and learned orders separate.'),dialogWidth,{size:12});
  brainMode=ui.select(__displayText('Decision provider'),brainMode,__displayOptions(['Tiny CPU default · in browser','My OpenAI-compatible endpoint']));
  if(brainMode){endpoint=ui.textField(__displayText('Endpoint base URL'),endpoint,{width:dialogWidth,maxChars:240});model=ui.textField(__displayText('Model ID'),model,{width:dialogWidth,maxChars:100});apiKeyEnv=ui.textField(__displayText('API key environment variable (optional)'),apiKeyEnv,{width:dialogWidth,maxChars:60});ui.paragraph(__displayText('External endpoints use the optional companion officer. Export after saving.'),dialogWidth,{size:11});}
  else{brainLoadControl();ui.paragraph(__displayText(browserBrain.status),dialogWidth,{size:11});button('Retry model loading',()=>browserBrain.retry());}
  ui.column('brain save',()=>{button('Save this character',saveBrain,true);button('Export brain configuration',exportBrains);button('Setup help',()=>panel='brains');});
  ui.label(__displayText('TASK CHOICES AND CREW DIALOGUE'),{size:10,color:C.gold});
  ui.paragraph(__displayText('Current source: '+(c.brain==='browser LLM'?'validated browser LLM decision':c.brain==='local LLM'?'validated companion LLM decision':'built-in instinct')+'. Instincts fill gaps while the model loads or thinks.'),dialogWidth,{size:11});
 }else if(tab==='ties'){
  meter('Trust in the captain',c.trust??50,100,C.gold,dialogWidth);
  ui.paragraph(__displayText('Praise builds trust. Correcting a habit is a small setback; medical care builds confidence. Shared expeditions and boarding actions change bonds between sailors.'),dialogWidth,{size:12});
  for(const other of s.crew.filter((x:any)=>x.id!==c.id)){const bond=c.bonds?.[other.id]??50;ui.paragraph(__displayText(other.name+' · '+Math.round(bond)+' / 100 · '+(bond>=65?'trusted shipmate':bond<40?'strained waters':'getting acquainted')),dialogWidth,{size:12});}
  ui.label(__displayText('STORIES THEY SHARE'),{color:C.gold,size:10});for(const story of c.stories||[])ui.paragraph(__displayText(story),dialogWidth,{size:12});if(!c.stories?.length)ui.paragraph(__displayText('Their first shared adventure is still ahead. Send them ashore together to start a story.'),dialogWidth,{size:12});
  ui.paragraph(__displayText('A strong bond adds 5 percentage points to an expedition’s risky approach. Exhaustion and existing injuries reduce the chance. The longboat shows the final odds.'),dialogWidth,{size:11});
 }else{
  issuer=ui.select(__displayText('Order through'),issuer,__displayOptions(['Captain Mara Morrow','First mate Barnaby Brisk']));override=ui.checkbox(__displayText('Emergency off-role warrant'),override);
  ui.label(__displayText('Ordinary duties: '+c.ordinary.map((t:string)=>taskNames[t]).join(' · ')),{size:11,color:C.muted});
  ui.grid('Task choices',()=>{for(const t of ['helm','lookout','guns','repair','cook','forage','rest'])button(taskNames[t],()=>doOrder(t),c.task===t);},{columns:dialogWidth<380?2:4,width:dialogWidth,gap:6});button('Good work. Remember that.',()=>command({type:'praise',crewId:c.id}));
  ui.paragraph(__displayText(c.reason||'Following the standing directive.'),dialogWidth,{size:12});
  if(c.injury>0)ui.paragraph(__displayText('Injury '+Math.ceil(c.injury)+'% · rest heals gradually; a port doctor treats the crew for 40 gold.'),dialogWidth,{size:11});
  const preferred=['auto',...c.ordinary];const chosen=ui.select(__displayText('Preferred duty'),Math.max(0,preferred.indexOf(c.preferred||'auto')),__displayOptions(preferred.map(t=>t==='auto'?'Let the crew decide':taskNames[t])));if(preferred[chosen]!== (c.preferred||'auto'))command({type:'habit',crewId:c.id,action:'prefer',task:preferred[chosen]});
  button('Less of this in this situation',()=>command({type:'habit',crewId:c.id,action:'discourage'}));
  ui.label(__displayText('LEARNED FROM YOU'),{color:C.gold,size:10,weight:'bold'});
  if(!c.memories.length)ui.paragraph(__displayText('No orders remembered yet. Direct commands build bounded task preferences; praise reinforces the current choice.'),dialogWidth,{size:12});else{for(const m of c.memories.slice(-3))ui.label(__displayText('↳ '+m.text+'  ['+m.directive+']'),{size:11});}
  const prefs=Object.keys(c.preferences).map(k=>taskNames[k]+' +'+c.preferences[k].toFixed(1));if(prefs.length)ui.paragraph(__displayText('Habits: '+prefs.join(' · ')),dialogWidth,{size:11});for(const t of Object.keys(c.preferences))button('Forget habit: '+taskNames[t],()=>command({type:'habit',crewId:c.id,action:'forget',task:t}));ui.paragraph(__displayText('Praise and correction also build separate habits for each directive and danger level. Preferred duty is a nudge; urgent work and captain orders take priority.'),dialogWidth,{size:11});
  ui.paragraph(__displayText('Captain → First mate → specialists. Officer warrants work only when low hull, hunger or a nearby hostile makes the situation urgent. A direct order lasts 35 seconds.'),dialogWidth,{size:11});
 }
}
function worldDialog(){
 ui.paragraph(__displayText('Local practice is playable now. Online worlds use the same server rules through StarHermit sessions, with one ship for every captain. Listed seas retain wrecks and restock their markets while empty. Other ship activity pauses until captains return.'),dialogWidth,{size:12});
 if(online&&!state.featureVersion)ui.paragraph(__displayText('This sea was created with earlier rules. Create a new persistent sea to use the expanded chart, markets and crew systems.'),dialogWidth,{size:12});
 ui.grid('Captain’s hub',()=>{button('Contracts',()=>panel='missions');button('Sea atlas',()=>panel='atlas');button('Captain’s log',()=>panel='logbook');button('Standing orders & watch',()=>panel='book');},{columns:dialogWidth<430?1:2,width:dialogWidth,gap:6});
 ui.label(__displayText(online?'CONNECTED TO STARHERMIT':'PLAYING LOCAL PRACTICE'),{color:C.gold,size:10});
 if(!platform.player()){
  ui.paragraph(__displayText('You are playing as a guest. Sign in with StarHermit to create a persistent sea, invite other captains and return to saved online sessions.'),dialogWidth,{size:12});
  button('StarHermit account',()=>{platform.requestSignIn().catch(e=>flash(String(e)));});
 }else{
  ui.label(__displayText('Signed in: '+platform.player()!.displayName),{size:12});worldName=ui.textField(__displayText('New sea name'),worldName,{width:dialogWidth,maxChars:60});worldPublic=ui.checkbox(__displayText('List this sea publicly'),worldPublic);ui.paragraph(__displayText(worldPublic?'Any signed-in captain can find the sea. Wrecks and market stock persist between visits.':'A private sea can be joined with its invitation code.'),dialogWidth,{size:11});ui.row('online actions',()=>{button('Create persistent sea',makeWorld,true);button('Refresh worlds',listWorlds);});button('Join an open sea',joinOpenWorld);
  joinCode=ui.textField(__displayText('World join code'),joinCode,{width:Math.min(300,dialogWidth),maxChars:8});button('Join by code',joinWorld);
  if(activeSession)ui.label(__displayText('Session: '+activeSession),{font:__l10nFont('monospace'),size:10,color:C.muted});
  if(room){ui.label(__displayText('WORLD CODE: '+(room.joinCode||'Starting…')),{color:C.gold});ui.paragraph(__displayText((room.name||'Persistent sea')+' · '+room.participants.length+' / '+room.seatsPerTeam+' captains'),dialogWidth,{size:11});}
  for(const s of sessionList.slice(0,4))button('Resume '+s.sessionId.slice(0,12)+'…',()=>connect(s.sessionId));
  for(const r of roomsList.slice(0,3))ui.label(__displayText((r.name||'Open sea')+' · '+r.freeSeats+' free berths'),{size:11});
 }
 ui.label(__displayText('LOCAL BRAIN OFFICER'),{color:C.gold,size:10});delegate=ui.textField(__displayText('Authorised companion participant user ID'),delegate,{width:dialogWidth,maxChars:80});
 ui.row('delegate',()=>{button('Authorise crew decisions',()=>command({type:'delegate',userId:delegate}));button('Brain setup',()=>panel='brains');});
 ui.row('practice actions',()=>{button('Return to saved practice',local);button('How to sail',()=>panel='help');button('Sound & CPU settings',()=>panel='settings');});
}
function dialogs(){
 const s=state?.myShip;if(!s)return;
 const titles:any={atlas:'The wider Quarrelsome Sea',settings:'Options & performance',book:'The captain’s orders book',logbook:'Tales of the Quarrelsome Sea',combat:'Choose a ship to pick on',crew:'Crew manifest',missions:'Contracts & rumours',away:'Launch the longboat',trade:'A little honest commerce',yard:'The shipwright’s ledger',workshop:'The crew’s workshop',world:'A sea worth coming back to',brains:'Your crew, your models',help:'Welcome aboard, Captain',more:'The captain’s toolkit'};
 if(!panel)return;
 const f=frame(),sc=ui.preferences().scale;
 const open=ui.style(__l10nStyle({width:dialogWidth+56})).dialog('Game panel',titles[panel]||'',true,()=>{ui.scrollArea('Panel contents',{width:dialogWidth+12,height:Math.max(140,Math.min(600,f.height/sc-240))},()=>{
  if(panel==='crew')crewDialog(s);
  if(panel==='world')worldDialog();
  if(panel==='atlas'){ui.paragraph(__displayText('Four trading ports, four islands and one extremely crooked wreck. Wind affects speed at the manual helm. Choose a destination for an automatic course.'),dialogWidth,{size:12});ui.grid('Atlas destinations',()=>{for(const p of places)ui.style(__l10nStyle('card')).column('atlas-'+p.id,()=>{ui.paragraph(__displayText(p.name),dialogWidth<430?dialogWidth-24:(dialogWidth-58)/2,{size:16,weight:'bold'});ui.label(__displayText(Math.round(distanceTo(s,p)*METRES)+' m · '+p.kind),{size:11});button('Sail to '+p.name,()=>{route(p.id);panel='';});},{spacing:5});},{columns:dialogWidth<430?1:2,width:dialogWidth,gap:10});}
  if(panel==='atlas'&&state.wrecks?.length){
   ui.heading(__displayText('Wrecks reported by captains'),{size:18});
   for(const wreck of state.wrecks){
    const metres=Math.round(distanceTo(s,wreck)*METRES);
    ui.paragraph(__displayText(wreck.name+' · '+metres+' m'),dialogWidth,{size:12});
    button('Sail to wreck',()=>{command({type:'sail-wreck',id:wreck.id});panel='';});
    if(s.anchored&&metres<70)button('Recover wreck timber',()=>command({type:'wreck',id:wreck.id}));
   }
  }
  if(panel==='settings'){wideButton('StarHermit engine options · F1',()=>{panel='';__l10nOptions();},true);ui.paragraph(__displayText('Choose Auto or Custom graphics in engine options. Auto uses your device and frame-rate limit to balance ocean, weather and lighting effects. Custom lets you tune shadows, anti-aliasing and other effects.'),dialogWidth,{size:12});ui.paragraph(__displayText(graphics.description()),dialogWidth,{size:11});ui.heading(__displayText('The ship’s soundscape'),{size:19});ui.grid('Sound switches',()=>{button(musicOn?'Music: on':'Music: off',()=>{musicOn=!musicOn;saveSoundSettings();},musicOn);button(effectsOn?'Effects: on':'Effects: off',()=>{effectsOn=!effectsOn;saveSoundSettings();},effectsOn);button(seaOn?'Sea ambience: on':'Sea ambience: off',()=>{seaOn=!seaOn;saveSoundSettings();},seaOn);button(crewVoicesOn?'Crew voices: on':'Crew voices: off',()=>{crewVoicesOn=!crewVoicesOn;saveSoundSettings();},crewVoicesOn);},{columns:dialogWidth<380?1:2,width:dialogWidth,gap:6});
   ui.label(__displayText('Music volume · '+Math.round(musicVolume*100)+'%'),{size:11,color:C.gold});ui.grid('Music level',()=>{button('Music quieter',()=>changeVolume(true,-.1),false,musicVolume<=0);button('Music louder',()=>changeVolume(true,.1),false,musicVolume>=1);},{columns:2,width:dialogWidth,gap:6});
   ui.label(__displayText('Effects volume · '+Math.round(effectsVolume*100)+'%'),{size:11,color:C.gold});ui.grid('Effects level',()=>{button('Effects quieter',()=>changeVolume(false,-.1),false,effectsVolume<=0);button('Effects louder',()=>changeVolume(false,.1),false,effectsVolume>=1);},{columns:2,width:dialogWidth,gap:6});
   ui.paragraph(__displayText(audioStatus()+'. Original instrumental cues change between harbour, open sea and combat, with gentle crossfades. Music starts after your first interaction.'),dialogWidth,{size:12});button('Test cannon sound',()=>cue('cannon-fire'));ui.paragraph(__displayText('MOSS-generated cannons, timber impacts, rigging, oars, axes, bells, coins and weather follow game events. Sea ambience adds quiet water, deck creaks and gulls. The engine’s mixer controls their overall volume.'),dialogWidth,{size:11});brainLoadControl();button('Browser brain details',()=>panel='brains');}
  if(panel==='book')ordersBook(s);
  if(panel==='logbook'){
   for(const trophy of s.trophies||[])ui.label(__displayText('Trophy: '+trophy),{color:C.gold,size:13});
   logbook(s);
  }
  if(panel==='missions'){
   if(s.mission){const def=state.contracts?.[s.mission.id];ui.heading(__displayText(s.mission.title));ui.paragraph(__displayText((s.mission.objective||def?.desc||'Fulfil this contract.')+(s.mission.destination?' Destination: '+places.find(p=>p.id===s.mission.destination)?.name+'.':'')+' Reward: '+s.mission.reward+' gold.'),dialogWidth,{size:13});button('Abandon contract',()=>command({type:'abandon'}));}
   else{for(const m of Object.values(state.contracts||{}) as any[]){const done=m.id==='daily'?s.dailyDone?.includes(Math.floor(state.time/240)):s.missionsDone?.includes(m.id);ui.style(__l10nStyle('card')).column(m.id,()=>{ui.paragraph(__displayText(m.title),dialogWidth-24,{weight:'bold',size:15});ui.label(__displayText(m.reward+' GOLD'),{size:11});ui.paragraph(__displayText(m.desc),dialogWidth-24,{size:12});button(done?(m.id==='daily'?'Done today':'Completed'):'Accept contract',()=>command({type:'mission',id:m.id}),false,done||!!m.port&&(!s.anchored||portNear(s)?.id!==m.port));},{width:dialogWidth,spacing:7});}}
  }
  if(panel==='away'){
   const p=landing(s);ui.paragraph(__displayText(p?'Anchored at '+p.name+'. '+(p.kind==='wreck'?'Choose Salvage wreck.':'This island offers '+p.jobs.length+' kinds of work ashore. Each needs a different skill: Peg for timber, Pip for treasure and ruins, Brisk for hunting, Tallow for herbs, Fuse for saltpetre.')+' Select two fit sailors, then lower the longboat. They row ashore, work and bring the haul back automatically.':'Anchor within 70 m of an island or wreck before launching.'),dialogWidth,{size:12});if(!p&&!s.away){wideButton('Sail to Mossjaw Cay',()=>{route('mossjaw');panel='';},true);}
   if(s.away){ui.heading(__displayText('Longboat away'));wideButton('Watch the shore party',()=>{targetZoom=1;deck=0;panel='';});ui.progress(Math.max(0,Math.min(1,1-(s.away.returnAt-state.time)/(s.away.returnAt-s.away.departAt))),dialogWidth);ui.label(__displayText('Returning in '+Math.max(0,Math.ceil(s.away.returnAt-state.time))+' seconds.'));
    if(s.away.encounter){const e=s.away.encounter;ui.heading(__displayText(e.title),{size:19});ui.paragraph(__displayText(e.text),dialogWidth,{size:12});ui.paragraph(__displayText('A '+e.skill.toLowerCase()+' helps with this encounter. Current party success chance: '+Math.round((s.away.successChance||.62)*100)+'%. Bonds help; fatigue and injuries make it harder. Failure can injure a sailor.'),dialogWidth,{size:11});if(!s.away.choice){if(state.time>=s.away.encounterAt){wideButton(e.safe,()=>command({type:'expedition-choice',choice:'safe'}),true);wideButton(e.risk,()=>command({type:'expedition-choice',choice:'risk'}));}else ui.label(__displayText('Reaching the shore in '+Math.ceil(s.away.encounterAt-state.time)+' seconds.'),{size:11});ui.paragraph(__displayText('If you leave it to the crew, they take the safe haul and return on schedule.'),dialogWidth,{size:11});}else ui.label(__displayText(s.away.choice==='risk'?'Risky approach chosen · return delayed 8s':'Safe approach chosen'),{color:C.gold,size:12});}
   }
   else{const jobs:string[]=p?.jobs||['timber'];job=Math.min(job,jobs.length-1);job=ui.select(__displayText('Expedition'),job,__displayOptions(jobs.map(j=>JOB_TEXT[j])));for(const c of s.crew.filter((c:any)=>c.rank>0)){const checked=ui.checkbox(__displayText(c.name+' · '+c.role+(c.injury>0?' · injured '+Math.ceil(c.injury)+'%':'')),party.includes(c.id));if(checked&&!party.includes(c.id))party.push(c.id);if(!checked&&party.includes(c.id))party=party.filter(id=>id!==c.id);}if(p?.kind==='wreck')ui.paragraph(__displayText('Wrecks support salvage. Islands offer timber, treasure, hunting, herbs, saltpetre and ruins.'),dialogWidth,{size:11});ui.label(__displayText(party.length+' / 2 selected'),{color:party.length===2?C.green:C.red,size:11});button('Lower the longboat',()=>{command({type:'away',job:jobs[job],crewIds:party});targetZoom=1;deck=0;},true,party.length!==2||!p||party.some(id=>s.crew.find((c:any)=>c.id===id)?.injury>40));}
  }
  if(panel==='trade'){
   const p=portNear(s),ready=!!p&&s.anchored,prices=state.prices?.find((x:any)=>x.id===p?.id)?.goods;
   ui.paragraph(__displayText(ready?'Trading at '+p.name+'. Harbour guns protect anchored ships. Merchants replenish five crates of each cargo every minute. Prices react to scarcity after the first sea day.':'Sail to Saltwick or Gallows Reach and anchor to trade.'),dialogWidth,{size:12});
   ui.label(__displayText('Purse: '+Math.floor(s.gold)+' gold · Hold '+cargoTotal(s)+' / '+cargoLimit(s)),{color:C.gold});
   for(const id of Object.keys(state.goods||{})){const def=state.goods[id],amount=id==='spice'?s.cargo:s.goods?.[id]||0,price=prices?.[id];ui.heading(__displayText(def.name),{size:17});ui.label(__displayText('Aboard '+amount+' · Port stock '+(state.markets?.[p?.id]?.[id]??'—')),{size:11});ui.grid('market-'+id,()=>{button('Buy 5 '+def.name.toLowerCase()+' · '+(price?price.buy*5:'—')+' gold',()=>command({type:'trade',item:'buy',good:id}),false,!ready);button('Sell '+amount+' '+def.name.toLowerCase()+' · '+(price?price.sell*amount:'—')+' gold',()=>command({type:'trade',item:'sell',good:id}),false,!ready||amount===0);},{columns:dialogWidth<430?1:2,width:dialogWidth,gap:6});}
   button('Resupply & quick patch · 65 gold',()=>command({type:'trade',item:'supplies'}),true,!ready);
   button('Port doctor · 40 gold',()=>command({type:'service',service:'doctor'}),false,!ready);
   const faction=p&&state.factions?.[p.id];
   if(faction){
    ui.heading(__displayText(faction.name),{size:17});
    ui.label(__displayText('Regard: '+(s.factionRegard?.[p!.id]||0)),{size:12});
    button('View faction contracts',()=>panel='missions');
   }
   const repairCost=Math.max(10,Math.ceil((s.maxHull-s.hull)*.7+(s.fire||0)+(s.leak||0)+(s.rigDamage||0)*.5));
   button('Full repairs & damage control · '+repairCost+' gold',()=>command({type:'service',service:'repairs'}),false,!ready);
   ui.paragraph(__displayText('Spice and medicine sell well at Gallows Reach. Sailcloth makes a useful return cargo to Saltwick. Port services tend injuries, refill stores, or extinguish fires and dry the bilge.'),dialogWidth,{size:12});
  }
  if(panel==='combat'){
   const storm=state.weather!=='Fair winds',target=state.raiders.concat(state.ships).find((t:any)=>t.id===selectedEnemy);
   if(storm)ui.paragraph(__displayText('Squall: cannon range 110 m, grapples 40 m. The wind pushes ships under way.'),dialogWidth,{size:12});
   if(s.boardedBy)ui.paragraph(__displayText('Boarders on your deck. Break away or reach harbour.'),dialogWidth,{size:13});
   if(state.seaEvent){const event=state.seaEvent;ui.heading(__displayText(event.name),{size:17});ui.paragraph(__displayText(event.winner?'The fleet was cleared by '+event.winner+'.':'Defeat both ghost ships. The finishing captain takes the chest. '+Math.ceil(event.end-state.time)+' seconds left.'),dialogWidth,{size:12});}
   const meal=Math.max(0,Math.ceil((s.mealUntil||0)-state.time));
   if(state.featureVersion>=3){
    ui.paragraph(__displayText(meal?'Galley stew: '+meal+'s of steadier gunnery and boarding.':'Stew costs 18 provisions and steadies gunnery and boarding for 70 seconds. Assign Tallow to the galley.'),dialogWidth,{size:12});
    button('Serve galley stew',()=>command({type:'meal'}),false,meal>0||s.food<18||!s.crew.some((c:any)=>c.id==='tallow'&&c.task==='cook'&&!c.away&&c.injury<40));
   }
   ui.paragraph(__displayText('Each broadside fires three balls from one side: Z for port, X for starboard, F for whichever side faces your target. Balls take a moment to fly, so a ship that turns or changes speed can dodge them. Firing along a ship’s length rakes her for extra damage. Each side reloads on its own; gunners stock the racks from the hold, and an empty rack slows the reload. When a raider runs out her guns, a red arc shows where they are laid: turn out of it. Sunk ships leave loot afloat for the first ship through.'),dialogWidth,{size:12});ui.paragraph(__displayText('Round shot breaks hulls. Chain shot slows a ship. Grape shot hurts crews and improves boarding odds. Every broadside costs 2 shot.'),dialogWidth,{size:12});
   ui.label(__displayText('Helm: '+(s.controlMode==='manual'?'manual':'charted courses')+' · Wind '+compass(bearing((state.wind||0)+Math.PI))+' '+(state.windKnots||windSpeed(state.time,state.weather!=='Fair winds'))+' kn'),{size:12,color:C.gold});
   button(s.controlMode==='manual'?'Return to charted courses':'Take the manual helm · H',()=>command({type:'helm-mode',mode:s.controlMode==='manual'?'course':'manual'}));
   if(s.controlMode==='manual'){ui.paragraph(__displayText('Hold W / Up to make way; A / Left and D / Right steer while moving. The touch controls work while held. Turn your flank toward a target before firing; the bow and stern cannot fire broadsides.'),dialogWidth,{size:12});helmControls();}
   ammoType=ui.select(__displayText('Ammunition'),ammoType,__displayOptions(['Round shot · hull damage','Chain shot · slow the rigging','Grape shot · suppress boarders']));
   for(const target of state.raiders.concat(state.ships.filter((t:any)=>t.id!==me)).filter((t:any)=>t.hull>0)){ui.column('target-'+target.id,()=>{wideButton(target.name,()=>selectedEnemy=target.id,selectedEnemy===target.id);ui.label(__displayText(Math.round(distanceTo(s,target)*METRES)+' m · hull '+Math.round(target.hull)+' / '+target.maxHull+(target.special==='beast'?' · '+target.ai:'')),{size:11});},{spacing:3});}
   button('Close with selected target',()=>command({type:'pursue',target:selectedEnemy}),false,!target||target.hull<=0);
   button('Fire at selected ship',()=>command({type:'fire',target:selectedEnemy,ammunition:['round','chain','grape'][ammoType]}),true,!target||target.hull<=0||target.dived);
   if(target?.special==='beast')ui.paragraph(__displayText('Old Undertow circles before it charges, then dives beyond cannon reach. Turn away from the rush and fire while it surfaces.'),dialogWidth,{size:12});
   if(s.boarding){ui.paragraph(__displayText('Boarders return in '+Math.max(0,Math.ceil(s.boarding.finishAt-state.time))+' seconds. Success chance '+Math.round(s.boarding.chance*100)+'%.'),dialogWidth,{size:12});}
   else{ui.heading(__displayText('Board a weakened ship'),{size:18});ui.paragraph(__displayText('Weaken a raider or rival captain to 45% hull and close within grapple range. Keep your captain aboard and send two fit sailors. Brisk, Fuse, grape shot and galley stew improve the odds. Boarding takes 12 seconds.'),dialogWidth,{size:12});for(const c of s.crew.filter((c:any)=>c.rank>0)){const selected=ui.checkbox(__displayText('Boarder: '+c.name),party.includes(c.id));if(selected&&!party.includes(c.id))party.push(c.id);if(!selected&&party.includes(c.id))party=party.filter(id=>id!==c.id);}ui.label(__displayText(party.length+' / 2 boarders selected'),{size:11});button('Grapples away',()=>command({type:'board',target:selectedEnemy,crewIds:party}),false,party.length!==2||!target||target.special==='beast'||target.hull<=0);}
  }
  if(panel==='yard'){
   const ready=!!portNear(s)&&s.anchored;
   ui.paragraph(__displayText('Fit equipment at either port. Each fitting has three levels; later levels cost more. Ship experience still improves hull strength.'),dialogWidth,{size:12});
   if(!shipNameDraft)shipNameDraft=s.name;shipNameDraft=ui.textField(__displayText('Ship name'),shipNameDraft,{width:dialogWidth,maxChars:40});button('Rechristen this ship',()=>command({type:'rename',name:shipNameDraft}));
   ui.label(__displayText('Ship Lv '+s.level+' · '+Math.floor(s.gold)+' gold'),{color:C.gold});meter('Hull',s.hull,s.maxHull,C.green,dialogWidth);
   if(state.hulls){
    const active=state.hulls[s.hullType];
    ui.heading(__displayText(active.name),{size:18});ui.paragraph(__displayText(active.note),dialogWidth,{size:12});
    for(const id of Object.keys(state.hulls)){
     if(id===s.hullType)continue;
     const hull=state.hulls[id];
     ui.paragraph(__displayText(hull.note),dialogWidth,{size:12});
     button('Commission '+hull.name+' · '+(hull.price||150)+' gold',()=>command({type:'hull',action:'commission',hullType:id}),false,!ready);
    }
    if(s.prizes?.length)ui.heading(__displayText('Prize register'),{size:18});
    for(const prize of s.prizes||[]){
     ui.heading(__displayText(prize.name+' · '+state.hulls[prize.type].name),{size:15});
     button(prize.inUse?'Active hull':'Take command of prize',()=>command({type:'hull',action:'take',prize:prize.id}),false,prize.inUse||prize.ready&&!ready);
     button('Sell prize · '+prize.price+' gold',()=>command({type:'hull',action:'sell',prize:prize.id}),false,!ready||prize.inUse);
    }
   }
   const effects:any={hull:'+25 hull and full repair',sails:'+10% sailing speed',guns:'+4 broadside damage',hold:'+15 cargo capacity',berths:'Faster rest and injury recovery',pump:'Faster bilge repairs and less flooding damage'};
   for(const id of Object.keys(state.fittings||{})){const def=state.fittings[id],level=s.upgrades?.[id]||0;ui.heading(__displayText(def.name+' · '+level+' / '+def.max),{size:17});ui.paragraph(__displayText(effects[id]),dialogWidth,{size:12});button(level>=def.max?'Fully fitted':'Fit '+def.name.toLowerCase()+' · '+def.cost*(level+1)+' gold',()=>command({type:'upgrade',fitting:id}),false,!ready||level>=def.max);}
  }
  if(panel==='workshop')workshopPanel(s);
  if(panel==='brains'){
   ui.paragraph(__displayText('The default SmolLM2 135M brain runs entirely in your browser on CPU. Its 138 MB quantized model downloads once and is cached when browser storage permits. Your crew context stays on this device. No localhost service, Python or extra account is needed.'),dialogWidth,{size:12});
   brainLoadControl();ui.paragraph(__displayText(browserBrain.status),dialogWidth,{size:12});
   ui.paragraph(__displayText('Low load is the default. Decisions arrive slowly to leave CPU time for other work. Crew instincts keep the ship running between decisions. Each character keeps its own memories and preferences.'),dialogWidth,{size:12});
   ui.paragraph(__displayText('For your own OpenAI-compatible endpoint, choose it under Individual brain and use the optional Python companion with a separate authorised participant account.'),dialogWidth,{size:12});
   ui.column('brain setup',()=>{button('Export per-character config',exportBrains,true);button('Configure a character',()=>{panel='crew';tab='brain';updateBrainFields();});});
   ui.paragraph(__displayText('Crew brains choose duties and can write short spoken remarks. Ship events and instinct decisions also have voiced lines.'),dialogWidth,{size:11});
  }
  if(panel==='more'){for(const [label,id] of [['Sea atlas','atlas'],['Sound & CPU settings','settings'],['Captain’s log','logbook'],['Contracts','missions'],['Combat targets','combat'],['Shipyard','yard'],['Crew workshop','workshop'],['Standing orders & watch','book'],['How to sail','help']])button(label,()=>panel=id);}
  if(panel==='help'){if(welcomeArt)ui.image(__displayText('The Quarrelsome Sea'),welcomeArt,{width:dialogWidth,height:dialogWidth/2});
   const next=nextVoyage(s);ui.heading(__displayText('Your next good idea'),{size:19});ui.paragraph(__displayText(next.text),dialogWidth,{size:13});button(next.label,next.run,true);
   for(const text of ['1  Pick an island or port and set course. The crew sails for you.','2  Set a standing directive; crew choose tasks from their roles.','3  Give direct orders or praise good work to teach task preferences.','4  Zoom in with E to inspect three decks. Q returns to the sea.','5  Anchor at islands and send two crew on a longboat expedition.','6  Trade spice between ports, fulfil contracts and level up.','7  Assign Little Fuse to Guns, close to 170 m and fire with F.','8  H takes the manual helm. Hold W with A / D to steer; show your flank for a broadside.','9  Crew ties and the orders book explain habits, trust and useful partnerships.','10  Visit the shipyard and treat injuries at a port. Watch fire, bilge and rigging damage.'])ui.paragraph(__displayText(text),dialogWidth,{size:13});
   ui.paragraph(__displayText('Instincts run immediately. Browser brains can choose duties and voice short remarks. Progress in local practice is saved on this device.'),dialogWidth,{size:11});
  }
 });ui.row('close panel',()=>{ui.spacer();button('Back to the sea',()=>panel='',true);},{width:dialogWidth});
 });if(!open)panel='';
}
onRender(__l10nRender(()=>{
 touchTurn=0;touchThrottle=0;
 const f=frame(),scale=ui.preferences().scale,w=f.width,h=f.height,mobile=w/scale<1000;
 if(w<1||h<1)return;
 renderScene();if(zoom<.35)seaChart(w,h,scale,mobile,state,places,poses,selectedPlace,id=>{selectedPlace=id;},route,headingFont);if(state?.weather!=='Fair winds'&&state){for(let i=0;i<45;i++){const rx=((i*137+elapsed*100)% (w+80))-40,ry=(i*97+elapsed*400)%h;draw.line(rx,ry,rx-8*scale,ry+24*scale,'#c8dfdf55',1);}}header(w,scale,mobile);toolbar(w,scale,mobile);
 const lw=w/scale,lh=h/scale;dialogWidth=Math.max(200,Math.min(530,lw-80));
 if(!mobile){navPanel(20,144,230,lh-330,scale);ordersPanel(lw-297,144,277,lh-330,scale);}
 else if(mobilePanel)ordersPanel(12,lw<420?240:192,lw-24,lh-(lw<420?240:192)-168,scale);
 if(state?.myShip){
  if(mobile){ui.area({x:12*scale,y:137*scale,width:(lw-24)*scale,height:(lw<420?85:48)*scale},()=>ui.grid('Mobile actions',()=>{button('Course',()=>panel='atlas');button('Crew',()=>openCrew(selectedCrew));button('Longboat',openLongboat);button('Trade',()=>panel='trade');button('More',()=>panel='more');if(targetZoom>.5)button(['Weather deck','Gun deck','Cargo hold'][deck],()=>{deck=(deck+1)%3;});},{columns:lw<420?3:6,width:lw-24,gap:5}));}

 }
 instruments(w,h,scale,mobile);bottom(w,h,scale,mobile);if(!panel)battleStrip(w,h,scale,mobile);
 dialogs();
 if(noticeTime>0){const width=Math.min(520,lw-24),x=(w-width*scale)/2,y=h-84*scale;draw.box(x,y,width*scale,72*scale,'toast');ui.area({x:x+12*scale,y:y+10*scale,width:(width-24)*scale,height:55*scale},()=>ui.style(__l10nStyle({text:{color:C.ink}})).paragraph(__displayText(notice),width-24,{size:12}));}
 // Model providers never receive platform tokens or authority handles.
}));

// localization-runtime:menu
import { installLanguageMenu as __installLanguageMenu } from "./l10n/menu.js";
__installLanguageMenu(false);
