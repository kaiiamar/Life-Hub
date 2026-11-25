import {describe,expect,it} from 'vitest';
import {createHarness} from './harness.js';

describe('v79 Tracker custom habits',function(){
  it('adds daily and selected-weekday habits with explicit ownership and applicability',function(){
    const {window}=createHarness({today:'2026-11-28'});
    const daily=window.createTrackerHabit('Read a chapter',{type:'daily'},'2026-11-23');
    const weekdays=window.createTrackerHabit('Call family',{type:'weekdays',weekdays:[1,3,6]},'2026-11-23');
    expect(daily).toMatch(/^tracker-/);expect(weekdays).toMatch(/^tracker-/);
    const habit=window.STATE.habits.find(function(item){return item.id===weekdays});
    expect(habit).toMatchObject({trackerOwner:'user',trackerVersion:1,trackerCadence:{type:'weekdays',weekdays:[1,3,6]}});
    expect(window.trackerHabitApplies(habit,'2026-11-25')).toBe(true);
    expect(window.trackerHabitApplies(habit,'2026-11-26')).toBe(false);
  });

  it('backfills through manual provenance, rejects future dates, and archives without deleting logs',function(){
    const {window}=createHarness({today:'2026-11-28'}),id=window.createTrackerHabit('Journal',{type:'daily'},'2026-11-23'),habit=window.STATE.habits.find(function(item){return item.id===id});
    expect(window.toggleTrackerHabitCompletion(id,'2026-11-24',true)).toBe(true);
    expect(habit.logs['2026-11-24']).toBe(true);
    expect(habit.logProvenance['2026-11-24']).toEqual({sources:{},manual:true});
    expect(window.toggleTrackerHabitCompletion(id,'2026-11-29',true)).toBe(false);
    expect(window.setTrackerHabitArchived(id,true)).toBe(true);
    expect(habit.logs['2026-11-24']).toBe(true);
    expect(window.habitLifecycleStatus(habit,new window.Date())).toBe('archived');
    expect(window.setTrackerHabitArchived(id,false)).toBe(true);
    expect(window.habitLifecycleStatus(habit,new window.Date())).toBe('active');
    expect(habit.logs['2026-11-24']).toBe(true);
  });

  it('never exposes managed core habits to Tracker archive or completion operations',function(){
    const {window}=createHarness({today:'2026-11-28'}),managed=window.STATE.habits.find(function(item){return item.id==='steps-towards-10k-v1'}),before=JSON.stringify(managed);
    expect(window.isTrackerCustomHabit(managed)).toBe(false);
    expect(window.setTrackerHabitArchived(managed.id,true)).toBe(false);
    expect(window.toggleTrackerHabitCompletion(managed.id,'2026-11-28',true)).toBe(false);
    expect(JSON.stringify(managed)).toBe(before);
  });

  it('rejects unsafe text, malformed cadence, and duplicate-free repeated creation inputs remain separate user choices',function(){
    const {window}=createHarness({today:'2026-11-28'});
    expect(window.createTrackerHabit('bad\u0000name',{type:'daily'},'2026-11-28')).toBe(false);
    expect(window.createTrackerHabit('Weekday habit',{type:'weekdays',weekdays:[]},'2026-11-28')).toBe(false);
    const first=window.createTrackerHabit('Stretch',{type:'daily'},'2026-11-28');
    expect(first).toBeTruthy();
    expect(window.STATE.habits.filter(function(item){return item.id===first})).toHaveLength(1);
  });

  it('keeps an adopted concurrent winner after a custom-habit save loses',function(){
    const {window}=createHarness({today:'2026-11-28'}),winner=window.JSON.parse(window.JSON.stringify(window.STATE));winner.habits.push({id:'winner-habit',name:'Winner',freq:'daily',badge:'per',anchor:'anytime',icon:'',note:'',startDate:'2026-11-28',logs:{},integrationKeys:[],provenanceVersion:1,logProvenance:{},lifecycle:{version:1,inactivePeriods:[]},trackerOwner:'user',trackerVersion:1,trackerCadence:{type:'daily'}});window.saveStateOrRollback=function(){window.STATE=winner;return false};
    expect(window.createTrackerHabit('Losing habit',{type:'daily'},'2026-11-28')).toBe(false);
    expect(window.STATE).toEqual(winner);
  });

  it('adopts compatible legacy user records once and explicitly excludes managed or challenge-owned records',function(){const h=createHarness({today:'2026-11-28'});h.window.DEFAULT_STATE={};h.loadPersistence();const base=function(id){return {id:id,name:'Legacy',freq:'daily',badge:'per',anchor:'anytime',icon:'',note:'',startDate:'2026-11-20',logs:{'2026-11-24':true},integrationKeys:[],provenanceVersion:1,logProvenance:{'2026-11-24':{manual:true,sources:{}}},lifecycle:{version:1,inactivePeriods:[]}}},state=h.window.JSON.parse(JSON.stringify({habits:[base('user-record'),base('challenge-duolingo-v1'),Object.assign(base('managed-record'),{managedBy:'lifehub',managedHabitKey:'system'})],challenges:{}}));expect(h.window.normalizeLifeHubHabits(state)).toBe(true);expect(state.habits[0]).toMatchObject({trackerOwner:'user',trackerVersion:1,trackerCadence:{type:'daily'}});expect(state.habits[1].trackerOwner).toBeUndefined();expect(state.habits[2].trackerOwner).toBeUndefined();const stable=JSON.stringify(state);h.window.normalizeLifeHubHabits(state);expect(JSON.stringify(state)).toBe(stable);expect(state.habits[0].logs).toEqual({'2026-11-24':true})});
});
