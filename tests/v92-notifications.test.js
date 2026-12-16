import {describe,expect,it} from 'vitest';
import {createHarness,source} from './harness.js';
function installV75(today){
  const h=createHarness({today:today});
  h.window.nav=function(){};
  h.window.fmtMoney=function(n){return '£'+Number(n||0)};
  h.window.eval(source('js/life-hub-v75.js'));
  h.window.eval(source('js/init.js').match(/function getReminders\(\)\{[\s\S]*?\n\}/)[0]);
  return h;
}
const GUILT=/missed|behind|overdue|streak|!/i;

describe('v92 today reminder text',function(){
  it('names the fixed plan and payday, and falls back on an open day',function(){
    const {window}=installV75('2027-01-04');
    expect(window.todayReminderMessageV92('2027-01-04')).toBe('Today: Upper A.');
    expect(window.todayReminderMessageV92('2027-01-28')).toBe('Today: Upper B. Payday today.');
    const upperA=window.fixedWorkoutOccurrence('2027-01-04');
    window.STATE.movementOverrides={'2027-01-04':{version:1,moves:{[upperA.id]:{occurrenceId:upperA.id,code:upperA.code,fromDate:'2027-01-04',toDate:'2027-01-05'}},alternatives:{},completions:{}}};
    expect(window.todayReminderMessageV92('2027-01-04')).toBe('Today is open. Life Hub is ready when you are.');
    expect(window.todayReminderMessageV92('2027-01-05')).toBe('Today: Upper A.');
    ['2027-01-04','2027-01-05','2027-01-28','2027-02-26'].forEach(function(key){expect(window.todayReminderMessageV92(key)).not.toMatch(GUILT)});
  });
  it('uses the computed text for the in-app today reminder',function(){
    expect(source('js/init.js')).toContain("r.id==='today-v2'&&typeof todayReminderMessageV92==='function'?todayReminderMessageV92(today):r.message");
  });
});

describe('v92 reminder defaults and normalisation',function(){
  it('keeps a legacy morning reminder stored but disabled, so only today-v2 can fire',function(){
    const {window}=installV75('2027-01-04');
    window.STATE.reminders=[{id:'morning',enabled:true,label:'Morning',emoji:'☀',message:'x',hour:7,minute:30}];
    expect(window.normalizeLifeHubReminders(window.STATE)).toBe(true);
    expect(window.normalizeLifeHubReminders(window.STATE)).toBe(false);
    expect(window.STATE.reminders.find(function(r){return r.id==='morning'})).toMatchObject({enabled:false,label:'Morning'});
    const enabled=window.STATE.reminders.filter(function(r){return r.enabled}).map(function(r){return r.id});
    expect(enabled.filter(function(id){return id==='today-v2'})).toHaveLength(1);
    expect(enabled).not.toContain('morning');
    window.STATE.reminders.find(function(r){return r.id==='morning'}).enabled=true;
    expect(window.getReminders().map(function(r){return r.id})).toEqual(['today-v2','skincare-am','skincare-pm','week-reset','monthly-reset']);
    const mornings=window.LIFE_HUB_V75_REMINDER_DEFAULTS.filter(function(r){return r.id!=='skincare-am'&&r.schedule.type==='daily'&&r.schedule.time>='05:00'&&r.schedule.time<='11:59'});
    expect(mornings.map(function(r){return r.id})).toEqual(['today-v2']);
    expect(mornings[0].schedule.time).toBe('07:30');
  });
  it('relabels a stored Monthly Reset and keeps its chosen weekday',function(){
    const {window}=installV75('2027-01-04');
    window.STATE.reminders=[{id:'monthly-reset',label:'Monthly Reset',emoji:'🌿',message:'Your Monthly Reset is ready.',enabled:false,schedule:{type:'monthly-last-weekday',weekday:6,time:'10:15'}}];
    expect(window.normalizeLifeHubReminders(window.STATE)).toBe(true);
    expect(window.STATE.reminders.find(function(r){return r.id==='monthly-reset'})).toMatchObject({label:'Monthly check-in',message:'Your monthly check-in is ready.',enabled:false,schedule:{type:'monthly-last-weekday',weekday:6,time:'10:15'}});
  });
  it('adds an enabled Sunday 18:00 week reset that Settings can edit',function(){
    const {window}=installV75('2027-01-04');
    window.STATE.reminders=[];window.normalizeLifeHubReminders(window.STATE);
    const week=window.STATE.reminders.find(function(r){return r.id==='week-reset'});
    expect(week.schedule).toEqual({type:'weekly',days:[0],time:'18:00'});
    expect(week.enabled).toBe(true);
    expect(week.message).toBe('New week. Two minutes to look at your 2027 board and pick this week\'s focus.');
    window.eval("var _authUser={email:'kai@example.test'},_cloudIssue=null,_storageIssue=false,_lastCloudUpdatedAt=null,_syncConflicts=null;");
    window.document.body.innerHTML='<div id="v75-settings"></div>';window.renderSettingsV75();
    const host=window.document.getElementById('v75-settings');
    expect(host.querySelector('input[aria-label="Time for Today"]').value).toBe('07:30');
    expect(host.querySelector('input[aria-label="Time for Week reset"]').value).toBe('18:00');
    expect(host.querySelector('select[aria-label="Monthly check-in weekday"]')).not.toBe(null);
    expect(window.updateReminderV75('week-reset','time','19:15')).toBe(true);
    expect(window.STATE.reminders.find(function(r){return r.id==='week-reset'}).schedule.time).toBe('19:15');
  });
  it('uses plain copy in every reminder',function(){
    const {window}=installV75('2027-01-04');
    window.LIFE_HUB_V75_REMINDER_DEFAULTS.forEach(function(r){expect(r.message).not.toMatch(GUILT);expect(r.label).not.toMatch(GUILT)});
    expect(source('js/init.js').indexOf('normalizeLifeHubReminders(STATE)')).toBeLessThan(source('js/init.js').indexOf('  finishDataBootstrap();'));
  });
});
