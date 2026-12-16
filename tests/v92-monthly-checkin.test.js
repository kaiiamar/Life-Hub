import {describe,expect,it} from 'vitest';
import {createHarness,source} from './harness.js';
function installV75(today,extra){
  const base=createHarness({today:today}).state;
  Object.assign(base,{goals:[],income:[],expenses:[],savingsGoals:[],savingsDeposits:[],savingsWithdrawals:[],debtPayments:[],workouts:[],metrics:{weight:[]},reviews:{monthly:{},quarterly:{}}},extra||{});
  const h=createHarness({today:today,state:base});
  h.window.nav=function(){};
  h.window.fmtMoney=function(n){return '£'+Number(n||0)};
  h.window.eval(source('js/life-hub-v75.js'));
  return h;
}
function render(window){window.document.body.insertAdjacentHTML('beforeend','<div id="v75-reset"></div>');window.renderResetV75();return window.document.getElementById('v75-reset')}
// Copied from /tmp/lh-2027-backend/test/mcp.test.js fixtureDomains() so the app and the connector agree.
const R3='daily-basics-recurring-2026__R3__';
function backendFixture(){
  return {
    savingsGoals:[
      {id:'saving-holiday',name:'Holiday',currentPence:5000,targetPence:90000,note:'private note'},
      {id:'saving-house',name:'House Deposit',current:1,currentPence:210000,target:2,targetPence:750000,deadline:'2027-12-31',note:'secret',icon:'🏠'}
    ],
    savingsDeposits:[
      {id:'d1',goalId:'saving-house',date:'2027-01-02',amount:999,amountPence:50000,note:'bonus'},
      {id:'d2',goalId:'saving-house',date:'2027-01-27',amountPence:10000,note:'payday'},
      {id:'d3',goalId:'saving-holiday',date:'2027-01-05',amountPence:70000}
    ],
    savingsWithdrawals:[{id:'w1',goalId:'saving-house',date:'2027-01-10',amountPence:2000,note:'oops'}],
    income:[
      {id:'i1',name:'Salary',amount:2500,note:'main job'},
      {id:'i2',name:'Etsy',amount:120,stream:'side',date:'2027-01-15',note:'shop'},
      {id:'i3',name:'Etsy',amountPence:8000,stream:'side',createdAt:'2027-01-20T10:00:00Z'},
      {id:'i4',name:'Old side',amount:999,stream:'side',date:'2026-12-20'}
    ],
    expenses:[{id:'e1',name:'Rent',amount:900},{id:'e2',name:'Supplies',amount:30,stream:'side',date:'2027-01-16'}],
    metrics:{weight:[{date:'2027-01-27',value:60}]},
    workouts:[{id:'wk1',date:'2026-11-10',type:'Gym',name:'Gym',note:'legs'}],
    trainingSessions:{
      s1:{id:'s1',occurrenceId:'s1',date:'2026-11-10',status:'completed',qualifies:true,label:'Lower A',notes:'felt tired',exercises:[]},
      s2:{id:'s2',date:'2026-11-11',status:'in-progress',qualifies:true,label:'Upper B'}
    },
    movementOverrides:{
      '2027-01-18':{version:1,moves:{},alternatives:{},completions:{
        [R3+'2027-01-23__LOWER-B']:{occurrenceId:R3+'2027-01-23__LOWER-B',date:'2027-01-23'},
        [R3+'2027-01-24__EXTRA-LONG-WALK']:{occurrenceId:R3+'2027-01-24__EXTRA-LONG-WALK',date:'2027-01-24'}
      }},
      '2027-01-25':{version:1,moves:{},
        alternatives:{'2027-01-27':{id:'movement-alt__2027-01-27',type:'Hike',durationMin:120,note:'with friends',replacedOccurrenceId:R3+'2027-01-27__LOWER-A',resolution:'replace'}},
        completions:{[R3+'2027-01-25__UPPER-A']:{occurrenceId:R3+'2027-01-25__UPPER-A',date:'2027-01-25'}}}
    },
    dailyCheckIns:{'2027-01-26':{plannedWorkoutCompleted:true,mood:3},'2027-01-27':{steps:9000,weight:61},'2027-01-28':{steps:8000}},
    debtPayments:[{id:'p1',debtId:'debt1',date:'2027-01-28',amountPence:5000,note:'secret'}],
    reviews:{monthly:{
      '2027-01':{version:2,month:'2027-01',worked:'A'.repeat(300),blocked:'stuck\nline',change:'focus',matters:'help',mood:4,weight:60},
      '2026-12':{version:2,month:'2026-12',worked:'December win',blocked:'',change:'rest',matters:'calls'}
    },quarterly:{}}
  };
}

