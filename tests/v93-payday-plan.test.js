import {JSDOM} from 'jsdom';
import {describe,expect,it,vi} from 'vitest';
import {createHarness,source} from './harness.js';
import {authoritativeSplitFixture,currentDefaults,historyFixture} from './fixtures/lifehub-history.js';
function clone(value){return JSON.parse(JSON.stringify(value))}
const DOC='https://claude.ai/artifact/T14WMBQd6CiPeR8FaTir2T';
const BOARD='https://claude.ai/artifact/UipiejMN3BAZPFevCSCyoh';
const GUILT=/\b(missed|late|behind|overdue)\b/i;
const STRICT={importMode:false,requireCore:true,strictCurrent:true};
function debt(id,name,pence,extra){return Object.assign({id:id,name:name,balance:pence/100,balancePence:pence,startingBalance:pence/100,startingBalancePence:pence,priority:'High',color:'#f43f5e',note:''},extra||{})}
function goal(id,name,current,target,extra){return Object.assign({id:id,name:name,target:target/100,targetPence:target,current:current/100,currentPence:current,priority:'Medium',icon:'🎯',deadline:'',note:'',color:'#7D183F'},extra||{})}
function line(id,kind,refId,amountPence,extra){return Object.assign({id:id,kind:kind,refId:refId,amountPence:amountPence,recordId:null},extra||{})}
function financeState(extra){return Object.assign({debts:[],savingsGoals:[],debtPayments:[],debtCharges:[],savingsDeposits:[],savingsWithdrawals:[],income:[],expenses:[],metrics:{weight:[]},goals:[],reminders:[],paydayCheckIns:{},study:{version:2,sessions:{}},yearReset:{},paydayPlan:[]},extra||{})}
function setup(today,extra){
  const h=createHarness({today:today||'2026-12-18'});
  Object.assign(h.state,financeState(extra));
  h.window.fmtMoney=function(value){return '£'+Number(value).toFixed(2)};h.window.nav=function(){};
  h.window.eval(source('js/life-hub-v75.js'));h.window.migrateLifeHubV76();
  h.window.fixedWorkoutOccurrence=function(){return null};h.window.effectiveWinterArcOccurrence=function(){return null};
  return h;
}
function withModals(h){h.window.document.body.innerHTML='<div class="app"><div id="v75-finance"></div><div id="v75-dashboard"></div><div id="v75-plan"></div></div><div id="modal" style="display:none"><div id="modal-content"></div></div>';h.window.eval(source('js/modals.js'));return h}
function finance(window){if(!window.document.getElementById('v75-finance'))window.document.body.insertAdjacentHTML('afterbegin','<div id="v75-finance"></div>');window.renderFinanceV75();return window.document.getElementById('v75-finance')}
function today(window){const dom=new JSDOM(source('index.html')).window.document;window.document.body.innerHTML=dom.getElementById('main-content').outerHTML;window.renderDashboardV75();return window.document.getElementById('v75-dashboard')}
function validator(){const h=createHarness({today:'2026-12-18'});h.window.DEFAULT_STATE=currentDefaults();h.window.DEFAULT_STATE.paydayPlan=[];h.loadPersistence();return h.window}
function strictState(extra){return Object.assign(currentDefaults(),{income:[],expenses:[],plannedPayments:[],yearReset:{},paydayPlan:[]},extra||{})}
function seedDebts(){return [debt('d-barclay','Barclaycard',283000),debt('d-amex','American Express',102500),debt('d-monzo','Monzo Flex',78000),debt('d-paypal','PayPal Pay in 3',37807),debt('d-verycc','Very Credit Card',19000),debt('d-very','Very',8500)]}
function seedGoals(){return [goal('g-house','House Deposit',28300,1500000),goal('g-bodrum','Bodrum trip',5000,90000)]}
function query(records){return {forEach:function(callback){records.forEach(function(record){callback({id:record.id,data:function(){return clone(record.value)}})})}}}
function cloudSetup(day){const h=createHarness({today:day}),{window}=h;window.STATE=historyFixture('v77');window.DEFAULT_STATE=currentDefaults();window.DEFAULT_STATE.movementOverrides={};window.DEFAULT_STATE.yearReset={};window.DEFAULT_STATE.paydayPlan=[];window.KEY='yp26_v3';window.setSyncStatus=function(){};window._showSignIn=function(){};window.fmtMoney=function(value){return '£'+Number(value||0).toFixed(2)};window.eval(source('js/life-hub-v75.js'));h.loadPersistence();window._scheduleCloudFlush=function(){};window._firebaseReady=true;window._authUser={uid:'synthetic-user'};window._ensureSignedIn=function(callback){callback(window._authUser)};window.firebase={firestore:{FieldValue:{serverTimestamp:function(){return 'synthetic-server-time'}}}};return window}
function bootstrap(window,value){window.syncDoc={get:vi.fn().mockResolvedValue({exists:true,data:function(){return value.root}}),set:vi.fn().mockResolvedValue(),collection:function(){return {get:function(){return Promise.resolve(query(value.records))},doc:function(id){return {id:id,set:vi.fn().mockResolvedValue(),delete:vi.fn().mockResolvedValue()}}}}};window.db={runTransaction:vi.fn()};return new Promise(function(resolve){window.loadFromCloud(resolve)})}
function submitSheet(window){window.document.querySelector('.v76-finance-form').dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true}))}
function set(window,id,value){const el=window.document.getElementById(id);el.value=value;return el}

