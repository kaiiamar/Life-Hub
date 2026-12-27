// ============================================================
// v99 UPKEEP: repeating self-care (brows, laser, dentist, hair)
// Pure model helpers and the one-time seed. Dates are local YYYY-MM-DD keys.
// ============================================================
(function(global){'use strict';
  var DAYS=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  var MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var MONTHS_LONG=['January','February','March','April','May','June','July','August','September','October','November','December'];
  var WEEKDAY_INDEX={sun:0,mon:1,tue:2,wed:3,thu:4,fri:5,sat:6};
  function pad(n){return (n<10?'0':'')+n}
  function validKey(value){
    if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<'2000-01-01'||value>'2200-12-31')return false;
    var p=value.split('-'),d=new Date(+p[0],+p[1]-1,+p[2]);
    return d.getFullYear()===+p[0]&&d.getMonth()===+p[1]-1&&d.getDate()===+p[2];
  }
  function toDate(key){var p=key.split('-');return new Date(+p[0],+p[1]-1,+p[2])}
  function toKey(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
  function addDays(key,days){var d=toDate(key);d.setDate(d.getDate()+days);return toKey(d)}
  function upkeepAddIntervalV99(key,every,unit){
    if(unit==='weeks')return addDays(key,7*every);
    var d=toDate(key),target=new Date(d.getFullYear(),d.getMonth()+every,1),last=new Date(target.getFullYear(),target.getMonth()+1,0).getDate();
    target.setDate(Math.min(d.getDate(),last));return toKey(target);
  }
  function snapToDay(key,day){
    if(!Object.prototype.hasOwnProperty.call(WEEKDAY_INDEX,day))return key;
    var d=toDate(key);return addDays(key,(WEEKDAY_INDEX[day]-d.getDay()+7)%7);
  }
  function upkeepNextDateV99(item){
    if(!item)return null;
    if(item.nextBooked)return {date:item.nextBooked,booked:true};
    var date=item.lastDone?upkeepAddIntervalV99(item.lastDone,item.every,item.unit):item.startFrom||null;
    if(!date)return null;
    if(item.preferredDay)date=snapToDay(date,item.preferredDay);
    return {date:date,booked:false};
  }
  function dayMonth(key){var d=toDate(key);return d.getDate()+' '+MONTHS[d.getMonth()]}
  function weekdayDayMonth(key){return DAYS[toDate(key).getDay()]+' '+dayMonth(key)}
  function courseDone(item){return !!(item&&item.course&&item.course.done>=item.course.total)}
  function upkeepStatusV99(item,todayKey){
    var next=upkeepNextDateV99(item),session=item&&item.course?'Session '+item.course.done+' of '+item.course.total:'';
    function out(kind,text,dot,date){return {kind:kind,text:text,dot:dot,date:date,session:session}}
    if(next&&next.booked)return out('booked','Booked · '+weekdayDayMonth(next.date),false,next.date);
    if(courseDone(item))return out('course-done','Course done',false,null);
    if(!next)return out('not-started','Not started',false,null);
    // A never-done item shows 'Starts <Month>' until 7 days before its start date, then Due soon like any other.
    if(item.startFrom&&item.startFrom>addDays(todayKey,7)&&item.lastDone===null)return out('starts','Starts '+MONTHS_LONG[toDate(next.date).getMonth()],false,next.date);
    if(next.date<=todayKey)return out('ready','Ready when you are',true,next.date);
    if(next.date<=addDays(todayKey,14))return out('soon','Due soon · around '+weekdayDayMonth(next.date),true,next.date);
    return out('next','Next around '+dayMonth(next.date),false,next.date);
  }
  function allItems(state){return state&&state.upkeep&&Array.isArray(state.upkeep.items)?state.upkeep.items:[]}
  function upkeepItemsV99(state){return allItems(state).filter(function(item){return item&&item.archived===false})}
  function byDateThenName(a,b){return a.date<b.date?-1:a.date>b.date?1:String(a.item.name).localeCompare(String(b.item.name))}
  // Rows for the Today card: [{item,status}], soonest first, at most 3.
  function upkeepTodayRowsV99(state,today){
    var week=addDays(today,7);
    return upkeepItemsV99(state).map(function(item){var status=upkeepStatusV99(item,today);return {item:item,status:status,date:status.date}}).filter(function(row){var kind=row.status.kind;return kind==='soon'||kind==='ready'||kind==='booked'&&row.date<=week}).sort(byDateThenName).slice(0,3).map(function(row){return {item:row.item,status:row.status}});
  }
  function datedActive(state){
    return upkeepItemsV99(state).filter(function(item){return !courseDone(item)}).map(function(item){var next=upkeepNextDateV99(item);return next?{item:item,date:next.date}:null}).filter(Boolean).sort(byDateThenName);
  }
  // The active, not finished item with the soonest date (the item itself), or null.
  function upkeepNextUpV99(state,today){var rows=datedActive(state);return rows.length?rows[0].item:null}
  function upkeepBeforePaydayV99(state,today,nextPaydayKey){
    return datedActive(state).filter(function(row){return row.date<nextPaydayKey}).map(function(row){return row.item.name});
  }
  function findItem(state,id){return allItems(state).find(function(item){return item&&item.id===id})||null}
  function newLogId(){return 'upl_'+Date.now().toString(36)+Math.random().toString(36).slice(2,8)}
  function markUpkeepDoneV99(state,id,date,note){
    note=note===undefined||note===null?'':note;
    if(!validKey(date)||typeof note!=='string'||note.trim().length>120)return false;
    var item=findItem(state,id);if(!item)return false;
    if(!Array.isArray(state.upkeep.log))state.upkeep.log=[];
    state.upkeep.log.push({id:newLogId(),itemId:item.id,date:date,note:note.trim()});
    if(!item.lastDone||date>item.lastDone)item.lastDone=date;
    if(item.nextBooked&&item.nextBooked<=date)item.nextBooked=null;
    if(item.course)item.course.done+=1;
    return true;
  }
  function bookUpkeepV99(state,id,date){
    if(!validKey(date))return false;var item=findItem(state,id);if(!item)return false;
    item.nextBooked=date;return true;
  }
  function removeUpkeepLogV99(state,logId){
    var log=state&&state.upkeep&&Array.isArray(state.upkeep.log)?state.upkeep.log:null;if(!log)return false;
    var index=log.findIndex(function(row){return row&&row.id===logId});if(index===-1)return false;
    var entry=log.splice(index,1)[0],item=findItem(state,entry.itemId);
    if(item)item.lastDone=log.reduce(function(max,row){return row.itemId===item.id&&(max===null||row.date>max)?row.date:max},null);
    return true;
  }
  // One-time seed (spec section 8). Deterministic ids and no timestamps, so two devices write identical data.
  function runUpkeepSeedV99(state){
    if(!state)return false;
    if(state.upkeep&&state.upkeep.__upkeepV1===true)return false;
    if(allItems(state).length>0)return false;
    state.upkeep={items:[
      {id:'upk_seed_brows',name:'Brows',icon:'✨',every:4,unit:'weeks',preferredDay:'sat',bookable:false,startFrom:null,lastDone:'2026-12-23',nextBooked:null,course:null,note:'Walk-in, Saturday morning or afternoon',archived:false},
      {id:'upk_seed_laser',name:'Laser hair removal',icon:'💫',every:6,unit:'weeks',preferredDay:null,bookable:true,startFrom:'2026-12-26',lastDone:null,nextBooked:null,course:{total:6,done:0},note:'Boxing Day sales. Update the gap and number of sessions to match the package',archived:false},
      {id:'upk_seed_dentist',name:'Dentist and hygienist',icon:'🦷',every:12,unit:'months',preferredDay:null,bookable:true,startFrom:'2027-01-04',lastDone:null,nextBooked:null,course:null,note:'Check dental cover first. Yearly unless advised otherwise',archived:false},
      {id:'upk_seed_hair',name:'Natural hair stylist',icon:'🌿',every:6,unit:'months',preferredDay:null,bookable:true,startFrom:'2027-03-01',lastDone:null,nextBooked:null,course:null,note:'Twice a year, to learn how to care for it myself',archived:false}
    ],log:[{id:'upl_seed_brows_20261223',itemId:'upk_seed_brows',date:'2026-12-23',note:''}],__upkeepV1:true};
    return true;
  }
  // ---------- v99 Upkeep UI: Today card, More → Upkeep page and sheets ----------
  var SAVE_ERROR='<p class="v75-error" role="alert">Upkeep could not be saved. Your previous details are unchanged.</p>';
  var DAY_OPTIONS=[['','None'],['mon','Mon'],['tue','Tue'],['wed','Wed'],['thu','Thu'],['fri','Fri'],['sat','Sat'],['sun','Sun']];
  function esc(value){value=String(value==null?'':value);return typeof escapeHtml==='function'?escapeHtml(value):value.replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function todayKey(){return typeof localDateKey==='function'?localDateKey(new Date()):toKey(new Date())}
  function stateNow(){return typeof STATE!=='undefined'?STATE:global.STATE}
  function longDate(key){return dayMonth(key)+' '+toDate(key).getFullYear()}
  function statusHtml(status){return '<span class="v99-upk-status">'+(status.dot?'<span class="v99-upk-dot" aria-hidden="true"></span>':'')+esc(status.text)+'</span>'}
  function iconHtml(item){return item.icon?'<span class="v99-upk-icon" aria-hidden="true">'+esc(item.icon)+'</span>':''}
  function actionsHtml(item){
    return '<div class="v99-upk-actions"><button type="button" class="btn btn-sm" data-lifehub-click="openUpkeepDoneV99(\''+esc(item.id)+'\')" aria-label="'+esc('Done: '+item.name)+'">Done</button>'+(item.bookable?'<button type="button" class="btn btn-sm btn-ghost" data-lifehub-click="openUpkeepBookV99(\''+esc(item.id)+'\')" aria-label="'+esc('Booked: '+item.name)+'">Booked</button>':'')+'</div>';
  }
  function upkeepTodayCardV99(key){
    key=key||todayKey();var state=stateNow(),rows=upkeepTodayRowsV99(state,key),body;
    if(rows.length){
      body='<ul class="v99-upk-rows">'+rows.map(function(row){var item=row.item,status=row.status;return '<li class="v99-upk-row" data-v99-upkeep="'+esc(item.id)+'"><div class="v99-upk-main"><span class="v99-upk-line">'+iconHtml(item)+'<span class="v99-upk-text"><strong class="v99-upk-name">'+esc(item.name)+'</strong> · '+statusHtml(status)+'</span></span>'+(status.session?'<small class="v99-upk-session">'+esc(status.session)+'</small>':'')+'</div>'+actionsHtml(item)+'</li>'}).join('')+'</ul>';
    }else{
      var next=upkeepNextUpV99(state,key),date=next&&upkeepNextDateV99(next);
      body=next&&date?'<p class="v99-upk-nextup">Next up: '+esc(next.name)+' · around '+esc(dayMonth(date.date))+'</p>':'<p class="v99-upk-nextup">No upkeep dates yet</p>';
    }
    return '<section class="card v99-upkeep-card" aria-labelledby="v99-upk-title"><div class="v75-card-head"><div><div class="v75-kicker">UPKEEP</div><h2 id="v99-upk-title"><button type="button" class="v99-upk-title" data-lifehub-click="openMoreTab(\'upkeep\')">Upkeep</button></h2></div></div>'+body+'</section>';
  }
  function sortedActive(state){
    return upkeepItemsV99(state).map(function(item){var next=upkeepNextDateV99(item);return {item:item,date:next?next.date:null}}).sort(function(a,b){if(a.date===b.date)return String(a.item.name).localeCompare(String(b.item.name));if(a.date===null)return 1;if(b.date===null)return -1;return a.date<b.date?-1:1}).map(function(row){return row.item});
  }
  function renderUpkeepPageV99(){
    var el=document.getElementById('v99-upkeep');if(!el)return;
    var state=stateNow(),key=todayKey(),items=sortedActive(state),archived=allItems(state).filter(function(item){return item&&item.archived===true});
    var list=items.length?'<ul class="v99-upk-rows v99-upk-page-rows">'+items.map(function(item){var status=upkeepStatusV99(item,key);return '<li class="v99-upk-row" data-v99-upkeep="'+esc(item.id)+'"><button type="button" class="v99-upk-row-main" data-lifehub-click="openUpkeepEditV99(\''+esc(item.id)+'\')"><span class="v99-upk-line">'+iconHtml(item)+'<span class="v99-upk-text"><strong class="v99-upk-name">'+esc(item.name)+'</strong> · '+statusHtml(status)+'</span></span>'+(item.lastDone?'<span class="v99-upk-meta v99-upk-last">Last: '+esc(dayMonth(item.lastDone))+'</span>':'')+(item.note?'<span class="v99-upk-meta v99-upk-note">'+esc(item.note)+'</span>':'')+(status.session?'<small class="v99-upk-session">'+esc(status.session)+'</small>':'')+'</button>'+actionsHtml(item)+'</li>'}).join('')+'</ul>':'<p class="v99-upk-nextup">Nothing here yet. Add the first thing you want to keep an eye on.</p>';
    var archivedHtml=archived.length?'<details class="v99-upk-archived"><summary>Archived ('+archived.length+')</summary><ul class="v99-upk-rows">'+archived.map(function(item){return '<li class="v99-upk-row" data-v99-upkeep="'+esc(item.id)+'"><div class="v99-upk-main"><span class="v99-upk-line">'+iconHtml(item)+'<strong class="v99-upk-name">'+esc(item.name)+'</strong></span></div><div class="v99-upk-actions"><button type="button" class="btn btn-sm btn-ghost" data-lifehub-click="restoreUpkeepV99(\''+esc(item.id)+'\')" aria-label="'+esc('Restore '+item.name)+'">Restore</button></div></li>'}).join('')+'</ul></details>':'';
    el.innerHTML='<section class="card v99-upk-page-head" aria-labelledby="v99-upk-page-title"><div class="v75-card-head"><div><div class="v75-kicker">UPKEEP</div><h2 id="v99-upk-page-title">Upkeep</h2><p>Things that come round every few weeks or months.</p></div><button type="button" class="btn btn-sm" data-lifehub-click="openUpkeepAddV99()">Add upkeep</button></div></section><section class="card v99-upk-list" aria-label="Upkeep items">'+list+archivedHtml+'<div id="v99-upk-page-error"></div></section>';
  }
  function sheetError(html){var modal=document.getElementById('modal'),open=modal&&modal.style.display==='flex',slot=open&&document.getElementById('v99-upk-sheet-error')||document.getElementById('v99-upk-page-error');if(slot)slot.innerHTML=html;return false}
  function validationError(message){return sheetError('<p class="v75-error" role="alert">'+esc(message)+'</p>')}
  function afterSave(){
    if(typeof closeModal==='function')closeModal();
    var dash=document.getElementById('page-dashboard');if(dash&&dash.classList.contains('active')&&typeof renderDashboardV75==='function')renderDashboardV75();
    renderUpkeepPageV99();
    if(typeof emitLifeHubChange==='function')emitLifeHubChange({action:'upkeep',domains:['upkeep'],source:'v99',rendered:true});
    return true;
  }
  // Snapshot, mutate, save. mutate returns false when nothing changed (bad input or a missing item).
  function saveUpkeep(mutate,keepOpen){
    var snapshot=JSON.parse(JSON.stringify(stateNow()));
    if(mutate(stateNow())===false)return sheetError(SAVE_ERROR);
    if(typeof saveStateOrRollback==='function'&&!saveStateOrRollback(snapshot))return sheetError(SAVE_ERROR);
    if(keepOpen){var dash=document.getElementById('page-dashboard');if(dash&&dash.classList.contains('active')&&typeof renderDashboardV75==='function')renderDashboardV75();renderUpkeepPageV99();if(typeof emitLifeHubChange==='function')emitLifeHubChange({action:'upkeep',domains:['upkeep'],source:'v99',rendered:true});return true}
    return afterSave();
  }
  function sheetButtons(saveCall,extra){return '<div id="v99-upk-sheet-error"></div><div class="modal-btns">'+(extra||'')+'<button type="button" class="btn" data-lifehub-click="closeModal()">Cancel</button><button type="button" class="btn btn-accent" data-lifehub-click="'+saveCall+'">Save</button></div>'}
  function openUpkeepDoneV99(id){
    var item=findItem(stateNow(),id);if(!item||typeof presentModal!=='function')return false;
    return presentModal('<div class="v99-upk-sheet"><h2>Done: '+esc(item.name)+'</h2><div class="field"><label for="v99-upk-done-date">Date</label><input id="v99-upk-done-date" type="date" value="'+esc(todayKey())+'"></div><div class="field"><label for="v99-upk-done-note">Note (optional)</label><input id="v99-upk-done-note" maxlength="120"></div>'+sheetButtons('saveUpkeepDoneV99(\''+esc(item.id)+'\',document.getElementById(\'v99-upk-done-date\').value,document.getElementById(\'v99-upk-done-note\').value)')+'</div>');
  }
  function saveUpkeepDoneV99(id,date,note){
    if(!validKey(date))return validationError('Choose a date.');
    if(typeof note==='string'&&note.trim().length>120)return validationError('Keep the note to 120 characters or fewer.');
    return saveUpkeep(function(state){return markUpkeepDoneV99(state,id,date,note)});
  }
  function openUpkeepBookV99(id){
    var item=findItem(stateNow(),id);if(!item||typeof presentModal!=='function')return false;
    return presentModal('<div class="v99-upk-sheet"><h2>Booked: '+esc(item.name)+'</h2><div class="field"><label for="v99-upk-book-date">Booked for</label><input id="v99-upk-book-date" type="date" value="'+esc(item.nextBooked||'')+'"></div>'+sheetButtons('saveUpkeepBookV99(\''+esc(item.id)+'\',document.getElementById(\'v99-upk-book-date\').value)')+'</div>');
  }
  function saveUpkeepBookV99(id,date){
    if(!validKey(date))return validationError('Choose the booked date.');
    return saveUpkeep(function(state){return bookUpkeepV99(state,id,date)});
  }
  function field(id,label,input){return '<div class="field"><label for="'+id+'">'+label+'</label>'+input+'</div>'}
  function editSheet(item,isNew){
    var state=stateNow(),log=isNew?[]:((state.upkeep&&state.upkeep.log)||[]).filter(function(row){return row&&row.itemId===item.id}).slice().sort(function(a,b){return a.date<b.date?1:a.date>b.date?-1:0}),course=item.course||{total:6,done:0},idArg='\''+(isNew?'':esc(item.id))+'\'';
    var logHtml=isNew?'':'<section class="v99-upk-log-wrap" aria-labelledby="v99-upk-log-title"><h3 id="v99-upk-log-title">History</h3>'+(log.length?'<ul class="v99-upk-log">'+log.map(function(row){return '<li><span><span class="v99-upk-log-date">'+esc(longDate(row.date))+'</span>'+(row.note?' · '+esc(row.note):'')+'</span><button type="button" class="btn btn-sm btn-ghost" data-lifehub-click="removeUpkeepLogEntryV99(\''+esc(row.id)+'\')" aria-label="'+esc('Remove '+longDate(row.date))+'">Remove</button></li>'}).join('')+'</ul>':'<p class="v99-upk-nextup">Nothing logged yet.</p>')+'</section>';
    return '<div class="v99-upk-sheet"><h2>'+(isNew?'Add upkeep':'Edit: '+esc(item.name))+'</h2>'+
      '<div class="field-row">'+field('v99-upk-name','Name','<input id="v99-upk-name" maxlength="40" value="'+esc(item.name)+'">')+field('v99-upk-icon','Icon','<input id="v99-upk-icon" maxlength="16" value="'+esc(item.icon||'')+'">')+'</div>'+
      '<div class="field-row">'+field('v99-upk-every','Every','<input id="v99-upk-every" type="number" inputmode="numeric" min="1" max="24" step="1" value="'+esc(item.every)+'">')+field('v99-upk-unit','Unit','<select id="v99-upk-unit"><option value="weeks"'+(item.unit==='weeks'?' selected':'')+'>Weeks</option><option value="months"'+(item.unit==='months'?' selected':'')+'>Months</option></select>')+'</div>'+
      '<div class="field-row">'+field('v99-upk-day','Usual day','<select id="v99-upk-day">'+DAY_OPTIONS.map(function(opt){return '<option value="'+opt[0]+'"'+((item.preferredDay||'')===opt[0]?' selected':'')+'>'+opt[1]+'</option>'}).join('')+'</select>')+'<div class="field v99-upk-check"><label><input id="v99-upk-bookable" type="checkbox"'+(item.bookable?' checked':'')+'> Booked ahead (not walk-in)</label></div></div>'+
      '<div class="field-row">'+field('v99-upk-start','Start from','<input id="v99-upk-start" type="date" value="'+esc(item.startFrom||'')+'">')+field('v99-upk-last','Last done','<input id="v99-upk-last" type="date" value="'+esc(item.lastDone||'')+'">')+'</div>'+
      field('v99-upk-booked','Booked for','<input id="v99-upk-booked" type="date" value="'+esc(item.nextBooked||'')+'">')+
      '<div class="field v99-upk-check"><label><input id="v99-upk-course" type="checkbox"'+(item.course?' checked':'')+'> A course of sessions</label></div>'+
      '<div class="field-row">'+field('v99-upk-course-total','Sessions in the course','<input id="v99-upk-course-total" type="number" inputmode="numeric" min="1" max="99" step="1" value="'+esc(course.total)+'">')+field('v99-upk-course-done','Sessions done','<input id="v99-upk-course-done" type="number" inputmode="numeric" min="0" max="999" step="1" value="'+esc(course.done)+'">')+'</div>'+
      field('v99-upk-note','Note','<input id="v99-upk-note" maxlength="120" value="'+esc(item.note||'')+'">')+
      logHtml+sheetButtons('saveUpkeepEditV99('+idArg+')',isNew?'':'<button type="button" class="btn btn-ghost" data-lifehub-click="archiveUpkeepV99('+idArg+')">Archive</button>')+'</div>';
  }
  function openUpkeepEditV99(id){var item=findItem(stateNow(),id);if(!item||typeof presentModal!=='function')return false;return presentModal(editSheet(item,false))}
  function openUpkeepAddV99(){if(typeof presentModal!=='function')return false;return presentModal(editSheet({id:'',name:'',icon:'',every:4,unit:'weeks',preferredDay:null,bookable:false,startFrom:null,lastDone:null,nextBooked:null,course:null,note:'',archived:false},true))}
  function inputValue(id){var el=document.getElementById(id);return el?String(el.value==null?'':el.value):''}
  function inputChecked(id){var el=document.getElementById(id);return !!(el&&el.checked)}
  function wholeNumber(value,min,max){if(!/^\d+$/.test(String(value).trim()))return null;var n=Number(value);return n>=min&&n<=max?n:null}
  function saveUpkeepEditV99(id){
    var name=inputValue('v99-upk-name').trim(),icon=inputValue('v99-upk-icon').trim(),every=wholeNumber(inputValue('v99-upk-every'),1,24),unit=inputValue('v99-upk-unit'),day=inputValue('v99-upk-day'),note=inputValue('v99-upk-note').trim();
    var dates={startFrom:inputValue('v99-upk-start'),lastDone:inputValue('v99-upk-last'),nextBooked:inputValue('v99-upk-booked')},course=null;
    if(!name||name.length>40)return validationError('Enter a name up to 40 characters.');
    if(icon.length>16)return validationError('Keep the icon short.');
    if(every===null)return validationError('Choose how often, from 1 to 24.');
    if(unit!=='weeks'&&unit!=='months')return validationError('Choose weeks or months.');
    if(day&&!Object.prototype.hasOwnProperty.call(WEEKDAY_INDEX,day))return validationError('Choose a usual day, or None.');
    var badDate=Object.keys(dates).some(function(k){if(!dates[k]){dates[k]=null;return false}return !validKey(dates[k])});
    if(badDate)return validationError('Choose real dates, or leave them empty.');
    if(inputChecked('v99-upk-course')){var total=wholeNumber(inputValue('v99-upk-course-total'),1,99),done=wholeNumber(inputValue('v99-upk-course-done'),0,999);if(total===null||done===null)return validationError('Enter a course of 1 to 99 sessions, and how many are done.');course={total:total,done:done}}
    if(note.length>120)return validationError('Keep the note to 120 characters or fewer.');
    var fields={name:name,icon:icon,every:every,unit:unit,preferredDay:day||null,bookable:inputChecked('v99-upk-bookable'),startFrom:dates.startFrom,lastDone:dates.lastDone,nextBooked:dates.nextBooked,course:course,note:note};
    return saveUpkeep(function(state){
      if(!id){
        if(!state.upkeep||typeof state.upkeep!=='object')state.upkeep={items:[],log:[]};
        if(!Array.isArray(state.upkeep.items))state.upkeep.items=[];if(!Array.isArray(state.upkeep.log))state.upkeep.log=[];
        state.upkeep.items.push(Object.assign({id:'upk_'+Date.now().toString(36)+Math.random().toString(36).slice(2,8)},fields,{archived:false}));return true;
      }
      var item=findItem(state,id);if(!item)return false;Object.assign(item,fields);return true;
    });
  }
  function setArchived(id,value){return saveUpkeep(function(state){var item=findItem(state,id);if(!item||item.archived===value)return false;item.archived=value;return true})}
  function archiveUpkeepV99(id){return setArchived(id,true)}
  function restoreUpkeepV99(id){return setArchived(id,false)}
  // Remove one log entry from the edit sheet, then show the sheet again with the updated history.
  function removeUpkeepLogEntryV99(logId){
    var state=stateNow(),entry=state&&state.upkeep&&Array.isArray(state.upkeep.log)?state.upkeep.log.find(function(row){return row&&row.id===logId}):null;if(!entry)return false;
    var itemId=entry.itemId;
    if(!saveUpkeep(function(s){return removeUpkeepLogV99(s,logId)},true))return false;
    openUpkeepEditV99(itemId);return true;
  }
  global.upkeepTodayCardV99=upkeepTodayCardV99;
  global.renderUpkeepPageV99=renderUpkeepPageV99;
  global.openUpkeepDoneV99=openUpkeepDoneV99;
  global.openUpkeepBookV99=openUpkeepBookV99;
  global.openUpkeepEditV99=openUpkeepEditV99;
  global.openUpkeepAddV99=openUpkeepAddV99;
  global.saveUpkeepDoneV99=saveUpkeepDoneV99;
  global.saveUpkeepBookV99=saveUpkeepBookV99;
  global.saveUpkeepEditV99=saveUpkeepEditV99;
  global.archiveUpkeepV99=archiveUpkeepV99;
  global.restoreUpkeepV99=restoreUpkeepV99;
  global.removeUpkeepLogEntryV99=removeUpkeepLogEntryV99;
  global.upkeepAddIntervalV99=upkeepAddIntervalV99;
  global.upkeepNextDateV99=upkeepNextDateV99;
  global.upkeepStatusV99=upkeepStatusV99;
  global.upkeepItemsV99=upkeepItemsV99;
  global.upkeepTodayRowsV99=upkeepTodayRowsV99;
  global.upkeepNextUpV99=upkeepNextUpV99;
  global.upkeepBeforePaydayV99=upkeepBeforePaydayV99;
  global.markUpkeepDoneV99=markUpkeepDoneV99;
  global.bookUpkeepV99=bookUpkeepV99;
  global.removeUpkeepLogV99=removeUpkeepLogV99;
  global.runUpkeepSeedV99=runUpkeepSeedV99;
})(typeof window!=='undefined'?window:this);
