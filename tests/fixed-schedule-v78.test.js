import {describe,expect,it} from 'vitest';
import {createHarness} from './harness.js';

function codes(window,start){return Array.from({length:7},function(_,index){const date=new window.Date(start+'T12:00:00');date.setDate(date.getDate()+index);return window.currentWorkoutOccurrence(window.localDateKey(date))})}

describe('R3 fixed Monday–Sunday schedule',function(){
  it('switches on Monday 23 November and repeats every local weekday indefinitely',function(){
    const {window}=createHarness({today:'2026-11-24'});
    expect(window.currentWorkoutOccurrence('2026-11-15')).toMatchObject({planContentRevision:'R1',code:'EXTRA-LONG-WALK'});
    expect(window.rotationOccurrence('2026-11-22','UPPER-A')).toMatchObject({planContentRevision:'R2'});
    const first=codes(window,'2026-11-23');
    expect(first.map(function(row){return row.code})).toEqual(['UPPER-A','MOBILITY-PILATES','LOWER-A','UPPER-B','CARDIO','LOWER-B','EXTRA-LONG-WALK']);
    expect(first[0]).toMatchObject({planContentRevision:'R3',label:'Upper A'});
    expect(first[1]).toMatchObject({label:'Mobility + Pilates',blocks:[['Mobility',20],['Beginner Pilates',25]]});
    expect(codes(window,'2034-06-19').map(function(row){return row.code})).toEqual(first.map(function(row){return row.code}));
  });

  it('keeps the exact established prescriptions and immutable safety guidance',function(){
    const {window}=createHarness({today:'2026-11-24'}),plan=window.fixedWorkoutPlan();
    expect(Object.isFrozen(plan)).toBe(true);
    expect(plan).toMatchObject({contentRevision:'R3',effectiveDate:'2026-11-23',scheduling:'fixed-weekday'});
    expect(plan.exercises.CARDIO.map(function(item){return item.prescribedDurationSec})).toEqual([1500,1200]);
    expect(plan.exercises['EXTRA-LONG-WALK'][0]).toMatchObject({minimumDurationSec:5400});
    expect(plan.exercises['LOWER-A'].some(function(item){return item.name==='Hip abduction machine'})).toBe(true);
    expect(plan.exercises['LOWER-B'].some(function(item){return item.name==='Hip abduction machine'})).toBe(true);
    expect(plan.safety.running).toContain('Running is excluded');
    expect(plan.safety.urgent).toContain('urgent assessment');
  });

  it('never creates a detailed R3 session and opens only a read-only preview',function(){
    const {window,document}=createHarness({today:'2026-11-24'});
    expect(window.buildTrainingSession('2026-11-24')).toBeNull();
    expect(window.startWinterArcSession('2026-11-24')).toBeNull();
    document.body.innerHTML='<div class="page active" id="page-winter-arc"><div id="winter-arc-content"></div><div id="winter-arc-page-title"></div><div id="winter-arc-page-kicker"></div></div>';
    expect(window.openWinterArcWorkout('2026-11-24')).toBeNull();
    expect(document.getElementById('winter-arc-content').textContent).toContain('Preview only');
    expect(document.getElementById('winter-arc-content').textContent).toContain('read-only fixed plan');
    expect(document.getElementById('winter-arc-content').textContent).not.toMatch(/Add Set|Same as last time|Finish session/);
    expect(window.STATE.trainingSessions).toEqual({});
  });
});
