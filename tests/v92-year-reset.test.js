import {JSDOM} from 'jsdom';
import {describe,expect,it,vi} from 'vitest';
import {createHarness,source} from './harness.js';
import {authoritativeSplitFixture,currentDefaults,historyFixture} from './fixtures/lifehub-history.js';
function clone(value){return JSON.parse(JSON.stringify(value))}
const BOARD='https://claude.ai/artifact/UipiejMN3BAZPFevCSCyoh';
const TASKS=[
  {id:'open-due',text:'Open due 2026',done:false,dueDate:'2026-12-20',doneAt:null,createdAt:'2026-12-01'},
  {id:'open-focus',text:'Open focus 2026',done:false,focusDate:'2026-12-30',doneAt:null},
  {id:'open-week',text:'Open week 2026',done:false,weekPriority:'2026-12-28',doneAt:null},
  {id:'open-created',text:'Open <created> 2026',done:false,dueDate:null,doneAt:null,createdAt:'2026-11-05T09:00:00.000Z'},
  {id:'done-2026',text:'Done 2026',done:true,dueDate:'2026-12-10',doneAt:'2026-12-10',createdAt:'2026-12-01'},
  {id:'open-2027',text:'Open 2027',done:false,dueDate:'2027-01-01',doneAt:null,createdAt:'2026-12-31'},
  {id:'undated',text:'Undated',done:false,doneAt:null}
];
const ARCHIVED_IDS=['open-due','open-focus','open-week','open-created'];
function installV75(today,tasks){
  const h=createHarness({today:today});
  h.window.STATE.tasks=clone(tasks||TASKS);
  h.window.nav=function(){};
  h.window.fmtMoney=function(n){return '£'+Number(n||0)};
  h.window.eval(source('js/life-hub-v75.js'));
  return h;
}
function plannerHarness(today,tasks){
  const h=createHarness({today:today});
  h.window.STATE.tasks=clone(tasks);
  h.window.eval(source('js/routine.js'));
  h.window.reconcileDailyBasicsState(h.window.STATE);
  h.window.eval(source('js/planner.js'));
  return h;
}
function renderToday(window){
  const dom=new JSDOM(source('index.html')).window.document;
  window.document.body.innerHTML=dom.getElementById('main-content').outerHTML;
  window.renderDashboardV75();
  return window.document.getElementById('v75-dashboard');
}
function query(records){return {forEach:function(callback){records.forEach(function(record){callback({id:record.id,data:function(){return clone(record.value)}})})}}}
function cloudSetup(today){const h=createHarness({today:today}),{window}=h;window.STATE=historyFixture('v77');window.DEFAULT_STATE=currentDefaults();window.DEFAULT_STATE.movementOverrides={};window.DEFAULT_STATE.yearReset={};window.KEY='yp26_v3';window.setSyncStatus=function(){};window._showSignIn=function(){};window.fmtMoney=function(value){return '£'+Number(value||0).toFixed(2)};window.eval(source('js/life-hub-v75.js'));h.loadPersistence();window._scheduleCloudFlush=function(){};window._firebaseReady=true;window._authUser={uid:'synthetic-user'};window._ensureSignedIn=function(callback){callback(window._authUser)};window.firebase={firestore:{FieldValue:{serverTimestamp:function(){return 'synthetic-server-time'}}}};return window}
function bootstrap(window,value){window.syncDoc={get:vi.fn().mockResolvedValue({exists:true,data:function(){return value.root}}),set:vi.fn().mockResolvedValue(),collection:function(){return {get:function(){return Promise.resolve(query(value.records))},doc:function(id){return {id:id,set:vi.fn().mockResolvedValue(),delete:vi.fn().mockResolvedValue()}}}}};window.db={runTransaction:vi.fn()};return new Promise(function(resolve){window.loadFromCloud(resolve)})}

