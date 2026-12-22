import {execFileSync} from 'node:child_process';
import {describe,expect,it} from 'vitest';
import {createHarness,ROOT,source} from './harness.js';
// v97 live release. Its validator and movement engine stand in for an older device.
const V97='03c7706af7dd02c68e576788997a9db5585b7e28';
const GUILT=/\b(skip|skipped|missed|behind|overdue|failed|streak)\b|!/i;
const TUESDAY='2027-01-19',FRIDAY='2027-01-22',MONDAY='2027-01-18',WEEK='2027-01-18';
const TUESDAY_ID='daily-basics-recurring-2026__R3__2027-01-19__MOBILITY-PILATES';
function v97Source(file){return execFileSync('git',['-C',ROOT,'show',V97+':'+file],{encoding:'utf8'})}
function clone(value){return JSON.parse(JSON.stringify(value))}
function baseState(state){Object.assign(state,{goals:[],debts:[],savingsGoals:[],debtPayments:[],debtCharges:[],savingsDeposits:[],savingsWithdrawals:[],income:[],expenses:[],metrics:{weight:[]},reminders:[],paydayCheckIns:{},study:{version:2,sessions:{}},yearReset:{},paydayPlan:[],reviews:{monthly:{},quarterly:{}}});return state}
function completeState(state){return Object.assign({goals:[],habits:[],workouts:[],prs:{},income:[],expenses:[],accounts:[],debts:[],savingsGoals:[],metrics:{run:[]},weeklyPlans:{},reviews:{},dailyPriorities:{},trainingEvents:[],challenges:{},trainingSessions:{},dailyCheckIns:{},reading:{sessions:{},activeSessionId:null},cycle:{settings:{},observedStarts:[],estimates:[]},weeklyCheckIns:{},journal:{},mood:{},dailyHighlights:{},skincare:{},tasks:[],relationships:[],gratitude:[],wishlist:[],watchlist:[],roadmapChecklist:{},debtPayments:[],debtCharges:[],plannedPayments:[],savingsDeposits:[],savingsWithdrawals:[],reminders:[],water:{},waterSettings:{glassMl:250},commitments:[],netWorthSnapshots:[],sweep:{},companion:{},trainingPlan:null,weeklyIntention:null},clone(state))}
function installV75(today){
  const h=createHarness({today});baseState(h.state);
  h.window.nav=function(){};h.window.fmtMoney=function(value){return '£'+Number(value||0).toFixed(2)};
  h.window.eval("var _authUser={email:'kai@example.test'},_cloudIssue=null,_storageIssue=false,_lastCloudUpdatedAt=null,_syncConflicts=null;");
  h.document.body.innerHTML='<div id="v75-dashboard"></div><div id="v75-movement"></div><div id="v75-finance"></div><div id="v75-settings"></div><div id="v79-tracker"></div>';
  h.window.eval(source('js/life-hub-v75.js'));
  return h;
}
function now(h){h.window.renderDashboardV75();return h.document.querySelector('#v75-dashboard .v75-now')}
function click(h,el){el.dispatchEvent(new h.window.MouseEvent('click',{bubbles:true}))}
function counts(window,key){const s=window.movementWeekSummary(key);return {requiredTotal:s.requiredTotal,requiredSatisfied:s.requiredSatisfied,strengthCompleted:s.strengthCompleted,otherMovement:s.otherMovement}}
describe('v98 Not today on optional sessions',function(){
  it('settles an optional day without counting it, and undo restores the exact v97 record',function(){
    const {window,emitted}=createHarness({today:TUESDAY});
    expect(window.setMovementCompletion(MONDAY,true)).toBe(true);
    const before=counts(window,TUESDAY),stored=JSON.stringify(window.STATE.movementOverrides);
    expect(window.movementDayStatus(TUESDAY).kind).toBe('optional-not-done');
    expect(window.setMovementNotToday(TUESDAY,true)).toBe(true);
    expect(window.movementDayStatus(TUESDAY)).toMatchObject({kind:'optional-not-today',notToday:true,complete:false,satisfied:true,required:false,optional:true,label:'Mobility + Pilates · Not today'});
    expect(window.STATE.movementOverrides[WEEK].notToday).toEqual({[TUESDAY_ID]:{occurrenceId:TUESDAY_ID,date:TUESDAY}});
    expect(window.STATE.movementOverrides[WEEK].completions[TUESDAY_ID]).toBeUndefined();
    expect(counts(window,TUESDAY)).toEqual(before);
    expect(window.plannedWorkoutCompletion(TUESDAY)).toMatchObject({complete:false,manual:false});
    expect(emitted.at(-1)).toMatchObject({action:'movement-not-today',dateKeys:[TUESDAY],domains:['movementOverrides']});
    expect(window.setMovementNotToday(TUESDAY,false)).toBe(true);
    expect(window.movementDayStatus(TUESDAY).kind).toBe('optional-not-done');
    expect(JSON.stringify(window.STATE.movementOverrides)).toBe(stored);
    expect(emitted.at(-1).action).toBe('movement-not-today-undo');
  });
  it('is offered only for today or earlier optional sessions that are still open',function(){
    const {window}=createHarness({today:TUESDAY});
    expect(window.setMovementNotToday(MONDAY,true)).toBe(false);
    expect(window.setMovementNotToday(FRIDAY,true)).toBe(false);
    expect(window.setMovementNotToday('2027-01-24',true)).toBe(false);
    expect(window.setMovementCompletion(TUESDAY,true)).toBe(true);
    expect(window.setMovementNotToday(TUESDAY,true)).toBe(false);
    expect(window.setMovementCompletion(TUESDAY,false)).toBe(true);
    expect(window.setMovementAlternative(TUESDAY,'Walk',30,'','replace','')).toBe(true);
    expect(window.setMovementNotToday(TUESDAY,true)).toBe(false);
    expect(window.STATE.movementOverrides[WEEK].notToday).toBeUndefined();
  });
  it('lets a later completion win and clears the Not today entry',function(){
    const {window}=createHarness({today:TUESDAY});
    expect(window.setMovementNotToday(TUESDAY,true)).toBe(true);
    expect(window.setMovementCompletion(TUESDAY,true)).toBe(true);
    expect(window.movementDayStatus(TUESDAY).kind).toBe('planned-completed');
    expect(window.STATE.movementOverrides[WEEK].notToday).toBeUndefined();
  });
  it('drops the optional session from Now and offers an undo',function(){
    const h=installV75(TUESDAY);
    let card=now(h,TUESDAY);
    expect(h.window.lifeHubNowChoice(TUESDAY).kind).toBe('fixed-workout');
    const button=card.querySelector('[data-v98-not-today="'+TUESDAY+'"]');
    expect(button.textContent).toBe('Not today');
    expect(button.getAttribute('aria-label')).toBe('Not today: Mobility + Pilates');
    click(h,button);
    expect(h.window.lifeHubNowChoice(TUESDAY).kind).toBe('done');
    card=h.document.querySelector('#v75-dashboard .v75-now');
    expect(card.querySelector('h2').textContent).toBe('All done for now');
    expect(card.querySelector('.v95-now-status').textContent).toBe('Mobility + Pilates · Not today');
    expect(card.querySelector('[data-v98-not-today]')).toBeNull();
    expect(card.querySelector('input[data-v78-completion-date]')).toBeNull();
    expect(GUILT.test(card.textContent)).toBe(false);
    const undo=card.querySelector('[data-v98-not-today-undo="'+TUESDAY+'"]');
    expect(h.document.activeElement).toBe(undo);
    click(h,undo);
    expect(h.window.lifeHubNowChoice(TUESDAY).kind).toBe('fixed-workout');
    expect(h.document.querySelector('#v75-dashboard [data-v98-not-today="'+TUESDAY+'"]')).not.toBeNull();
  });
  it('falls through to the next Now prompt after Not today',function(){
    const h=installV75(TUESDAY);
    h.window.STATE.trainingSessions={active:{id:'active',date:TUESDAY,status:'in-progress',label:'Mobility + Pilates'}};
    expect(h.window.lifeHubNowChoice(TUESDAY).kind).toBe('workout');
    h.window.STATE.trainingSessions={};
    expect(h.window.setMovementNotToday(TUESDAY,true)).toBe(true);
    h.window.STATE.trainingSessions={active:{id:'active',date:TUESDAY,status:'in-progress',label:'Mobility + Pilates'}};
    expect(h.window.lifeHubNowChoice(TUESDAY)).toMatchObject({kind:'workout',resume:true});
  });
  it('never offers Not today on a required strength day',function(){
    const h=installV75(MONDAY);
    expect(now(h,MONDAY).querySelector('[data-v98-not-today]')).toBeNull();
    h.window.renderMovementV75();
    expect(h.document.querySelector('#v75-movement .v97-move-day-card [data-v98-not-today]')).toBeNull();
  });
  it('shows a quiet settled Movement day with undo and a settled week circle',function(){
    const h=installV75(TUESDAY);h.window.renderMovementV75();
    let card=h.document.querySelector('#v75-movement .v97-move-day-card');
    expect(card.querySelector('[data-v98-not-today="'+TUESDAY+'"]').textContent).toBe('Not today');
    let day=h.document.querySelector('#v75-movement .v97-move-strip [data-v97-move-day="'+TUESDAY+'"]');
    expect(day.getAttribute('data-day-state')).toBe('optional');
    click(h,card.querySelector('[data-v98-not-today]'));
    card=h.document.querySelector('#v75-movement .v97-move-day-card');
    expect(card.querySelector('h2').textContent).toBe('Mobility + Pilates · Not today');
    expect(card.querySelector('.v97-move-meta').textContent).toBe('Optional · Settled, nothing to do');
    expect(card.querySelector('input[data-v78-completion-date]')).toBeNull();
    expect(card.querySelector('[data-v98-not-today]')).toBeNull();
    const undo=card.querySelector('[data-v98-not-today-undo="'+TUESDAY+'"]');
    expect(undo.textContent).toBe('Undo');
    expect(h.document.activeElement).toBe(undo);
    expect(GUILT.test(card.textContent)).toBe(false);
    day=h.document.querySelector('#v75-movement .v97-move-strip [data-v97-move-day="'+TUESDAY+'"]');
    expect(day.getAttribute('data-day-state')).toBe('settled');
    expect(day.classList.contains('done')).toBe(false);
    expect(day.querySelector('.tracker-strip-circle').textContent).toBe('19');
    expect(day.getAttribute('aria-label')).toContain('optional, not today');
    expect(h.document.querySelector('#v75-movement .v97-move-week h2').textContent).toBe('0 of 5 required days complete');
    click(h,undo);
    expect(h.document.querySelector('#v75-movement .v97-move-strip [data-v97-move-day="'+TUESDAY+'"]').getAttribute('data-day-state')).toBe('optional');
    expect(h.document.activeElement).toBe(h.document.querySelector('#v75-movement [data-v98-not-today="'+TUESDAY+'"]'));
  });
  it('lets an earlier optional day in the week be settled from the Movement strip, but not a future one',function(){
    const h=installV75('2027-01-23');h.window.renderMovementV75();
    click(h,h.document.querySelector('#v75-movement .v97-move-strip [data-v97-move-day="'+TUESDAY+'"]'));
    expect(h.document.querySelector('#v75-movement .v97-move-day-card [data-v98-not-today="'+TUESDAY+'"]')).not.toBeNull();
    const future=installV75(TUESDAY);future.window.renderMovementV75();
    click(future,future.document.querySelector('#v75-movement .v97-move-strip [data-v97-move-day="'+FRIDAY+'"]'));
    expect(future.document.querySelector('#v75-movement .v97-move-day-card [data-v98-not-today]')).toBeNull();
  });
  it('validates the stored entry on v98 and rejects one that names a required day',function(){
    const h=createHarness({today:TUESDAY});
    expect(h.window.setMovementNotToday(TUESDAY,true)).toBe(true);
    h.window.DEFAULT_STATE={};h.loadPersistence();
    const state=completeState(h.window.STATE);
    expect(h.window.validateLifeHubState(clone(state),{importMode:false,requireCore:true,strictCurrent:true}).ok).toBe(true);
    const bad=clone(state),mondayId='daily-basics-recurring-2026__R3__2027-01-18__UPPER-A';bad.movementOverrides[WEEK].notToday={[mondayId]:{occurrenceId:mondayId,date:MONDAY}};
    const result=h.window.validateLifeHubState(bad,{importMode:false,requireCore:true,strictCurrent:true});
    expect(result.ok).toBe(false);
    expect(result.issue).toMatchObject({domain:'movementOverrides',fieldTemplate:'state.movementOverrides.{key}.notToday.{key}',ruleCode:'invalid-reference'});
  });
});
describe('v98 Not today on a v97 device',function(){
  function v98Stored(){const h=createHarness({today:TUESDAY});expect(h.window.setMovementCompletion(MONDAY,true)).toBe(true);expect(h.window.setMovementNotToday(TUESDAY,true)).toBe(true);return clone(h.window.STATE)}
  function v97Device(state){const h=createHarness({today:TUESDAY,state});h.window.eval(v97Source('js/workout-engine.js'));h.window.DEFAULT_STATE={};h.window.eval(v97Source('js/persistence.js'));h.window.saveStateOrRollback=function(){return true};return h}
  it('accepts the stored movementOverrides in full-state and split-domain validation',function(){
    const stored=v98Stored(),h=v97Device(clone(stored));
    expect(v97Source('js/persistence.js')).not.toContain('notToday');
    expect(h.window.validateLifeHubState(completeState(stored),{importMode:false,requireCore:true,strictCurrent:true})).toMatchObject({ok:true});
    expect(h.window._validateSplitDomainData('movementOverrides',clone(stored.movementOverrides))).toMatchObject({ok:true});
  });
  it('counts the same on v97 and keeps the entry when v97 writes the week',function(){
    const stored=v98Stored(),v98=createHarness({today:TUESDAY,state:clone(stored)}),before=counts(v98.window,TUESDAY);
    const old=v97Device(clone(stored));
    expect(old.window.movementDayStatus(TUESDAY).kind).toBe('optional-not-done');
    expect(counts(old.window,TUESDAY)).toEqual(before);
    expect(old.window.setMovementCompletion('2027-01-18',false)).toBe(true);
    expect(old.window.STATE.movementOverrides[WEEK].notToday).toEqual(stored.movementOverrides[WEEK].notToday);
    const back=createHarness({today:TUESDAY,state:clone(old.window.STATE)});
    expect(back.window.movementDayStatus(TUESDAY).kind).toBe('optional-not-today');
  });
});
