import {describe,expect,it} from 'vitest';
import {createHarness,source} from './harness.js';
import {currentDefaults} from './fixtures/lifehub-history.js';

describe('v79 movement defaults and week overrides',function(){
  it('keeps four strength prescriptions and Sunday required while Tuesday and Friday stay neutral',function(){
    const {window}=createHarness({today:'2026-11-28'});
    const summary=window.movementWeekSummary('2026-11-28');
    expect(summary.rows.map(function(row){return row.kind})).toEqual(['planned-open','optional-not-done','planned-open','planned-open','optional-not-done','planned-open','planned-open']);
    expect(summary.requiredTotal).toBe(5);
    expect(summary.rows[1]).toMatchObject({required:false,optional:true,satisfied:true});
    expect(summary.rows[4]).toMatchObject({required:false,optional:true,satisfied:true});
    expect(summary.rows[6].occurrence).toMatchObject({code:'EXTRA-LONG-WALK',minimumDurationMin:90,required:true});
  });

  it('records a Saturday Hike as an alternative replacement, never as Lower B strength',function(){
    const {window}=createHarness({today:'2026-11-28'});
    expect(window.setMovementAlternative('2026-11-28','Hike',120,'Woodland route','replace','')).toBe(true);
    expect(window.movementDayStatus('2026-11-28')).toMatchObject({kind:'alternative',complete:true,satisfied:true,label:'Hike replaced Lower B'});
    const summary=window.movementWeekSummary('2026-11-28');
    expect(summary.strengthCompleted).toBe(0);
    expect(summary.otherMovement).toBe(1);
    expect(window.fixedWorkoutOccurrence('2026-11-28')).toMatchObject({code:'LOWER-B',label:'Lower B'});
    expect(window.STATE.trainingSessions).toEqual({});
    Object.assign(window.STATE,{goals:[],debts:[],savingsGoals:[],debtPayments:[],debtCharges:[],savingsDeposits:[],savingsWithdrawals:[],metrics:{weight:[]},reminders:[],paydayCheckIns:{},study:{version:2,sessions:{}}});window.fmtMoney=function(value){return '£'+value};window.nav=function(){};window.eval(source('js/life-hub-v75.js'));window.document.body.innerHTML='<div id="v75-movement"></div><div id="v75-insights"></div>';window.renderMovementV75();window.renderInsightsV75();expect(window.document.getElementById('v75-movement').textContent).toContain('Hike replaced Lower B');expect(window.document.getElementById('v75-insights').textContent).toContain('0 strength sessions · 1 other movement sessions');
  });

  it('moves a required session only to a collision-free same-week date and delays future completion',function(){
    const past=createHarness({today:'2026-11-28'});
    expect(past.window.setMovementAlternative('2026-11-28','Hike',90,'','move','2026-11-27')).toBe(true);
    expect(past.window.movementDayStatus('2026-11-28')).toMatchObject({kind:'alternative',required:false});
    expect(past.window.movementDayStatus('2026-11-27')).toMatchObject({kind:'moved-to',required:true});
    expect(past.window.movementDayStatus('2026-11-27').label).toContain('25-minute cycle + 20-minute StairMaster remains Optional');
    expect(past.window.setMovementCompletion('2026-11-27',true)).toBe(true);
    expect(past.window.movementDayStatus('2026-11-27').kind).toBe('strength-completed');
    expect(past.window.movementWeekSummary('2026-11-28').requiredTotal).toBe(5);

    const current=createHarness({today:'2026-11-26'});
    expect(current.window.setMovementAlternative('2026-11-26','Walk',45,'','move','2026-11-27')).toBe(true);
    expect(current.window.setMovementCompletion('2026-11-27',true)).toBe(false);
    expect(current.window.setMovementAlternative('2026-11-26','Walk',45,'','move','2026-11-25')).toBe(false);
    expect(current.window.setMovementAlternative('2026-11-26','Running',45,'','replace','')).toBe(false);
  });

  it('keeps an adopted concurrent winner after a movement save loses',function(){
    const {window}=createHarness({today:'2026-11-28'}),winner=window.JSON.parse(window.JSON.stringify(window.STATE));winner.movementOverrides={'2026-11-23':{version:1,moves:{},alternatives:{},completions:{winner:{occurrenceId:'winner',date:'2026-11-28'}}}};window.saveStateOrRollback=function(){window.STATE=winner;return false};
    expect(window.setMovementAlternative('2026-11-28','Hike',90,'','replace','')).toBe(false);
    expect(window.STATE).toEqual(winner);
  });

  it('clears an override back to the immutable default without removing history elsewhere',function(){
    const {window}=createHarness({today:'2026-11-28'});
    expect(window.setMovementAlternative('2026-11-28','Hike',75,'','replace','')).toBe(true);
    const first=JSON.stringify(window.STATE.movementOverrides);
    expect(window.setMovementAlternative('2026-11-28','Hike',75,'','replace','')).toBe(true);
    expect(JSON.stringify(window.STATE.movementOverrides)).toBe(first);
    expect(window.clearMovementAlternative('2026-11-28')).toBe(true);
    expect(window.movementDayStatus('2026-11-28')).toMatchObject({kind:'planned-open',label:'Lower B'});
  });

  it('clears legacy v78 completion evidence before recording a replacement',function(){
    const {window,emitted}=createHarness({today:'2026-11-28'});window.STATE.dailyCheckIns['2026-11-28']={date:'2026-11-28',steps:9000,plannedWorkoutCompleted:true};
    expect(window.movementDayStatus('2026-11-28')).toMatchObject({kind:'strength-completed',complete:true});
    expect(window.setMovementCompletion('2026-11-28',false)).toBe(true);
    expect(window.STATE.dailyCheckIns['2026-11-28']).toMatchObject({date:'2026-11-28',steps:9000});
    expect(window.STATE.dailyCheckIns['2026-11-28'].plannedWorkoutCompleted).toBeUndefined();
    expect(emitted.at(-1).domains.sort()).toEqual(['dailyCheckIns','movementOverrides']);
    expect(window.setMovementAlternative('2026-11-28','Hike',90,'','replace','')).toBe(true);
    expect(window.movementDayStatus('2026-11-28')).toMatchObject({kind:'alternative',label:'Hike replaced Lower B'});

    const failed=createHarness({today:'2026-11-28',saveResult:false});failed.window.STATE.dailyCheckIns['2026-11-28']={date:'2026-11-28',plannedWorkoutCompleted:true};const before=JSON.stringify(failed.window.STATE);
    expect(failed.window.setMovementCompletion('2026-11-28',false)).toBe(false);
    expect(JSON.stringify(failed.window.STATE)).toBe(before);
  });

  it('rejects replacing completed strength and rejects imported hidden completion conflicts',function(){
    const h=createHarness({today:'2026-11-28'}),{window}=h;window.DEFAULT_STATE=window.JSON.parse(JSON.stringify(currentDefaults()));window.setSyncStatus=function(){};window._showTrustNotice=function(){};h.loadPersistence();window.STATE=window.JSON.parse(JSON.stringify(currentDefaults()));const saturday=window.fixedWorkoutOccurrence('2026-11-28');
    const weekRecord={version:1,moves:{},alternatives:{},completions:{}};weekRecord.completions[saturday.id]={occurrenceId:saturday.id,date:'2026-11-28'};window.STATE.movementOverrides={'2026-11-23':weekRecord};
    const completed=window.JSON.parse(JSON.stringify(window.STATE));
    expect(window.setMovementAlternative('2026-11-28','Hike',90,'','replace','')).toBe(false);
    expect(window.STATE).toEqual(completed);
    expect(window.movementWeekSummary('2026-11-28')).toMatchObject({strengthCompleted:1,otherMovement:0});
    const imported=window.JSON.parse(JSON.stringify(window.STATE)),week=imported.movementOverrides['2026-11-23'];
    week.alternatives['2026-11-28']={id:'movement-alt__2026-11-28',type:'Hike',durationMin:90,note:'',replacedOccurrenceId:saturday.id,resolution:'replace'};
    expect(window.validateLifeHubState(imported,{importMode:true,requireCore:true,strictCurrent:true}).errors.join(' ')).toMatch(/already completed strength/);
  });

  it('validates canonical override identities and rejects imported collisions',function(){const h=createHarness({today:'2026-11-28'});h.window.DEFAULT_STATE=h.window.JSON.parse(JSON.stringify(currentDefaults()));h.loadPersistence();h.window.STATE=h.window.JSON.parse(JSON.stringify(currentDefaults()));const saturday=h.window.fixedWorkoutOccurrence('2026-11-28');h.window.STATE.movementOverrides={'2026-11-23':{version:1,moves:{},alternatives:{'2026-11-28':{id:'movement-alt__2026-11-28',type:'Hike',durationMin:100,note:'',replacedOccurrenceId:saturday.id,resolution:'replace'}},completions:{}}};expect(h.window.validateLifeHubState(h.window.STATE,{importMode:true,requireCore:true,strictCurrent:true}).ok).toBe(true);const invalid=h.window.JSON.parse(JSON.stringify(h.window.STATE)),week=invalid.movementOverrides['2026-11-23'];week.moves[saturday.id]={occurrenceId:saturday.id,code:saturday.code,fromDate:'2026-11-28',toDate:'2026-11-25'};week.alternatives['2026-11-28'].resolution='move';expect(h.window.validateLifeHubState(invalid,{importMode:true,requireCore:true,strictCurrent:true}).errors.join(' ')).toMatch(/collide|paired|move/)});
});