describe('v93 0% end dates on debts',function(){
  it('saves, edits and clears promoEndsOn and promoNote through the debt modals',function(){
    const h=withModals(setup()),{window}=h;
    window.openModal('addDebt');
    set(window,'m-dname','Barclaycard');set(window,'m-dbalance','2830');set(window,'m-dpromo','1999-12-31');set(window,'m-dpromonote','Two parts');
    const before=JSON.stringify(window.STATE);
    expect(window.saveDebt()).toBe(false);expect(JSON.stringify(window.STATE)).toBe(before);
    set(window,'m-dpromo','2027-08-19');
    expect(window.saveDebt()).toBe(true);
    const saved=window.STATE.debts.at(-1);
    expect(saved).toMatchObject({name:'Barclaycard',balancePence:283000,promoEndsOn:'2027-08-19',promoNote:'Two parts'});
    window.openModal('editDebt',saved.id);
    expect(window.document.getElementById('m-dpromo').value).toBe('2027-08-19');expect(window.document.getElementById('m-dpromonote').value).toBe('Two parts');
    set(window,'m-dpromo','2027-09-01');set(window,'m-dpromonote','£250 until March, the rest until April');set(window,'m-dbalance','2800.50');
    expect(window.updateDebt(saved.id)).toBe(true);
    expect(window.STATE.debts.at(-1)).toMatchObject({balance:2800.5,balancePence:280050,promoEndsOn:'2027-09-01',promoNote:'£250 until March, the rest until April'});
    expect(h.emitted.at(-1)).toMatchObject({action:'debt-update',domains:['debts']});
    window.openModal('editDebt',saved.id);set(window,'m-dpromo','');set(window,'m-dpromonote','');
    expect(window.updateDebt(saved.id)).toBe(true);
    expect(window.STATE.debts.at(-1)).not.toHaveProperty('promoEndsOn');expect(window.STATE.debts.at(-1)).not.toHaveProperty('promoNote');
  });
  it('validates the new debt fields strictly',function(){
    const window=validator();
    expect(window.validateLifeHubState(strictState({debts:[debt('d1','Card',1000,{promoEndsOn:'2027-08-19',promoNote:'Fine'})]}),STRICT).ok).toBe(true);
    const badDate=window.validateLifeHubState(strictState({debts:[debt('d1','Card',1000,{promoEndsOn:'2027-02-30'})]}),STRICT);
    expect(badDate.ok).toBe(false);expect(badDate.errors.join(' ')).toMatch(/promoEndsOn/);
    expect(window.validateLifeHubState(strictState({debts:[debt('d1','Card',1000,{promoNote:'x'.repeat(121)})]}),STRICT).ok).toBe(false);
    expect(window.validateLifeHubState(strictState({savingsGoals:[goal('g1','House',100,1000,{isLifetimeIsa:'yes'})]}),STRICT).ok).toBe(false);
    expect(window.validateLifeHubState(strictState({savingsGoals:[goal('g1','House',100,1000,{isLifetimeIsa:true})]}),STRICT).ok).toBe(true);
  });
  it('shows the days left before the date and plain wording after it',function(){
    const extra={debts:[debt('d1','Barclaycard',283000,{promoEndsOn:'2027-08-19',promoNote:'Balance transfer'})]};
    let text=finance(setup('2026-12-18',extra).window).textContent;
    expect(text).toContain('0% until 19 Aug 2027 · 244 days');expect(text).toContain('Balance transfer');
    text=finance(setup('2027-08-18',extra).window).textContent;expect(text).toContain('0% until 19 Aug 2027 · 1 day');
    text=finance(setup('2027-08-20',extra).window).textContent;
    expect(text).toContain('0% ended on 19 Aug 2027');expect(text).not.toContain('0% until');
  });
});

