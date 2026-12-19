import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {describe,expect,it,vi} from 'vitest';
import {createHarness,ROOT,source} from './harness.js';

const GUILT=/\b(missed|behind|overdue|gained|failed|streak)\b|!/i;
function baseState(state){Object.assign(state,{goals:[],debts:[],savingsGoals:[],debtPayments:[],debtCharges:[],savingsDeposits:[],savingsWithdrawals:[],income:[],expenses:[],metrics:{weight:[]},reminders:[],paydayCheckIns:{},study:{version:2,sessions:{}},yearReset:{},paydayPlan:[],reviews:{monthly:{},quarterly:{}}});return state}
function installV75(today){
  const h=createHarness({today});baseState(h.state);
  h.window.nav=function(){};h.window.fmtMoney=function(value){return '£'+Number(value||0).toFixed(2)};
  h.window.eval("var _authUser={email:'kai@example.test'},_cloudIssue=null,_storageIssue=false,_lastCloudUpdatedAt=null,_syncConflicts=null;");
  h.document.body.innerHTML='<div id="v75-dashboard"></div><div id="v75-movement"></div><div id="v75-finance"></div><div id="v75-settings"></div><div id="v79-tracker"></div>';
  h.window.eval(source('js/life-hub-v75.js'));
  return h;
}
function debt(id,name,pence,start,extra){return Object.assign({id,name,balance:pence/100,balancePence:pence,startingBalance:start/100,startingBalancePence:start,priority:'High',color:'#f43f5e',note:''},extra||{})}

describe('v95 Finance debts as compact rows',function(){
  function render(){
    const h=installV75('2026-12-18');
    h.window.STATE.debts=[debt('d-card','Barclaycard',100000,200000,{promoEndsOn:'2027-08-19'}),debt('d-paid','Very',0,8500),debt('d-flex','Monzo Flex',78000,78000)];
    h.window.migrateLifeHubV76();
    h.window.fixedWorkoutOccurrence=function(){return null};h.window.effectiveWinterArcOccurrence=function(){return null};
    h.window.renderFinanceV75();
    return h;
  }
  it('shows each open debt as one collapsed row with name, balance, thin bar and 0% date',function(){
    const {document}=render(),rows=Array.from(document.querySelectorAll('.v95-debt-list > details.v95-debt-row'));
    expect(rows.map(function(row){return row.getAttribute('data-v95-debt')})).toEqual(['d-card','d-flex']);
    rows.forEach(function(row){expect(row.open).toBe(false)});
    const summary=rows[0].querySelector('summary');
    expect(summary.querySelector('.v95-debt-name').textContent).toBe('Barclaycard');
    expect(summary.querySelector('.v95-debt-balance').textContent).toBe('£1000.00');
    expect(summary.querySelector('progress.v95-debt-bar').getAttribute('value')).toBe('50');
    expect(summary.querySelector('.v95-debt-promo').textContent).toBe('0% until 19 Aug 2027');
    expect(rows[1].querySelector('.v95-debt-promo')).toBeNull();
  });
  it('keeps every existing control inside the row and paid-off debts in a collapsed section',function(){
    const {document}=render(),paid=document.querySelector('details.v95-debts-paid');
    expect(paid.open).toBe(false);
    expect(paid.querySelector('summary').textContent).toBe('Paid off (1)');
    expect(paid.querySelector('details.v95-debt-row').getAttribute('data-v95-debt')).toBe('d-paid');
    ['d-card','d-paid','d-flex'].forEach(function(id){
      const row=document.querySelector('details.v95-debt-row[data-v95-debt="'+id+'"]');
      expect(row.querySelector('[data-v76-finance-action="charge"]')).not.toBeNull();
      expect(row.querySelector('[data-v76-finance-action="payment"]')).not.toBeNull();
      expect(row.querySelector('[data-v75-modal="editDebt"]')).not.toBeNull();
      expect(row.querySelector('[data-v75-action="debt-plan"]')).not.toBeNull();
    });
    expect(document.querySelector('[data-v95-debt="d-card"] .v76-money-card').textContent).toContain('0% until 19 Aug 2027');
  });
  it('remembers open rows and the Paid off section across re-renders without touching data',function(){
    const {window,document}=render(),before=JSON.stringify(window.STATE);
    document.querySelector('[data-v95-debt="d-flex"]').open=true;document.querySelector('.v95-debts-paid').open=true;
    window.renderFinanceV75();
    expect(document.querySelector('[data-v95-debt="d-flex"]').open).toBe(true);
    expect(document.querySelector('[data-v95-debt="d-card"]').open).toBe(false);
    expect(document.querySelector('.v95-debts-paid').open).toBe(true);
    expect(JSON.stringify(window.STATE)).toBe(before);
  });
});

