import {describe,expect,it,vi} from 'vitest';
import {createHarness,source} from './harness.js';
import {authoritativeSplitFixture,currentDefaults,historyFixture} from './fixtures/lifehub-history.js';
function clone(value){return JSON.parse(JSON.stringify(value))}
const STAMP='2026-12-19T14:35:00.000Z';
const SEED_IDS=['saving_seed2027_bodrum','saving_seed2027_safety','saving_seed2027_gifts'];
function query(entries){return {forEach:function(callback){entries.forEach(function(entry){callback({id:entry.id,data:function(){return clone(entry.value)}})})}}}
function resolveStamps(value){if(value&&typeof value==='object'){if(value.__serverTimestamp===true)return STAMP;if(Array.isArray(value))return value.map(resolveStamps);const out={};Object.keys(value).forEach(function(key){out[key]=resolveStamps(value[key])});return out}return value}
function debt(id,name,pence){return {id:id,name:name,balance:pence/100,balancePence:pence,startingBalance:pence/100,startingBalancePence:pence,priority:'High',color:'#f43f5e',note:''}}
function goal(id,name,current,target){return {id:id,name:name,target:target/100,targetPence:target,current:current/100,currentPence:current,priority:'Medium',icon:'🎯',deadline:'',note:'',color:'#7D183F'}}
function record(data,revision){return {data:clone(data),deleted:false,revision:revision||1,schemaVersion:8,updatedAt:STAMP,updatedBy:'synthetic-client'}}
// The user's situation before the v93 seed: synced debts and a House Deposit goal, none of the three goals the seed creates.
function cloudBeforeSeed(){
  const value=authoritativeSplitFixture(),store={root:clone(value.root),domains:{},writes:[]};value.records.forEach(function(item){store.domains[item.id]=clone(item.value)});
  store.domains.debts.data=[debt('d-barclay','Barclaycard',283000),debt('d-amex','American Express',102500),debt('d-monzo','Monzo Flex',78000),debt('d-paypal','PayPal Pay in 3',37807),debt('d-verycc','Very Credit Card',19000),debt('d-very','Very',8500)];
  store.domains.savingsGoals.data=[goal('g-house','House Deposit',28300,1500000)];
  store.domains.debtPayments.data=[];store.domains.savingsDeposits.data=[];
  return store;
}
function device(store,localState){
  const h=createHarness({today:'2026-12-19'}),{window}=h;window.STATE=localState?clone(localState):historyFixture('v77');window.DEFAULT_STATE=currentDefaults();window.DEFAULT_STATE.movementOverrides={};window.DEFAULT_STATE.yearReset={};window.DEFAULT_STATE.paydayPlan=[];window.KEY='yp26_v3';window.setSyncStatus=function(){};window._showSignIn=function(){};window.fmtMoney=function(v){return '£'+Number(v||0).toFixed(2)};window.eval(source('js/life-hub-v75.js'));
  h.loadPersistence();window._scheduleCloudFlush=function(){};window._firebaseReady=true;window._authUser={uid:'synthetic-user'};window._ensureSignedIn=function(cb){cb(window._authUser)};
  function snap(value){return {exists:value!==undefined&&value!==null,data:function(){return value===undefined?undefined:clone(value)}}}
  const domainsRef={get:function(){return Promise.resolve(query(Object.keys(store.domains).map(function(id){return {id:id,value:store.domains[id]}})))},doc:function(id){return {id:id}}};
  const syncDoc={id:'kai',get:function(){return Promise.resolve(snap(store.root))},collection:function(){return domainsRef}};window.syncDoc=syncDoc;
  window.db={runTransaction:function(callback){const writes=[];const tx={get:function(ref){return Promise.resolve(ref===syncDoc?snap(store.root):snap(store.domains[ref.id]))},set:function(ref,data){writes.push({ref:ref,data:clone(data)})}};return Promise.resolve(callback(tx)).then(function(result){writes.forEach(function(w){store.writes.push(w.ref.id);store.domains[w.ref.id]=resolveStamps(w.data)});return result})}};
  window.firebase={firestore:{FieldValue:{serverTimestamp:function(){return {__serverTimestamp:true}}}}};
  vi.spyOn(window.console,'warn').mockImplementation(function(){});
  return window;
}
// The real init.js seed statement, run between loadFromCloud and finishDataBootstrap as the app does.
const INIT_SEED_LINE=source('js/init.js').split('\n').find(function(line){return line.indexOf('runPaydayPlanSeed2027V1(STATE)')!==-1});
function bootstrap(window){return new Promise(function(resolve){window.loadFromCloud(resolve)})}
async function openApp(window){await bootstrap(window);window.eval(INIT_SEED_LINE);window.finishDataBootstrap();await window._flushPendingWrites();return window}
function diagnostic(window){return window._cloudIssue?window._syncDiagnosticText(window._cloudIssue):null}
function lines(state){return state.paydayPlan.reduce(function(all,p){return all.concat(p.items)},[])}
function seedGoalLines(state){return lines(state).filter(function(l){return SEED_IDS.indexOf(l.refId)!==-1})}
// What v93 left in the cloud: the seeded paydayPlan and yearReset uploaded, the seed's savingsGoals and debts edits not.
function v93AffectedCloud(){
  const store=cloudBeforeSeed(),seeded=clone(historyFixture('v77'));Object.keys(store.domains).forEach(function(id){seeded[id]=clone(store.domains[id].data)});
  const helper=device(store);helper.runPaydayPlanSeed2027V1(seeded);
  store.domains.paydayPlan=record(seeded.paydayPlan);store.domains.yearReset=record(seeded.yearReset);
  return {store:store,seeded:seeded};
}