describe('v93 payday plan projection',function(){
  function projectionState(){
    return {debts:[debt('a','Card A',100000,{promoEndsOn:'2027-06-30'}),debt('b','Card B',30000,{promoEndsOn:'2027-01-15'})],debtPayments:[{id:'pay-a',version:2,type:'payment',debtId:'a',date:'2026-12-01',amount:400,amountPence:40000,note:'',resultingBalancePence:100000,createdAt:'2026-12-01T12:00:00.000Z'}],paydayPlan:[
      {id:'p-past',payday:'2026-12-01',items:[line('l-past-a','debt','a',40000,{recordId:'pay-a'}),line('l-past-b','debt','b',30000)]},
      {id:'p-jan',payday:'2027-01-28',items:[line('l-jan-a','debt','a',50000),line('l-jan-b','debt','b',20000)]},
      {id:'p-feb',payday:'2027-02-26',items:[line('l-feb-a','debt','a',50000)]},
      {id:'p-mar',payday:'2027-03-26',items:[line('l-mar-b','debt','b',10000)]}
    ]};
  }
  it('subtracts only unticked lines on today and later paydays, in date order',function(){
    const {window}=setup('2026-12-18',projectionState());
    const result=window.paydayProjectionV93(window.STATE,'2026-12-18');
    expect({...result.clearedOn}).toEqual({a:'2027-02-26',b:'2027-03-26'});
    expect(Object.keys(result.clearedLine).sort()).toEqual(['l-feb-a','l-mar-b']);
    expect(result.debtFreeOn).toBe('2027-03-26');
    window.STATE.paydayPlan[3].items=[];
    expect(window.paydayProjectionV93(window.STATE,'2026-12-18').debtFreeOn).toBeNull();
  });
  it('says when the plan clears a debt in time and when it runs past the 0% date',function(){
    const {window}=setup('2026-12-18',projectionState());
    const el=finance(window),cards=Array.from(el.querySelectorAll('.v76-money-card'));
    expect(cards[0].textContent).toContain('Plan clears this on February payday');
    expect(cards[1].textContent).toContain('Plan clears this after its 0% ends');
    const plan=el.querySelector('details.v93-whole-plan');
    expect(plan.open).toBe(false);
    expect(plan.querySelector('.v93-plan-summary').textContent).toBe('Debt-free on March payday');
    expect(Array.from(plan.querySelectorAll('h3')).map(function(h){return h.textContent})).toEqual(['Earlier','Coming up']);
    expect(plan.querySelectorAll('.v93-cleared')).toHaveLength(2);
    expect(plan.querySelector('a').getAttribute('href')).toBe(DOC);
  });
  it('asks for paydays when there is no plan',function(){
    const {window}=setup('2026-12-18',{debts:[debt('a','Card',1000)]});
    const el=finance(window);
    expect(el.querySelector('.v93-plan-summary').textContent).toBe('Add paydays to see when you\'re debt-free');
    expect(el.querySelector('.v93-payday-card')).toBeNull();expect(el.querySelector('[data-v75-action="payday-add"]')).toBeTruthy();
  });
});

