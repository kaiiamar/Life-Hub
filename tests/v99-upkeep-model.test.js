import {describe,expect,it} from 'vitest';
import {createHarness,source} from './harness.js';
import {currentDefaults} from './fixtures/lifehub-history.js';
function clone(value){return JSON.parse(JSON.stringify(value))}
const STRICT={importMode:false,requireCore:true,strictCurrent:true};
function setup(){
  const h=createHarness({today:'2026-12-26'}),{window}=h;
  window.DEFAULT_STATE=currentDefaults();window.DEFAULT_STATE.paydayPlan=[];window.DEFAULT_STATE.yearReset={};window.DEFAULT_STATE.upkeep={items:[],log:[]};
  h.loadPersistence();window.eval(source('js/upkeep.js'));
  return window;
}
function item(extra){return Object.assign({id:'upk_test',name:'Test',every:4,unit:'weeks',bookable:true,startFrom:null,lastDone:null,nextBooked:null,course:null,note:'',archived:false},extra||{})}
function seeded(window){const state={};window.runUpkeepSeedV99(state);return state}
function byId(state,id){return state.upkeep.items.find(function(row){return row.id===id})}
function strictState(upkeep){return Object.assign(currentDefaults(),{income:[],expenses:[],plannedPayments:[],yearReset:{},paydayPlan:[],upkeep:upkeep})}

describe('v99 upkeep next date',function(){
  it('uses a booked date first, then lastDone plus the interval, then startFrom, otherwise null',function(){
    const window=setup();
    expect(window.upkeepNextDateV99(item({nextBooked:'2027-01-08',lastDone:'2026-12-01'}))).toEqual({date:'2027-01-08',booked:true});
    expect(window.upkeepNextDateV99(item({lastDone:'2026-12-01'}))).toEqual({date:'2026-12-29',booked:false});
    expect(window.upkeepNextDateV99(item({lastDone:'2027-01-31',every:1,unit:'months'}))).toEqual({date:'2027-02-28',booked:false});
    expect(window.upkeepNextDateV99(item({lastDone:'2027-01-31',every:1,unit:'months'})).date).toBe('2027-02-28');
    expect(window.upkeepAddIntervalV99('2028-01-31',1,'months')).toBe('2028-02-29');
    expect(window.upkeepAddIntervalV99('2026-12-15',2,'months')).toBe('2027-02-15');
    expect(window.upkeepNextDateV99(item({lastDone:'2026-12-23',preferredDay:'sat'}))).toEqual({date:'2027-01-23',booked:false});
    expect(window.upkeepNextDateV99(item({lastDone:'2026-12-26',every:1,preferredDay:'sat'})).date).toBe('2027-01-02');
    expect(window.upkeepNextDateV99(item({startFrom:'2027-03-01'}))).toEqual({date:'2027-03-01',booked:false});
    expect(window.upkeepNextDateV99(item({startFrom:'2026-12-28',preferredDay:'sat'})).date).toBe('2027-01-02');
    expect(window.upkeepNextDateV99(item())).toBeNull();
  });
});

describe('v99 upkeep status copy',function(){
  it('covers every status row, the 14-day and 7-day start boundaries and a passed date',function(){
    const window=setup(),today='2026-12-26',status=function(extra,day){return window.upkeepStatusV99(item(extra),day||today)};
    expect(status({nextBooked:'2027-01-08'})).toMatchObject({kind:'booked',text:'Booked · Fri 8 Jan',dot:false,date:'2027-01-08'});
    expect(status({course:{total:6,done:6},lastDone:'2026-12-20'})).toMatchObject({kind:'course-done',text:'Course done',date:null,session:'Session 6 of 6'});
    expect(status({startFrom:'2027-03-01'})).toMatchObject({kind:'starts',text:'Starts March'});
    expect(status({lastDone:'2026-11-01'})).toMatchObject({kind:'ready',text:'Ready when you are',dot:true,date:'2026-11-29'});
    expect(status({startFrom:'2026-12-26'})).toMatchObject({kind:'ready',text:'Ready when you are',dot:true});
    // A never-done start date: Starts until 8 days before, Due soon from 7 days before.
    expect(status({startFrom:'2027-01-03'})).toMatchObject({kind:'starts',text:'Starts January',dot:false,date:'2027-01-03'});
    expect(status({startFrom:'2027-01-02'})).toMatchObject({kind:'soon',text:'Due soon · around Sat 2 Jan',dot:true,date:'2027-01-02'});
    expect(status({startFrom:'2026-12-27'})).toMatchObject({kind:'soon',text:'Due soon · around Sun 27 Dec',dot:true});
    expect(status({lastDone:'2026-12-12'})).toMatchObject({kind:'soon',text:'Due soon · around Sat 9 Jan',dot:true,date:'2027-01-09'});
    expect(status({lastDone:'2026-12-13'})).toMatchObject({kind:'next',text:'Next around 10 Jan',dot:false,date:'2027-01-10'});
    expect(status({})).toMatchObject({kind:'not-started',text:'Not started',dot:false,date:null,session:''});
    expect(status({course:{total:6,done:2},lastDone:'2026-12-20'}).session).toBe('Session 2 of 6');
    const copy=[{nextBooked:'2027-01-08'},{lastDone:'2026-11-01'},{lastDone:'2026-12-12'},{startFrom:'2027-03-01'},{}].map(function(extra){return status(extra).text}).join(' ');
    expect(copy).not.toMatch(/\b(missed|overdue|late|behind|days since)\b/i);
  });
});

