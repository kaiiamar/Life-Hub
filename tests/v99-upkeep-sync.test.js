import {execFileSync} from 'node:child_process';
import {describe,expect,it,vi} from 'vitest';
import {createHarness,ROOT,source} from './harness.js';
import {authoritativeSplitFixture,currentDefaults,historyFixture} from './fixtures/lifehub-history.js';
function clone(value){return JSON.parse(JSON.stringify(value))}
const STAMP='2026-12-26T10:00:00.000Z';
const SEED_ITEM_IDS=['upk_seed_brows','upk_seed_laser','upk_seed_dentist','upk_seed_hair'];
function query(entries){return {forEach:function(callback){entries.forEach(function(entry){callback({id:entry.id,data:function(){return clone(entry.value)}})})}}}
function resolveStamps(value){if(value&&typeof value==='object'){if(value.__serverTimestamp===true)return STAMP;if(Array.isArray(value))return value.map(resolveStamps);const out={};Object.keys(value).forEach(function(key){out[key]=resolveStamps(value[key])});return out}return value}
function debt(id,name,pence){return {id:id,name:name,balance:pence/100,balancePence:pence,startingBalance:pence/100,startingBalancePence:pence,priority:'High',color:'#f43f5e',note:''}}
function goal(id,name,current,target){return {id:id,name:name,target:target/100,targetPence:target,current:current/100,currentPence:current,priority:'Medium',icon:'🎯',deadline:'',note:'',color:'#7D183F'}}
function record(data,revision){return {data:clone(data),deleted:false,revision:revision||1,schemaVersion:8,updatedAt:STAMP,updatedBy:'synthetic-client'}}
// The user's cloud before v99: synced finance, the v93 payday seed already done (so its line is a no-op), no upkeep doc.
function cloudBeforeSeed(){
  const value=authoritativeSplitFixture(),store={root:clone(value.root),domains:{},writes:[]};value.records.forEach(function(item){store.domains[item.id]=clone(item.value)});
  store.domains.debts.data=[debt('d-barclay','Barclaycard',283000),debt('d-amex','American Express',102500)];
  store.domains.savingsGoals.data=[goal('g-house','House Deposit',28300,1500000)];
  store.domains.debtPayments.data=[];store.domains.savingsDeposits.data=[];
  store.domains.yearReset=record({__reset2027V1:true,__paydayPlan2027V1:true});store.domains.paydayPlan=record([]);store.domains.movementOverrides=record({});
  return store;
}
let v98Sources=null;
try{v98Sources={persistence:execFileSync('git',['-C',ROOT,'show','ad4b82a:js/persistence.js'],{encoding:'utf8'}),lifeHub:execFileSync('git',['-C',ROOT,'show','ad4b82a:js/life-hub-v75.js'],{encoding:'utf8'})}}catch(e){v98Sources=null}
const v98Available=!!(v98Sources&&v98Sources.persistence.indexOf("var LIFEHUB_RELEASE='v98';")!==-1);
// options.v98 builds the window from the real v98 code; options.storage pre-fills localStorage before persistence loads its journal.
function device(store,options){
  options=options||{};
  const h=createHarness({today:'2026-12-26'}),{window}=h;window.STATE=historyFixture('v77');window.DEFAULT_STATE=currentDefaults();window.DEFAULT_STATE.movementOverrides={};window.DEFAULT_STATE.yearReset={};window.DEFAULT_STATE.paydayPlan=[];
  if(!options.v98)window.DEFAULT_STATE.upkeep={items:[],log:[]};
  window.KEY='yp26_v3';window.setSyncStatus=function(){};window._showSignIn=function(){};window.fmtMoney=function(v){return '£'+Number(v||0).toFixed(2)};
  if(options.storage){
    Object.keys(options.storage).forEach(function(key){window.localStorage.setItem(key,options.storage[key])});
    // The journal's metadata lists the cloud's boolean marker domains (__mondayWeeksV1 and others). _knownDataDomain only
    // accepts those when the pre-load STATE already holds them, so give the reopening window the same markers. Without this
    // the harness (and real state.js, whose DEFAULT_STATE lacks several of them) rejects the journal at load for v98 and v99 alike.
    Object.keys(store.domains).forEach(function(id){if(typeof store.domains[id].data==='boolean')window.STATE[id]=store.domains[id].data});
  }
  if(options.v98){window.eval(v98Sources.lifeHub);window.eval(v98Sources.persistence)}else{window.eval(source('js/life-hub-v75.js'));h.loadPersistence();window.eval(source('js/upkeep.js'))}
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
function storage(window){const out={};for(let i=0;i<window.localStorage.length;i++){const key=window.localStorage.key(i);out[key]=window.localStorage.getItem(key)}return out}
function headState(window){const marker=window._journalMarker(window.localStorage.getItem('lifehub_journal_head_v2'));return window._readJournalSlot(marker.slot,2).state}
function cloudData(store){const out={};Object.keys(store.domains).forEach(function(id){out[id]=clone(store.domains[id].data)});return out}

describe('v99 upkeep seed upload',function(){
  it('uploads one new upkeep document on the first load and edits no existing domain',async function(){
    expect(UPKEEP_SEED_LINE).toContain('saveStateOrRollback(_upkeepSnap');
    const store=cloudBeforeSeed(),yearReset=clone(store.domains.yearReset);
    const first=await openApp(device(store));
    expect(diagnostic(first)).toBeNull();
    expect(store.writes).toEqual(['upkeep']);
    expect(store.domains.yearReset).toEqual(yearReset);
    const doc=store.domains.upkeep;
    expect(doc.revision).toBe(1);expect(doc.data.__upkeepV1).toBe(true);
    expect(doc.data.items.map(function(item){return item.id})).toEqual(SEED_ITEM_IDS);
    expect(doc.data.log).toEqual([{id:'upl_seed_brows_20261223',itemId:'upk_seed_brows',date:'2026-12-23',note:''}]);
    expect(first.STATE.upkeep).toEqual(doc.data);expect(Object.keys(first._pendingDomains)).toEqual([]);
  });
  it('bootstraps a fresh second device cleanly and queues nothing',async function(){
    const store=cloudBeforeSeed(),first=await openApp(device(store)),writes=store.writes.length;
    const second=device(store);await bootstrap(second);
    expect(diagnostic(second)).toBeNull();
    expect(second.STATE.upkeep).toEqual(first.STATE.upkeep);
    seed(second);second.finishDataBootstrap();
    expect(Object.keys(second._pendingDomains)).toEqual([]);
    await second._flushPendingWrites();expect(store.writes.length).toBe(writes);
  });
  it('converges when two devices seed at the same time',async function(){
    const store=cloudBeforeSeed(),a=device(store),b=device(store);
    await bootstrap(a);await bootstrap(b);
    seed(a);seed(b);a.finishDataBootstrap();b.finishDataBootstrap();
    await a._flushPendingWrites();await b._flushPendingWrites();
    expect(a._syncConflicts).toEqual({});expect(b._syncConflicts).toEqual({});
    expect(diagnostic(a)).toBeNull();expect(diagnostic(b)).toBeNull();
    expect(store.domains.upkeep.revision).toBe(1);
    expect(store.writes.filter(function(id){return id==='upkeep'})).toHaveLength(1);
    expect(a.STATE.upkeep).toEqual(b.STATE.upkeep);expect(b.STATE.upkeep).toEqual(store.domains.upkeep.data);
  });
  it('round-trips through backup, export and import-mode preparation',async function(){
    const store=cloudBeforeSeed(),window=await openApp(device(store));
    window._downloadJson=function(){};
    const payload=window.downloadLifeHubBackup('life-hub-test');
    expect(payload.state.upkeep).toEqual(window.STATE.upkeep);
    const prepared=window.prepareLifeHubCandidate(clone(payload.state),{importMode:true});
    expect(prepared.ok).toBe(true);expect(prepared.state.upkeep).toEqual(window.STATE.upkeep);
  });
  it('composes a cloud copy without an upkeep document (optional domain)',async function(){
    const store=cloudBeforeSeed(),window=device(store);await bootstrap(window);
    expect(store.domains.upkeep).toBeUndefined();
    expect(diagnostic(window)).toBeNull();
    expect(window.LIFEHUB_SPLIT_CORE_DOMAINS).not.toContain('upkeep');
    expect(Object.prototype.hasOwnProperty.call(window.LIFEHUB_SPLIT_MARKERS,'upkeep')).toBe(false);
  });
});

describe('v99 upkeep with real v98 code',function(){
  it.skipIf(!v98Available)('blocks v98 without losing data and recovers on v99',async function(){
    const store=cloudBeforeSeed();
    // 1) The v98 device opens before the seed and establishes its journal. Then v99 device A seeds.
    const old=await openApp(device(store,{v98:true}));
    expect(old.LIFEHUB_RELEASE).toBe('v98');expect(diagnostic(old)).toBeNull();
    const a=await openApp(device(store));expect(store.domains.upkeep.data.__upkeepV1).toBe(true);
    const upkeepBefore=clone(store.domains.upkeep),cloudBefore=cloudData(store);
    // 2) The v98 device reopens against the seeded cloud: blocked, local copy kept.
    const reopened=device(store,{v98:true,storage:storage(old)});
    await bootstrap(reopened);
    expect(diagnostic(reopened)).toContain('unknown-domain-id');
    expect(reopened.STATE).toEqual(headState(reopened));
    expect(reopened.STATE.upkeep).toBeUndefined();
    reopened.finishDataBootstrap();
    // 3) A v98 habit log saves locally and never touches the upkeep doc or replaces another domain.
    reopened.STATE.habits.push({id:'v98-habit',name:'Stretch',freq:'daily',badge:'per',anchor:'anytime',icon:'',note:'',startDate:'2026-12-26',logs:{'2026-12-26':true},integrationKeys:[],provenanceVersion:1,logProvenance:{'2026-12-26':{manual:true,sources:{}}},lifecycle:{version:1,inactivePeriods:[]}});
    expect(reopened.saveState()).toBe(true);
    expect(headState(reopened).habits.find(function(h){return h.id==='v98-habit'}).logs['2026-12-26']).toBe(true);
    await reopened._flushPendingWrites();
    expect(store.domains.upkeep).toEqual(upkeepBefore);
    const after=cloudData(store);
    Object.keys(cloudBefore).forEach(function(id){if(id!=='habits')expect(after[id]).toEqual(cloudBefore[id])});
    // Observed: v98's revision-checked habits transaction reads only the root and the habits doc, so the edit uploads even
    // while its bootstrap is blocked. The other habits are kept as they were.
    expect(store.writes).toEqual(['upkeep','habits']);
    expect(after.habits.filter(function(h){return h.id!=='v98-habit'})).toEqual(cloudBefore.habits);
    expect(store.domains.habits.revision).toBe(2);
    // 4) The same localStorage on v99 bootstraps cleanly and uploads the v98 edit.
    const updated=device(store,{storage:storage(reopened)});
    await bootstrap(updated);
    expect(diagnostic(updated)).toBeNull();
    seed(updated);updated.finishDataBootstrap();await updated._flushPendingWrites();
    expect(diagnostic(updated)).toBeNull();
    expect(store.domains.habits.data.find(function(h){return h.id==='v98-habit'}).logs['2026-12-26']).toBe(true);
    expect(updated.STATE.upkeep).toEqual(a.STATE.upkeep);expect(store.domains.upkeep.data).toEqual(a.STATE.upkeep);
    expect(Object.keys(updated._pendingDomains)).toEqual([]);
  });
});