describe('v93 ticking payday lines',function(){
  function tickState(){return {debts:[debt('amex','Amex',100000)],savingsGoals:[goal('bodrum','Bodrum',0,90000)],paydayPlan:[{id:'p1',payday:'2026-12-24',availablePence:100000,items:[line('l1','debt','amex',65000),line('l2','saving','bodrum',18000,{note:'Holiday pot'})]}]}}
  it('creates exactly one ledger record, stores recordId and refuses a second tick',function(){
    const h=setup('2026-12-18',tickState()),{window}=h;
    const result=window.tickPaydayLineV93('p1','l1','650','2026-12-24','');
    expect(result.ok).toBe(true);
    expect(window.STATE.debtPayments).toHaveLength(1);
    expect(window.STATE.paydayPlan[0].items[0].recordId).toBe(result.record.id);
    expect(window.STATE.debts[0]).toMatchObject({balancePence:35000,balance:350});
    expect(h.emitted.at(-1).domains).toEqual(['debts','debtPayments','paydayPlan']);
    expect(window.tickPaydayLineV93('p1','l1','650','2026-12-24','')).toEqual({ok:false,code:'already'});
    expect(window.STATE.debtPayments).toHaveLength(1);
  });
  it('prefills the record sheet, ticks on save and sets paydayCheckIns with the last line',async function(){
    const h=withModals(setup('2026-12-24',tickState())),{window}=h;
    expect(window.tickPaydayLineV93('p1','l1','650','2026-12-24','').ok).toBe(true);
    let dash=today(window).textContent;
    expect(dash).toContain('Payday check-in');expect(dash).toContain('£650 → Amex · Done');expect(dash).toContain('£180 → Bodrum · Not ticked yet');
    withModals(h);finance(window);
    window.document.querySelector('[data-v75-action="payday-done"][data-v75-line="l2"]').click();
    expect(window.document.getElementById('v76-finance-title').textContent).toBe('Add savings');
    expect(window.document.getElementById('v76-finance-amount').value).toBe('180.00');
    expect(window.document.getElementById('v76-finance-date').value).toBe('2026-12-24');
    set(window,'v76-finance-amount','185');
    submitSheet(window);
    expect(window.STATE.savingsDeposits).toHaveLength(1);
    expect(window.STATE.savingsDeposits[0]).toMatchObject({goalId:'bodrum',amountPence:18500,date:'2026-12-24'});
    expect(window.STATE.paydayPlan[0].items[1].recordId).toBe(window.STATE.savingsDeposits[0].id);
    expect(window.STATE.savingsGoals[0].currentPence).toBe(18500);
    expect(window.STATE.paydayCheckIns['2026-12-24']).toMatchObject({date:'2026-12-24'});
    expect(h.emitted.at(-1).domains).toEqual(['savingsGoals','savingsDeposits','paydayPlan','paydayCheckIns']);
    const card=window.document.querySelector('.v93-payday-card');
    expect(card.textContent).toContain('TODAY IS PAYDAY');expect(card.textContent).toContain('Payday done');expect(card.textContent).toContain('Holiday pot');
  });
  it('unticks without deleting the record and points to Recent activity',function(){
    const h=withModals(setup('2026-12-18',tickState())),{window}=h;
    window.tickPaydayLineV93('p1','l1','650','2026-12-24','');finance(window);
    window.document.querySelector('[data-v75-action="payday-untick"]').click();
    expect(window.STATE.paydayPlan[0].items[0].recordId).toBeNull();
    expect(window.STATE.debtPayments).toHaveLength(1);expect(window.STATE.debts[0].balancePence).toBe(35000);
    expect(h.emitted.at(-1)).toMatchObject({action:'payday-line-untick',domains:['paydayPlan']});
    expect(window.document.getElementById('v93-payday-status').textContent).toBe('Unticked. The record is still in Recent activity.');
    expect(window.document.querySelector('[data-v75-line="l1"]').textContent).toBe('Done');
    expect(window.document.querySelector('.v93-payday-card').textContent).toContain('Not ticked yet');
  });
  it('rolls back the ledger row and recordId together when saving fails',function(){
    const h=createHarness({today:'2026-12-18',saveResult:false});Object.assign(h.state,financeState(tickState()));h.window.fmtMoney=function(v){return '£'+v};h.window.nav=function(){};h.window.eval(source('js/life-hub-v75.js'));h.window.migrateLifeHubV76();
    const before=JSON.stringify(h.window.STATE);
    expect(h.window.tickPaydayLineV93('p1','l1','650','2026-12-24','').ok).toBe(false);
    expect(JSON.stringify(h.window.STATE)).toBe(before);
  });
  it('shows the header, total and left to plan, with the never-moves-money note',function(){
    const {window}=setup('2026-12-18',tickState());
    const card=finance(window).querySelector('.v93-payday-card');
    expect(card.querySelector('.v75-kicker').textContent).toBe('NEXT PAYDAY · 24 DEC');
    expect(card.textContent).toContain('Total £830');expect(card.textContent).toContain('Left to plan £170');
    expect(card.textContent).toContain('£650 → Amex');expect(card.textContent).toContain('Life Hub never moves money.');
    window.STATE.paydayPlan[0].availablePence=83000;
    expect(finance(window).querySelector('.v93-payday-card').textContent).not.toContain('Left to plan');
  });
});

