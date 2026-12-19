import fs from 'node:fs';
import path from 'node:path';
import {describe,expect,it} from 'vitest';
import {createHarness,ROOT,source} from './harness.js';

function install(today){const h=createHarness({today});h.document.body.innerHTML='<div id="v79-tracker"></div>';h.window.eval(source('js/tracker.js'));return h}

describe('v79 weekly Tracker surface',function(){
  it('opens on the current Monday with a seven-day strip, today in full, and future writes disabled',function(){
    const {window,document}=install('2026-11-24');window.renderTracker();
    expect(window.trackerSelectedWeek()).toBe('2026-11-23');
    expect(document.querySelectorAll('.tracker-strip-day')).toHaveLength(7);
    expect(document.querySelectorAll('.tracker-day-card')).toHaveLength(1);
    expect(document.querySelector('.tracker-day-card.today').dataset.date).toBe('2026-11-24');
    document.querySelector('.tracker-strip-day[data-date="2026-11-26"]').click();
    expect(document.querySelector('.tracker-day-card.future').dataset.date).toBe('2026-11-26');
    expect(Array.from(document.querySelectorAll('.tracker-day-card.future input')).every(function(input){return input.disabled})).toBe(true);
    expect(document.getElementById('v79-tracker').textContent).not.toMatch(/Catch Up|streak|missed|challenge/i);
  });

  it('moves through previous and current weeks but never selects a future week',function(){
    const {window,document}=install('2026-11-24');window.renderTracker();
    document.querySelector('[data-tracker-action="week-previous"]').click();
    expect(window.trackerSelectedWeek()).toBe('2026-11-16');
    document.querySelector('[data-tracker-action="week-next"]').click();
    expect(window.trackerSelectedWeek()).toBe('2026-11-23');
    expect(document.querySelector('[data-tracker-action="week-next"]').disabled).toBe(true);
    expect(window.setTrackerWeek('2026-11-30')).toBe(false);
  });

  it('saves exact past steps, additive water, and weight through date-explicit controls',function(){
    const {window,document}=install('2026-11-24');window.renderTracker();
    document.querySelector('.tracker-strip-day[data-date="2026-11-23"]').click();
    const steps=document.querySelector('[data-tracker-field="steps"][data-date="2026-11-23"]');steps.value='9123';document.querySelector('[data-tracker-action="steps-save"][data-date="2026-11-23"]').click();
    expect(window.STATE.dailyCheckIns['2026-11-23'].steps).toBe(9123);
    document.querySelector('[data-tracker-action="water-plus"][data-date="2026-11-23"]').click();
    expect(window.waterMlForDate('2026-11-23')).toBe(500);
    const weight=document.querySelector('[data-tracker-field="weight"][data-date="2026-11-23"]');weight.value='72.4';document.querySelector('[data-tracker-action="weight-save"][data-date="2026-11-23"]').click();
    expect(window.STATE.metrics.weight.at(-1)).toMatchObject({date:'2026-11-23',value:72.4});
  });

  it('keeps an adopted concurrent winner after a weight save loses',function(){
    const {window}=install('2026-11-24'),winner=window.JSON.parse(window.JSON.stringify(window.STATE));winner.metrics={weight:[{id:'winner-weight',date:'2026-11-23',value:71.2,note:''}]};window.saveStateOrRollback=function(){window.STATE=winner;return false};
    expect(window.saveTrackerWeight('2026-11-23','72.4')).toBe(false);
    expect(window.STATE).toEqual(winner);
  });

  it('uses stacked mobile cards and bounded controls without a seven-column mobile grid',function(){
    const css=fs.readFileSync(path.join(ROOT,'style-new.css'),'utf8');
    expect(css).toContain('@media(max-width:768px){.tracker-week{grid-template-columns:minmax(0,1fr)}');
    expect(css).toContain('@media(max-width:390px)');
    expect(css).toContain('.tracker-day-card{width:100%}');
    expect(css).not.toContain('.tracker-week{grid-template-columns:repeat(7');
  });

  it('renders imported custom names as text and binds actions with listeners',function(){const {window,document}=install('2026-11-24'),id=window.createTrackerHabit('Tea & prayer',{type:'daily'},'2026-11-23');expect(id).toBeTruthy();expect(window.createTrackerHabit('<img src=x>',{type:'daily'},'2026-11-23')).toBe(false);window.renderTracker();expect(Array.from(document.querySelectorAll('#v79-tracker img')).map(function(img){return img.getAttribute('src')+'|'+img.getAttribute('alt')})).toEqual(['assets/covers/tracker-year-in-pixels.webp|']);expect(document.getElementById('v79-tracker').textContent).toContain('Tea & prayer');expect(source('js/tracker.js')).not.toMatch(/\.innerHTML\s*=|\sonclick=/i)});
});