describe('v94 payday plan seed upload (regression for the v93 invalid-reference block)',function(){
  it('uploads the seeded goals and debt edits with the plan, so a second device bootstraps and syncs',async function(){
    expect(INIT_SEED_LINE).toContain('saveStateOrRollback(_paydaySnap');
    const store=cloudBeforeSeed();
    const first=await openApp(device(store));
    expect(diagnostic(first)).toBeNull();
    const second=device(store);await bootstrap(second);
    // v93 code fails here with CODE data-validation, AREA paydayPlan, REASON invalid-reference, ERROR COUNT 16.
    expect(diagnostic(second)).toBeNull();
    expect(store.domains.savingsGoals.data.map(function(g){return g.id})).toEqual(['g-house'].concat(SEED_IDS));
    expect(store.domains.savingsGoals.data[0].isLifetimeIsa).toBe(true);
    expect(store.domains.debts.data.find(function(d){return d.id==='d-barclay'}).promoEndsOn).toBe('2027-08-19');
    expect(store.domains.yearReset.data.__paydayPlan2027V1).toBe(true);
    expect(store.writes.indexOf('savingsGoals')).toBeLessThan(store.writes.indexOf('paydayPlan'));
    expect(lines(second.STATE)).toHaveLength(30);expect(seedGoalLines(second.STATE)).toHaveLength(16);
    expect(second.STATE).toEqual(first.STATE);
    second.finishDataBootstrap();expect(Object.keys(second._pendingDomains)).toEqual([]);
  });
});