describe('v93 payday edit sheet',function(){
  it('edits amounts and notes, adds and removes lines, sets available and the note, then saves once',function(){
    const h=withModals(setup('2026-12-18',{debts:[debt('amex','Amex',100000)],savingsGoals:[goal('bodrum','Bodrum',0,90000)],paydayPlan:[{id:'p1',payday:'2026-12-24',items:[line('l1','debt','amex',65000),line('l2','saving','bodrum',18000)]}]})),{window}=h;
    finance(window);
    window.document.querySelector('[data-v75-action="payday-edit"]').click();
    expect(window.document.getElementById('modal').style.display).toBe('flex');
    set(window,'v93-edit-amount-l1','700.50');set(window,'v93-edit-note-l1','  Paid from Monzo ');
    set(window,'v93-edit-new-ref','saving:bodrum');set(window,'v93-edit-new-amount','25');
    window.document.querySelector('[data-v75-action="payday-edit-add"]').click();
    expect(window.document.getElementById('v93-edit-amount-l1').value).toBe('700.50');
    window.document.querySelector('[data-v75-action="payday-edit-remove"][data-v75-line="l2"]').click();
    set(window,'v93-edit-available','1265.33');set(window,'v93-edit-note','Early December pay');
    const emittedBefore=h.emitted.length;
    window.document.querySelector('[data-v75-action="payday-edit-save"]').click();
    const saved=window.STATE.paydayPlan[0];
    expect(saved).toMatchObject({id:'p1',payday:'2026-12-24',availablePence:126533,note:'Early December pay'});
    expect(saved.items).toHaveLength(2);
    expect(saved.items[0]).toEqual({id:'l1',kind:'debt',refId:'amex',amountPence:70050,recordId:null,note:'Paid from Monzo'});
    expect(saved.items[1]).toMatchObject({kind:'saving',refId:'bodrum',amountPence:2500,recordId:null});
    expect(h.emitted.length).toBe(emittedBefore+1);expect(h.emitted.at(-1)).toMatchObject({action:'payday-plan-edit',domains:['paydayPlan']});
    expect(window.document.querySelector('.v93-payday-card').textContent).toContain('Paid from Monzo');
  });
  it('refuses invalid amounts without changing the plan and adds a payday after the last one',function(){
    const h=withModals(setup('2026-12-18',{debts:[debt('amex','Amex',100000)],paydayPlan:[{id:'p1',payday:'2026-12-24',items:[line('l1','debt','amex',65000)]}]})),{window}=h;
    window.openPaydayEditV93('p1');set(window,'v93-edit-amount-l1','1.001');
    const before=JSON.stringify(window.STATE);
    expect(window.savePaydayEditV93()).toBe(false);expect(JSON.stringify(window.STATE)).toBe(before);
    expect(window.document.getElementById('v93-payday-edit-error').hidden).toBe(false);
    window.addPaydayV93();
    expect(window.document.getElementById('v93-edit-date').value).toBe('2027-01-28');
    expect(window.STATE.paydayPlan).toHaveLength(1);
    expect(window.savePaydayEditV93()).toBe(true);
    expect(window.STATE.paydayPlan.map(function(p){return p.payday})).toEqual(['2026-12-24','2027-01-28']);
  });
});

