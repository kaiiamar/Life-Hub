var DAILY_BASICS_EFFECTIVE_DATE='2026-11-02';
var DAILY_STEPS_TARGET=8000;
var DAILY_WATER_TARGET_ML=2000;
var RETIRED_75_EVENT_IDS=new Set(['75-day-challenge-2026-10-03','75-day-challenge-2026-10-05']);
var RETIRED_CHALLENGE_HABIT_IDS=new Set(['challenge-45min-movement-v1','challenge-duolingo-v1','challenge-manna-v1','challenge-whole-food-v1','challenge-alcohol-rule-v1']);

function isRetired75TrainingEvent(event){return !!(event&&RETIRED_75_EVENT_IDS.has(event.id))}
function _dailyBasicsClone(value){return JSON.parse(JSON.stringify(value))}
function _dailyBasicsValidDate(value){if(typeof _validDateKey==='function')return _validDateKey(value);var key=String(value||''),parts=key.split('-').map(Number),date=new Date(key+'T12:00:00');return /^\d{4}-\d{2}-\d{2}$/.test(key)&&date.getFullYear()===parts[0]&&date.getMonth()===parts[1]-1&&date.getDate()===parts[2]}
function _dailyBasicsHabitOwned(habit){return !!(habit&&(habit.id==='steps-towards-10k-v1'||habit.managedBy==='lifehub'&&habit.managedHabitKey==='daily-basics.steps'))}

function resolveManagedStepsHabit(state,options){
  state=state||STATE;options=options||{};var habits=Array.isArray(state.habits)?state.habits:[],fixed=habits.find(function(h){return h&&h.id==='steps-towards-10k-v1'});
  var candidates=habits.filter(function(h){return h&&(h.id==='steps-towards-10k-v1'||h.managedBy==='lifehub'&&h.managedHabitKey==='daily-basics.steps')});
  if(fixed)return {ok:true,habit:fixed,duplicates:candidates.filter(function(h){return h!==fixed})};
  if(candidates.length>1)return {ok:false,code:'ambiguous-steps-owner',message:'More than one managed Steps habit was found.'};
  if(candidates.length===1)return {ok:true,habit:candidates[0],duplicates:[]};
  if(!options.create)return {ok:true,habit:null,duplicates:[]};
  var habit={id:'steps-towards-10k-v1',name:'8,000 steps',freq:'daily',badge:'fit',icon:'👟',note:'Build up gradually and split walking into comfortable bouts. A lower-step recovery day is not a failure; scale back if symptoms increase.',anchor:'anytime',detailsTitle:'A gentle daily minimum',details:[{name:'Build gradually',spec:'Increase only while the hip stays comfortable'},{name:'Minimum 8,000 steps',spec:'A guide, never something to force through pain'},{name:'Symptoms increase',spec:'Scale back and follow your physiotherapist or GP advice'}],startDate:DAILY_BASICS_EFFECTIVE_DATE,lifecycle:{version:1,inactivePeriods:[]},integrationKeys:[],managedBy:'lifehub',managedHabitKey:'daily-basics.steps',managedHabitVersion:1,provenanceVersion:1,logProvenance:{},logs:{}};
  habits.push(habit);state.habits=habits;return {ok:true,habit:habit,duplicates:[]};
}