describe('v99 upkeep Done, Booked and log removal',function(){
  it('logs once, sets lastDone, clears a booking on or before the date, keeps a later booking and increments the course',function(){
    const window=setup(),state=seeded(window),laser=byId(state,'upk_seed_laser');
    expect(window.bookUpkeepV99(state,'upk_seed_laser','2027-01-08')).toBe(true);
    expect(window.markUpkeepDoneV99(state,'upk_seed_laser','2027-01-08','First one')).toBe(true);
    expect(state.upkeep.log.filter(function(row){return row.itemId==='upk_seed_laser'})).toHaveLength(1);
    expect(state.upkeep.log[1]).toMatchObject({itemId:'upk_seed_laser',date:'2027-01-08',note:'First one'});
    expect(state.upkeep.log[1].id).toMatch(/^upl_[a-z0-9]+$/);
    expect(laser).toMatchObject({lastDone:'2027-01-08',nextBooked:null,course:{total:6,done:1}});
    window.bookUpkeepV99(state,'upk_seed_laser','2027-02-19');
    expect(window.markUpkeepDoneV99(state,'upk_seed_laser','2027-02-01','')).toBe(true);
    expect(laser).toMatchObject({lastDone:'2027-02-01',nextBooked:'2027-02-19',course:{total:6,done:2}});
    expect(window.markUpkeepDoneV99(state,'upk_seed_laser','2027-01-20','')).toBe(true);
    expect(laser.lastDone).toBe('2027-02-01');
    const before=clone(state);
    expect(window.markUpkeepDoneV99(state,'upk_seed_laser','2027-02-30','')).toBe(false);
    expect(window.markUpkeepDoneV99(state,'upk_seed_laser','2027-02-02','x'.repeat(121))).toBe(false);
    expect(window.markUpkeepDoneV99(state,'upk_missing','2027-02-02','')).toBe(false);
    expect(window.bookUpkeepV99(state,'upk_seed_laser','not-a-date')).toBe(false);
    expect(state).toEqual(before);
    expect(window.markUpkeepDoneV99({},'upk_seed_laser','2027-02-02','')).toBe(false);
    expect(window.removeUpkeepLogV99({},'upl_x')).toBe(false);
  });
  it('recalculates lastDone when a log entry is removed and leaves the course alone',function(){
    const window=setup(),state=seeded(window),brows=byId(state,'upk_seed_brows'),laser=byId(state,'upk_seed_laser');
    window.markUpkeepDoneV99(state,'upk_seed_brows','2027-01-23','');
    expect(brows.lastDone).toBe('2027-01-23');
    expect(window.removeUpkeepLogV99(state,state.upkeep.log[1].id)).toBe(true);
    expect(brows.lastDone).toBe('2026-12-23');
    expect(window.removeUpkeepLogV99(state,'upl_seed_brows_20261223')).toBe(true);
    expect(brows.lastDone).toBeNull();
    window.markUpkeepDoneV99(state,'upk_seed_laser','2027-01-08','');
    window.removeUpkeepLogV99(state,state.upkeep.log[0].id);
    expect(laser).toMatchObject({lastDone:null,course:{total:6,done:1}});
    expect(window.removeUpkeepLogV99(state,'upl_missing')).toBe(false);
  });
});

