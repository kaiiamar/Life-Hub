import {describe,expect,it,vi} from 'vitest';
import {createHarness,source} from './harness.js';
import {authoritativeSplitFixture,currentDefaults,historyFixture} from './fixtures/lifehub-history.js';
function clone(value){return JSON.parse(JSON.stringify(value))}
const STAMP='2026-12-26T10:00:00.000Z';
function query(entries){return {forEach:function(callback){entries.forEach(function(entry){callback({id:entry.id,data:function(){return clone(entry.value)}})})}}}
function resolveStamps(value){if(value&&typeof value==='object'){if(value.__serverTimestamp===true)return STAMP;if(Array.isArray(value))return value.map(resolveStamps);const out={};Object.keys(value).forEach(function(key){out[key]=resolveStamps(value[key])});return out}return value}
function debt(id,name,pence){return {id:id,name:name,balance:pence/100,balancePence:pence,startingBalance:pence/100,startingBalancePence:pence,priority:'High',color:'#f43f5e',note:''}}
function goal(id,name,current,target){return {id:id,name:name,target:target/100,targetPence:target,current:current/100,currentPence:current,priority:'Medium',icon:'🎯',deadline:'',note:'',color:'#7D183F'}}
function record(data,revision){return {data:clone(data),deleted:false,revision:revision||1,schemaVersion:8,updatedAt:STAMP,updatedBy:'synthetic-client'}}
// A synced cloud copy, as in v99-upkeep-sync.
function cloudBeforeSeed(){
  const value=authoritativeSplitFixture(),store={root:clone(value.root),domains:{},writes:[]};value.records.forEach(function(item){store.domains[item.id]=clone(item.value)});
  store.domains.debts.data=[debt('d-barclay','Barclaycard',283000),debt('d-amex','American Express',102500)];
  store.domains.savingsGoals.data=[goal('g-house','House Deposit',28300,1500000)];
  store.domains.debtPayments.data=[];store.domains.savingsDeposits.data=[];
  store.domains.yearReset=record({__reset2027V1:true,__paydayPlan2027V1:true});store.domains.paydayPlan=record([]);store.domains.movementOverrides=record({});
  return store;
}
function device(store){
  const h=createHarness({today:'2026-12-31'}),{window}=h;window.STATE=historyFixture('v77');window.DEFAULT_STATE=currentDefaults();window.DEFAULT_STATE.movementOverrides={};window.DEFAULT_STATE.yearReset={};window.DEFAULT_STATE.paydayPlan=[];
  window.DEFAULT_STATE.upkeep={items:[],log:[]};
  window.KEY='yp26_v3';window.setSyncStatus=function(){};window._showSignIn=function(){};window.fmtMoney=function(v){return '£'+Number(v||0).toFixed(2)};
  window.eval(source('js/life-hub-v75.js'));h.loadPersistence();window.eval(source('js/upkeep.js'));
  window._scheduleCloudFlush=function(){};window._firebaseReady=true;window._authUser={uid:'synthetic-user'};window._ensureSignedIn=function(cb){cb(window._authUser)};
  function snap(value){return {exists:value!==undefined&&value!==null,data:function(){return value===undefined?undefined:clone(value)}}}
  const domainsRef={get:function(){return Promise.resolve(query(Object.keys(store.domains).map(function(id){return {id:id,value:store.domains[id]}})))},doc:function(id){return {id:id}}};
  const syncDoc={id:'kai',get:function(){return Promise.resolve(snap(store.root))},collection:function(){return domainsRef}};window.syncDoc=syncDoc;
  window.db={runTransaction:function(callback){const writes=[];const tx={get:function(ref){return Promise.resolve(ref===syncDoc?snap(store.root):snap(store.domains[ref.id]))},set:function(ref,data){writes.push({ref:ref,data:clone(data)})}};return Promise.resolve(callback(tx)).then(function(result){writes.forEach(function(w){store.writes.push(w.ref.id);store.domains[w.ref.id]=resolveStamps(w.data)});return result})}};
  window.firebase={firestore:{FieldValue:{serverTimestamp:function(){return {__serverTimestamp:true}}}}};
  vi.spyOn(window.console,'warn').mockImplementation(function(){});
  return window;
}
function initLine(text){return source('js/init.js').split('\n').find(function(line){return line.indexOf(text)!==-1})}
// The real init.js seed statements, run between loadFromCloud and finishDataBootstrap as the app does.
const PAYDAY_SEED_LINE=initLine('runPaydayPlanSeed2027V1(STATE)');
const UPKEEP_SEED_LINE=initLine('runUpkeepSeedV99(STATE)');
function bootstrap(window){return new Promise(function(resolve){window.loadFromCloud(resolve)})}
function seed(window){window.eval(PAYDAY_SEED_LINE);window.eval(UPKEEP_SEED_LINE)}
async function openApp(window){await bootstrap(window);seed(window);window.finishDataBootstrap();await window._flushPendingWrites();return window}
function diagnostic(window){return window._cloudIssue?window._syncDiagnosticText(window._cloudIssue):null}


