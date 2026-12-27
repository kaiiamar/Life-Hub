import fs from 'node:fs';
import path from 'node:path';
import {JSDOM} from 'jsdom';
import {describe,expect,it} from 'vitest';
const ROOT=path.resolve(import.meta.dirname,'..');
const NAV=fs.readFileSync(path.join(ROOT,'js/navigation.js'),'utf8');
const CSS=fs.readFileSync(path.join(ROOT,'style-new.css'),'utf8');
// A JSDOM window with a theme-color meta, a mocked prefers-color-scheme and js/navigation.js evaluated in it.
function openApp({pref=null,systemDark=false,hour=12}={}){
  const dom=new JSDOM('<!doctype html><html><head><meta name="theme-color" content="#F8F4F0"></head><body><span id="theme-toggle-icon"></span></body></html>',{runScripts:'outside-only',url:'http://127.0.0.1/'});
  const window=dom.window,listeners=[],mq={matches:systemDark,media:'(prefers-color-scheme: dark)',addEventListener:function(type,fn){if(type==='change')listeners.push(fn)},removeEventListener:function(){}};
  const RealDate=window.Date,fixed=new RealDate(2027,0,21,hour,0,0).getTime();
  window.Date=class extends RealDate{constructor(...a){super(...(a.length?a:[fixed]))}static now(){return fixed}};
  window.matchMedia=function(query){return query==='(prefers-color-scheme: dark)'?mq:{matches:false,addEventListener:function(){}}};
  if(pref)window.localStorage.setItem('lh_theme',pref);
  window.localDateKey=function(){return '2027-01-21'};window.habitWeekStart=function(d){return d};
  window.eval(NAV);
  return {window,document:window.document,setSystem:function(dark){mq.matches=dark;listeners.forEach(function(fn){fn({matches:dark,media:mq.media})})},listeners};
}
function state(app){return {body:app.document.body.classList.contains('night-mode'),html:app.document.documentElement.classList.contains('night-mode'),themeColor:app.document.querySelector('meta[name="theme-color"]').getAttribute('content'),scheme:app.document.documentElement.style.colorScheme}}
function block(selector,from){const start=CSS.indexOf(selector+'{',from?CSS.indexOf(from):0);expect(start).toBeGreaterThan(-1);return CSS.slice(start+selector.length+1,CSS.indexOf('}',start))}
function tokens(body){const out={};body.replace(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi,function(_,name,value){out[name]=value.trim();return ''});return out}
function rgb(hex){const h=hex.replace('#','');return [0,2,4].map(function(i){return parseInt(h.slice(i,i+2),16)})}
function lum(hex){return rgb(hex).map(function(v){v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)}).reduce(function(sum,v,i){return sum+v*[0.2126,0.7152,0.0722][i]},0)}
function contrast(a,b){const x=lum(a),y=lum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)}
describe('v99 theme: Light, Dark and Automatic',function(){
  it('Dark sets night-mode on body and html and a dark theme-color',function(){
    expect(state(openApp({pref:'dark',systemDark:false}))).toEqual({body:true,html:true,themeColor:'#1E1819',scheme:'dark'});
  });
  it('Light wins over a dark system and keeps the light theme-color',function(){
    const app=openApp({pref:'light',systemDark:true});
    expect(state(app)).toEqual({body:false,html:false,themeColor:'#F8F4F0',scheme:'light'});
    app.setSystem(false);app.setSystem(true);
    expect(state(app).body).toBe(false);
  });
  it('Automatic follows the system and re-applies when it changes',function(){
    const app=openApp({systemDark:true});
    expect(state(app)).toEqual({body:true,html:true,themeColor:'#1E1819',scheme:'dark'});
    expect(app.listeners.length).toBe(1);
    app.setSystem(false);
    expect(state(app)).toEqual({body:false,html:false,themeColor:'#F8F4F0',scheme:'light'});
    app.setSystem(true);
    expect(state(app).html).toBe(true);
  });
  it('Automatic ignores the clock: 21:00 with a light system stays light',function(){
    expect(state(openApp({systemDark:false,hour:21}))).toEqual({body:false,html:false,themeColor:'#F8F4F0',scheme:'light'});
    expect(state(openApp({systemDark:false,hour:2})).body).toBe(false);
  });
});
describe('v99 Mocha dark palette',function(){
  const dark=tokens(block('html.night-mode,body.night-mode'));
  it('defines every --mm-* colour token in the dark block and keeps the cover white',function(){
    const root=tokens(block(':root','/* v90 — Mocha editorial'));
    ['--mm-page','--mm-card','--mm-deep','--mm-future','--mm-field','--mm-accent','--mm-accent-hover','--mm-ink','--mm-ink2','--mm-line','--mm-hair','--mm-track','--mm-nav','--mm-nav-label','--mm-rose','--mm-rose-ink','--mm-rose-soft','--mm-shadow'].forEach(function(name){expect(dark[name],name).toBeTruthy()});
    expect(root['--mm-white']).toBe('#FFFDF9');
    expect(root['--mm-field']).toBe('var(--mm-white)');
    expect(dark['--mm-white']).toBe('#FFFDF9');
    expect(block('html.night-mode,body.night-mode')).toContain('color-scheme:dark');
    expect(CSS).not.toContain('No Mocha dark palette');
  });
  it('meets WCAG AA (4.5:1) for text on the dark surfaces',function(){
    const pairs=[];
    ['--mm-ink','--mm-ink2','--mm-line'].forEach(function(fg){['--mm-page','--mm-card','--mm-deep'].forEach(function(bg){pairs.push([dark[fg],dark[bg],fg+' on '+bg])})});
    pairs.push([dark['--mm-rose-ink'],dark['--mm-rose'],'rose-ink on rose'],[dark['--mm-ink'],dark['--mm-rose'],'ink on rose'],[dark['--mm-page'],dark['--mm-accent'],'page on accent'],[dark['--mm-page'],dark['--mm-rose-soft'],'page on rose-soft'],['#7CC495',dark['--mm-card'],'weight down on card'],['#F08A80',dark['--mm-card'],'weight up on card'],[dark['--mm-nav-label'],dark['--mm-nav'],'nav-label on nav']);
    pairs.forEach(function([fg,bg,label]){expect(contrast(fg,bg),label).toBeGreaterThanOrEqual(4.5)});
    expect(CSS).toContain('body.night-mode .v95-trend-down{color:#7CC495}');
    expect(CSS).toContain('body.night-mode .v95-trend-up{color:#F08A80}');
  });
});
