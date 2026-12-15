import fs from 'node:fs';
import path from 'node:path';
import {JSDOM} from 'jsdom';
import {describe,expect,it,vi} from 'vitest';
import {ROOT,createHarness,source} from './harness.js';
import {authoritativeSplitFixture,currentDefaults,historyFixture} from './fixtures/lifehub-history.js';
function installV75(today,state){
  const h=createHarness({today:today,state:state});
  h.window.nav=function(){};
  h.window.fmtMoney=function(n){return '£'+Number(n||0)};
  h.window.eval(source('js/life-hub-v75.js'));
  return h;
}
function completedHistorical(window,date){
  const occurrence=window.winterArcLegacyOccurrence(date);
  return {
    id:occurrence.id,occurrenceId:occurrence.id,planId:occurrence.planId,planVersion:occurrence.planVersion,planContentRevision:'1.2',date:date,
    code:occurrence.code,label:'Preserved '+occurrence.code,kind:occurrence.kind,status:'completed',qualifies:true,durationSec:2700,manualCompletion:true,
    startedAt:date+'T09:00:00.000Z',completedAt:date+'T09:45:00.000Z',exercises:[]
  };
}
function r2(id,date,label){return {id:id,date:date,status:'completed',qualifies:true,planContentRevision:'R2',kind:'strength',label:label,completedAt:date+'T10:00:00.000Z'}}
function parityFixture(){
  const h=createHarness({today:'2027-01-28'}),window=h.window,state=h.state;
  [completedHistorical(window,'2026-10-09'),completedHistorical(window,'2026-10-12')].forEach(function(session){state.trainingSessions[session.id]=session});
  state.trainingSessions.r2a=r2('r2a','2027-01-05','Upper A');
  state.trainingSessions.r2b=r2('r2b','2027-01-12','Lower A');
  function done(date){const occurrence=window.fixedWorkoutOccurrence(date);return [occurrence.id,{occurrenceId:occurrence.id,date:date}]}
  state.movementOverrides={
    '2027-01-18':{version:1,moves:{},alternatives:{},completions:Object.fromEntries([done('2027-01-18'),done('2027-01-20'),done('2027-01-23'),done('2027-01-24')])},
    '2027-01-25':{version:1,moves:{},alternatives:{'2027-01-27':{id:'movement-alt__2027-01-27',type:'Hike',durationMin:120,note:'',replacedOccurrenceId:window.fixedWorkoutOccurrence('2027-01-27').id,resolution:'replace'}},completions:Object.fromEntries([done('2027-01-25')])}
  };
  state.dailyCheckIns={
    '2026-10-10':{manualConfirmations:{workout:true,reading:true}},
    '2026-10-12':{manualConfirmations:{eating:true}},
    '2027-01-26':{plannedWorkoutCompleted:true,manualConfirmations:{workout:true}},
    '2027-01-27':{steps:9000}
  };
  state.water={'2027-01-26':8,'2027-01-27':4};
  return state;
}
describe('v92 retirements keep session counts unchanged',function(){
  it('counts the same sessions, movement and basics as the base code',function(){
    const {window,document}=installV75('2027-01-28',parityFixture());
    const model=window.rollingInsightModel('2027-01-28');
    document.body.insertAdjacentHTML('beforeend','<div id="v75-movement"></div>');
    window.renderMovementV75();
    const heading=Array.from(document.querySelectorAll('#v75-movement h2')).map(function(node){return node.textContent}).find(function(text){return /required days complete/.test(text)});
    // Recorded on the unchanged v91 base code (966a97a) before any retirement.
    expect(model.sessions.length).toBe(2);
    expect(model.movement).toEqual({strength:4,other:3});
    expect(model.basics).toEqual({steps:1,water:1,workout:7});
    expect(heading).toBe('2 of 5 required days complete');
  });
});