describe('v95 Tracker week strip',function(){
  function install(today){const h=createHarness({today});h.document.body.innerHTML='<div id="v79-tracker"></div>';h.window.eval(source('js/tracker.js'));return h}
  it('marks done, partial, empty and future days and opens today in full',function(){
    const {window,document}=install('2026-11-25');
    expect(window.setDailySteps('2026-11-23',9000)).toBe(true);expect(window.setDailyWaterMl('2026-11-23',2000)).toBe(true);expect(window.setPlannedWorkoutCompleted('2026-11-23',true)).toBe(true);
    expect(window.setDailyWaterMl('2026-11-24',500)).toBe(true);
    window.renderTracker();
    const states=Array.from(document.querySelectorAll('.tracker-strip-day')).map(function(day){return day.dataset.date+':'+day.dataset.dayState});
    expect(states).toEqual(['2026-11-23:done','2026-11-24:partial','2026-11-25:empty','2026-11-26:future','2026-11-27:future','2026-11-28:future','2026-11-29:future']);
    expect(document.querySelector('.tracker-strip-day[data-date="2026-11-23"] .tracker-strip-circle').textContent).toBe('✓');
    expect(document.querySelector('.tracker-strip-day.selected').dataset.date).toBe('2026-11-25');
    expect(document.querySelector('.tracker-strip-day.selected').getAttribute('aria-pressed')).toBe('true');
    expect(Array.from(document.querySelectorAll('.tracker-day-card')).map(function(card){return card.dataset.date})).toEqual(['2026-11-25']);
    expect(document.getElementById('v79-tracker').textContent).not.toMatch(GUILT);
  });
  it('selects one day at a time and keeps the weekday when changing weeks',function(){
    const {window,document}=install('2026-11-25');window.renderTracker();
    document.querySelector('.tracker-strip-day[data-date="2026-11-23"]').click();
    expect(window.trackerSelectedDay()).toBe('2026-11-23');
    expect(document.querySelectorAll('.tracker-day-card')).toHaveLength(1);
    document.querySelector('[data-tracker-action="week-previous"]').click();
    expect(window.trackerSelectedDay()).toBe('2026-11-16');
    document.querySelector('[data-tracker-action="week-next"]').click();
    expect(window.trackerSelectedDay()).toBe('2026-11-25');
    expect(JSON.stringify(window.STATE)).not.toContain('selectedDay');
  });
  it('drops the Apple Health import button and keeps typed steps for today at the top',function(){
    const {window,document}=install('2026-11-25');window.renderTracker();
    expect(document.querySelector('[data-tracker-action="health-import"]')).toBeNull();
    expect(document.getElementById('v79-tracker').textContent).not.toMatch(/Apple Health/);
    const card=document.querySelector('.tracker-day-card.today'),first=card.querySelector('section');
    expect(first.classList.contains('tracker-steps')).toBe(true);
    expect(first.querySelector('h3').textContent).toBe('Today’s steps');
    document.getElementById('tracker-today-steps').value='10432';
    card.querySelector('[data-tracker-action="steps-save"]').click();
    expect(window.STATE.dailyCheckIns['2026-11-25'].steps).toBe(10432);
  });
  it('adds a typed custom water amount next to the quick buttons',function(){
    const {window,document}=install('2026-11-25');window.renderTracker();
    ['water-plus','water-minus','water-clear'].forEach(function(action){expect(document.querySelector('[data-tracker-action="'+action+'"][data-date="2026-11-25"]')).not.toBeNull()});
    document.querySelector('[data-tracker-field="water-custom"][data-date="2026-11-25"]').value='330';
    document.querySelector('[data-tracker-action="water-custom"][data-date="2026-11-25"]').click();
    expect(window.waterMlForDate('2026-11-25')).toBe(330);
    const before=JSON.stringify(window.STATE);
    document.querySelector('[data-tracker-field="water-custom"][data-date="2026-11-25"]').value='7000';
    document.querySelector('[data-tracker-action="water-custom"][data-date="2026-11-25"]').click();
    expect(JSON.stringify(window.STATE)).toBe(before);
    expect(document.getElementById('tracker-status').hidden).toBe(false);
  });
});

