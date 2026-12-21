import fs from 'node:fs';
import path from 'node:path';
import {describe,expect,it} from 'vitest';
import {createHarness,ROOT,source} from './harness.js';
const GUILT=/\b(missed|behind|overdue|failed|streak)\b|!/i;
function baseState(state){Object.assign(state,{goals:[],debts:[],savingsGoals:[],debtPayments:[],debtCharges:[],savingsDeposits:[],savingsWithdrawals:[],income:[],expenses:[],metrics:{weight:[]},reminders:[],paydayCheckIns:{},study:{version:2,sessions:{}},yearReset:{},paydayPlan:[],reviews:{monthly:{},quarterly:{}}});return state}
function installV75(today){
  const h=createHarness({today});baseState(h.state);
  h.window.nav=function(){};h.window.fmtMoney=function(value){return '£'+Number(value||0).toFixed(2)};
  h.window.eval("var _authUser={email:'kai@example.test'},_cloudIssue=null,_storageIssue=false,_lastCloudUpdatedAt=null,_syncConflicts=null;");
  h.document.body.innerHTML='<div id="v75-dashboard"></div><div id="v75-movement"></div><div id="v75-finance"></div><div id="v75-settings"></div><div id="v79-tracker"></div>';
  h.window.eval(source('js/life-hub-v75.js'));
  return h;
}
function complete(window,date){expect(window.setMovementCompletion(date,true)).toBe(true)}
function movement(today){const h=installV75(today);h.window.renderMovementV75();return h}
const strip=document=>Array.from(document.querySelectorAll('#v75-movement .v97-move-strip [data-v97-move-day]'));
const card=document=>document.querySelector('#v75-movement .v97-move-day-card');

