import {describe,expect,it,vi} from 'vitest';
import {createHarness,source} from './harness.js';
import {currentDefaults,historyFixture} from './fixtures/lifehub-history.js';

const TODAY='2026-12-31';
function clone(value){return JSON.parse(JSON.stringify(value))}
// The real save path (validation included), as in v99-save-performance.
function setup(){
  const h=createHarness({today:TODAY}),{window}=h;
  window.STATE=historyFixture('v77');window.DEFAULT_STATE=currentDefaults();window.KEY='yp26_v3';window.setSyncStatus=function(){};window._showSignIn=function(){};
  window.eval(source('js/life-hub-v75.js'));h.loadPersistence();window._scheduleCloudFlush=function(){};
  window.STATE=window.prepareLifeHubCandidate(window.STATE,{importMode:false}).state;window.reconcileDailyBasicsState(window.STATE);
  window.eval('_syncReady=true;_domainSnapshotLoaded=true;_bootstrapCloudReadFailed=false;_localSnapshots=_clone(STATE);_cloudData=_clone(STATE);_pendingDomains={};_syncConflicts={};_domainRevisions={};_domainExists={};_firebaseReady=false;syncDoc=null;_authUser={uid:"synthetic-user"}');
  window.NOTIF_API='https://api.example.test';
  return window;
}
function serve(window,days){window.lifeHubApiFetch=vi.fn(function(){return Promise.resolve({ok:true,json:function(){return Promise.resolve({days:clone(days)})}})})}
function steps(window,key){return (window.STATE.dailyCheckIns[key]||{}).steps}
function stepsHabit(window){return window.resolveManagedStepsHabit(window.STATE,{create:false}).habit}

describe('v100 saved Apple Health totals',function(){
  it('copies steps and water into the app records in one save and ticks the 8,000 habit',async function(){
    const window=setup(),save=vi.spyOn(window,'saveState'),changes=[];window.document.addEventListener('lifehub:change',function(e){changes.push(e.detail)});
    serve(window,[{date:'2026-12-29',steps:9100,waterMl:null},{date:'2026-12-30',steps:5200,waterMl:900}]);
    expect(await window.copySavedHealthDays()).toBe(true);
    expect(steps(window,'2026-12-29')).toBe(9100);expect(steps(window,'2026-12-30')).toBe(5200);expect(window.waterMlForDate('2026-12-30')).toBe(900);
    expect(stepsHabit(window).logs['2026-12-29']).toBe(true);expect(stepsHabit(window).logs['2026-12-30']).toBeUndefined();
    expect(save).toHaveBeenCalledTimes(1);expect(changes).toHaveLength(1);expect(changes[0].domains).toEqual(['dailyCheckIns','habits','water']);
    expect(Object.keys(window._pendingDomains).sort()).toEqual(['dailyCheckIns','habits','water']);
    expect(window.prepareLifeHubCandidate(clone(window.STATE),{importMode:true}).ok).toBe(true);
  });
  it('never adds to or lowers a figure already logged in the app',function(){
    const window=setup();window.setDailyWaterMl('2026-12-30',1000);window.setDailySteps('2026-12-30',6000);window.setDailyWaterMl('2026-12-29',500);
    expect(window.applySavedHealthDays([{date:'2026-12-29',waterMl:900},{date:'2026-12-30',steps:5200,waterMl:900}])).toBe(true);
    expect(window.waterMlForDate('2026-12-29')).toBe(900);expect(window.waterMlForDate('2026-12-30')).toBe(1000);expect(steps(window,'2026-12-30')).toBe(6000);
  });
  it('keeps a later correction by hand, and takes a new saved total',function(){
    const window=setup(),days=[{date:'2026-12-30',steps:5200,waterMl:900}];
    window.applySavedHealthDays(days);window.setDailySteps('2026-12-30',4000);window.setDailyWaterMl('2026-12-30',null);
    expect(window.applySavedHealthDays(days)).toBe(false);expect(steps(window,'2026-12-30')).toBe(4000);expect(window.waterMlForDate('2026-12-30')).toBe(0);
    expect(window.applySavedHealthDays([{date:'2026-12-30',steps:8200,waterMl:1400}])).toBe(true);
    expect(steps(window,'2026-12-30')).toBe(8200);expect(window.waterMlForDate('2026-12-30')).toBe(1400);expect(stepsHabit(window).logs['2026-12-30']).toBe(true);
  });
  it('ignores bad rows, future days and days before Daily Basics began',function(){
    const window=setup(),before=clone(window.STATE);
    expect(window.applySavedHealthDays([null,{date:'nope',steps:1},{date:'2027-01-01',steps:9000},{date:'2026-11-01',steps:9000},{date:'2026-12-30',steps:'9000',waterMl:-5},{date:'2026-12-29',steps:200001,waterMl:20000000}])).toBe(false);
    expect(window.applySavedHealthDays(undefined)).toBe(false);expect(clone(window.STATE)).toEqual(before);
  });
  it('leaves everything unchanged when the save fails, and tries again next time',function(){
    const window=setup(),before=clone(window.STATE),real=window.saveState;window.saveState=function(){return false};
    const days=[{date:'2026-12-30',steps:5200}];expect(window.applySavedHealthDays(days)).toBe(false);expect(clone(window.STATE)).toEqual(before);
    window.saveState=real;expect(window.applySavedHealthDays(days)).toBe(true);
  });
  it('stays quiet on a failed read and waits before asking again',async function(){
    const window=setup(),before=clone(window.STATE);window.lifeHubApiFetch=vi.fn(function(){return Promise.reject(new Error('offline'))});
    expect(await window.copySavedHealthDays()).toBe(false);expect(await window.copySavedHealthDays()).toBe(false);
    expect(window.lifeHubApiFetch).toHaveBeenCalledTimes(1);expect(clone(window.STATE)).toEqual(before);expect(window._cloudIssue).toBeFalsy();
  });
  it('does not ask before the cloud copy is loaded, during a sync choice, signed out, or while typing',async function(){
    const window=setup();serve(window,[{date:'2026-12-30',steps:5200}]);
    for(const [off,on] of [['_domainSnapshotLoaded=false','_domainSnapshotLoaded=true'],['_bootstrapCloudReadFailed=true','_bootstrapCloudReadFailed=false'],['_syncConflicts={water:{}}','_syncConflicts={}'],['var keep=_authUser;_authUser=null','_authUser=keep']]){window.eval(off);expect(await window.copySavedHealthDays()).toBe(false);window.eval(on)}
    const input=window.document.createElement('input');window.document.body.appendChild(input);input.focus();expect(await window.copySavedHealthDays()).toBe(false);input.blur();
    expect(window.lifeHubApiFetch).not.toHaveBeenCalled();expect(await window.copySavedHealthDays()).toBe(true);
  });
  it('merges water logged on different days on two devices instead of asking which to keep',function(){
    const window=setup(),base={'2026-12-28':4};
    const pending={baseKnown:true,baseDeleted:false,deleted:false,baseData:base,data:{'2026-12-28':4,'2026-12-30':3.6}};
    const merge=window._mergeDomainChange('water',pending,{deleted:false,data:{'2026-12-28':4,'2026-12-31':2}});
    expect(merge.clean).toBe(true);expect(merge.merged).toEqual({'2026-12-28':4,'2026-12-30':3.6,'2026-12-31':2});
    expect(window._mergeDomainChange('water',pending,{deleted:false,data:{'2026-12-28':4,'2026-12-30':8}}).clean).toBe(false);
  });
});
