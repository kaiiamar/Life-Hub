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
  it('persists, retracts, reloads and emits date-level movement evidence',function(){
    const h=createHarness({today:'2026-11-24'}),before=JSON.stringify(h.window.STATE.habits),occurrence=h.window.fixedWorkoutOccurrence('2026-11-23');
    expect(h.window.setPlannedWorkoutCompleted('2026-11-23',true)).toBe(true);
    expect(h.window.STATE.movementOverrides['2026-11-23'].completions[occurrence.id]).toEqual({occurrenceId:occurrence.id,date:'2026-11-23'});
    expect(h.window.plannedWorkoutCompletion('2026-11-23')).toMatchObject({complete:true,manual:true,legacy:false});
    expect(JSON.stringify(h.window.STATE.habits)).toBe(before);
    expect(h.emitted.at(-1)).toMatchObject({action:'movement-complete',domains:['movementOverrides']});
    const reloaded=createHarness({today:'2026-11-24',state:h.window.JSON.parse(JSON.stringify(h.window.STATE))});
    expect(reloaded.window.plannedWorkoutCompletion('2026-11-23').complete).toBe(true);
    expect(reloaded.window.setPlannedWorkoutCompleted('2026-11-23',false)).toBe(true);
    expect(reloaded.window.STATE.movementOverrides['2026-11-23'].completions[occurrence.id]).toBeUndefined();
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

  it('keeps Movement on the fixed R3 surface and settles Now when today is moved from',function(){
    const {window,document}=installUi('2026-11-26');document.body.innerHTML='<div id="v75-dashboard"></div><div id="v75-movement"></div>';
    expect(window.setMovementAlternative('2026-11-26','Walk',45,'','move','2026-11-27')).toBe(true);
    // v95: an alternative settles today's plan, so Now moves on to its later rules.
    expect(window.lifeHubNowChoice('2026-11-26').kind).toBe('done');
    window.renderDashboardV75();window.renderMovementV75();
    expect(document.getElementById('v75-dashboard').textContent).toContain('Walk replaced Upper B');
    expect(document.getElementById('v75-dashboard').textContent).toContain('moved to 2026-11-27');
    expect(document.getElementById('v75-movement').textContent).toContain('TODAY’S FIXED PLAN');
    expect(document.getElementById('v75-movement').textContent).toContain('Walk replaced Upper B');
    expect(document.getElementById('v75-movement').textContent).toContain('moved to 2026-11-27');
    // v97: the week is a seven-day strip; the selected day shows in full above it.
    expect(document.querySelectorAll('#v75-movement .v97-move-strip [data-v97-move-day]')).toHaveLength(7);
    expect(document.getElementById('v75-movement').textContent).not.toContain('Flexible R2 rotation');
  });

  it.each(['2026-11-24','2026-11-27'])('renders %s optional movement with a neutral Dashboard badge',function(today){
    const {window,document}=installUi(today);document.body.innerHTML='<div id="v75-dashboard"></div>';window.renderDashboardV75();
    const status=document.querySelector('.cg-basic-workout .cg-basic-status');expect(status.textContent).toBe('Optional');expect(status.textContent).not.toMatch(/in progress|incomplete|missed/i);
  });

  it('does not overwrite an adopted winner after Dashboard Steps loses',function(){
    const {window,document}=installUi('2026-11-24');document.body.innerHTML='<div id="v75-dashboard"></div>';window.renderDashboardV75();const winner=window.JSON.parse(window.JSON.stringify(window.STATE));winner.gratitude=(winner.gratitude||[]).concat([{id:'dashboard-winner',date:'2026-11-24',gratitude:'Winner'}]);window.setDailySteps=function(){window.STATE=winner;return false};document.getElementById('v75-steps').value='9000';expect(window.saveStepsV75()).toBe(false);expect(window.STATE).toEqual(winner);
  });

  it('renders one Dashboard control and a seven-day editable/disabled Movement week',function(){
    const {window,document}=installUi('2026-11-24');window.showCelebrationToast=vi.fn();document.body.innerHTML='<div id="v75-dashboard"></div><div id="v75-movement"></div>';
    window.renderDashboardV75();window.renderMovementV75();
    expect(document.querySelector('#v75-dashboard').textContent).toContain('Optional');
    expect(document.querySelectorAll('#v75-dashboard [data-v78-completion-date]')).toHaveLength(1);
    expect(document.querySelector('#v75-dashboard [data-v78-plan-date]').textContent).toBe('View plan');
    expect(document.querySelector('#v75-dashboard').textContent).not.toMatch(/Start workout|Resume workout/i);
    // v97: one day shows in full at a time; tapping each strip day reaches its plan and completion control.
    const days=Array.from(document.querySelectorAll('#v75-movement .v97-move-strip [data-v97-move-day]')).map(function(button){return button.getAttribute('data-v97-move-day')});
    expect(days).toHaveLength(7);
    const rows=days.map(function(day){document.querySelector('#v75-movement .v97-move-strip [data-v97-move-day="'+day+'"]').click();const card=document.querySelector('#v75-movement .v97-move-day-card');expect(card.getAttribute('data-v97-selected-day')).toBe(day);expect(card.querySelectorAll('[data-v78-plan-date]')).toHaveLength(1);return {label:card.querySelector('h2').textContent,disabled:card.querySelector('input[data-v78-completion-date]').disabled}});
    expect(rows.map(function(row){return row.label})).toEqual(['Upper A','Optional · Mobility + Pilates','Lower A','Upper B','Optional · 25-minute cycle + 20-minute StairMaster','Lower B','Minimum 90-minute walk']);
    expect(rows.slice(0,2).every(function(row){return !row.disabled})).toBe(true);
    expect(rows.slice(2).every(function(row){return row.disabled})).toBe(true);
    expect(document.querySelector('#v75-movement').textContent).not.toMatch(/Start Workout|Resume Workout|Add Set|Same as last time/);
  });
});