describe('v92 1 January 2027 reset',function(){
  it('changes nothing and shows no welcome card on 31 December 2026',function(){
    const {window}=installV75('2026-12-31');
    const before=clone(window.STATE);
    expect(window.runReset2027V1(window.STATE,'2026-12-31')).toBe(false);
    expect(window.STATE).toEqual(before);
    const el=renderToday(window);
    expect(el.querySelector('.v92-welcome-2027')).toBeNull();
    expect(el.querySelector('.v92-archived-2026')).toBeNull();
  });
  it('archives only open pre-2027 tasks once and marks nothing done',function(){
    const {window}=installV75('2027-01-01');
    expect(window.runReset2027V1(window.STATE,'2027-01-01')).toBe(true);
    expect(window.STATE.yearReset).toEqual({__reset2027V1:true});
    window.STATE.tasks.forEach(function(task){
      const original=TASKS.find(function(row){return row.id===task.id});
      if(ARCHIVED_IDS.indexOf(task.id)!==-1)expect(task).toEqual(Object.assign({},original,{archived:'2026'}));
      else expect(JSON.stringify(task)).toBe(JSON.stringify(original));
      expect(task.done).toBe(original.done);expect(task).not.toHaveProperty('missed');
    });
    const after=clone(window.STATE);
    expect(window.runReset2027V1(window.STATE,'2027-01-01')).toBe(false);
    expect(window.runReset2027V1(window.STATE,'2027-03-01')).toBe(false);
    expect(window.STATE).toEqual(after);
  });
  it('hides archived tasks from the planner selectors',function(){
    const archived=TASKS.map(function(task){return ARCHIVED_IDS.indexOf(task.id)!==-1?Object.assign({},task,{archived:'2026'}):task});
    archived.push({id:'archived-today',text:'Archived today',done:false,dueDate:'2027-01-04',focusDate:'2027-01-04',weekPriority:'2027-01-04',archived:'2026'});
    const {window}=plannerHarness('2027-01-04',archived);
    const ids=function(list){return list.map(function(task){return task.id})};
    expect(ids(window.getTodayTimedTasks('2027-01-04'))).not.toContain('archived-today');
    expect(ids(window.getTodayFocus('2027-01-04'))).toEqual([]);
    expect(ids(window.getWeekTasks('2027-01-04'))).toEqual([]);
    expect(ids(window.getInboxTasks())).toEqual(['undated']);
  });
  it('lists archived tasks in a closed Archived 2026 section on Today',function(){
    const {window}=installV75('2027-01-01');
    window.runReset2027V1(window.STATE,'2027-01-01');
    const details=renderToday(window).querySelector('details.v92-archived-2026');
    expect(details).toBeTruthy();expect(details.open).toBe(false);
    expect(details.querySelector('summary').textContent).toBe('Archived 2026 (4)');
    expect(Array.from(details.querySelectorAll('li')).map(function(li){return li.textContent})).toEqual(['Open due 2026','Open focus 2026','Open week 2026','Open <created> 2026']);
    expect(details.innerHTML).toContain('&lt;created&gt;');
  });
  it('shows the welcome card until it is dismissed, then keeps it hidden',function(){
    const h=installV75('2027-01-01'),{window}=h;
    let card=renderToday(window).querySelector('.v92-welcome-2027');
    expect(card).toBeTruthy();
    expect(window.document.querySelector('.cg-dashboard-grid').firstElementChild).toBe(card);
    expect(card.textContent).toContain('Welcome to 2027. Your plan lives on your 2027 board.');
    const link=card.querySelector('a');
    expect(link.getAttribute('href')).toBe(BOARD);expect(link.getAttribute('target')).toBe('_blank');expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    expect(card.querySelector('button').getAttribute('data-lifehub-click')).toBe('dismissWelcome2027V92()');
    expect(source('js/modals.js')).toMatch(/\bdismissWelcome2027V92\b/);
    expect(window.dismissWelcome2027V92()).toBe(true);
    expect(window.STATE.yearReset.welcome2027DismissedV1).toBe(true);
    expect(h.emitted.at(-1)).toMatchObject({action:'welcome-2027-dismiss',domains:['yearReset']});
    expect(window.document.querySelector('.v92-welcome-2027')).toBeNull();
    const later=installV75('2027-03-01');later.window.STATE.yearReset=clone(window.STATE.yearReset);
    expect(renderToday(later.window).querySelector('.v92-welcome-2027')).toBeNull();
  });
  it('validates yearReset flags strictly and bootstraps a cloud that carries them',async function(){
    const h=createHarness({today:'2027-01-01'});h.window.DEFAULT_STATE=currentDefaults();h.loadPersistence();
    const good=currentDefaults();good.yearReset={__reset2027V1:true,welcome2027DismissedV1:true};
    expect(h.window.validateLifeHubState(good,{importMode:false,requireCore:true,strictCurrent:true}).ok).toBe(true);
    const bad=currentDefaults();bad.yearReset={foo:true};
    const result=h.window.validateLifeHubState(bad,{importMode:false,requireCore:true,strictCurrent:true});
    expect(result.ok).toBe(false);expect(result.errors.join(' ')).toMatch(/state\.yearReset: must contain only completed reset flags/);
    const notTrue=currentDefaults();notTrue.yearReset={__reset2027V1:'yes'};
    expect(h.window.validateLifeHubState(notTrue,{importMode:false,requireCore:true,strictCurrent:true}).ok).toBe(false);
    const window=cloudSetup('2027-01-02'),value=authoritativeSplitFixture(),template=value.records[0].value;
    value.records.push({id:'yearReset',value:Object.assign(clone(template),{data:{__reset2027V1:true}})});
    await bootstrap(window,value);
    expect(window.eval('_cloudIssue')).toBeFalsy();
    expect(window.STATE.yearReset).toEqual({__reset2027V1:true});
  });
  it('shows no retired programme text on Today, Movement or Insights and keeps 2026 side income out of 2027',function(){
    const {window}=installV75('2027-01-01');
    window.STATE.income=[{id:'side-2026',name:'Prints',amount:40,icon:'£',note:'',stream:'side',date:'2026-12-20'},{id:'side-2027',name:'Prints',amount:10,icon:'£',note:'',stream:'side',date:'2027-01-01'}];
    window.STATE.expenses=[];
    window.runReset2027V1(window.STATE,'2027-01-01');
    const dom=new JSDOM(source('index.html')).window.document;window.document.body.innerHTML=dom.getElementById('main-content').outerHTML;
    window.renderDashboardV75();window.renderMovementV75();window.renderInsightsV75();
    const text=['v75-dashboard','v75-movement','v75-insights'].map(function(id){return window.document.getElementById(id).textContent}).join(' ');
    ['Winter Arc','75 Me','challenge','AWS'].forEach(function(word){expect(text,word).not.toContain(word)});
    expect(window.sideIncome2027V89().income.map(function(row){return row.id})).toEqual(['side-2027']);
  });
});
