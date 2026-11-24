// ============================================================
// REVISIONED DOMAIN PERSISTENCE
// ============================================================
var LIFEHUB_SCHEMA_VERSION=8;
var LIFEHUB_QUEUE_KEY='lifehub_sync_queue_v2';
var LIFEHUB_CONFLICT_KEY='lifehub_sync_conflicts_v2';
var LIFEHUB_META_KEY='lifehub_local_meta_v2';
var LIFEHUB_CLIENT_KEY='lifehub_client_id_v1';
var LIFEHUB_JOURNAL_HEAD_KEY='lifehub_journal_head_v1';
var LIFEHUB_JOURNAL_SLOT_KEYS=['lifehub_journal_generation_0_v1','lifehub_journal_generation_1_v1'];
var LIFEHUB_MAX_STATE_BYTES=4*1024*1024;
var LIFEHUB_MAX_DOMAIN_BYTES=700*1024;
var LIFEHUB_MAX_IMPORT_BYTES=5*1024*1024;
var _domainRevisions={};
var _domainExists={};
var _cloudData={};
var _localSnapshots={};
var _pendingDomains={};
var _syncConflicts={};
var _syncReady=false;
var _syncWriting=false;
var _domainSnapshotLoaded=false;
var _bootstrapCloudReadFailed=false;
var _bootstrapDirtyDomains={};
var _capturedUndo=null;
var _undoRecord=null;
var _storageIssue=false;
var _storageMessage='';
var _cloudIssue=null;
var _syncRetryTimer=null;
var _syncRetryAttempt=0;
var _syncRetryMaxMs=60000;
var _clientId=_loadClientId();