function normalizeManagedStepsLifecycle(habit,firstMigration){
  if(!habit.lifecycle||habit.lifecycle.version!==1||!Array.isArray(habit.lifecycle.inactivePeriods))habit.lifecycle={version:1,inactivePeriods:[]};
  if(firstMigration)habit.lifecycle.inactivePeriods=habit.lifecycle.inactivePeriods.filter(function(range){return !(range&&range.kind==='archived'&&range.to===null&&(range.from==='2026-10-05'||range.from==='2026-12-19'))});
  var dates=[habit.startDate,DAILY_BASICS_EFFECTIVE_DATE].filter(_dailyBasicsValidDate);
  Object.keys(habit.logs||{}).concat(Object.keys(habit.logProvenance||{})).forEach(function(key){if(_dailyBasicsValidDate(key))dates.push(key)});
  dates.sort();habit.startDate=dates[0]||DAILY_BASICS_EFFECTIVE_DATE;return habit;
}
function _archiveManagedHabit(habit,dateKey){
  if(!habit)return;ensureHabitProvenance(habit);ensureHabitLifecycle(habit);
  var ranges=(habit.lifecycle.inactivePeriods||[]).filter(function(range){return range&&range.from<dateKey}).map(function(range){var copy=_dailyBasicsClone(range);if(copy.to===null||copy.to>dateKey)copy.to=dateKey;return copy}).filter(function(range){return range.to===null||range.to>range.from});
  ranges.sort(function(a,b){return a.from.localeCompare(b.from)||String(a.to||'').localeCompare(String(b.to||''))});ranges.push({kind:'archived',from:dateKey,to:null});habit.lifecycle.inactivePeriods=ranges;
}
function _stripRetiredChallengeSources(habit){
  Object.keys(habit.logProvenance||{}).forEach(function(dateKey){var entry=habit.logProvenance[dateKey];if(!entry||!entry.sources)return;Object.keys(entry.sources).forEach(function(source){if(/^challenge:winter-arc-75-me-v1__/.test(source))delete entry.sources[source]})});projectHabitLogs(habit);
}

function _setBasicSource(habit,dateKey,present){var source='basics:steps__'+dateKey,entry=habit.logProvenance[dateKey]||{sources:{}};if(!entry.sources||typeof entry.sources!=='object'||Array.isArray(entry.sources))entry.sources={};if(present)entry.sources[source]=true;else delete entry.sources[source];if(entry.manual===true||Object.keys(entry.sources).length)habit.logProvenance[dateKey]=entry;else delete habit.logProvenance[dateKey];projectHabitLogs(habit)}
function reconcileDailyBasicsState(targetState){
  var state=targetState||STATE,before=_dailyBasicsClone(state),firstMigration=state.__dailyBasicsV1!==true;if(!Array.isArray(state.habits))state.habits=[];
  var resolved=resolveManagedStepsHabit(state,{create:true});if(!resolved.ok)return resolved;if(typeof normalizeLifeHubHabits==='function')normalizeLifeHubHabits(state);var habit=resolved.habit;
  ensureHabitProvenance(habit);normalizeManagedStepsLifecycle(habit,firstMigration||habit.managedHabitVersion!==1);
  habit.name='8,000 steps';habit.freq='daily';habit.badge='fit';habit.icon='👟';habit.anchor='anytime';habit.note='Build up gradually and split walking into comfortable bouts. A lower-step recovery day is not a failure; scale back if symptoms increase.';habit.detailsTitle='A gentle daily minimum';habit.details=[{name:'Build gradually',spec:'Increase only while the hip stays comfortable'},{name:'Minimum 8,000 steps',spec:'A guide, never something to force through pain'},{name:'Symptoms increase',spec:'Scale back and follow your physiotherapist or GP advice'}];habit.managedBy='lifehub';habit.managedHabitKey='daily-basics.steps';habit.managedHabitVersion=1;
  habit.integrationKeys=(habit.integrationKeys||[]).filter(function(key){return key!=='lifehub.steps.10000'&&key!=='lifehub.steps.8000'});habit.integrationKeys.push('lifehub.steps.8000');
  resolved.duplicates.forEach(function(duplicate){_archiveManagedHabit(duplicate,DAILY_BASICS_EFFECTIVE_DATE);duplicate.managedHabitKey='retired.daily-basics.steps';duplicate.integrationKeys=(duplicate.integrationKeys||[]).filter(function(key){return key!=='lifehub.steps.8000'})});
  state.habits.forEach(function(item){
    if(!item)return;
    if(RETIRED_CHALLENGE_HABIT_IDS.has(item.id)){ensureHabitProvenance(item);_stripRetiredChallengeSources(item);_archiveManagedHabit(item,DAILY_BASICS_EFFECTIVE_DATE)}
    Object.keys(item.logProvenance||{}).forEach(function(parentDate){var entry=item.logProvenance[parentDate];Object.keys(entry&&entry.sources||{}).forEach(function(source){if(!/^basics:steps__/.test(source))return;if(item!==habit)return;var embedded=source.slice('basics:steps__'.length);if(embedded!==parentDate||parentDate<DAILY_BASICS_EFFECTIVE_DATE)delete entry.sources[source]})});
    projectHabitLogs(item);
  });
  Object.keys(state.dailyCheckIns||{}).forEach(function(dateKey){if(dateKey<DAILY_BASICS_EFFECTIVE_DATE||!_dailyBasicsValidDate(dateKey))return;var steps=(state.dailyCheckIns[dateKey]||{}).steps,present=Number.isInteger(steps)&&steps>=DAILY_STEPS_TARGET;_setBasicSource(habit,dateKey,present)});
  Object.keys(habit.logProvenance||{}).forEach(function(dateKey){if(dateKey<DAILY_BASICS_EFFECTIVE_DATE)return;var steps=(state.dailyCheckIns&&state.dailyCheckIns[dateKey]||{}).steps;if(!Number.isInteger(steps)||steps<DAILY_STEPS_TARGET)_setBasicSource(habit,dateKey,false)});
  state.__dailyBasicsV1=true;var changedDomains=[];Object.keys(state).forEach(function(domain){if(JSON.stringify(before[domain])!==JSON.stringify(state[domain]))changedDomains.push(domain)});return {ok:true,changed:changedDomains.length>0,changedDomains:changedDomains};
}
function migrateDailyBasicsV1(){var snapshot=_dailyBasicsClone(STATE),result=reconcileDailyBasicsState(STATE);if(!result.ok){STATE=snapshot;console.error('Daily Basics migration could not resolve managed Steps ownership.');return false}if(!result.changed)return true;if(!saveStateOrRollback(snapshot,{suppressUndo:true}))return false;return true}