describe('v92 monthly check-in numbers',function(){
  it('uses calendar months, including February in a leap year',function(){
    const {window}=installV75('2028-03-10',{
      savingsGoals:[{id:'house',name:'House deposit',currentPence:30000,targetPence:100000}],
      savingsDeposits:[{id:'a',goalId:'house',date:'2027-01-31',amountPence:10000},{id:'b',goalId:'house',date:'2027-02-01',amountPence:20000}]
    });
    const jan=window.monthlyCheckinModelV92('2027-01'),feb=window.monthlyCheckinModelV92('2027-02'),leap=window.monthlyCheckinModelV92('2028-02');
    expect([jan.from,jan.to]).toEqual(['2027-01-01','2027-01-31']);
    expect([feb.from,feb.to]).toEqual(['2027-02-01','2027-02-28']);
    expect([leap.from,leap.to]).toEqual(['2028-02-01','2028-02-29']);
    expect([jan.depositAddedPence,jan.depositTotalPence]).toEqual([10000,10000]);
    expect([feb.depositAddedPence,feb.depositTotalPence]).toEqual([20000,30000]);
    expect(leap.basics.days).toBe(29);
  });
  it('counts only side income, with the year so far starting on 1 January',function(){
    const {window}=installV75('2027-02-20',{
      income:[
        {id:'s1',name:'Shop',amountPence:5000,stream:'side',date:'2027-02-10'},
        {id:'u1',name:'Untagged',amountPence:9999,date:'2027-02-11'},
        {id:'m1',name:'Salary',amountPence:7777,stream:'main',date:'2027-02-12'},
        {id:'old',name:'Old side',amountPence:1000,stream:'side',date:'2026-12-20'},
        {id:'c1',name:'Shop',amountPence:2000,stream:'side',createdAt:'2027-01-05T09:00:00Z'},
        {id:'nodate',name:'Undated',amountPence:3000,stream:'side'}
      ],
      expenses:[{id:'x1',name:'Postage',amountPence:500,stream:'side',date:'2027-02-15'},{id:'x2',name:'Rent',amountPence:90000,date:'2027-02-01'}]
    });
    const feb=window.monthlyCheckinModelV92('2027-02');
    expect(feb.sideIncomeProfitPence).toBe(4500);
    expect(feb.sideIncomeProfitYearPence).toBe(6500);
    expect(window.monthlyCheckinModelV92('2026-12').sideIncomeProfitPence).toBe(1000);
    window.STATE.expenses.push({id:'x3',name:'Cost',amountPence:700,stream:'side',date:'2027-02-16'});
    window.STATE.income=[];
    const text=render(window).textContent;
    expect(text).toContain('Side income profit: −£12 this month · −£12 in 2027 so far');
  });
  it('matches the connector on the backend fixture',function(){
    const {window}=installV75('2027-01-28',backendFixture());
    const jan=window.monthlyCheckinModelV92('2027-01');
    expect(jan).toMatchObject({month:'2027-01',sideIncomeProfitPence:17000,sideIncomeProfitYearPence:17000,depositAddedPence:60000,depositTotalPence:210000,debtPaidPence:5000,strengthSessions:3});
    expect(jan.basics).toMatchObject({steps:2,days:28});
    expect(window.monthlyCheckinModelV92('2026-12')).toMatchObject({sideIncomeProfitPence:99900,sideIncomeProfitYearPence:99900,depositAddedPence:0,depositTotalPence:152000,debtPaidPence:0,strengthSessions:0});
    // Pre-R3 day: one completed qualifying session on 2026-11-10; the quick log that day is not counted twice.
    expect(window.monthlyCheckinModelV92('2026-11').strengthSessions).toBe(1);
    const text=render(window).textContent;
    expect(text).toContain('January 2027');
    expect(text).toContain('Side income profit: £170 this month · £170 in 2027 so far');
    expect(text).toContain('House deposit: £600 added this month · £2100 total');
    expect(text).toContain('Debt paid this month: £50');
    expect(text).toContain('Strength sessions this month: 3');
    expect(text).toMatch(/Daily basics: 2 days with steps · \d+ with water · \d+ with workout done/);
  });
});

