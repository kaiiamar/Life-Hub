import {describe,expect,it} from 'vitest';
import {createHarness,source} from './harness.js';

function install(today,saveResult=true){
  const h=createHarness({today,saveResult});
  h.window.reconcileDailyBasicsState(h.window.STATE);
  Object.assign(h.window.STATE,{goals:[],debts:[],savingsGoals:[],debtPayments:[],debtCharges:[],savingsDeposits:[],savingsWithdrawals:[],metrics:{weight:[]},reminders:[],paydayCheckIns:{},study:{version:2,sessions:{}}});
  h.window.nav=function(){};h.window.fmtMoney=function(value){return '£'+Number(value).toFixed(2)};
  h.document.body.innerHTML='<div class="app"><div id="v75-dashboard"></div><div id="v75-movement"></div></div><div id="modal" style="display:none"><div id="modal-content"></div></div>';
  h.window.eval(source('js/life-hub-v75.js'));h.window.eval(source('js/modals.js'));
  return h;
}

function reviewAndConfirm(window){expect(window.reviewCatchUpV78()).toBe(true);return window.confirmCatchUpV78()}
function completedR2ForDate(window,date){const occurrence=window.rotationOccurrence(date,'UPPER-A'),earlier=createHarness({today:'2026-11-22'}),id=earlier.window.startWinterArcSession('2026-11-22');expect(id).toBeTruthy();expect(earlier.window.finishWinterArcSession(id)).toBe(true);return window.JSON.parse(JSON.stringify(earlier.window.STATE.trainingSessions[id]).replaceAll('2026-11-22',date).replaceAll(earlier.window.STATE.trainingSessions[id].id,occurrence.id))}

describe('v78 selected-date Catch up',function(){
  it('saves the selected past date atomically and updates only its selected weight record',function(){
    const {window,document,emitted}=install('2026-11-24');
    window.STATE.dailyCheckIns['2026-11-22']={date:'2026-11-22',steps:7000};window.STATE.water['2026-11-22']=4;
    window.STATE.metrics.weight=[{id:'sun',date:'2026-11-22',value:81,note:'keep'},{id:'other',date:'2026-11-15',value:82,note:'other'}];
    expect(window.openCatchUpV78('2026-11-22')).toBe(true);
    expect(document.getElementById('v78-catch-up-date').value).toBe('2026-11-22');
    expect(document.getElementById('v78-catch-up-steps').value).toBe('7000');
    document.getElementById('v78-catch-up-steps').value='9000';document.getElementById('v78-catch-up-weight').value='80.5';
    expect(window.adjustCatchUpWaterV78(500)).toBe(true);
    expect(reviewAndConfirm(window)).toBe(true);
    expect(window.STATE.dailyCheckIns['2026-11-22'].steps).toBe(9000);
    expect(window.waterMlForDate('2026-11-22')).toBe(1500);
    expect(window.STATE.metrics.weight).toEqual([{id:'sun',date:'2026-11-22',value:80.5,note:'keep'},{id:'other',date:'2026-11-15',value:82,note:'other'}]);
    expect(emitted.at(-1)).toMatchObject({action:'catch-up',dateKeys:['2026-11-22']});
    expect(emitted.at(-1).domains).toEqual(expect.arrayContaining(['dailyCheckIns','habits','water','metrics']));
    expect(document.getElementById('v75-movement').textContent).toContain('80.5');
  });

  it('adds a missed Sunday weight later and handles R3 completion and explicit clears',function(){
    const {window,document}=install('2026-11-24');
    expect(window.openCatchUpV78('2026-11-22')).toBe(true);document.getElementById('v78-catch-up-weight').value='79.4';
    expect(reviewAndConfirm(window)).toBe(true);expect(window.STATE.metrics.weight).toMatchObject([{date:'2026-11-22',value:79.4}]);
    expect(window.openCatchUpV78('2026-11-23')).toBe(true);document.getElementById('v78-catch-up-workout').checked=true;
    expect(reviewAndConfirm(window)).toBe(true);expect(window.STATE.dailyCheckIns['2026-11-23'].plannedWorkoutCompleted).toBe(true);
    expect(window.openCatchUpV78('2026-11-23')).toBe(true);expect(window.clearCatchUpFieldV78('workout')).toBe(true);
    expect(window.clearCatchUpFieldV78('steps')).toBe(true);expect(window.clearCatchUpFieldV78('water')).toBe(true);
    expect(reviewAndConfirm(window)).toBe(true);expect(window.STATE.dailyCheckIns['2026-11-23'].plannedWorkoutCompleted).toBeUndefined();expect(window.STATE.dailyCheckIns['2026-11-23'].steps).toBeUndefined();expect(window.STATE.water['2026-11-23']).toBeUndefined();
  });

  it('keeps historical completion separate and explains retained evidence after clear',function(){
    const {window,document}=install('2026-11-24'),legacy=completedR2ForDate(window,'2026-11-23');window.STATE.trainingSessions[legacy.id]=legacy;
    expect(window.openCatchUpV78('2026-11-23')).toBe(true);expect(document.getElementById('v78-catch-up-workout').checked).toBe(true);
    expect(window.clearCatchUpFieldV78('workout')).toBe(true);expect(document.body.textContent).toContain('saved workout session exists');
    expect(window.reviewCatchUpV78()).toBe(true);expect(document.body.textContent).toContain('This day will stay complete because a saved workout session exists.');
    expect(window.confirmCatchUpV78()).toBe(true);expect(window.STATE.trainingSessions[legacy.id]).toEqual(legacy);expect(window.plannedWorkoutCompletion('2026-11-23')).toMatchObject({complete:true,manual:false,legacy:true});
    const status=document.getElementById('v78-catch-up-result');expect(status.textContent).toBe('Manual completion removed. This day is still complete because a saved workout session exists.');expect(status.getAttribute('role')).toBe('status');expect(document.activeElement).toBe(status);const close=Array.from(document.querySelectorAll('#modal-content button')).find(function(button){return button.textContent==='Close'});expect(close).toBeTruthy();expect(document.getElementById('modal').style.display).toBe('flex');close.click();expect(document.getElementById('modal').style.display).toBe('none');
  });

  it('blocks future dates and preserves state, inputs, modal, and focused error after failure',function(){
    const {window,document}=install('2026-11-24',false),before=JSON.stringify(window.STATE);
    expect(window.openCatchUpV78('2026-11-25')).toBe(false);expect(window.openCatchUpV78('2026-11-22')).toBe(true);
    document.getElementById('v78-catch-up-steps').value='8000';document.getElementById('v78-catch-up-weight').value='80';
    expect(window.reviewCatchUpV78()).toBe(true);expect(window.confirmCatchUpV78()).toBe(false);
    expect(JSON.stringify(window.STATE)).toBe(before);expect(document.getElementById('modal').style.display).toBe('flex');
    expect(document.activeElement).toBe(document.getElementById('v78-catch-up-error'));expect(document.body.textContent).toContain('selected durable data is unchanged');
    expect(window.editCatchUpV78()).toBe(true);expect(document.getElementById('v78-catch-up-date').value).toBe('2026-11-22');expect(document.getElementById('v78-catch-up-steps').value).toBe('8000');
  });
});