function waterMlForDate(value,targetState){
  var state=targetState||STATE,key=String(value||''),glassMl=Number(state.waterSettings&&state.waterSettings.glassMl||250),units=Number((state.water||{})[key]||0);if(!_dailyBasicsValidDate(key)||!Number.isFinite(glassMl)||glassMl<=0||!Number.isFinite(units)||units<0)return 0;return Math.round(units*glassMl);
}
function setDailyWaterMlCandidate(targetState,value,ml){
  var key=String(value||''),glassMl=Number(targetState&&targetState.waterSettings&&targetState.waterSettings.glassMl||250);if(!targetState||!_dailyBasicsValidDate(key)||key>localDateKey(new Date())||!Number.isFinite(glassMl)||glassMl<=0)return false;if(ml!==null&&(!Number.isInteger(ml)||ml<0||ml/glassMl>100))return false;if(!targetState.water||typeof targetState.water!=='object'||Array.isArray(targetState.water))targetState.water={};if(ml===null)delete targetState.water[key];else targetState.water[key]=ml/glassMl;return true;
}
function setDailyWaterMl(value,ml){
  var key=String(value||''),snapshot=_dailyBasicsClone(STATE);if(!setDailyWaterMlCandidate(STATE,key,ml))return false;if(!saveStateOrRollback(snapshot))return false;if(typeof emitLifeHubChange==='function')emitLifeHubChange({action:ml===null?'water-clear':'water-total',dateKeys:[key],domains:['water'],source:'daily-basics'});return true;
}