const RETIRED_TEXT=['Winter Arc','75 Me','TEMPORARY','AWS'];
const RETIRED_FILES=['js/winter-arc.js','js/challenge.js','js/skincare.js','js/relationships.js','js/gratitude.js'];
const AWS_REMINDER={id:'aws-study',label:'AWS study',emoji:'📘',message:'AWS study is ready when you are. Log your actual minutes in Life Hub.',enabled:true,schedule:{type:'weekly',days:[1,4,5],time:'14:00'},startDate:'2026-11-16',endDate:'2026-12-31'};
const STUDY={version:2,commitment:{label:'AWS study',startDate:'2026-11-16',endDate:'2026-12-31',targetPerWeek:3,minimumMinutes:30,dueDays:[1,4,5],time:'14:00'},sessions:{study_a:{id:'study_a',version:2,date:'2026-11-16',minutes:45,note:'',loggedAt:'2026-11-16T15:00:00.000Z'}}};
function clone(value){return JSON.parse(JSON.stringify(value))}
function query(records){return {forEach:function(callback){records.forEach(function(record){callback({id:record.id,data:function(){return clone(record.value)}})})}}}
function setup(today){const h=createHarness({today:today}),{window}=h;window.STATE=historyFixture('v77');window.DEFAULT_STATE=currentDefaults();window.DEFAULT_STATE.movementOverrides={};window.KEY='yp26_v3';window.setSyncStatus=function(){};window._showSignIn=function(){};window.fmtMoney=function(value){return '£'+Number(value||0).toFixed(2)};window.eval(source('js/life-hub-v75.js'));h.loadPersistence();window._scheduleCloudFlush=function(){};window._firebaseReady=true;window._authUser={uid:'synthetic-user'};window._ensureSignedIn=function(callback){callback(window._authUser)};window.firebase={firestore:{FieldValue:{serverTimestamp:function(){return 'synthetic-server-time'}}}};return window}
function install(window,value){window.syncDoc={get:vi.fn().mockResolvedValue({exists:true,data:function(){return value.root}}),set:vi.fn().mockResolvedValue(),collection:function(){return {get:function(){return Promise.resolve(query(value.records))},doc:function(id){return {id:id,set:vi.fn().mockResolvedValue(),delete:vi.fn().mockResolvedValue()}}}}};window.db={runTransaction:vi.fn()}}
function bootstrap(window,value){install(window,value);return new Promise(function(resolve){window.loadFromCloud(resolve)})}
function record(value,domain){return value.records.find(function(item){return item.id===domain}).value}
function legacySession(window,date){const occurrence=window.winterArcLegacyOccurrence(date);return {id:occurrence.id,occurrenceId:occurrence.id,planId:occurrence.planId,planVersion:occurrence.planVersion,planContentRevision:'1.2',date:date,code:occurrence.code,label:'Preserved '+occurrence.code,kind:occurrence.kind,status:'completed',qualifies:true,durationSec:2700,manualCompletion:true,startedAt:date+'T09:00:00.000Z',completedAt:date+'T09:45:00.000Z',exercises:[{id:occurrence.id+'__historic',exerciseId:'historic',name:'Historical movement',sets:[{id:occurrence.id+'__historic__s1',loadKg:17,reps:7,done:true,pain:'Niggle'}]}]}}
function retiredData(window){
  const harness=createHarness(),challenge=clone(harness.state.challenges),habits=clone(window.STATE.habits).concat(clone(harness.state.habits.filter(function(habit){return habit.id!=='steps-towards-10k-v1'})));
  const sessions={};[legacySession(window,'2026-10-09'),legacySession(window,'2026-10-12')].forEach(function(session){sessions[session.id]=session});
  return {challenges:challenge,habits:habits,trainingSessions:sessions,study:clone(STUDY),reminders:[clone(AWS_REMINDER)],
    skincare:{products:[{id:'product-one',name:'Neutral cleanser'}]},gratitude:[{id:'gratitude-one',date:'2026-11-10',wins:'Neutral win',gratitude:'Neutral thanks'}],relationships:[{id:'relationship-one',name:'Neutral friend',cat:'Friend',freq:14,icon:'',lastContact:'2026-11-01'}]};
}
function pageText(today,time){
  const window=setup(today),data=retiredData(window);Object.assign(window.STATE,clone(data));
  window.eval('var _lastCloudUpdatedAt=null;');
  if(time){const BaseDate=window.Date,instant=today+'T'+time;window.Date=class extends BaseDate{constructor(...args){super(...(args.length?args:[instant]))}static now(){return new BaseDate(instant).getTime()}}}
  const dom=new JSDOM(source('index.html')).window.document;window.document.body.innerHTML=dom.getElementById('main-content').outerHTML;
  ['dashboard','workout','more'].forEach(function(page){window.renderPage(page)});
  ['v75-dashboard','v75-movement','v75-insights','v75-reset','v75-settings'].forEach(function(id){const el=window.document.getElementById(id);expect(el,id).toBeTruthy();expect(el.textContent.trim().length,id).toBeGreaterThan(0)});
  return window.document.body.textContent;
}
describe('v92 retired programmes stay out of the live app',function(){
  it.each([['2026-11-16','14:00:00'],['2027-01-04','12:00:00']])('renders no Winter Arc, 75 Me or AWS study text on %s',function(today,time){
    const text=pageText(today,time);
    RETIRED_TEXT.forEach(function(word){expect(text,word).not.toContain(word)});
  });
  it('retires the aws-study reminder without deleting it',async function(){
    const window=setup('2026-11-16');
    expect(window.LIFE_HUB_V75_REMINDER_DEFAULTS.map(function(item){return item.id})).not.toContain('aws-study');
    window.STATE.reminders=[clone(AWS_REMINDER)];
    expect(window.migrateLifeHubV75().changed).toBe(true);
    expect(window.STATE.reminders.find(function(item){return item.id==='aws-study'})).toMatchObject({enabled:false,startDate:'2026-11-16',endDate:'2026-12-31'});
    window.eval(source('js/init.js').match(/function getReminders\(\)\{[\s\S]*?\n\}/)[0]);
    window.STATE.reminders.find(function(item){return item.id==='aws-study'}).enabled=true;
    expect(window.getReminders().map(function(item){return item.id})).not.toContain('aws-study');
  });
  it('loads no retired file and the retired files are gone',function(){
    RETIRED_FILES.forEach(function(file){expect(fs.existsSync(path.join(ROOT,file)),file).toBe(false)});
    const sources=['index.html','sw.js'].concat(fs.readdirSync(path.join(ROOT,'js')).filter(function(name){return name.endsWith('.js')}).map(function(name){return 'js/'+name}));
    sources.forEach(function(file){const text=source(file);RETIRED_FILES.forEach(function(retired){expect(text,file+' -> '+retired).not.toContain(path.basename(retired))})});
    expect(source('index.html')).toContain('js/workout-engine.js?v=');
    expect(source('index.html')).toContain('js/daily-basics.js?v=');
  });
  it('bootstraps old Winter Arc, challenge, study, skincare, gratitude and relationships data from split cloud',async function(){
    const window=setup('2026-12-14'),value=authoritativeSplitFixture(),data=retiredData(window);
    Object.keys(data).forEach(function(domain){record(value,domain).data=clone(data[domain])});
    await bootstrap(window,value);
    expect(window.eval('_cloudIssue')).toBeFalsy();
    Object.keys(data).forEach(function(domain){expect(window.STATE[domain],domain).toEqual(data[domain])});
    const prepared=window.prepareLifeHubCandidate(clone(window.STATE),{savingsGoalsMigrationSource:'local'});
    expect(prepared.ok).toBe(true);
    expect(window.validateLifeHubState(clone(window.STATE),{importMode:true})).toEqual({ok:true,errors:[]});
  });
});