describe('v97 compact Movement',function(){
  it('shows today in full at the top, then a seven-day strip, then collapsed weight and history',function(){
    const h=installV75('2027-01-21');
    complete(h.window,'2027-01-18');complete(h.window,'2027-01-20');
    h.window.STATE.metrics.weight=[{id:'a',date:'2027-01-03',value:82.4},{id:'b',date:'2027-01-17',value:81.6}];
    h.window.renderMovementV75();
    const root=h.document.getElementById('v75-movement'),children=Array.from(root.children);
    expect(children.map(function(n){return n.tagName+'.'+(n.classList.contains('v97-move-day-card')?'day':n.classList.contains('v97-move-week')?'week':n.getAttribute('data-v97-section'))})).toEqual(['SECTION.day','SECTION.week','DETAILS.weight','DETAILS.history']);
    const top=card(h.document);
    expect(top.getAttribute('data-v97-selected-day')).toBe('2027-01-21');
    expect(top.textContent).toContain('TODAY’S FIXED PLAN');
    expect(top.querySelector('h2').textContent).toBe('Upper B');
    expect(top.textContent).toContain('Thursday 21 January');
    expect(top.querySelector('.v97-move-meta').textContent).toBe('45 min');
    expect(top.querySelector('[data-v78-plan-date="2027-01-21"]').textContent).toBe('View plan');
    expect(top.querySelector('input[data-v78-completion-date="2027-01-21"]').disabled).toBe(false);
    expect(top.querySelector('.v97-move-back')).toBeNull();
    expect(top.querySelector('#v75-movement-workout-error')).not.toBeNull();
    const days=strip(h.document);
    expect(days.map(function(d){return d.getAttribute('data-v97-move-day')})).toEqual(['2027-01-18','2027-01-19','2027-01-20','2027-01-21','2027-01-22','2027-01-23','2027-01-24']);
    expect(days.map(function(d){return d.getAttribute('data-day-state')})).toEqual(['done','optional','done','open','future','future','future']);
    expect(days.map(function(d){return d.querySelector('.tracker-strip-circle').textContent})).toEqual(['✓','19','✓','21','22','23','24']);
    expect(days.filter(function(d){return d.getAttribute('aria-pressed')==='true'}).map(function(d){return d.getAttribute('data-v97-move-day')})).toEqual(['2027-01-21']);
    expect(days[3].classList.contains('today')).toBe(true);
    expect(days[3].getAttribute('aria-label')).toBe('Thursday 21 January, today, Upper B, planned');
    expect(root.querySelector('.v97-move-week h2').textContent).toBe('2 of 5 required days complete');
    const weight=root.querySelector('details[data-v97-section="weight"]'),history=root.querySelector('details[data-v97-section="history"]');
    expect(weight.open).toBe(false);expect(history.open).toBe(false);
    expect(weight.querySelector('summary').textContent).toBe('Weight trend81.6 kg ↓ −0.8 kg since 3 Jan');
    expect(weight.querySelector('.v95-weight-chart')).not.toBeNull();
    expect(history.querySelector('summary .v97-move-summary-line').textContent).toBe('Earlier records stay here');
    expect(root.textContent).not.toMatch(GUILT);
  });
  it('shows a tapped day in full in place, with its own plan and completion control, and returns to today',function(){
    const h=movement('2027-01-21');
    strip(h.document)[0].click();
    let top=card(h.document);
    expect(top.getAttribute('data-v97-selected-day')).toBe('2027-01-18');
    expect(top.textContent).toContain('MONDAY’S PLAN');
    expect(top.querySelector('h2').textContent).toBe('Upper A');
    expect(top.querySelector('[data-v78-plan-date="2027-01-18"]')).not.toBeNull();
    const box=top.querySelector('input[data-v78-completion-date="2027-01-18"]');expect(box.disabled).toBe(false);
    expect(h.document.activeElement.getAttribute('data-v97-move-day')).toBe('2027-01-18');
    expect(strip(h.document)[0].getAttribute('aria-pressed')).toBe('true');
    // Completing from the selected day uses the existing control and keeps the day selected.
    box.checked=true;box.dispatchEvent(new h.window.Event('change',{bubbles:true}));
    expect(h.window.movementDayStatus('2027-01-18').complete).toBe(true);
    h.window.renderMovementV75();
    expect(card(h.document).getAttribute('data-v97-selected-day')).toBe('2027-01-18');
    strip(h.document)[5].click();
    top=card(h.document);
    expect(top.querySelector('h2').textContent).toBe('Lower B');
    expect(top.querySelector('.v97-move-meta').textContent).toBe('45–55 min');
    expect(top.querySelector('input[data-v78-completion-date="2027-01-23"]').disabled).toBe(true);
    top.querySelector('.v97-move-back').click();
    expect(card(h.document).getAttribute('data-v97-selected-day')).toBe('2027-01-21');
    expect(h.document.activeElement.getAttribute('data-v97-move-day')).toBe('2027-01-21');
  });
  it('keeps alternatives and moved sessions on their days without a completion box',function(){
    const h=installV75('2027-01-21');
    expect(h.window.setMovementAlternative('2027-01-20','Walk',45,'','move','2027-01-22')).toBe(true);
    h.window.renderMovementV75();
    const days=strip(h.document);
    expect(days[2].getAttribute('data-day-state')).toBe('done');
    days[2].click();
    let top=card(h.document);
    expect(top.querySelector('h2').textContent).toContain('Walk replaced Lower A');
    expect(top.querySelector('.v97-move-meta').textContent).toBe('45 min · Alternative movement');
    expect(top.querySelector('input[data-v78-completion-date]')).toBeNull();
    expect(top.querySelector('[data-v78-plan-date]')).not.toBeNull();
    strip(h.document)[4].click();
    top=card(h.document);
    expect(top.querySelector('h2').textContent).toContain('Lower A moved from 2027-01-20');
  });
  it('keeps the selected day and open sections out of synced data and remembers sections locally',function(){
    const h=movement('2027-01-21'),before=JSON.stringify(h.window.STATE);
    strip(h.document)[1].click();
    const weight=h.document.querySelector('details[data-v97-section="weight"]');
    weight.open=true;weight.dispatchEvent(new h.window.Event('toggle'));
    expect(JSON.parse(h.window.localStorage.getItem('lh_movement_ui_v97'))).toEqual({weight:true,history:false});
    expect(JSON.stringify(h.window.STATE)).toBe(before);
    h.window.renderMovementV75();
    expect(h.document.querySelector('details[data-v97-section="weight"]').open).toBe(true);
    expect(h.document.querySelector('details[data-v97-section="history"]').open).toBe(false);
    expect(card(h.document).getAttribute('data-v97-selected-day')).toBe('2027-01-19');
    expect(h.window.selectMovementDayV97('2027-01-25')).toBe(false);
    expect(h.window.selectMovementDayV97('not-a-date')).toBe(false);
    h.window.localStorage.setItem('lh_movement_ui_v97','{bad json');
    expect(h.window.readMovementUiV97()).toEqual({weight:false,history:false});
  });
});