// v100: saved Apple Health totals (steps, and water from the Brita app). The backend saves them once a day; the app
// copies them into the same records that are typed by hand, so every page shows one figure per day. Each value is a day's
// total: a copy can only raise a day, never add to it, and a value already copied on this device is not copied again,
// so a later correction by hand stays.
var HEALTH_COPY_KEY='lh_health_copy_v1',HEALTH_COPY_INTERVAL_MS=15*60*1000,_healthCopyAt=0,_healthCopyBusy=false;
function _healthCopySeen(){try{var seen=JSON.parse(localStorage.getItem(HEALTH_COPY_KEY)||'{}');return seen&&typeof seen==='object'&&!Array.isArray(seen)?seen:{}}catch(e){return {}}}
function applySavedHealthDays(days){
  if(!Array.isArray(days))return false;
  var today=localDateKey(new Date()),seen=_healthCopySeen(),nextSeen={},dateKeys=[],stepsChanged=false,waterChanged=false;
  var draft={dailyCheckIns:STATE.dailyCheckIns||{},habits:STATE.habits||[]},waterDraft={water:_dailyBasicsClone(STATE.water||{}),waterSettings:STATE.waterSettings};
  days.forEach(function(day){
    var key=day&&day.date;if(typeof key!=='string'||!_dailyBasicsValidDate(key)||key<DAILY_BASICS_EFFECTIVE_DATE||key>today)return;
    var before=seen[key]||{},record={},changed=false;
    if(Number.isInteger(day.steps)&&day.steps>0){
      record.steps=day.steps;var steps=(draft.dailyCheckIns[key]||{}).steps;
      if(before.steps!==day.steps&&day.steps>(Number.isInteger(steps)?steps:0)){var built=buildDailyCheckInCandidate(draft,key,{steps:day.steps});if(built){draft=built.state;stepsChanged=changed=true}}
    }
    if(Number.isInteger(day.waterMl)&&day.waterMl>0){
      record.waterMl=day.waterMl;
      if(before.waterMl!==day.waterMl&&day.waterMl>waterMlForDate(key,waterDraft)&&setDailyWaterMlCandidate(waterDraft,key,day.waterMl))waterChanged=changed=true;
    }
    nextSeen[key]=record;if(changed)dateKeys.push(key);
  });
  if(dateKeys.length){
    var snapshot=_dailyBasicsClone(STATE),domains=[];
    if(stepsChanged){STATE.dailyCheckIns=draft.dailyCheckIns;STATE.habits=draft.habits;domains.push('dailyCheckIns','habits')}
    if(waterChanged){STATE.water=waterDraft.water;domains.push('water')}
    if(!saveStateOrRollback(snapshot,{suppressUndo:true}))return false;
    if(typeof emitLifeHubChange==='function')emitLifeHubChange({action:'health-copy',dateKeys:dateKeys,domains:domains,source:'daily-basics'});
  }
  try{localStorage.setItem(HEALTH_COPY_KEY,JSON.stringify(nextSeen))}catch(e){}
  return dateKeys.length>0;
}
// Only with the cloud copy loaded and no open sync choice on these records, and never under a field being typed in.
function _healthCopyReady(){
  if(typeof _syncReady==='undefined'||_syncReady!==true||_domainSnapshotLoaded!==true||_bootstrapCloudReadFailed===true||!_authUser)return false;
  if(['dailyCheckIns','habits','water'].some(function(domain){return !!(_syncConflicts&&_syncConflicts[domain])}))return false;
  var active=document.activeElement;return !(active&&/^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName));
}
function copySavedHealthDays(){
  if(typeof NOTIF_API==='undefined'||!NOTIF_API||_healthCopyBusy||!_healthCopyReady()||_healthCopyAt&&Date.now()-_healthCopyAt<HEALTH_COPY_INTERVAL_MS)return Promise.resolve(false);
  _healthCopyBusy=true;_healthCopyAt=Date.now();
  // A failed read changes nothing and shows nothing; the next visit tries again.
  return lifeHubApiFetch(NOTIF_API+'/api/health-days').then(function(response){if(!response.ok)throw new Error('Health days HTTP '+response.status);return response.json()}).then(function(body){
    if(!_healthCopyReady()){_healthCopyAt=0;return false}return applySavedHealthDays(body&&body.days);
  }).catch(function(){return false}).then(function(changed){_healthCopyBusy=false;return changed});
}
function refreshThenCopyHealthDays(){return _refreshFromCloud().then(function(refreshed){return refreshed?copySavedHealthDays():false})}
document.addEventListener('lifehub:ready',function(){setTimeout(copySavedHealthDays,0)});