describe('v93 one-time payday plan seed',function(){
  it('runs once, matches both Very accounts and creates only missing goals',function(){
    const {window}=setup('2026-12-18',{debts:seedDebts(),savingsGoals:seedGoals()});
    const state=window.STATE,houseBefore=clone(state.savingsGoals[0]);
    expect(window.runPaydayPlanSeed2027V1(state)).toBe(true);
    const after=clone(state);
    expect(window.runPaydayPlanSeed2027V1(state)).toBe(false);expect(state).toEqual(after);
    expect(state.yearReset).toEqual({__paydayPlan2027V1:true});
    expect(state.paydayPlan.map(function(p){return p.payday})).toEqual(['2026-12-24','2027-01-28','2027-02-26','2027-03-26','2027-04-28','2027-05-28','2027-06-28']);
    const dec=state.paydayPlan[0],feb=state.paydayPlan[2],mar=state.paydayPlan[3];
    expect(dec).toMatchObject({id:'payday_seed2027_2026-12-24',availablePence:126533,note:'Early December pay'});
    expect(dec.items.map(function(l){return [l.refId,l.amountPence]})).toEqual([['d-monzo',70000],['d-verycc',19000],['d-amex',37500]]);
    expect(feb.items.map(function(l){return [l.refId,l.amountPence]})).toEqual([['d-paypal',14807],['d-monzo',8000],['d-very',8500],['d-barclay',56693],['g-bodrum',18000],['saving_seed2027_safety',13000],['saving_seed2027_gifts',7500]]);
    state.paydayPlan.forEach(function(p){p.items.forEach(function(l){expect(l.recordId).toBeNull()})});
    expect(mar.items[1]).toEqual({id:'line_seed2027_2027-03-26_2',kind:'saving',refId:'g-house',amountPence:50000,recordId:null,note:'Lifetime ISA, before 5 April'});
    expect(state.savingsGoals.map(function(g){return g.name})).toEqual(['House Deposit','Bodrum trip','Safety buffer','Life & gifts']);
    expect(state.savingsGoals[2]).toMatchObject({id:'saving_seed2027_safety',targetPence:90000,currentPence:24000,current:240,monthlyContributionPence:13000,icon:'🎯',deadline:''});
    expect(state.savingsGoals[3]).toMatchObject({targetPence:90000,currentPence:0,monthlyContributionPence:7500,deadline:'2027-12-24'});
    expect(state.savingsGoals[0]).toEqual(Object.assign(houseBefore,{isLifetimeIsa:true}));
    expect(state.debts.find(function(d){return d.id==='d-barclay'}).promoEndsOn).toBe('2027-08-19');
    expect(state.debts.find(function(d){return d.id==='d-very'}).promoEndsOn).toBe('2027-05-27');
    expect(state.debts.find(function(d){return d.id==='d-verycc'})).not.toHaveProperty('promoEndsOn');
    expect(state.debts.find(function(d){return d.id==='d-paypal'})).toMatchObject({promoEndsOn:'2027-03-10',promoNote:'Villa until 10 Mar · Boohoo until 2 Apr · PrettyLittleThing until 7 Apr'});
    const result=validator().validateLifeHubState(strictState({debts:state.debts,savingsGoals:state.savingsGoals,paydayPlan:state.paydayPlan,yearReset:state.yearReset}),STRICT);
    expect(result.errors).toEqual([]);expect(result.ok).toBe(true);
    const text=finance(window).textContent;
    expect(text).toContain('NEXT PAYDAY · 24 DEC');expect(text).toContain('Early December pay');expect(text).toContain('Left to plan £0.33');
    expect(text).toContain('Lifetime ISA, before 5 April');
  });
  it('keeps an existing promoEndsOn and promoNote',function(){
    const debts=seedDebts();debts[0].promoEndsOn='2027-09-01';debts[3].promoNote='Mine';
    const {window}=setup('2026-12-18',{debts:debts,savingsGoals:seedGoals()});
    window.runPaydayPlanSeed2027V1(window.STATE);
    expect(window.STATE.debts[0].promoEndsOn).toBe('2027-09-01');
    expect(window.STATE.debts[3]).toMatchObject({promoEndsOn:'2027-03-10',promoNote:'Mine'});
  });
  it('lists unmatched names in a dismissible notice and skips their lines',function(){
    const debts=seedDebts().filter(function(d){return d.id!=='d-very'});
    const h=withModals(setup('2026-12-18',{debts:debts,savingsGoals:seedGoals()})),{window}=h;
    window.runPaydayPlanSeed2027V1(window.STATE);
    expect(window.STATE.yearReset.paydayPlanUnmatchedV1).toEqual(['Very']);
    expect(window.STATE.paydayPlan[2].items.some(function(l){return l.amountPence===8500})).toBe(false);
    expect(window.STATE.paydayPlan[0].items.map(function(l){return l.refId})).toContain('d-verycc');
    expect(validator().validateLifeHubState(strictState({debts:window.STATE.debts,savingsGoals:window.STATE.savingsGoals,paydayPlan:window.STATE.paydayPlan,yearReset:window.STATE.yearReset}),STRICT).ok).toBe(true);
    finance(window);
    expect(window.document.querySelector('.v93-payday-notice p').textContent).toBe('Couldn\'t match: Very. Add it from the whole plan.');
    window.document.querySelector('[data-v75-action="payday-notice-dismiss"]').click();
    expect(window.STATE.yearReset.paydayPlanNoticeDismissedV1).toBe(true);
    expect(h.emitted.at(-1)).toMatchObject({domains:['yearReset']});
    expect(window.document.querySelector('.v93-payday-notice')).toBeNull();
  });
  it('lists House Deposit when no goal name contains deposit, and leaves a non-empty plan alone',function(){
    const {window}=setup('2026-12-18',{debts:seedDebts(),savingsGoals:[]});
    window.runPaydayPlanSeed2027V1(window.STATE);
    expect(window.STATE.yearReset.paydayPlanUnmatchedV1).toEqual(['House Deposit']);
    expect(window.STATE.paydayPlan[3].items.some(function(l){return l.amountPence===50000})).toBe(false);
    const other=setup('2026-12-18',{debts:seedDebts(),paydayPlan:[{id:'mine',payday:'2027-01-28',items:[]}]}).window,before=clone(other.STATE);
    expect(other.runPaydayPlanSeed2027V1(other.STATE)).toBe(false);expect(other.STATE).toEqual(before);
  });
});

