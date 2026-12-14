import {JSDOM} from 'jsdom';
import {describe,expect,it,vi} from 'vitest';
import {createHarness,source} from './harness.js';
import {authoritativeSplitFixture,currentDefaults,historyFixture} from './fixtures/lifehub-history.js';
function clone(value){return JSON.parse(JSON.stringify(value))}
function query(records){return {forEach:function(callback){records.forEach(function(record){callback({id:record.id,data:function(){return clone(record.value)}})})}}}
function setup(today='2026-12-14'){const h=createHarness({today:today}),{window}=h;window.STATE=historyFixture('v77');window.DEFAULT_STATE=currentDefaults();window.DEFAULT_STATE.movementOverrides={};window.KEY='yp26_v3';window.setSyncStatus=function(){};window._showSignIn=function(){};window.fmtMoney=function(value){return '£'+Number(value||0).toFixed(2)};window.eval(source('js/life-hub-v75.js'));h.loadPersistence();window._scheduleCloudFlush=function(){};window._firebaseReady=true;window._authUser={uid:'synthetic-user'};window._ensureSignedIn=function(callback){callback(window._authUser)};window.firebase={firestore:{FieldValue:{serverTimestamp:function(){return 'synthetic-server-time'}}}};return window}
function install(window,value){window.syncDoc={get:vi.fn().mockResolvedValue({exists:true,data:function(){return value.root}}),set:vi.fn().mockResolvedValue(),collection:function(){return {get:function(){return Promise.resolve(query(value.records))},doc:function(id){return {id:id,set:vi.fn().mockResolvedValue(),delete:vi.fn().mockResolvedValue()}}}}};window.db={runTransaction:vi.fn()}}
function bootstrap(window,value){install(window,value);return new Promise(function(resolve){window.loadFromCloud(resolve)})}
function record(value,domain){return value.records.find(function(item){return item.id===domain}).value}
const GOALS=[
  {id:'goal-annual',version:2,type:'annual',year:2027,title:'Neutral annual goal',why:'',success:'Neutral success',measurableTarget:'',link:'',primary:true,status:'On track',checkIn:'',createdAt:'2026-12-01T12:00:00.000Z'},
  {id:'goal-quarter',version:2,type:'quarterly',year:2027,quarter:'Q1',title:'Neutral quarter goal',annualGoalId:'goal-annual',status:'On track',checkIn:'',outcome:null,createdAt:'2026-12-01T12:00:00.000Z'}
];
const INCOME=[
  {id:'income-main',name:'Salary',amount:2000,icon:'£',note:''},
  {id:'income-side-2027',name:'Prints',amount:120.5,icon:'£',note:'',stream:'side',date:'2027-02-03'},
  {id:'income-side-2026',name:'Prints',amount:40,icon:'£',note:'',stream:'side',date:'2026-12-20'},
  {id:'income-main-tagged',name:'Bonus',amount:300,icon:'£',note:'',stream:'main',date:'2027-03-01'}
];
const EXPENSES=[
  {id:'expense-main',name:'Rent',amount:800,icon:'⌂',note:'',color:'#34d399'},
  {id:'expense-side-2027',name:'Paper',amount:20.25,icon:'⌂',note:'',color:'#34d399',stream:'side',date:'2027-02-04'}
];
describe('v89 goals data stays synced while the goal UI is retired',function(){
  it('bootstraps existing goals and tagged finance entries with no validation issue',async function(){
    const window=setup(),value=authoritativeSplitFixture();
    record(value,'goals').data=clone(GOALS);record(value,'income').data=clone(INCOME);record(value,'expenses').data=clone(EXPENSES);
    await bootstrap(window,value);
    expect(window.eval('_cloudIssue')).toBeFalsy();
    expect(window.STATE.goals).toEqual(GOALS);
    expect(window.STATE.income).toEqual(INCOME);
    expect(window.STATE.expenses).toEqual(EXPENSES);
    const prepared=window.prepareLifeHubCandidate(clone(window.STATE),{savingsGoalsMigrationSource:'local'});
    expect(prepared.ok).toBe(true);expect(prepared.state.goals).toEqual(GOALS);
  });
  it('renders no goal UI on any page and shows the 2027 plan card instead',function(){
    const html=source('index.html'),dom=new JSDOM(html).window.document;
    expect(html).not.toContain('Year Ahead');expect(dom.getElementById('more-tab-goals')).toBeNull();expect(dom.getElementById('v75-goals')).toBeNull();
    expect(dom.getElementById('more-tab-plan').textContent).toBe('2027 plan');
    const window=setup();window.STATE.goals=clone(GOALS);
    window.document.body.innerHTML=dom.getElementById('main-content').outerHTML;
    ['dashboard','tracker','workout','finance','more'].forEach(function(page){try{window.renderPage(page)}catch(error){}});
    const text=window.document.body.textContent;
    expect(text).not.toContain('Neutral annual goal');expect(text).not.toContain('Neutral quarter goal');expect(text).not.toContain('Year Ahead');
    expect(window.document.querySelector('.v75-goal')).toBeNull();
    const link=window.document.querySelector('#v75-plan a');
    expect(window.document.getElementById('v75-plan').textContent).toContain('My 2027 plan');
    expect(window.document.getElementById('v75-plan').textContent).toContain('Big-picture goals live on the 2027 board');
    expect(link.getAttribute('href')).toBe('https://claude.ai/artifact/UipiejMN3BAZPFevCSCyoh');
    expect(link.getAttribute('target')).toBe('_blank');expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    expect(window.LIFE_HUB_PLAN_BOARD_URL).toBe('https://claude.ai/artifact/UipiejMN3BAZPFevCSCyoh');
  });
});
describe('v89 side income stream',function(){
  it('treats untagged entries as main and totals only 2027 side entries',function(){
    const window=setup();window.STATE.income=clone(INCOME);window.STATE.expenses=clone(EXPENSES);
    const side=window.sideIncome2027V89();
    expect(side.income.map(function(row){return row.id})).toEqual(['income-side-2027']);
    expect(side.costs.map(function(row){return row.id})).toEqual(['expense-side-2027']);
    expect([side.incomePence,side.costsPence,side.profitPence]).toEqual([12050,2025,10025]);
    window.document.body.innerHTML='<div id="v75-finance"></div>';window.renderFinanceV75();
    const card=window.document.querySelector('.v89-side-income');
    expect(card.textContent).toContain('Side income 2027');expect(card.textContent).toContain('£100.25');
    expect(card.textContent).not.toMatch(/missed|behind|overdue/i);
  });
  it('validates the optional stream and date fields strictly',function(){
    const window=setup(),state=currentDefaults();state.income=clone(INCOME);state.expenses=clone(EXPENSES);
    expect(window.prepareLifeHubCandidate(clone(state),{savingsGoalsMigrationSource:'local'}).ok).toBe(true);
    const badStream=clone(state);badStream.income[1].stream='other';
    expect(window.prepareLifeHubCandidate(badStream,{savingsGoalsMigrationSource:'local'})).toMatchObject({ok:false,issue:{domain:'income',fieldTemplate:'state.income.{index}.stream',ruleCode:'unsupported-value'}});
    const badDate=clone(state);badDate.expenses[1].date='2027-02-30';
    expect(window.prepareLifeHubCandidate(badDate,{savingsGoalsMigrationSource:'local'})).toMatchObject({ok:false,issue:{domain:'expenses',fieldTemplate:'state.expenses.{index}.date'}});
  });
  it('saves the Side income toggle from the income and expense modals',function(){
    const window=setup();window.document.body.innerHTML='<div id="v75-finance"></div><div id="modal"><div id="modal-content"></div></div>';window.refreshRoadmapLiveCards=undefined;
    window.eval(source('js/finance.js'));window.eval(source('js/modals.js'));window.saveState=function(){return true};window.g=function(){return 'id'+Math.random().toString(36).slice(2,9)};
    window.STATE.income=[];window.STATE.expenses=[];
    window.openModal('addIncome','side');
    expect(window.document.getElementById('m-istream').checked).toBe(true);
    window.document.getElementById('m-iname').value='Prints';window.document.getElementById('m-iamount').value='50';window.document.getElementById('m-idate').value='2027-01-15';
    window.saveIncome();
    expect(window.STATE.income[0]).toMatchObject({name:'Prints',amount:50,stream:'side',date:'2027-01-15'});
    window.openModal('addExpense');
    expect(window.document.getElementById('m-estream').checked).toBe(false);
    window.document.getElementById('m-ename').value='Rent';window.document.getElementById('m-eamount').value='10';
    window.saveExpense();
    expect(Object.prototype.hasOwnProperty.call(window.STATE.expenses[0],'stream')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(window.STATE.expenses[0],'date')).toBe(false);
    window.openModal('editIncome',window.STATE.income[0].id);
    window.document.getElementById('m-istream').checked=false;
    window.updateIncome(window.STATE.income[0].id);
    expect(window.STATE.income[0].stream).toBeUndefined();expect(window.STATE.income[0].date).toBeUndefined();
    expect(window.document.querySelector('.v89-side-income')).not.toBeNull();
  });
});