describe('v99 upkeep seed',function(){
  it('runs once and never overwrites existing items or a set flag',function(){
    const window=setup(),state={upkeep:{items:[],log:[]}};
    expect(window.runUpkeepSeedV99(state)).toBe(true);
    expect(state.upkeep.items.map(function(row){return row.id})).toEqual(['upk_seed_brows','upk_seed_laser','upk_seed_dentist','upk_seed_hair']);
    expect(state.upkeep.log).toEqual([{id:'upl_seed_brows_20261223',itemId:'upk_seed_brows',date:'2026-12-23',note:''}]);
    expect(state.upkeep.__upkeepV1).toBe(true);
    const after=clone(state);
    expect(window.runUpkeepSeedV99(state)).toBe(false);expect(state).toEqual(after);
    const own={upkeep:{items:[item({id:'upk_mine',name:'Nails'})],log:[]}},ownBefore=clone(own);
    expect(window.runUpkeepSeedV99(own)).toBe(false);expect(own).toEqual(ownBefore);
    const flagged={upkeep:{items:[],log:[],__upkeepV1:true}};
    expect(window.runUpkeepSeedV99(flagged)).toBe(false);expect(flagged.upkeep.items).toEqual([]);
    expect(seeded(window)).toEqual(seeded(window));
  });
});

describe('v99 upkeep acceptance',function(){
  it('acceptance 2: Brows is next around 23 Jan, then 20 Feb after Done on Sat 23 Jan',function(){
    const window=setup(),state=seeded(window),brows=byId(state,'upk_seed_brows');
    expect(window.upkeepStatusV99(brows,'2026-12-26').text).toBe('Next around 23 Jan');
    window.markUpkeepDoneV99(state,'upk_seed_brows','2027-01-23','');
    expect(window.upkeepStatusV99(brows,'2027-01-23').text).toBe('Next around 20 Feb');
  });
  it('acceptance 3: laser booked for 8 Jan, then session 1 of 6 and next around 19 Feb',function(){
    const window=setup(),state=seeded(window),laser=byId(state,'upk_seed_laser');
    window.bookUpkeepV99(state,'upk_seed_laser','2027-01-08');
    expect(window.upkeepStatusV99(laser,'2026-12-26').text).toBe('Booked · Fri 8 Jan');
    window.markUpkeepDoneV99(state,'upk_seed_laser','2027-01-08','');
    expect(window.upkeepStatusV99(laser,'2027-01-08')).toMatchObject({text:'Next around 19 Feb',session:'Session 1 of 6'});
  });
  it('acceptance 4: the hair stylist shows Starts March until 22 Feb, then Due soon from 22 Feb',function(){
    const window=setup(),hair=byId(seeded(window),'upk_seed_hair');
    expect(window.upkeepStatusV99(hair,'2026-12-26').text).toBe('Starts March');
    expect(window.upkeepStatusV99(hair,'2027-02-21').text).toBe('Starts March');
    expect(window.upkeepStatusV99(hair,'2027-02-22')).toMatchObject({kind:'soon',text:'Due soon · around Mon 1 Mar',dot:true});
    expect(window.upkeepStatusV99(hair,'2027-02-28').text).toBe('Due soon · around Mon 1 Mar');
    expect(window.upkeepStatusV99(hair,'2027-03-01').text).toBe('Ready when you are');
  });
  it('acceptance 1: on 4 January the dentist is ready on Today',function(){
    const window=setup(),state=seeded(window),rows=window.upkeepTodayRowsV99(state,'2027-01-04');
    expect(rows.find(function(row){return row.item.id==='upk_seed_dentist'}).status.text).toBe('Ready when you are');
  });
});

