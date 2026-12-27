import fs from 'node:fs';
import path from 'node:path';
import {JSDOM} from 'jsdom';
import {describe,expect,it} from 'vitest';
import {createHarness,ROOT,source} from './harness.js';
const GUILT=/\b(missed|overdue|late|behind)\b/i;
const DAYS_SINCE=/days since/i;
function financeState(){return {debts:[],savingsGoals:[],debtPayments:[],debtCharges:[],savingsDeposits:[],savingsWithdrawals:[],income:[],expenses:[],metrics:{weight:[]},goals:[],reminders:[],paydayCheckIns:{},study:{version:2,sessions:{}},yearReset:{},paydayPlan:[]}}
function setup(today,options){
  const h=createHarness(Object.assign({today:today},options||{})),{window}=h;
  Object.assign(h.state,financeState());
  window.fmtMoney=function(value){return '£'+Number(value).toFixed(2)};window.nav=function(){};
  const dom=new JSDOM(source('index.html')).window.document;
  window.document.body.innerHTML='<div class="app">'+dom.getElementById('main-content').outerHTML+'</div><div id="modal" style="display:none"><div id="modal-content"></div></div>';
  window.eval(source('js/modals.js'));
  window.eval(source('js/upkeep.js'));
  window.eval(source('js/life-hub-v75.js'));window.migrateLifeHubV76();
  window.fixedWorkoutOccurrence=function(){return null};window.effectiveWinterArcOccurrence=function(){return null};
  window.runUpkeepSeedV99(window.STATE);
  return h;
}
function item(window,id){return window.STATE.upkeep.items.find(function(row){return row.id===id})}
function today(window){window.renderDashboardV75();return window.document.querySelector('#v75-dashboard .v99-upkeep-card')}
function rows(card){return Array.from(card.querySelectorAll('.v99-upk-row'))}
function rowText(row){return row.querySelector('.v99-upk-text').textContent}
function buttons(row){return Array.from(row.querySelectorAll('.v99-upk-actions button')).map(function(button){return button.textContent})}
function upkeepPage(window){window.switchMoreTab('upkeep');return window.document.getElementById('v99-upkeep')}
function modalText(window){return window.document.getElementById('modal-content').textContent}
function clickSave(window){Array.from(window.document.querySelectorAll('#modal-content button')).find(function(button){return button.textContent==='Save'}).click()}
describe('v99 Upkeep card on Today',function(){
  it('shows Dentist and hygienist as Ready when you are with Done and Booked on 4 Jan 2027, under the Now card',function(){
    const {window}=setup('2027-01-04'),card=today(window),list=rows(card);
    expect(card.closest('.cg-dashboard-upkeep').previousElementSibling.classList.contains('cg-dashboard-now')).toBe(true);
    expect(list.map(rowText)).toEqual(['Laser hair removal · Ready when you are','Dentist and hygienist · Ready when you are']);
    expect(buttons(list[1])).toEqual(['Done','Booked']);
    expect(list[1].querySelector('.v99-upk-dot').getAttribute('aria-hidden')).toBe('true');
    expect(list[1].querySelector('.v99-upk-icon').getAttribute('aria-hidden')).toBe('true');
    expect(list[0].querySelector('.v99-upk-session').textContent).toBe('Session 0 of 6');
    expect(card.querySelector('h2 button.v99-upk-title').textContent).toBe('Upkeep');
  });
  it('shows at most 3 rows when 4 items qualify',function(){
    const {window}=setup('2027-01-20');
    item(window,'upk_seed_hair').nextBooked='2027-01-22';
    const list=rows(today(window));
    expect(window.upkeepItemsV99(window.STATE).filter(function(row){const kind=window.upkeepStatusV99(row,'2027-01-20').kind;return kind==='ready'||kind==='soon'||kind==='booked'})).toHaveLength(4);
    expect(list).toHaveLength(3);
    expect(list.map(rowText)).toEqual(['Laser hair removal · Ready when you are','Dentist and hygienist · Ready when you are','Natural hair stylist · Booked · Fri 22 Jan']);
  });
  it('shows one quiet Next up line when nothing qualifies, and never disappears',function(){
    const {window}=setup('2026-12-26');
    expect(window.markUpkeepDoneV99(window.STATE,'upk_seed_laser','2026-12-26','')).toBe(true);
    expect(window.bookUpkeepV99(window.STATE,'upk_seed_dentist','2027-02-10')).toBe(true);
    const card=today(window);
    expect(rows(card)).toHaveLength(0);
    expect(card.querySelector('.v99-upk-nextup').textContent).toBe('Next up: Brows · around 23 Jan');
    window.STATE.upkeep.items.forEach(function(row){row.archived=true});
    expect(today(window).querySelector('.v99-upk-nextup').textContent).toBe('No upkeep dates yet');
  });
  it('gives walk-in Brows a Done button and no Booked button',function(){
    const {window}=setup('2027-01-20'),brows=rows(today(window)).find(function(row){return row.getAttribute('data-v99-upkeep')==='upk_seed_brows'});
    expect(rowText(brows)).toBe('Brows · Due soon · around Sat 23 Jan');
    expect(buttons(brows)).toEqual(['Done']);
  });
});
describe('v99 Upkeep line on the payday check-in',function(){
  it('lists only items dated before the following payday, and hides the line when there are none',function(){
    const {window}=setup('2027-01-28');
    window.renderDashboardV75();
    const now=window.document.querySelector('#v75-dashboard .v75-now');
    expect(now.textContent).toContain('Payday check-in');
    expect(now.querySelector('.v99-upk-payday').textContent).toBe('Upkeep before next payday: Laser hair removal, Dentist and hygienist, Brows');
    expect(now.textContent).not.toContain('Natural hair stylist');
    ['upk_seed_laser','upk_seed_dentist','upk_seed_brows'].forEach(function(id){item(window,id).nextBooked='2027-02-26'});
    window.renderDashboardV75();
    const later=window.document.querySelector('#v75-dashboard .v75-now');
    expect(later.textContent).toContain('Payday check-in');
    expect(later.querySelector('.v99-upk-payday')).toBeNull();
  });
  it('shows a start-date item on Today and the payday line from 7 days before its start date',function(){
    const {window}=setup('2027-01-28'),hair=item(window,'upk_seed_hair');
    ['upk_seed_laser','upk_seed_dentist','upk_seed_brows'].forEach(function(id){item(window,id).nextBooked='2027-02-26'});
    hair.startFrom='2027-02-05';
    expect(rows(today(window)).map(rowText)).toEqual([]);
    expect(window.upkeepStatusV99(hair,'2027-01-28').text).toBe('Starts February');
    hair.startFrom='2027-02-04';
    const card=today(window),list=rows(card);
    expect(list.map(rowText)).toEqual(['Natural hair stylist · Due soon · around Thu 4 Feb']);
    expect(list[0].querySelector('.v99-upk-dot')).not.toBeNull();
    expect(window.document.querySelector('#v75-dashboard .v75-now .v99-upk-payday').textContent).toBe('Upkeep before next payday: Natural hair stylist');
  });
});
describe('v99 More → Upkeep page',function(){
  it('lists all four items by date with Last: 23 Dec on Brows and Starts March on the hair stylist',function(){
    const {window}=setup('2026-12-26'),page=upkeepPage(window),list=rows(page);
    expect(window.document.getElementById('more-upkeep').hidden).toBe(false);
    expect(window.document.getElementById('more-tab-upkeep').getAttribute('aria-pressed')).toBe('true');
    expect(window.document.getElementById('more-plan').hidden).toBe(true);
    expect(page.textContent).toContain('Things that come round every few weeks or months.');
    expect(list.map(function(row){return row.getAttribute('data-v99-upkeep')})).toEqual(['upk_seed_laser','upk_seed_dentist','upk_seed_brows','upk_seed_hair']);
    const brows=list[2],hair=list[3];
    expect(brows.querySelector('.v99-upk-last').textContent).toBe('Last: 23 Dec');
    expect(rowText(brows)).toBe('Brows · Next around 23 Jan');
    expect(rowText(hair)).toBe('Natural hair stylist · Starts March');
    expect(buttons(brows)).toEqual(['Done']);expect(buttons(hair)).toEqual(['Done','Booked']);
    expect(page.querySelector('.v99-upk-archived')).toBeNull();
  });
  it('saves the Done sheet through the bound buttons, appends one log entry and re-renders',function(){
    const h=setup('2026-12-26'),{window}=h,page=upkeepPage(window);
    page.querySelector('[data-v99-upkeep="upk_seed_brows"] .v99-upk-actions button').click();
    expect(window.document.getElementById('modal').style.display).toBe('flex');
    expect(window.document.querySelector('#modal-content h2').textContent).toBe('Done: Brows');
    expect(window.document.getElementById('v99-upk-done-date').value).toBe('2026-12-26');
    window.document.getElementById('v99-upk-done-note').value='  Saturday walk-in ';
    clickSave(window);
    expect(window.STATE.upkeep.log).toHaveLength(2);
    expect(window.STATE.upkeep.log[1]).toMatchObject({itemId:'upk_seed_brows',date:'2026-12-26',note:'Saturday walk-in'});
    expect(item(window,'upk_seed_brows').lastDone).toBe('2026-12-26');
    expect(window.document.getElementById('modal').style.display).toBe('none');
    expect(window.document.querySelector('#v99-upkeep [data-v99-upkeep="upk_seed_brows"] .v99-upk-last').textContent).toBe('Last: 26 Dec');
    expect(h.emitted.at(-1)).toEqual({action:'upkeep',domains:['upkeep'],source:'v99',rendered:true});
  });
  it('books through the Booked sheet and edits every field through the edit sheet',function(){
    const {window}=setup('2026-12-26'),page=upkeepPage(window);
    window.openUpkeepBookV99('upk_seed_laser');
    window.document.getElementById('v99-upk-book-date').value='2027-01-08';clickSave(window);
    expect(item(window,'upk_seed_laser').nextBooked).toBe('2027-01-08');
    expect(rowText(window.document.querySelector('#v99-upkeep [data-v99-upkeep="upk_seed_laser"]'))).toBe('Laser hair removal · Booked · Fri 8 Jan');
    window.document.querySelector('#v99-upkeep [data-v99-upkeep="upk_seed_laser"] .v99-upk-row-main').click();
    expect(window.document.querySelector('#modal-content h2').textContent).toBe('Edit: Laser hair removal');
    window.document.getElementById('v99-upk-every').value='5';window.document.getElementById('v99-upk-course-total').value='8';window.document.getElementById('v99-upk-day').value='fri';
    clickSave(window);
    expect(item(window,'upk_seed_laser')).toMatchObject({every:5,unit:'weeks',preferredDay:'fri',bookable:true,course:{total:8,done:0},nextBooked:'2027-01-08'});
    expect(page.querySelector('[data-v99-upkeep="upk_seed_laser"] .v99-upk-session').textContent).toBe('Session 0 of 8');
  });
  it('adds a new item with the defaults and keeps bad input out of STATE',function(){
    const {window}=setup('2026-12-26');upkeepPage(window);
    window.openUpkeepAddV99();
    expect(window.document.querySelector('#modal-content h2').textContent).toBe('Add upkeep');
    expect(window.document.getElementById('v99-upk-every').value).toBe('4');
    expect(window.document.getElementById('v99-upk-bookable').checked).toBe(false);
    expect(window.document.getElementById('v99-upk-course').checked).toBe(false);
    const before=JSON.stringify(window.STATE.upkeep);
    clickSave(window);
    expect(window.document.querySelector('#v99-upk-sheet-error .v75-error').textContent).toBe('Enter a name up to 40 characters.');
    expect(JSON.stringify(window.STATE.upkeep)).toBe(before);
    window.document.getElementById('v99-upk-name').value='Nails';window.document.getElementById('v99-upk-start').value='2027-01-09';
    clickSave(window);
    const added=window.STATE.upkeep.items[4];
    expect(added).toMatchObject({name:'Nails',every:4,unit:'weeks',preferredDay:null,bookable:false,startFrom:'2027-01-09',lastDone:null,nextBooked:null,course:null,note:'',archived:false});
    expect(added.id).toMatch(/^upk_[a-z0-9]+$/);
    expect(rows(window.document.getElementById('v99-upkeep'))).toHaveLength(5);
  });
  it('archives an item and keeps its log; Restore brings it back',function(){
    const {window}=setup('2026-12-26'),page=upkeepPage(window);
    window.openUpkeepEditV99('upk_seed_brows');
    expect(modalText(window)).toContain('23 Dec 2026');
    Array.from(window.document.querySelectorAll('#modal-content button')).find(function(button){return button.textContent==='Archive'}).click();
    expect(item(window,'upk_seed_brows').archived).toBe(true);
    expect(window.STATE.upkeep.log).toHaveLength(1);
    expect(page.querySelector('.v99-upk-page-rows [data-v99-upkeep="upk_seed_brows"]')).toBeNull();
    const archived=page.querySelector('details.v99-upk-archived');
    expect(archived.open).toBe(false);
    expect(archived.querySelector('summary').textContent).toBe('Archived (1)');
    window.renderDashboardV75();
    expect(window.document.querySelector('#v75-dashboard .v99-upkeep-card').textContent).not.toContain('Brows');
    archived.querySelector('button').click();
    expect(item(window,'upk_seed_brows').archived).toBe(false);
    expect(page.querySelector('.v99-upk-page-rows [data-v99-upkeep="upk_seed_brows"]')).not.toBeNull();
    expect(page.querySelector('details.v99-upk-archived')).toBeNull();
  });
  it('removes a log entry from the edit sheet and recalculates Last done',function(){
    const {window}=setup('2027-01-23');upkeepPage(window);
    window.markUpkeepDoneV99(window.STATE,'upk_seed_brows','2027-01-23','');
    window.openUpkeepEditV99('upk_seed_brows');
    const dates=Array.from(window.document.querySelectorAll('.v99-upk-log .v99-upk-log-date')).map(function(el){return el.textContent});
    expect(dates).toEqual(['23 Jan 2027','23 Dec 2026']);
    window.document.querySelector('.v99-upk-log button').click();
    expect(window.STATE.upkeep.log.map(function(row){return row.id})).toEqual(['upl_seed_brows_20261223']);
    expect(item(window,'upk_seed_brows').lastDone).toBe('2026-12-23');
    expect(window.document.querySelectorAll('.v99-upk-log li')).toHaveLength(1);
  });
  it('shows the calm save message in the sheet and keeps the previous details when saving fails',function(){
    const {window}=setup('2026-12-26',{saveResult:false});upkeepPage(window);
    window.openUpkeepDoneV99('upk_seed_brows');clickSave(window);
    expect(window.document.querySelector('#v99-upk-sheet-error .v75-error').textContent).toBe('Upkeep could not be saved. Your previous details are unchanged.');
    expect(window.document.querySelector('#v99-upk-sheet-error .v75-error').getAttribute('role')).toBe('alert');
    expect(window.STATE.upkeep.log).toHaveLength(1);
    expect(window.document.getElementById('modal').style.display).toBe('flex');
  });
  it('routes upkeep to More and opens the tab from the card title',function(){
    const {window}=setup('2026-12-26');let routed=null;
    window.nav=function(route){routed=route};
    window.openMoreTab('upkeep');
    expect(routed).toBe('upkeep');
  });
});
describe('v99 Upkeep zero-guilt rules',function(){
  it('uses no guilt words in any status, the Today card, the page or the sheets',function(){
    const {window}=setup('2027-01-04'),texts=[];
    const base={id:'upk_t',name:'T',every:4,unit:'weeks',bookable:true,startFrom:null,lastDone:null,nextBooked:null,course:null,note:'',archived:false};
    const kinds={};
    [{nextBooked:'2027-01-08'},{course:{total:2,done:2},lastDone:'2026-12-01'},{},{startFrom:'2027-03-01'},{lastDone:'2026-11-01'},{lastDone:'2026-12-20'},{lastDone:'2027-01-01'}].forEach(function(extra){const status=window.upkeepStatusV99(Object.assign({},base,extra),'2027-01-04');kinds[status.kind]=true;texts.push(status.text,status.session)});
    expect(Object.keys(kinds).sort()).toEqual(['booked','course-done','next','not-started','ready','soon','starts']);
    texts.push(today(window).textContent,upkeepPage(window).textContent);
    window.openUpkeepDoneV99('upk_seed_laser');texts.push(modalText(window));
    window.openUpkeepBookV99('upk_seed_laser');texts.push(modalText(window));
    window.openUpkeepEditV99('upk_seed_brows');texts.push(modalText(window));
    window.openUpkeepAddV99();texts.push(modalText(window));
    item(window,'upk_seed_hair').archived=true;window.renderUpkeepPageV99();texts.push(window.document.getElementById('v99-upkeep').textContent);
    texts.push(source('js/upkeep.js').match(/'[^']*'/g).join(' '));
    texts.forEach(function(text){expect(text).not.toMatch(GUILT);expect(text).not.toMatch(DAYS_SINCE)});
  });
  it('keeps red and the danger colour out of every v99-upk CSS rule',function(){
    const css=fs.readFileSync(path.join(ROOT,'style-new.css'),'utf8'),rules=[];
    css.replace(/([^{}]+)\{([^{}]*)\}/g,function(all,selector){if(selector.indexOf('v99-upk')!==-1)rules.push(all);return all});
    expect(rules.length).toBeGreaterThan(10);
    rules.forEach(function(rule){expect(rule).not.toContain('#B3261E');expect(rule).not.toContain('--danger');expect(rule.toLowerCase()).not.toContain('red')});
    expect(rules.join('')).toContain('.v99-upk-dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--mm-rose-soft)');
  });
  it('adds no reminders and no notifications',function(){
    const {window}=setup('2026-12-26');
    expect(window.LIFE_HUB_V75_REMINDER_DEFAULTS.map(function(row){return row.id})).toEqual(['today-v2','skincare-am','skincare-pm','week-reset','monthly-reset']);
    const upkeep=source('js/upkeep.js');
    ['REMINDER_DEFAULTS','Notification','showNotification'].forEach(function(word){expect(upkeep).not.toContain(word)});
  });
});