function goal(id,name,current,target,extra){return Object.assign({id,name,target:target/100,targetPence:target,current:current/100,currentPence:current,monthlyContribution:0,priority:'Medium',icon:'🎯',deadline:'',note:'',color:'#B08A45'},extra||{})}
describe('v97 Finance savings goals as compact rows',function(){
  function render(){
    const h=installV75('2027-01-21');
    h.window.STATE.savingsGoals=[goal('g-house','House Deposit',420000,1500000,{isLifetimeIsa:true,deadline:'2028-09-30'}),goal('g-bodrum','Bodrum',36000,90000,{deadline:'2027-06-09'}),goal('g-xmas','Christmas 2026',40000,40000,{deadline:'2026-12-20'}),goal('g-buffer','Safety buffer',37000,90000),goal('g-course','AWS course',30000,25000)];
    h.window.migrateLifeHubV76();
    h.window.renderFinanceV75();
    return h;
  }
  it('shows each open goal as one collapsed row with name, saved of target, thin bar and target date',function(){
    const {document}=render(),rows=Array.from(document.querySelectorAll('.v97-goal-list > details.v97-goal-row'));
    expect(rows.map(function(r){return r.getAttribute('data-v97-goal')})).toEqual(['g-house','g-bodrum','g-buffer']);
    rows.forEach(function(r){expect(r.open).toBe(false)});
    const summary=rows[0].querySelector('summary');
    expect(summary.querySelector('.v97-goal-name').textContent).toBe('House Deposit');
    expect(summary.querySelector('.v97-goal-amount').textContent).toBe('£4200.00 of £15000.00');
    expect(summary.querySelector('progress.v97-goal-bar').getAttribute('value')).toBe('28');
    expect(summary.querySelector('.v97-goal-date').textContent).toBe('By 30 Sep 2028');
    expect(rows[2].querySelector('.v97-goal-date')).toBeNull();
    expect(document.querySelector('.v97-goal-list').textContent).not.toMatch(GUILT);
  });
  it('keeps every goal control and the Lifetime ISA line inside the row, and reached goals collapsed',function(){
    const {document}=render(),house=document.querySelector('details.v97-goal-row[data-v97-goal="g-house"]');
    expect(house.querySelector('.v93-lisa-line').textContent).toContain('Paid in this tax year');
    expect(house.querySelector('.v90-tag').textContent).toBe('Main goal');
    expect(house.querySelector('[data-v76-finance-action="deposit"][data-v76-finance-id="g-house"]').textContent).toBe('Add savings');
    expect(house.querySelector('[data-v76-finance-action="withdrawal"][data-v76-finance-id="g-house"]').disabled).toBe(false);
    expect(house.querySelector('[data-v75-modal="editSavingsGoal"][data-v75-arg="g-house"]')).not.toBeNull();
    expect(house.querySelector('input[data-v75-action="savings-plan"][data-v75-id="g-house"]')).not.toBeNull();
    const reached=document.querySelector('details.v97-goals-reached');
    expect(reached.open).toBe(false);
    expect(reached.querySelector('summary').textContent).toBe('Reached (2)');
    expect(Array.from(reached.querySelectorAll('details.v97-goal-row')).map(function(r){return r.getAttribute('data-v97-goal')})).toEqual(['g-xmas','g-course']);
    expect(reached.querySelector('[data-v76-finance-action="withdrawal"][data-v76-finance-id="g-course"]')).not.toBeNull();
    expect(document.querySelectorAll('[data-v76-finance-action="deposit"]')).toHaveLength(5);
  });
  it('remembers open rows and Reached across re-renders without touching data',function(){
    const h=render(),before=JSON.stringify(h.window.STATE);
    h.document.querySelector('details.v97-goal-row[data-v97-goal="g-bodrum"]').open=true;
    h.document.querySelector('details.v97-goals-reached').open=true;
    h.window.renderFinanceV75();
    expect(h.document.querySelector('details.v97-goal-row[data-v97-goal="g-bodrum"]').open).toBe(true);
    expect(h.document.querySelector('details.v97-goal-row[data-v97-goal="g-house"]').open).toBe(false);
    expect(h.document.querySelector('details.v97-goals-reached').open).toBe(true);
    expect(JSON.stringify(h.window.STATE)).toBe(before);
  });
  it('shows a calm note when every goal is reached and the empty state when there are none',function(){
    const h=installV75('2027-01-21');
    h.window.STATE.savingsGoals=[goal('g-done','Christmas 2026',40000,40000)];
    h.window.migrateLifeHubV76();h.window.renderFinanceV75();
    expect(h.document.querySelector('.v97-goal-list').textContent).toContain('Every goal has reached its target.');
    h.window.STATE.savingsGoals=[];h.window.renderFinanceV75();
    expect(h.document.querySelector('.v97-goal-list').textContent).toContain('Add a savings goal to track transfers and progress.');
  });
  it('styles the rows and strip with existing fonts and colour tokens only',function(){
    const css=fs.readFileSync(path.join(ROOT,'style-new.css'),'utf8'),block=css.slice(css.indexOf('/* v97'));
    expect(block).toContain('.v97-goal-summary{');
    expect(block).toContain('.v97-move-section>summary{');
    expect(block).not.toMatch(/font-family|@font-face|#[0-9a-f]{3,6}\b/i);
  });
});