describe('v93 paydayPlan storage',function(){
  it('round-trips through cloud sync',async function(){
    const window=cloudSetup('2026-12-18'),value=authoritativeSplitFixture(),template=value.records[0].value;
    const debts=value.records.find(function(r){return r.id==='debts'}).value.data,goals=value.records.find(function(r){return r.id==='savingsGoals'}).value.data;
    expect(debts.length).toBeGreaterThan(0);expect(goals.length).toBeGreaterThan(0);
    const plan=[{id:'payday_sync',payday:'2027-01-28',availablePence:1000,note:'Synced',items:[line('line_a','debt',debts[0].id,500),line('line_b','saving',goals[0].id,250,{note:'Pot'})]}];
    value.records.push({id:'paydayPlan',value:Object.assign(clone(template),{data:clone(plan)})});
    value.records.push({id:'yearReset',value:Object.assign(clone(template),{data:{__paydayPlan2027V1:true,paydayPlanUnmatchedV1:['Very']}})});
    await bootstrap(window,value);
    expect(window.eval('_cloudIssue')).toBeFalsy();
    expect(window.STATE.paydayPlan).toEqual(plan);
    expect(window.STATE.yearReset).toEqual({__paydayPlan2027V1:true,paydayPlanUnmatchedV1:['Very']});
    expect(window.eval('LIFEHUB_ARRAY_MERGE_DOMAINS').paydayPlan).toBe(true);
  });
  it('round-trips through backup, export and import',function(){
    const window=validator();
    const plan=[{id:'payday_a',payday:'2027-01-28',items:[line('line_a','debt','d1',500)]}];
    window.STATE=strictState({debts:[debt('d1','Card',1000)],paydayPlan:clone(plan)});
    window.URL.createObjectURL=vi.fn(function(){return 'blob:synthetic'});window.URL.revokeObjectURL=vi.fn();
    const payload=window.downloadLifeHubBackup();
    expect(payload.state.paydayPlan).toEqual(plan);
    const imported=window.prepareLifeHubCandidate(clone(payload.state),{savingsGoalsMigrationSource:'backup'});
    expect(imported.ok).toBe(true);expect(imported.state.paydayPlan).toEqual(plan);
  });
  it('rejects malformed payday plans and unknown yearReset flags',function(){
    const window=validator(),base={debts:[debt('d1','Card',1000)]};
    function check(plan){return window.validateLifeHubState(strictState(Object.assign({},base,{paydayPlan:plan})),STRICT).ok}
    expect(check([{id:'p',payday:'2027-01-28',items:[line('l','debt','d1',500)]}])).toBe(true);
    expect(check({})).toBe(false);
    expect(check([{id:'p',payday:'2027-01-28',items:[line('l','loan','d1',500)]}])).toBe(false);
    expect(check([{id:'p',payday:'2027-01-28',items:[line('l','debt','d1',500.5)]}])).toBe(false);
    expect(check([{id:'p',payday:'2027-01-28',items:[line('l','debt','missing',500)]}])).toBe(false);
    expect(check([{id:'p',payday:'2027-02-30',items:[]}])).toBe(false);
    expect(check([{id:'p',payday:'2027-01-28',items:[line('l','debt','d1',500,{note:'x'.repeat(81)})]}])).toBe(false);
    expect(check([{id:'p',payday:'2027-01-28',extra:true,items:[]}])).toBe(false);
    function flags(value){return window.validateLifeHubState(strictState({yearReset:value}),STRICT)}
    expect(flags({__reset2027V1:true,welcome2027DismissedV1:true,__paydayPlan2027V1:true,paydayPlanNoticeDismissedV1:true,paydayPlanUnmatchedV1:['Very','House Deposit']}).ok).toBe(true);
    expect(flags({foo:true}).errors.join(' ')).toMatch(/state\.yearReset: must contain only completed reset flags/);
    expect(flags({paydayPlanUnmatchedV1:['Nope']}).ok).toBe(false);
    expect(flags({paydayPlanUnmatchedV1:[]}).ok).toBe(false);
  });
});