describe('v94 repair of a cloud left broken by v93',function(){
  it('reproduces the v93 diagnostic on the affected cloud when the repair is unavailable',async function(){
    const {store}=v93AffectedCloud(),window=device(store);delete window.repairPaydayPlanSeedGoalsV94;
    await bootstrap(window);
    expect(diagnostic(window)).toMatch(/AREA: paydayPlan\nSTAGE: current-validation\nFIELD: state\.paydayPlan\.\{index\}\.items\.\{index\}\.refId\nREASON: invalid-reference\nERROR COUNT: 16\n/);
  });
  it('recovers a device with no local copy on its next load, keeps every line, and syncs the repair',async function(){
    const {store,seeded}=v93AffectedCloud(),planBefore=clone(store.domains.paydayPlan.data);
    const window=await openApp(device(store));
    expect(diagnostic(window)).toBeNull();expect(Object.keys(window._pendingDomains)).toEqual([]);
    expect(window.STATE.paydayPlan).toEqual(planBefore);expect(lines(window.STATE)).toHaveLength(30);
    expect(window.STATE.savingsGoals).toEqual(seeded.savingsGoals);expect(window.STATE.debts).toEqual(seeded.debts);
    expect(store.domains.savingsGoals.data).toEqual(seeded.savingsGoals);expect(store.domains.debts.data).toEqual(seeded.debts);
    expect(store.domains.paydayPlan.data).toEqual(planBefore);expect(store.domains.paydayPlan.revision).toBe(1);
    const writes=store.writes.length,other=await openApp(device(store));
    expect(diagnostic(other)).toBeNull();expect(store.writes.length).toBe(writes);expect(other.STATE.savingsGoals).toEqual(seeded.savingsGoals);
  });
  it('restores the seeding device\'s own copy of a goal, including money it recorded',async function(){
    const {store,seeded}=v93AffectedCloud(),local=clone(seeded);
    const bodrum=local.savingsGoals.find(function(g){return g.id==='saving_seed2027_bodrum'});bodrum.current=50;bodrum.currentPence=5000;bodrum.note='Mine';
    const window=await openApp(device(store,local));
    expect(diagnostic(window)).toBeNull();
    expect(store.domains.savingsGoals.data.find(function(g){return g.id==='saving_seed2027_bodrum'})).toMatchObject({currentPence:5000,note:'Mine'});
    expect(seedGoalLines(window.STATE)).toHaveLength(16);
  });
  it('points lines at a goal of the same name created later with a different id, without a duplicate',async function(){
    const {store}=v93AffectedCloud();store.domains.savingsGoals.data.push(goal('g-bodrum-manual','Bodrum',1000,90000));
    const amounts=seedGoalLines({paydayPlan:store.domains.paydayPlan.data}).filter(function(l){return l.refId==='saving_seed2027_bodrum'}).map(function(l){return l.amountPence});
    const window=await openApp(device(store));
    expect(diagnostic(window)).toBeNull();
    const goals=store.domains.savingsGoals.data;
    expect(goals.filter(function(g){return /bodrum/i.test(g.name)}).map(function(g){return g.id})).toEqual(['g-bodrum-manual']);
    expect(goals.map(function(g){return g.id})).toEqual(['g-house','g-bodrum-manual','saving_seed2027_safety','saving_seed2027_gifts']);
    const plan=lines({paydayPlan:store.domains.paydayPlan.data});expect(plan).toHaveLength(30);
    expect(plan.filter(function(l){return l.refId==='g-bodrum-manual'}).map(function(l){return l.amountPence})).toEqual(amounts);
  });
  it('fills in a partly written cloud and keeps what is already there',async function(){
    const {store,seeded}=v93AffectedCloud(),safety=clone(seeded.savingsGoals.find(function(g){return g.id==='saving_seed2027_safety'}));
    safety.currentPence=30000;safety.current=300;store.domains.savingsGoals.data.push(safety);
    store.domains.yearReset=record({welcome2027DismissedV1:true},3);
    const window=await openApp(device(store));
    expect(diagnostic(window)).toBeNull();
    expect(store.domains.savingsGoals.data.map(function(g){return g.id})).toEqual(['g-house','saving_seed2027_safety','saving_seed2027_bodrum','saving_seed2027_gifts']);
    expect(store.domains.savingsGoals.data[1]).toEqual(safety);
    expect(store.domains.yearReset.data).toEqual({welcome2027DismissedV1:true,__paydayPlan2027V1:true});
    expect(lines(window.STATE)).toHaveLength(30);
  });
  it('keeps local saves strict: deleting a seed goal the plan still uses is rejected and the goal is unchanged',async function(){
    const store=cloudBeforeSeed(),window=await openApp(device(store));
    const bodrum=window.STATE.savingsGoals.find(function(g){return g.id==='saving_seed2027_bodrum'});bodrum.name='Bodrum trip';bodrum.current=777;bodrum.currentPence=77700;
    expect(window.saveState()).toBe(true);await window._flushPendingWrites();
    const before=clone(window.STATE.savingsGoals),writes=store.writes.length;
    window.STATE.savingsGoals=window.STATE.savingsGoals.filter(function(g){return g.id!=='saving_seed2027_bodrum'});
    expect(window.saveState()).toBe(false);
    expect(window.STATE.savingsGoals).toEqual(before);
    expect(window.STATE.savingsGoals.find(function(g){return g.id==='saving_seed2027_bodrum'})).toMatchObject({name:'Bodrum trip',currentPence:77700});
    expect(window._pendingDomains.savingsGoals).toBeUndefined();await window._flushPendingWrites();expect(store.writes.length).toBe(writes);
    expect(store.domains.savingsGoals.data.find(function(g){return g.id==='saving_seed2027_bodrum'})).toMatchObject({name:'Bodrum trip',currentPence:77700});
  });
  it('still rejects a payday line that points at a goal that is not a seed goal',async function(){
    const {store}=v93AffectedCloud();store.domains.savingsGoals.data.push(...clone(v93AffectedCloud().seeded.savingsGoals.slice(1)));
    store.domains.paydayPlan.data[1].items[2].refId='g-unknown';
    const window=device(store);await bootstrap(window);
    expect(diagnostic(window)).toMatch(/AREA: paydayPlan\n[\s\S]*REASON: invalid-reference\nERROR COUNT: 1\n/);
  });
});