function _loadClientId(){
  try{var id=localStorage.getItem(LIFEHUB_CLIENT_KEY);if(id)return id;id='web-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);localStorage.setItem(LIFEHUB_CLIENT_KEY,id);return id}catch(e){return 'web-session-'+Math.random().toString(36).slice(2,10)}
}
function _clone(value){return value===undefined?undefined:JSON.parse(JSON.stringify(value))}
function _byteLength(value){var text=typeof value==='string'?value:JSON.stringify(value);try{return new Blob([text]).size}catch(e){return unescape(encodeURIComponent(text)).length}}
function _stable(value){
  if(value===null||typeof value!=='object')return JSON.stringify(value);
  if(Array.isArray(value))return '['+value.map(_stable).join(',')+']';
  return '{'+Object.keys(value).sort().map(function(k){return JSON.stringify(k)+':'+_stable(value[k])}).join(',')+'}'
}
function _same(a,b){return _stable(a)===_stable(b)}
function _validDomainName(name){return /^[A-Za-z_$][A-Za-z0-9_$-]{0,99}$/.test(name)&&name.indexOf('/')===-1&&name!=='__proto__'&&name!=='prototype'&&name!=='constructor'}
function _timestampText(value){try{if(value&&typeof value.toDate==='function')return value.toDate().toISOString();if(value)return new Date(value).toISOString()}catch(e){}return null}
function _domainKeys(state){return state&&typeof state==='object'?Object.keys(state).filter(_validDomainName):[]}
function _isPlainRecord(value){if(!value||typeof value!=='object'||Array.isArray(value))return false;var proto=Object.getPrototypeOf(value);return proto===Object.prototype||proto===null}
function _localDayKeyNow(){var d=new Date();var m=String(d.getMonth()+1).padStart(2,'0');var day=String(d.getDate()).padStart(2,'0');return d.getFullYear()+'-'+m+'-'+day}
function _validDateKey(value){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  var parts=value.split('-'),date=new Date(+parts[0],+parts[1]-1,+parts[2]);
  return date.getFullYear()===+parts[0]&&date.getMonth()===+parts[1]-1&&date.getDate()===+parts[2];
}
var LIFEHUB_HABIT_INTEGRATIONS={
  'lifehub.steps.8000':true,
  'lifehub.steps.10000':true,
  'lifehub.workout.any':true,
  'lifehub.workout.hyrox':true,
  'lifehub.run.any':true,
  'lifehub.skincare.am':true,
  'lifehub.skincare.pm':true
};
function _validHabitSourceKey(value){
  if(typeof value!=='string')return false;
  var challenge=/^challenge:winter-arc-75-me-v1__(steps|workout)__(\d{4}-\d{2}-\d{2})$/.exec(value);if(challenge)return _validDateKey(challenge[2]);
  var basics=/^basics:steps__(\d{4}-\d{2}-\d{2})$/.exec(value);if(basics)return _validDateKey(basics[1]);
  return /^(workout|run|skincare):[A-Za-z0-9_-]{1,100}$/.test(value);
}
function _habitProvenancePresent(entry){
  if(!_isPlainRecord(entry))return false;
  if(entry.manual===true)return true;
  return _isPlainRecord(entry.sources)&&Object.keys(entry.sources).some(function(key){return entry.sources[key]===true});
}
function _normalizeHabitProvenance(h){
  var changed=false;
  if(h.integrationKeys===undefined){h.integrationKeys=[];changed=true}
  if(Array.isArray(h.integrationKeys)){
    var unique=[];h.integrationKeys.forEach(function(key){if(unique.indexOf(key)===-1)unique.push(key)});
    if(!_same(unique,h.integrationKeys)){h.integrationKeys=unique;changed=true}
  }
  if(h.logProvenance===undefined){h.logProvenance={};changed=true}
  if(h.provenanceVersion===undefined){h.provenanceVersion=1;changed=true}
  if(!_isPlainRecord(h.logs)||!_isPlainRecord(h.logProvenance))return changed;
  Object.keys(h.logs).forEach(function(dateKey){
    if(h.logs[dateKey]===false){delete h.logs[dateKey];changed=true;return}
    if(h.logs[dateKey]===true&&_validDateKey(dateKey)&&!_habitProvenancePresent(h.logProvenance[dateKey])){
      h.logProvenance[dateKey]={manual:true,sources:{}};changed=true;
    }
  });
  Object.keys(h.logProvenance).forEach(function(dateKey){
    var entry=h.logProvenance[dateKey];if(!_isPlainRecord(entry))return;
    if(entry.manual===false){delete entry.manual;changed=true}
    if(entry.sources===undefined){entry.sources={};changed=true}
    if(_isPlainRecord(entry.sources))Object.keys(entry.sources).forEach(function(sourceKey){if(entry.sources[sourceKey]===false){delete entry.sources[sourceKey];changed=true}});
    if(!_habitProvenancePresent(entry)){
      delete h.logProvenance[dateKey];
      if(h.logs[dateKey]===true)delete h.logs[dateKey];
      changed=true;return;
    }
    if(h.logs[dateKey]!==true){h.logs[dateKey]=true;changed=true}
  });
  return changed;
}
function normalizeLifeHubHabits(state){
  if(!state||!Array.isArray(state.habits))return false;
  var changed=false,today=_localDayKeyNow();
  state.habits.forEach(function(h,index){
    if(!_isPlainRecord(h))return;
    if(h.id===undefined){h.id=typeof g==='function'?g():'habit-'+Date.now().toString(36)+'-'+index;changed=true}
    if(typeof h.name==='string'&&h.name!==h.name.trim()){h.name=h.name.trim();changed=true}
    if(h.freq===undefined){h.freq='daily';changed=true}
    if(typeof h.freq==='string'&&h.freq!==h.freq.trim().toLowerCase()){h.freq=h.freq.trim().toLowerCase();changed=true}
    if(h.freq==='bi-monthly'){h.freq='fortnightly';changed=true}
    if(h.badge===undefined){h.badge='per';changed=true}
    if(h.icon===undefined){h.icon='';changed=true}
    if(h.note===undefined){h.note='';changed=true}
    if(h.anchor===undefined){h.anchor=typeof autoSuggestAnchor==='function'?autoSuggestAnchor(h.name):'anytime';changed=true}
    if(h.logs===undefined){h.logs={};changed=true}
    if(h.lifecycle===undefined){h.lifecycle={version:1,inactivePeriods:[]};changed=true}
    if(_normalizeHabitProvenance(h))changed=true;
    var trueLogKeys=_isPlainRecord(h.logs)?Object.keys(h.logs).filter(function(key){return h.logs[key]===true&&_validDateKey(key)}).sort():[];
    if(h.startDate===undefined){h.startDate=trueLogKeys.length?trueLogKeys[0]:today;changed=true}
    else if(_validDateKey(h.startDate)&&trueLogKeys.length&&trueLogKeys[0]<h.startDate){h.startDate=trueLogKeys[0];changed=true}
  });
  return changed;
}
function _validateHabitRecords(habits,add,state){
  if(!Array.isArray(habits))return;
  if(habits.length>500)add('state.habits','cannot contain more than 500 habits');
  var ids=Object.create(null),allowedBadges={fit:true,fin:true,car:true,per:true},allowedAnchors={morning:true,midday:true,evening:true,anytime:true};
  habits.forEach(function(h,index){
    var path='state.habits['+index+']';
    if(!_isPlainRecord(h)){add(path,'must be a plain object');return}
    if(typeof h.id!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(h.id))add(path+'.id','must be 1–80 letters, numbers, underscores, or dashes');
    else if(ids[h.id])add(path+'.id','must be unique');else ids[h.id]=true;
    if(typeof h.name!=='string'||!h.name.trim())add(path+'.name','is required');else if(h.name.length>120)add(path+'.name','cannot exceed 120 characters');
    var freq=typeof h.freq==='string'?h.freq.toLowerCase():'';
    if(!/^(daily|weekly|fortnightly|monthly|[1-7]x\/week)$/.test(freq))add(path+'.freq','must be daily, weekly, 1–7x/week, fortnightly, or monthly');
    if(typeof h.badge!=='string'||!allowedBadges[h.badge])add(path+'.badge','has an unknown category');
    if(typeof h.anchor!=='string'||!allowedAnchors[h.anchor])add(path+'.anchor','has an unknown time anchor');
    if(typeof h.icon!=='string'||h.icon.length>32)add(path+'.icon','must be text up to 32 characters');
    if(typeof h.note!=='string'||h.note.length>500)add(path+'.note','must be text up to 500 characters');
    if(!_isPlainRecord(h.lifecycle))add(path+'.lifecycle','must be an object');
    else{
      Object.keys(h.lifecycle).forEach(function(key){if(key!=='version'&&key!=='inactivePeriods')add(path+'.lifecycle.'+key,'is not supported')});
      if(h.lifecycle.version!==1)add(path+'.lifecycle.version','must be version 1');
      if(!Array.isArray(h.lifecycle.inactivePeriods))add(path+'.lifecycle.inactivePeriods','must be an array');
      else{
        var ranges=h.lifecycle.inactivePeriods,previous=null,openCount=0;
        if(ranges.length>200)add(path+'.lifecycle.inactivePeriods','cannot contain more than 200 ranges');
        ranges.forEach(function(range,rangeIndex){
          var rangePath=path+'.lifecycle.inactivePeriods['+rangeIndex+']';
          if(!_isPlainRecord(range)){add(rangePath,'must be an object');return}
          Object.keys(range).forEach(function(key){if(key!=='kind'&&key!=='from'&&key!=='to')add(rangePath+'.'+key,'is not supported')});
          if(range.kind!=='paused'&&range.kind!=='archived')add(rangePath+'.kind','must be paused or archived');
          if(!_validDateKey(range.from))add(rangePath+'.from','must be a valid YYYY-MM-DD date');
          if(range.to!==null&&!_validDateKey(range.to))add(rangePath+'.to','must be null or a valid YYYY-MM-DD date');
          if(_validDateKey(range.from)&&range.to!==null&&_validDateKey(range.to)&&range.to<=range.from)add(rangePath+'.to','must be after from');
          if(range.to===null)openCount++;
          if(previous&&_validDateKey(previous.from)&&_validDateKey(range.from)){
            if(previous.to===null)add(rangePath+'.from','cannot follow an open range');
            else if(_validDateKey(previous.to)&&range.from<previous.to)add(rangePath+'.from','must not overlap the previous range');
          }
          previous=range;
        });
        if(openCount>1)add(path+'.lifecycle.inactivePeriods','can contain at most one open range');
      }
    }
    if(!_validDateKey(h.startDate))add(path+'.startDate','must be a valid YYYY-MM-DD date');
    if(h.provenanceVersion!==1)add(path+'.provenanceVersion','must be version 1');
    if(!Array.isArray(h.integrationKeys))add(path+'.integrationKeys','must be an array');
    else{
      if(h.integrationKeys.length>5)add(path+'.integrationKeys','cannot contain more than 5 links');
      h.integrationKeys.forEach(function(key,keyIndex){if(typeof key!=='string'||!LIFEHUB_HABIT_INTEGRATIONS[key])add(path+'.integrationKeys['+keyIndex+']','has an unknown integration')});
    }
    if(!_isPlainRecord(h.logs)){add(path+'.logs','must be an object of date completions');return}
    if(!_isPlainRecord(h.logProvenance)){add(path+'.logProvenance','must be an object');return}
    var logKeys=Object.keys(h.logs);if(logKeys.length>5000)add(path+'.logs','has too many completion dates');
    logKeys.forEach(function(key){
      if(!_validDateKey(key))add(path+'.logs.'+key,'must use a valid YYYY-MM-DD date');
      else if(_validDateKey(h.startDate)&&key<h.startDate)add(path+'.logs.'+key,'cannot be before the habit start date');
      if(h.logs[key]!==true)add(path+'.logs.'+key,'must be true or omitted');
      if(!_habitProvenancePresent(h.logProvenance[key]))add(path+'.logs.'+key,'must have completion provenance');
    });
    var provenanceKeys=Object.keys(h.logProvenance);if(provenanceKeys.length>5000)add(path+'.logProvenance','has too many completion dates');
    provenanceKeys.forEach(function(dateKey){
      var entry=h.logProvenance[dateKey],entryPath=path+'.logProvenance.'+dateKey;
      if(!_validDateKey(dateKey))add(entryPath,'must use a valid YYYY-MM-DD date');
      else if(_validDateKey(h.startDate)&&dateKey<h.startDate)add(entryPath,'cannot be before the habit start date');
      if(!_isPlainRecord(entry)){add(entryPath,'must be an object');return}
      Object.keys(entry).forEach(function(key){if(key!=='manual'&&key!=='sources')add(entryPath+'.'+key,'is not supported')});
      if(entry.manual!==undefined&&entry.manual!==true)add(entryPath+'.manual','must be true or omitted');
      if(!_isPlainRecord(entry.sources)){add(entryPath+'.sources','must be an object');return}
      var sourceKeys=Object.keys(entry.sources);if(sourceKeys.length>50)add(entryPath+'.sources','has too many sources');
      sourceKeys.forEach(function(sourceKey){
        if(!_validHabitSourceKey(sourceKey)){add(entryPath+'.sources.'+sourceKey,'has an invalid source key');return}
        if(entry.sources[sourceKey]!==true)add(entryPath+'.sources.'+sourceKey,'must be true or omitted');
        var basics=/^basics:steps__(\d{4}-\d{2}-\d{2})$/.exec(sourceKey);if(!basics)return;
        if(basics[1]!==dateKey||dateKey<'2026-11-02')add(entryPath+'.sources.'+sourceKey,'must match its post-transition provenance date');
        if(state&&state.__dailyBasicsV1===true){var owner=h.id==='steps-towards-10k-v1'||h.managedBy==='lifehub'&&h.managedHabitKey==='daily-basics.steps';if(!owner)add(entryPath+'.sources.'+sourceKey,'is allowed only on the managed Steps habit');var steps=state.dailyCheckIns&&state.dailyCheckIns[dateKey]&&state.dailyCheckIns[dateKey].steps;if(!Number.isInteger(steps)||steps<8000)add(entryPath+'.sources.'+sourceKey,'requires at least 8,000 numeric steps for the same date')}
      });
      if(!_habitProvenancePresent(entry))add(entryPath,'must contain a manual or source completion');
      if(h.logs[dateKey]!==true)add(entryPath,'must project to logs');
    });
  });
}
function validateHabitDomainData(data){
  var holder={habits:_clone(data)};normalizeLifeHubHabits(holder);var errors=[];
  function add(path,message){if(errors.length<12)errors.push(path+': '+message)}
  if(!Array.isArray(holder.habits))add('state.habits','expected array');else _validateHabitRecords(holder.habits,add,holder);
  return {ok:errors.length===0,errors:errors,data:holder.habits};
}

function _validateChallengeRecords(challenges,habits,add,winterHabitIntegrationV2){
  if(!_isPlainRecord(challenges))return;
  var legacyHabitKeys=['steps','movement','duolingo','manna','food','alcohol','career'];
  var winterRuleIds=['steps','workout','water','duolingo','reading','manna','alcohol','eating'];
  var habitIds=Object.create(null);(Array.isArray(habits)?habits:[]).forEach(function(h){if(h&&typeof h.id==='string')habitIds[h.id]=true});
  Object.keys(challenges).forEach(function(id){
    var challenge=challenges[id],path='state.challenges.'+id;
    if(!_isPlainRecord(challenge)){add(path,'must be a plain object');return}
    if(challenge.id!==id)add(path+'.id','must match its challenge key');
    if(typeof challenge.title!=='string'||!challenge.title.trim()||challenge.title.length>120)add(path+'.title','must be 1–120 characters');
    if(!_validDateKey(challenge.startDate))add(path+'.startDate','must be a valid YYYY-MM-DD date');
    if(!_validDateKey(challenge.endDate))add(path+'.endDate','must be a valid YYYY-MM-DD date');
    if(_validDateKey(challenge.startDate)&&_validDateKey(challenge.endDate)){
      var a=challenge.startDate.split('-').map(Number),b=challenge.endDate.split('-').map(Number);
      var span=Math.round((Date.UTC(b[0],b[1]-1,b[2])-Date.UTC(a[0],a[1]-1,a[2]))/86400000)+1;
      if(span!==75)add(path+'.endDate','must make the challenge exactly 75 inclusive days');
    }
    if(challenge.continuation!=='continue')add(path+'.continuation','must be continue');
    if(!Number.isFinite(challenge.waterTargetMl)||challenge.waterTargetMl<=0)add(path+'.waterTargetMl','must be a positive number');
    if(!Number.isFinite(challenge.waterGlassMl)||challenge.waterGlassMl<=0)add(path+'.waterGlassMl','must be a positive number');
    if(challenge.definitionVersion===1&&challenge.planId==='winter-arc-75-me-2026'){
      if(challenge.startDate!=='2026-10-05'||challenge.endDate!=='2026-12-18')add(path+'.startDate','must match the immutable Winter Arc dates');
      if(challenge.planVersion!==1)add(path+'.planVersion','must be 1');
      if(!Array.isArray(challenge.ruleIds)||challenge.ruleIds.length!==8||new Set(challenge.ruleIds).size!==8||winterRuleIds.some(function(rule){return challenge.ruleIds.indexOf(rule)===-1}))add(path+'.ruleIds','must contain the eight Winter Arc rules exactly once');
      if(!_isPlainRecord(challenge.habitIds))add(path+'.habitIds','must be an object');
      else ['duolingo','manna'].concat(winterHabitIntegrationV2?['steps']:[]).forEach(function(key){var value=challenge.habitIds[key];if(typeof value!=='string'||!habitIds[value])add(path+'.habitIds.'+key,'must reference an existing habit')});
      return;
    }
    if(!_isPlainRecord(challenge.habitIds))add(path+'.habitIds','must be an object');
    else{
      var references=[];
      legacyHabitKeys.forEach(function(key){
        var value=challenge.habitIds[key];
        if(typeof value!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(value))add(path+'.habitIds.'+key,'must reference a valid habit id');
        else{references.push(value);if(!habitIds[value])add(path+'.habitIds.'+key,'must reference an existing habit')}
      });
      if(new Set(references).size!==references.length)add(path+'.habitIds','must reference seven distinct habits');
    }
  });
}

function _containsRetiredTimerField(value){if(!value||typeof value!=='object')return false;if(Array.isArray(value))return value.some(_containsRetiredTimerField);return Object.keys(value).some(function(key){return ['sessionTimer','restTimer','timerAnchorMs','heartbeatMs','elapsedBeforeSec'].indexOf(key)!==-1||_containsRetiredTimerField(value[key])})}
function _validateRecurringSession(session,id,path,add){
  var revision=session.planContentRevision,baseCode=session.code==='REC-SAFETY'||session.code==='REST-SAFETY'?session.originalCode:session.code,occurrence=null;if(revision==='R2'&&typeof rotationOccurrence==='function'&&_validDateKey(session.date))occurrence=rotationOccurrence(session.date,baseCode);else if(revision==='R1'&&typeof recurringWorkoutOccurrence==='function'&&_validDateKey(session.date)&&session.date<'2026-11-16')occurrence=recurringWorkoutOccurrence(session.date);else{add(path+'.planContentRevision','must be R1 or R2');return}if(!occurrence){add(path+'.date','must resolve to its revision-specific recurring workout');return}
  if(session.id!==id||session.id!==occurrence.id||session.occurrenceId!==occurrence.id)add(path+'.id','must match the recurring occurrence identity');if(session.planVersion!==1||session.planContentRevision!==revision)add(path+'.planContentRevision','must match its historical revision');if(_containsRetiredTimerField(session))add(path,'must not contain timer fields');if(!Number.isFinite(Number(session.durationSec))||Number(session.durationSec)<0)add(path+'.durationSec','must be non-negative');
  if(['planned','in-progress','completed'].indexOf(session.status)===-1)add(path+'.status','is invalid');var rest=session.code==='REST-SAFETY'&&session.kind==='rest'&&session.qualifies===false,recovery=session.code==='REC-SAFETY'&&session.kind==='recovery'&&session.qualifies===true,raw=session.code===occurrence.code&&session.kind===occurrence.kind&&session.qualifies===true;if(!rest&&!recovery&&!raw)add(path+'.code','must match the recurring workout or an allowed safety choice');
  if(session.status==='planned'){
    if(session.startedAt!==undefined||session.completedAt!==undefined||session.manualCompletion!==undefined)add(path+'.startedAt','planned workouts cannot carry start or completion timestamps');
  }else if(session.status==='in-progress'){
    if(typeof session.startedAt!=='string'||isNaN(Date.parse(session.startedAt)))add(path+'.startedAt','in-progress workouts require a valid start time');
    if(session.completedAt!==undefined||session.manualCompletion!==undefined)add(path+'.completedAt','in-progress workouts cannot carry completion data');
  }else if(session.status==='completed'){
    if(session.manualCompletion!==true)add(path+'.manualCompletion','explicit completion is required');
    if(typeof session.startedAt!=='string'||typeof session.completedAt!=='string'||isNaN(Date.parse(session.startedAt))||isNaN(Date.parse(session.completedAt))||Date.parse(session.completedAt)<Date.parse(session.startedAt))add(path+'.completedAt','must follow a valid start time');
  }
  if(rest){if(session.label!=='Full rest'||session.originalCode!==occurrence.code||session.lockedBySafety!=='rest')add(path+'.code','must preserve the exact Full Rest safety identity');if(session.status==='completed')add(path+'.status','Full Rest cannot be completed');if((session.exercises||[]).length||session.blockLogs!==undefined)add(path+'.exercises','Full Rest cannot contain workout logs');return}
  if(typeof workoutSessionMatchesOccurrence==='function'&&!workoutSessionMatchesOccurrence(session))add(path,'does not match the exact recurring prescription');
  if(session.loggingVersion===2){if(!Array.isArray(session.exercises))add(path+'.exercises','must be an array');else session.exercises.forEach(function(exercise,index){var exercisePath=path+'.exercises['+index+']';if(exercise.effort!==null&&exercise.effort!==undefined&&['Easy','Good','Hard','Max'].indexOf(exercise.effort)===-1)add(exercisePath+'.effort','must use Easy, Good, Hard, or Max');(exercise.sets||[]).forEach(function(set,setIndex){if(set.effort!==undefined)add(exercisePath+'.sets['+setIndex+'].effort','is not allowed in v75 sessions')})})}else if(session.loggingVersion!==undefined)add(path+'.loggingVersion','must be version 2 when present');
}

function _validateWinterArcDomains(state,add){
  if(_isPlainRecord(state.dailyCheckIns))Object.keys(state.dailyCheckIns).forEach(function(key){
    var row=state.dailyCheckIns[key],path='state.dailyCheckIns.'+key;if(!_validDateKey(key)){add(path,'key must be a valid date');return}if(!_isPlainRecord(row)){add(path,'must be an object');return}
    if(row.date!==undefined&&row.date!==key)add(path+'.date','must match its date key');
    [['hipPain',0,10],['sleepHours',0,24],['steps',0,200000],['proteinG',0,1000],['calories',0,20000]].forEach(function(rule){var v=row[rule[0]];if(v!==undefined&&(!Number.isFinite(v)||v<rule[1]||v>rule[2]))add(path+'.'+rule[0],'is outside its allowed range')});
    if(key>='2026-11-02'&&row.steps!==undefined&&!Number.isInteger(row.steps))add(path+'.steps','must be a whole number');
    if(row.alcoholState!==undefined&&['none','special-occasion','outside-plan'].indexOf(row.alcoholState)===-1)add(path+'.alcoholState','is invalid');
    if(row.balancedPortionsConfirmed!==undefined&&typeof row.balancedPortionsConfirmed!=='boolean')add(path+'.balancedPortionsConfirmed','must be boolean');
    if(row.manualConfirmations!==undefined){if(!_isPlainRecord(row.manualConfirmations))add(path+'.manualConfirmations','must be an object');else{Object.keys(row.manualConfirmations).forEach(function(ruleId){if(['reading','workout','eating'].indexOf(ruleId)===-1)add(path+'.manualConfirmations.'+ruleId,'is not supported');else if(row.manualConfirmations[ruleId]!==true)add(path+'.manualConfirmations.'+ruleId,'must be true or omitted')})}}
    if(row.plannedWorkoutCompleted!==undefined&&(key<'2026-11-23'||row.plannedWorkoutCompleted!==true))add(path+'.plannedWorkoutCompleted','must be true or omitted on or after 23 November 2026');
    if(row.sessionChoice!==undefined&&['recovery','rest','minimum'].indexOf(row.sessionChoice)===-1)add(path+'.sessionChoice','must be recovery, rest or minimum');
  });
  if(_isPlainRecord(state.trainingSessions))Object.keys(state.trainingSessions).forEach(function(id){
    var session=state.trainingSessions[id],path='state.trainingSessions.'+id;if(!_isPlainRecord(session)){add(path,'must be an object');return}if(session.id!==id)add(path+'.id','must match its occurrence key');if(!_validDateKey(session.date))add(path+'.date','must be a valid date');if(session.planId==='daily-basics-recurring-2026'){_validateRecurringSession(session,id,path,add);return}if(session.planId!=='winter-arc-75-me-2026'||session.planVersion!==1)add(path+'.planId','must reference Winter Arc v1');if(['planned','in-progress','completed'].indexOf(session.status)===-1)add(path+'.status','is invalid');if(!Array.isArray(session.exercises))add(path+'.exercises','must be an array');if(!Number.isFinite(Number(session.durationSec))||Number(session.durationSec)<0)add(path+'.durationSec','must be non-negative');
    if(session.planContentRevision!==undefined&&['1.1','1.2','1.3','1.4'].indexOf(session.planContentRevision)===-1)add(path+'.planContentRevision','is not supported');
    var canonical=typeof winterArcOccurrenceForSession==='function'&&_validDateKey(session.date)?winterArcOccurrenceForSession(session):null;if(!canonical)add(path+'.date','must fall inside the Winter Arc block and match its content revision');else if(id!==canonical.id)add(path+'.id','must be the deterministic occurrence id for its content revision');
    if(session.occurrenceId!==id)add(path+'.occurrenceId','must match the deterministic occurrence id');
    var rawVariant=canonical&&session.code===canonical.code&&session.kind===canonical.kind&&session.qualifies===true,recoveryVariant=canonical&&session.code==='REC-SAFETY'&&session.kind==='recovery'&&session.qualifies===true,restVariant=canonical&&session.code==='REST-SAFETY'&&session.kind==='rest'&&session.qualifies===false;
    if(canonical&&!rawVariant&&!recoveryVariant&&!restVariant)add(path+'.code','must be a canonical or safety-override variant for its content revision');
    if((recoveryVariant||restVariant)&&(!Array.isArray(session.exercises)||session.exercises.length!==0))add(path+'.exercises','safety override sessions cannot retain active planned exercises');
    if(session.status==='completed'&&(typeof session.startedAt!=='string'||typeof session.completedAt!=='string'))add(path+'.completedAt','completed sessions require start and completion timestamps');
    var expectedDefs=[],canonicalExerciseDefs={},enforceCurrentContent=canonical&&canonical.planContentRevision==='1.4';if(canonical&&rawVariant&&enforceCurrentContent){expectedDefs=canonical.exercises||[];expectedDefs.forEach(function(def){canonicalExerciseDefs[def.id]=def});if(!Array.isArray(session.exercises)||session.exercises.length!==expectedDefs.length)add(path+'.exercises','must contain every scheduled exercise')}
    var exerciseIds={},setIds={};
    (Array.isArray(session.exercises)?session.exercises:[]).forEach(function(ex,ei){var ep=path+'.exercises['+ei+']';if(!_isPlainRecord(ex)||typeof ex.id!=='string'||typeof ex.exerciseId!=='string'){add(ep,'must have stable IDs');return}if(ex.id!==id+'__'+ex.exerciseId)add(ep+'.id','must be deterministic');if(exerciseIds[ex.exerciseId])add(ep+'.exerciseId','must be unique');exerciseIds[ex.exerciseId]=true;var scheduledDef=enforceCurrentContent&&canonical&&canonical.exercises&&(canonical.exercises||[]).find(function(def){return def.id===ex.exerciseId}),allowed=!enforceCurrentContent||!!scheduledDef;if(!allowed)add(ep+'.exerciseId','is not part of the scheduled occurrence');if(enforceCurrentContent&&scheduledDef&&scheduledDef.mode==='ladder'){var maxRung=Math.max(1,Number(scheduledDef.rungs||7));if(!Number.isFinite(Number(ex.rung))||Number(ex.rung)<1||Number(ex.rung)>maxRung)add(ep+'.rung','must be within the exercise ladder');if(ex.nextRung!==undefined&&(Number(ex.nextRung)<1||Number(ex.nextRung)>maxRung))add(ep+'.nextRung','must be within the exercise ladder')}var expectedDef=canonicalExerciseDefs[ex.exerciseId];if(expectedDef){var expectedSets=expectedDef.mode==='skill'?1:(expectedDef.fixedSets!==undefined?expectedDef.fixedSets:(expectedDef.phaseSets&&expectedDef.phaseSets[canonical.phase.key]!==undefined?expectedDef.phaseSets[canonical.phase.key]:canonical.phase.mainSets));if(!Array.isArray(ex.sets)||ex.sets.length<expectedSets||ex.sets.length>12)add(ep+'.sets','must keep the scheduled minimum and contain at most 12 sets')}if(!Array.isArray(ex.sets))add(ep+'.sets','must be an array');else if(ex.sets.length>12)add(ep+'.sets','can contain at most 12 sets');(Array.isArray(ex.sets)?ex.sets:[]).forEach(function(set,si){var sp=ep+'.sets['+si+']';if(!_isPlainRecord(set)||typeof set.id!=='string')add(sp,'must have a stable ID');else{if(set.id.indexOf(ex.id+'__')!==0||set.id.length>180||!/^[A-Za-z0-9_-]+$/.test(set.id))add(sp+'.id','must be a safe ID namespaced to its exercise');if(setIds[set.id])add(sp+'.id','must be unique');setIds[set.id]=true;if(set.pain!==undefined&&['None','Niggle','Stop'].indexOf(set.pain)===-1)add(sp+'.pain','is invalid');if(set.effort!==undefined&&['Easy','Right','Hard'].indexOf(set.effort)===-1)add(sp+'.effort','is invalid');if(set.done!==undefined&&typeof set.done!=='boolean')add(sp+'.done','must be boolean')}})});
  });
  if(_isPlainRecord(state.reading)){
    if(!_isPlainRecord(state.reading.sessions))add('state.reading.sessions','must be an object');
    else Object.keys(state.reading.sessions).forEach(function(id){var item=state.reading.sessions[id],path='state.reading.sessions.'+id;if(!_isPlainRecord(item)||item.id!==id)add(path,'must be an ID-keyed record');else{if(!_validDateKey(item.date))add(path+'.date','must be a valid date');if(['active','completed'].indexOf(item.status)===-1)add(path+'.status','is invalid');if(item.elapsedSec!==undefined&&(!Number.isFinite(item.elapsedSec)||item.elapsedSec<0))add(path+'.elapsedSec','must be non-negative')}});
    if(state.reading.activeSessionId!==null&&state.reading.activeSessionId!==undefined&&(!state.reading.sessions||!state.reading.sessions[state.reading.activeSessionId]))add('state.reading.activeSessionId','must reference a reading session');
  }
  if(_isPlainRecord(state.weeklyCheckIns))Object.keys(state.weeklyCheckIns).forEach(function(key){if(!_validDateKey(key)||new Date(key+'T12:00:00').getDay()!==1)add('state.weeklyCheckIns.'+key,'must use a Monday date key')});
  if(_isPlainRecord(state.water))Object.keys(state.water).forEach(function(key){var value=state.water[key];if(!_validDateKey(key))add('state.water.'+key,'must use a valid date');else if(!Number.isFinite(value)||value<0||value>100)add('state.water.'+key,'must be a finite non-negative glass-unit total')});
  if(_isPlainRecord(state.waterSettings)){if(state.waterSettings.target!==undefined&&(!Number.isInteger(state.waterSettings.target)||state.waterSettings.target<1||state.waterSettings.target>20))add('state.waterSettings.target','must be a whole number from 1 to 20');if(state.waterSettings.glassMl!==undefined&&(!Number.isInteger(state.waterSettings.glassMl)||state.waterSettings.glassMl<50||state.waterSettings.glassMl>2000))add('state.waterSettings.glassMl','must be a whole number from 50 to 2,000')}
  if(_isPlainRecord(state.cycle)){if(!Array.isArray(state.cycle.observedStarts))add('state.cycle.observedStarts','must be an array');else state.cycle.observedStarts.forEach(function(key){if(!_validDateKey(key))add('state.cycle.observedStarts','contains an invalid date')});if(!Array.isArray(state.cycle.estimates))add('state.cycle.estimates','must be an array')}
}

function _validateDailyBasicsState(state,add){
  if(!state||state.__dailyBasicsV1!==true)return;
  var managed=(state.habits||[]).filter(function(h){return h&&h.managedBy==='lifehub'&&h.managedHabitKey==='daily-basics.steps'}),linked=(state.habits||[]).filter(function(h){return h&&Array.isArray(h.integrationKeys)&&h.integrationKeys.indexOf('lifehub.steps.8000')!==-1});
  if(managed.length!==1)add('state.habits','must contain exactly one managed Daily Basics Steps habit');if(linked.length!==1||managed[0]&&linked[0]!==managed[0])add('state.habits','must link 8,000-step evidence only to the canonical managed Steps habit');
  var restIds={};Object.keys(state.trainingSessions||{}).forEach(function(id){var session=state.trainingSessions[id];if(session&&(session.planContentRevision==='R1'||session.planContentRevision==='R2')&&session.code==='REST-SAFETY')restIds[id]=true});(state.habits||[]).forEach(function(item,itemIndex){Object.keys(item&&item.logProvenance||{}).forEach(function(dateKey){Object.keys(item.logProvenance[dateKey].sources||{}).forEach(function(source){var match=/^workout:(.+)$/.exec(source);if(match&&restIds[match[1]])add('state.habits['+itemIndex+'].logProvenance.'+dateKey,'Full Rest cannot publish workout evidence')})})});
  var habit=managed[0];if(!habit)return;Object.keys(state.dailyCheckIns||{}).forEach(function(dateKey){if(dateKey<'2026-11-02')return;var steps=(state.dailyCheckIns[dateKey]||{}).steps,source=!!(habit.logProvenance&&habit.logProvenance[dateKey]&&habit.logProvenance[dateKey].sources&&habit.logProvenance[dateKey].sources['basics:steps__'+dateKey]===true);if((Number.isInteger(steps)&&steps>=8000)!==source)add('state.habits','must keep numeric Steps and same-date Basics provenance in sync')});
}

function _validV75Id(value){return typeof value==='string'&&/^[A-Za-z0-9_-]{1,120}$/.test(value)}
function _validateV75Domains(state,add,skipCrossDomainReferences){
  if(state.study&&state.study.version===2){var commitment=state.study.commitment;if(!_isPlainRecord(commitment)||commitment.startDate!=='2026-11-16'||commitment.endDate!=='2026-12-31'||commitment.targetPerWeek!==3||commitment.minimumMinutes!==30||commitment.time!=='14:00'||!Array.isArray(commitment.dueDays)||commitment.dueDays.join(',')!=='1,4,5')add('state.study.commitment','must match the temporary AWS study commitment')}
  (state.goals||[]).forEach(function(goal,index){if(!goal||goal.version!==2)return;var path='state.goals['+index+']';if(goal.type!=='annual'&&goal.type!=='quarterly')add(path+'.type','must be annual or quarterly');if(typeof goal.title!=='string'||!goal.title.trim()||goal.title.length>120)add(path+'.title','must be 1–120 characters');if(!Number.isInteger(goal.year)||goal.year<2000||goal.year>2200)add(path+'.year','must be a valid year');if(['On track','Needs attention','Paused','Complete'].indexOf(goal.status)===-1)add(path+'.status','is invalid');if(goal.type==='annual'){if(typeof goal.success!=='string'||!goal.success.trim()||goal.success.length>500)add(path+'.success','must describe success in 1–500 characters');if(typeof goal.primary!=='boolean')add(path+'.primary','must be boolean')}if(goal.type==='quarterly'){if(!/^Q[1-4]$/.test(goal.quarter))add(path+'.quarter','must be Q1–Q4');if(goal.annualGoalId!==null&&goal.annualGoalId!==undefined&&typeof goal.annualGoalId!=='string')add(path+'.annualGoalId','must be a goal id or null');if(goal.outcome!==null&&goal.outcome!==undefined&&(!_isPlainRecord(goal.outcome)||['Complete','Carry forward','Change','Let go'].indexOf(goal.outcome.kind)===-1))add(path+'.outcome','is invalid')}});
  var monthly=state.reviews&&state.reviews.monthly||{};Object.keys(monthly).forEach(function(key){var row=monthly[key],path='state.reviews.monthly.'+key;if(!row||row.version!==2)return;if(!/^\d{4}-\d{2}$/.test(key)||row.month!==key)add(path+'.month','must match its YYYY-MM key');['worked','blocked','change','matters'].forEach(function(field){if(typeof row[field]!=='string'||row[field].length>2000)add(path+'.'+field,'must be text up to 2,000 characters')})});
  var sessions=state.study&&state.study.sessions||{};Object.keys(sessions).forEach(function(id){var row=sessions[id],path='state.study.sessions.'+id;if(!row||row.version!==2)return;if(row.id!==id)add(path+'.id','must match its key');if(!_validDateKey(row.date)||row.date<'2026-11-16'||row.date>'2026-12-31')add(path+'.date','must be within the active study commitment');if(!Number.isInteger(row.minutes)||row.minutes<1||row.minutes>600)add(path+'.minutes','must be 1–600 actual minutes');if(row.note!==undefined&&(typeof row.note!=='string'||row.note.length>240))add(path+'.note','must be text up to 240 characters')});
  (state.reminders||[]).forEach(function(item,index){if(!item||['aws-study','skincare-am','skincare-pm','monthly-reset'].indexOf(item.id)===-1)return;var path='state.reminders['+index+']';if(typeof item.enabled!=='boolean')add(path+'.enabled','must be boolean');if(!_isPlainRecord(item.schedule)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(item.schedule.time||''))add(path+'.schedule','must contain a valid local time');if(item.id==='aws-study'&&(!Array.isArray(item.schedule.days)||item.schedule.days.some(function(day){return !Number.isInteger(day)||day<0||day>6})||item.startDate!=='2026-11-16'||item.endDate!=='2026-12-31'))add(path+'.schedule','must use valid study days and the study date boundaries');if(item.id==='monthly-reset'&&(item.schedule.type!=='monthly-last-weekday'||!Number.isInteger(item.schedule.weekday)||item.schedule.weekday<0||item.schedule.weekday>6))add(path+'.schedule','must use the last Sunday')});
  if(state.savingsDeposits!==undefined&&!Array.isArray(state.savingsDeposits))add('state.savingsDeposits','expected array');
  (Array.isArray(state.savingsDeposits)?state.savingsDeposits:[]).forEach(function(row,index){if(!row||typeof row.id!=='string'||typeof row.goalId!=='string'||!_validDateKey(row.date)||!Number.isFinite(row.amount)||row.amount<=0)add('state.savingsDeposits['+index+']','must be a valid positive dated transfer')});
  if(_isPlainRecord(state.paydayCheckIns))Object.keys(state.paydayCheckIns).forEach(function(key){var row=state.paydayCheckIns[key];if(!_validDateKey(key)||!_isPlainRecord(row)||row.date!==key)add('state.paydayCheckIns.'+key,'must be keyed by its local date')});
  var v75GoalIds={},annualGoalIds={},quarterGoalIds={};(state.goals||[]).forEach(function(goal,index){if(!goal||goal.version!==2)return;var path='state.goals['+index+']';if(!_validV75Id(goal.id))add(path+'.id','must be a safe stable ID');else if(v75GoalIds[goal.id])add(path+'.id','must be unique');else v75GoalIds[goal.id]=true;if(goal.type==='annual'&&_validV75Id(goal.id))annualGoalIds[goal.id]=true;if(goal.type==='quarterly'&&_validV75Id(goal.id))quarterGoalIds[goal.id]=true;if(goal.link!==undefined&&goal.link!==''&&(typeof goal.link!=='string'||goal.link.length>500||!/^https:\/\//i.test(goal.link)))add(path+'.link','must be an https:// link up to 500 characters');['why','checkIn','measurableTarget'].forEach(function(field){if(goal[field]!==undefined&&(typeof goal[field]!=='string'||goal[field].length>500))add(path+'.'+field,'must be text up to 500 characters')})});
  (state.goals||[]).forEach(function(goal,index){if(!goal||goal.version!==2||goal.type!=='quarterly')return;var path='state.goals['+index+']';if(goal.annualGoalId!==null&&goal.annualGoalId!==undefined&&(!_validV75Id(goal.annualGoalId)||!annualGoalIds[goal.annualGoalId]))add(path+'.annualGoalId','must reference an existing v75 annual goal');if(goal.carriedFromId!==undefined&&(!_validV75Id(goal.carriedFromId)||!quarterGoalIds[goal.carriedFromId]))add(path+'.carriedFromId','must reference an existing v75 quarterly goal')});
  Object.keys(sessions).forEach(function(id){var row=sessions[id],path='state.study.sessions.'+id;if(row&&row.version===2&&(!_validV75Id(id)||!_validV75Id(row.id)))add(path+'.id','must be a safe stable ID')});
  var debtIds={},savingGoalIds={};(state.debts||[]).forEach(function(row){if(row&&_validV75Id(row.id))debtIds[row.id]=true});(state.savingsGoals||[]).forEach(function(row){if(row&&_validV75Id(row.id))savingGoalIds[row.id]=true});
  (state.debtPayments||[]).forEach(function(row,index){if(!row||row.version!==2)return;var path='state.debtPayments['+index+']';if(!_validV75Id(row.id))add(path+'.id','must be a safe stable ID');if(!_validV75Id(row.debtId)||!skipCrossDomainReferences&&!debtIds[row.debtId])add(path+'.debtId','must reference an existing debt');if(!_validDateKey(row.date)||!Number.isFinite(row.amount)||row.amount<=0)add(path,'must be a valid positive dated payment')});
  (Array.isArray(state.savingsDeposits)?state.savingsDeposits:[]).forEach(function(row,index){if(!row||row.version!==2)return;var path='state.savingsDeposits['+index+']';if(!_validV75Id(row.id))add(path+'.id','must be a safe stable ID');if(!_validV75Id(row.goalId)||!skipCrossDomainReferences&&!savingGoalIds[row.goalId])add(path+'.goalId','must reference an existing savings goal')});
  if(state.reviews&&state.reviews.legacyMonthly!==undefined){if(!_isPlainRecord(state.reviews.legacyMonthly))add('state.reviews.legacyMonthly','must be an object');else Object.keys(state.reviews.legacyMonthly).forEach(function(key){if(!/^\d{4}-\d{2}$/.test(key)||!_isPlainRecord(state.reviews.legacyMonthly[key])||state.reviews.legacyMonthly[key].version===2)add('state.reviews.legacyMonthly.'+key,'must preserve one legacy monthly review')})}
}

function _validateV76Finance(state,add,skipCrossDomainReferences){
  if(state.__lifeHubV76!==true)return;
  var max=99999999,debtIds=Object.create(null),goalIds=Object.create(null),transactionIds=Object.create(null);
  function moneyPair(row,legacy,pence,path,allowZero){var value=row[pence];if(!Number.isInteger(value)||value<(allowZero?0:1)||value>max)add(path+'.'+pence,'must be integer pence in range');if(typeof row[legacy]!=='number'||!Number.isFinite(row[legacy])||Number.isInteger(value)&&row[legacy]!==value/100)add(path+'.'+legacy,'must exactly match canonical pence')}
  function entity(row,index,kind){var path='state.'+(kind==='debt'?'debts':'savingsGoals')+'['+index+']';if(!_isPlainRecord(row)){add(path,'must be a plain object');return}if(!_validV75Id(row.id))add(path+'.id','must be a safe stable ID');else{var ids=kind==='debt'?debtIds:goalIds;if(ids[row.id])add(path+'.id','must be unique');ids[row.id]=true}if(typeof row.name!=='string'||!row.name.trim()||row.name.length>120)add(path+'.name','must be 1–120 characters');if(kind==='debt'){moneyPair(row,'balance','balancePence',path,true);moneyPair(row,'startingBalance','startingBalancePence',path,true);if(row.monthlyTarget!==undefined||row.monthlyTargetPence!==undefined)moneyPair(row,'monthlyTarget','monthlyTargetPence',path,true)}else{moneyPair(row,'target','targetPence',path,false);moneyPair(row,'current','currentPence',path,true);if(row.monthlyContribution!==undefined||row.monthlyContributionPence!==undefined)moneyPair(row,'monthlyContribution','monthlyContributionPence',path,true)}}
  (Array.isArray(state.debts)?state.debts:[]).forEach(function(row,index){entity(row,index,'debt')});(Array.isArray(state.savingsGoals)?state.savingsGoals:[]).forEach(function(row,index){entity(row,index,'goal')});
  function transaction(listName,type,reference,owners,resultField){var list=state[listName];if(!Array.isArray(list)){add('state.'+listName,'expected array');return}(list||[]).forEach(function(row,index){var path='state.'+listName+'['+index+']';if(!_isPlainRecord(row)){add(path,'must be a plain object');return}if(!_validV75Id(row.id))add(path+'.id','must be a safe stable ID');else if(transactionIds[row.id])add(path+'.id','must be unique');else transactionIds[row.id]=true;if(row.version!==2)add(path+'.version','must be version 2');if(row.type!==type)add(path+'.type','is invalid');if(!_validV75Id(row[reference])||!skipCrossDomainReferences&&!owners[row[reference]])add(path+'.'+reference,'must reference an existing record');if(!_validDateKey(row.date)||row.date<'2000-01-01'||row.date>'2200-12-31')add(path+'.date','must be a real supported YYYY-MM-DD date');moneyPair(row,'amount','amountPence',path,false);if(row.note!==undefined&&(typeof row.note!=='string'||row.note.length>240))add(path+'.note','must be text up to 240 characters');if(row[resultField]!==undefined&&(!Number.isInteger(row[resultField])||row[resultField]<0||row[resultField]>max))add(path+'.'+resultField,'must be valid integer pence');if(row.createdAt!==undefined&&(typeof row.createdAt!=='string'||isNaN(Date.parse(row.createdAt))))add(path+'.createdAt','must be an ISO date')})}
  transaction('debtCharges','charge','debtId',debtIds,'resultingBalancePence');transaction('debtPayments','payment','debtId',debtIds,'resultingBalancePence');transaction('savingsDeposits','deposit','goalId',goalIds,'resultingCurrentPence');transaction('savingsWithdrawals','withdrawal','goalId',goalIds,'resultingCurrentPence');
}

function validateLifeHubState(state,options){
  options=options||{};
  if(state&&typeof state==='object'&&!Array.isArray(state)){try{state=_clone(state)}catch(e){return {ok:false,errors:['state: could not be serialized']}}if(!options.envelopeOnly&&!options.strictCurrent)normalizeLifeHubHabits(state)}
  var errors=[];var nodes=0;var stringBytes=0;var dangerous=Object.create(null);dangerous.__proto__=true;dangerous.prototype=true;dangerous.constructor=true;
  var typeRules={goals:'array',habits:'array',workouts:'array',prs:'object',income:'array',expenses:'array',accounts:'array',debts:'array',savingsGoals:'array',metrics:'object',weeklyPlans:'object',reviews:'object',dailyPriorities:'object',trainingEvents:'array',challenges:'object',trainingSessions:'object',dailyCheckIns:'object',reading:'object',cycle:'object',weeklyCheckIns:'object',journal:'object',mood:'object',dailyHighlights:'object',skincare:'object',tasks:'array',relationships:'array',gratitude:'array',wishlist:'array',watchlist:'array',roadmapChecklist:'object',debtPayments:'array',debtCharges:'array',plannedPayments:'array',savingsDeposits:'array',savingsWithdrawals:'array',reminders:'array',water:'object',waterSettings:'object',commitments:'array',netWorthSnapshots:'array',sweep:'object',companion:'object'};
  // Optional areas added with the R2 routine; older stored states predate them.
  var optionalTypeRules={routine:'object',study:'object',paydayCheckIns:'object'};
  function add(path,message){if(errors.length<12)errors.push(path+': '+message)}
  function walk(value,path,depth){
    nodes++;if(nodes>100000){add(path,'too many values');return}if(depth>24){add(path,'nesting is too deep');return}
    if(value===null||typeof value==='boolean')return;
    if(typeof value==='number'){if(!Number.isFinite(value))add(path,'number must be finite');return}
    if(typeof value==='string'){
      stringBytes+=_byteLength(value);if(value.length>250000)add(path,'text value is too long');
      if(/^data:image\//i.test(value))add(path,'embedded images are not supported');
      if(/data-lifehub-(?:click|change|input|keydown)\s*=/i.test(value))add(path,'delegated command markup is not allowed');
      if(options.importMode&&/(<\s*script\b|<\s*(iframe|object|embed)\b|javascript\s*:|on[a-z]+\s*=)/i.test(value))add(path,'executable markup is not allowed');
      return;
    }
    if(typeof value!=='object'){add(path,'unsupported value type');return}
    if(Array.isArray(value)){if(value.length>25000)add(path,'array is too large');for(var i=0;i<value.length;i++)walk(value[i],path+'['+i+']',depth+1);return}
    var proto=Object.getPrototypeOf(value);if(proto!==Object.prototype&&proto!==null){add(path,'must be a plain object');return}
    var keys=Object.keys(value);if(keys.length>10000)add(path,'object has too many fields');
    keys.forEach(function(key){if(dangerous[key])add(path+'.'+key,'unsafe field name');else walk(value[key],path+'.'+key,depth+1)});
  }
  if(!state||typeof state!=='object'||Array.isArray(state))errors.push('state: must be an object');
  else{
    Object.keys(state).forEach(function(key){if(!_validDomainName(key))add('state.'+key,'invalid domain name')});
    Object.keys(optionalTypeRules).forEach(function(key){if(state[key]!==undefined&&!_isPlainRecord(state[key]))add('state.'+key,'expected object')});Object.keys(typeRules).forEach(function(key){if(state[key]===undefined){if(options.requireCore)add('state.'+key,'required data area is missing');return}var expected=typeRules[key];var actual=Array.isArray(state[key])?'array':(state[key]===null?'null':typeof state[key]);if(actual!==expected)add('state.'+key,'expected '+expected)});
    if(!options.envelopeOnly){
      _validateHabitRecords(state.habits,add,state);
      _validateDailyBasicsState(state,add);
      _validateChallengeRecords(state.challenges,state.habits,add,state.__winterArcHabitIntegrationV2===true);
      _validateWinterArcDomains(state,add);
      if(!options.skipV75Validation)_validateV75Domains(state,add,options.skipCrossDomainReferences===true);
      _validateV76Finance(state,add,options.skipCrossDomainReferences===true);
    }
    if(options.requireCore&&state.trainingPlan===undefined)add('state.trainingPlan','required data area is missing');
    if(options.requireCore&&state.weeklyIntention===undefined)add('state.weeklyIntention','required data area is missing');
    if(state.trainingPlan!==undefined&&state.trainingPlan!==null&&(typeof state.trainingPlan!=='object'||Array.isArray(state.trainingPlan)))add('state.trainingPlan','expected object or null');
    if(state.weeklyIntention!==undefined&&state.weeklyIntention!==null&&(typeof state.weeklyIntention!=='object'||Array.isArray(state.weeklyIntention)))add('state.weeklyIntention','expected object or null');
    walk(state,'state',0);
  }
  if(stringBytes>LIFEHUB_MAX_STATE_BYTES)add('state','contains too much text');
  try{if(_byteLength(state)>LIFEHUB_MAX_STATE_BYTES)add('state','backup exceeds '+Math.round(LIFEHUB_MAX_STATE_BYTES/1048576)+' MB')}catch(e){add('state','could not be serialized')}
  if(state&&typeof state==='object')_domainKeys(state).forEach(function(key){try{if(_byteLength(state[key])>LIFEHUB_MAX_DOMAIN_BYTES)add('state.'+key,'domain exceeds '+Math.round(LIFEHUB_MAX_DOMAIN_BYTES/1024)+' KB')}catch(e){add('state.'+key,'could not be serialized')}});
  return {ok:errors.length===0,errors:errors};
}

function _ensureTrustBanner(){
  var el=document.getElementById('lifehub-data-notice');if(el)return el;
  el=document.createElement('div');el.id='lifehub-data-notice';el.className='data-trust-banner';el.setAttribute('role','status');el.setAttribute('aria-live','polite');el.style.display='none';
  var text=document.createElement('span');text.className='data-trust-message';el.appendChild(text);
  var actions=document.createElement('div');actions.className='data-trust-actions';
  var primary=document.createElement('button');primary.type='button';primary.className='btn btn-sm data-trust-primary';primary.style.display='none';actions.appendChild(primary);
  var secondary=document.createElement('button');secondary.type='button';secondary.className='btn btn-sm btn-ghost data-trust-secondary';secondary.style.display='none';actions.appendChild(secondary);
  el.appendChild(actions);document.body.appendChild(el);return el;
}
function _showTrustNotice(message,actionLabel,actionFn,secondaryLabel,secondaryFn){
  var el=_ensureTrustBanner();el.querySelector('.data-trust-message').textContent=message;
  var primary=el.querySelector('.data-trust-primary');primary.style.display=actionLabel?'inline-flex':'none';primary.textContent=actionLabel||'';primary.onclick=actionFn||null;
  var secondary=el.querySelector('.data-trust-secondary');secondary.style.display=secondaryLabel?'inline-flex':'none';secondary.textContent=secondaryLabel||'';secondary.onclick=secondaryFn||null;
  el.style.display='flex';
}
function _hideTrustNotice(){var el=document.getElementById('lifehub-data-notice');if(el)el.style.display='none'}
function _safeCloudCode(error){
  var source=error&&error.error?error.error:error;var code=source&&source.code?String(source.code).toLowerCase():'unknown';
  code=code.replace(/^firestore\//,'').replace(/[^a-z0-9_\/-]/g,'').slice(0,80);return code||'unknown';
}
function _knownDataDomain(domain){return !!(domain&&DEFAULT_STATE&&Object.prototype.hasOwnProperty.call(DEFAULT_STATE,domain)&&_validDomainName(domain))}
function _safeSyncLog(error,operation,options){var issue=_classifyCloudError(error,operation,options);return ['sync',issue.code,issue.operation,issue.domain||'root',issue.field||'state',issue.reason||''].join(' | ')}
function _classifyCloudError(error,operation,options){
  options=options||{};var code=_safeCloudCode(error);var offline=typeof navigator!=='undefined'&&navigator.onLine===false;var category='unknown';
  var safe=error&&error.safeIssue&&typeof error.safeIssue==='object'?error.safeIssue:{};var requestedDomain=options.domain||safe.domain;
  var safeStage=typeof safe.stage==='string'?safe.stage.replace(/[^a-z0-9-]/gi,'').slice(0,40):null;
  var safeField=typeof safe.field==='string'&&/^state(?:[.][A-Za-z0-9_$-]+|\[\]|[.]\{key\})*$/.test(safe.field)?safe.field.slice(0,160):null;
  var safeReason=typeof safe.reason==='string'&&/^[A-Za-z0-9 .,()'’–—/-]{1,180}$/.test(safe.reason)?safe.reason.slice(0,180):null;
  if(operation==='auth-persistence')category='auth-persistence';
  else if(code==='unauthenticated'||code.indexOf('auth/')===0&&code!=='auth/network-request-failed')category='auth';
  else if(code==='permission-denied')category='rules';
  else if(['invalid-argument','data-loss','failed-precondition','data-validation','invalid-data'].indexOf(code)!==-1)category='data';
  else if(offline||['unavailable','deadline-exceeded','cancelled','aborted','resource-exhausted','auth/network-request-failed'].indexOf(code)!==-1)category='network';
  var copy={
    network:{message:'Cloud sync is waiting for a connection. Your changes remain queued on this device.',guidance:'Check the connection, then retry. Life Hub will also retry automatically with a short backoff.'},
    auth:{message:'Sign in is required before cloud sync can continue.',guidance:'Sign in again. Queued changes will remain on this device until authentication succeeds.'},
    'auth-persistence':{message:'This browser could not keep the Firebase session between visits.',guidance:'Sync can continue for this session. Retry session storage or review browser privacy and storage settings.'},
    rules:{message:'Cloud sync does not have permission to read or write this data.',guidance:'Confirm the deployed Firestore rules allow this signed-in account and the users/kai/domains collection.'},
    data:{message:'A cloud data check stopped sync to protect your saved information.',guidance:'Review the error code and failing area. Do not clear local data or the offline queue.'},
    unknown:{message:'Cloud sync needs attention. Your changes remain queued on this device.',guidance:'Retry once. If the issue continues, use the code below when reviewing Firebase configuration or logs.'}
  }[category];
  return {category:category,code:code,operation:operation||'sync',domain:_knownDataDomain(requestedDomain)?requestedDomain:null,stage:safeStage||null,field:safeField||null,reason:safeReason||null,message:copy.message,guidance:copy.guidance,retryable:category==='network'||category==='auth-persistence'||category==='unknown',autoRetry:category==='network',occurredAt:new Date().toISOString()};
}
function _issuePriority(issue){return {auth:5,rules:4,data:4,'auth-persistence':3,unknown:2,network:1}[issue&&issue.category]||0}
function _setCloudIssue(error,operation,options){
  var issue=_classifyCloudError(error,operation,options);var pending=Object.keys(_pendingDomains).length;
  if(_cloudIssue&&(_issuePriority(_cloudIssue)>_issuePriority(issue)||(_cloudIssue.operation==='write'&&issue.operation==='read'&&pending)))return _cloudIssue;
  _cancelSyncRetry(false);_cloudIssue=issue;_updateSyncPresentation();if(issue.autoRetry)_scheduleSyncRetry();return issue;
}
function _clearCloudIssue(operation){
  if(!_cloudIssue||operation&&_cloudIssue.operation!==operation)return false;
  _cloudIssue=null;_cancelSyncRetry(true);_updateSyncPresentation();return true;
}
function _localMetadata(){return {schemaVersion:LIFEHUB_SCHEMA_VERSION,savedAt:new Date().toISOString(),clientId:_clientId,domainRevisions:_clone(_domainRevisions),domainExists:_clone(_domainExists)}}
function _journalHasOnly(value,allowed){return Object.keys(value).every(function(key){return allowed.indexOf(key)!==-1})}
function _validJournalRevision(value){return Number.isSafeInteger(value)&&value>=0}
function _validJournalTimestamp(value,nullable){return nullable&&value===null||typeof value==='string'&&value.length<=40&&!isNaN(Date.parse(value))}
function _validJournalClientId(value){return typeof value==='string'&&value.length>=1&&value.length<=120}
function _validJournalDomainCandidate(state,domain,data,deleted){
  if(!_knownDataDomain(domain))return false;
  if(deleted)return data===null;
  if(data===undefined)return false;
  var candidate=_clone(state);candidate[domain]=_clone(data);return validateLifeHubState(candidate,{importMode:false,requireCore:true,strictCurrent:true,skipCrossDomainReferences:true}).ok;
}
function _validJournalMetadata(value){
  if(!_isPlainRecord(value)||!_journalHasOnly(value,['schemaVersion','savedAt','clientId','domainRevisions','domainExists'])||value.schemaVersion!==LIFEHUB_SCHEMA_VERSION||!_validJournalTimestamp(value.savedAt,false)||!_validJournalClientId(value.clientId)||!_isPlainRecord(value.domainRevisions)||!_isPlainRecord(value.domainExists))return false;
  return Object.keys(value.domainRevisions).every(function(domain){return _knownDataDomain(domain)&&_validJournalRevision(value.domainRevisions[domain])})&&Object.keys(value.domainExists).every(function(domain){return _knownDataDomain(domain)&&typeof value.domainExists[domain]==='boolean'});
}
function _validJournalQueue(value,state){
  if(!_isPlainRecord(value))return false;
  return Object.keys(value).every(function(domain){var item=value[domain];if(!_knownDataDomain(domain)||!_isPlainRecord(item)||!_journalHasOnly(item,['domain','data','deleted','baseRevision','baseKnown','baseData','baseDeleted','queuedAt','clientId'])||item.domain!==domain||typeof item.deleted!=='boolean'||!_validJournalRevision(item.baseRevision)||typeof item.baseKnown!=='boolean'||typeof item.baseDeleted!=='boolean'||!_validJournalTimestamp(item.queuedAt,false)||!_validJournalClientId(item.clientId))return false;if(!item.baseKnown&&(item.baseRevision!==0||item.baseDeleted!==true||item.baseData!==null))return false;if(!_validJournalDomainCandidate(state,domain,item.data,item.deleted)||!_validJournalDomainCandidate(state,domain,item.baseData,item.baseDeleted))return false;var stateHas=Object.prototype.hasOwnProperty.call(state,domain);return item.deleted?!stateHas:stateHas&&_same(item.data,state[domain])});
}
function _validJournalConflicts(value,state,queue){
  if(!_isPlainRecord(value))return false;
  return Object.keys(value).every(function(domain){var item=value[domain],allowed=['domain','localData','localDeleted','localQueuedAt','baseRevision','cloudData','cloudDeleted','remoteData','remoteDeleted','cloudRevision','cloudUpdatedAt','mergeReason','conflictCount'];if(!_knownDataDomain(domain)||Object.prototype.hasOwnProperty.call(queue,domain)||!_isPlainRecord(item)||!_journalHasOnly(item,allowed)||item.domain!==domain||typeof item.localDeleted!=='boolean'||typeof item.cloudDeleted!=='boolean'||typeof item.remoteDeleted!=='boolean'||!_validJournalRevision(item.baseRevision)||!_validJournalRevision(item.cloudRevision)||item.cloudRevision<item.baseRevision||!_validJournalTimestamp(item.localQueuedAt,true)||!_validJournalTimestamp(item.cloudUpdatedAt,true)||item.mergeReason!==null&&(typeof item.mergeReason!=='string'||item.mergeReason.length>80)||!Number.isSafeInteger(item.conflictCount)||item.conflictCount<0)return false;if(!_validJournalDomainCandidate(state,domain,item.localData,item.localDeleted)||!_validJournalDomainCandidate(state,domain,item.cloudData,item.cloudDeleted)||!_validJournalDomainCandidate(state,domain,item.remoteData,item.remoteDeleted))return false;var stateHas=Object.prototype.hasOwnProperty.call(state,domain);return item.localDeleted?!stateHas:stateHas&&_same(item.localData,state[domain])});
}
function _validJournalSnapshots(value,state){
  if(!_isPlainRecord(value)||!_journalHasOnly(value,['local','cloud','domainSnapshotLoaded','bootstrapCloudReadFailed','bootstrapDirtyDomains','lastCloudUpdatedAt'])||!_isPlainRecord(value.local)||!_same(value.local,state)||!_isPlainRecord(value.cloud)||typeof value.domainSnapshotLoaded!=='boolean'||typeof value.bootstrapCloudReadFailed!=='boolean'||!_isPlainRecord(value.bootstrapDirtyDomains)||!_validJournalTimestamp(value.lastCloudUpdatedAt,true))return false;
  if(!Object.keys(value.cloud).every(function(domain){return value.cloud[domain]!==undefined&&_validJournalDomainCandidate(state,domain,value.cloud[domain],false)}))return false;
  return Object.keys(value.bootstrapDirtyDomains).every(function(domain){return _knownDataDomain(domain)&&value.bootstrapDirtyDomains[domain]===true});
}
function _validJournalRelationships(metadata,queue,snapshots){
  var cloud=snapshots.cloud;
  if(!Object.keys(metadata.domainExists).every(function(domain){return metadata.domainExists[domain]!==true||Object.prototype.hasOwnProperty.call(metadata.domainRevisions,domain)}))return false;
  if(!Object.keys(cloud).every(function(domain){return metadata.domainExists[domain]!==false}))return false;
  return Object.keys(queue).every(function(domain){var item=queue[domain],cloudHas=Object.prototype.hasOwnProperty.call(cloud,domain),exists=metadata.domainExists[domain]===true,revision=Number(metadata.domainRevisions[domain]||0);if(!item.baseKnown)return !cloudHas&&!exists;if(item.baseDeleted===cloudHas)return false;if(!item.baseDeleted&&!_same(item.baseData,cloud[domain]))return false;return item.baseRevision===(exists?revision:0)});
}
function _validJournalGeneration(value){
  if(!value||typeof value!=='object'||Array.isArray(value)||!_journalHasOnly(value,['version','generation','state','metadata','queue','conflicts','snapshots'])||value.version!==1||!Number.isSafeInteger(value.generation)||value.generation<1)return false;
  if(!_isPlainRecord(value.state)||!validateLifeHubState(value.state,{importMode:false,requireCore:true,strictCurrent:true}).ok||!_validJournalMetadata(value.metadata)||!_validJournalQueue(value.queue,value.state)||!_validJournalConflicts(value.conflicts,value.state,value.queue)||!_validJournalSnapshots(value.snapshots,value.state)||!_validJournalRelationships(value.metadata,value.queue,value.snapshots))return false;
  return true;
}
function _readJournalSlot(slot){
  if(slot!==0&&slot!==1)return null;
  try{var raw=localStorage.getItem(LIFEHUB_JOURNAL_SLOT_KEYS[slot]);if(!raw)return null;var value=JSON.parse(raw);return _validJournalGeneration(value)?value:null}catch(e){return null}
}
function _journalGenerationCandidates(){
  var head=null;try{var raw=localStorage.getItem(LIFEHUB_JOURNAL_HEAD_KEY);if(raw==='0'||raw==='1')head=Number(raw)}catch(e){}
  var order=head===null?[0,1]:[head,head===0?1:0],out=[];order.forEach(function(slot){var value=_readJournalSlot(slot);if(value)out.push({slot:slot,value:value})});return out;
}
var _committedGeneration=null;
var _committedGenerationSlot=null;
function _applyJournalGeneration(record){
  STATE=_clone(record.state);_domainRevisions=_clone(record.metadata.domainRevisions);_domainExists=_clone(record.metadata.domainExists);_pendingDomains=_clone(record.queue);_syncConflicts=_clone(record.conflicts);
  var snapshots=record.snapshots;_localSnapshots=_clone(snapshots.local);_cloudData=_clone(snapshots.cloud);_domainSnapshotLoaded=snapshots.domainSnapshotLoaded===true;_bootstrapCloudReadFailed=snapshots.bootstrapCloudReadFailed===true;_bootstrapDirtyDomains=_clone(snapshots.bootstrapDirtyDomains||{});if(typeof _lastCloudUpdatedAt!=='undefined')_lastCloudUpdatedAt=snapshots.lastCloudUpdatedAt||null;
}
function _journalPayload(generation){return {version:1,generation:generation,state:_clone(STATE),metadata:_localMetadata(),queue:_clone(_pendingDomains),conflicts:_clone(_syncConflicts),snapshots:{local:_clone(_localSnapshots),cloud:_clone(_cloudData),domainSnapshotLoaded:_domainSnapshotLoaded===true,bootstrapCloudReadFailed:_bootstrapCloudReadFailed===true,bootstrapDirtyDomains:_clone(_bootstrapDirtyDomains),lastCloudUpdatedAt:typeof _lastCloudUpdatedAt==='undefined'?null:_lastCloudUpdatedAt}}}
function _mirrorLegacyGeneration(record){
  [[KEY,record.state],[LIFEHUB_META_KEY,record.metadata],[LIFEHUB_QUEUE_KEY,record.queue],[LIFEHUB_CONFLICT_KEY,record.conflicts]].forEach(function(pair){try{localStorage.setItem(pair[0],JSON.stringify(pair[1]))}catch(e){console.warn('Legacy local storage mirror could not be updated.')}});
}
function _persistJournalGeneration(){
  var candidates=_journalGenerationCandidates(),maxGeneration=0;candidates.forEach(function(item){maxGeneration=Math.max(maxGeneration,item.value.generation)});
  var currentSlot=null;try{var rawHead=localStorage.getItem(LIFEHUB_JOURNAL_HEAD_KEY);if(rawHead==='0'||rawHead==='1')currentSlot=Number(rawHead)}catch(e){}
  var nextSlot=currentSlot===0?1:0,payload=_journalPayload(maxGeneration+1),raw;
  try{raw=JSON.stringify(payload);localStorage.setItem(LIFEHUB_JOURNAL_SLOT_KEYS[nextSlot],raw);var checked=_readJournalSlot(nextSlot);if(!checked||checked.generation!==payload.generation||!_same(checked,payload))throw new Error('incomplete-generation');localStorage.setItem(LIFEHUB_JOURNAL_HEAD_KEY,String(nextSlot))}catch(e){console.error('Local state save failed.');_storageIssue=true;_storageMessage='This device could not save locally. Keep this tab open while storage is checked.';setSyncStatus('storage');_showTrustNotice(_storageMessage);return false}
  _storageIssue=false;_storageMessage='';_committedGeneration=_clone(payload);_committedGenerationSlot=nextSlot;if(typeof _lifeHubStartupGeneration!=='undefined')_lifeHubStartupGeneration=_clone(payload);if(typeof _lifeHubStartupGenerationSlot!=='undefined')_lifeHubStartupGenerationSlot=nextSlot;_mirrorLegacyGeneration(payload);return true;
}
function _persistLocalState(){return _persistJournalGeneration()}
function _restorePersistenceMetadata(){
  var startup=typeof _lifeHubStartupGeneration!=='undefined'&&_validJournalGeneration(_lifeHubStartupGeneration)?{slot:typeof _lifeHubStartupGenerationSlot==='number'?_lifeHubStartupGenerationSlot:null,value:_lifeHubStartupGeneration}:null;
  var chosen=startup||_journalGenerationCandidates()[0];if(chosen){_committedGeneration=_clone(chosen.value);_committedGenerationSlot=chosen.slot;_applyJournalGeneration(chosen.value);return}
  try{var meta=JSON.parse(localStorage.getItem(LIFEHUB_META_KEY)||'{}');if(_isPlainRecord(meta)){if(_isPlainRecord(meta.domainRevisions))_domainRevisions=meta.domainRevisions;if(_isPlainRecord(meta.domainExists))_domainExists=meta.domainExists}}catch(e){_domainRevisions={};_domainExists={}}
  try{var queued=JSON.parse(localStorage.getItem(LIFEHUB_QUEUE_KEY)||'{}');if(_isPlainRecord(queued))_pendingDomains=queued}catch(e){_pendingDomains={}}
  try{var conflicts=JSON.parse(localStorage.getItem(LIFEHUB_CONFLICT_KEY)||'{}');if(_isPlainRecord(conflicts))_syncConflicts=conflicts}catch(e){_syncConflicts={}}
}
_restorePersistenceMetadata();

function emitLifeHubChange(detail){
  detail=detail||{};
  var payload=Object.assign({},detail,{
    changeId:detail.changeId||('change-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8)),
    timestamp:detail.timestamp||new Date().toISOString(),
    domains:Array.isArray(detail.domains)?detail.domains.slice():[]
  });
  document.dispatchEvent(new CustomEvent('lifehub:change',{detail:payload}));
  return payload.changeId;
}
function _slot(present,value){return {present:!!present,value:present?_clone(value):undefined}}
function _sameSlot(a,b){return a.present===b.present&&(!a.present||_same(a.value,b.value))}
function _mergeSlot(base,local,remote){
  if(_sameSlot(local,remote))return {conflict:false,result:local};
  if(_sameSlot(local,base))return {conflict:false,result:remote};
  if(_sameSlot(remote,base))return {conflict:false,result:local};
  return {conflict:true,local:local,cloud:remote};
}
function _assignSlot(target,key,slot){if(slot.present)target[key]=_clone(slot.value)}
function _projectMergedHabit(habit){
  habit.provenanceVersion=1;habit.logs={};
  Object.keys(habit.logProvenance||{}).forEach(function(dateKey){if(_habitProvenancePresent(habit.logProvenance[dateKey]))habit.logs[dateKey]=true});
  return habit;
}
function _mergeHabitSets(baseKeys,localKeys,remoteKeys){
  var all={};(baseKeys||[]).concat(localKeys||[],remoteKeys||[]).forEach(function(key){all[key]=true});
  var localResult=[],cloudResult=[],clean=true;
  Object.keys(all).sort().forEach(function(key){
    var merged=_mergeSlot(_slot((baseKeys||[]).indexOf(key)!==-1,true),_slot((localKeys||[]).indexOf(key)!==-1,true),_slot((remoteKeys||[]).indexOf(key)!==-1,true));
    if(merged.conflict){clean=false;if(merged.local.present)localResult.push(key);if(merged.cloud.present)cloudResult.push(key)}
    else{if(merged.result.present)localResult.push(key);if(merged.result.present)cloudResult.push(key)}
  });
  return {clean:clean,local:localResult,cloud:cloudResult};
}
function _mergeHabitProvenance(base,local,remote){
  base=base||{};local=local||{};remote=remote||{};var dates={};
  Object.keys(base).concat(Object.keys(local),Object.keys(remote)).forEach(function(key){dates[key]=true});
  var localResult={},cloudResult={},clean=true;
  Object.keys(dates).sort().forEach(function(dateKey){
    var b=base[dateKey]||{},l=local[dateKey]||{},r=remote[dateKey]||{};
    var localEntry={sources:{}},cloudEntry={sources:{}};
    var manual=_mergeSlot(_slot(b.manual===true,true),_slot(l.manual===true,true),_slot(r.manual===true,true));
    if(manual.conflict){clean=false;if(manual.local.present)localEntry.manual=true;if(manual.cloud.present)cloudEntry.manual=true}
    else{if(manual.result.present)localEntry.manual=true;if(manual.result.present)cloudEntry.manual=true}
    var sourceKeys={};Object.keys(b.sources||{}).concat(Object.keys(l.sources||{}),Object.keys(r.sources||{})).forEach(function(key){sourceKeys[key]=true});
    Object.keys(sourceKeys).sort().forEach(function(sourceKey){
      var source=_mergeSlot(_slot(!!(b.sources&&b.sources[sourceKey]),true),_slot(!!(l.sources&&l.sources[sourceKey]),true),_slot(!!(r.sources&&r.sources[sourceKey]),true));
      if(source.conflict){clean=false;if(source.local.present)localEntry.sources[sourceKey]=true;if(source.cloud.present)cloudEntry.sources[sourceKey]=true}
      else{if(source.result.present)localEntry.sources[sourceKey]=true;if(source.result.present)cloudEntry.sources[sourceKey]=true}
    });
    if(_habitProvenancePresent(localEntry))localResult[dateKey]=localEntry;
    if(_habitProvenancePresent(cloudEntry))cloudResult[dateKey]=cloudEntry;
  });
  return {clean:clean,local:localResult,cloud:cloudResult};
}
function _mergeExistingHabit(base,local,remote){
  var localResult={},cloudResult={},clean=true,conflicts=[];var fields={};
  Object.keys(base).concat(Object.keys(local),Object.keys(remote)).forEach(function(key){if(key!=='logs'&&key!=='logProvenance'&&key!=='provenanceVersion'&&key!=='integrationKeys')fields[key]=true});
  Object.keys(fields).sort().forEach(function(key){
    var merged=_mergeSlot(_slot(Object.prototype.hasOwnProperty.call(base,key),base[key]),_slot(Object.prototype.hasOwnProperty.call(local,key),local[key]),_slot(Object.prototype.hasOwnProperty.call(remote,key),remote[key]));
    if(merged.conflict){clean=false;conflicts.push(key);_assignSlot(localResult,key,merged.local);_assignSlot(cloudResult,key,merged.cloud)}
    else{_assignSlot(localResult,key,merged.result);_assignSlot(cloudResult,key,merged.result)}
  });
  var integrations=_mergeHabitSets(base.integrationKeys,local.integrationKeys,remote.integrationKeys);
  if(!integrations.clean){clean=false;conflicts.push('integrationKeys')}
  localResult.integrationKeys=integrations.local;cloudResult.integrationKeys=integrations.cloud;
  var provenance=_mergeHabitProvenance(base.logProvenance,local.logProvenance,remote.logProvenance);
  if(!provenance.clean){clean=false;conflicts.push('logProvenance')}
  localResult.logProvenance=provenance.local;cloudResult.logProvenance=provenance.cloud;
  return {clean:clean,local:_projectMergedHabit(localResult),cloud:_projectMergedHabit(cloudResult),conflicts:conflicts};
}
function _habitMap(items){var map={};(items||[]).forEach(function(h){map[h.id]=h});return map}
function _mergeHabitArrays(base,local,remote){
  var bMap=_habitMap(base),lMap=_habitMap(local),rMap=_habitMap(remote),ids={};
  Object.keys(bMap).concat(Object.keys(lMap),Object.keys(rMap)).forEach(function(id){ids[id]=true});
  var order=[];(remote||[]).concat(local||[],base||[]).forEach(function(h){if(order.indexOf(h.id)===-1)order.push(h.id)});
  var localOut=[],cloudOut=[],clean=true,conflicts=[];
  order.forEach(function(id){if(!ids[id])return;var b=bMap[id],l=lMap[id],r=rMap[id];
    if(b&&l&&r){
      var habitMerge=_mergeExistingHabit(b,l,r);if(!habitMerge.clean){clean=false;conflicts.push({habitId:id,fields:habitMerge.conflicts})}
      localOut.push(habitMerge.local);cloudOut.push(habitMerge.cloud);return;
    }
    var slotMerge=_mergeSlot(_slot(!!b,b),_slot(!!l,l),_slot(!!r,r));
    if(slotMerge.conflict){clean=false;conflicts.push({habitId:id,fields:['record']});if(slotMerge.local.present)localOut.push(_clone(slotMerge.local.value));if(slotMerge.cloud.present)cloudOut.push(_clone(slotMerge.cloud.value));return}
    if(slotMerge.result.present){localOut.push(_clone(slotMerge.result.value));cloudOut.push(_clone(slotMerge.result.value))}
  });
  return {clean:clean,merged:clean?localOut:null,localCandidate:localOut,cloudCandidate:cloudOut,conflicts:conflicts};
}
function _mergeHabitDomainChange(pending,remote){
  if(!pending||pending.baseKnown!==true)return {clean:false,reason:'missing-base'};
  var baseSlot=_slot(!pending.baseDeleted,pending.baseData),localSlot=_slot(!pending.deleted,pending.data),remoteSlot=_slot(!remote.deleted,remote.data);
  if(baseSlot.present&&localSlot.present&&remoteSlot.present){
    var baseCheck=validateHabitDomainData(baseSlot.value),localCheck=validateHabitDomainData(localSlot.value),remoteCheck=validateHabitDomainData(remoteSlot.value);
    if(!baseCheck.ok||!localCheck.ok||!remoteCheck.ok)return {clean:false,reason:'invalid-candidate'};
    var arrayMerge=_mergeHabitArrays(baseCheck.data,localCheck.data,remoteCheck.data);
    if(arrayMerge.clean){
      var mergedCheck=validateHabitDomainData(arrayMerge.merged);
      if(mergedCheck.ok&&_same(mergedCheck.data,arrayMerge.merged)){arrayMerge.merged=mergedCheck.data;arrayMerge.localCandidate=mergedCheck.data;arrayMerge.cloudCandidate=mergedCheck.data;return arrayMerge}
      return {clean:false,reason:mergedCheck.ok?'normalized-merged-result':'invalid-merged-result',localCandidate:localCheck.data,localDeleted:false,cloudCandidate:remoteCheck.data,cloudDeleted:false,conflicts:[{habitId:'domain',fields:['validation']}]};
    }
    var localCandidateCheck=validateHabitDomainData(arrayMerge.localCandidate),cloudCandidateCheck=validateHabitDomainData(arrayMerge.cloudCandidate);
    if(!localCandidateCheck.ok||!cloudCandidateCheck.ok)return {clean:false,reason:'invalid-merged-candidate',localCandidate:localCheck.data,localDeleted:false,cloudCandidate:remoteCheck.data,cloudDeleted:false,conflicts:arrayMerge.conflicts};
    arrayMerge.localCandidate=localCandidateCheck.data;arrayMerge.cloudCandidate=cloudCandidateCheck.data;return arrayMerge;
  }
  var merged=_mergeSlot(baseSlot,localSlot,remoteSlot);
  if(!merged.conflict)return {clean:true,merged:merged.result.present?_clone(merged.result.value):null,deleted:!merged.result.present,localCandidate:merged.result.present?_clone(merged.result.value):null,cloudCandidate:merged.result.present?_clone(merged.result.value):null};
  return {clean:false,reason:'delete-vs-edit',localCandidate:merged.local.present?_clone(merged.local.value):null,localDeleted:!merged.local.present,cloudCandidate:merged.cloud.present?_clone(merged.cloud.value):null,cloudDeleted:!merged.cloud.present,conflicts:[{habitId:'domain',fields:['record']}]};
}

var LIFEHUB_KEYED_MERGE_DOMAINS={trainingSessions:true,dailyCheckIns:true,weeklyCheckIns:true,paydayCheckIns:true};
var LIFEHUB_ARRAY_MERGE_DOMAINS={goals:true,workouts:true,income:true,expenses:true,accounts:true,debts:true,savingsGoals:true,relationships:true,gratitude:true,wishlist:true,watchlist:true,debtPayments:true,debtCharges:true,plannedPayments:true,savingsDeposits:true,savingsWithdrawals:true,reminders:true,commitments:true,netWorthSnapshots:true,trainingEvents:true,tasks:true};
function _arrayByStableId(items){var map=Object.create(null),valid=Array.isArray(items);(items||[]).forEach(function(item){if(!item||typeof item!=='object'||Array.isArray(item)||typeof item.id!=='string'||!item.id||map[item.id])valid=false;else map[item.id]=item});return {valid:valid,map:map}}
function _mergeArrayDomainChange(pending,remote){
  if(!pending||pending.baseKnown!==true)return {clean:false,reason:'missing-base'};
  var base=pending.baseDeleted?null:pending.baseData,local=pending.deleted?null:pending.data,cloud=remote.deleted?null:remote.data;
  if(!Array.isArray(base)||!Array.isArray(local)||!Array.isArray(cloud))return _mergeKeyedDomainChange(pending,remote);
  var b=_arrayByStableId(base),l=_arrayByStableId(local),r=_arrayByStableId(cloud);if(!b.valid||!l.valid||!r.valid)return {clean:false,reason:'invalid-stable-id-array'};
  var order=[];cloud.concat(local,base).forEach(function(item){if(order.indexOf(item.id)===-1)order.push(item.id)});var localOut=[],cloudOut=[],conflicts=[];
  order.forEach(function(id){var merged=_mergeSlot(_slot(!!b.map[id],b.map[id]),_slot(!!l.map[id],l.map[id]),_slot(!!r.map[id],r.map[id]));if(merged.conflict){conflicts.push({recordId:id,fields:['record']});if(merged.local.present)localOut.push(_clone(merged.local.value));if(merged.cloud.present)cloudOut.push(_clone(merged.cloud.value))}else if(merged.result.present){localOut.push(_clone(merged.result.value));cloudOut.push(_clone(merged.result.value))}});
  return {clean:conflicts.length===0,merged:conflicts.length?null:localOut,deleted:false,localCandidate:localOut,localDeleted:false,cloudCandidate:cloudOut,cloudDeleted:false,conflicts:conflicts};
}
function _mergeReviewDomainChange(pending,remote){
  if(!pending||pending.baseKnown!==true)return {clean:false,reason:'missing-base'};var base=pending.baseDeleted?null:pending.baseData,local=pending.deleted?null:pending.data,cloud=remote.deleted?null:remote.data;
  if(!_isPlainRecord(base)||!_isPlainRecord(local)||!_isPlainRecord(cloud))return _mergeKeyedDomainChange(pending,remote);var sections={},localOut={},cloudOut={},conflicts=[];Object.keys(base).concat(Object.keys(local),Object.keys(cloud)).forEach(function(key){sections[key]=true});
  Object.keys(sections).sort().forEach(function(section){var b=base[section],l=local[section],r=cloud[section];if(_isPlainRecord(b)&&_isPlainRecord(l)&&_isPlainRecord(r)){var keys={};Object.keys(b).concat(Object.keys(l),Object.keys(r)).forEach(function(key){keys[key]=true});var lo={},co={};Object.keys(keys).sort().forEach(function(key){var merged=_mergeSlot(_slot(Object.prototype.hasOwnProperty.call(b,key),b[key]),_slot(Object.prototype.hasOwnProperty.call(l,key),l[key]),_slot(Object.prototype.hasOwnProperty.call(r,key),r[key]));if(merged.conflict){conflicts.push({recordId:section,fields:['record']});_assignSlot(lo,key,merged.local);_assignSlot(co,key,merged.cloud)}else{_assignSlot(lo,key,merged.result);_assignSlot(co,key,merged.result)}});localOut[section]=lo;cloudOut[section]=co;return}var slot=_mergeSlot(_slot(Object.prototype.hasOwnProperty.call(base,section),b),_slot(Object.prototype.hasOwnProperty.call(local,section),l),_slot(Object.prototype.hasOwnProperty.call(cloud,section),r));if(slot.conflict){conflicts.push({recordId:section,fields:['record']});_assignSlot(localOut,section,slot.local);_assignSlot(cloudOut,section,slot.cloud)}else{_assignSlot(localOut,section,slot.result);_assignSlot(cloudOut,section,slot.result)}});
  return {clean:conflicts.length===0,merged:conflicts.length?null:localOut,deleted:false,localCandidate:localOut,localDeleted:false,cloudCandidate:cloudOut,cloudDeleted:false,conflicts:conflicts};
}
function _mergeDomainChange(domain,pending,remote){if(domain==='habits')return _mergeHabitDomainChange(pending,remote);if(domain==='reading')return _mergeReadingDomainChange(pending,remote);if(domain==='reviews')return _mergeReviewDomainChange(pending,remote);if(LIFEHUB_ARRAY_MERGE_DOMAINS[domain])return _mergeArrayDomainChange(pending,remote);if(LIFEHUB_KEYED_MERGE_DOMAINS[domain])return _mergeKeyedDomainChange(pending,remote);return null}
function _mergeKeyedDomainChange(pending,remote){
  if(!pending||pending.baseKnown!==true)return {clean:false,reason:'missing-base'};
  var baseSlot=_slot(!pending.baseDeleted,pending.baseData),localSlot=_slot(!pending.deleted,pending.data),remoteSlot=_slot(!remote.deleted,remote.data);
  if(baseSlot.present&&localSlot.present&&remoteSlot.present&&_isPlainRecord(baseSlot.value)&&_isPlainRecord(localSlot.value)&&_isPlainRecord(remoteSlot.value)){
    var base=baseSlot.value,local=localSlot.value,cloud=remoteSlot.value,keys={},localOut={},cloudOut={},conflicts=[];
    Object.keys(base).concat(Object.keys(local),Object.keys(cloud)).forEach(function(key){keys[key]=true});
    Object.keys(keys).sort().forEach(function(key){
      var merged=_mergeSlot(_slot(Object.prototype.hasOwnProperty.call(base,key),base[key]),_slot(Object.prototype.hasOwnProperty.call(local,key),local[key]),_slot(Object.prototype.hasOwnProperty.call(cloud,key),cloud[key]));
      if(merged.conflict){conflicts.push({recordId:key,fields:['record']});_assignSlot(localOut,key,merged.local);_assignSlot(cloudOut,key,merged.cloud)}
      else{_assignSlot(localOut,key,merged.result);_assignSlot(cloudOut,key,merged.result)}
    });
    return {clean:conflicts.length===0,merged:conflicts.length?null:localOut,deleted:false,localCandidate:localOut,localDeleted:false,cloudCandidate:cloudOut,cloudDeleted:false,conflicts:conflicts};
  }
  var mergedSlot=_mergeSlot(baseSlot,localSlot,remoteSlot);
  if(!mergedSlot.conflict)return {clean:true,merged:mergedSlot.result.present?_clone(mergedSlot.result.value):null,deleted:!mergedSlot.result.present,localCandidate:mergedSlot.result.present?_clone(mergedSlot.result.value):null,cloudCandidate:mergedSlot.result.present?_clone(mergedSlot.result.value):null};
  return {clean:false,reason:'delete-vs-edit',localCandidate:mergedSlot.local.present?_clone(mergedSlot.local.value):null,localDeleted:!mergedSlot.local.present,cloudCandidate:mergedSlot.cloud.present?_clone(mergedSlot.cloud.value):null,cloudDeleted:!mergedSlot.cloud.present,conflicts:[{recordId:'domain',fields:['record']}]};
}

function _mergeReadingDomainChange(pending,remote){
  if(!pending||pending.baseKnown!==true)return {clean:false,reason:'missing-base'};
  var base=pending.baseDeleted?null:pending.baseData,local=pending.deleted?null:pending.data,cloud=remote.deleted?null:remote.data;
  if(!_isPlainRecord(base)||!_isPlainRecord(local)||!_isPlainRecord(cloud)||!_isPlainRecord(base.sessions)||!_isPlainRecord(local.sessions)||!_isPlainRecord(cloud.sessions))return _mergeKeyedDomainChange(pending,remote);
  var sessionPending={baseKnown:true,baseDeleted:false,deleted:false,baseData:base.sessions,data:local.sessions};
  var sessionRemote={deleted:false,data:cloud.sessions},sessions=_mergeKeyedDomainChange(sessionPending,sessionRemote);
  var active=_mergeSlot(_slot(Object.prototype.hasOwnProperty.call(base,'activeSessionId'),base.activeSessionId),_slot(Object.prototype.hasOwnProperty.call(local,'activeSessionId'),local.activeSessionId),_slot(Object.prototype.hasOwnProperty.call(cloud,'activeSessionId'),cloud.activeSessionId));
  var localOut={sessions:sessions.clean?sessions.merged:sessions.localCandidate},cloudOut={sessions:sessions.clean?sessions.merged:sessions.cloudCandidate},conflicts=(sessions.conflicts||[]).slice();
  if(active.conflict){conflicts.push({recordId:'activeSessionId',fields:['value']});_assignSlot(localOut,'activeSessionId',active.local);_assignSlot(cloudOut,'activeSessionId',active.cloud)}else{_assignSlot(localOut,'activeSessionId',active.result);_assignSlot(cloudOut,'activeSessionId',active.result)}
  if(localOut.activeSessionId===undefined)localOut.activeSessionId=null;if(cloudOut.activeSessionId===undefined)cloudOut.activeSessionId=null;
  return {clean:conflicts.length===0,merged:conflicts.length?null:localOut,deleted:false,localCandidate:localOut,localDeleted:false,cloudCandidate:cloudOut,cloudDeleted:false,conflicts:conflicts};
}

function _queueDomain(domain,value,deleted,force){
  if(!_validDomainName(domain))return;
  var existing=_pendingDomains[domain];var cloudHas=Object.prototype.hasOwnProperty.call(_cloudData,domain);
  var item={
    domain:domain,data:deleted?null:_clone(value),deleted:!!deleted,
    baseRevision:existing?Number(existing.baseRevision||0):Number(_domainRevisions[domain]||0),
    baseKnown:existing?existing.baseKnown===true:(cloudHas||_domainExists[domain]===true),
    baseData:existing?_clone(existing.baseData):(cloudHas?_clone(_cloudData[domain]):null),
    baseDeleted:existing?!!existing.baseDeleted:!cloudHas,
    queuedAt:new Date().toISOString(),clientId:_clientId
  };
  if(!force&&existing&&existing.deleted===item.deleted&&_same(existing.data,item.data))return;
  _pendingDomains[domain]=item;
}
function _changedDomains(previous,current,forceAll){
  var seen={};var changed=[];
  _domainKeys(previous).concat(_domainKeys(current)).forEach(function(key){if(seen[key])return;seen[key]=true;if(forceAll||!Object.prototype.hasOwnProperty.call(previous,key)||!Object.prototype.hasOwnProperty.call(current,key)||!_same(previous[key],current[key]))changed.push(key)});
  return changed;
}
function saveState(options){
  options=options||{};var recovery=_captureLastKnownGoodState(),prepared;
  try{prepared=_prepareOrError(STATE,{importMode:false})}catch(error){_restoreLastKnownGoodState(recovery,true);var issue=_classifyCloudError(error,'save');console.error(['State save rejected',issue.domain||'root',issue.field||'state',issue.reason||''].join(' | '));setSyncStatus('storage');_showTrustNotice('A data check stopped this save. Existing data was left unchanged.');return false}
  var transaction=recovery.memory;var previous=_clone(_localSnapshots||{}),candidate=prepared.state;
  var changed=_changedDomains(previous,candidate,!!options.forceAll);STATE=candidate;
  if(!_syncReady)changed.forEach(function(domain){_bootstrapDirtyDomains[domain]=true});
  else changed.forEach(function(domain){var has=Object.prototype.hasOwnProperty.call(STATE,domain);_queueDomain(domain,STATE[domain],!has,!!options.forceAll)});
  _localSnapshots=_clone(STATE);
  try{_commitSyncRecordsOrRestore(transaction)}catch(error){return false}
  if(_capturedUndo&&!options.suppressUndo&&changed.length){_undoRecord={label:_capturedUndo.label||options.undoLabel||'Change',state:_capturedUndo.state,createdAt:Date.now()};_capturedUndo=null;showUndoToast(_undoRecord.label)}else if(options.suppressUndo){_capturedUndo=null}
  if(!_syncReady)return true;
  _updateSyncPresentation();
  if(_firebaseReady&&syncDoc&&_authUser)_scheduleCloudFlush();
  else if(!_firebaseReady||!syncDoc)_setCloudIssue({code:'firebase-unavailable'},'write');
  else if(!_authUser)_setCloudIssue({code:'unauthenticated'},'auth');
  return true;
}
function saveStateOrRollback(snapshot,options){
  if(saveState(options))return true;
  STATE=_clone(snapshot);_capturedUndo=null;return false;
}
function captureUndoSnapshot(label){_capturedUndo={label:label||'Deleted item',state:_clone(STATE)}}
function showUndoToast(label){
  var old=document.getElementById('lifehub-undo-toast');if(old)old.remove();
  var el=document.createElement('div');el.id='lifehub-undo-toast';el.className='undo-toast';el.setAttribute('role','status');
  var text=document.createElement('span');text.textContent=label+' saved';el.appendChild(text);
  var button=document.createElement('button');button.type='button';button.textContent='Undo';button.onclick=undoLastChange;el.appendChild(button);document.body.appendChild(el);
  setTimeout(function(){if(el.parentNode)el.remove()},7000);
}
function undoLastChange(){
  if(!_undoRecord)return;var record=_undoRecord;_undoRecord=null;var toast=document.getElementById('lifehub-undo-toast');if(toast)toast.remove();
  STATE=_clone(record.state);saveState({forceAll:true,suppressUndo:true});_rerenderCurrentPage();
  if(typeof showCelebrationToast==='function')showCelebrationToast('Restored previous data','↩️');
}
function _updateSyncPresentation(){
  if(!_cloudIssue&&typeof _authPersistenceError!=='undefined'&&_authPersistenceError)_cloudIssue=_classifyCloudError(_authPersistenceError,'auth-persistence');
  var conflicts=Object.keys(_syncConflicts).length;var pending=Object.keys(_pendingDomains).length;
  var status=document.getElementById('sync-status');if(status){status.onclick=conflicts?openSyncReview:_cloudIssue?openSyncDetails:null;status.style.cursor=conflicts||_cloudIssue?'pointer':''}
  if(conflicts){setSyncStatus('conflict');_showTrustNotice(conflicts+' area'+(conflicts===1?'':'s')+' need'+(conflicts===1?'s':'')+' a sync choice.','Review sync',openSyncReview)}
  else if(_storageIssue){setSyncStatus('storage');_showTrustNotice(_storageMessage||'This device needs a storage check.')}
  else if(_cloudIssue){
    var issue=_cloudIssue;var statusName=issue.category==='auth'?'auth':issue.category==='auth-persistence'?'authPersistence':issue.category==='rules'?'rules':issue.category==='data'?'data':issue.category==='network'&&typeof navigator!=='undefined'&&!navigator.onLine?'queued':_syncRetryTimer?'retrying':'error';
    var primaryLabel='',primaryFn=null;if(issue.category==='auth'){primaryLabel='Sign in';primaryFn=_showSignIn}else if(issue.retryable){primaryLabel='Retry';primaryFn=retryCloudSync}
    setSyncStatus(statusName);_showTrustNotice(issue.message,primaryLabel,primaryFn,'Details',openSyncDetails);
  }
  else if(pending){setSyncStatus(typeof navigator!=='undefined'&&navigator.onLine?'saving':'queued');_hideTrustNotice()}
  else{setSyncStatus('saved');_hideTrustNotice();setTimeout(function(){if(!Object.keys(_pendingDomains).length&&!Object.keys(_syncConflicts).length&&!_cloudIssue)setSyncStatus('idle')},1800)}
}
function _cancelSyncRetry(resetAttempt){if(_syncRetryTimer){clearTimeout(_syncRetryTimer);_syncRetryTimer=null}if(resetAttempt)_syncRetryAttempt=0}
function _scheduleSyncRetry(){
  if(_syncRetryTimer||!_cloudIssue||!_cloudIssue.autoRetry||typeof navigator!=='undefined'&&!navigator.onLine)return;
  var base=Math.min(_syncRetryMaxMs,1000*Math.pow(2,Math.min(_syncRetryAttempt,6)));var jitter=0.8+Math.random()*0.4;var delay=Math.min(_syncRetryMaxMs,Math.round(base*jitter));_syncRetryAttempt++;
  _syncRetryTimer=setTimeout(function(){_syncRetryTimer=null;_attemptCloudRecovery(false)},delay);_updateSyncPresentation();
}
function _attemptCloudRecovery(manual){
  if(manual)_cancelSyncRetry(true);
  if(typeof navigator!=='undefined'&&!navigator.onLine){_updateSyncPresentation();return Promise.resolve(false)}
  var issue=_cloudIssue;if(!issue)return Promise.resolve(true);
  if(issue.category==='auth'){_showSignIn();return Promise.resolve(false)}
  if(issue.operation==='auth-persistence'&&typeof configureLifeHubAuthPersistence==='function')return configureLifeHubAuthPersistence();
  if(issue.operation==='write')return _flushPendingWrites();
  if(issue.operation==='read'||issue.operation==='bootstrap')return _refreshFromCloud(issue.operation);
  return Promise.all([_flushPendingWrites(),_refreshFromCloud()]);
}
function retryCloudSync(){return _attemptCloudRecovery(true)}
function _scheduleCloudFlush(){if(!_syncReady||_syncRetryTimer)return;clearTimeout(_syncTimeout);_syncTimeout=setTimeout(function(){_syncTimeout=null;_flushPendingWrites()},700)}

function _recordConflict(domain,pending,remote,merge,deferCommit){
  merge=merge||{};var snapshot=deferCommit?null:_captureSyncTransactionState();
  var hasLocalCandidate=Object.prototype.hasOwnProperty.call(merge,'localCandidate');
  var hasCloudCandidate=Object.prototype.hasOwnProperty.call(merge,'cloudCandidate');
  _syncConflicts[domain]={
    domain:domain,
    localData:hasLocalCandidate?_clone(merge.localCandidate):_clone(pending.data),
    localDeleted:hasLocalCandidate?!!merge.localDeleted:!!pending.deleted,
    localQueuedAt:pending.queuedAt||null,
    baseRevision:Number(pending.baseRevision||0),
    cloudData:hasCloudCandidate?_clone(merge.cloudCandidate):(remote.deleted?null:_clone(remote.data)),
    cloudDeleted:hasCloudCandidate?!!merge.cloudDeleted:!!remote.deleted,
    remoteData:remote.deleted?null:_clone(remote.data),
    remoteDeleted:!!remote.deleted,
    cloudRevision:Number(remote.revision||0),
    cloudUpdatedAt:remote.updatedAt||null,
    mergeReason:merge.reason||null,
    conflictCount:Array.isArray(merge.conflicts)?merge.conflicts.length:0
  };
  delete _pendingDomains[domain];
  if(!deferCommit){_commitSyncRecordsOrRestore(snapshot);_updateSyncPresentation()}
  return true;
}
function _writeOneDomain(domain){
  var pending=_pendingDomains[domain];if(!pending||_syncConflicts[domain])return Promise.resolve();
  var ref=syncDoc.collection('domains').doc(domain);
  return db.runTransaction(function(tx){
    return tx.get(ref).then(function(snap){
      var remote=snap.exists?snap.data():{};var revision=Number(remote.revision||0);
      var writeData=pending.data,writeDeleted=!!pending.deleted,merge=null;
      if(snap.exists&&writeDeleted===!!remote.deleted&&(writeDeleted||_same(writeData,remote.data)))return {conflict:false,revision:revision,data:writeDeleted?null:_clone(remote.data),deleted:writeDeleted,merged:false,converged:true};
      if(revision!==Number(pending.baseRevision||0)){
        var remoteInfo={data:remote.data,deleted:!!remote.deleted,revision:revision,updatedAt:_timestampText(remote.updatedAt)};
        merge=_mergeDomainChange(domain,pending,remoteInfo);
        if(!merge)return {conflict:true,remote:remoteInfo};
        if(!merge.clean)return {conflict:true,remote:remoteInfo,merge:merge};
        writeDeleted=merge.deleted===true;writeData=writeDeleted?null:_clone(merge.merged);
        if(writeDeleted===!!remote.deleted&&(writeDeleted||_same(writeData,remote.data)))return {conflict:false,revision:revision,data:writeDeleted?null:_clone(remote.data),deleted:writeDeleted,merged:true,converged:true};
      }
      var writeCandidate=_clone(STATE);_applyDomain(writeCandidate,domain,{data:writeData,deleted:writeDeleted});var writeCheck=validateLifeHubState(writeCandidate,{importMode:false,requireCore:true});if(!writeCheck.ok){var writeError=new Error('Prepared domain write failed validation');writeError.code='data-validation';writeError.safeIssue=_safeValidationLocation(writeCheck.errors[0],'transaction');throw writeError}
      tx.set(ref,{data:writeDeleted?null:writeData,deleted:writeDeleted,revision:revision+1,schemaVersion:LIFEHUB_SCHEMA_VERSION,updatedAt:firebase.firestore.FieldValue.serverTimestamp(),updatedBy:_clientId});
      return {conflict:false,revision:revision+1,data:_clone(writeData),deleted:writeDeleted,merged:!!merge};
    });
  }).then(function(result){
    var localCommit=_captureSyncTransactionState();
    if(result&&result.conflict){_recordConflict(domain,_pendingDomains[domain]||pending,result.remote,result.merge);return}
    _domainRevisions[domain]=result.revision;_domainExists[domain]=true;
    if(result.deleted)delete _cloudData[domain];else _cloudData[domain]=_clone(result.data);
    if(_pendingDomains[domain]!==pending){
      var replacement=_pendingDomains[domain];
      var rebaseBase={baseKnown:true,baseDeleted:!!pending.deleted,baseData:pending.deleted?null:_clone(pending.data),deleted:!!replacement.deleted,data:replacement.deleted?null:_clone(replacement.data)};
      var rebaseRemote={deleted:!!result.deleted,data:result.deleted?null:_clone(result.data),revision:result.revision};
      var rebased=_mergeDomainChange(domain,rebaseBase,rebaseRemote);
      if(rebased){if(!rebased.clean){_recordConflict(domain,replacement,rebaseRemote,rebased);return}replacement.deleted=rebased.deleted===true;replacement.data=replacement.deleted?null:_clone(rebased.merged);_applyDomain(STATE,domain,{data:replacement.data,deleted:replacement.deleted});_localSnapshots=_clone(STATE)}
      if(_pendingDomains[domain]){
        _pendingDomains[domain].baseRevision=result.revision;_pendingDomains[domain].baseKnown=true;_pendingDomains[domain].baseData=result.deleted?null:_clone(result.data);_pendingDomains[domain].baseDeleted=!!result.deleted;
      }
      _commitSyncRecordsOrRestore(localCommit);return;
    }
    if(result.merged){
      var mergedCandidate=_clone(STATE);_applyDomain(mergedCandidate,domain,{data:result.data,deleted:result.deleted});var prepared=_prepareOrError(mergedCandidate,{importMode:false});STATE=prepared.state;delete _pendingDomains[domain];Object.keys(prepared.repairs||{}).forEach(function(repairDomain){if(_syncConflicts[repairDomain])return;var has=Object.prototype.hasOwnProperty.call(STATE,repairDomain);_queueDomain(repairDomain,STATE[repairDomain],!has,false)});_localSnapshots=_clone(STATE);_commitSyncRecordsOrRestore(localCommit);emitLifeHubChange({action:'merge',domains:[domain].concat(Object.keys(prepared.repairs||{})),source:'sync'});return;
    }
    delete _pendingDomains[domain];_commitSyncRecordsOrRestore(localCommit);
  });
}
function _flushPendingWrites(){
  if(_syncWriting||!_syncReady)return Promise.resolve(false);
  if(!_firebaseReady||!db||!syncDoc||!_authUser){if(!_authUser&&Object.keys(_pendingDomains).length)_setCloudIssue({code:'unauthenticated'},'auth');return Promise.resolve(false)}
  var domains=Object.keys(_pendingDomains).filter(function(domain){return !_syncConflicts[domain]});
  if(!domains.length){_clearCloudIssue('write');_updateSyncPresentation();return Promise.resolve(true)}
  _syncWriting=true;setSyncStatus('saving');var activeDomain=null;
  var chain=Promise.resolve();domains.forEach(function(domain){chain=chain.then(function(){activeDomain=domain;return _writeOneDomain(domain)})});
  return chain.then(function(){
    // Domain documents are authoritative. Root metadata is legacy discovery data,
    // so a metadata-only failure is logged without re-queuing successful domains.
    return syncDoc.set({schemaVersion:LIFEHUB_SCHEMA_VERSION,domainStorage:true,updatedAt:firebase.firestore.FieldValue.serverTimestamp(),updatedBy:_clientId},{merge:true}).catch(function(e){console.warn('Root sync metadata update failed: '+_safeCloudCode(e))});
  }).then(function(){_clearCloudIssue('write');return true}).catch(function(e){
    console.warn(_safeSyncLog(e,'write',{domain:activeDomain}));_setCloudIssue(e,'write',{domain:activeDomain});return false;
  }).then(function(ok){
    _syncWriting=false;_updateSyncPresentation();
    if(ok&&Object.keys(_pendingDomains).length&&!_cloudIssue)_scheduleCloudFlush();
    return ok;
  });
}
function _captureSyncTransactionState(){
  return {state:_clone(STATE),cloudData:_clone(_cloudData),domainRevisions:_clone(_domainRevisions),domainExists:_clone(_domainExists),pendingDomains:_clone(_pendingDomains),syncConflicts:_clone(_syncConflicts),localSnapshots:_clone(_localSnapshots),domainSnapshotLoaded:_domainSnapshotLoaded,bootstrapCloudReadFailed:_bootstrapCloudReadFailed,bootstrapDirtyDomains:_clone(_bootstrapDirtyDomains),lastCloudUpdatedAt:typeof _lastCloudUpdatedAt==='undefined'?null:_lastCloudUpdatedAt};
}
function _captureLastKnownGoodState(){var memory=_captureSyncTransactionState();if(_isPlainRecord(_localSnapshots)&&Object.keys(_localSnapshots).length)memory.state=_clone(_localSnapshots);return {memory:memory,durable:_validJournalGeneration(_committedGeneration)?_clone(_committedGeneration):null,durableSlot:_committedGenerationSlot}}
function _restoreSyncTransactionState(snapshot){
  if(!snapshot)return;STATE=_clone(snapshot.state);_cloudData=_clone(snapshot.cloudData);_domainRevisions=_clone(snapshot.domainRevisions);_domainExists=_clone(snapshot.domainExists);_pendingDomains=_clone(snapshot.pendingDomains);_syncConflicts=_clone(snapshot.syncConflicts);_localSnapshots=_clone(snapshot.localSnapshots);_domainSnapshotLoaded=snapshot.domainSnapshotLoaded;_bootstrapCloudReadFailed=snapshot.bootstrapCloudReadFailed;_bootstrapDirtyDomains=_clone(snapshot.bootstrapDirtyDomains);if(typeof _lastCloudUpdatedAt!=='undefined')_lastCloudUpdatedAt=snapshot.lastCloudUpdatedAt;
}
function _restoreLastKnownGoodState(snapshot,mirror){
  if(!snapshot)return;if(_validJournalGeneration(snapshot.durable)){_applyJournalGeneration(snapshot.durable);_committedGeneration=_clone(snapshot.durable);_committedGenerationSlot=snapshot.durableSlot;if(mirror)_mirrorLegacyGeneration(snapshot.durable)}else _restoreSyncTransactionState(snapshot.memory);
}
function _commitSyncRecordsOrRestore(snapshot){if(_persistJournalGeneration())return true;_restoreSyncTransactionState(snapshot);var error=new Error('Durable local sync commit failed');error.code='failed-precondition';throw error}
function _preparedJournalGeneration(){
  var candidates=_journalGenerationCandidates();for(var i=0;i<candidates.length;i++){var prepared=prepareLifeHubCandidate(candidates[i].value.state,{importMode:false});if(prepared.ok)return {slot:candidates[i].slot,record:candidates[i].value,prepared:prepared}}
  return null;
}
function _selectPreparedJournalGeneration(){
  var selected=_preparedJournalGeneration();if(!selected)return null;_applyJournalGeneration(selected.record);STATE=selected.prepared.state;_committedGeneration=_clone(selected.record);_committedGenerationSlot=selected.slot;
  try{if(localStorage.getItem(LIFEHUB_JOURNAL_HEAD_KEY)!==String(selected.slot))localStorage.setItem(LIFEHUB_JOURNAL_HEAD_KEY,String(selected.slot))}catch(e){console.warn('Journal head could not be repaired.')}
  return selected;
}
function applyLifeHubStorageGeneration(headValue){
  var recovery=_captureLastKnownGoodState();if(headValue!==undefined&&headValue!=='0'&&headValue!=='1'){_restoreLastKnownGoodState(recovery,true);_setCloudIssue({code:'data-validation',safeIssue:{stage:'journal',domain:null,field:'state',reason:'Stored data does not match the supported shape.'}},'cross-tab');return false}
  var selected=_preparedJournalGeneration();if(!selected){_restoreLastKnownGoodState(recovery,true);_setCloudIssue({code:'data-validation',safeIssue:{stage:'journal',domain:null,field:'state',reason:'Stored data does not match the supported shape.'}},'cross-tab');return false}
  var before=_clone(STATE);_applyJournalGeneration(selected.record);STATE=selected.prepared.state;_committedGeneration=_clone(selected.record);_committedGenerationSlot=selected.slot;try{if(localStorage.getItem(LIFEHUB_JOURNAL_HEAD_KEY)!==String(selected.slot))localStorage.setItem(LIFEHUB_JOURNAL_HEAD_KEY,String(selected.slot))}catch(e){console.warn('Journal head could not be repaired.')}var changed=_changedDomains(before,STATE,false);_clearCloudIssue('cross-tab');_updateSyncPresentation();_rerenderCurrentPage();if(changed.length)emitLifeHubChange({action:'cross-tab',domains:changed,source:'local',rendered:true});if(_syncReady)_scheduleCloudFlush();return true;
}
function _safeValidationLocation(errorText,stage){
  var text=String(errorText||''),split=text.indexOf(':'),rawPath=(split===-1?'state':text.slice(0,split)).trim();
  var path=rawPath.replace(/\[\d+\]/g,'[]').replace(/[^A-Za-z0-9_$.[\]-]/g,'').slice(0,160),parts=path.split('.');
  var domainName=parts[0]==='state'&&parts[1]?parts[1].replace(/\[\]$/,''):null,domain=_knownDataDomain(domainName)?domainName:null;
  if(!domain)return {stage:String(stage||'validation').replace(/[^a-z0-9-]/gi,'').slice(0,40)||'validation',domain:null,field:'state',reason:'Stored data does not match the supported shape.'};
  var directMaps={dailyCheckIns:true,trainingSessions:true,weeklyCheckIns:true,paydayCheckIns:true,journal:true,mood:true,dailyHighlights:true,weeklyPlans:true,weeklyIntentions:true,water:true,challenges:true,roadmapChecklist:true,dailyPriorities:true};
  if(directMaps[domain]&&parts.length>2)parts[2]='{key}';
  if((domain==='reading'||domain==='study')&&parts[2]==='sessions'&&parts.length>3)parts[3]='{key}';
  if(domain==='reviews'&&(parts[2]==='monthly'||parts[2]==='quarterly'||parts[2]==='legacyMonthly')&&parts.length>3)parts[3]='{key}';
  if(domain==='habits'&&(parts[2]==='logs'||parts[2]==='logProvenance')&&parts.length>3){parts[3]='{key}';if(parts[4]==='sources'&&parts.length>5)parts[5]='{key}'}
  var known={id:true,name:true,title:true,date:true,status:true,type:true,version:true,amount:true,amountPence:true,balance:true,balancePence:true,startingBalance:true,startingBalancePence:true,monthlyTarget:true,monthlyTargetPence:true,target:true,targetPence:true,current:true,currentPence:true,monthlyContribution:true,monthlyContributionPence:true,debtId:true,goalId:true,resultingBalancePence:true,resultingCurrentPence:true,createdAt:true,note:true,freq:true,badge:true,anchor:true,icon:true,lifecycle:true,inactivePeriods:true,kind:true,from:true,to:true,startDate:true,endDate:true,provenanceVersion:true,integrationKeys:true,logs:true,logProvenance:true,manual:true,sources:true,managedBy:true,managedHabitKey:true,managedHabitVersion:true,steps:true,hipPain:true,sleepHours:true,proteinG:true,calories:true,alcoholState:true,balancedPortionsConfirmed:true,manualConfirmations:true,sessionChoice:true,sessions:true,activeSessionId:true,elapsedSec:true,minutes:true,monthly:true,quarterly:true,legacyMonthly:true,month:true,worked:true,blocked:true,change:true,matters:true,commitment:true,schedule:true,time:true,days:true,enabled:true,weekday:true,planId:true,planVersion:true,planContentRevision:true,occurrenceId:true,code:true,originalCode:true,label:true,qualifies:true,durationSec:true,startedAt:true,completedAt:true,manualCompletion:true,exercises:true,exerciseId:true,sets:true,effort:true,pain:true,done:true,rung:true,nextRung:true,loggingVersion:true,definitionVersion:true,continuation:true,waterTargetMl:true,waterGlassMl:true,ruleIds:true,habitIds:true,settings:true,observedStarts:true,estimates:true,glassMl:true,quarter:true,annualGoalId:true,outcome:true,success:true,primary:true,year:true,link:true,why:true,checkIn:true,measurableTarget:true,carriedFromId:true,course:true,practiceScores:true,stays:true,sundayPlans:true,acks:true,badge:true,push:true};
  for(var i=2;i<parts.length;i++){var token=parts[i],base=token.replace(/\[\]$/,'');if(token!=='{key}'&&!known[base])parts[i]='{key}'}
  return {stage:String(stage||'validation').replace(/[^a-z0-9-]/gi,'').slice(0,40)||'validation',domain:domain,field:parts.join('.'),reason:'Stored data does not match the supported shape.'};
}
function _candidateFailure(code,errors,stage){var list=Array.isArray(errors)&&errors.length?errors:['state: stored data does not match the supported shape'];return {ok:false,code:code,errors:list,issue:_safeValidationLocation(list[0],stage)} }
function _validateLegacyMoneyCompatibility(state){
  var errors=[];function add(path,message){if(errors.length<12)errors.push(path+': '+message)}
  function pair(row,legacy,pence,path,required){var hasLegacy=Object.prototype.hasOwnProperty.call(row,legacy),hasPence=Object.prototype.hasOwnProperty.call(row,pence);if(!hasLegacy&&!hasPence){if(required)add(path+'.'+legacy,'is required');return}if(hasPence&&!hasLegacy){add(path+'.'+legacy,'cannot be missing when canonical pence is present');return}if(hasPence){var expected=typeof row[legacy]==='number'&&Number.isFinite(row[legacy])?Math.round(row[legacy]*100):null;if(!Number.isInteger(row[pence])||expected===null||row[pence]!==expected)add(path+'.'+pence,'must exactly match canonical pence')}}
  (Array.isArray(state.debts)?state.debts:[]).forEach(function(row,index){if(!_isPlainRecord(row))return;var path='state.debts['+index+']';pair(row,'balance','balancePence',path,true);pair(row,'startingBalance','startingBalancePence',path,false);pair(row,'monthlyTarget','monthlyTargetPence',path,false)});
  (Array.isArray(state.savingsGoals)?state.savingsGoals:[]).forEach(function(row,index){if(!_isPlainRecord(row))return;var path='state.savingsGoals['+index+']';pair(row,'target','targetPence',path,true);pair(row,'current','currentPence',path,true);pair(row,'monthlyContribution','monthlyContributionPence',path,false)});
  [['debtPayments','amount','amountPence'],['debtCharges','amount','amountPence'],['savingsDeposits','amount','amountPence'],['savingsWithdrawals','amount','amountPence']].forEach(function(rule){(Array.isArray(state[rule[0]])?state[rule[0]]:[]).forEach(function(row,index){if(_isPlainRecord(row))pair(row,rule[1],rule[2],'state.'+rule[0]+'['+index+']',true)})});
  return errors;
}
function _recognizedHistoricalProfile(state){
  if(!_isPlainRecord(state)||state.__lifeHubV76===true)return null;
  if(state.__lifeHubV75===true)return 'v75';
  if(state.__dailyBasicsV1===false)return 'v74';
  var legacyGoals=Array.isArray(state.goals)&&state.goals.every(function(goal){return _isPlainRecord(goal)&&goal.version===undefined&&typeof goal.name==='string'});
  var legacyMoney=Array.isArray(state.debts)&&state.debts.every(function(row){return _isPlainRecord(row)&&typeof row.balance==='number'&&row.balancePence===undefined})&&Array.isArray(state.savingsGoals)&&state.savingsGoals.every(function(row){return _isPlainRecord(row)&&typeof row.target==='number'&&row.targetPence===undefined});
  if(legacyGoals&&legacyMoney&&_isPlainRecord(state.reviews)&&_isPlainRecord(state.companion)&&_isPlainRecord(state.metrics)&&Array.isArray(state.reminders))return 'v69';
  return null;
}
function prepareLifeHubCandidate(raw,options){
  options=options||{};
  if(typeof raw==='string'){if(_byteLength(raw)>LIFEHUB_MAX_IMPORT_BYTES)return _candidateFailure('size-validation',['state: import exceeds 5 MB'],'envelope');try{raw=JSON.parse(raw)}catch(e){return _candidateFailure('parse-validation',['state: must contain valid JSON'],'parse')}}
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return _candidateFailure('invalid-state',['state: must be an object'],'shape');
  var envelope=validateLifeHubState(raw,{importMode:!!options.importMode,requireCore:false,envelopeOnly:true});if(!envelope.ok)return _candidateFailure('envelope-validation',envelope.errors,'envelope');
  var candidate;try{candidate=_clone(raw)}catch(e){return _candidateFailure('parse-validation',['state: could not be cloned safely'],'parse')}
  var original=_clone(candidate),isCurrent=candidate.__lifeHubV76===true;
  if(isCurrent){
    var strictSource=validateLifeHubState(candidate,{importMode:!!options.importMode,migrationInput:false,requireCore:true,strictCurrent:true});
    if(!strictSource.ok)return _candidateFailure('current-validation',strictSource.errors,'current-validation');
    return {ok:true,state:candidate,repairs:{},repairedDomains:[]};
  }
  var historicalProfile=_recognizedHistoricalProfile(candidate);if(!historicalProfile)return _candidateFailure('history-validation',['state: does not match a recognized historical Life Hub shape'],'compatibility');
  Object.keys(DEFAULT_STATE||{}).forEach(function(domain){if(domain.indexOf('__')!==0&&candidate[domain]===undefined)candidate[domain]=_clone(DEFAULT_STATE[domain])});
  if(candidate.debtCharges===undefined)candidate.debtCharges=[];
  if(candidate.savingsWithdrawals===undefined)candidate.savingsWithdrawals=[];
  var financeErrors=_validateLegacyMoneyCompatibility(candidate);if(financeErrors.length)return _candidateFailure('compatibility-validation',financeErrors,'compatibility');
  var migrationInput=_clone(candidate);migrationInput.__dailyBasicsV1=false;migrationInput.__lifeHubV76=false;
  var legacy=validateLifeHubState(migrationInput,{importMode:!!options.importMode,migrationInput:true,requireCore:true,skipV75Validation:true});if(!legacy.ok)return _candidateFailure('legacy-validation',legacy.errors,'compatibility');
  normalizeLifeHubHabits(candidate);
  var reconciled=typeof reconcileDailyBasicsState==='function'?reconcileDailyBasicsState(candidate):{ok:false,code:'migration-unavailable',message:'state: Daily Basics migration is unavailable'};
  if(!reconciled.ok)return _candidateFailure(reconciled.code||'migration-validation',[reconciled.message||'state: migration could not complete'],'migration');
  if(typeof migrateLifeHubV75==='function')migrateLifeHubV75(candidate);
  if(typeof migrateLifeHubV76==='function')migrateLifeHubV76(candidate);
  var current=validateLifeHubState(candidate,{importMode:!!options.importMode,migrationInput:false,requireCore:true,strictCurrent:true});if(!current.ok)return _candidateFailure('current-validation',current.errors,'current-validation');
  var repairs={};_changedDomains(original,candidate,false).forEach(function(domain){repairs[domain]={before:Object.prototype.hasOwnProperty.call(original,domain)?_clone(original[domain]):undefined,after:Object.prototype.hasOwnProperty.call(candidate,domain)?_clone(candidate[domain]):undefined}});
  return {ok:true,state:candidate,repairs:repairs,repairedDomains:Object.keys(repairs)};
}
function prepareDailyBasicsCandidate(raw,options){return prepareLifeHubCandidate(raw,options)}
function _prepareOrError(raw,options){var prepared=prepareLifeHubCandidate(raw,options);if(!prepared.ok){var error=new Error('Life Hub candidate preparation failed');error.code='data-validation';error.safeIssue=prepared.issue;error.validationCode=prepared.code;throw error}return prepared}

function _parseLegacyState(root){
  if(!root||!root.state)return null;
  try{var parsed=typeof root.state==='string'?JSON.parse(root.state):root.state;return parsed&&typeof parsed==='object'&&!Array.isArray(parsed)?parsed:null}catch(e){console.warn('Legacy cloud state could not be parsed.');return null}
}
function _applyDomain(target,domain,record){if(record.deleted)delete target[domain];else target[domain]=_clone(record.data)}
function loadFromCloud(onDone){
  var called=false;function done(){if(called)return;called=true;if(onDone)onDone()}
  _selectPreparedJournalGeneration();
  var originalLocal=_clone(STATE),localPrepared;try{localPrepared=_prepareOrError(originalLocal,{importMode:false})}catch(error){console.warn(_safeSyncLog(error,'bootstrap'));_showTrustNotice('Local data could not be prepared. Existing data was left unchanged.');_setCloudIssue(error,'bootstrap');done();return}var localCandidate=localPrepared.state;
  if(!_firebaseReady||!syncDoc){_setCloudIssue({code:'firebase-unavailable'},'bootstrap');STATE=localCandidate;_localSnapshots=_clone(originalLocal);done();return}
  _ensureSignedIn(function(user){
    if(!user){_setCloudIssue({code:'unauthenticated'},'auth');STATE=localCandidate;_localSnapshots=_clone(originalLocal);done();return}
    var transaction=_captureSyncTransactionState();
    var rootPromise=syncDoc.get().catch(function(e){console.warn('Legacy state load failed: '+_safeCloudCode(e));return null}),domainsPromise=syncDoc.collection('domains').get();
    Promise.all([rootPromise,domainsPromise]).then(function(results){
      var rootSnap=results[0],query=results[1],root=rootSnap&&rootSnap.exists?rootSnap.data():null,legacy=_parseLegacyState(root),lastUpdated=root?_timestampText(root.updatedAt):null;
      var cloudBase=_clone(legacy||{}),effective=_clone(legacy||localCandidate),revisions={},exists={};query.forEach(function(doc){var record=doc.data()||{};if(!_validDomainName(doc.id))return;exists[doc.id]=true;revisions[doc.id]=Number(record.revision||0);_applyDomain(cloudBase,doc.id,record);_applyDomain(effective,doc.id,record)});
      Object.keys(_pendingDomains).forEach(function(domain){_applyDomain(effective,domain,_pendingDomains[domain])});Object.keys(_syncConflicts).forEach(function(domain){var conflict=_syncConflicts[domain];_applyDomain(effective,domain,{data:conflict.localData,deleted:conflict.localDeleted})});
      var prepared=_prepareOrError(effective,{importMode:false});Object.keys(prepared.repairs).forEach(function(domain){if(_syncConflicts[domain]){var conflictError=new Error('A Daily Basics repair crossed an unresolved conflict');conflictError.code='data-validation';throw conflictError}});
      STATE=prepared.state;_cloudData=_clone(cloudBase);_domainRevisions=revisions;_domainExists=exists;_domainSnapshotLoaded=true;_bootstrapCloudReadFailed=false;_lastCloudUpdatedAt=lastUpdated;
      Object.keys(prepared.repairs).forEach(function(domain){var has=Object.prototype.hasOwnProperty.call(STATE,domain);_queueDomain(domain,STATE[domain],!has,false)});
      _localSnapshots=_clone(STATE);_commitSyncRecordsOrRestore(transaction);_clearCloudIssue('bootstrap');_updateSyncPresentation();done();
    }).catch(function(e){console.warn(_safeSyncLog(e,'bootstrap'));_restoreSyncTransactionState(transaction);_bootstrapCloudReadFailed=true;_setCloudIssue(e,'bootstrap');done()});
  });
}
function finishDataBootstrap(){
  var transaction=_captureSyncTransactionState(),prepared;
  try{prepared=_prepareOrError(STATE,{importMode:false})}catch(error){_setCloudIssue(error,'bootstrap');setSyncStatus('data');_showTrustNotice('Startup data could not be prepared. Existing data was left unchanged.','Details',openSyncDetails);return false}
  STATE=prepared.state;_changedDomains(_localSnapshots,STATE,false).forEach(function(domain){_bootstrapDirtyDomains[domain]=true});
  _syncReady=true;
  if(_firebaseReady&&syncDoc&&_authUser&&_domainSnapshotLoaded){
    var seen={};_domainKeys(_cloudData).concat(_domainKeys(STATE)).forEach(function(domain){if(seen[domain]||_syncConflicts[domain])return;seen[domain]=true;var has=Object.prototype.hasOwnProperty.call(STATE,domain);if(!_domainExists[domain]||!has||!_same(_cloudData[domain],STATE[domain]))_queueDomain(domain,STATE[domain],!has,false)});
  }else if(_firebaseReady&&syncDoc&&_authUser&&!_bootstrapCloudReadFailed){
    Object.keys(_bootstrapDirtyDomains).forEach(function(domain){var has=Object.prototype.hasOwnProperty.call(STATE,domain);_queueDomain(domain,STATE[domain],!has,false)});
  }
  _bootstrapDirtyDomains={};_localSnapshots=_clone(STATE);
  try{_commitSyncRecordsOrRestore(transaction)}catch(error){setSyncStatus('storage');return false}
  _updateSyncPresentation();_scheduleCloudFlush();document.dispatchEvent(new CustomEvent('lifehub:ready'));return true;
}
function applyLifeHubStorageCandidate(incoming){
  var recovery=_captureLastKnownGoodState(),prepared;
  try{prepared=_prepareOrError(incoming,{importMode:false})}catch(error){_restoreLastKnownGoodState(recovery,true);_setCloudIssue(error,'cross-tab');return false}
  var changed=_changedDomains(STATE,prepared.state,false);STATE=prepared.state;
  if(_syncReady)changed.forEach(function(domain){var has=Object.prototype.hasOwnProperty.call(STATE,domain);_queueDomain(domain,STATE[domain],!has,false)});
  _localSnapshots=_clone(STATE);try{_commitSyncRecordsOrRestore(recovery.memory)}catch(error){return false}
  _clearCloudIssue('cross-tab');_updateSyncPresentation();_rerenderCurrentPage();if(_syncReady)_scheduleCloudFlush();return true;
}

function _rerenderCurrentPage(){
  try{var active=document.querySelector('.page.active');var page=active?active.id.replace(/^page-/,''):'planner';if(typeof renderPage==='function')renderPage(page);else if(typeof renderPlanner==='function')renderPlanner();if(typeof updateAppBadge==='function')updateAppBadge()}catch(e){console.warn('Current page could not be rendered.')}
}
function _refreshFromCloud(recoveryOperation){
  var operation=recoveryOperation||'read';
  var refreshRollback=null;
  if(!_syncReady||!_firebaseReady||!syncDoc||!_authUser||_syncWriting)return Promise.resolve(false);
  return syncDoc.collection('domains').get().then(function(query){
    var incoming=[];
    // Validate and normalize every incoming Habit domain before applying any
    // remote changes, so one malformed record cannot partially mutate state.
    query.forEach(function(doc){
      var domain=doc.id;if(!_validDomainName(domain))return;
      var record=doc.data()||{},revision=Number(record.revision||0);
      if(revision<=Number(_domainRevisions[domain]||0))return;
      if(domain==='habits'&&!record.deleted){
        var habitCheck=validateHabitDomainData(record.data);
        if(!habitCheck.ok){var error=new Error('Synced habits failed validation: '+habitCheck.errors[0]);error.code='data-validation';throw error}
        record.data=habitCheck.data;
      }
      incoming.push({domain:domain,record:record,revision:revision});
    });
    refreshRollback=_captureSyncTransactionState();
    var candidate=_clone(STATE),changed=false,changedDomains=[];
    incoming.forEach(function(item){
      var domain=item.domain,record=item.record,revision=item.revision;
      var remoteInfo={data:record.data,deleted:!!record.deleted,revision:revision,updatedAt:_timestampText(record.updatedAt)};
      var pending=_pendingDomains[domain];
      if(pending){
        var merge=_mergeDomainChange(domain,pending,remoteInfo);
        if(merge){
          if(merge.clean){
            pending.data=merge.deleted?null:_clone(merge.merged);pending.deleted=merge.deleted===true;
            pending.baseRevision=revision;pending.baseKnown=true;pending.baseData=record.deleted?null:_clone(record.data);pending.baseDeleted=!!record.deleted;pending.queuedAt=new Date().toISOString();
            _applyDomain(candidate,domain,{data:pending.data,deleted:pending.deleted});changed=true;changedDomains.push(domain);
          }else{
            _recordConflict(domain,pending,remoteInfo,merge,true);
            var conflict=_syncConflicts[domain];if(conflict){_applyDomain(candidate,domain,{data:conflict.localData,deleted:conflict.localDeleted});changed=true;changedDomains.push(domain)}
          }
        }else _recordConflict(domain,pending,remoteInfo,null,true);
        _domainRevisions[domain]=revision;_domainExists[domain]=true;_applyDomain(_cloudData,domain,record);return;
      }
      if(_syncConflicts[domain])return;
      _domainRevisions[domain]=revision;_domainExists[domain]=true;_applyDomain(candidate,domain,record);_applyDomain(_cloudData,domain,record);changed=true;changedDomains.push(domain);
    });
    _domainSnapshotLoaded=true;
    if(changed){
      var prepared=_prepareOrError(candidate,{importMode:false});STATE=prepared.state;Object.keys(prepared.repairs).forEach(function(domain){if(_syncConflicts[domain]){var conflictError=new Error('A Daily Basics repair crossed an unresolved conflict');conflictError.code='data-validation';throw conflictError}var has=Object.prototype.hasOwnProperty.call(STATE,domain);_queueDomain(domain,STATE[domain],!has,false);if(changedDomains.indexOf(domain)===-1)changedDomains.push(domain)});
      _domainKeys(STATE).forEach(function(domain){if(!_domainExists[domain]&&!_pendingDomains[domain]&&!_syncConflicts[domain])_queueDomain(domain,STATE[domain],false,false)});_localSnapshots=_clone(STATE);
    }
    _commitSyncRecordsOrRestore(refreshRollback);
    if(changed){_rerenderCurrentPage();emitLifeHubChange({action:'remote-apply',domains:changedDomains,source:'sync'})}
    _clearCloudIssue(operation);_updateSyncPresentation();_scheduleCloudFlush();return true;
  }).catch(function(e){
    if(refreshRollback)_restoreSyncTransactionState(refreshRollback);
    console.warn(_safeSyncLog(e,operation));_setCloudIssue(e,operation);return false;
  });
}
document.addEventListener('visibilitychange',function(){if(!document.hidden)_refreshFromCloud()});
window.addEventListener('focus',function(){_refreshFromCloud()});
window.addEventListener('online',function(){_cancelSyncRetry(true);if(_cloudIssue)_attemptCloudRecovery(false);else{_updateSyncPresentation();_flushPendingWrites();_refreshFromCloud()}});
window.addEventListener('offline',function(){_cancelSyncRetry(false);_updateSyncPresentation()});

function handleLifeHubAuthPersistenceResult(error){
  if(error)_setCloudIssue(error,'auth-persistence');
  else{if(typeof _authPersistenceError!=='undefined')_authPersistenceError=null;_clearCloudIssue('auth-persistence');_updateSyncPresentation()}
}
function handleLifeHubSyncAuthState(user,error){
  if(user){_clearCloudIssue('auth');_updateSyncPresentation();if(_syncReady){_flushPendingWrites();_refreshFromCloud()}}
  else{_cancelSyncRetry(false);_setCloudIssue(error||{code:'unauthenticated'},'auth')}
}

function openSyncDetails(){
  var issue=_cloudIssue;if(!issue)return;
  var modal=document.getElementById('modal');var content=document.getElementById('modal-content');if(!modal||!content)return;content.textContent='';
  var title=document.createElement('h2');title.textContent='Cloud sync details';content.appendChild(title);
  var sub=document.createElement('div');sub.className='modal-sub';sub.textContent=issue.guidance;content.appendChild(sub);
  var details=document.createElement('dl');details.className='sync-detail-list';
  var pairs=[['Category',issue.category],['Code',issue.code],['Operation',issue.operation],['Area',issue.domain||'Root metadata']];if(issue.stage)pairs.push(['Stage',issue.stage]);if(issue.field)pairs.push(['Field',issue.field]);if(issue.reason)pairs.push(['Reason',issue.reason]);pairs.push(['Queued areas',String(Object.keys(_pendingDomains).length)],['Recorded',new Date(issue.occurredAt).toLocaleString()]);pairs.forEach(function(pair){var dt=document.createElement('dt');dt.textContent=pair[0];var dd=document.createElement('dd');dd.textContent=pair[1];details.appendChild(dt);details.appendChild(dd)});content.appendChild(details);
  var note=document.createElement('p');note.className='sync-detail-note';note.textContent='Local data and queued changes have not been deleted.';content.appendChild(note);
  var actions=document.createElement('div');actions.className='modal-btns';
  if(issue.category==='auth'){var signIn=document.createElement('button');signIn.type='button';signIn.className='btn btn-accent';signIn.textContent='Sign in';signIn.onclick=function(){closeModal();_showSignIn()};actions.appendChild(signIn)}
  else if(issue.retryable){var retry=document.createElement('button');retry.type='button';retry.className='btn btn-accent';retry.textContent='Retry now';retry.onclick=function(){closeModal();retryCloudSync()};actions.appendChild(retry)}
  var close=document.createElement('button');close.type='button';close.className='btn';close.textContent='Close';close.onclick=closeModal;actions.appendChild(close);content.appendChild(actions);if(typeof presentModal==='function')presentModal();else modal.style.display='flex';
}

function openSyncReview(){
  var modal=document.getElementById('modal');var content=document.getElementById('modal-content');if(!modal||!content)return;content.textContent='';
  var title=document.createElement('h2');title.textContent='Review sync choices';content.appendChild(title);
  var sub=document.createElement('div');sub.className='modal-sub';sub.textContent='Independent habit changes are combined automatically. These choices contain only overlapping edits or changes without a reliable merge base.';content.appendChild(sub);
  var list=document.createElement('div');list.className='sync-conflict-list';content.appendChild(list);
  var domains=Object.keys(_syncConflicts);domains.forEach(function(domain){var item=_syncConflicts[domain];var row=document.createElement('section');row.className='sync-conflict-item';
    var name=document.createElement('strong');name.textContent=domain.replace(/^__/,'').replace(/([A-Z])/g,' $1');row.appendChild(name);
    var detail=document.createElement('div');detail.className='sync-conflict-meta';
    detail.textContent=item.mergeReason==='missing-base'
      ?'This queued change predates merge-base tracking, so an explicit choice is safest.'
      :(item.conflictCount?item.conflictCount+' overlapping change'+(item.conflictCount===1?'':'s')+' remain after combining everything else.':'This device started at revision '+item.baseRevision+'; synced version is revision '+item.cloudRevision+'.');
    row.appendChild(detail);
    var actions=document.createElement('div');actions.className='sync-conflict-actions';
    var keep=document.createElement('button');keep.type='button';keep.className='btn btn-sm btn-accent';keep.textContent='Keep this device';keep.onclick=function(){resolveSyncConflict(domain,'local')};actions.appendChild(keep);
    var cloud=document.createElement('button');cloud.type='button';cloud.className='btn btn-sm';cloud.textContent='Use synced version';cloud.onclick=function(){resolveSyncConflict(domain,'cloud')};actions.appendChild(cloud);row.appendChild(actions);list.appendChild(row);
  });
  if(!domains.length){var empty=document.createElement('p');empty.textContent='No sync choices are waiting.';list.appendChild(empty)}
  var footer=document.createElement('div');footer.className='modal-btns';var close=document.createElement('button');close.type='button';close.className='btn';close.textContent='Close';close.onclick=function(){if(typeof closeModal==='function')closeModal();else modal.style.display='none'};footer.appendChild(close);content.appendChild(footer);if(typeof presentModal==='function')presentModal();else modal.style.display='flex';
}
function resolveSyncConflict(domain,choice){
  var item=_syncConflicts[domain];if(!item)return;
  var chosenData=choice==='cloud'?item.cloudData:item.localData;
  var chosenDeleted=choice==='cloud'?item.cloudDeleted:item.localDeleted;
  if(domain==='habits'&&!chosenDeleted){
    var habitCheck=validateHabitDomainData(chosenData);
    if(!habitCheck.ok){_setCloudIssue({code:'data-validation'},'conflict',{domain:domain});return}
    chosenData=habitCheck.data;
  }
  var transaction=_captureSyncTransactionState(),candidate=_clone(STATE);
  var remoteData=Object.prototype.hasOwnProperty.call(item,'remoteData')?item.remoteData:item.cloudData;
  var remoteDeleted=Object.prototype.hasOwnProperty.call(item,'remoteDeleted')?item.remoteDeleted:item.cloudDeleted;
  var matchesRemote=chosenDeleted===remoteDeleted&&(chosenDeleted||_same(chosenData,remoteData));
  _applyDomain(candidate,domain,{data:chosenData,deleted:chosenDeleted});var prepared;try{prepared=_prepareOrError(candidate,{importMode:false});Object.keys(prepared.repairs||{}).forEach(function(repairDomain){if(repairDomain!==domain&&_syncConflicts[repairDomain]){var conflictError=new Error('A Daily Basics repair crossed an unresolved conflict');conflictError.code='data-validation';throw conflictError}})}catch(error){_setCloudIssue(error,'conflict',{domain:domain});return}
  STATE=prepared.state;_domainRevisions[domain]=item.cloudRevision;_domainExists[domain]=true;_applyDomain(_cloudData,domain,{data:remoteData,deleted:remoteDeleted});
  if(matchesRemote)delete _pendingDomains[domain];
  else _pendingDomains[domain]={domain:domain,data:chosenDeleted?null:_clone(chosenData),deleted:!!chosenDeleted,baseRevision:item.cloudRevision,baseKnown:true,baseData:remoteDeleted?null:_clone(remoteData),baseDeleted:!!remoteDeleted,queuedAt:new Date().toISOString(),clientId:_clientId};
  Object.keys(prepared.repairs||{}).forEach(function(repairDomain){var has=Object.prototype.hasOwnProperty.call(STATE,repairDomain);_queueDomain(repairDomain,STATE[repairDomain],!has,false)});
  delete _syncConflicts[domain];
  try{_localSnapshots=_clone(STATE);_commitSyncRecordsOrRestore(transaction)}catch(error){_updateSyncPresentation();return}
  _updateSyncPresentation();_rerenderCurrentPage();
  emitLifeHubChange({action:'conflict-resolved',domains:[domain].concat(Object.keys(prepared.repairs||{})),source:'local',choice:choice,rendered:true});openSyncReview();if(Object.keys(_pendingDomains).length)_flushPendingWrites();
}

function _downloadJson(payload,name){var blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});var url=URL.createObjectURL(blob);var a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url)},0)}
function downloadLifeHubBackup(prefix){
  var check=validateLifeHubState(STATE,{importMode:false});if(!check.ok)throw new Error(check.errors[0]);
  var payload={version:2,schemaVersion:LIFEHUB_SCHEMA_VERSION,exportedAt:new Date().toISOString(),state:_clone(STATE),domainRevisions:_clone(_domainRevisions)};
  var date=typeof localDateKey==='function'?localDateKey(new Date()):new Date().toISOString().slice(0,10);_downloadJson(payload,(prefix||'life-hub-backup')+'-'+date+'.json');if(!prefix&&typeof showCelebrationToast==='function')showCelebrationToast('Backup saved','📥');return payload;
}
function importLifeHubBackup(){
  var input=document.getElementById('import-file');if(!input||!input.files||!input.files[0])return;var file=input.files[0];if(file.size>LIFEHUB_MAX_IMPORT_BYTES){alert('Import failed: backup is larger than 5 MB.');return}
  var reader=new FileReader();reader.onload=function(event){try{
    var parsed=JSON.parse(event.target.result);var version=Number(parsed.version||1);if(!Number.isInteger(version)||version<1)throw new Error('Invalid backup version.');if(version>2)throw new Error('This backup was created by a newer Life Hub version.');if(!parsed.state)throw new Error('Invalid Life Hub backup.');
    var imported=_clone(parsed.state),prepared=_prepareOrError(imported,{importMode:true});imported=prepared.state;
    var changed=_changedDomains(STATE,imported,false);var summary='This backup will replace '+changed.length+' data area'+(changed.length===1?'':'s')+'. A copy of your current data will download first. Continue?';if(!confirm(summary))return;
    downloadLifeHubBackup('life-hub-pre-import');var transaction=_captureSyncTransactionState();captureUndoSnapshot('Imported backup');STATE=imported;if(!saveState({forceAll:true,undoLabel:'Imported backup'})){_restoreSyncTransactionState(transaction);throw new Error('import-storage')}
    if(typeof closeModal==='function')closeModal();_rerenderCurrentPage();if(typeof showCelebrationToast==='function')showCelebrationToast('Backup imported and queued for sync','📤');
  }catch(e){if(e&&e.safeIssue)_setCloudIssue(e,'import');alert('Import failed. Existing data was left unchanged.')}};reader.onerror=function(){alert('Import failed: the file could not be read.')};reader.readAsText(file);
}