describe('v95 Dashboard custom water',function(){
  it('adds a typed amount in ml, keeps the quick buttons and rejects invalid amounts without saving',function(){
    const h=installV75('2026-11-24');h.window.reconcileDailyBasicsState(h.window.STATE);h.window.renderDashboardV75();
    const {window,document}=h;
    expect(Array.from(document.querySelectorAll('.cg-basic-water .v78-water-actions button')).map(function(b){return b.textContent})).toEqual(['+500 ml','−500 ml','Clear']);
    expect(document.querySelector('.cg-basic-water details.v95-water-custom summary').textContent).toBe('Custom');
    document.getElementById('v95-water-custom-ml').value='330';document.querySelector('[data-v75-action="water-custom"]').click();
    expect(window.waterMlForDate('2026-11-24')).toBe(330);
    document.getElementById('v95-water-custom-ml').value='170';document.querySelector('[data-v75-action="water-custom"]').click();
    expect(window.waterMlForDate('2026-11-24')).toBe(500);
    expect(window.adjustWaterV78('2026-11-24',500)).toBe(true);expect(window.waterMlForDate('2026-11-24')).toBe(1000);
    const before=JSON.stringify(window.STATE);
    ['0','12.5','5001','abc','-200',''].forEach(function(value){expect(window.addCustomWaterV95('2026-11-24',value)).toBe(false)});
    expect(window.addCustomWaterV95('2026-11-25','250')).toBe(false);
    expect(JSON.stringify(window.STATE)).toBe(before);
    expect(window.addCustomWaterV95('2026-11-24','5000')).toBe(true);expect(window.waterMlForDate('2026-11-24')).toBe(6000);
  });
});

