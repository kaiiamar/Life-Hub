import {describe,expect,it,vi} from 'vitest';
import {createHarness,source} from './harness.js';

function installUi(today){
  const h=createHarness({today});
  Object.assign(h.state,{goals:[],debts:[],savingsGoals:[],debtPayments:[],debtCharges:[],savingsDeposits:[],savingsWithdrawals:[],metrics:{weight:[]},reminders:[],paydayCheckIns:{},study:{version:2,sessions:{}}});
  h.window.nav=function(){};h.window.fmtMoney=function(value){return '£'+Number(value).toFixed(2)};
  h.window.eval(source('js/life-hub-v75.js'));
  return h;
}

function completedR2ForDate(window,date){
  const occurrence=window.rotationOccurrence(date,'UPPER-A'),earlier=createHarness({today:'2026-11-22'}),id=earlier.window.startWinterArcSession('2026-11-22');
  expect(id).toBeTruthy();expect(earlier.window.finishWinterArcSession(id)).toBe(true);
  return window.JSON.parse(JSON.stringify(earlier.window.STATE.trainingSessions[id]).replaceAll('2026-11-22',date).replaceAll(earlier.window.STATE.trainingSessions[id].id,occurrence.id));
}

describe('R3 date-level planned workout completion',function(){
  it('persists, retracts, reloads and emits only dailyCheckIns evidence',function(){
    const h=createHarness({today:'2026-11-24'}),before=JSON.stringify(h.window.STATE.habits);
    expect(h.window.setPlannedWorkoutCompleted('2026-11-23',true)).toBe(true);
    expect(h.window.STATE.dailyCheckIns['2026-11-23']).toMatchObject({date:'2026-11-23',plannedWorkoutCompleted:true});
    expect(h.window.plannedWorkoutCompletion('2026-11-23')).toMatchObject({complete:true,manual:true,legacy:false});
    expect(JSON.stringify(h.window.STATE.habits)).toBe(before);
    expect(h.emitted.at(-1)).toMatchObject({action:'planned-workout-checkin',domains:['dailyCheckIns']});
    const reloaded=createHarness({today:'2026-11-24',state:h.window.JSON.parse(JSON.stringify(h.window.STATE))});
    expect(reloaded.window.plannedWorkoutCompletion('2026-11-23').complete).toBe(true);
    expect(reloaded.window.setPlannedWorkoutCompleted('2026-11-23',false)).toBe(true);
    expect(reloaded.window.STATE.dailyCheckIns['2026-11-23'].plannedWorkoutCompleted).toBeUndefined();
    expect(reloaded.window.plannedWorkoutCompletion('2026-11-23').complete).toBe(false);
  });

  it('uses a pure candidate, allows Nov 23 backfill on Nov 24, and rejects invalid or future evidence',function(){
    const {window}=createHarness({today:'2026-11-24'}),before=JSON.stringify(window.STATE),candidate=window.buildDailyCheckInCandidate(window.STATE,'2026-11-23',{plannedWorkoutCompleted:true},'2026-11-24T12:00:00.000Z');
    expect(JSON.stringify(window.STATE)).toBe(before);
    expect(candidate.state.dailyCheckIns['2026-11-23'].plannedWorkoutCompleted).toBe(true);
    expect(window.saveDailyCheckIn('2026-11-22',{plannedWorkoutCompleted:true})).toBe(false);
    expect(window.saveDailyCheckIn('2026-11-23',{plannedWorkoutCompleted:false})).toBe(false);
    expect(window.setPlannedWorkoutCompleted('2026-11-25',true)).toBe(false);
  });

  it('excludes generic movement and preserves valid earlier detailed evidence on manual uncheck',function(){
    const {window}=createHarness({today:'2026-11-24'});window.STATE.workouts=[{id:'generic',date:'2026-11-23',type:'Strength'}];window.STATE.runs=[{id:'run',date:'2026-11-23'}];
    expect(window.plannedWorkoutCompletion('2026-11-23').complete).toBe(false);
    const legacy=completedR2ForDate(window,'2026-11-23');window.STATE.trainingSessions[legacy.id]=legacy;
    expect(window.workoutSessionMatchesOccurrence(legacy)).toBe(true);
    expect(window.setPlannedWorkoutCompleted('2026-11-23',true)).toBe(true);
    expect(window.setPlannedWorkoutCompleted('2026-11-23',false)).toBe(true);
    expect(window.STATE.trainingSessions[legacy.id]).toEqual(legacy);
    expect(window.plannedWorkoutCompletion('2026-11-23')).toMatchObject({complete:true,manual:false,legacy:true});
  });

  it('renders one Dashboard control and a seven-day editable/disabled Movement week',function(){
    const {window,document}=installUi('2026-11-24');window.showCelebrationToast=vi.fn();document.body.innerHTML='<div id="v75-dashboard"></div><div id="v75-movement"></div>';
    window.renderDashboardV75();window.renderMovementV75();
    expect(document.querySelector('#v75-dashboard h2').textContent).toBe('Mobility + Pilates');
    expect(document.querySelectorAll('#v75-dashboard [data-v78-completion-date]')).toHaveLength(1);
    expect(document.querySelector('#v75-dashboard [data-v78-plan-date]').textContent).toBe('View plan');
    expect(document.querySelector('#v75-dashboard').textContent).not.toMatch(/Start workout|Resume workout/i);
    const rows=Array.from(document.querySelectorAll('#v75-movement .v78-schedule-row'));
    expect(rows).toHaveLength(7);
    expect(rows.map(function(row){return row.querySelector('strong').textContent})).toEqual(['Upper A','Mobility + Pilates','Lower A','Upper B','Cardio','Lower B','Extra-long walk']);
    expect(rows.slice(0,2).every(function(row){return !row.querySelector('input').disabled})).toBe(true);
    expect(rows.slice(2).every(function(row){return row.querySelector('input').disabled})).toBe(true);
    expect(document.querySelectorAll('#v75-movement [data-v78-plan-date]')).toHaveLength(8);
    expect(document.querySelector('#v75-movement').textContent).not.toMatch(/Start Workout|Resume Workout|Add Set|Same as last time/);
  });
});