describe('v99 upkeep lists',function(){
  it('shows soon, ready and bookings within 7 days on Today, soonest first, at most 3',function(){
    const window=setup(),state={upkeep:{items:[
      item({id:'a',name:'Booked far',nextBooked:'2027-01-03'}),
      item({id:'b',name:'Booked near',nextBooked:'2027-01-02'}),
      item({id:'c',name:'Booked past',nextBooked:'2026-12-20'}),
      item({id:'d',name:'Ready',lastDone:'2026-11-01'}),
      item({id:'e',name:'Soon',lastDone:'2026-12-12'}),
      item({id:'f',name:'Next',lastDone:'2026-12-25'}),
      item({id:'g',name:'Archived ready',lastDone:'2026-11-01',archived:true})
    ],log:[]}};
    expect(window.upkeepItemsV99(state).map(function(row){return row.id})).toEqual(['a','b','c','d','e','f']);
    expect(window.upkeepTodayRowsV99(state,'2026-12-26').map(function(row){return row.item.id})).toEqual(['d','c','b']);
    state.upkeep.items.splice(2,2);
    expect(window.upkeepTodayRowsV99(state,'2026-12-26').map(function(row){return row.item.id})).toEqual(['b','e']);
    expect(window.upkeepTodayRowsV99({},'2026-12-26')).toEqual([]);
  });
  it('picks the next item and lists names dated before the next payday',function(){
    const window=setup(),state=seeded(window);
    // The dentist is 'Starts January' 8 days before its startFrom date, then Due soon on Today from 7 days before.
    expect(window.upkeepTodayRowsV99(state,'2026-12-27').map(function(row){return row.item.id})).toEqual(['upk_seed_laser']);
    expect(window.upkeepStatusV99(byId(state,'upk_seed_dentist'),'2026-12-27').text).toBe('Starts January');
    expect(window.upkeepTodayRowsV99(state,'2026-12-28').map(function(row){return row.item.id})).toEqual(['upk_seed_laser','upk_seed_dentist']);
    expect(window.upkeepStatusV99(byId(state,'upk_seed_dentist'),'2026-12-28').text).toBe('Due soon · around Mon 4 Jan');
    expect(window.upkeepNextUpV99(state,'2026-12-26').id).toBe('upk_seed_laser');
    byId(state,'upk_seed_laser').course.done=6;
    expect(window.upkeepNextUpV99(state,'2026-12-26').id).toBe('upk_seed_dentist');
    expect(window.upkeepBeforePaydayV99(state,'2026-12-26','2027-01-23')).toEqual(['Dentist and hygienist']);
    expect(window.upkeepBeforePaydayV99(state,'2026-12-26','2027-01-24')).toEqual(['Dentist and hygienist','Brows']);
    expect(window.upkeepNextUpV99({upkeep:{items:[item()],log:[]}},'2026-12-26')).toBeNull();
  });
});

describe('v99 upkeep validation',function(){
  it('accepts the seeded state and rejects malformed upkeep data',function(){
    const window=setup(),base=seeded(window).upkeep;
    expect(window.validateLifeHubState(strictState(clone(base)),STRICT)).toMatchObject({ok:true});
    expect(window.validateLifeHubState(Object.assign(strictState(clone(base)),{upkeep:undefined}),STRICT).ok).toBe(true);
    function reject(mutate,field,rule){const upkeep=clone(base);mutate(upkeep);const result=window.validateLifeHubState(strictState(upkeep),STRICT);expect(result.ok).toBe(false);if(field)expect(result.issue).toMatchObject({domain:'upkeep',field:field,ruleCode:rule});return result}
    reject(function(u){u.items[0].every=0},'state.upkeep.items.{index}.every','invalid-number');
    reject(function(u){u.items[0].every=25},'state.upkeep.items.{index}.every','invalid-number');
    reject(function(u){u.items[0].every=1.5});
    reject(function(u){u.items[0].unit='days'},'state.upkeep.items.{index}.unit','unsupported-value');
    reject(function(u){u.items[0].lastDone='2027-02-30'},'state.upkeep.items.{index}.lastDone','invalid-date');
    reject(function(u){u.log[0].itemId='upk_gone'},'state.upkeep.log.{index}.itemId','invalid-reference');
    reject(function(u){u.items[1].id='upk_seed_brows'},'state.upkeep.items.{index}.id','duplicate-value');
    reject(function(u){u.__upkeepV1=false},'state.upkeep.__upkeepV1','unsupported-value');
    reject(function(u){u.items[0].colour='#fff'},'state.upkeep.items.{index}','invalid-shape');
    reject(function(u){u.items[0].name='x'.repeat(41)},'state.upkeep.items.{index}.name','limit-exceeded');
    reject(function(u){u.items[0].preferredDay='saturday'});
    reject(function(u){u.items[1].course={total:0,done:0}});
    reject(function(u){u.items[0].note='<script>alert(1)</script>'});
    reject(function(u){u.extra=true},'state.upkeep','invalid-shape');
    reject(function(u){u.log.push(clone(u.log[0]))},'state.upkeep.log.{index}.id','duplicate-value');
  });
});