describe('v95 Now card after the planned workout',function(){
  function now(h,key,hour){return h.window.lifeHubNowChoice(key,hour)}
  function card(h){h.window.renderDashboardV75();return h.document.querySelector('.v75-now')}
  it('moves on to "All done for now" once today is complete',function(){
    const h=installV75('2027-01-06');
    expect(now(h,'2027-01-06').kind).toBe('fixed-workout');
    expect(h.window.setPlannedWorkoutCompleted('2027-01-06',true)).toBe(true);
    const choice=now(h,'2027-01-06');expect(choice.kind).toBe('done');
    const el=card(h);expect(el.querySelector('h2').textContent).toBe('All done for now');
    expect(el.textContent).toContain('Lower A completed');
    expect(el.querySelector('input[type="checkbox"]')).toBeNull();
    expect(el.textContent).not.toMatch(GUILT);
  });
  it('falls through to payday, the monthly check-in and the Sunday weigh-in',function(){
    const payday=installV75('2027-01-28');
    expect(now(payday,'2027-01-28',12).kind).toBe('fixed-workout');
    payday.window.setPlannedWorkoutCompleted('2027-01-28',true);
    expect(now(payday,'2027-01-28',12).kind).toBe('payday');
    const reset=installV75('2027-01-31');reset.window.setPlannedWorkoutCompleted('2027-01-31',true);
    expect(now(reset,'2027-01-31',12).kind).toBe('reset');
    const sunday=installV75('2027-01-24');sunday.window.setPlannedWorkoutCompleted('2027-01-24',true);
    expect(now(sunday,'2027-01-24',12).kind).toBe('weight');
    sunday.window.STATE.metrics.weight.push({id:'w1',date:'2027-01-24',value:70.2,note:''});
    expect(now(sunday,'2027-01-24',12).kind).toBe('done');
  });
  it('treats a logged alternative as settled and shows its label',function(){
    const h=installV75('2027-01-07');
    expect(h.window.setMovementAlternative('2027-01-07','Walk',45,'','move','2027-01-08')).toBe(true);
    expect(now(h,'2027-01-07').kind).toBe('done');
    expect(card(h).textContent).toContain('Walk replaced Upper B');
    const replaced=installV75('2027-01-06');
    expect(replaced.window.setMovementAlternative('2027-01-06','Hike',90,'','replace','')).toBe(true);
    expect(now(replaced,'2027-01-06').kind).toBe('done');
  });
  it('shows a moved-in session on its new day and lets an optional day yield to other prompts',function(){
    const moved=installV75('2027-01-08');
    moved.window.STATE.movementOverrides={};
    expect(moved.window.setMovementAlternative('2027-01-07','Walk',45,'','move','2027-01-08')).toBe(true);
    expect(now(moved,'2027-01-08').kind).toBe('fixed-workout');
    const optional=installV75('2027-01-08');
    const choice=now(optional,'2027-01-08');expect(choice.kind).toBe('fixed-workout');expect(choice.occurrence.optional).toBe(true);
    expect(card(optional).textContent).toContain('Optional');
    const paydayOptional=installV75('2027-02-26');
    expect(paydayOptional.window.fixedWorkoutOccurrence('2027-02-26').optional).toBe(true);
    expect(now(paydayOptional,'2027-02-26',12).kind).toBe('payday');
  });
  it('labels a day completed by a finished detailed session as completed',function(){
    const h=installV75('2027-01-06'),status=h.window.movementDayStatus('2027-01-06');
    expect(status.complete).toBe(false);
    h.window.plannedWorkoutCompletion=function(key){return {date:key,complete:true,manual:false,legacy:true,kind:status.kind,status:h.window.movementDayStatus(key)}};
    expect(now(h,'2027-01-06').kind).toBe('done');
    expect(card(h).textContent).toContain('Lower A completed');
  });
});