function steps(window,key){return (window.STATE.dailyCheckIns[key]||{}).steps}
function habitTicked(window,key){return window.resolveManagedStepsHabit(window.STATE,{create:false}).habit.logs[key]===true}
const DAYS=[{date:'2026-12-29',steps:9100},{date:'2026-12-30',steps:5200,waterMl:900}];

describe('v100 steps and water through a synced copy',function(){
  it('saves a hand-typed total over 8,000 steps and uploads it with the habit tick',async function(){
    const store=cloudBeforeSeed(),window=await openApp(device(store));
    expect(window.setDailySteps('2026-12-30',9100)).toBe(true);await window._flushPendingWrites();await window._flushPendingWrites();
    expect(store.domains.dailyCheckIns.data['2026-12-30'].steps).toBe(9100);expect(Object.keys(window._pendingDomains)).toEqual([]);expect(diagnostic(window)).toBeNull();
    const second=await openApp(device(store));expect(diagnostic(second)).toBeNull();expect(steps(second,'2026-12-30')).toBe(9100);expect(habitTicked(second,'2026-12-30')).toBe(true);
  });
  it('still rejects a full state whose steps and habit tick disagree',async function(){
    const window=await openApp(device(cloudBeforeSeed())),state=clone(window.STATE);state.dailyCheckIns['2026-12-30']={date:'2026-12-30',steps:9100};
    expect(window.validateLifeHubState(state,{importMode:false,requireCore:true,strictCurrent:true}).ok).toBe(false);
  });
  it('uploads copied totals, and a second device opens cleanly with nothing to copy',async function(){
    const store=cloudBeforeSeed(),first=await openApp(device(store));
    expect(first.applySavedHealthDays(DAYS)).toBe(true);await first._flushPendingWrites();await first._flushPendingWrites();
    expect(Object.keys(first._pendingDomains)).toEqual([]);expect(first._syncConflicts).toEqual({});expect(diagnostic(first)).toBeNull();
    const second=await openApp(device(store)),writes=store.writes.length;
    expect(second.applySavedHealthDays(DAYS)).toBe(false);await second._flushPendingWrites();expect(store.writes.length).toBe(writes);
    expect(steps(second,'2026-12-29')).toBe(9100);expect(habitTicked(second,'2026-12-29')).toBe(true);expect(second.waterMlForDate('2026-12-30')).toBe(900);
  });
  it('settles when two devices copy the same totals at once',async function(){
    const store=cloudBeforeSeed(),a=await openApp(device(store)),b=await openApp(device(store));
    a.applySavedHealthDays(DAYS);b.applySavedHealthDays(DAYS);
    for(let i=0;i<3;i++){await a._flushPendingWrites();await b._flushPendingWrites()}
    expect(a._syncConflicts).toEqual({});expect(b._syncConflicts).toEqual({});expect(Object.keys(b._pendingDomains)).toEqual([]);
    expect(steps(b,'2026-12-29')).toBe(9100);expect(b.waterMlForDate('2026-12-30')).toBe(900);
  });
});