describe('v93 Lifetime ISA allowance',function(){
  function lisa(day,deposits,withdrawals){return setup(day,{savingsGoals:[goal('g-house','House Deposit',28300,1500000,{isLifetimeIsa:true})],savingsDeposits:deposits||[],savingsWithdrawals:withdrawals||[]})}
  function row(id,type,date,pence,note){return {id:id,version:2,type:type,goalId:'g-house',date:date,amount:pence/100,amountPence:pence,note:note||'',resultingCurrentPence:0,createdAt:date+'T12:00:00.000Z'}}
  it('counts 5 April in the old tax year and 6 April in the new one',function(){
    const {window}=lisa('2026-12-18');
    expect(window.lisaTaxYearV93('2026-04-05')).toEqual({start:'2025-04-06',end:'2026-04-05',label:'2025/26'});
    expect(window.lisaTaxYearV93('2026-04-06')).toEqual({start:'2026-04-06',end:'2027-04-05',label:'2026/27'});
  });
  it('subtracts withdrawals, leaves out bonus deposits and shows the paid-in line',function(){
    const deposits=[row('d1','deposit','2026-04-05',10000),row('d2','deposit','2026-04-06',20000),row('d3','deposit','2026-12-01',40000),row('d4','deposit','2027-01-02',12500,'LISA bonus')],withdrawals=[row('w1','withdrawal','2026-12-10',10000)];
    const {window}=lisa('2026-12-18',deposits,withdrawals);
    expect(window.lisaPaidInPenceV93(window.STATE.savingsGoals[0],'2026-12-18')).toBe(50000);
    expect(window.lisaPaidInPenceV93(window.STATE.savingsGoals[0],'2026-04-05')).toBe(10000);
    const text=finance(window).textContent;
    expect(text).toContain('Paid in this tax year: £500 of £4,000 · about £125 bonus');
    expect(text).not.toContain('allowance resets');
    const march=lisa('2027-03-10',deposits,withdrawals).window;
    expect(finance(march).textContent).toContain('This year\'s allowance resets on 6 April');
  });
  it('shows the allowance-used copy at exactly £4,000',function(){
    const {window}=lisa('2027-03-10',[row('d1','deposit','2026-05-01',400000)]);
    const text=finance(window).textContent;
    expect(text).toContain('Paid in this tax year: £4,000 of £4,000 · about £1,000 bonus');
    expect(text).toContain('Allowance used for this tax year. Extra saving can go to another account.');
    expect(text).not.toContain('allowance resets');
  });
  it('saves the Lifetime ISA checkbox from the add and edit goal modals',function(){
    const {window}=withModals(setup());
    window.openModal('addSavingsGoal');set(window,'m-sgname','House Deposit');set(window,'m-sgtarget','15000');set(window,'m-sgcurrent','283');
    window.document.getElementById('m-sgisa').checked=true;
    expect(window.saveSavingsGoal()).toBe(true);
    const saved=window.STATE.savingsGoals.at(-1);expect(saved).toMatchObject({isLifetimeIsa:true,currentPence:28300});
    window.openModal('editSavingsGoal',saved.id);
    expect(window.document.getElementById('m-sgisa').checked).toBe(true);
    window.document.getElementById('m-sgisa').checked=false;set(window,'m-sgcurrent','300.25');
    expect(window.updateSavingsGoal(saved.id)).toBe(true);
    expect(window.STATE.savingsGoals.at(-1)).not.toHaveProperty('isLifetimeIsa');
    expect(window.STATE.savingsGoals.at(-1)).toMatchObject({current:300.25,currentPence:30025,targetPence:1500000});
  });
});

describe('v93 plan doc links',function(){
  it('renders the board and plan doc links on the plan card and the welcome card',function(){
    const {window}=withModals(setup('2027-01-01'));
    expect(window.LIFE_HUB_PLAN_DOC_URL).toBe(DOC);
    window.renderPlanV75();
    const card=window.document.getElementById('v75-plan');
    expect(card.textContent).toContain('Big-picture goals live on the 2027 board. The detail lives in the plan doc.');
    const links=Array.from(card.querySelectorAll('a'));
    expect(links.map(function(a){return [a.getAttribute('href'),a.textContent,a.getAttribute('target'),a.getAttribute('rel')]})).toEqual([[BOARD,'Open the 2027 board','_blank','noopener noreferrer'],[DOC,'Open the plan doc','_blank','noopener noreferrer']]);
    const welcome=today(window).querySelector('.v92-welcome-2027');
    expect(Array.from(welcome.querySelectorAll('a')).map(function(a){return a.getAttribute('href')})).toEqual([BOARD,DOC]);
    const plan=finance(window).querySelector('.v93-whole-plan a');
    expect(plan.textContent).toBe('Full money plan');expect(plan.getAttribute('href')).toBe(DOC);expect(plan.getAttribute('rel')).toBe('noopener noreferrer');
  });
});

describe('v93 copy has no guilt words',function(){
  it('keeps Finance and Today free of missed, late, behind and overdue',function(){
    const {window}=setup('2027-03-26',{debts:seedDebts(),savingsGoals:seedGoals()});
    window.runPaydayPlanSeed2027V1(window.STATE);
    window.STATE.debts[0].promoEndsOn='2027-01-01';
    const el=finance(window);el.querySelector('details.v93-whole-plan').open=true;
    expect(el.textContent).toContain('0% ended on 1 Jan 2027');expect(el.textContent).toContain('Earlier');expect(el.textContent).toContain('Not ticked yet');expect(el.textContent).toContain('Paid in this tax year');
    expect(el.textContent).not.toMatch(GUILT);
    const dash=today(window).textContent;
    expect(dash).toContain('Payday check-in');expect(dash).toContain('Not ticked yet');
    expect(dash).not.toMatch(GUILT);
  });
});