describe('v95 Movement weight trend',function(){
  function movement(today,rows){const h=installV75(today);h.window.STATE.metrics.weight=rows;h.window.renderMovementV75();return h}
  it('uses the first weigh-in from 1 January 2027 as the start, one entry per date',function(){
    const {window}=installV75('2027-01-17');
    window.STATE.metrics.weight=[{id:'a',date:'2026-12-20',value:80},{id:'b',date:'2027-01-03',value:79},{id:'c',date:'2027-01-10',value:78.4},{id:'d',date:'2027-01-03',value:78.8},{id:'e',date:'bad',value:70},{id:'f',date:'2027-01-12',value:'x'}];
    const m=window.weightTrendModelV95();
    expect(m.baseline).toEqual({date:'2027-01-03',value:78.8});
    expect(m.latest).toEqual({date:'2027-01-10',value:78.4});
    expect(m.change).toBe(-0.4);expect(m.direction).toBe('down');expect(m.count).toBe(2);
    expect(window.STATE.metrics.weight).toHaveLength(6);
  });
  it('shows the latest kg, a green down arrow, dots with values and en-GB dates',function(){
    const {document}=movement('2027-01-17',[{id:'a',date:'2026-12-20',value:80},{id:'b',date:'2027-01-03',value:79},{id:'c',date:'2027-01-10',value:78.4}]),el=document.querySelector('.cg-trend-card');
    expect(el.querySelector('.v95-weight-latest').textContent).toBe('78.4 kg');
    const arrow=el.querySelector('.v95-weight-arrow');expect(arrow.textContent).toBe('↓');expect(arrow.classList.contains('v95-trend-down')).toBe(true);
    expect(el.querySelector('.v95-weight-change').textContent).toContain('−0.6 kg since 3 Jan');
    expect(el.querySelector('.v95-weight-change .sr-only').textContent).toBe('Down 0.6 kg since your starting weigh-in on 3 January 2027');
    expect(el.querySelector('.v95-weight-count').textContent).toBe('2 entries');
    expect(el.querySelectorAll('circle')).toHaveLength(2);
    expect(Array.from(el.querySelectorAll('text.v95-weight-value')).map(function(t){return t.textContent})).toEqual(['79.0','78.4']);
    expect(Array.from(el.querySelectorAll('.v75-trend-labels span')).map(function(s){return s.textContent})).toEqual(['3 Jan · 79.0 kg','10 Jan · 78.4 kg']);
    expect(el.textContent).not.toMatch(/2027-01-|gained|lost|behind/i);
  });
  it('uses a red up arrow and a neutral no-change arrow',function(){
    const up=movement('2027-01-17',[{id:'a',date:'2027-01-03',value:70},{id:'b',date:'2027-01-10',value:70.5}]).document;
    expect(up.querySelector('.v95-weight-arrow').textContent).toBe('↑');expect(up.querySelector('.v95-weight-arrow').classList.contains('v95-trend-up')).toBe(true);
    expect(up.querySelector('.v95-weight-change').textContent).toContain('+0.5 kg since 3 Jan');
    expect(up.querySelector('.cg-trend-card').textContent).not.toMatch(GUILT);
    const same=movement('2027-01-17',[{id:'a',date:'2027-01-03',value:70},{id:'b',date:'2027-01-10',value:70}]).document;
    expect(same.querySelector('.v95-weight-arrow').textContent).toBe('→');expect(same.querySelector('.v95-weight-arrow').classList.contains('v95-trend-same')).toBe(true);
    expect(same.querySelector('.v95-weight-change').textContent).toContain('No change since 3 Jan');
  });
  it('draws a single entry as a dot with its value, and waits for January for the start',function(){
    const one=movement('2026-12-20',[{id:'a',date:'2026-12-20',value:81.2}]).document,el=one.querySelector('.cg-trend-card');
    expect(el.querySelectorAll('circle')).toHaveLength(1);expect(el.querySelector('polyline')).toBeNull();
    expect(el.querySelector('text.v95-weight-value').textContent).toBe('81.2');
    expect(el.querySelector('.v95-weight-arrow')).toBeNull();
    expect(el.textContent).toContain('first one from 1 January 2027');
    expect(el.querySelector('.v95-weight-count').textContent).toBe('1 entry');
    const start=movement('2027-01-03',[{id:'a',date:'2026-12-20',value:81.2},{id:'b',date:'2027-01-03',value:80.6}]).document.querySelector('.cg-trend-card');
    expect(start.querySelector('.v95-weight-arrow')).toBeNull();
    expect(start.textContent).toContain('Starting weigh-in · 3 Jan');
    expect(start.querySelectorAll('circle')).toHaveLength(1);
  });
  it('keeps weight out of the monthly check-in numbers',function(){
    const {window}=installV75('2027-01-31');window.STATE.metrics.weight=[{id:'a',date:'2027-01-03',value:70},{id:'b',date:'2027-01-24',value:69.4}];
    expect(JSON.stringify(window.monthlyCheckinModelV92('2027-01'))).not.toMatch(/weight|69\.4/i);
  });
});

