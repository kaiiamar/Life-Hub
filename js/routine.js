// Routine R2 (from Mon 16 Nov 2026): which house this week and the Sunday plan.
// Zero-guilt throughout: counts go up, nothing is ever marked missed or overdue,
// and a skipped day costs nothing.
(function(global){
  'use strict';

  var ROUTINE_START='2026-11-16';
  var SUNDAY_ITEMS=[
    {id:'gym-slots',label:'Get Martin’s shifts and put 4 gym slots in your calendar'},
    {id:'study-blocks',label:'Put 4 study blocks in your calendar (14:00)'},
    {id:'lunches',label:'Plan lunches and do the shop'},
    {id:'kit',label:'Pack gym kit for the house you’re going to'},
    {id:'review',label:'Review the week with Martin'}
  ];

  function esc(value){return typeof escapeHtml==='function'?escapeHtml(String(value==null?'':value)):String(value==null?'':value)}
  function clone(value){return JSON.parse(JSON.stringify(value))}
  function keyOf(value){return typeof value==='string'?value:localDateKey(value||new Date())}
  function todayKey(){return localDateKey(new Date())}
  function addDays(key,amount){var d=new Date(key+'T12:00:00');d.setDate(d.getDate()+amount);return localDateKey(d)}
  function dayDiff(a,b){var x=a.split('-').map(Number),y=b.split('-').map(Number);return Math.round((Date.UTC(y[0],y[1]-1,y[2])-Date.UTC(x[0],x[1]-1,x[2]))/86400000)}
  function mondayOf(key){var d=new Date(key+'T12:00:00');return addDays(key,-((d.getDay()+6)%7))}
  function plan(){return global.DAILY_BASICS_RECURRING_PLAN_R2||null}
  function newId(prefix){return prefix+'_'+Date.now().toString(36)+Math.random().toString(36).slice(2,7)}

  function commit(snapshot,domain,action){
    if(typeof saveStateOrRollback==='function'&&!saveStateOrRollback(snapshot))return false;
    if(typeof emitLifeHubChange==='function')emitLifeHubChange({action:action,domains:[domain],source:'routine',rendered:true});
    if(typeof refreshPlannerCards==='function')refreshPlannerCards(domain==='study'?['study','now']:['training','sunday','now']);
    return true;
  }

  // ── Where am I this week ─────────────────────────────────
  // Stays switch on Sundays and alternate from the anchor; any stay can be
  // flipped by hand (Christmas, shift changes) and the flip is stored per stay.
  function ensureRoutine(){if(!STATE.routine||typeof STATE.routine!=='object'||Array.isArray(STATE.routine))STATE.routine={version:1,stays:{},sundayPlans:{}};if(!STATE.routine.stays)STATE.routine.stays={};if(!STATE.routine.sundayPlans)STATE.routine.sundayPlans={};return STATE.routine}
  function routineStayStart(value){var key=keyOf(value),d=new Date(key+'T12:00:00');return addDays(key,-d.getDay())}
  function routineLocation(value){
    var p=plan(),start=routineStayStart(value),stays=STATE.routine&&STATE.routine.stays||{};if(!p)return null;
    var stored=stays[start],anchor=p.locationAnchor,weeks=Math.round(dayDiff(anchor.stayStart,start)/7),other=anchor.location==='home'?'martin':'home',key=stored==='home'||stored==='martin'?stored:(Math.abs(weeks)%2===0?anchor.location:other);
    return Object.assign({stayStart:start,overridden:!!stored},clone(p.locations[key]));
  }
  function setRoutineLocation(value,location){
    if(location!=='home'&&location!=='martin')return false;var snapshot=clone(STATE),routine=ensureRoutine(),start=routineStayStart(value);
    routine.stays[start]=location;return commit(snapshot,'routine','routine-location');
  }
  function toggleRoutineLocation(value){var current=routineLocation(value);return current?setRoutineLocation(value,current.key==='home'?'martin':'home'):false}

  // ── Sunday plan ──────────────────────────────────────────
  function sundayPlan(value){var key=keyOf(value),stored=STATE.routine&&STATE.routine.sundayPlans&&STATE.routine.sundayPlans[key]||{};return SUNDAY_ITEMS.map(function(item){return {id:item.id,label:item.label,done:stored[item.id]===true}})}
  function toggleSundayItem(value,itemId){
    var key=keyOf(value);if(!SUNDAY_ITEMS.some(function(item){return item.id===itemId}))return false;var snapshot=clone(STATE),routine=ensureRoutine(),row=routine.sundayPlans[key]||{};
    if(row[itemId])delete row[itemId];else row[itemId]=true;if(Object.keys(row).length)routine.sundayPlans[key]=row;else delete routine.sundayPlans[key];return commit(snapshot,'routine','routine-sunday');
  }

  // ── Planner cards ────────────────────────────────────────
  function routineWeekChip(value){
    var week=typeof rotationWeek==='function'?rotationWeek(value):null;if(!week)return '';
    return '<span class="pw-train-badge routine-week-chip">'+week.count+' of '+week.target+' this week'+(week.label?' · '+esc(week.label):'')+'</span>';
  }
  function routineLocationLine(value){
    var loc=routineLocation(value);if(!loc)return '';
    return '<div class="routine-location"><span>'+esc(loc.label)+' · <strong>'+esc(loc.gym)+'</strong></span><button type="button" class="routine-link" onclick="toggleRoutineLocation(\''+keyOf(value)+'\')" aria-label="Switch this week to '+(loc.key==='home'?'Martin’s':'home')+'">Switch</button></div>';
  }
  function routineSundayCard(value){
    var key=keyOf(value);if(key<ROUTINE_START&&key!=='2026-11-15')return '';if(new Date(key+'T12:00:00').getDay()!==0)return '';
    var items=sundayPlan(key),done=items.filter(function(i){return i.done}).length,next=routineLocation(addDays(key,1));
    var html='<div class="card planner-card routine-sunday-card" id="planner-sunday-card"><div class="planner-card-head"><span class="planner-card-title">Plan the week</span><span class="planner-card-count">'+done+'/'+items.length+'</span></div>';
    html+='<div class="routine-sub">'+(next?'This week: '+esc(next.label)+' · '+esc(next.gym):'')+'</div><div class="planner-focus-list">';
    items.forEach(function(item){html+='<div class="focus-row'+(item.done?' done':'')+'"><button type="button" class="focus-check" data-planner-control="sunday:'+item.id+'" onclick="toggleSundayItem(\''+key+'\',\''+item.id+'\')" aria-pressed="'+(item.done?'true':'false')+'" aria-label="'+esc(item.label)+'">'+(item.done?'✓':'')+'</button><span class="focus-text">'+esc(item.label)+'</span></div>'});
    return html+'</div></div>';
  }

  // ── Now card ─────────────────────────────────────────────
  // One suggestion for this moment, with one button. Workout first, close the
  // day from 21:00.
  // Returns '' when nothing is waiting, so the card never nags.
  function routineNowChoice(value,hourOverride){
    var key=keyOf(value),hour=typeof hourOverride==='number'?hourOverride:new Date().getHours();if(key<ROUTINE_START||key!==todayKey())return null;
    if(hour>=21){var st=typeof sweepState==='function'?sweepState(key):null;return st&&st.step==='summary'?null:{kind:'close'}}
    var week=typeof rotationWeek==='function'?rotationWeek(key):null,doneToday=!!(week&&week.sessions.some(function(s){return s.date===key}));
    var occ=typeof effectiveWinterArcOccurrence==='function'?effectiveWinterArcOccurrence(key):null,session=typeof winterArcCurrentSessionForDate==='function'?winterArcCurrentSessionForDate(key):null;
    var workout=occ&&occ.kind!=='rest'&&!doneToday&&(!week||week.count<week.target||!!session)?{kind:'workout',occurrence:occ,inProgress:!!(session&&session.status==='in-progress')}:null;
    return workout;
  }
  function routineNowCard(value,hourOverride){
    var key=keyOf(value),choice=routineNowChoice(key,hourOverride);if(!choice)return '';
    var html='<div class="card planner-card planner-now-card" id="planner-now-card"><div class="planner-now-kicker">Now</div>';
    if(choice.kind==='workout'){
      var occ=choice.occurrence,loc=routineLocation(key);
      html+='<div class="planner-now-title">'+esc(occ.label)+(loc?' · '+esc(loc.gym):'')+'</div><div class="routine-sub">'+(occ.code==='MIN-CARDIO'||occ.kind!=='strength'?'About '+Number(occ.durationMin||20)+' minutes.':'About '+Number(occ.durationMin||55)+' minutes. 20 minutes counts too.')+'</div>';
      html+='<div class="planner-train-actions"><button type="button" class="btn btn-sm pw-train-log-btn" data-planner-control="now:workout" onclick="openWinterArcWorkout(\''+key+'\')">'+(choice.inProgress?'Resume workout':'Start workout')+'</button></div>';
    }else{
      html+='<div class="planner-now-title">Close the day</div><div class="routine-sub">Two minutes to log today and set up tomorrow.</div>';
      html+='<div class="planner-train-actions"><button type="button" class="btn btn-sm pw-train-log-btn" data-planner-control="now:close" onclick="openCloseDayModal()">Close the day</button></div>';
    }
    return html+'</div>';
  }

  // ── Check-in card: one-tap mood, plus a weekly weigh-in ──
  var MOOD_FACES=['😞','😐','🙂','😊','🤩'],MOOD_LABELS=['Low','Flat','Okay','Good','Great'];
  function weighInThisWeek(key){var monday=mondayOf(key);return (((STATE.metrics||{}).weight)||[]).some(function(w){return w&&w.date>=monday&&w.date<=key})}
  function routineCheckinCard(value){
    var key=keyOf(value);if(key!==todayKey())return '';
    var mood=Number(((STATE.mood||{})[key]||{}).mood||0),needsWeight=key>=ROUTINE_START&&!weighInThisWeek(key);if(mood&&!needsWeight)return '';
    var html='<div class="card planner-card planner-checkin-card" id="planner-checkin-card">';
    if(!mood)html+='<div class="routine-checkin-row"><span class="routine-checkin-label">Mood</span><div class="dash-mood-mini-row" aria-label="Log today\'s mood">'+MOOD_FACES.map(function(face,i){return '<button type="button" class="dash-mood-mini-btn" data-planner-control="mood:'+(i+1)+'" aria-label="Log mood as '+MOOD_LABELS[i]+'" onclick="routineLogMood('+(i+1)+')">'+face+'</button>'}).join('')+'</div></div>';
    if(needsWeight)html+='<div class="routine-checkin-row"><label class="routine-checkin-label" for="routine-weight-input">Weekly weigh-in</label><div class="routine-score-add"><input id="routine-weight-input" type="number" min="30" max="300" step="0.1" inputmode="decimal" placeholder="kg" onkeydown="if(event.key===\'Enter\')routineSaveWeighIn()"><button type="button" class="btn btn-sm btn-ghost" data-planner-control="weight:save" onclick="routineSaveWeighIn()">Save</button></div></div>';
    return html+'</div>';
  }
  function routineLogMood(value){
    var v=Number(value);if(!(v>=1&&v<=5)||typeof quickLogMood!=='function')return false;quickLogMood(v,todayKey());
    if(typeof refreshPlannerCards==='function')refreshPlannerCards(['checkin'],{includeInputCards:true});return true;
  }
  function routineSaveWeighIn(){
    var input=document.getElementById('routine-weight-input'),v=Math.round(Number(input&&input.value)*10)/10;if(!input||input.value===''||!Number.isFinite(v)||v<30||v>300)return false;
    var snapshot=clone(STATE);if(!STATE.metrics||typeof STATE.metrics!=='object')STATE.metrics={};if(!Array.isArray(STATE.metrics.weight))STATE.metrics.weight=[];
    STATE.metrics.weight.push({id:newId('w'),date:todayKey(),value:v,note:''});
    if(typeof saveStateOrRollback==='function'&&!saveStateOrRollback(snapshot))return false;
    if(typeof emitLifeHubChange==='function')emitLifeHubChange({action:'weight-create',domains:['metrics'],source:'routine',rendered:true});
    if(typeof refreshPlannerCards==='function')refreshPlannerCards(['checkin'],{includeInputCards:true});
    if(typeof showCelebrationToast==='function')showCelebrationToast('Weigh-in saved','⚖️');return true;
  }

  // ── Reminders: two nudges a day ──────────────────────────
  var REMINDER_DEFAULTS=[
    {id:'plan',label:'Plan the day',emoji:'🗓️',message:'Open Today and pick the next thing.',hour:8,minute:30,enabled:true,condition:'none'},
    {id:'close',label:'Close the day',emoji:'🌙',message:'Two minutes to log today and set up tomorrow.',hour:21,minute:0,enabled:true,condition:'none'}
  ];
  var REMINDERS_DISMISS_KEY='lh_reminders_card_dismissed';
  function remindersDismissed(){try{return localStorage.getItem(REMINDERS_DISMISS_KEY)==='1'}catch(e){return false}}
  function remindersOn(){return typeof Notification!=='undefined'&&Notification.permission==='granted'&&(STATE.reminders||[]).some(function(r){return r&&r.enabled})}
  function routineRemindersCard(){
    if(remindersOn()||remindersDismissed())return '';
    var supported=typeof Notification!=='undefined',blocked=supported&&Notification.permission==='denied';
    var html='<div class="card planner-card planner-reminders-card" id="planner-reminders-card"><div class="planner-card-head"><span class="planner-card-title">Reminders</span></div>';
    if(!supported)html+='<div class="routine-sub">To get reminders on your phone, add Life Hub to your Home Screen and open it from there.</div>';
    else if(blocked)html+='<div class="routine-sub">Notifications are blocked for Life Hub on this device. Allow them in your browser or system settings, then reopen the app.</div>';
    else html+='<div class="routine-sub">Two nudges a day: 08:30 plan the day, 21:00 close the day.</div>';
    html+='<div class="planner-train-actions">'+(supported&&!blocked?'<button type="button" class="btn btn-sm pw-train-log-btn" data-planner-control="reminders:on" onclick="routineEnableReminders()">Turn on reminders</button>':'')+'<button type="button" class="btn btn-sm btn-ghost" data-planner-control="reminders:dismiss" onclick="routineDismissReminders()">Not now</button></div>';
    return html+'</div>';
  }
  function routineDismissReminders(){try{localStorage.setItem(REMINDERS_DISMISS_KEY,'1')}catch(e){}if(typeof renderPlanner==='function')renderPlanner();return true}
  function routineSeedReminders(){
    if((STATE.reminders||[]).some(function(r){return r&&r.enabled}))return false;
    var snapshot=clone(STATE),existing=Array.isArray(STATE.reminders)?STATE.reminders:[],ids=existing.map(function(r){return r&&r.id});
    STATE.reminders=existing.concat(clone(REMINDER_DEFAULTS).filter(function(r){return ids.indexOf(r.id)===-1}));
    STATE.reminders.forEach(function(r){if(r&&REMINDER_DEFAULTS.some(function(d){return d.id===r.id}))r.enabled=true});
    if(typeof saveStateOrRollback==='function'&&!saveStateOrRollback(snapshot))return false;return true;
  }
  function routineEnableReminders(){
    if(typeof Notification==='undefined')return Promise.resolve(false);
    return Promise.resolve(Notification.requestPermission()).then(function(permission){
      if(permission!=='granted'){if(typeof renderPlanner==='function')renderPlanner();return false}
      routineSeedReminders();
      if(typeof setupReminders==='function')setupReminders();
      if(typeof syncRemindersToBackend==='function')syncRemindersToBackend();
      if(typeof renderPlanner==='function')renderPlanner();return true;
    });
  }

  global.routineNowChoice=routineNowChoice;global.routineNowCard=routineNowCard;global.routineCheckinCard=routineCheckinCard;global.routineLogMood=routineLogMood;global.routineSaveWeighIn=routineSaveWeighIn;
  global.ROUTINE_REMINDER_DEFAULTS=REMINDER_DEFAULTS;global.routineRemindersCard=routineRemindersCard;global.routineDismissReminders=routineDismissReminders;global.routineSeedReminders=routineSeedReminders;global.routineEnableReminders=routineEnableReminders;
  global.ROUTINE_START=ROUTINE_START;global.ROUTINE_SUNDAY_ITEMS=SUNDAY_ITEMS;
  global.routineStayStart=routineStayStart;global.routineLocation=routineLocation;global.setRoutineLocation=setRoutineLocation;global.toggleRoutineLocation=toggleRoutineLocation;
  global.sundayPlan=sundayPlan;global.toggleSundayItem=toggleSundayItem;
  global.routineWeekChip=routineWeekChip;global.routineLocationLine=routineLocationLine;global.routineSundayCard=routineSundayCard;
})(typeof window!=='undefined'?window:globalThis);