function dailyBasicsStatus(dateKey){
  var key=dateKey||localDateKey(new Date());if(!_dailyBasicsValidDate(key))return null;if(key<DAILY_BASICS_EFFECTIVE_DATE)return {date:key,applicable:false,rows:[]};
  var check=(STATE.dailyCheckIns||{})[key]||{},managed=resolveManagedStepsHabit(STATE,{create:false}),habit=managed.ok&&managed.habit,manual=!!(habit&&habit.logProvenance&&habit.logProvenance[key]&&habit.logProvenance[key].manual===true),steps=Number.isInteger(check.steps)?check.steps:0;
  var model=typeof movementDayStatus==='function'?movementDayStatus(key):null,occurrence=model&&model.occurrence||(typeof currentWorkoutOccurrence==='function'?currentWorkoutOccurrence(key):null),legacySession=occurrence&&STATE.trainingSessions&&STATE.trainingSessions[occurrence.id],legacyDone=!!(legacySession&&typeof workoutSessionMatchesOccurrence==='function'&&workoutSessionMatchesOccurrence(legacySession)&&legacySession.status==='completed'&&legacySession.manualCompletion===true&&legacySession.qualifies===true&&legacySession.code!=='REST-SAFETY'),fixedCompletion=typeof plannedWorkoutCompletion==='function'&&key>='2026-11-23'?plannedWorkoutCompletion(key):null,workoutDone=fixedCompletion?fixedCompletion.complete:legacyDone;
  var waterMl=waterMlForDate(key);
  return {date:key,applicable:true,rows:[
    {id:'steps',label:'Steps',done:steps>=DAILY_STEPS_TARGET,status:steps>=DAILY_STEPS_TARGET?'Complete':steps.toLocaleString()+' of 8,000',target:DAILY_STEPS_TARGET,value:steps,action:'steps'},
    {id:'workout',label:'Movement',done:workoutDone,status:model?model.label:workoutDone?'Complete':occurrence?occurrence.label:'Not available',target:occurrence&&occurrence.label||'',optional:!!(model&&model.optional),action:'workout'},
    {id:'water',label:'Water',done:waterMl>=DAILY_WATER_TARGET_ML,status:waterMl>=DAILY_WATER_TARGET_ML?'Complete':waterMl.toLocaleString()+' of 2,000 ml',target:DAILY_WATER_TARGET_ML,value:waterMl,action:'water'}
  ]};
}
function dailyBasicsAction(id,key){if(id==='steps')return "openWinterArcSteps('"+key+"')";if(id==='workout')return "openWinterArcWorkout('"+key+"')";return "openWinterArcWater('"+key+"')"}
function renderDailyBasicsCard(dateKey,options){var model=dailyBasicsStatus(dateKey),key=model&&model.date||dateKey;if(!model)return '';var rows=options&&options.hideWorkout?model.rows.filter(function(row){return row.id!=='workout'}):model.rows;var html='<section class="card planner-card daily-basics-card" id="planner-daily-basics-card" aria-labelledby="daily-basics-title"><div class="planner-card-head"><h2 class="planner-card-title" id="daily-basics-title">Daily Basics</h2></div>';if(!model.applicable)return html+'<p class="daily-basics-note">Daily Basics starts 2 November 2026.</p></section>';var quickWater=!!(options&&options.quickWater),glassesNow=Number((STATE.water||{})[key]||0);html+='<div class="daily-basics-list">'+rows.map(function(row){var plus=quickWater&&row.id==='water'&&key===localDateKey(new Date())?'<button type="button" class="daily-basics-plus" data-planner-control="water:plus" onclick="logWaterGlass('+(glassesNow+1)+')" aria-label="Add one glass of water">+1 glass</button>':'';return (plus?'<div class="daily-basics-rowline">':'')+'<button type="button" class="daily-basics-row'+(row.done?' done':'')+'" data-daily-basic="'+row.id+'" onclick="'+dailyBasicsAction(row.id,key)+'" aria-label="'+escapeHtml(row.label+', '+row.status)+'"><span class="daily-basics-icon" aria-hidden="true">'+(row.done?'✓':row.id==='steps'?'👟':row.id==='workout'?'✨':'💧')+'</span><span class="daily-basics-copy"><strong>'+escapeHtml(row.label)+'</strong><small>'+escapeHtml(row.status)+'</small></span><span class="daily-basics-state">'+(row.done?'Done':'')+'</span></button>'+(plus?plus+'</div>':'')}).join('')+'</div></section>';return html}