describe('v95 service worker and manifest on both origins',function(){
  function worker(scope){
    const handlers={},shown=[],opened=[],focused=[],windows=[];
    const self={location:new URL('sw.js',scope),registration:{scope,showNotification:function(title,options){shown.push({title,options});return Promise.resolve()}},addEventListener:function(type,fn){handlers[type]=fn},skipWaiting:function(){},clients:{claim:function(){}}};
    const context={self,URL,console,Promise,caches:{},fetch:function(){},Response:{},clients:{matchAll:function(){return Promise.resolve(windows)},openWindow:function(url){opened.push(url);return Promise.resolve()}}};
    vm.runInNewContext(source('sw.js'),context);
    function event(extra){let wait=null;return Object.assign({waitUntil:function(p){wait=p},get done(){return wait}},extra)}
    return {handlers,shown,opened,focused,windows,event,push:async function(data){const e=event({data:{json:function(){return data}}});handlers.push(e);await e.done},click:async function(){const e=event({notification:{close:function(){}}});handlers.notificationclick(e);await e.done}};
  }
  it.each([['https://life-hub-omega-self.vercel.app/'],['https://kaiiamar.github.io/Life-Hub/']])('resolves icons and opens the app inside the scope %s',async function(scope){
    const sw=worker(scope);
    await sw.push({title:'Today',body:'Today: Lower A.',icon:'icon-192.jpg'});
    await sw.push({title:'Old backend',body:'x',icon:'/Life-Hub/icon-192.jpg'});
    expect(sw.shown.map(function(item){return item.options.icon})).toEqual([scope+'icon-192.jpg',scope+'icon-192.jpg']);
    expect(sw.shown[0].options.badge).toBe(scope+'icon-192.jpg');
    await sw.click();expect(sw.opened).toEqual([scope]);
    const other={url:'https://elsewhere.test/',focus:vi.fn()},mine={url:scope+'#tracker',focus:vi.fn()};sw.windows.push(other,mine);
    await sw.click();expect(mine.focus).toHaveBeenCalledTimes(1);expect(other.focus).not.toHaveBeenCalled();expect(sw.opened).toHaveLength(1);
  });
  it('uses relative manifest paths and shell links',function(){
    const manifest=JSON.parse(fs.readFileSync(path.join(ROOT,'manifest.json'),'utf8')),index=source('index.html');
    expect(manifest.start_url).toBe('./');expect(manifest.scope).toBe('./');
    expect(manifest.icons.map(function(icon){return icon.src})).toEqual(['icon-192.jpg','icon-512.jpeg']);
    expect(index).toContain('<link rel="manifest" href="manifest.json">');
    expect(index).toContain('<link rel="apple-touch-icon" href="icon-192.jpg">');
    expect(index+JSON.stringify(manifest)).not.toContain('/Life-Hub/');
    expect(source('sw.js')).not.toMatch(/openWindow\('\/|icon:'\/|badge:'\//);
  });
});

describe('v95 reminder sync and push subscription',function(){
  const init=source('js/init.js');
  function pick(name){return init.match(new RegExp('function '+name+'\\([^)]*\\)\\{[\\s\\S]*?\\n\\}'))[0]}
  function install(responses){
    const h=installV75('2027-01-06'),{window}=h,calls=[],sync=vi.fn();
    window.localStorage.clear();
    window.Notification={permission:'granted'};
    window.setSyncStatus=sync;
    window.STATE.reminders=window.JSON.parse(JSON.stringify(window.LIFE_HUB_V75_REMINDER_DEFAULTS)).concat([{id:'morning',enabled:true,label:'Morning',emoji:'☀',message:'x',schedule:{type:'daily',time:'07:30'}},{id:'aws-study',enabled:true,label:'AWS',emoji:'x',message:'x',schedule:{type:'daily',time:'14:00'}}]);
    function reply(status,body){return Promise.resolve({ok:status>=200&&status<300,status,json:function(){return Promise.resolve(body)}})}
    window.lifeHubApiFetch=function(url,options){calls.push({url,body:JSON.parse(options.body)});const next=responses[url.replace('https://api.test','')];return reply(next[0],next[1])};
    window.fetch=function(url){calls.push({url});return reply(200,{publicKey:'BA'})};
    Object.defineProperty(window.navigator,'serviceWorker',{value:{ready:Promise.resolve({pushManager:{subscribe:function(){return Promise.resolve({toJSON:function(){return {endpoint:'https://push.test/1',keys:{p256dh:'p',auth:'a'}}}})}}})},configurable:true});
    window.eval("var NOTIF_API='https://api.test',_pushSubscribed=false;\n"+pick('getReminders')+'\n'+pick('urlBase64ToUint8Array')+'\n'+pick('subscribeToPush')+'\n'+pick('syncRemindersToBackend'));
    window.renderSettingsV75();
    return {window,document:h.document,calls,sync};
  }
  it('treats push as subscribed only after the backend confirms it',async function(){
    const ok=install({'/api/subscribe':[200,{ok:true,devices:2}]});
    expect(await ok.window.subscribeToPush()).toBe(true);expect(ok.window._pushSubscribed).toBe(true);
    expect(ok.calls.find(function(c){return c.url==='https://api.test/api/subscribe'}).body.subscription.endpoint).toBe('https://push.test/1');
    expect(ok.document.getElementById('v95-reminder-sync-status').textContent).toContain('Push is set up on this device.');
    const refused=install({'/api/subscribe':[403,{error:'Origin not allowed'}]});
    expect(await refused.window.subscribeToPush()).toBe(false);expect(refused.window._pushSubscribed).toBe(false);
    expect(refused.document.getElementById('v95-reminder-sync-status').textContent).toContain('Push is not set up on this device yet.');
    const unconfirmed=install({'/api/subscribe':[200,{}]});
    expect(await unconfirmed.window.subscribeToPush()).toBe(false);expect(unconfirmed.window._pushSubscribed).toBe(false);
  });
  it('records the last sync and scheduled count in Settings and never sends retired ids',async function(){
    const {window,document,calls,sync}=install({'/api/reminders':[200,{ok:true,scheduled:5}]});
    expect(await window.syncRemindersToBackend()).toBe(true);
    const sent=calls.find(function(c){return c.url==='https://api.test/api/reminders'}).body.reminders.map(function(r){return r.id});
    expect(sent).toEqual(['today-v2','skincare-am','skincare-pm','week-reset','monthly-reset']);
    expect(sent).not.toContain('morning');expect(sent).not.toContain('aws-study');
    expect(sync).not.toHaveBeenCalled();
    expect(window.readReminderSyncStatusV95()).toMatchObject({scheduled:5,lastTryOk:true});
    expect(document.getElementById('v95-reminder-sync-status').textContent).toMatch(/^Reminders last synced .+ · 5 scheduled\./);
    expect(JSON.stringify(window.STATE)).not.toContain('lastOkAt');
  });
  it('keeps a reminder sync failure out of the data sync status',async function(){
    const {window,document,sync}=install({'/api/reminders':[500,{error:'Server error'}]});
    vi.spyOn(window.console,'error').mockImplementation(function(){});
    expect(await window.syncRemindersToBackend()).toBe(false);
    expect(sync).not.toHaveBeenCalled();
    const text=document.getElementById('v95-reminder-sync-status').textContent;
    expect(text).toContain('Reminders have not synced from this device yet.');
    expect(text).not.toMatch(GUILT);
    expect(document.getElementById('v75-settings').textContent).not.toContain('Sync needs attention');
    expect(init).not.toContain("setSyncStatus('error')");
  });
});
