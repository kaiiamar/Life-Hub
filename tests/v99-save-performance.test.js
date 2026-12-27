import {describe,expect,it,vi} from 'vitest';
import {createHarness,source} from './harness.js';
import {currentDefaults,historyFixture} from './fixtures/lifehub-history.js';
const HEAD='lifehub_journal_head_v2';
const SLOTS=['lifehub_journal_generation_0_v2','lifehub_journal_generation_1_v2'];
function setup(){
  const h=createHarness({today:'2026-11-27'}),{window}=h;
  window.STATE=historyFixture('v77');window.DEFAULT_STATE=currentDefaults();window.KEY='yp26_v3';window.setSyncStatus=function(){};window._showSignIn=function(){};window.eval(source('js/life-hub-v75.js'));h.loadPersistence();window._scheduleCloudFlush=function(){};
  window.STATE=window.prepareLifeHubCandidate(window.STATE,{importMode:false}).state;
  window.eval('_syncReady=true;_domainSnapshotLoaded=true;_localSnapshots=_clone(STATE);_cloudData=_clone(STATE);_pendingDomains={};_syncConflicts={};_domainRevisions={};_domainExists={};_firebaseReady=false;syncDoc=null;_authUser=null');
  return window;
}
function head(window){return JSON.parse(window.localStorage.getItem(HEAD)||'null')}
function stored(window){return JSON.parse(window.localStorage.getItem(SLOTS[head(window).slot]))}
function warm(window){window.STATE.water={'2026-11-26':3};expect(window.saveState()).toBe(true)}
describe('v99 committed generation validated once per save',function(){
  it('validates twice per save across successive saves and stores the same state',function(){
    const window=setup();warm(window);
    const calls=vi.spyOn(window,'_validJournalGeneration');
    const edits=[
      function(){window.STATE.water['2026-11-27']=2},
      function(){window.STATE.habits.push({id:'habit-read',name:'Read',freq:'daily',badge:'per',anchor:'anytime',icon:'',note:'',startDate:'2026-10-30',logs:{'2026-11-27':true},integrationKeys:[],provenanceVersion:1,logProvenance:{'2026-11-27':{manual:true,sources:{}}},lifecycle:{version:1,inactivePeriods:[]}})},
      function(){window.STATE.dailyCheckIns['2026-11-27']={date:'2026-11-27',steps:4200}}
    ];
    edits.forEach(function(edit){
      calls.mockClear();edit();expect(window.saveState()).toBe(true);
      // The head read at lock time and the new slot readback; the committed
      // generation was verified by the previous save's readback.
      expect(calls).toHaveBeenCalledTimes(2);
      expect(stored(window).state).toEqual(window.STATE);
      expect(window.eval('_committedGeneration.commitId')).toBe(head(window).commitId);
    });
    expect(stored(window).state.water).toEqual({'2026-11-26':3,'2026-11-27':2});
    expect(stored(window).state.dailyCheckIns['2026-11-27'].steps).toBe(4200);
  });
  it('re-validates the committed generation on a new local day',function(){
    const window=setup();warm(window);
    const calls=vi.spyOn(window,'_validJournalGeneration');
    window.eval('_committedGenerationVerified.day="2026-11-26"');const committed=window.eval('_committedGeneration');
    window.STATE.water['2026-11-27']=1;expect(window.saveState()).toBe(true);
    expect(calls).toHaveBeenCalledTimes(3);expect(calls.mock.calls[0][0]).toBe(committed);
  });
  function tampered(legacyPath){
    const window=setup();warm(window);const untampered=stored(window).state;
    if(legacyPath){const check=window._committedGenerationValidV99;window._committedGenerationValidV99=function(){window.eval('_committedGenerationVerified=null');return check()}}
    window.eval('_committedGeneration=_clone(_committedGeneration);_committedGeneration.state.water={"2026-11-26":-4}');
    const bad=window.eval('_committedGeneration'),calls=vi.spyOn(window,'_validJournalGeneration');
    window.STATE.water['2026-11-27']=2;const result=window.saveState();
    const badCalls=calls.mock.calls.map(function(call,i){return call[0]===bad?calls.mock.results[i].value:null}).filter(function(value){return value!==null});
    return {result:result,badCalls:badCalls,untampered:untampered,stored:stored(window).state,state:window.STATE};
  }
  it('re-validates a replaced committed generation and keeps the untampered head',function(){
    const fast=tampered(false),legacy=tampered(true);
    expect(fast.badCalls.length).toBeGreaterThan(0);expect(fast.badCalls.every(function(value){return value===false})).toBe(true);
    expect(fast.stored).toEqual(fast.untampered);expect(fast.stored.water).toEqual({'2026-11-26':3});
    expect(fast.result).toBe(legacy.result);expect(fast.result).toBe(false);
    expect(fast.state).toEqual(legacy.state);expect(fast.stored).toEqual(legacy.stored);
  });
  it('re-validates the new identity once after a transaction restore',function(){
    const window=setup();warm(window);
    window.eval('_restoreSyncTransactionState(_captureSyncTransactionState())');const restored=window.eval('_committedGeneration');
    const calls=vi.spyOn(window,'_validJournalGeneration');
    window.STATE.water['2026-11-27']=2;expect(window.saveState()).toBe(true);
    expect(calls).toHaveBeenCalledTimes(3);
    expect(calls.mock.calls.filter(function(call){return call[0]===restored})).toHaveLength(1);
    expect(stored(window).state.water).toEqual({'2026-11-26':3,'2026-11-27':2});
  });
});