describe('v92 monthly check-in screen',function(){
  it('never shows weight, study or ratings in the summary',function(){
    const {window}=installV75('2027-01-28',{metrics:{weight:[{id:'w1',date:'2027-01-10',value:61.4},{id:'w2',date:'2027-01-24',value:60.8}]},dailyCheckIns:{'2027-01-20':{steps:9000,weight:72.3}}});
    const text=render(window).textContent;
    expect(text).not.toMatch(/weight|kg|61\.4|60\.8|72\.3|weigh-in|study|rating/i);
  });
  it('shows past entries under the new labels and keeps legacy reflections',function(){
    const {window}=installV75('2027-01-28',{reviews:{monthly:{'2026-11':{version:2,month:'2026-11',worked:'Kept it simple',blocked:'Travel',change:'Pack kit',matters:'Calls'},'2026-10':{wins:'Protected weekends',ratings:{overall:7}}},quarterly:{}}});
    const host=render(window),entry=Array.from(host.querySelectorAll('details.v75-reset-archive')).find(function(node){return node.querySelector('summary').textContent==='2026-11 · Monthly check-in'});
    expect(entry.textContent).toContain('One win this month');expect(entry.textContent).toContain('Kept it simple');
    expect(entry.textContent).toContain('How Martin and I can help each other');expect(entry.textContent).toContain('Calls');
    expect(host.textContent).toContain('Check-in archive');expect(host.textContent).toContain('Protected weekends');
  });
  it('lists 12 months newest first and saves the selected earlier month',function(){
    const {window}=installV75('2027-01-28');
    let host=render(window);
    const select=host.querySelector('#v92-checkin-month');
    expect(select.getAttribute('data-lifehub-change')).toBe('selectMonthlyCheckinV92(this.value)');
    expect(select.getAttribute('aria-label')).toBe('Check-in month');
    const values=Array.from(select.options).map(function(option){return option.value});
    expect(values).toHaveLength(12);
    expect(values[0]).toBe('2027-01');expect(values[1]).toBe('2026-12');expect(values[11]).toBe('2026-02');
    expect(window.selectMonthlyCheckinV92('2026-01')).toBe(false);
    expect(window.selectMonthlyCheckinV92('2026-12')).toBe(true);
    host=window.document.getElementById('v75-reset');
    expect(host.querySelector('#v92-checkin-title').textContent).toBe('December 2026');
    expect(host.querySelector('#v92-checkin-month').value).toBe('2026-12');
    ['worked','blocked','change','matters'].forEach(function(field){host.querySelector('#v75-reset-'+field).value=field+' note'});
    expect(window.saveMonthlyReset()).toBe(true);
    expect(window.STATE.reviews.monthly['2026-12']).toMatchObject({version:2,month:'2026-12',worked:'worked note',blocked:'blocked note',change:'change note',matters:'matters note'});
    expect(window.STATE.reviews.monthly['2027-01']).toBeUndefined();
    expect(source('js/modals.js')).toContain(' selectMonthlyCheckinV92 ');
  });
  it('shows the four Martin questions and the four prompts with neutral copy',function(){
    const {window}=installV75('2027-01-28',backendFixture());
    const host=render(window);
    expect(Array.from(host.querySelectorAll('.v92-checkin-questions li')).map(function(li){return li.textContent})).toEqual(['Scoreboard: profit so far','One win and one thing that\'s stuck, each','One thing we can each do for the other','One focus each for next month']);
    expect(Array.from(host.querySelectorAll('.v75-reset-prompts label')).map(function(label){return label.firstChild.textContent})).toEqual(['One win this month','One thing that\'s stuck','Next month\'s focus','How Martin and I can help each other']);
    expect(host.textContent).toContain('WITH MARTIN');expect(host.textContent).toContain('Save check-in');
    expect(host.textContent).not.toMatch(/missed|behind|overdue|streak/i);
    expect(source('js/life-hub-v75.js')).not.toContain('Monthly Reset');
  });
});
