import {describe,expect,it} from 'vitest';
import {createHarness,source} from './harness.js';
function debt(id,name,pence,extra){return Object.assign({id:id,name:name,balance:pence/100,balancePence:pence,startingBalance:pence/100,startingBalancePence:pence,priority:'High',color:'#f43f5e',note:''},extra||{})}
function line(id,kind,refId,amountPence){return {id:id,kind:kind,refId:refId,amountPence:amountPence,recordId:null}}
function financeState(extra){return Object.assign({debts:[],savingsGoals:[],debtPayments:[],debtCharges:[],savingsDeposits:[],savingsWithdrawals:[],income:[],expenses:[],metrics:{weight:[]},goals:[],reminders:[],paydayCheckIns:{},study:{version:2,sessions:{}},yearReset:{},paydayPlan:[],workouts:[],reviews:{monthly:{},quarterly:{}}},extra||{})}
const INCOME=[{id:'i-main',name:'Salary',amount:2500,icon:'£',note:''},{id:'i-side',name:'Prints',amount:120,icon:'£',note:'',stream:'side',date:'2027-01-15'}];
const EXPENSES=[{id:'e-main',name:'Rent',amount:900,icon:'⌂',note:''},{id:'e-side',name:'Paper',amount:30,icon:'⌂',note:'',stream:'side',date:'2027-01-16'}];
function setup(today,extra,withFinance){
  const h=createHarness({today:today||'2026-12-26'});
  Object.assign(h.state,financeState(extra));
  h.window.fmtMoney=function(value){return '£'+Number(value).toFixed(2)};h.window.nav=function(){};
  if(withFinance!==false)h.window.eval(source('js/finance.js'));
  h.window.eval(source('js/life-hub-v75.js'));h.window.migrateLifeHubV76();
  h.window.fixedWorkoutOccurrence=function(){return null};h.window.effectiveWinterArcOccurrence=function(){return null};
  return h;
}
function finance(window){if(!window.document.getElementById('v75-finance'))window.document.body.insertAdjacentHTML('afterbegin','<div id="v75-finance"></div>');window.renderFinanceV75();return window.document.getElementById('v75-finance')}
function money(){return {income:JSON.parse(JSON.stringify(INCOME)),expenses:JSON.parse(JSON.stringify(EXPENSES))}}
describe('v99 debt card shows 0% paid once',function(){
  it('keeps the percentage beside the bar only',function(){
    const {window}=setup('2026-12-26',{debts:[debt('d-amex','Amex',102500)]});
    const card=finance(window).querySelector('.v76-money-card');
    expect(card.textContent.match(/0% paid/g)).toHaveLength(1);
    expect(card.querySelector('.v76-progress-copy').textContent).toBe('0% paid');
    expect(card.querySelector('.v76-money-head').textContent).not.toContain('% paid');
  });
});
describe('v99 side income stays out of the main monthly totals',function(){
  it('leaves stream side rows out of financeTotals',function(){
    const {window}=setup('2026-12-26',money());
    expect(window.financeTotals()).toMatchObject({income:2500,expenses:900,margin:1600});
  });
  it('plans a payday without availablePence from the main-only margin',function(){
    const {window}=setup('2026-12-26',Object.assign(money(),{debts:[debt('d-amex','Amex',102500)],paydayPlan:[{id:'p-jan',payday:'2027-01-28',items:[line('l1','debt','d-amex',50000),line('l2','debt','d-amex',8000)]}]}));
    // v98 counted side income here and showed £1,110.
    expect(finance(window).querySelector('.v93-payday-card').textContent).toContain('Left to plan £1,020');
  });
  it('keeps the 24 Dec payday with its own availablePence unchanged',function(){
    const extra=Object.assign(money(),{debts:[debt('d-amex','Amex',102500)],paydayPlan:[{id:'p-dec',payday:'2026-12-24',availablePence:126533,note:'Early December pay',items:[line('l1','debt','d-amex',126500)]}]});
    const text=finance(setup('2026-12-18',extra).window).querySelector('.v93-payday-card').textContent;
    expect(text).toContain('Left to plan £0.33');
    expect(finance(setup('2026-12-18',extra,false).window).querySelector('.v93-payday-card').textContent).toBe(text);
  });
  it('leaves the side income figures unchanged',function(){
    [true,false].forEach(function(withFinance){
      const {window}=setup('2026-12-26',money(),withFinance);
      const side=window.sideIncome2027V89();
      expect([side.incomePence,side.costsPence,side.profitPence]).toEqual([12000,3000,9000]);
      expect(window.monthlyCheckinModelV92('2027-01')).toMatchObject({sideIncomeProfitPence:9000,sideIncomeProfitYearPence:9000});
    });
  });
});
