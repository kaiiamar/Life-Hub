// ============================================================
// REVISIONED DOMAIN PERSISTENCE
// ============================================================
var LIFEHUB_SCHEMA_VERSION=8;
var LIFEHUB_RELEASE='v100';
var LIFEHUB_FINANCE_ADAPTER_V1=Object.freeze({firstSchema:2,lastSchema:8,maxPence:99999999,codes:Object.freeze({debts:'finance-debts-pence-v1',debtPayments:'finance-debt-payments-unversioned-v1',savingsGoals:'finance-savings-goals-pence-v1',savingsDeposits:'finance-savings-deposits-unversioned-v1'})});
var LIFEHUB_SAVINGS_GOAL_ADAPTER_V1=Object.freeze({firstSchema:2,lastSchema:8,maxPence:99999999,baseFields:Object.freeze(['color','current','deadline','icon','id','name','note','priority','target']),monthlyFields:Object.freeze(['color','current','deadline','icon','id','monthlyContribution','name','note','priority','target'])});
var LIFEHUB_RETIRED_BOOLEAN_MARKERS_V1=Object.freeze({__trainingMigrated:true,__hmBlockSeeded:true,__hmBlockV2:true,__hmBlock5wkV3:true});
var LIFEHUB_RETIRED_MARKER_FIELDS_V1=Object.freeze(['data','deleted','revision','schemaVersion','updatedAt','updatedBy']);
var LIFEHUB_HISTORICAL_DOMAIN_FIELDS_V1=Object.freeze(['data','deleted','revision','schemaVersion','updatedAt','updatedBy']);
var LIFEHUB_HISTORICAL_DOMAIN_ADAPTERS_V1=Object.freeze({
  gymTemplates:Object.freeze({firstSchema:2,lastSchema:8,valueClass:'retired-array',diagnosticClass:'historical-retired-array',validate:_historicalRetiredArrayV1}),
  health:Object.freeze({firstSchema:2,lastSchema:8,valueClass:'retired-map',diagnosticClass:'historical-retired-map',validate:_historicalHealthMapV1}),
  heightM:Object.freeze({firstSchema:2,lastSchema:8,valueClass:'profile-scalar',diagnosticClass:'historical-profile-scalar',validate:_historicalHeightMV1}),
  projects:Object.freeze({firstSchema:2,lastSchema:8,valueClass:'retired-array',diagnosticClass:'historical-retired-array',validate:_historicalRetiredArrayV1}),
  roadmapAdded:Object.freeze({firstSchema:2,lastSchema:8,valueClass:'retired-array',diagnosticClass:'historical-retired-array',validate:_historicalRetiredArrayV1}),
  roadmapDueDates:Object.freeze({firstSchema:2,lastSchema:8,valueClass:'preservation-map',diagnosticClass:'historical-preservation-map',validate:_historicalRoadmapDueDatesV1}),
  roadmapEdits:Object.freeze({firstSchema:2,lastSchema:8,valueClass:'preservation-map',diagnosticClass:'historical-preservation-map',validate:_historicalRoadmapEditsV1}),
  roadmapHidden:Object.freeze({firstSchema:2,lastSchema:8,valueClass:'preservation-map',diagnosticClass:'historical-preservation-map',validate:_historicalRoadmapHiddenV1}),
  roadmapMoved:Object.freeze({firstSchema:2,lastSchema:8,valueClass:'preservation-map',diagnosticClass:'historical-preservation-map',validate:_historicalRoadmapMovedV1}),
  weeklyIntentionsLegacy:Object.freeze({firstSchema:3,lastSchema:8,valueClass:'preservation-map',diagnosticClass:'historical-preservation-map',validate:_historicalWeeklyIntentionsLegacyV1}),
  weeklyPlan:Object.freeze({firstSchema:2,lastSchema:8,valueClass:'retired-array',diagnosticClass:'historical-retired-array',validate:_historicalRetiredArrayV1}),
  weightGoal:Object.freeze({firstSchema:2,lastSchema:8,valueClass:'profile-scalar',diagnosticClass:'historical-profile-scalar',validate:_historicalWeightGoalV1})
});
function _retiredBooleanMarkerV1(domain){return LIFEHUB_RETIRED_BOOLEAN_MARKERS_V1[domain]===true}
function _historicalDomainAdapterV1(domain){return domain&&Object.prototype.hasOwnProperty.call(LIFEHUB_HISTORICAL_DOMAIN_ADAPTERS_V1,domain)?LIFEHUB_HISTORICAL_DOMAIN_ADAPTERS_V1[domain]:null}
var LIFEHUB_DIAGNOSTIC_ROOT_SHAPES=Object.freeze(['not-applicable','absent','null','plain-object-state','json-string-state','backup-envelope','journal-envelope','nested-state-wrapper','array','scalar-string','scalar-number','scalar-boolean','scalar-other','firestore-map-wrapper-known','unsupported-object']);
var LIFEHUB_DIAGNOSTIC_SPLIT_PROOFS=Object.freeze(['not-applicable','not-run','root-payload-rejected','split-metadata-missing','split-protocol-version-unsupported','split-generation-incoherent','core-domain-missing','revision-metadata-missing','existence-metadata-mismatch','unknown-domain-id','raw-document-not-object','document-clone-failed','extra-envelope-field','invalid-envelope-metadata','domain-envelope-invalid','domain-value-invalid','composed-state-invalid','local-durable-save-failed','authority-proof-passed']);
var LIFEHUB_DIAGNOSTIC_AUTHORITIES=Object.freeze(['not-applicable','known-root-adapter','validated-split-domains','blocked-before-authority','local-only-fallback']);
var LIFEHUB_DIAGNOSTIC_CODES=Object.freeze(['unknown','firebase-unavailable','local-storage-write','local-storage-quota','local-storage-readback','concurrent-local-save','unauthenticated','permission-denied','invalid-argument','data-loss','failed-precondition','data-validation','invalid-data','unavailable','deadline-exceeded','cancelled','aborted','resource-exhausted','auth/network-request-failed']);
var LIFEHUB_DIAGNOSTIC_OPERATIONS=Object.freeze(['sync','bootstrap','read','write','auth','auth-persistence','cross-tab','import','conflict']);
var LIFEHUB_DIAGNOSTIC_STAGES=Object.freeze(['not-applicable','root-metadata','root-adapter','split-metadata','domain-envelope','domain-validation','composed-state','journal','parse','shape','envelope','current-validation','compatibility','migration','validation']);
var LIFEHUB_VALIDATION_RULE_CODES=Object.freeze(['unknown-validation-rule','invalid-shape','limit-exceeded','invalid-number','invalid-date','invalid-reference','identity-mismatch','duplicate-value','required-field','unsupported-value','unsafe-content','inconsistent-value']);
var LIFEHUB_DIAGNOSTIC_REASONS=Object.freeze(['not-applicable','Root metadata does not match the supported shape.','Stored data does not match the supported shape.','unsupported-json-state','known-adapter-invalid','durable-save-failed'].concat(LIFEHUB_VALIDATION_RULE_CODES));
var LIFEHUB_DIAGNOSTIC_DOMAINS=Object.freeze(['none','goals','habits','workouts','prs','income','expenses','accounts','debts','savingsGoals','metrics','weeklyPlans','reviews','dailyPriorities','trainingEvents','challenges','trainingSessions','dailyCheckIns','reading','cycle','weeklyCheckIns','journal','mood','dailyHighlights','skincare','tasks','relationships','gratitude','wishlist','watchlist','roadmapChecklist','debtPayments','debtCharges','plannedPayments','savingsDeposits','savingsWithdrawals','reminders','water','waterSettings','commitments','netWorthSnapshots','sweep','companion','trainingPlan','weeklyIntention','weeklyIntentions','paydayCheckIns','yearReset','paydayPlan','routine','study','movementOverrides','upkeep','legacy-training-marker','historical-tombstone','historical-retired-array','historical-retired-map','historical-preservation-map','historical-profile-scalar','__lifeHubV75','__lifeHubV76','__dailyBasicsV1','__winterArcHabitIntegrationV2','__mondayWeeksV1','__habitIntegrationsV1','__bodyCompositionPlanV4','__rehabHabitV1','__injuryReentryV1','__challenge75V1','__challenge75NameV1','__winterArcV1','__runHabitRetiredV1','__tasksMigrated','__plannerMigrated']);
var LIFEHUB_VALIDATION_FIELD_TEMPLATES=Object.freeze((function(){
  var values=['state'];
  LIFEHUB_DIAGNOSTIC_DOMAINS.forEach(function(domain){if(domain!=='none'&&domain.indexOf('historical-')!==0&&domain!=='legacy-training-marker')values.push('state.'+domain)});
  var fields={
    habits:['{index}','{index}.id','{index}.name','{index}.freq','{index}.badge','{index}.anchor','{index}.icon','{index}.note','{index}.lifecycle','{index}.lifecycle.{key}','{index}.lifecycle.version','{index}.lifecycle.inactivePeriods','{index}.lifecycle.inactivePeriods.{index}','{index}.lifecycle.inactivePeriods.{index}.{key}','{index}.lifecycle.inactivePeriods.{index}.kind','{index}.lifecycle.inactivePeriods.{index}.from','{index}.lifecycle.inactivePeriods.{index}.to','{index}.startDate','{index}.trackerOwner','{index}.trackerCadence','{index}.trackerCadence.weekdays','{index}.provenanceVersion','{index}.integrationKeys','{index}.integrationKeys.{index}','{index}.logs','{index}.logs.{key}','{index}.logProvenance','{index}.logProvenance.{key}','{index}.logProvenance.{key}.{key}','{index}.logProvenance.{key}.manual','{index}.logProvenance.{key}.sources','{index}.logProvenance.{key}.sources.{key}'],
    challenges:['{key}','{key}.id','{key}.title','{key}.startDate','{key}.endDate','{key}.continuation','{key}.waterTargetMl','{key}.waterGlassMl','{key}.planVersion','{key}.ruleIds','{key}.habitIds','{key}.habitIds.{key}'],
    dailyCheckIns:['{key}','{key}.date','{key}.hipPain','{key}.sleepHours','{key}.steps','{key}.proteinG','{key}.calories','{key}.alcoholState','{key}.balancedPortionsConfirmed','{key}.manualConfirmations','{key}.manualConfirmations.{key}','{key}.plannedWorkoutCompleted','{key}.sessionChoice'],
    trainingSessions:['{key}','{key}.id','{key}.date','{key}.planId','{key}.planVersion','{key}.planContentRevision','{key}.occurrenceId','{key}.code','{key}.status','{key}.durationSec','{key}.startedAt','{key}.completedAt','{key}.manualCompletion','{key}.loggingVersion','{key}.exercises','{key}.exercises.{index}','{key}.exercises.{index}.id','{key}.exercises.{index}.exerciseId','{key}.exercises.{index}.effort','{key}.exercises.{index}.rung','{key}.exercises.{index}.nextRung','{key}.exercises.{index}.sets','{key}.exercises.{index}.sets.{index}','{key}.exercises.{index}.sets.{index}.id','{key}.exercises.{index}.sets.{index}.pain','{key}.exercises.{index}.sets.{index}.effort','{key}.exercises.{index}.sets.{index}.done'],
    movementOverrides:['{key}','{key}.moves.{key}','{key}.moves.{key}.toDate','{key}.alternatives.{key}','{key}.alternatives.{key}.replacedOccurrenceId','{key}.alternatives.{key}.resolution','{key}.completions.{key}','{key}.completions.{key}.date','{key}.notToday','{key}.notToday.{key}'],
    reading:['sessions','sessions.{key}','sessions.{key}.date','sessions.{key}.status','sessions.{key}.elapsedSec','activeSessionId'],
    study:['commitment','sessions.{key}','sessions.{key}.id','sessions.{key}.date','sessions.{key}.minutes','sessions.{key}.note'],
    reviews:['monthly.{key}','monthly.{key}.month','monthly.{key}.worked','monthly.{key}.blocked','monthly.{key}.change','monthly.{key}.matters','legacyMonthly','legacyMonthly.{key}'],
    goals:['{index}','{index}.id','{index}.type','{index}.title','{index}.year','{index}.status','{index}.success','{index}.primary','{index}.quarter','{index}.annualGoalId','{index}.outcome','{index}.link','{index}.why','{index}.checkIn','{index}.measurableTarget','{index}.carriedFromId'],
    reminders:['{index}','{index}.enabled','{index}.schedule'],
    water:['{key}'],waterSettings:['target','glassMl'],weeklyCheckIns:['{key}'],
    debts:['{index}','{index}.id','{index}.name','{index}.balance','{index}.balancePence','{index}.startingBalance','{index}.startingBalancePence','{index}.monthlyTarget','{index}.monthlyTargetPence','{index}.priority','{index}.color','{index}.due','{index}.note','{index}.promoEndsOn','{index}.promoNote'],
    income:['{index}','{index}.id','{index}.name','{index}.amount','{index}.icon','{index}.note','{index}.stream','{index}.date'],
    expenses:['{index}','{index}.id','{index}.name','{index}.amount','{index}.icon','{index}.note','{index}.color','{index}.stream','{index}.date'],
    accounts:['{index}','{index}.id','{index}.name','{index}.type','{index}.balance','{index}.color','{index}.icon','{index}.institution','{index}.target','{index}.rate','{index}.note'],
    plannedPayments:['{index}','{index}.id','{index}.debtId','{index}.amount','{index}.date','{index}.note','{index}.month','{index}.paid','{index}.wasPaid'],
    netWorthSnapshots:['{index}','{index}.date','{index}.value'],
    paydayCheckIns:['{key}','{key}.date','{key}.completedAt'],
    yearReset:['__reset2027V1','welcome2027DismissedV1','__paydayPlan2027V1','paydayPlanNoticeDismissedV1','paydayPlanUnmatchedV1'],
    upkeep:['items','items.{index}','items.{index}.id','items.{index}.name','items.{index}.icon','items.{index}.every','items.{index}.unit','items.{index}.preferredDay','items.{index}.bookable','items.{index}.startFrom','items.{index}.lastDone','items.{index}.nextBooked','items.{index}.course','items.{index}.course.total','items.{index}.course.done','items.{index}.note','items.{index}.archived','log','log.{index}','log.{index}.id','log.{index}.itemId','log.{index}.date','log.{index}.note','__upkeepV1'],
    paydayPlan:['{index}','{index}.id','{index}.payday','{index}.availablePence','{index}.note','{index}.items','{index}.items.{index}','{index}.items.{index}.id','{index}.items.{index}.kind','{index}.items.{index}.refId','{index}.items.{index}.amountPence','{index}.items.{index}.recordId','{index}.items.{index}.note'],
    savingsGoals:['{index}','{index}.id','{index}.name','{index}.target','{index}.targetPence','{index}.current','{index}.currentPence','{index}.monthlyContribution','{index}.monthlyContributionPence','{index}.priority','{index}.icon','{index}.deadline','{index}.note','{index}.color','{index}.isLifetimeIsa'],
    debtPayments:['{index}','{index}.id','{index}.version','{index}.type','{index}.debtId','{index}.date','{index}.amount','{index}.amountPence','{index}.note','{index}.resultingBalancePence','{index}.createdAt'],
    debtCharges:['{index}','{index}.id','{index}.version','{index}.type','{index}.debtId','{index}.date','{index}.amount','{index}.amountPence','{index}.note','{index}.resultingBalancePence','{index}.createdAt'],
    savingsDeposits:['{index}','{index}.id','{index}.version','{index}.type','{index}.goalId','{index}.date','{index}.amount','{index}.amountPence','{index}.note','{index}.resultingCurrentPence','{index}.createdAt'],
    savingsWithdrawals:['{index}','{index}.id','{index}.version','{index}.type','{index}.goalId','{index}.date','{index}.amount','{index}.amountPence','{index}.note','{index}.resultingCurrentPence','{index}.createdAt'],
    cycle:['observedStarts','estimates'],trainingPlan:[],weeklyIntention:[]
  };
  Object.keys(fields).forEach(function(domain){fields[domain].forEach(function(field){values.push('state.'+domain+'.'+field)})});
  return values.filter(function(value,index,list){return list.indexOf(value)===index});
})());
var LIFEHUB_VALIDATION_FIELD_TEMPLATE_SET=Object.freeze((function(){var values=Object.create(null);LIFEHUB_VALIDATION_FIELD_TEMPLATES.forEach(function(field){values[field]=true});return values})());
var LIFEHUB_QUEUE_KEY='lifehub_sync_queue_v2';
var LIFEHUB_CONFLICT_KEY='lifehub_sync_conflicts_v2';
var LIFEHUB_META_KEY='lifehub_local_meta_v2';
var LIFEHUB_CLIENT_KEY='lifehub_client_id_v1';
var LIFEHUB_JOURNAL_HEAD_KEY='lifehub_journal_head_v2';
var LIFEHUB_JOURNAL_PREVIOUS_HEAD_KEY='lifehub_journal_previous_head_v2';
var LIFEHUB_JOURNAL_SLOT_KEYS=['lifehub_journal_generation_0_v2','lifehub_journal_generation_1_v2'];
var LIFEHUB_JOURNAL_LOCK_KEY='lifehub_journal_writer_lock_v2';
var LIFEHUB_V78_JOURNAL_HEAD_KEY='lifehub_journal_head_v1';
var LIFEHUB_V78_JOURNAL_SLOT_KEYS=['lifehub_journal_generation_0_v1','lifehub_journal_generation_1_v1'];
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
var _rootMetadataDisposition='none';
var _pendingSplitRecovery=null;
var _syncRetryTimer=null;
var _syncRetryAttempt=0;
var _syncRetryMaxMs=60000;
var LIFEHUB_ROOT_MAX_AUTO_RETRIES=3;
// v88 one-time cloud replacement. The root document carries a sync epoch; a
// device whose stored epoch differs adopts the validated cloud copy instead of
// merging its stale bookkeeping into it.
var LIFEHUB_SYNC_EPOCH_KEY='lifehub_sync_epoch_v1';
var LIFEHUB_EPOCH_SAFETY_KEY='lifehub_pre_epoch_copy_v1';
var LIFEHUB_CLOUD_REPLACE_TIMEOUT_MS=45000;
var LIFEHUB_CLOUD_REPLACE_MAX_WRITES=450;
var _cloudReplaceBusy=false;
var _epochAdoptionPending=null;
var _epochAdoptionExported=null;
var _epochChangedDuringWrite=false;
var _clientId=_loadClientId();

function _loadClientId(){
  try{var id=localStorage.getItem(LIFEHUB_CLIENT_KEY);if(id)return id;id='web-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);localStorage.setItem(LIFEHUB_CLIENT_KEY,id);return id}catch(e){return 'web-session-'+Math.random().toString(36).slice(2,10)}
}
function _clone(value){return value===undefined?undefined:JSON.parse(JSON.stringify(value))}
// v98: UTF-8 byte count without a Blob. Validation calls this once per stored string,
// and creating that many Blobs made every save slow. The count matches Blob.size,
// including 3 bytes for an unpaired surrogate (encoded as U+FFFD).
function _byteLength(value){var text=typeof value==='string'?value:JSON.stringify(value);if(typeof text!=='string')text=String(text);var bytes=0;for(var i=0;i<text.length;i++){var code=text.charCodeAt(i);if(code<0x80)bytes+=1;else if(code<0x800)bytes+=2;else if(code>=0xD800&&code<=0xDBFF&&i+1<text.length){var next=text.charCodeAt(i+1);if(next>=0xDC00&&next<=0xDFFF){bytes+=4;i++}else bytes+=3}else bytes+=3}return bytes}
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
function _decodeMarkupEntitiesV1(value){
  return String(value).replace(/&#(?:x([0-9a-f]+)|(\d+));?/gi,function(match,hex,decimal){var code=parseInt(hex||decimal,hex?16:10);return code>=0&&code<=1114111&&!(code>=55296&&code<=57343)?String.fromCodePoint(code):match}).replace(/&(colon|tab|newline);/gi,function(match,name){return name.toLowerCase()==='colon'?':':name.toLowerCase()==='tab'?'\t':'\n'})
}
function _hasExecutableMarkupV1(value){
  if(typeof value!=='string')return false;
  var decoded=_decodeMarkupEntitiesV1(value),compact=decoded.replace(/[\u0000-\u0020\u007f-\u009f]+/g,'');
  if(/(?:javascript|vbscript):/i.test(compact)||/^data:image\//i.test(compact))return true;
  if(/<\s*\/?\s*(?:script|iframe|object|embed|style|link|meta|base|svg|math)\b/i.test(decoded))return true;
  if(/<[^>]*[\s"'\/]on[a-z][a-z0-9_-]*\s*=/i.test(decoded))return true;
  if(/<[^>]*\b(?:src|srcset|poster)\s*=/i.test(decoded))return true;
  var tags=decoded.match(/<[^>]*>/g)||[],attribute=/\b(?:href|xlink:href|action|formaction)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
  return tags.some(function(tag){attribute.lastIndex=0;var match;while((match=attribute.exec(tag))){var target=(match[1]||match[2]||match[3]||'').replace(/[\u0000-\u0020\u007f-\u009f]+/g,'');if(/^(?:(?:javascript|vbscript|data):|(?:https?:)?\/\/)/i.test(target))return true}return false})
}
function _historicalSafeTreeV1(value){
  var nodes=0,stringBytes=0,ok=true,seen=typeof WeakSet==='function'?new WeakSet():null,dangerous=Object.create(null);dangerous.__proto__=true;dangerous.prototype=true;dangerous.constructor=true;
  function walk(item,depth){
    if(!ok)return;nodes++;if(nodes>100000||depth>24){ok=false;return}
    if(item===null||typeof item==='boolean')return;
    if(typeof item==='number'){if(!Number.isFinite(item))ok=false;return}
    if(typeof item==='string'){stringBytes+=_byteLength(item);if(item.length>250000||_hasExecutableMarkupV1(item)||/data-lifehub-(?:click|change|input|keydown)\s*=/i.test(item))ok=false;return}
    if(typeof item!=='object'){ok=false;return}
    if(seen){if(seen.has(item)){ok=false;return}seen.add(item)}
    if(Array.isArray(item)){if(item.length>25000){ok=false;return}for(var i=0;i<item.length;i++)walk(item[i],depth+1);return}
    var proto=Object.getPrototypeOf(item);if(proto!==Object.prototype&&proto!==null){ok=false;return}
    var keys=Object.keys(item);if(keys.length>10000){ok=false;return}keys.forEach(function(key){if(dangerous[key]||key.length>250000)ok=false;else walk(item[key],depth+1)})
  }
  walk(value,0);if(!ok||stringBytes>LIFEHUB_MAX_STATE_BYTES)return false;
  try{if(_byteLength(value)>LIFEHUB_MAX_DOMAIN_BYTES)return false;_clone(value)}catch(e){return false}
  return true;
}
function _historicalRetiredArrayV1(value){return Array.isArray(value)&&value.every(_isPlainRecord)&&_historicalSafeTreeV1(value)}
function _historicalHealthMapV1(value){
  if(!_isPlainRecord(value)||!_journalHasOnly(value,['lastSync','steps']))return false;
  if(value.lastSync!==undefined&&!_validJournalTimestamp(value.lastSync,false))return false;
  if(value.steps!==undefined&&(!_isPlainRecord(value.steps)||!Object.keys(value.steps).every(function(key){return _validDateKey(key)&&Number.isInteger(value.steps[key])&&value.steps[key]>=0&&value.steps[key]<=200000})))return false;
  return _historicalSafeTreeV1(value);
}
function _historicalRoadmapKeyV1(value){return typeof value==='string'&&/^[A-Za-z]{3}\d{2}_\d+_\d+$/.test(value)}
function _historicalRoadmapMonthV1(value){return typeof value==='string'&&/^[A-Za-z]{3}\d{2}$/.test(value)}
function _historicalRoadmapDueDatesV1(value){return _isPlainRecord(value)&&Object.keys(value).every(function(key){return _historicalRoadmapKeyV1(key)&&_validDateKey(value[key])})&&_historicalSafeTreeV1(value)}
function _historicalRoadmapEditsV1(value){return _isPlainRecord(value)&&Object.keys(value).every(function(key){var item=value[key];return _historicalRoadmapKeyV1(key)&&_isPlainRecord(item)&&_journalHasOnly(item,['text','note'])&&typeof item.text==='string'&&item.text.trim().length>0&&typeof item.note==='string'})&&_historicalSafeTreeV1(value)}
function _historicalRoadmapHiddenV1(value){return _isPlainRecord(value)&&Object.keys(value).every(function(key){return _historicalRoadmapKeyV1(key)&&typeof value[key]==='boolean'})&&_historicalSafeTreeV1(value)}
function _historicalRoadmapMovedV1(value){return _isPlainRecord(value)&&Object.keys(value).every(function(key){return _historicalRoadmapKeyV1(key)&&_historicalRoadmapMonthV1(value[key])})&&_historicalSafeTreeV1(value)}
function _historicalWeeklyIntentionsLegacyV1(value){
  if(!_isPlainRecord(value))return false;
  var valid=Object.keys(value).every(function(key){var item=value[key];if(!_isPlainRecord(item))return false;var intention=_journalHasOnly(item,['weekKey','text'])&&_validDateKey(item.weekKey)&&typeof item.text==='string';var runDays=_journalHasOnly(item,['easy','quality','long'])&&['easy','quality','long'].every(function(name){return Number.isInteger(item[name])&&item[name]>=0&&item[name]<=6});return intention||runDays});
  return valid&&_historicalSafeTreeV1(value);
}
function _historicalHeightMV1(value){return typeof value==='number'&&Number.isFinite(value)&&value>=1.2&&value<=2.3}
function _historicalWeightGoalV1(value){return typeof value==='number'&&Number.isFinite(value)&&value>=30&&value<=300}
function _legacySavingsPenceV1(value,allowZero){if(typeof value!=='number'||!Number.isFinite(value)||value<(allowZero?0:0.01))return null;var pence=Math.round(value*100);return Math.abs(value-pence/100)<1e-9&&pence<=LIFEHUB_SAVINGS_GOAL_ADAPTER_V1.maxPence?pence:null}
function _historicalSavingsGoalV1(row){
  if(!_isPlainRecord(row)||!_historicalSafeTreeV1(row))return false;
  var keys=Object.keys(row).sort(),base=LIFEHUB_SAVINGS_GOAL_ADAPTER_V1.baseFields,monthly=LIFEHUB_SAVINGS_GOAL_ADAPTER_V1.monthlyFields,shape=_same(keys,base)?'base':_same(keys,monthly)?'monthly':null;if(!shape)return false;
  if(!_validV75Id(row.id)||typeof row.name!=='string'||!row.name.trim()||row.name.length>120)return false;
  if(['High','Medium','Low'].indexOf(row.priority)===-1||typeof row.icon!=='string'||typeof row.note!=='string'||typeof row.color!=='string'||!/^#[0-9A-Fa-f]{6}$/.test(row.color))return false;
  if(row.deadline!==''&&!_validDateKey(row.deadline))return false;
  if(_legacySavingsPenceV1(row.target,false)===null||_legacySavingsPenceV1(row.current,true)===null)return false;
  return shape!=='monthly'||_legacySavingsPenceV1(row.monthlyContribution,true)!==null;
}
function _adaptHistoricalSavingsGoalsV1(state,schemaVersion){
  if(!_isPlainRecord(state)||!Array.isArray(state.savingsGoals))return false;
  if(schemaVersion!==undefined&&(!Number.isSafeInteger(schemaVersion)||schemaVersion<LIFEHUB_SAVINGS_GOAL_ADAPTER_V1.firstSchema||schemaVersion>LIFEHUB_SAVINGS_GOAL_ADAPTER_V1.lastSchema))return false;
  var legacy=[],ids=Object.create(null),valid=true;
  state.savingsGoals.forEach(function(row){
    if(!_isPlainRecord(row)||!_validV75Id(row.id)||ids[row.id]){valid=false;return}ids[row.id]=true;
    var hasPence=['targetPence','currentPence','monthlyContributionPence'].some(function(field){return Object.prototype.hasOwnProperty.call(row,field)});if(hasPence)return;
    if(!_historicalSavingsGoalV1(row)){valid=false;return}legacy.push(row);
  });
  if(!valid||!legacy.length)return false;
  legacy.forEach(function(row){row.targetPence=_legacySavingsPenceV1(row.target,false);row.currentPence=_legacySavingsPenceV1(row.current,true);if(Object.prototype.hasOwnProperty.call(row,'monthlyContribution'))row.monthlyContributionPence=_legacySavingsPenceV1(row.monthlyContribution,true)});return true;
}
function _financeExactKeysV1(row,required,optional){if(!_isPlainRecord(row))return false;var keys=Object.keys(row),allowed=required.concat(optional||[]);return required.every(function(key){return Object.prototype.hasOwnProperty.call(row,key)})&&keys.every(function(key){return allowed.indexOf(key)!==-1})}
function _financeTextV1(value,max,required){return typeof value==='string'&&(!required||value.trim().length>0)&&value.length<=max&&!_hasExecutableMarkupV1(value)}
function _financeSchemaV1(value,required){return !required&&value===undefined||Number.isSafeInteger(value)&&value>=LIFEHUB_FINANCE_ADAPTER_V1.firstSchema&&value<=LIFEHUB_FINANCE_ADAPTER_V1.lastSchema}
function _historicalDebtV1(row){
  if(!_financeExactKeysV1(row,['id','name','balance','priority','color','note'],['due','startingBalance','monthlyTarget'])||!_historicalSafeTreeV1(row))return false;
  return _validV75Id(row.id)&&_financeTextV1(row.name,120,true)&&_legacySavingsPenceV1(row.balance,true)!==null&&['High','Medium','Low'].indexOf(row.priority)!==-1&&/^#[0-9A-Fa-f]{6}$/.test(row.color)&&_financeTextV1(row.note,240,false)&&(row.due===undefined||row.due===''||_validDateKey(row.due))&&(row.startingBalance===undefined||_legacySavingsPenceV1(row.startingBalance,true)!==null)&&(row.monthlyTarget===undefined||_legacySavingsPenceV1(row.monthlyTarget,true)!==null)
}
function _historicalFinanceTransactionV1(row,kind){
  if(!_isPlainRecord(row))return false;var reference=kind==='payment'?'debtId':'goalId',hasVersion=Object.prototype.hasOwnProperty.call(row,'version'),required=['id',reference,'amount','date'];if(kind==='payment'||hasVersion)required.push('note');if(hasVersion)required.push('version');
  if(!_financeExactKeysV1(row,required,[])||!_historicalSafeTreeV1(row)||hasVersion&&row.version!==2)return false;
  return _validV75Id(row.id)&&_validV75Id(row[reference])&&_legacySavingsPenceV1(row.amount,false)!==null&&_validDateKey(row.date)&&row.date>='2000-01-01'&&row.date<='2200-12-31'&&(row.note===undefined||_financeTextV1(row.note,240,false))
}
function _canonicalFinanceTransactionV1(row,kind){
  var reference=kind==='payment'||kind==='charge'?'debtId':'goalId',result=kind==='payment'||kind==='charge'?'resultingBalancePence':'resultingCurrentPence';
  if(!_financeExactKeysV1(row,['id','version','type',reference,'date','amount','amountPence','note'],[result,'createdAt'])||!_historicalSafeTreeV1(row)||row.version!==2||row.type!==kind)return false;
  var pence=_legacySavingsPenceV1(row.amount,false);return _validV75Id(row.id)&&_validV75Id(row[reference])&&pence!==null&&row.amountPence===pence&&_validDateKey(row.date)&&row.date>='2000-01-01'&&row.date<='2200-12-31'&&_financeTextV1(row.note,240,false)&&(row[result]===undefined||Number.isInteger(row[result])&&row[result]>=0&&row[result]<=LIFEHUB_FINANCE_ADAPTER_V1.maxPence)&&(row.createdAt===undefined||typeof row.createdAt==='string'&&!isNaN(Date.parse(row.createdAt)))
}
function _supportedHistoricalPaymentV1(row){return _historicalFinanceTransactionV1(row,'payment')||_canonicalFinanceTransactionV1(row,'payment')}
function _deriveHistoricalStartingBalanceV1(state,debt){
  if(debt.startingBalance!==undefined)return _legacySavingsPenceV1(debt.startingBalance,true);
  if(Array.isArray(state.debtCharges)&&state.debtCharges.some(function(row){return row&&row.debtId===debt.id}))return null;
  var total=_legacySavingsPenceV1(debt.balance,true);if(total===null)return null;
  var rows=Array.isArray(state.debtPayments)?state.debtPayments:[];
  for(var i=0;i<rows.length;i++){var row=rows[i];if(row&&row.debtId===debt.id){if(!_supportedHistoricalPaymentV1(row))return null;var amount=_legacySavingsPenceV1(row.amount,false);if(amount===null||total+amount>LIFEHUB_FINANCE_ADAPTER_V1.maxPence)return null;total+=amount}}
  return total;
}
function _adaptHistoricalFinanceV1(state,domainSchemas,requireSchemas){
  if(!_isPlainRecord(state))return {ok:false,changed:[],codes:{}};domainSchemas=domainSchemas||{};var changed=[],codes={};
  function schema(domain){return _financeSchemaV1(domainSchemas[domain],requireSchemas)}
  function mark(domain){if(changed.indexOf(domain)===-1)changed.push(domain);codes[domain]=LIFEHUB_FINANCE_ADAPTER_V1.codes[domain]}
  if(Array.isArray(state.debts)&&schema('debts')){
    var legacyDebts=[],validDebts=true;state.debts.forEach(function(row){var hasPence=_isPlainRecord(row)&&['balancePence','startingBalancePence','monthlyTargetPence'].some(function(field){return Object.prototype.hasOwnProperty.call(row,field)});if(hasPence)return;if(!_historicalDebtV1(row)){validDebts=false;return}var starting=_deriveHistoricalStartingBalanceV1(state,row);if(starting===null){validDebts=false;return}legacyDebts.push({row:row,starting:starting})});
    if(validDebts&&legacyDebts.length){legacyDebts.forEach(function(item){item.row.balancePence=_legacySavingsPenceV1(item.row.balance,true);if(item.row.startingBalance===undefined)item.row.startingBalance=item.starting/100;item.row.startingBalancePence=item.starting;if(item.row.monthlyTarget!==undefined)item.row.monthlyTargetPence=_legacySavingsPenceV1(item.row.monthlyTarget,true)});mark('debts')}
  }
  [['debtPayments','payment'],['savingsDeposits','deposit']].forEach(function(rule){var domain=rule[0],kind=rule[1],list=state[domain];if(!Array.isArray(list)||!schema(domain))return;var legacy=[],valid=true;list.forEach(function(row){var hasCanonical=_isPlainRecord(row)&&['type','amountPence','resultingBalancePence','resultingCurrentPence','createdAt'].some(function(field){return Object.prototype.hasOwnProperty.call(row,field)});if(hasCanonical)return;if(!_historicalFinanceTransactionV1(row,kind)){valid=false;return}legacy.push(row)});if(valid&&legacy.length){legacy.forEach(function(row){if(row.version===undefined)row.version=2;row.type=kind;row.amountPence=_legacySavingsPenceV1(row.amount,false);if(kind==='deposit'&&row.note===undefined)row.note=''});mark(domain)}});
  if(schema('savingsGoals')&&_adaptHistoricalSavingsGoalsV1(state,domainSchemas.savingsGoals)){mark('savingsGoals')}
  return {ok:true,changed:changed,codes:codes};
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
  var changed=false,today=_localDayKeyNow(),challengeRefs=Object.create(null),retiredTrackerIds={'steps-towards-10k-v1':true,'challenge-45min-movement-v1':true,'challenge-duolingo-v1':true,'challenge-manna-v1':true,'challenge-career-focus-v1':true};Object.keys(state.challenges||{}).forEach(function(key){var ids=state.challenges[key]&&state.challenges[key].habitIds;if(_isPlainRecord(ids))Object.keys(ids).forEach(function(name){if(typeof ids[name]==='string')challengeRefs[ids[name]]=true})});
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
    var compatibleTracker=_isPlainRecord(state.challenges)&&h.freq==='daily'&&!h.managedBy&&!h.managedHabitKey&&!retiredTrackerIds[h.id]&&!challengeRefs[h.id]&&Array.isArray(h.integrationKeys)&&h.integrationKeys.length===0;
    if(compatibleTracker&&h.trackerOwner===undefined){h.trackerOwner='user';h.trackerVersion=1;h.trackerCadence={type:'daily'};changed=true}
  });
  return changed;
}
function _validationPath(path){
  var raw=String(path||'state').split(':')[0].trim().replace(/\[(?:\d+)\]/g,'.{index}').replace(/[^A-Za-z0-9_$.{}-]/g,'').replace(/\.+/g,'.').replace(/^\.|\.$/g,'');
  if(raw==='state')return {domain:'none',fieldTemplate:'state',mapped:true};
  var parts=raw.split('.');if(parts[0]!=='state'||!parts[1])return {domain:'none',fieldTemplate:'state',mapped:false};
  var sourceDomain=parts[1],historical=_historicalDomainAdapterV1(sourceDomain),domain=historical?historical.diagnosticClass:_diagnosticDomain(sourceDomain);if(domain==='none')return {domain:'none',fieldTemplate:'state',mapped:false};
  if(historical||domain.indexOf('historical-')===0||domain==='legacy-training-marker')return {domain:domain,fieldTemplate:'state',mapped:true};
  var direct={challenges:true,trainingSessions:true,dailyCheckIns:true,weeklyCheckIns:true,paydayCheckIns:true,journal:true,mood:true,dailyHighlights:true,weeklyPlans:true,weeklyIntentions:true,water:true,roadmapChecklist:true,dailyPriorities:true};if(direct[domain]&&parts.length>2)parts[2]='{key}';
  if(domain==='challenges'&&parts[3]==='habitIds'&&parts.length>4)parts[4]='{key}';
  if(domain==='movementOverrides'&&parts.length>2){parts[2]='{key}';if(parts.length>4&&['moves','alternatives','completions','notToday'].indexOf(parts[3])!==-1)parts[4]='{key}'}
  if(domain==='reading'&&parts[2]==='sessions'&&parts.length>3)parts[3]='{key}';
  if(domain==='study'&&parts[2]==='sessions'&&parts.length>3)parts[3]='{key}';
  if(domain==='reviews'&&['monthly','quarterly','legacyMonthly'].indexOf(parts[2])!==-1&&parts.length>3)parts[3]='{key}';
  if(domain==='habits'&&parts.length>2){if(parts[2]!=='{index}')parts[2]='{index}';if(parts[3]==='logs'&&parts.length>4)parts[4]='{key}';if(parts[3]==='logProvenance'&&parts.length>4){parts[4]='{key}';if(parts[5]==='sources'&&parts.length>6)parts[6]='{key}'}}
  var template=parts.join('.');if(LIFEHUB_VALIDATION_FIELD_TEMPLATES.indexOf(template)===-1)return {domain:'none',fieldTemplate:'state',mapped:false};
  return {domain:domain,fieldTemplate:template,mapped:true};
}
function _validationChildPath(path,segment){
  var exact=path+'.'+segment;if(LIFEHUB_VALIDATION_FIELD_TEMPLATE_SET[exact]===true)return exact;
  var keyed=path+'.{key}';return LIFEHUB_VALIDATION_FIELD_TEMPLATE_SET[keyed]===true?keyed:'state.__unmapped__';
}
function _validationIndexPath(path){var indexed=path+'.{index}';return LIFEHUB_VALIDATION_FIELD_TEMPLATE_SET[indexed]===true?indexed:'state.__unmapped__'}
function _typedValidationIssue(path,stage,ruleCode){var location=_validationPath(path),fixedStage=_fixedValue(stage,LIFEHUB_DIAGNOSTIC_STAGES,'validation'),fixedRule=location.mapped?_fixedValue(ruleCode,LIFEHUB_VALIDATION_RULE_CODES,'unknown-validation-rule'):'unknown-validation-rule';return {validationIssue:true,domain:location.domain,stage:fixedStage,fieldTemplate:location.fieldTemplate,field:location.fieldTemplate,ruleCode:fixedRule,reason:fixedRule};}
function _validationIssueOrder(a,b){var ad=LIFEHUB_DIAGNOSTIC_DOMAINS.indexOf(a.domain),bd=LIFEHUB_DIAGNOSTIC_DOMAINS.indexOf(b.domain);if(ad===0)ad=999;if(bd===0)bd=999;if(ad!==bd)return ad-bd;var af=LIFEHUB_VALIDATION_FIELD_TEMPLATES.indexOf(a.fieldTemplate),bf=LIFEHUB_VALIDATION_FIELD_TEMPLATES.indexOf(b.fieldTemplate);if(af!==bf)return af-bf;return LIFEHUB_VALIDATION_RULE_CODES.indexOf(a.ruleCode)-LIFEHUB_VALIDATION_RULE_CODES.indexOf(b.ruleCode)}
function _validationCollector(stage){
  var errors=[],first=null,count=0;
  function add(path,message,ruleCode){var issue=_typedValidationIssue(path,stage,ruleCode);count=Math.min(999,count+1);if(!first||_validationIssueOrder(issue,first)<0)first=issue;if(errors.length<12)errors.push(issue.fieldTemplate+': '+String(message||'stored data does not match the supported shape'))}
  function result(extra){if(!count)return Object.assign({ok:true,errors:[]},extra||{});var issue=Object.assign({},first,{errorCount:count});return Object.assign({ok:false,errors:errors,issue:issue,errorCount:count},extra||{})}
  return {add:add,result:result};
}
function _validateHabitRecords(habits,add,state,skipCrossDomainReferences){
  if(!Array.isArray(habits))return;
  if(habits.length>500)add('state.habits','cannot contain more than 500 habits','limit-exceeded');
  var ids=Object.create(null),allowedBadges={fit:true,fin:true,car:true,per:true},allowedAnchors={morning:true,midday:true,evening:true,anytime:true},challengeOwned=Object.create(null),retiredTrackerIds={'steps-towards-10k-v1':true,'challenge-45min-movement-v1':true,'challenge-duolingo-v1':true,'challenge-manna-v1':true,'challenge-career-focus-v1':true};Object.keys(state&&state.challenges||{}).forEach(function(key){var refs=state.challenges[key]&&state.challenges[key].habitIds;if(_isPlainRecord(refs))Object.keys(refs).forEach(function(name){if(typeof refs[name]==='string')challengeOwned[refs[name]]=true})});
  habits.forEach(function(h,index){
    var path='state.habits.{index}';
    if(!_isPlainRecord(h)){add(path,'must be a plain object','invalid-shape');return}
    if(typeof h.id!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(h.id))add(path+'.id','must be 1–80 letters, numbers, underscores, or dashes','unsupported-value');
    else if(ids[h.id])add(path+'.id','must be unique','duplicate-value');else ids[h.id]=true;
    if(typeof h.name!=='string'||!h.name.trim())add(path+'.name','is required','required-field');else if(h.name.length>120)add(path+'.name','cannot exceed 120 characters','limit-exceeded');
    var freq=typeof h.freq==='string'?h.freq.toLowerCase():'';
    if(!/^(daily|weekly|fortnightly|monthly|[1-7]x\/week)$/.test(freq))add(path+'.freq','must be daily, weekly, 1–7x/week, fortnightly, or monthly','unsupported-value');
    if(typeof h.badge!=='string'||!allowedBadges[h.badge])add(path+'.badge','has an unknown category','unsupported-value');
    if(typeof h.anchor!=='string'||!allowedAnchors[h.anchor])add(path+'.anchor','has an unknown time anchor','unsupported-value');
    if(typeof h.icon!=='string')add(path+'.icon','must be text','invalid-shape');else if(h.icon.length>32)add(path+'.icon','cannot exceed 32 characters','limit-exceeded');
    if(typeof h.note!=='string')add(path+'.note','must be text','invalid-shape');else if(h.note.length>500)add(path+'.note','cannot exceed 500 characters','limit-exceeded');
    if(!_isPlainRecord(h.lifecycle))add(path+'.lifecycle','must be an object','invalid-shape');
    else{
      Object.keys(h.lifecycle).forEach(function(key){if(key!=='version'&&key!=='inactivePeriods')add(path+'.lifecycle.{key}','is not supported','unsupported-value')});
      if(h.lifecycle.version!==1)add(path+'.lifecycle.version','must be version 1','unsupported-value');
      if(!Array.isArray(h.lifecycle.inactivePeriods))add(path+'.lifecycle.inactivePeriods','must be an array','invalid-shape');
      else{
        var ranges=h.lifecycle.inactivePeriods,previous=null,openCount=0;
        if(ranges.length>200)add(path+'.lifecycle.inactivePeriods','cannot contain more than 200 ranges','limit-exceeded');
        ranges.forEach(function(range,rangeIndex){
          var rangePath=path+'.lifecycle.inactivePeriods.{index}';
          if(!_isPlainRecord(range)){add(rangePath,'must be an object','invalid-shape');return}
          Object.keys(range).forEach(function(key){if(key!=='kind'&&key!=='from'&&key!=='to')add(rangePath+'.{key}','is not supported','unsupported-value')});
          if(range.kind!=='paused'&&range.kind!=='archived')add(rangePath+'.kind','must be paused or archived','unsupported-value');
          if(!_validDateKey(range.from))add(rangePath+'.from','must be a valid YYYY-MM-DD date','invalid-date');
          if(range.to!==null&&!_validDateKey(range.to))add(rangePath+'.to','must be null or a valid YYYY-MM-DD date','invalid-date');
          if(_validDateKey(range.from)&&range.to!==null&&_validDateKey(range.to)&&range.to<=range.from)add(rangePath+'.to','must be after from','invalid-date');
          if(range.to===null)openCount++;
          if(previous&&_validDateKey(previous.from)&&_validDateKey(range.from)){
            if(previous.to===null)add(rangePath+'.from','cannot follow an open range','duplicate-value');
            else if(_validDateKey(previous.to)&&range.from<previous.to)add(rangePath+'.from','must not overlap the previous range','duplicate-value');
          }
          previous=range;
        });
        if(openCount>1)add(path+'.lifecycle.inactivePeriods','can contain at most one open range','limit-exceeded');
      }
    }
    if(!_validDateKey(h.startDate))add(path+'.startDate','must be a valid YYYY-MM-DD date','invalid-date');
    if(h.trackerOwner===undefined&&(h.trackerVersion!==undefined||h.trackerCadence!==undefined))add(path+'.trackerOwner','is required for Tracker fields','required-field');
    if(h.trackerOwner!==undefined){
      if(h.trackerOwner!=='user'||h.trackerVersion!==1)add(path+'.trackerOwner','must be an explicit Tracker user record','unsupported-value');
      if(h.managedBy!==undefined||h.managedHabitKey!==undefined||retiredTrackerIds[h.id]||challengeOwned[h.id])add(path+'.trackerOwner','cannot be used on managed, retired, or challenge-owned habits','unsupported-value');
      if(!_isPlainRecord(h.trackerCadence))add(path+'.trackerCadence','must be an object','invalid-shape');
      else if(Object.keys(h.trackerCadence).some(function(key){return key!=='type'&&key!=='weekdays'}))add(path+'.trackerCadence','contains an unsupported field','unsupported-value');
      else if(['daily','weekdays'].indexOf(h.trackerCadence.type)===-1)add(path+'.trackerCadence','must be daily or selected weekdays','unsupported-value');
      else if(h.trackerCadence.type==='daily'&&h.trackerCadence.weekdays!==undefined)add(path+'.trackerCadence.weekdays','is allowed only for selected weekdays','inconsistent-value');
      else if(h.trackerCadence.type==='weekdays'){
        var weekdays=h.trackerCadence.weekdays;
        if(weekdays===undefined)add(path+'.trackerCadence.weekdays','is required for selected weekdays','required-field');
        else if(!Array.isArray(weekdays))add(path+'.trackerCadence.weekdays','must be an array','invalid-shape');
        else if(!weekdays.length)add(path+'.trackerCadence.weekdays','must contain at least one weekday','required-field');
        else if(weekdays.length>7)add(path+'.trackerCadence.weekdays','cannot contain more than seven weekdays','limit-exceeded');
        else if(weekdays.some(function(day){return !Number.isInteger(day)||day<1||day>7}))add(path+'.trackerCadence.weekdays','must contain weekdays 1–7','invalid-number');
        else if(weekdays.some(function(day,index){return weekdays.indexOf(day)!==index}))add(path+'.trackerCadence.weekdays','must contain unique weekdays','duplicate-value');
        else if(weekdays.some(function(day,index){return index>0&&weekdays[index-1]>day}))add(path+'.trackerCadence.weekdays','must contain sorted weekdays','inconsistent-value');
      }
      if(Array.isArray(h.integrationKeys)&&h.integrationKeys.length)add(path+'.integrationKeys','Tracker custom habits cannot use managed integrations','unsupported-value');
    }
    if(h.provenanceVersion!==1)add(path+'.provenanceVersion','must be version 1','unsupported-value');
    if(!Array.isArray(h.integrationKeys))add(path+'.integrationKeys','must be an array','invalid-shape');
    else{
      if(h.integrationKeys.length>5)add(path+'.integrationKeys','cannot contain more than 5 links','limit-exceeded');
      h.integrationKeys.forEach(function(key,keyIndex){if(typeof key!=='string'||!LIFEHUB_HABIT_INTEGRATIONS[key])add(path+'.integrationKeys.{index}','has an unknown integration','unsupported-value')});
    }
    if(!_isPlainRecord(h.logs)){add(path+'.logs','must be an object of date completions','invalid-shape');return}
    if(!_isPlainRecord(h.logProvenance)){add(path+'.logProvenance','must be an object','invalid-shape');return}
    var logKeys=Object.keys(h.logs);if(logKeys.length>5000)add(path+'.logs','has too many completion dates','limit-exceeded');
    logKeys.forEach(function(key){
      if(!_validDateKey(key))add(path+'.logs.{key}','must use a valid YYYY-MM-DD date','invalid-date');
      else if(_validDateKey(h.startDate)&&key<h.startDate)add(path+'.logs.{key}','cannot be before the habit start date','invalid-date');
      else if(h.trackerOwner==='user'&&key>_localDayKeyNow())add(path+'.logs.{key}','cannot be in the future','unsupported-value');
      if(h.logs[key]!==true)add(path+'.logs.{key}','must be true or omitted','unsupported-value');
      if(!_habitProvenancePresent(h.logProvenance[key]))add(path+'.logs.{key}','must have completion provenance','invalid-reference');
    });
    var provenanceKeys=Object.keys(h.logProvenance);if(provenanceKeys.length>5000)add(path+'.logProvenance','has too many completion dates','limit-exceeded');
    provenanceKeys.forEach(function(dateKey){
      var entry=h.logProvenance[dateKey],entryPath=path+'.logProvenance.{key}';
      if(!_validDateKey(dateKey))add(entryPath,'must use a valid YYYY-MM-DD date','invalid-date');
      else if(_validDateKey(h.startDate)&&dateKey<h.startDate)add(entryPath,'cannot be before the habit start date','invalid-date');
      else if(h.trackerOwner==='user'&&dateKey>_localDayKeyNow())add(entryPath,'cannot be in the future','unsupported-value');
      if(!_isPlainRecord(entry)){add(entryPath,'must be an object','invalid-shape');return}
      Object.keys(entry).forEach(function(key){if(key!=='manual'&&key!=='sources')add(entryPath+'.{key}','is not supported','unsupported-value')});
      if(entry.manual!==undefined&&entry.manual!==true)add(entryPath+'.manual','must be true or omitted','unsupported-value');
      if(!_isPlainRecord(entry.sources)){add(entryPath+'.sources','must be an object','invalid-shape');return}
      var sourceKeys=Object.keys(entry.sources);if(sourceKeys.length>50)add(entryPath+'.sources','has too many sources','limit-exceeded');
      sourceKeys.forEach(function(sourceKey){
        if(!_validHabitSourceKey(sourceKey)){add(entryPath+'.sources.{key}','has an invalid source key','unsupported-value');return}
        if(entry.sources[sourceKey]!==true)add(entryPath+'.sources.{key}','must be true or omitted','unsupported-value');
        var basics=/^basics:steps__(\d{4}-\d{2}-\d{2})$/.exec(sourceKey);if(!basics)return;
        if(basics[1]!==dateKey||dateKey<'2026-11-02')add(entryPath+'.sources.{key}','must match its post-transition provenance date','invalid-reference');
        if(state&&state.__dailyBasicsV1===true){var owner=h.id==='steps-towards-10k-v1'||h.managedBy==='lifehub'&&h.managedHabitKey==='daily-basics.steps';if(!owner)add(entryPath+'.sources.{key}','is allowed only on the managed Steps habit','invalid-reference');var steps=state.dailyCheckIns&&state.dailyCheckIns[dateKey]&&state.dailyCheckIns[dateKey].steps;if(!skipCrossDomainReferences&&(!Number.isInteger(steps)||steps<8000))add(entryPath+'.sources.{key}','requires at least 8,000 numeric steps for the same date','invalid-reference')}
      });
      if(!_habitProvenancePresent(entry))add(entryPath,'must contain a manual or source completion','required-field');
      if(h.logs[dateKey]!==true)add(entryPath,'must project to logs','identity-mismatch');
    });
  });
}
function validateHabitDomainData(data){
  var holder={habits:_clone(data)};normalizeLifeHubHabits(holder);var collector=_validationCollector('domain-validation');
  if(!Array.isArray(holder.habits))collector.add('state.habits','expected array','invalid-shape');else _validateHabitRecords(holder.habits,collector.add,holder);
  return collector.result({data:holder.habits});
}

function _validateChallengeRecords(challenges,habits,add,winterHabitIntegrationV2){
  if(!_isPlainRecord(challenges))return;
  var legacyHabitKeys=['steps','movement','duolingo','manna','food','alcohol','career'];
  var winterRuleIds=['steps','workout','water','duolingo','reading','manna','alcohol','eating'];
  var habitIds=Object.create(null);(Array.isArray(habits)?habits:[]).forEach(function(h){if(h&&typeof h.id==='string')habitIds[h.id]=true});
  Object.keys(challenges).forEach(function(id){
    var challenge=challenges[id],path='state.challenges.{key}';
    if(!_isPlainRecord(challenge)){add(path,'must be a plain object','invalid-shape');return}
    if(challenge.id!==id)add(path+'.id','must match its challenge key','identity-mismatch');
    if(typeof challenge.title!=='string')add(path+'.title','must be text','invalid-shape');else if(!challenge.title.trim())add(path+'.title','is required','required-field');else if(challenge.title.length>120)add(path+'.title','cannot exceed 120 characters','limit-exceeded');
    if(!_validDateKey(challenge.startDate))add(path+'.startDate','must be a valid YYYY-MM-DD date','invalid-date');
    if(!_validDateKey(challenge.endDate))add(path+'.endDate','must be a valid YYYY-MM-DD date','invalid-date');
    if(_validDateKey(challenge.startDate)&&_validDateKey(challenge.endDate)){
      var a=challenge.startDate.split('-').map(Number),b=challenge.endDate.split('-').map(Number);
      var span=Math.round((Date.UTC(b[0],b[1]-1,b[2])-Date.UTC(a[0],a[1]-1,a[2]))/86400000)+1;
      if(span!==75)add(path+'.endDate','must make the challenge exactly 75 inclusive days','inconsistent-value');
    }
    if(challenge.continuation!=='continue')add(path+'.continuation','must be continue','unsupported-value');
    if(!Number.isFinite(challenge.waterTargetMl)||challenge.waterTargetMl<=0)add(path+'.waterTargetMl','must be a positive number','invalid-number');
    if(!Number.isFinite(challenge.waterGlassMl)||challenge.waterGlassMl<=0)add(path+'.waterGlassMl','must be a positive number','invalid-number');
    if(challenge.definitionVersion===1&&challenge.planId==='winter-arc-75-me-2026'){
      if(challenge.startDate!=='2026-10-05'||challenge.endDate!=='2026-12-18')add(path+'.startDate','must match the immutable Winter Arc dates','invalid-date');
      if(challenge.planVersion!==1)add(path+'.planVersion','must be 1','unsupported-value');
      if(!Array.isArray(challenge.ruleIds)||challenge.ruleIds.length!==8||new Set(challenge.ruleIds).size!==8||winterRuleIds.some(function(rule){return challenge.ruleIds.indexOf(rule)===-1}))add(path+'.ruleIds','must contain the eight Winter Arc rules exactly once','inconsistent-value');
      if(!_isPlainRecord(challenge.habitIds))add(path+'.habitIds','must be an object','invalid-shape');
      else ['duolingo','manna'].concat(winterHabitIntegrationV2?['steps']:[]).forEach(function(key){var value=challenge.habitIds[key];if(typeof value!=='string'||!habitIds[value])add(path+'.habitIds.'+key,'must reference an existing habit','invalid-reference')});
      return;
    }
    if(!_isPlainRecord(challenge.habitIds))add(path+'.habitIds','must be an object','invalid-shape');
    else{
      var references=[];
      legacyHabitKeys.forEach(function(key){
        var value=challenge.habitIds[key];
        if(typeof value!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(value))add(path+'.habitIds.'+key,'must reference a valid habit id','invalid-reference');
        else{references.push(value);if(!habitIds[value])add(path+'.habitIds.'+key,'must reference an existing habit','invalid-reference')}
      });
      if(new Set(references).size!==references.length)add(path+'.habitIds','must reference seven distinct habits','duplicate-value');
    }
  });
}

function _containsRetiredTimerField(value){if(!value||typeof value!=='object')return false;if(Array.isArray(value))return value.some(_containsRetiredTimerField);return Object.keys(value).some(function(key){return ['sessionTimer','restTimer','timerAnchorMs','heartbeatMs','elapsedBeforeSec'].indexOf(key)!==-1||_containsRetiredTimerField(value[key])})}
function _validateRecurringSession(session,id,path,add){
  var revision=session.planContentRevision,baseCode=session.code==='REC-SAFETY'||session.code==='REST-SAFETY'?session.originalCode:session.code,occurrence=null;if(revision==='R2'&&typeof rotationOccurrence==='function'&&_validDateKey(session.date))occurrence=rotationOccurrence(session.date,baseCode);else if(revision==='R1'&&typeof recurringWorkoutOccurrence==='function'&&_validDateKey(session.date)&&session.date<'2026-11-16')occurrence=recurringWorkoutOccurrence(session.date);else{add(path+'.planContentRevision','must be R1 or R2','unsupported-value');return}if(!occurrence){add(path+'.date','must resolve to its revision-specific recurring workout','invalid-reference');return}
  if(session.id!==id||session.id!==occurrence.id||session.occurrenceId!==occurrence.id)add(path+'.id','must match the recurring occurrence identity','identity-mismatch');if(session.planVersion!==1)add(path+'.planVersion','must be version 1','unsupported-value');if(session.planContentRevision!==revision)add(path+'.planContentRevision','must match its historical revision','identity-mismatch');if(_containsRetiredTimerField(session))add(path,'must not contain timer fields','unsupported-value');if(!Number.isFinite(Number(session.durationSec))||Number(session.durationSec)<0)add(path+'.durationSec','must be non-negative','invalid-number');
  if(['planned','in-progress','completed'].indexOf(session.status)===-1)add(path+'.status','is invalid','unsupported-value');var rest=session.code==='REST-SAFETY'&&session.kind==='rest'&&session.qualifies===false,recovery=session.code==='REC-SAFETY'&&session.kind==='recovery'&&session.qualifies===true,raw=session.code===occurrence.code&&session.kind===occurrence.kind&&session.qualifies===true;if(!rest&&!recovery&&!raw)add(path+'.code','must match the recurring workout or an allowed safety choice','identity-mismatch');
  if(session.status==='planned'){
    if(session.startedAt!==undefined||session.completedAt!==undefined||session.manualCompletion!==undefined)add(path+'.startedAt','planned workouts cannot carry start or completion timestamps','invalid-date');
  }else if(session.status==='in-progress'){
    if(typeof session.startedAt!=='string'||isNaN(Date.parse(session.startedAt)))add(path+'.startedAt','in-progress workouts require a valid start time','invalid-date');
    if(session.completedAt!==undefined||session.manualCompletion!==undefined)add(path+'.completedAt','in-progress workouts cannot carry completion data','unsupported-value');
  }else if(session.status==='completed'){
    if(session.manualCompletion!==true)add(path+'.manualCompletion','explicit completion is required','required-field');
    if(typeof session.startedAt!=='string'||typeof session.completedAt!=='string'||isNaN(Date.parse(session.startedAt))||isNaN(Date.parse(session.completedAt))||Date.parse(session.completedAt)<Date.parse(session.startedAt))add(path+'.completedAt','must follow a valid start time','invalid-date');
  }
  if(rest){if(session.label!=='Full rest'||session.originalCode!==occurrence.code||session.lockedBySafety!=='rest')add(path+'.code','must preserve the exact Full Rest safety identity','identity-mismatch');if(session.status==='completed')add(path+'.status','Full Rest cannot be completed','unsupported-value');if((session.exercises||[]).length||session.blockLogs!==undefined)add(path+'.exercises','Full Rest cannot contain workout logs','unsupported-value');return}
  if(session.planVersion===1&&typeof workoutSessionMatchesOccurrence==='function'&&!workoutSessionMatchesOccurrence(session))add(path,'does not match the exact recurring prescription','identity-mismatch');
  if(session.loggingVersion===2){if(!Array.isArray(session.exercises))add(path+'.exercises','must be an array','invalid-shape');else session.exercises.forEach(function(exercise,index){var exercisePath=path+'.exercises.{index}';if(exercise.effort!==null&&exercise.effort!==undefined&&['Easy','Good','Hard','Max'].indexOf(exercise.effort)===-1)add(exercisePath+'.effort','must use Easy, Good, Hard, or Max','inconsistent-value');(exercise.sets||[]).forEach(function(set,setIndex){if(set.effort!==undefined)add(exercisePath+'.sets.{index}.effort','is not allowed in v75 sessions','unsupported-value')})})}else if(session.loggingVersion!==undefined)add(path+'.loggingVersion','must be version 2 when present','unsupported-value');
}

function _validateMovementOverrides(state,add){
  var root=state.movementOverrides;if(root===undefined)return;if(!_isPlainRecord(root)){add('state.movementOverrides','must be an object','invalid-shape');return}
  Object.keys(root).forEach(function(week){var record=root[week],path='state.movementOverrides.{key}',moveTargets={};if(!_validDateKey(week)||new Date(week+'T12:00:00').getDay()!==1){add(path,'must use a Monday date key','invalid-date');return}if(!_isPlainRecord(record)||record.version!==1||!_isPlainRecord(record.moves)||!_isPlainRecord(record.alternatives)||!_isPlainRecord(record.completions)){add(path,'must be a version 1 override record','invalid-shape');return}
    Object.keys(record.moves).forEach(function(id){var move=record.moves[id],p=path+'.moves.{key}',occurrence=typeof fixedWorkoutOccurrence==='function'&&move&&_validDateKey(move.fromDate)?fixedWorkoutOccurrence(move.fromDate):null;if(!_isPlainRecord(move)||move.occurrenceId!==id||!occurrence||occurrence.id!==id||occurrence.code!==move.code||occurrence.required!==true||occurrence.kind!=='strength')add(p,'must reference one required fixed strength occurrence','invalid-reference');if(!move||!_validDateKey(move.toDate)||typeof movementWeekKey==='function'&&movementWeekKey(move.toDate)!==week||move.toDate===move.fromDate)add(p+'.toDate','must be a different date in the same local week','invalid-date');if(move&&_validDateKey(move.toDate)){if(moveTargets[move.toDate])add(p+'.toDate','must not collide with another moved occurrence','duplicate-value');moveTargets[move.toDate]=true;var targetDefault=typeof fixedWorkoutOccurrence==='function'?fixedWorkoutOccurrence(move.toDate):null;if(record.alternatives[move.toDate])add(p+'.toDate','cannot collide with an alternative movement','duplicate-value');if(targetDefault&&targetDefault.required===true&&!record.moves[targetDefault.id])add(p+'.toDate','cannot collide with an unmoved required occurrence','duplicate-value');var sourceAlternative=record.alternatives[move.fromDate];if(!sourceAlternative||sourceAlternative.resolution!=='move'||sourceAlternative.replacedOccurrenceId!==id)add(p,'must be paired with its source-date move alternative','invalid-reference')}});
    Object.keys(record.alternatives).forEach(function(date){var item=record.alternatives[date],p=path+'.alternatives.{key}';if(!_validDateKey(date)||typeof movementWeekKey==='function'&&movementWeekKey(date)!==week)add(p,'must use a date in its week','invalid-date');else if(date>_localDayKeyNow())add(p,'must use a current or past date','invalid-date');if(!_isPlainRecord(item)||item.id!=='movement-alt__'+date||['Hike','Walk','Cycle','Pilates','Mobility','Other'].indexOf(item.type)===-1||!Number.isInteger(item.durationMin)||item.durationMin<1||item.durationMin>1440||typeof item.note!=='string'||item.note.length>240||/[\u0000-\u001f\u007f]/.test(item.note)||['replace','move'].indexOf(item.resolution)===-1)add(p,'contains invalid alternative movement','unsupported-value');if(item&&item.replacedOccurrenceId!==null){var original=typeof fixedWorkoutOccurrence==='function'?fixedWorkoutOccurrence(date):null;if(!original||original.id!==item.replacedOccurrenceId||original.required!==true)add(p+'.replacedOccurrenceId','must reference the same-date required occurrence','invalid-reference')}if(item&&item.resolution==='move'&&(!item.replacedOccurrenceId||!record.moves[item.replacedOccurrenceId]))add(p+'.resolution','must reference its move','invalid-reference');if(item&&item.resolution==='replace'&&item.replacedOccurrenceId&&(record.completions[item.replacedOccurrenceId]||state.dailyCheckIns&&state.dailyCheckIns[date]&&state.dailyCheckIns[date].plannedWorkoutCompleted===true))add(p+'.resolution','cannot replace an already completed strength occurrence','unsupported-value')});
    Object.keys(record.completions).forEach(function(id){var item=record.completions[id],p=path+'.completions.{key}',originalDate=/__R3__(\d{4}-\d{2}-\d{2})__/.exec(id),occurrence=originalDate&&typeof fixedWorkoutOccurrence==='function'?fixedWorkoutOccurrence(originalDate[1]):null;if(!_isPlainRecord(item)||item.occurrenceId!==id||!_validDateKey(item.date)||item.date>_localDayKeyNow()||!occurrence||occurrence.id!==id)add(p,'must reference a current or past fixed occurrence','invalid-reference');var move=record.moves[id];if(move&&item&&item.date!==move.toDate)add(p+'.date','must use the moved date','identity-mismatch');if(!move&&occurrence&&item&&item.date!==occurrence.date)add(p+'.date','must use the fixed date','identity-mismatch')});
    // v98 "Not today" on an optional session. v97 does not read this field and accepts it.
    if(record.notToday!==undefined){if(!_isPlainRecord(record.notToday))add(path+'.notToday','must be an object','invalid-shape');else Object.keys(record.notToday).forEach(function(id){var item=record.notToday[id],p=path+'.notToday.{key}',occurrence=_isPlainRecord(item)&&_validDateKey(item.date)&&typeof fixedWorkoutOccurrence==='function'?fixedWorkoutOccurrence(item.date):null;if(!_isPlainRecord(item)||item.occurrenceId!==id||!occurrence||occurrence.id!==id||occurrence.optional!==true||item.date>_localDayKeyNow()||typeof movementWeekKey==='function'&&movementWeekKey(item.date)!==week)add(p,'must reference a current or past optional fixed occurrence','invalid-reference')})}
  });
}

function _validateWinterArcDomains(state,add){
  _validateMovementOverrides(state,add);
  if(_isPlainRecord(state.dailyCheckIns))Object.keys(state.dailyCheckIns).forEach(function(key){
    var row=state.dailyCheckIns[key],path='state.dailyCheckIns.{key}';if(!_validDateKey(key)){add(path,'key must be a valid date','invalid-date');return}if(!_isPlainRecord(row)){add(path,'must be an object','invalid-shape');return}
    if(row.date!==undefined&&row.date!==key)add(path+'.date','must match its date key','invalid-date');
    [['hipPain',0,10],['sleepHours',0,24],['steps',0,200000],['proteinG',0,1000],['calories',0,20000]].forEach(function(rule){var v=row[rule[0]];if(v!==undefined&&(!Number.isFinite(v)||v<rule[1]||v>rule[2]))add(path+'.'+rule[0],'is outside its allowed range','invalid-number')});
    if(key>='2026-11-02'&&row.steps!==undefined&&!Number.isInteger(row.steps))add(path+'.steps','must be a whole number','invalid-number');
    if(row.alcoholState!==undefined&&['none','special-occasion','outside-plan'].indexOf(row.alcoholState)===-1)add(path+'.alcoholState','is invalid','unsupported-value');
    if(row.balancedPortionsConfirmed!==undefined&&typeof row.balancedPortionsConfirmed!=='boolean')add(path+'.balancedPortionsConfirmed','must be boolean','unsupported-value');
    if(row.manualConfirmations!==undefined){if(!_isPlainRecord(row.manualConfirmations))add(path+'.manualConfirmations','must be an object','invalid-shape');else{Object.keys(row.manualConfirmations).forEach(function(ruleId){if(['reading','workout','eating'].indexOf(ruleId)===-1)add(path+'.manualConfirmations.{key}','is not supported','unsupported-value');else if(row.manualConfirmations[ruleId]!==true)add(path+'.manualConfirmations.{key}','must be true or omitted','unsupported-value')})}}
    if(row.plannedWorkoutCompleted!==undefined&&(key<'2026-11-23'||row.plannedWorkoutCompleted!==true))add(path+'.plannedWorkoutCompleted','must be true or omitted on or after 23 November 2026','unsupported-value');
    if(row.sessionChoice!==undefined&&['recovery','rest','minimum'].indexOf(row.sessionChoice)===-1)add(path+'.sessionChoice','must be recovery, rest or minimum','unsupported-value');
  });
  if(_isPlainRecord(state.trainingSessions))Object.keys(state.trainingSessions).forEach(function(id){
    var session=state.trainingSessions[id],path='state.trainingSessions.{key}';if(!_isPlainRecord(session)){add(path,'must be an object','invalid-shape');return}if(session.id!==id)add(path+'.id','must match its occurrence key','identity-mismatch');if(!_validDateKey(session.date))add(path+'.date','must be a valid date','invalid-date');if(session.planId==='daily-basics-recurring-2026'){_validateRecurringSession(session,id,path,add);return}if(session.planId!=='winter-arc-75-me-2026')add(path+'.planId','must reference Winter Arc','invalid-reference');if(session.planVersion!==1)add(path+'.planVersion','must be version 1','unsupported-value');if(['planned','in-progress','completed'].indexOf(session.status)===-1)add(path+'.status','is invalid','unsupported-value');if(!Array.isArray(session.exercises))add(path+'.exercises','must be an array','invalid-shape');if(!Number.isFinite(Number(session.durationSec))||Number(session.durationSec)<0)add(path+'.durationSec','must be non-negative','invalid-number');
    if(session.planContentRevision!==undefined&&['1.1','1.2','1.3','1.4'].indexOf(session.planContentRevision)===-1)add(path+'.planContentRevision','is not supported','unsupported-value');
    var canonical=typeof winterArcOccurrenceForSession==='function'&&_validDateKey(session.date)?winterArcOccurrenceForSession(session):null;if(!canonical){if(session.planId==='winter-arc-75-me-2026'&&session.planVersion===1)add(path+'.date','must fall inside the Winter Arc block and match its content revision','identity-mismatch')}else if(id!==canonical.id)add(path+'.id','must be the deterministic occurrence id for its content revision','identity-mismatch');
    if(session.occurrenceId!==id)add(path+'.occurrenceId','must match the deterministic occurrence id','identity-mismatch');
    var rawVariant=canonical&&session.code===canonical.code&&session.kind===canonical.kind&&session.qualifies===true,recoveryVariant=canonical&&session.code==='REC-SAFETY'&&session.kind==='recovery'&&session.qualifies===true,restVariant=canonical&&session.code==='REST-SAFETY'&&session.kind==='rest'&&session.qualifies===false;
    if(canonical&&!rawVariant&&!recoveryVariant&&!restVariant)add(path+'.code','must be a canonical or safety-override variant for its content revision','unsupported-value');
    if((recoveryVariant||restVariant)&&(!Array.isArray(session.exercises)||session.exercises.length!==0))add(path+'.exercises','safety override sessions cannot retain active planned exercises','unsupported-value');
    if(session.status==='completed'&&(typeof session.startedAt!=='string'||typeof session.completedAt!=='string'))add(path+'.completedAt','completed sessions require start and completion timestamps','invalid-date');
    var expectedDefs=[],canonicalExerciseDefs={},enforceCurrentContent=canonical&&canonical.planContentRevision==='1.4';if(canonical&&rawVariant&&enforceCurrentContent){expectedDefs=canonical.exercises||[];expectedDefs.forEach(function(def){canonicalExerciseDefs[def.id]=def});if(!Array.isArray(session.exercises)||session.exercises.length!==expectedDefs.length)add(path+'.exercises','must contain every scheduled exercise','required-field')}
    var exerciseIds={},setIds={};
    (Array.isArray(session.exercises)?session.exercises:[]).forEach(function(ex,ei){var ep=path+'.exercises.{index}';if(!_isPlainRecord(ex)||typeof ex.id!=='string'||typeof ex.exerciseId!=='string'){add(ep,'must have stable IDs','required-field');return}if(ex.id!==id+'__'+ex.exerciseId)add(ep+'.id','must be deterministic','identity-mismatch');if(exerciseIds[ex.exerciseId])add(ep+'.exerciseId','must be unique','duplicate-value');exerciseIds[ex.exerciseId]=true;var scheduledDef=enforceCurrentContent&&canonical&&canonical.exercises&&(canonical.exercises||[]).find(function(def){return def.id===ex.exerciseId}),allowed=!enforceCurrentContent||!!scheduledDef;if(!allowed)add(ep+'.exerciseId','is not part of the scheduled occurrence','invalid-reference');if(enforceCurrentContent&&scheduledDef&&scheduledDef.mode==='ladder'){var maxRung=Math.max(1,Number(scheduledDef.rungs||7));if(!Number.isFinite(Number(ex.rung))||Number(ex.rung)<1||Number(ex.rung)>maxRung)add(ep+'.rung','must be within the exercise ladder','invalid-number');if(ex.nextRung!==undefined&&(Number(ex.nextRung)<1||Number(ex.nextRung)>maxRung))add(ep+'.nextRung','must be within the exercise ladder','invalid-number')}var expectedDef=canonicalExerciseDefs[ex.exerciseId];if(expectedDef){var expectedSets=expectedDef.mode==='skill'?1:(expectedDef.fixedSets!==undefined?expectedDef.fixedSets:(expectedDef.phaseSets&&expectedDef.phaseSets[canonical.phase.key]!==undefined?expectedDef.phaseSets[canonical.phase.key]:canonical.phase.mainSets));if(!Array.isArray(ex.sets)||ex.sets.length<expectedSets||ex.sets.length>12)add(ep+'.sets','must keep the scheduled minimum and contain at most 12 sets','limit-exceeded')}if(!Array.isArray(ex.sets))add(ep+'.sets','must be an array','invalid-shape');else if(ex.sets.length>12)add(ep+'.sets','can contain at most 12 sets','limit-exceeded');(Array.isArray(ex.sets)?ex.sets:[]).forEach(function(set,si){var sp=ep+'.sets.{index}';if(!_isPlainRecord(set)||typeof set.id!=='string')add(sp,'must have a stable ID','required-field');else{if(set.id.indexOf(ex.id+'__')!==0||set.id.length>180||!/^[A-Za-z0-9_-]+$/.test(set.id))add(sp+'.id','must be a safe ID namespaced to its exercise','unsupported-value');if(setIds[set.id])add(sp+'.id','must be unique','duplicate-value');setIds[set.id]=true;if(set.pain!==undefined&&['None','Niggle','Stop'].indexOf(set.pain)===-1)add(sp+'.pain','is invalid','unsupported-value');if(set.effort!==undefined&&['Easy','Right','Hard'].indexOf(set.effort)===-1)add(sp+'.effort','is invalid','unsupported-value');if(set.done!==undefined&&typeof set.done!=='boolean')add(sp+'.done','must be boolean','unsupported-value')}})});
  });
  if(_isPlainRecord(state.reading)){
    if(!_isPlainRecord(state.reading.sessions))add('state.reading.sessions','must be an object','invalid-shape');
    else Object.keys(state.reading.sessions).forEach(function(id){var item=state.reading.sessions[id],path='state.reading.sessions.{key}';if(!_isPlainRecord(item)||item.id!==id)add(path,'must be an ID-keyed record','identity-mismatch');else{if(!_validDateKey(item.date))add(path+'.date','must be a valid date','invalid-date');if(['active','completed'].indexOf(item.status)===-1)add(path+'.status','is invalid','unsupported-value');if(item.elapsedSec!==undefined&&(!Number.isFinite(item.elapsedSec)||item.elapsedSec<0))add(path+'.elapsedSec','must be non-negative','invalid-number')}});
    if(state.reading.activeSessionId!==null&&state.reading.activeSessionId!==undefined&&(!state.reading.sessions||!state.reading.sessions[state.reading.activeSessionId]))add('state.reading.activeSessionId','must reference a reading session','invalid-reference');
  }
  if(_isPlainRecord(state.weeklyCheckIns))Object.keys(state.weeklyCheckIns).forEach(function(key){if(!_validDateKey(key)||new Date(key+'T12:00:00').getDay()!==1)add('state.weeklyCheckIns.{key}','must use a Monday date key','invalid-date')});
  if(_isPlainRecord(state.water))Object.keys(state.water).forEach(function(key){var value=state.water[key];if(!_validDateKey(key))add('state.water.{key}','must use a valid date','invalid-date');else if(!Number.isFinite(value)||value<0||value>100)add('state.water.{key}','must be a finite non-negative glass-unit total','invalid-number')});
  if(_isPlainRecord(state.waterSettings)){if(state.waterSettings.target!==undefined&&(!Number.isInteger(state.waterSettings.target)||state.waterSettings.target<1||state.waterSettings.target>20))add('state.waterSettings.target','must be a whole number from 1 to 20','invalid-number');if(state.waterSettings.glassMl!==undefined&&(!Number.isInteger(state.waterSettings.glassMl)||state.waterSettings.glassMl<50||state.waterSettings.glassMl>2000))add('state.waterSettings.glassMl','must be a whole number from 50 to 2,000','invalid-number')}
  if(_isPlainRecord(state.cycle)){if(!Array.isArray(state.cycle.observedStarts))add('state.cycle.observedStarts','must be an array','invalid-shape');else state.cycle.observedStarts.forEach(function(key){if(!_validDateKey(key))add('state.cycle.observedStarts','contains an invalid date','invalid-date')});if(!Array.isArray(state.cycle.estimates))add('state.cycle.estimates','must be an array','invalid-shape')}
}

function _validateDailyBasicsState(state,add,skipCrossDomainReferences){
  if(!state||state.__dailyBasicsV1!==true)return;
  var managed=(state.habits||[]).filter(function(h){return h&&h.managedBy==='lifehub'&&h.managedHabitKey==='daily-basics.steps'}),linked=(state.habits||[]).filter(function(h){return h&&Array.isArray(h.integrationKeys)&&h.integrationKeys.indexOf('lifehub.steps.8000')!==-1});
  if(managed.length!==1)add('state.habits','must contain exactly one managed Daily Basics Steps habit','required-field');if(linked.length!==1||managed[0]&&linked[0]!==managed[0])add('state.habits','must link 8,000-step evidence only to the canonical managed Steps habit','identity-mismatch');
  var restIds={};Object.keys(state.trainingSessions||{}).forEach(function(id){var session=state.trainingSessions[id];if(session&&(session.planContentRevision==='R1'||session.planContentRevision==='R2')&&session.code==='REST-SAFETY')restIds[id]=true});(state.habits||[]).forEach(function(item,itemIndex){Object.keys(item&&item.logProvenance||{}).forEach(function(dateKey){Object.keys(item.logProvenance[dateKey].sources||{}).forEach(function(source){var match=/^workout:(.+)$/.exec(source);if(match&&restIds[match[1]])add('state.habits.{index}.logProvenance.{key}','Full Rest cannot publish workout evidence','unsupported-value')})})});
  // v100: a queued change carries its older cloud copy, checked here against the new state. Steps and the habit tick live in two
  // domains, so comparing them there refused every save that crossed 8,000 steps. The full state is still compared.
  var habit=managed[0];if(!habit||skipCrossDomainReferences)return;Object.keys(state.dailyCheckIns||{}).forEach(function(dateKey){if(dateKey<'2026-11-02')return;var steps=(state.dailyCheckIns[dateKey]||{}).steps,source=!!(habit.logProvenance&&habit.logProvenance[dateKey]&&habit.logProvenance[dateKey].sources&&habit.logProvenance[dateKey].sources['basics:steps__'+dateKey]===true);if((Number.isInteger(steps)&&steps>=8000)!==source)add('state.habits','must keep numeric Steps and same-date Basics provenance in sync','invalid-reference')});
}

function _validV75Id(value){return typeof value==='string'&&/^[A-Za-z0-9_-]{1,120}$/.test(value)}
function _validateV75Domains(state,add,skipCrossDomainReferences){
  if(state.study&&state.study.version===2){var commitment=state.study.commitment;if(!_isPlainRecord(commitment)||commitment.startDate!=='2026-11-16'||commitment.endDate!=='2026-12-31'||commitment.targetPerWeek!==3||commitment.minimumMinutes!==30||commitment.time!=='14:00'||!Array.isArray(commitment.dueDays)||commitment.dueDays.join(',')!=='1,4,5')add('state.study.commitment','must match the temporary AWS study commitment','identity-mismatch')}
  (state.goals||[]).forEach(function(goal,index){if(!goal||goal.version!==2)return;var path='state.goals.{index}';if(goal.type!=='annual'&&goal.type!=='quarterly')add(path+'.type','must be annual or quarterly','unsupported-value');if(typeof goal.title!=='string'||!goal.title.trim())add(path+'.title','is required','required-field');else if(goal.title.length>120)add(path+'.title','cannot exceed 120 characters','limit-exceeded');if(!Number.isInteger(goal.year)||goal.year<2000||goal.year>2200)add(path+'.year','must be a valid year','invalid-number');if(['On track','Needs attention','Paused','Complete'].indexOf(goal.status)===-1)add(path+'.status','is invalid','unsupported-value');if(goal.type==='annual'){if(typeof goal.success!=='string')add(path+'.success','must be text','invalid-shape');else if(!goal.success.trim())add(path+'.success','is required','required-field');else if(goal.success.length>500)add(path+'.success','cannot exceed 500 characters','limit-exceeded');if(typeof goal.primary!=='boolean')add(path+'.primary','must be boolean','unsupported-value')}if(goal.type==='quarterly'){if(!/^Q[1-4]$/.test(goal.quarter))add(path+'.quarter','must be Q1–Q4','unsupported-value');if(goal.annualGoalId!==null&&goal.annualGoalId!==undefined&&typeof goal.annualGoalId!=='string')add(path+'.annualGoalId','must be a goal id or null','invalid-reference');if(goal.outcome!==null&&goal.outcome!==undefined&&(!_isPlainRecord(goal.outcome)||['Complete','Carry forward','Change','Let go'].indexOf(goal.outcome.kind)===-1))add(path+'.outcome','is invalid','unsupported-value')}});
  var monthly=state.reviews&&state.reviews.monthly||{};Object.keys(monthly).forEach(function(key){var row=monthly[key],path='state.reviews.monthly.{key}';if(!row||row.version!==2)return;if(!/^\d{4}-\d{2}$/.test(key)||row.month!==key)add(path+'.month','must match its YYYY-MM key','invalid-date');['worked','blocked','change','matters'].forEach(function(field){if(typeof row[field]!=='string')add(path+'.'+field,'must be text','invalid-shape');else if(row[field].length>2000)add(path+'.'+field,'cannot exceed 2,000 characters','limit-exceeded')})});
  var sessions=state.study&&state.study.sessions||{};Object.keys(sessions).forEach(function(id){var row=sessions[id],path='state.study.sessions.{key}';if(!row||row.version!==2)return;if(row.id!==id)add(path+'.id','must match its key','identity-mismatch');if(!_validDateKey(row.date)||row.date<'2026-11-16'||row.date>'2026-12-31')add(path+'.date','must be within the active study commitment','invalid-date');if(!Number.isInteger(row.minutes)||row.minutes<1||row.minutes>600)add(path+'.minutes','must be 1–600 actual minutes','invalid-number');if(row.note!==undefined){if(typeof row.note!=='string')add(path+'.note','must be text','invalid-shape');else if(row.note.length>240)add(path+'.note','cannot exceed 240 characters','limit-exceeded')}});
  (state.reminders||[]).forEach(function(item,index){if(!item||['aws-study','today-v2','skincare-am','skincare-pm','week-reset','monthly-reset'].indexOf(item.id)===-1)return;var path='state.reminders.{index}';if(typeof item.enabled!=='boolean')add(path+'.enabled','must be boolean','unsupported-value');if(!_isPlainRecord(item.schedule)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(item.schedule.time||''))add(path+'.schedule','must contain a valid local time','inconsistent-value');if(item.id==='aws-study'&&(!Array.isArray(item.schedule.days)||item.schedule.days.some(function(day){return !Number.isInteger(day)||day<0||day>6})||item.startDate!=='2026-11-16'||item.endDate!=='2026-12-31'))add(path+'.schedule','must use valid study days and the study date boundaries','invalid-date');if(item.id==='monthly-reset'&&(item.schedule.type!=='monthly-last-weekday'||!Number.isInteger(item.schedule.weekday)||item.schedule.weekday<0||item.schedule.weekday>6))add(path+'.schedule','must use the last Sunday','invalid-date')});
  if(state.savingsDeposits!==undefined&&!Array.isArray(state.savingsDeposits))add('state.savingsDeposits','expected array','invalid-shape');
  (Array.isArray(state.savingsDeposits)?state.savingsDeposits:[]).forEach(function(row,index){var path='state.savingsDeposits.{index}';if(!row){add(path,'must be an object','invalid-shape');return}if(typeof row.id!=='string')add(path+'.id','must be a safe stable ID','unsupported-value');if(typeof row.goalId!=='string')add(path+'.goalId','must reference a savings goal','invalid-reference');if(!_validDateKey(row.date))add(path+'.date','must be a valid date','invalid-date');if(!Number.isFinite(row.amount)||row.amount<=0)add(path+'.amount','must be a positive number','invalid-number')});
  if(_isPlainRecord(state.paydayCheckIns))Object.keys(state.paydayCheckIns).forEach(function(key){var row=state.paydayCheckIns[key];if(!_validDateKey(key)||!_isPlainRecord(row)||row.date!==key)add('state.paydayCheckIns.{key}','must be keyed by its local date','identity-mismatch')});
  // v93: one-time flags are true; the payday seed's unmatched list holds only its fixed labels.
  if(_isPlainRecord(state.yearReset)&&Object.keys(state.yearReset).some(function(key){var value=state.yearReset[key];if(key==='paydayPlanUnmatchedV1')return !Array.isArray(value)||value.length<1||value.length>7||value.some(function(label){return ['Barclaycard','Amex','Monzo Flex','PayPal','Very credit card','Very','House Deposit'].indexOf(label)===-1});return ['__reset2027V1','welcome2027DismissedV1','__paydayPlan2027V1','paydayPlanNoticeDismissedV1'].indexOf(key)===-1||value!==true}))add('state.yearReset','must contain only completed reset flags','unsupported-value');
  var v75GoalIds={},annualGoalIds={},quarterGoalIds={};(state.goals||[]).forEach(function(goal,index){if(!goal||goal.version!==2)return;var path='state.goals.{index}';if(!_validV75Id(goal.id))add(path+'.id','must be a safe stable ID','unsupported-value');else if(v75GoalIds[goal.id])add(path+'.id','must be unique','duplicate-value');else v75GoalIds[goal.id]=true;if(goal.type==='annual'&&_validV75Id(goal.id))annualGoalIds[goal.id]=true;if(goal.type==='quarterly'&&_validV75Id(goal.id))quarterGoalIds[goal.id]=true;if(goal.link!==undefined&&goal.link!==''){if(typeof goal.link!=='string')add(path+'.link','must be text','invalid-shape');else if(goal.link.length>500)add(path+'.link','cannot exceed 500 characters','limit-exceeded');else if(!/^https:\/\//i.test(goal.link))add(path+'.link','must use https://','unsupported-value')}['why','checkIn','measurableTarget'].forEach(function(field){if(goal[field]!==undefined){if(typeof goal[field]!=='string')add(path+'.'+field,'must be text','invalid-shape');else if(goal[field].length>500)add(path+'.'+field,'cannot exceed 500 characters','limit-exceeded')}})});
  (state.goals||[]).forEach(function(goal,index){if(!goal||goal.version!==2||goal.type!=='quarterly')return;var path='state.goals.{index}';if(goal.annualGoalId!==null&&goal.annualGoalId!==undefined&&(!_validV75Id(goal.annualGoalId)||!annualGoalIds[goal.annualGoalId]))add(path+'.annualGoalId','must reference an existing v75 annual goal','invalid-reference');if(goal.carriedFromId!==undefined&&(!_validV75Id(goal.carriedFromId)||!quarterGoalIds[goal.carriedFromId]))add(path+'.carriedFromId','must reference an existing v75 quarterly goal','invalid-reference')});
  Object.keys(sessions).forEach(function(id){var row=sessions[id],path='state.study.sessions.{key}';if(row&&row.version===2&&(!_validV75Id(id)||!_validV75Id(row.id)))add(path+'.id','must be a safe stable ID','unsupported-value')});
  var debtIds={},savingGoalIds={};(state.debts||[]).forEach(function(row){if(row&&_validV75Id(row.id))debtIds[row.id]=true});(state.savingsGoals||[]).forEach(function(row){if(row&&_validV75Id(row.id))savingGoalIds[row.id]=true});
  // v93 payday plan: optional array domain of paydays, each with planned debt and savings lines in integer pence.
  if(state.paydayPlan!==undefined&&!Array.isArray(state.paydayPlan))add('state.paydayPlan','expected array','invalid-shape');
  var paydayIds={};(Array.isArray(state.paydayPlan)?state.paydayPlan:[]).forEach(function(row){var path='state.paydayPlan.{index}';if(!_financeExactKeysV1(row,['id','payday','items'],['availablePence','note'])){add(path,'contains unsupported or missing fields','invalid-shape');return}if(!_validV75Id(row.id))add(path+'.id','must be a safe stable ID','unsupported-value');else if(paydayIds[row.id])add(path+'.id','must be unique','duplicate-value');else paydayIds[row.id]=true;if(!_validDateKey(row.payday)||row.payday<'2000-01-01'||row.payday>'2200-12-31')add(path+'.payday','must be a real supported YYYY-MM-DD date','invalid-date');if(row.availablePence!==undefined&&(!Number.isInteger(row.availablePence)||row.availablePence<0||row.availablePence>99999999))add(path+'.availablePence','must be integer pence in range','invalid-number');if(row.note!==undefined&&(typeof row.note!=='string'||row.note.length>120||_hasExecutableMarkupV1(row.note)))add(path+'.note','must be safe text up to 120 characters','limit-exceeded');if(!Array.isArray(row.items)){add(path+'.items','expected array','invalid-shape');return}var lineIds={};row.items.forEach(function(line){var linePath=path+'.items.{index}';if(!_financeExactKeysV1(line,['id','kind','refId','amountPence','recordId'],['note'])){add(linePath,'contains unsupported or missing fields','invalid-shape');return}if(!_validV75Id(line.id))add(linePath+'.id','must be a safe stable ID','unsupported-value');else if(lineIds[line.id])add(linePath+'.id','must be unique','duplicate-value');else lineIds[line.id]=true;if(line.kind!=='debt'&&line.kind!=='saving')add(linePath+'.kind','must be debt or saving','unsupported-value');else if(!_validV75Id(line.refId)||!skipCrossDomainReferences&&!(line.kind==='debt'?debtIds:savingGoalIds)[line.refId])add(linePath+'.refId','must reference an existing debt or savings goal','invalid-reference');if(!Number.isInteger(line.amountPence)||line.amountPence<1||line.amountPence>99999999)add(linePath+'.amountPence','must be integer pence in range','invalid-number');if(line.recordId!==null&&!_validV75Id(line.recordId))add(linePath+'.recordId','must be null or a safe stable ID','unsupported-value');if(line.note!==undefined&&(typeof line.note!=='string'||line.note.length>80||_hasExecutableMarkupV1(line.note)))add(linePath+'.note','must be safe text up to 80 characters','limit-exceeded')})});
  (state.debtPayments||[]).forEach(function(row,index){if(!row||row.version!==2)return;var path='state.debtPayments.{index}';if(!_validV75Id(row.id))add(path+'.id','must be a safe stable ID','unsupported-value');if(!_validV75Id(row.debtId)||!skipCrossDomainReferences&&!debtIds[row.debtId])add(path+'.debtId','must reference an existing debt','invalid-reference');if(!_validDateKey(row.date))add(path+'.date','must be a valid date','invalid-date');if(!Number.isFinite(row.amount)||row.amount<=0)add(path+'.amount','must be a positive number','invalid-number')});
  (Array.isArray(state.savingsDeposits)?state.savingsDeposits:[]).forEach(function(row,index){if(!row||row.version!==2)return;var path='state.savingsDeposits.{index}';if(!_validV75Id(row.id))add(path+'.id','must be a safe stable ID','unsupported-value');if(!_validV75Id(row.goalId)||!skipCrossDomainReferences&&!savingGoalIds[row.goalId])add(path+'.goalId','must reference an existing savings goal','invalid-reference')});
  if(state.reviews&&state.reviews.legacyMonthly!==undefined){if(!_isPlainRecord(state.reviews.legacyMonthly))add('state.reviews.legacyMonthly','must be an object','invalid-shape');else Object.keys(state.reviews.legacyMonthly).forEach(function(key){if(!/^\d{4}-\d{2}$/.test(key)||!_isPlainRecord(state.reviews.legacyMonthly[key])||state.reviews.legacyMonthly[key].version===2)add('state.reviews.legacyMonthly.{key}','must preserve one legacy monthly review','inconsistent-value')})}
}

// v99 Upkeep: optional domain of repeating self-care items and their done log. Runs only when the domain is present.
function _validateUpkeepV99(state,add){
  if(state.upkeep===undefined)return;
  var root=state.upkeep,base='state.upkeep';
  if(!_financeExactKeysV1(root,['items','log'],['__upkeepV1'])){add(base,'contains unsupported or missing fields','invalid-shape');return}
  if(root.__upkeepV1!==undefined&&root.__upkeepV1!==true)add(base+'.__upkeepV1','must be true when set','unsupported-value');
  if(!Array.isArray(root.items)){add(base+'.items','expected array','invalid-shape');return}
  if(!Array.isArray(root.log)){add(base+'.log','expected array','invalid-shape');return}
  function date(value,path){if(!_validDateKey(value)||value<'2000-01-01'||value>'2200-12-31')add(path,'must be a real supported YYYY-MM-DD date','invalid-date')}
  function optionalDate(value,path){if(value!==null)date(value,path)}
  function text(value,path,max,required){if(typeof value!=='string')add(path,'must be text','invalid-shape');else if(required&&!value.trim())add(path,'is required','required-field');else if(value.length>max)add(path,'cannot exceed '+max+' characters','limit-exceeded');else if(_hasExecutableMarkupV1(value))add(path,'must be safe bounded text','unsafe-content')}
  var itemIds=Object.create(null),logIds=Object.create(null);
  root.items.forEach(function(item){var path=base+'.items.{index}';if(!_financeExactKeysV1(item,['id','name','every','unit','bookable','startFrom','lastDone','nextBooked','course','note','archived'],['icon','preferredDay'])){add(path,'contains unsupported or missing fields','invalid-shape');return}
    if(!_validV75Id(item.id))add(path+'.id','must be a safe stable ID','unsupported-value');else if(itemIds[item.id])add(path+'.id','must be unique','duplicate-value');else itemIds[item.id]=true;
    text(item.name,path+'.name',40,true);if(item.icon!==undefined)text(item.icon,path+'.icon',16,false);
    if(!Number.isInteger(item.every)||item.every<1||item.every>24)add(path+'.every','must be a whole number from 1 to 24','invalid-number');
    if(item.unit!=='weeks'&&item.unit!=='months')add(path+'.unit','must be weeks or months','unsupported-value');
    if(item.preferredDay!==undefined&&item.preferredDay!==null&&['mon','tue','wed','thu','fri','sat','sun'].indexOf(item.preferredDay)===-1)add(path+'.preferredDay','must be a weekday or null','unsupported-value');
    if(typeof item.bookable!=='boolean')add(path+'.bookable','must be boolean','unsupported-value');if(typeof item.archived!=='boolean')add(path+'.archived','must be boolean','unsupported-value');
    optionalDate(item.startFrom,path+'.startFrom');optionalDate(item.lastDone,path+'.lastDone');optionalDate(item.nextBooked,path+'.nextBooked');
    if(item.course!==null){if(!_financeExactKeysV1(item.course,['total','done'],[]))add(path+'.course','must be null or a total and done count','invalid-shape');else{if(!Number.isInteger(item.course.total)||item.course.total<1||item.course.total>99)add(path+'.course.total','must be a whole number from 1 to 99','invalid-number');if(!Number.isInteger(item.course.done)||item.course.done<0||item.course.done>999)add(path+'.course.done','must be a whole number from 0 to 999','invalid-number')}}
    text(item.note,path+'.note',120,false);
  });
  root.log.forEach(function(row){var path=base+'.log.{index}';if(!_financeExactKeysV1(row,['id','itemId','date','note'],[])){add(path,'contains unsupported or missing fields','invalid-shape');return}
    if(!_validV75Id(row.id))add(path+'.id','must be a safe stable ID','unsupported-value');else if(logIds[row.id])add(path+'.id','must be unique','duplicate-value');else logIds[row.id]=true;
    if(typeof row.itemId!=='string'||!itemIds[row.itemId])add(path+'.itemId','must reference an upkeep item','invalid-reference');
    date(row.date,path+'.date');text(row.note,path+'.note',120,false);
  });
}
function _validateV76Finance(state,add,skipCrossDomainReferences){
  if(state.__lifeHubV76!==true)return;
  var max=99999999,debtIds=Object.create(null),goalIds=Object.create(null),transactionIds=Object.create(null);
  function exact(row,required,optional,path){if(!_financeExactKeysV1(row,required,optional)){add(path,'contains unsupported or missing fields','invalid-shape');return false}return true}
  function moneyPair(row,legacy,pence,path,allowZero){var value=row[pence];if(!Number.isInteger(value)||value<(allowZero?0:1)||value>max)add(path+'.'+pence,'must be integer pence in range','invalid-number');if(typeof row[legacy]!=='number'||!Number.isFinite(row[legacy])||Number.isInteger(value)&&row[legacy]!==value/100)add(path+'.'+legacy,'must exactly match canonical pence','invalid-number')}
  function stableMoney(row,field,path,allowZero){if(_legacySavingsPenceV1(row[field],allowZero)===null)add(path+'.'+field,'must be an exact bounded monetary value','invalid-number')}
  function stableText(row,field,path,max,required){var value=row[field];if(typeof value!=='string')add(path+'.'+field,'must be text','invalid-shape');else if(required&&!value.trim())add(path+'.'+field,'is required','required-field');else if(value.length>max)add(path+'.'+field,'cannot exceed '+max+' characters','limit-exceeded');else if(_hasExecutableMarkupV1(value))add(path+'.'+field,'must be safe bounded text','unsafe-content')}
  function entity(row,index,kind){var debt=kind==='debt',path='state.'+(debt?'debts':'savingsGoals')+'.{index}',required=debt?['id','name','balance','balancePence','startingBalance','startingBalancePence','priority','color','note']:['id','name','target','targetPence','current','currentPence','priority','icon','deadline','note','color'],optional=debt?['due','monthlyTarget','monthlyTargetPence','promoEndsOn','promoNote']:['monthlyContribution','monthlyContributionPence','isLifetimeIsa'];if(!_isPlainRecord(row)){add(path,'must be a plain object','invalid-shape');return}var allowed=required.concat(optional);if(Object.keys(row).some(function(field){return allowed.indexOf(field)===-1}))add(path+'.note','contains unsupported fields','invalid-shape');if(!_validV75Id(row.id))add(path+'.id','must be a safe stable ID','unsupported-value');else{var ids=debt?debtIds:goalIds;if(ids[row.id])add(path+'.id','must be unique','duplicate-value');ids[row.id]=true}stableText(row,'name',path,120,true);if(debt){moneyPair(row,'balance','balancePence',path,true);moneyPair(row,'startingBalance','startingBalancePence',path,true);if(row.monthlyTarget!==undefined||row.monthlyTargetPence!==undefined)moneyPair(row,'monthlyTarget','monthlyTargetPence',path,true);if(['High','Medium','Low'].indexOf(row.priority)===-1)add(path+'.priority','is invalid','unsupported-value');if(!/^#[0-9A-Fa-f]{6}$/.test(row.color))add(path+'.color','must be a hex color','unsupported-value');if(row.due!==undefined&&row.due!==''&&!_validDateKey(row.due))add(path+'.due','must be a valid date','invalid-date');stableText(row,'note',path,240,false);if(row.promoEndsOn!==undefined&&(!_validDateKey(row.promoEndsOn)||row.promoEndsOn<'2000-01-01'||row.promoEndsOn>'2200-12-31'))add(path+'.promoEndsOn','must be a real supported YYYY-MM-DD date','invalid-date');if(row.promoNote!==undefined)stableText(row,'promoNote',path,120,false)}else{moneyPair(row,'target','targetPence',path,false);moneyPair(row,'current','currentPence',path,true);if(row.monthlyContribution!==undefined||row.monthlyContributionPence!==undefined)moneyPair(row,'monthlyContribution','monthlyContributionPence',path,true);if(['High','Medium','Low'].indexOf(row.priority)===-1)add(path+'.priority','is invalid','unsupported-value');stableText(row,'icon',path,32,false);if(row.deadline!==''&&!_validDateKey(row.deadline))add(path+'.deadline','must be a valid date','invalid-date');stableText(row,'note',path,240,false);if(!/^#[0-9A-Fa-f]{6}$/.test(row.color))add(path+'.color','must be a hex color','unsupported-value');if(row.isLifetimeIsa!==undefined&&typeof row.isLifetimeIsa!=='boolean')add(path+'.isLifetimeIsa','must be boolean','unsupported-value')}}
  (Array.isArray(state.debts)?state.debts:[]).forEach(function(row,index){entity(row,index,'debt')});(Array.isArray(state.savingsGoals)?state.savingsGoals:[]).forEach(function(row,index){entity(row,index,'goal')});
  function transaction(listName,type,reference,owners,resultField){var list=state[listName];if(!Array.isArray(list)){add('state.'+listName,'expected array','invalid-shape');return}(list||[]).forEach(function(row,index){var path='state.'+listName+'.{index}';if(!_isPlainRecord(row)){add(path,'must be a plain object','invalid-shape');return}if(!_validV75Id(row.id))add(path+'.id','must be a safe stable ID','unsupported-value');else if(transactionIds[row.id])add(path+'.id','must be unique','duplicate-value');else transactionIds[row.id]=true;if(row.version!==2){add(path+'.version','must be version 2','unsupported-value');return}if(row.type!==type)add(path+'.type','is invalid','unsupported-value');if(!_validV75Id(row[reference])||!skipCrossDomainReferences&&!owners[row[reference]])add(path+'.'+reference,'must reference an existing record','invalid-reference');if(!_validDateKey(row.date)||row.date<'2000-01-01'||row.date>'2200-12-31')add(path+'.date','must be a real supported YYYY-MM-DD date','invalid-date');moneyPair(row,'amount','amountPence',path,false);if(row.note===undefined)add(path+'.note','is required','required-field');else stableText(row,'note',path,240,false);if(row[resultField]!==undefined&&(!Number.isInteger(row[resultField])||row[resultField]<0||row[resultField]>max))add(path+'.'+resultField,'must be valid integer pence','invalid-number');if(row.createdAt!==undefined&&(typeof row.createdAt!=='string'||isNaN(Date.parse(row.createdAt))))add(path+'.createdAt','must be an ISO date','invalid-date');var allowed=['id','version','type',reference,'date','amount','amountPence','note',resultField,'createdAt'];if(Object.keys(row).some(function(field){return allowed.indexOf(field)===-1}))add(path+'.createdAt','contains unsupported fields','invalid-shape')})}
  transaction('debtCharges','charge','debtId',debtIds,'resultingBalancePence');transaction('debtPayments','payment','debtId',debtIds,'resultingBalancePence');transaction('savingsDeposits','deposit','goalId',goalIds,'resultingCurrentPence');transaction('savingsWithdrawals','withdrawal','goalId',goalIds,'resultingCurrentPence');
  function stableList(domain,required,optional,check){var rows=state[domain],ids=Object.create(null);if(!Array.isArray(rows))return;rows.forEach(function(row,index){var path='state.'+domain+'.{index}';if(!exact(row,required,optional,path))return;if(!_validV75Id(row.id))add(path+'.id','must be a safe stable ID','unsupported-value');else if(ids[row.id])add(path+'.id','must be unique','duplicate-value');else ids[row.id]=true;check(row,path)})}
  function stream(row,path){if(row.stream!==undefined&&row.stream!=='main'&&row.stream!=='side')add(path+'.stream','must be main or side','unsupported-value');if(row.date!==undefined&&(!_validDateKey(row.date)||row.date<'2000-01-01'||row.date>'2200-12-31'))add(path+'.date','must be a supported date','invalid-date')}
  stableList('income',['id','name','amount','icon','note'],['stream','date'],function(row,path){stableText(row,'name',path,120,true);stableText(row,'icon',path,32,false);stableText(row,'note',path,240,false);stableMoney(row,'amount',path,true);stream(row,path)});
  stableList('expenses',['id','name','amount','icon','note','color'],['stream','date'],function(row,path){stableText(row,'name',path,120,true);stableText(row,'icon',path,32,false);stableText(row,'note',path,240,false);stableMoney(row,'amount',path,true);stream(row,path);if(!/^#[0-9A-Fa-f]{6}$/.test(row.color))add(path+'.color','must be a hex color','unsupported-value')});
  stableList('accounts',['id','name','type','balance','color','icon','institution'],['target','rate','note'],function(row,path){stableText(row,'name',path,120,true);stableText(row,'icon',path,32,false);stableText(row,'institution',path,120,false);if(row.note!==undefined)stableText(row,'note',path,240,false);if(['savings','investment'].indexOf(row.type)===-1)add(path+'.type','is invalid','unsupported-value');stableMoney(row,'balance',path,true);if(row.target!==undefined)stableMoney(row,'target',path,true);if(row.rate!==undefined&&(!Number.isFinite(row.rate)||row.rate<0||row.rate>100))add(path+'.rate','must be a bounded rate','invalid-number');if(!/^#[0-9A-Fa-f]{6}$/.test(row.color))add(path+'.color','must be a hex color','unsupported-value')});
  var plannedIds=Object.create(null);(Array.isArray(state.plannedPayments)?state.plannedPayments:[]).forEach(function(row,index){var path='state.plannedPayments.{index}';if(!exact(row,['id','debtId','amount','date','note','month','paid'],['wasPaid'],path))return;if(!_validV75Id(row.id))add(path+'.id','must be a safe stable ID','unsupported-value');else if(plannedIds[row.id])add(path+'.id','must be unique','duplicate-value');else plannedIds[row.id]=true;if(!_validV75Id(row.debtId)||!skipCrossDomainReferences&&!debtIds[row.debtId])add(path+'.debtId','must reference an existing debt','invalid-reference');stableMoney(row,'amount',path,false);if(row.date!==''&&(!_validDateKey(row.date)||row.date<'2000-01-01'||row.date>'2200-12-31'))add(path+'.date','must be empty or a supported date','invalid-date');if(!/^\d{4}-(?:0[1-9]|1[0-2])$/.test(row.month)||row.month<'2000-01'||row.month>'2200-12'||row.date&&row.date.slice(0,7)!==row.month)add(path+'.month','must match its supported YYYY-MM date month','invalid-date');stableText(row,'note',path,240,false);if(typeof row.paid!=='boolean'||row.wasPaid!==undefined&&typeof row.wasPaid!=='boolean')add(path+'.paid','must use boolean status flags','unsupported-value')});
  var snapshotDates=Object.create(null);(Array.isArray(state.netWorthSnapshots)?state.netWorthSnapshots:[]).forEach(function(row,index){var path='state.netWorthSnapshots.{index}';if(!exact(row,['date','value'],[],path))return;if(!_validDateKey(row.date))add(path+'.date','must be a valid date','invalid-date');else if(snapshotDates[row.date])add(path+'.date','must be unique','duplicate-value');else snapshotDates[row.date]=true;if(typeof row.value!=='number'||!Number.isFinite(row.value)||_legacySavingsPenceV1(Math.abs(row.value),true)===null)add(path+'.value','must be an exact bounded number','invalid-number')});
  if(_isPlainRecord(state.paydayCheckIns))Object.keys(state.paydayCheckIns).forEach(function(key){var row=state.paydayCheckIns[key],path='state.paydayCheckIns.{key}';if(!exact(row,['date','completedAt'],[],path))return;if(!_validDateKey(key)||row.date!==key)add(path+'.date','must match its date key','identity-mismatch');if(typeof row.completedAt!=='string'||isNaN(Date.parse(row.completedAt)))add(path+'.completedAt','must be an ISO date','invalid-date')});
}

function validateLifeHubState(state,options){
  options=options||{};var collector=_validationCollector('validation'),add=collector.add;
  if(state&&typeof state==='object'&&!Array.isArray(state)){try{state=_clone(state)}catch(e){add('state','could not be serialized','invalid-shape');return collector.result()}if(!options.envelopeOnly&&!options.strictCurrent)normalizeLifeHubHabits(state)}
  var nodes=0;var stringBytes=0;var dangerous=Object.create(null);dangerous.__proto__=true;dangerous.prototype=true;dangerous.constructor=true;
  var typeRules={goals:'array',habits:'array',workouts:'array',prs:'object',income:'array',expenses:'array',accounts:'array',debts:'array',savingsGoals:'array',metrics:'object',weeklyPlans:'object',reviews:'object',dailyPriorities:'object',trainingEvents:'array',challenges:'object',trainingSessions:'object',dailyCheckIns:'object',reading:'object',cycle:'object',weeklyCheckIns:'object',journal:'object',mood:'object',dailyHighlights:'object',skincare:'object',tasks:'array',relationships:'array',gratitude:'array',wishlist:'array',watchlist:'array',roadmapChecklist:'object',debtPayments:'array',debtCharges:'array',plannedPayments:'array',savingsDeposits:'array',savingsWithdrawals:'array',reminders:'array',water:'object',waterSettings:'object',commitments:'array',netWorthSnapshots:'array',sweep:'object',companion:'object'};
  // Optional areas added with the R2 routine; older stored states predate them.
  var optionalTypeRules={routine:'object',study:'object',paydayCheckIns:'object',yearReset:'object',movementOverrides:'object',upkeep:'object'};
  function walk(value,path,depth){
    nodes++;if(nodes>100000){add(path,'too many values','limit-exceeded');return}if(depth>24){add(path,'nesting is too deep','limit-exceeded');return}
    if(value===null||typeof value==='boolean')return;
    if(typeof value==='number'){if(!Number.isFinite(value))add(path,'number must be finite','invalid-number');return}
    if(typeof value==='string'){
      stringBytes+=_byteLength(value);if(value.length>250000)add(path,'text value is too long','limit-exceeded');
      if(/^data:image\//i.test(value))add(path,'embedded images are not supported','unsafe-content');
      if(/data-lifehub-(?:click|change|input|keydown)\s*=/i.test(value))add(path,'delegated command markup is not allowed','unsafe-content');
      if(options.importMode&&_hasExecutableMarkupV1(value))add(path,'executable markup is not allowed','unsafe-content');
      return;
    }
    if(typeof value!=='object'){add(path,'unsupported value type','invalid-shape');return}
    if(Array.isArray(value)){if(value.length>25000)add(path,'array is too large','limit-exceeded');var indexedPath=_validationIndexPath(path);for(var i=0;i<value.length;i++)walk(value[i],indexedPath,depth+1);return}
    var proto=Object.getPrototypeOf(value);if(proto!==Object.prototype&&proto!==null){add(path,'must be a plain object','invalid-shape');return}
    var keys=Object.keys(value);if(keys.length>10000)add(path,'object has too many fields','limit-exceeded');
    keys.forEach(function(key){var childPath=_validationChildPath(path,key);if(dangerous[key])add(childPath,'unsafe field name','unsafe-content');else walk(value[key],childPath,depth+1)});
  }
  if(!state||typeof state!=='object'||Array.isArray(state))add('state','must be an object','invalid-shape');
  else{
    Object.keys(state).forEach(function(key){if(!_validDomainName(key))add('state.'+key,'invalid domain name','unsupported-value')});
    Object.keys(LIFEHUB_HISTORICAL_DOMAIN_ADAPTERS_V1).forEach(function(key){if(Object.prototype.hasOwnProperty.call(state,key)&&!LIFEHUB_HISTORICAL_DOMAIN_ADAPTERS_V1[key].validate(state[key]))add('state.'+key,'does not match its historical compatibility shape','identity-mismatch')});
    Object.keys(optionalTypeRules).forEach(function(key){if(state[key]!==undefined&&!_isPlainRecord(state[key]))add('state.'+key,'expected object','invalid-shape')});Object.keys(typeRules).forEach(function(key){if(state[key]===undefined){if(options.requireCore)add('state.'+key,'required data area is missing','required-field');return}var expected=typeRules[key];var actual=Array.isArray(state[key])?'array':(state[key]===null?'null':typeof state[key]);if(actual!==expected)add('state.'+key,'expected '+expected,'invalid-shape')});
    if(!options.envelopeOnly){
      _validateHabitRecords(state.habits,add,state,options.skipCrossDomainReferences===true);
      _validateDailyBasicsState(state,add,options.skipCrossDomainReferences===true);
      _validateChallengeRecords(state.challenges,state.habits,add,state.__winterArcHabitIntegrationV2===true);
      _validateWinterArcDomains(state,add);
      if(!options.skipV75Validation)_validateV75Domains(state,add,options.skipCrossDomainReferences===true);
      _validateV76Finance(state,add,options.skipCrossDomainReferences===true);
      _validateUpkeepV99(state,add);
    }
    if(options.requireCore&&state.trainingPlan===undefined)add('state.trainingPlan','required data area is missing','required-field');
    if(options.requireCore&&state.weeklyIntention===undefined)add('state.weeklyIntention','required data area is missing','required-field');
    if(state.trainingPlan!==undefined&&state.trainingPlan!==null&&(typeof state.trainingPlan!=='object'||Array.isArray(state.trainingPlan)))add('state.trainingPlan','expected object or null','invalid-shape');
    if(state.weeklyIntention!==undefined&&state.weeklyIntention!==null&&(typeof state.weeklyIntention!=='object'||Array.isArray(state.weeklyIntention)))add('state.weeklyIntention','expected object or null','invalid-shape');
    walk(state,'state',0);
  }
  if(stringBytes>LIFEHUB_MAX_STATE_BYTES)add('state','contains too much text','limit-exceeded');
  try{if(_byteLength(state)>LIFEHUB_MAX_STATE_BYTES)add('state','backup exceeds '+Math.round(LIFEHUB_MAX_STATE_BYTES/1048576)+' MB','limit-exceeded')}catch(e){add('state','could not be serialized','invalid-shape')}
  if(state&&typeof state==='object')_domainKeys(state).forEach(function(key){try{if(_byteLength(state[key])>LIFEHUB_MAX_DOMAIN_BYTES)add('state.'+key,'domain exceeds '+Math.round(LIFEHUB_MAX_DOMAIN_BYTES/1024)+' KB','limit-exceeded')}catch(e){add('state.'+key,'could not be serialized','invalid-shape')}});
  return collector.result();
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
function _fixedValue(value,allowed,fallback){return typeof value==='string'&&allowed.indexOf(value)!==-1?value:fallback}
function _cloudBehaviorCode(error){var source=error&&error.error?error.error:error;return (source&&source.code?String(source.code).toLowerCase():'unknown').replace(/^firestore\//,'')}
function _safeCloudCode(error){return _fixedValue(_cloudBehaviorCode(error),LIFEHUB_DIAGNOSTIC_CODES,'unknown')}
function _knownDataDomain(domain){return !!(domain&&_validDomainName(domain)&&((DEFAULT_STATE&&Object.prototype.hasOwnProperty.call(DEFAULT_STATE,domain))||(/^__[A-Za-z0-9]+V\d+$/.test(domain)&&typeof STATE!=='undefined'&&typeof STATE[domain]==='boolean')||_retiredBooleanMarkerV1(domain)||_historicalDomainAdapterV1(domain)))}
function _diagnosticDomain(domain){return typeof domain==='string'&&LIFEHUB_DIAGNOSTIC_DOMAINS.indexOf(domain)!==-1?domain:'none'}
function _diagnosticField(field){return typeof field==='string'&&LIFEHUB_VALIDATION_FIELD_TEMPLATES.indexOf(field)!==-1?field:'state'}
function _diagnosticMeta(value){
  value=value&&typeof value==='object'?value:{};var rawStage=value.stage,rawDomain=value.diagnosticDomain||value.domain,rawField=value.fieldTemplate||value.field,rawRule=value.ruleCode||value.reason,stage=_fixedValue(rawStage,LIFEHUB_DIAGNOSTIC_STAGES,'not-applicable'),structured=value.validationIssue===true;
  var rootShape=_fixedValue(value.rootShape,LIFEHUB_DIAGNOSTIC_ROOT_SHAPES,'not-applicable'),splitProof=_fixedValue(value.splitProof,LIFEHUB_DIAGNOSTIC_SPLIT_PROOFS,'not-applicable'),authority=_fixedValue(value.authority,LIFEHUB_DIAGNOSTIC_AUTHORITIES,'not-applicable');
  var diagnosticDomain=_diagnosticDomain(rawDomain),field=_diagnosticField(rawField),reason=_fixedValue(rawRule,LIFEHUB_DIAGNOSTIC_REASONS,structured?'unknown-validation-rule':'not-applicable');
  var knownStage=LIFEHUB_DIAGNOSTIC_STAGES.indexOf(rawStage)!==-1,knownDomain=LIFEHUB_DIAGNOSTIC_DOMAINS.indexOf(rawDomain)!==-1,knownField=LIFEHUB_VALIDATION_FIELD_TEMPLATES.indexOf(rawField)!==-1,knownRule=LIFEHUB_VALIDATION_RULE_CODES.indexOf(rawRule)!==-1&&rawRule!=='unknown-validation-rule',knownRootLocation=rawDomain==='none'&&rawField==='state';
  if(structured&&(!knownStage||!knownDomain||!knownField||!knownRule||(diagnosticDomain==='none'&&!knownRootLocation))){diagnosticDomain='none';field='state';reason='unknown-validation-rule'}
  var errorCount=Number.isSafeInteger(value.errorCount)?Math.min(999,Math.max(0,value.errorCount)):structured?1:0;
  return {validationIssue:structured,rootShape:rootShape,splitProof:splitProof,diagnosticDomain:diagnosticDomain,authority:authority,stage:stage,field:field,fieldTemplate:field,reason:reason,ruleCode:reason,errorCount:errorCount};
}
function _applyDiagnosticMeta(issue,value){var meta=_diagnosticMeta(value);issue.validationIssue=meta.validationIssue;issue.rootShape=meta.rootShape;issue.splitProof=meta.splitProof;issue.diagnosticDomain=meta.diagnosticDomain;issue.authority=meta.authority;issue.stage=meta.stage;issue.field=meta.field;issue.fieldTemplate=meta.fieldTemplate;issue.reason=meta.reason;issue.ruleCode=meta.ruleCode;issue.errorCount=meta.errorCount;return issue}
function _safeSyncLog(error,operation,options){var issue=_classifyCloudError(error,operation,options);return ['sync',issue.code,issue.operation,issue.diagnosticDomain,issue.stage,issue.field,issue.reason,issue.errorCount,issue.splitProof,issue.authority].join(' | ')}
function _classifyCloudError(error,operation,options){
  options=options||{};var behaviorCode=_cloudBehaviorCode(error),code=_safeCloudCode(error);var offline=typeof navigator!=='undefined'&&navigator.onLine===false;var category='unknown';
  var safe=error&&error.safeIssue&&typeof error.safeIssue==='object'?error.safeIssue:{};var requestedDomain=options.domain||safe.domain,requestedHistorical=_historicalDomainAdapterV1(requestedDomain);var meta=_diagnosticMeta({validationIssue:safe.validationIssue===true,rootShape:safe.rootShape||options.rootShape,splitProof:safe.splitProof||options.splitProof,diagnosticDomain:safe.diagnosticDomain||safe.domain||options.diagnosticDomain||(requestedHistorical&&requestedHistorical.diagnosticClass)||requestedDomain,authority:safe.authority||options.authority,stage:safe.stage,field:safe.field,fieldTemplate:safe.fieldTemplate,reason:safe.reason,ruleCode:safe.ruleCode,errorCount:safe.errorCount});
  var rootDisposition=['known-legacy-root-migrated','legacy-root-ignored-after-split-validation','unsupported-root-blocked-incomplete-split','local-durable-save-failed'].indexOf(options.rootDisposition)!==-1?options.rootDisposition:null;
  operation=_fixedValue(operation,LIFEHUB_DIAGNOSTIC_OPERATIONS,'sync');
  if(operation==='auth-persistence')category='auth-persistence';
  else if(code==='local-storage-write'||code==='local-storage-quota'||code==='local-storage-readback')category='storage';
  else if(behaviorCode==='unauthenticated'||behaviorCode.indexOf('auth/')===0&&behaviorCode!=='auth/network-request-failed')category='auth';
  else if(behaviorCode==='permission-denied')category='rules';
  else if(['invalid-argument','data-loss','failed-precondition','data-validation','invalid-data'].indexOf(behaviorCode)!==-1)category='data';
  else if(offline||['unavailable','deadline-exceeded','cancelled','aborted','resource-exhausted','auth/network-request-failed'].indexOf(behaviorCode)!==-1)category='network';
  var copy={
    storage:{message:'This device could not save locally. Your last saved data is still available.',guidance:'Retry the local save. If storage remains full, export the validated saved data without clearing browser storage.'},
    network:{message:'Cloud sync is waiting for a connection. Your changes remain queued on this device.',guidance:'Check the connection, then retry. Life Hub will also retry automatically with a short backoff.'},
    auth:{message:'Sign in is required before cloud sync can continue.',guidance:'Sign in again. Queued changes will remain on this device until authentication succeeds.'},
    'auth-persistence':{message:'This browser could not keep the Firebase session between visits.',guidance:'Sync can continue for this session. Retry session storage or review browser privacy and storage settings.'},
    rules:{message:'Cloud sync does not have permission to read or write this data.',guidance:'Confirm the deployed Firestore rules allow this signed-in account and the domain collection.'},
    data:{message:'A cloud data check stopped sync to protect your saved information.',guidance:'Review the error code and failing area. Do not clear local data or the offline queue.'},
    unknown:{message:'Cloud sync needs attention. Your changes remain queued on this device.',guidance:'Retry once. If the issue continues, use the code below when reviewing Firebase configuration or logs.'}
  }[category];
  var isRootPrecondition=options.rootMetadata===true&&code==='failed-precondition'&&(operation==='read'||operation==='bootstrap');
  return {category:category,code:code,operation:operation,domain:_knownDataDomain(requestedDomain)&&!requestedHistorical?requestedDomain:null,area:options.area==='Domain collection'?'Domain collection':options.rootMetadata===true?'Root metadata':null,stage:meta.stage,field:meta.field,fieldTemplate:meta.fieldTemplate,reason:meta.reason,ruleCode:meta.ruleCode,errorCount:meta.errorCount,rootShape:meta.rootShape,splitProof:meta.splitProof,diagnosticDomain:meta.diagnosticDomain,authority:meta.authority,rootDisposition:rootDisposition,message:copy.message,guidance:copy.guidance,retryable:category==='network'||category==='auth-persistence'||category==='unknown'||isRootPrecondition,autoRetry:category==='network'||isRootPrecondition,rootMetadata:isRootPrecondition,occurredAt:new Date().toISOString()};
}
function _issuePriority(issue){return {auth:6,rules:5,data:4,storage:4,'auth-persistence':3,unknown:2,network:1}[issue&&issue.category]||0}
function _setCloudIssue(error,operation,options){
  var issue=_classifyCloudError(error,operation,options);var pending=Object.keys(_pendingDomains).length;issue.queuedCount=Math.min(999,Math.max(0,pending));var preciseCategories=['auth','auth-persistence','network','rules','storage'];var preservePrecise=issue.splitProof==='composed-state-invalid'&&_cloudIssue&&preciseCategories.indexOf(_cloudIssue.category)!==-1;
  if(_cloudIssue&&(preservePrecise||_issuePriority(_cloudIssue)>_issuePriority(issue)||(_cloudIssue.operation==='write'&&issue.operation==='read'&&pending)))return _cloudIssue;
  _cancelSyncRetry(false);_cloudIssue=issue;_updateSyncPresentation();if(issue.autoRetry)_scheduleSyncRetry();return issue;
}
function _clearCloudIssue(operation){
  if(!_cloudIssue||operation&&_cloudIssue.operation!==operation)return false;
  _cloudIssue=null;_cancelSyncRetry(true);_updateSyncPresentation();return true;
}
function _clearRootMetadataIssue(){if(!_cloudIssue||_cloudIssue.area!=='Root metadata')return false;_cloudIssue=null;_cancelSyncRetry(true);_updateSyncPresentation();return true}
function _localMetadata(){var revisions={},exists={};Object.keys(_domainRevisions).forEach(function(domain){if(_knownDataDomain(domain))revisions[domain]=_domainRevisions[domain]});Object.keys(_domainExists).forEach(function(domain){if(_knownDataDomain(domain))exists[domain]=_domainExists[domain]});return {schemaVersion:LIFEHUB_SCHEMA_VERSION,savedAt:new Date().toISOString(),clientId:_clientId,domainRevisions:revisions,domainExists:exists}}
function _journalHasOnly(value,allowed){return Object.keys(value).every(function(key){return allowed.indexOf(key)!==-1})}
function _validJournalRevision(value){return Number.isSafeInteger(value)&&value>=0}
function _validJournalTimestamp(value,nullable){return nullable&&value===null||typeof value==='string'&&value.length<=40&&!isNaN(Date.parse(value))}
function _validJournalClientId(value){return typeof value==='string'&&value.length>=1&&value.length<=120}
function _validJournalDomainCandidate(state,domain,data,deleted){
  if(!_knownDataDomain(domain))return false;
  if(_retiredBooleanMarkerV1(domain))return deleted===false&&data===true;
  var historical=_historicalDomainAdapterV1(domain);if(historical)return deleted?data===null:historical.validate(data)===true;
  if(deleted)return data===null;
  if(data===undefined)return false;
  if(domain==='habits')return validateHabitDomainData(data).ok;
  if(['debts','debtPayments','savingsGoals','savingsDeposits'].indexOf(domain)!==-1){
    var financeCandidate=_clone(state);financeCandidate[domain]=_clone(data);var schemas={};schemas[domain]=LIFEHUB_SCHEMA_VERSION;_adaptHistoricalFinanceV1(financeCandidate,schemas);if(validateLifeHubState(financeCandidate,{importMode:false,requireCore:true,strictCurrent:true,skipCrossDomainReferences:true}).ok)return true;
  }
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
function _validV78JournalSnapshots(value,state){
  if(!_isPlainRecord(value)||!_journalHasOnly(value,['local','cloud','domainSnapshotLoaded','bootstrapCloudReadFailed','bootstrapDirtyDomains','lastCloudUpdatedAt'])||!_isPlainRecord(value.local)||!_same(value.local,state)||!_isPlainRecord(value.cloud)||typeof value.domainSnapshotLoaded!=='boolean'||typeof value.bootstrapCloudReadFailed!=='boolean'||!_isPlainRecord(value.bootstrapDirtyDomains)||!_validJournalTimestamp(value.lastCloudUpdatedAt,true))return false;
  if(!Object.keys(value.cloud).every(function(domain){return value.cloud[domain]!==undefined&&_validJournalDomainCandidate(state,domain,value.cloud[domain],false)}))return false;
  return Object.keys(value.bootstrapDirtyDomains).every(function(domain){return _knownDataDomain(domain)&&value.bootstrapDirtyDomains[domain]===true});
}
function _validJournalRecovery(value){return _isPlainRecord(value)&&_journalHasOnly(value,['domainSnapshotLoaded','bootstrapCloudReadFailed','bootstrapDirtyDomains','lastCloudUpdatedAt'])&&typeof value.domainSnapshotLoaded==='boolean'&&typeof value.bootstrapCloudReadFailed==='boolean'&&_isPlainRecord(value.bootstrapDirtyDomains)&&Object.keys(value.bootstrapDirtyDomains).every(function(domain){return _knownDataDomain(domain)&&value.bootstrapDirtyDomains[domain]===true})&&_validJournalTimestamp(value.lastCloudUpdatedAt,true)}
function _reconstructJournalCloud(state,metadata,queue,conflicts){
  var cloud={};Object.keys(metadata.domainExists).forEach(function(domain){if(metadata.domainExists[domain]===true&&Object.prototype.hasOwnProperty.call(state,domain)&&!queue[domain]&&!conflicts[domain])cloud[domain]=_clone(state[domain])});Object.keys(queue).forEach(function(domain){var item=queue[domain];if(item.baseKnown&&!item.baseDeleted)cloud[domain]=_clone(item.baseData)});Object.keys(conflicts).forEach(function(domain){var item=conflicts[domain];if(!item.remoteDeleted)cloud[domain]=_clone(item.remoteData)});return cloud;
}
function _validJournalRelationships(metadata,queue,cloud){
  if(!Object.keys(metadata.domainExists).every(function(domain){return metadata.domainExists[domain]!==true||Object.prototype.hasOwnProperty.call(metadata.domainRevisions,domain)}))return false;
  if(!Object.keys(cloud).every(function(domain){return metadata.domainExists[domain]!==false}))return false;
  return Object.keys(queue).every(function(domain){var item=queue[domain],cloudHas=Object.prototype.hasOwnProperty.call(cloud,domain),exists=metadata.domainExists[domain]===true,revision=Number(metadata.domainRevisions[domain]||0);if(!item.baseKnown)return !cloudHas&&!exists;if(item.baseDeleted===cloudHas)return false;if(!item.baseDeleted&&!_same(item.baseData,cloud[domain]))return false;return item.baseRevision===(exists?revision:0)});
}
function _validJournalCommitId(value,optional){return optional&&value===undefined||typeof value==='string'&&/^[A-Za-z0-9_-]{8,120}$/.test(value)}
function _validV78JournalGeneration(value){
  if(!value||typeof value!=='object'||Array.isArray(value)||!_journalHasOnly(value,['version','generation','state','metadata','queue','conflicts','snapshots'])||value.version!==1||!Number.isSafeInteger(value.generation)||value.generation<1)return false;
  if(!_isPlainRecord(value.state)||!validateLifeHubState(value.state,{importMode:false,requireCore:true,strictCurrent:true}).ok||!_validJournalMetadata(value.metadata)||!_validJournalQueue(value.queue,value.state)||!_validJournalConflicts(value.conflicts,value.state,value.queue)||!_validV78JournalSnapshots(value.snapshots,value.state)||!_validJournalRelationships(value.metadata,value.queue,value.snapshots.cloud))return false;
  return true;
}
function _validJournalGeneration(value){
  if(!value||typeof value!=='object'||Array.isArray(value)||!_journalHasOnly(value,['version','generation','commitId','state','metadata','queue','conflicts','recovery'])||value.version!==2||!Number.isSafeInteger(value.generation)||value.generation<1||!_validJournalCommitId(value.commitId,true))return false;
  var prepared=prepareLifeHubCandidate(value.state,{importMode:false,savingsGoalsMigrationSource:'local'});if(!prepared.ok||!_validJournalMetadata(value.metadata)||!_validJournalQueue(value.queue,prepared.state)||!_validJournalConflicts(value.conflicts,prepared.state,value.queue)||!_validJournalRecovery(value.recovery))return false;
  return _validJournalRelationships(value.metadata,value.queue,_reconstructJournalCloud(value.state,value.metadata,value.queue,value.conflicts));
}
function _journalMarker(raw){try{var marker=JSON.parse(raw||'null');return _isPlainRecord(marker)&&_journalHasOnly(marker,['slot','generation','commitId'])&&(marker.slot===0||marker.slot===1)&&Number.isSafeInteger(marker.generation)&&marker.generation>0&&_validJournalCommitId(marker.commitId,true)?marker:null}catch(e){return null}}
// v98: during one durable save the same slot is read back several times (readback,
// selected-slot readback, head pruning). An identical stored string read on the same
// day in the same save gives the same answer, so its full validation runs once.
var _journalSlotMemo=null;
function _readJournalSlot(slot,version){
  if(slot!==0&&slot!==1)return null;var keys=version===1?LIFEHUB_V78_JOURNAL_SLOT_KEYS:LIFEHUB_JOURNAL_SLOT_KEYS;
  try{var raw=localStorage.getItem(keys[slot]);if(!raw)return null;var value=JSON.parse(raw),memo=_journalSlotMemo,day=memo?_localDayKeyNow():null;
    if(memo&&memo.day===day)for(var i=0;i<memo.entries.length;i++){var entry=memo.entries[i];if(entry.version===version&&entry.raw===raw)return entry.valid?value:null}
    var valid=version===1?_validV78JournalGeneration(value):_validJournalGeneration(value);
    if(memo&&memo.day===day){memo.entries.push({version:version,raw:raw,valid:!!valid});if(memo.entries.length>4)memo.entries.shift()}
    return valid?value:null}catch(e){return null}
}
function _selectedV79Candidates(){var out=[],seen={};function add(marker){if(!marker)return;var value=_readJournalSlot(marker.slot,2),key=marker.slot+':'+marker.generation+':'+(marker.commitId||'legacy');if(value&&value.generation===marker.generation&&(marker.commitId===undefined||value.commitId===marker.commitId)&&!seen[key]){seen[key]=true;out.push({slot:marker.slot,value:value,version:2,marker:marker})}}try{add(_journalMarker(localStorage.getItem(LIFEHUB_JOURNAL_HEAD_KEY)));add(_journalMarker(localStorage.getItem(LIFEHUB_JOURNAL_PREVIOUS_HEAD_KEY)))}catch(e){}return out}
function _v78JournalCandidates(){var head=null;try{var raw=localStorage.getItem(LIFEHUB_V78_JOURNAL_HEAD_KEY);if(raw==='0'||raw==='1')head=Number(raw)}catch(e){}var order=head===null?[0,1]:[head,head===0?1:0],out=[];order.forEach(function(slot){var value=_readJournalSlot(slot,1);if(value)out.push({slot:slot,value:value,version:1})});return out}
function _journalGenerationCandidates(){return _selectedV79Candidates().concat(_v78JournalCandidates())}
var _committedGeneration=null;
var _committedGenerationSlot=null;
// v99: every assignment to _committedGeneration is a fresh _clone and nothing mutates it
// in place, so object identity plus the local day identifies content that was already
// validated. A save then validates the committed generation once instead of on every check.
var _committedGenerationVerified=null;
function _committedGenerationValidV99(){var g=_committedGeneration;if(!g)return false;var day=_localDayKeyNow();if(_committedGenerationVerified&&_committedGenerationVerified.record===g&&_committedGenerationVerified.day===day)return true;var ok=!!(_validJournalGeneration(g)||_validV78JournalGeneration(g));if(ok)_committedGenerationVerified={record:g,day:day};return ok}
var _preserveConcurrentWinnerOnRollback=false;
var _lastSaveAdoptedConcurrentWinner=false;
var _journalWriterBusy=false;
var _journalWriterLockFailure=null;
var _pendingCrossTabRepair=null;
function _applyJournalGeneration(record){
  STATE=_clone(record.state);_domainRevisions=_clone(record.metadata.domainRevisions);_domainExists=_clone(record.metadata.domainExists);_pendingDomains=_clone(record.queue);_syncConflicts=_clone(record.conflicts);_localSnapshots=_clone(record.state);
  if(record.version===1){var snapshots=record.snapshots;_cloudData=_clone(snapshots.cloud);_domainSnapshotLoaded=snapshots.domainSnapshotLoaded===true;_bootstrapCloudReadFailed=snapshots.bootstrapCloudReadFailed===true;_bootstrapDirtyDomains=_clone(snapshots.bootstrapDirtyDomains||{});if(typeof _lastCloudUpdatedAt!=='undefined')_lastCloudUpdatedAt=snapshots.lastCloudUpdatedAt||null}
  else{_cloudData=_reconstructJournalCloud(record.state,record.metadata,record.queue,record.conflicts);_domainSnapshotLoaded=record.recovery.domainSnapshotLoaded===true;_bootstrapCloudReadFailed=record.recovery.bootstrapCloudReadFailed===true;_bootstrapDirtyDomains=_clone(record.recovery.bootstrapDirtyDomains||{});if(typeof _lastCloudUpdatedAt!=='undefined')_lastCloudUpdatedAt=record.recovery.lastCloudUpdatedAt||null}
}
function _journalPayload(generation,commitId){return {version:2,generation:generation,commitId:commitId,state:_clone(STATE),metadata:_localMetadata(),queue:_clone(_pendingDomains),conflicts:_clone(_syncConflicts),recovery:{domainSnapshotLoaded:_domainSnapshotLoaded===true,bootstrapCloudReadFailed:_bootstrapCloudReadFailed===true,bootstrapDirtyDomains:_clone(_bootstrapDirtyDomains),lastCloudUpdatedAt:typeof _lastCloudUpdatedAt==='undefined'?null:_lastCloudUpdatedAt}}}
function _mirrorLegacyGeneration(record){
  [[KEY,record.state],[LIFEHUB_META_KEY,record.metadata],[LIFEHUB_QUEUE_KEY,record.queue],[LIFEHUB_CONFLICT_KEY,record.conflicts]].forEach(function(pair){try{localStorage.setItem(pair[0],JSON.stringify(pair[1]))}catch(e){console.warn('Legacy local storage mirror could not be updated.')}});
}
function _removeUnselectedV78ForQuota(){try{var raw=localStorage.getItem(LIFEHUB_V78_JOURNAL_HEAD_KEY),selected=raw==='0'||raw==='1'?Number(raw):null;if(selected===null)return false;var other=selected===0?1:0;if(!_readJournalSlot(selected,1)||!_readJournalSlot(other,1))return false;localStorage.removeItem(LIFEHUB_V78_JOURNAL_SLOT_KEYS[other]);return localStorage.getItem(LIFEHUB_V78_JOURNAL_SLOT_KEYS[other])===null}catch(e){return false}}
function _pruneV78AfterTwoV79Selections(){var selected=_selectedV79Candidates();if(selected.length<2||selected[0].slot===selected[1].slot)return;LIFEHUB_V78_JOURNAL_SLOT_KEYS.forEach(function(key){try{localStorage.removeItem(key)}catch(e){}})}
function _setLocalStorageIssue(code,diagnostic){_storageIssue={category:'storage',code:_fixedValue(code,LIFEHUB_DIAGNOSTIC_CODES,'local-storage-write'),operation:'write',area:'Local storage',rootDisposition:'local-durable-save-failed',message:'This device could not save locally. Your last saved data is still available.',guidance:'Retry the local save. If storage remains full, export the validated saved data without clearing browser storage.',retryable:true,occurredAt:new Date().toISOString(),queuedCount:Math.min(999,Math.max(0,Object.keys(_pendingDomains).length))};_applyDiagnosticMeta(_storageIssue,diagnostic||{splitProof:'local-durable-save-failed',authority:'local-only-fallback',reason:'durable-save-failed'});_storageMessage=_storageIssue.message;setSyncStatus('storage');_showTrustNotice(_storageMessage,'Retry local save',retryLocalSave,'Export saved data',function(){downloadLifeHubBackup('life-hub-recovery')})}
function _newJournalCommitId(){return String(_clientId||'client').replace(/[^A-Za-z0-9_-]/g,'').slice(0,40)+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12)}
function _journalWriterLock(raw){var split=String(raw||'').lastIndexOf('|'),id=split>0?raw.slice(0,split):'',expires=split>0?Number(raw.slice(split+1)):0;return _validJournalCommitId(id,false)&&Number.isSafeInteger(expires)&&expires>0?{id:id,expires:expires}:null}
function _ownsJournalWriterLock(lockId){try{var lock=_journalWriterLock(localStorage.getItem(LIFEHUB_JOURNAL_LOCK_KEY));return !!(lock&&lock.id===lockId)}catch(e){return false}}
function _acquireJournalWriterLock(lockId){
  var now=Date.now(),existing=null;_journalWriterLockFailure=null;try{existing=_journalWriterLock(localStorage.getItem(LIFEHUB_JOURNAL_LOCK_KEY));if(existing&&existing.id!==lockId&&existing.expires>now){_journalWriterLockFailure='busy';return false}var raw=lockId+'|'+String(now+15000);localStorage.setItem(LIFEHUB_JOURNAL_LOCK_KEY,raw);if(localStorage.getItem(LIFEHUB_JOURNAL_LOCK_KEY)===raw)return true;_journalWriterLockFailure='busy';return false}catch(e){_journalWriterLockFailure='storage';return false}
}
function _releaseJournalWriterLock(lockId){try{if(_ownsJournalWriterLock(lockId))localStorage.removeItem(LIFEHUB_JOURNAL_LOCK_KEY)}catch(e){}}
function _requireJournalWriterLock(lockId){if(!_ownsJournalWriterLock(lockId))throw new Error('writer-lock-lost')}
function _persistJournalGenerationLocked(commitId){
  var lockId=commitId;
  var base=_committedGeneration&&_committedGeneration.version===2&&_committedGenerationValidV99()&&(_committedGenerationSlot===0||_committedGenerationSlot===1)?{slot:_committedGenerationSlot,generation:_committedGeneration.generation,commitId:_committedGeneration.commitId}:null;
  // v99: _readJournalSlot has just run the same prepare inside _validJournalGeneration, and applyWinner prepares when selected.prepared is missing.
  function selectedAtDurableHead(){try{var head=_journalMarker(localStorage.getItem(LIFEHUB_JOURNAL_HEAD_KEY)),record=head&&_readJournalSlot(head.slot,2);if(head&&record&&record.generation===head.generation&&(head.commitId===undefined||record.commitId===head.commitId))return {slot:head.slot,record:record,version:2}}catch(e){}return _preparedJournalGeneration()}
  function selectedMatchesCommitted(selected){if(!_committedGeneration)return !selected;return !!(selected&&selected.slot===_committedGenerationSlot&&selected.record&&selected.record.version===_committedGeneration.version&&_same(selected.record,_committedGeneration))}
  function applyWinner(selected){if(!selected||!selected.record)return false;var prepared=selected.prepared||prepareLifeHubCandidate(selected.record.state,{importMode:false,savingsGoalsMigrationSource:'local'});if(!prepared.ok)return false;_applyJournalGeneration(selected.record);STATE=prepared.state;_localSnapshots=_clone(STATE);_committedGeneration=_clone(selected.record);_committedGenerationSlot=selected.slot;if(typeof _lifeHubStartupGeneration!=='undefined')_lifeHubStartupGeneration=_clone(selected.record);if(typeof _lifeHubStartupGenerationSlot!=='undefined')_lifeHubStartupGenerationSlot=selected.slot;_mirrorLegacyGeneration(selected.record);_preserveConcurrentWinnerOnRollback=true;return true}
  var originalHeadRaw=null;try{originalHeadRaw=localStorage.getItem(LIFEHUB_JOURNAL_HEAD_KEY)}catch(e){}
  var originalHeadMarker=_journalMarker(originalHeadRaw);
  var selectedAtLock=selectedAtDurableHead();if(!selectedMatchesCommitted(selectedAtLock)){if(selectedAtLock&&applyWinner(selectedAtLock))return false;_setLocalStorageIssue('local-storage-readback');return false}
  var nextSlot=base?(base.slot===0?1:0):0,generation=base?base.generation+1:1;
  if(originalHeadMarker&&originalHeadMarker.commitId===undefined&&originalHeadMarker.slot===nextSlot&&originalHeadMarker.generation===generation)generation++;
  if(!Number.isSafeInteger(generation)){_setLocalStorageIssue('local-storage-write');return false}
  var payload=_journalPayload(generation,commitId),raw=JSON.stringify(payload),marker={slot:nextSlot,generation:generation,commitId:commitId},markerRaw=JSON.stringify(marker),retried=false,stage='slot-write';
  function writeSlot(){_requireJournalWriterLock(lockId);localStorage.setItem(LIFEHUB_JOURNAL_SLOT_KEYS[nextSlot],raw)}
  function adoptWinner(){
    var selected=_preparedJournalGeneration();if(selected&&selected.version===2&&selected.record.commitId!==commitId&&selected.record.generation>=generation)return applyWinner(selected);
    var foreign=_readJournalSlot(nextSlot,2);if(!foreign||foreign.commitId===commitId||foreign.generation<generation||!_ownsJournalWriterLock(lockId))return false;
    var prepared=prepareLifeHubCandidate(foreign.state,{importMode:false,savingsGoalsMigrationSource:'local'});if(!prepared.ok)return false;var foreignMarker={slot:nextSlot,generation:foreign.generation,commitId:foreign.commitId},foreignRaw=JSON.stringify(foreignMarker);localStorage.setItem(LIFEHUB_JOURNAL_HEAD_KEY,foreignRaw);if(localStorage.getItem(LIFEHUB_JOURNAL_HEAD_KEY)!==foreignRaw||!_same(_readJournalSlot(nextSlot,2),foreign))return false;return applyWinner({slot:nextSlot,record:foreign,prepared:prepared,version:2})
  }
  try{
    try{writeSlot()}catch(first){if(!_removeUnselectedV78ForQuota())throw first;retried=true;writeSlot()}
    stage='slot-readback';var checked=_readJournalSlot(nextSlot,2);if(!checked||checked.generation!==generation||checked.commitId!==commitId||!_same(checked,payload))throw new Error('slot-readback');
    if(base){stage='previous-head-write';_requireJournalWriterLock(lockId);var previousRaw=JSON.stringify(base);localStorage.setItem(LIFEHUB_JOURNAL_PREVIOUS_HEAD_KEY,previousRaw);stage='previous-head-readback';if(localStorage.getItem(LIFEHUB_JOURNAL_PREVIOUS_HEAD_KEY)!==previousRaw)throw new Error('previous-head-readback')}
    stage='head-write';_requireJournalWriterLock(lockId);localStorage.setItem(LIFEHUB_JOURNAL_HEAD_KEY,markerRaw);stage='head-readback';if(localStorage.getItem(LIFEHUB_JOURNAL_HEAD_KEY)!==markerRaw){var concurrentHead=_journalMarker(localStorage.getItem(LIFEHUB_JOURNAL_HEAD_KEY)),concurrentRecord=concurrentHead&&_readJournalSlot(concurrentHead.slot,2);if(concurrentHead&&concurrentRecord&&concurrentRecord.generation===concurrentHead.generation&&(concurrentHead.commitId===undefined||concurrentRecord.commitId===concurrentHead.commitId)&&concurrentRecord.generation>=generation&&concurrentHead.commitId!==commitId&&adoptWinner())return false;throw new Error('head-readback')}
    stage='selected-slot-readback';_requireJournalWriterLock(lockId);var selectedMarker=_journalMarker(localStorage.getItem(LIFEHUB_JOURNAL_HEAD_KEY)),selectedRecord=selectedMarker&&_readJournalSlot(selectedMarker.slot,2);if(!selectedMarker||selectedMarker.slot!==nextSlot||selectedMarker.generation!==generation||selectedMarker.commitId!==commitId||!selectedRecord||selectedRecord.commitId!==commitId||!_same(selectedRecord,payload)){if(adoptWinner())return false;throw new Error('selected-slot-readback')}
  }catch(e){
    if(stage.indexOf('head')===0||stage==='selected-slot-readback'){try{var liveMarker=_journalMarker(localStorage.getItem(LIFEHUB_JOURNAL_HEAD_KEY)),liveRecord=liveMarker&&_readJournalSlot(liveMarker.slot,2);if(liveMarker&&liveRecord&&liveRecord.generation===liveMarker.generation&&(liveMarker.commitId===undefined||liveRecord.commitId===liveMarker.commitId)&&liveRecord.generation>=generation&&liveMarker.commitId!==commitId&&adoptWinner())return false;if(_ownsJournalWriterLock(lockId)){if(originalHeadRaw===null)localStorage.removeItem(LIFEHUB_JOURNAL_HEAD_KEY);else localStorage.setItem(LIFEHUB_JOURNAL_HEAD_KEY,originalHeadRaw)}}catch(restoreError){}}
    console.error('Local state save failed at '+stage+'.');_setLocalStorageIssue(stage.indexOf('readback')!==-1?'local-storage-readback':retried?'local-storage-quota':'local-storage-write');return false
  }
  if(!_ownsJournalWriterLock(lockId)){if(adoptWinner())return false;_setLocalStorageIssue('local-storage-readback');return false}
  _storageIssue=false;_storageMessage='';_applyJournalGeneration(payload);_committedGeneration=_clone(payload);_committedGenerationVerified={record:_committedGeneration,day:_journalSlotMemo?_journalSlotMemo.day:_localDayKeyNow()};_committedGenerationSlot=nextSlot;if(typeof _lifeHubStartupGeneration!=='undefined')_lifeHubStartupGeneration=_clone(payload);if(typeof _lifeHubStartupGenerationSlot!=='undefined')_lifeHubStartupGenerationSlot=nextSlot;_mirrorLegacyGeneration(payload);_pruneV78AfterTwoV79Selections();return true;
}
function _persistJournalGeneration(){
  var lockId=_newJournalCommitId();_journalWriterBusy=false;if(!_acquireJournalWriterLock(lockId)&&!(_journalWriterLockFailure==='storage'&&_removeUnselectedV78ForQuota()&&_acquireJournalWriterLock(lockId))){_journalWriterBusy=_journalWriterLockFailure==='busy';if(!_journalWriterBusy)_setLocalStorageIssue('local-storage-write');return false}_journalSlotMemo={day:_localDayKeyNow(),entries:[]};try{return _persistJournalGenerationLocked(lockId)}finally{_journalSlotMemo=null;_releaseJournalWriterLock(lockId)}
}
function _completePendingSplitRecovery(){
  var pending=_pendingSplitRecovery;if(!pending)return;_pendingSplitRecovery=null;_rootMetadataDisposition='legacy-root-ignored-after-split-validation';
  if(pending.rootReadFailedPrecondition)_setCloudIssue({code:'failed-precondition'},pending.operation||'bootstrap',Object.assign({rootMetadata:true,area:'Root metadata'},pending.diagnostic||{}));else _clearRootMetadataIssue();
}
function _blockPendingSplitRecoveryAfterConcurrentWinner(){
  var pending=_pendingSplitRecovery;_pendingSplitRecovery=null;_storageIssue=false;_storageMessage='';_rootMetadataDisposition='unsupported-root-blocked-incomplete-split';var error=_rootMetadataError(_rootMetadataDisposition,Object.assign({},pending&&pending.diagnostic||{},{splitProof:'split-generation-incoherent',authority:'blocked-before-authority'}));_setCloudIssue(error,pending&&pending.operation||'bootstrap',{rootMetadata:true,area:'Root metadata',rootDisposition:_rootMetadataDisposition});
}
function _splitRecoveryFailureDiagnostic(diagnostic){var value=Object.assign({},diagnostic||{},{splitProof:'local-durable-save-failed'});if(value.stage!=='root-adapter')value.reason='durable-save-failed';return value}
function _retainPendingSplitRecoveryDiagnostic(pending){pending=pending||_pendingSplitRecovery;if(!pending)return false;_setLocalStorageIssue('local-storage-write',_splitRecoveryFailureDiagnostic(pending.diagnostic));_rootMetadataDisposition='local-durable-save-failed';return true}
function _retainSplitRecoveryAfterConcurrentSave(error,splitRecovery){
  if(!splitRecovery)return false;_pendingSplitRecovery=splitRecovery;
  if(error&&error.adoptedConcurrentWinner===true){_blockPendingSplitRecoveryAfterConcurrentWinner();return true}
  _retainPendingSplitRecoveryDiagnostic(splitRecovery);return true;
}
function retryLocalSave(){
  var crossTab=_pendingCrossTabRepair,pending=_pendingSplitRecovery;if(pending&&!_syncReady&&!crossTab)return finishDataBootstrap();var snapshot=_captureLastKnownGoodState(),before=_clone(STATE),candidate=pending?_clone(pending.snapshot.state):_clone(STATE);_preserveConcurrentWinnerOnRollback=false;
  if(crossTab)_restoreSyncTransactionState(crossTab.snapshot);else if(pending)_restoreSyncTransactionState(pending.snapshot);else STATE=candidate;
  if(_persistJournalGeneration()){
    if(crossTab){_pendingCrossTabRepair=null;var changed=_changedDomains(before,STATE,false);_clearCloudIssue('cross-tab');_updateSyncPresentation();_rerenderCurrentPage();if(changed.length)emitLifeHubChange({action:'cross-tab',domains:changed,source:'local',rendered:true});if(_syncReady)_scheduleCloudFlush();return true}
    if(pending)_completePendingSplitRecovery();_updateSyncPresentation();return true
  }
  if(_preserveConcurrentWinnerOnRollback){_preserveConcurrentWinnerOnRollback=false;if(crossTab)_pendingCrossTabRepair=null;if(pending)_blockPendingSplitRecoveryAfterConcurrentWinner();_updateSyncPresentation();return false}_restoreLastKnownGoodState(snapshot,false);if(pending)_retainPendingSplitRecoveryDiagnostic(pending);return false
}
function _persistLocalState(){return _persistJournalGeneration()}
function _readLegacyBundle(){
  try{var raw=localStorage.getItem(KEY);if(!raw)return null;var state=JSON.parse(raw),prepared=prepareLifeHubCandidate(state,{importMode:false,savingsGoalsMigrationSource:'local'});if(!prepared.ok)return null;var metadataRaw=localStorage.getItem(LIFEHUB_META_KEY),queueRaw=localStorage.getItem(LIFEHUB_QUEUE_KEY),conflictRaw=localStorage.getItem(LIFEHUB_CONFLICT_KEY);var metadata=metadataRaw?JSON.parse(metadataRaw):{schemaVersion:LIFEHUB_SCHEMA_VERSION,savedAt:new Date(0).toISOString(),clientId:_clientId,domainRevisions:{},domainExists:{}},queue=queueRaw?JSON.parse(queueRaw):{},conflicts=conflictRaw?JSON.parse(conflictRaw):{};if(!_validJournalMetadata(metadata)||!_validJournalQueue(queue,prepared.state)||!_validJournalConflicts(conflicts,prepared.state,queue))return null;return {state:prepared.state,metadata:metadata,queue:queue,conflicts:conflicts}}catch(e){return null}
}
function _hasStoredLifeHubCandidate(){try{return !!(localStorage.getItem(LIFEHUB_JOURNAL_HEAD_KEY)||localStorage.getItem(LIFEHUB_JOURNAL_PREVIOUS_HEAD_KEY)||localStorage.getItem(LIFEHUB_JOURNAL_SLOT_KEYS[0])||localStorage.getItem(LIFEHUB_JOURNAL_SLOT_KEYS[1])||localStorage.getItem(LIFEHUB_V78_JOURNAL_HEAD_KEY)||localStorage.getItem(LIFEHUB_V78_JOURNAL_SLOT_KEYS[0])||localStorage.getItem(LIFEHUB_V78_JOURNAL_SLOT_KEYS[1])||(typeof KEY!=='undefined'&&localStorage.getItem(KEY)))}catch(e){return true}}
function _restorePersistenceMetadata(){
  var storedCandidate=_hasStoredLifeHubCandidate(),selected=_selectPreparedJournalGeneration();if(selected)return;var legacy=_readLegacyBundle();if(legacy){STATE=_clone(legacy.state);_domainRevisions=_clone(legacy.metadata.domainRevisions);_domainExists=_clone(legacy.metadata.domainExists);_pendingDomains=_clone(legacy.queue);_syncConflicts=_clone(legacy.conflicts);_localSnapshots=_clone(STATE);_cloudData={};return}
  if(storedCandidate){var defaultState=_clone(DEFAULT_STATE),preparedDefault=prepareLifeHubCandidate(defaultState,{importMode:false,savingsGoalsMigrationSource:'local'});STATE=preparedDefault.ok?_clone(preparedDefault.state):defaultState}else{var fresh=prepareLifeHubCandidate(STATE,{importMode:false,savingsGoalsMigrationSource:'local'});if(fresh.ok)STATE=_clone(fresh.state)}_domainRevisions={};_domainExists={};_pendingDomains={};_syncConflicts={};_localSnapshots=_clone(STATE);_cloudData={};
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

var LIFEHUB_KEYED_MERGE_DOMAINS={water:true,trainingSessions:true,dailyCheckIns:true,weeklyCheckIns:true,paydayCheckIns:true};
var LIFEHUB_ARRAY_MERGE_DOMAINS={goals:true,workouts:true,income:true,expenses:true,accounts:true,debts:true,savingsGoals:true,relationships:true,gratitude:true,wishlist:true,watchlist:true,debtPayments:true,debtCharges:true,plannedPayments:true,savingsDeposits:true,savingsWithdrawals:true,paydayPlan:true,reminders:true,commitments:true,netWorthSnapshots:true,trainingEvents:true,tasks:true};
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
  if(!_validDomainName(domain)||_retiredBooleanMarkerV1(domain))return;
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
  _lastSaveAdoptedConcurrentWinner=false;options=options||{};var recovery=_captureLastKnownGoodState(),prepared;
  try{prepared=_prepareOrError(STATE,{importMode:false,savingsGoalsMigrationSource:'local'})}catch(error){_restoreLastKnownGoodState(recovery,false);var issue=_classifyCloudError(error,'save');console.error(['State save rejected',issue.domain||'root',issue.field||'state',issue.reason||''].join(' | '));_storageIssue={category:'validation',code:'local-validation',operation:'write',area:'Local storage',reason:'validation-rejected',occurredAt:new Date().toISOString()};_storageMessage='A data check stopped this save. Existing data was left unchanged.';setSyncStatus('storage');_showTrustNotice(_storageMessage,'Retry local save',retryLocalSave,'Export saved data',function(){downloadLifeHubBackup('life-hub-recovery')});return false}
  var transaction=recovery.memory;var previous=_clone(_localSnapshots||{}),candidate=prepared.state;
  var changed=_changedDomains(previous,candidate,!!options.forceAll);STATE=candidate;
  // v94: before sync is ready, a change to a domain that already exists in the cloud is queued now, with its true cloud
  // base. Marking it only dirty let the journal rebuild _cloudData from local state, so the change was never uploaded.
  if(!_syncReady)changed.forEach(function(domain){var has=Object.prototype.hasOwnProperty.call(STATE,domain);if(_domainExists[domain]===true&&!_syncConflicts[domain])_queueDomain(domain,STATE[domain],!has,!!options.forceAll);else _bootstrapDirtyDomains[domain]=true});
  else changed.forEach(function(domain){var has=Object.prototype.hasOwnProperty.call(STATE,domain);_queueDomain(domain,STATE[domain],!has,!!options.forceAll)});
  _localSnapshots=_clone(STATE);
  try{_commitSyncRecordsOrRestore(transaction)}catch(error){if(error&&error.adoptedConcurrentWinner===true)_lastSaveAdoptedConcurrentWinner=true;return false}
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
  if(_lastSaveAdoptedConcurrentWinner){_lastSaveAdoptedConcurrentWinner=false;_capturedUndo=null;return false}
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
  var status=document.getElementById('sync-status');if(status){status.onclick=conflicts?openSyncReview:_storageIssue||_cloudIssue?openSyncDetails:null;status.style.cursor=conflicts||_storageIssue||_cloudIssue?'pointer':''}
  if(_epochAdoptionPending){setSyncStatus('data');_showTrustNotice('A replaced cloud copy is ready. Export this device\'s copy first, then Life Hub will switch to the cloud copy.','Export and switch',adoptPendingCloudCopy)}
  else if(conflicts){setSyncStatus('conflict');_showTrustNotice(conflicts+' area'+(conflicts===1?'':'s')+' need'+(conflicts===1?'s':'')+' a sync choice.','Review sync',openSyncReview)}
  else if(_storageIssue){setSyncStatus('storage');_showTrustNotice(_storageMessage||'This device needs a storage check.','Retry local save',retryLocalSave,'Export saved data',function(){downloadLifeHubBackup('life-hub-recovery')})}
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
  if(_cloudIssue.rootMetadata&&_syncRetryAttempt>=LIFEHUB_ROOT_MAX_AUTO_RETRIES){_cloudIssue.autoRetry=false;_updateSyncPresentation();return}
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
    return tx.get(syncDoc).then(function(rootSnap){_assertWriteSyncEpoch(rootSnap);return tx.get(ref)}).then(function(snap){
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
      var writeCandidate=_clone(STATE);_applyDomain(writeCandidate,domain,{data:writeData,deleted:writeDeleted});var writeCheck=validateLifeHubState(writeCandidate,{importMode:false,requireCore:true});if(!writeCheck.ok){var writeError=new Error('Prepared domain write failed validation');writeError.code='data-validation';writeError.safeIssue=Object.assign({},writeCheck.issue,{stage:'validation'});throw writeError}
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
      var mergedCandidate=_clone(STATE);_applyDomain(mergedCandidate,domain,{data:result.data,deleted:result.deleted});var prepared=_prepareOrError(mergedCandidate,{importMode:false,savingsGoalsMigrationSource:'local'});STATE=prepared.state;delete _pendingDomains[domain];Object.keys(prepared.repairs||{}).forEach(function(repairDomain){if(_syncConflicts[repairDomain])return;var has=Object.prototype.hasOwnProperty.call(STATE,repairDomain);_queueDomain(repairDomain,STATE[repairDomain],!has,false)});_localSnapshots=_clone(STATE);_commitSyncRecordsOrRestore(localCommit);emitLifeHubChange({action:'merge',domains:[domain].concat(Object.keys(prepared.repairs||{})),source:'sync'});return;
    }
    delete _pendingDomains[domain];_commitSyncRecordsOrRestore(localCommit);
  });
}
function _flushPendingWrites(){
  if(_syncWriting||!_syncReady||_cloudReplaceBusy||_epochAdoptionPending)return Promise.resolve(false);
  if(!_firebaseReady||!db||!syncDoc||!_authUser){if(!_authUser&&Object.keys(_pendingDomains).length)_setCloudIssue({code:'unauthenticated'},'auth');return Promise.resolve(false)}
  var domains=Object.keys(_pendingDomains).filter(function(domain){return !_syncConflicts[domain]});
  if(!domains.length){_clearCloudIssue('write');_updateSyncPresentation();return Promise.resolve(true)}
  _syncWriting=true;setSyncStatus('saving');var activeDomain=null;
  var chain=Promise.resolve();domains.forEach(function(domain){chain=chain.then(function(){activeDomain=domain;return _writeOneDomain(domain)})});
  return chain.then(function(){
    // Domain documents are authoritative. Legacy root metadata remains read-only.
    _clearCloudIssue('write');return true;
  }).catch(function(e){
    if(e&&e._lifeHubEpochChanged){_epochChangedDuringWrite=true;return false}
    console.warn(_safeSyncLog(e,'write',{domain:activeDomain}));_setCloudIssue(e,'write',{domain:activeDomain});return false;
  }).then(function(ok){
    _syncWriting=false;
    if(_epochChangedDuringWrite){_epochChangedDuringWrite=false;_updateSyncPresentation();_refreshFromCloud('read');return false}
    _updateSyncPresentation();
    if(ok&&Object.keys(_pendingDomains).length&&!_cloudIssue)_scheduleCloudFlush();
    return ok;
  });
}
function _captureSyncTransactionState(){
  return {state:_clone(STATE),cloudData:_clone(_cloudData),domainRevisions:_clone(_domainRevisions),domainExists:_clone(_domainExists),pendingDomains:_clone(_pendingDomains),syncConflicts:_clone(_syncConflicts),localSnapshots:_clone(_localSnapshots),domainSnapshotLoaded:_domainSnapshotLoaded,bootstrapCloudReadFailed:_bootstrapCloudReadFailed,bootstrapDirtyDomains:_clone(_bootstrapDirtyDomains),lastCloudUpdatedAt:typeof _lastCloudUpdatedAt==='undefined'?null:_lastCloudUpdatedAt,committedGeneration:_committedGeneration?_clone(_committedGeneration):null,committedGenerationSlot:_committedGenerationSlot};
}
function _captureLastKnownGoodState(){var memory=_captureSyncTransactionState(),durable=_committedGenerationValidV99()?_clone(_committedGeneration):null;if(_isPlainRecord(_localSnapshots)&&Object.keys(_localSnapshots).length)memory.state=_clone(_localSnapshots);return {memory:memory,durable:durable,durableSlot:_committedGenerationSlot}}
function _restoreSyncTransactionState(snapshot){
  if(!snapshot)return;STATE=_clone(snapshot.state);_cloudData=_clone(snapshot.cloudData);_domainRevisions=_clone(snapshot.domainRevisions);_domainExists=_clone(snapshot.domainExists);_pendingDomains=_clone(snapshot.pendingDomains);_syncConflicts=_clone(snapshot.syncConflicts);_localSnapshots=_clone(snapshot.localSnapshots);_domainSnapshotLoaded=snapshot.domainSnapshotLoaded;_bootstrapCloudReadFailed=snapshot.bootstrapCloudReadFailed;_bootstrapDirtyDomains=_clone(snapshot.bootstrapDirtyDomains);if(typeof _lastCloudUpdatedAt!=='undefined')_lastCloudUpdatedAt=snapshot.lastCloudUpdatedAt;_committedGeneration=snapshot.committedGeneration?_clone(snapshot.committedGeneration):null;_committedGenerationSlot=snapshot.committedGenerationSlot===0||snapshot.committedGenerationSlot===1?snapshot.committedGenerationSlot:null;
}
function _restoreLastKnownGoodState(snapshot,mirror){
  if(!snapshot)return;if(snapshot.durable&&(_validJournalGeneration(snapshot.durable)||_validV78JournalGeneration(snapshot.durable))){_applyJournalGeneration(snapshot.durable);_committedGeneration=_clone(snapshot.durable);_committedGenerationSlot=snapshot.durableSlot;if(mirror)_mirrorLegacyGeneration(snapshot.durable)}else _restoreSyncTransactionState(snapshot.memory);
}
function _replaceSyncTransactionSnapshot(snapshot){if(!snapshot)return;var winner=_captureSyncTransactionState();Object.keys(snapshot).forEach(function(key){delete snapshot[key]});Object.keys(winner).forEach(function(key){snapshot[key]=winner[key]})}
function _commitSyncRecordsOrRestore(snapshot){
  if(_persistJournalGeneration()){_preserveConcurrentWinnerOnRollback=false;return true}
  if(_preserveConcurrentWinnerOnRollback){_preserveConcurrentWinnerOnRollback=false;_replaceSyncTransactionSnapshot(snapshot);var concurrent=new Error('A concurrent local save selected another durable winner');concurrent.code='concurrent-local-save';concurrent.adoptedConcurrentWinner=true;throw concurrent}
  _restoreSyncTransactionState(snapshot);var error=new Error(_journalWriterBusy?'Another local save is already in progress':'Durable local sync commit failed');error.code=_journalWriterBusy?'concurrent-local-save':'local-storage-write';throw error
}
function _preparedJournalGeneration(){
  var candidates=_journalGenerationCandidates();for(var i=0;i<candidates.length;i++){var prepared=prepareLifeHubCandidate(candidates[i].value.state,{importMode:false,savingsGoalsMigrationSource:'local'});if(prepared.ok)return {slot:candidates[i].slot,record:candidates[i].value,prepared:prepared,version:candidates[i].version}}
  return null;
}
function _selectPreparedJournalGeneration(){
  var selected=_preparedJournalGeneration();if(!selected)return null;_applyJournalGeneration(selected.record);STATE=selected.prepared.state;_localSnapshots=_clone(STATE);_committedGeneration=_clone(selected.record);_committedGenerationSlot=selected.slot;return selected;
}
function applyLifeHubStorageGeneration(headValue){
  var marker=_journalMarker(headValue),recovery=_captureLastKnownGoodState();if(!marker){_restoreLastKnownGoodState(recovery,false);_setCloudIssue({code:'data-validation',safeIssue:{stage:'journal',domain:null,field:'state',reason:'Stored data does not match the supported shape.'}},'cross-tab');return false}
  var currentMarker=null;try{currentMarker=_journalMarker(localStorage.getItem(LIFEHUB_JOURNAL_HEAD_KEY))}catch(e){}if(!currentMarker||currentMarker.slot!==marker.slot||currentMarker.generation!==marker.generation||(marker.commitId!==undefined&&currentMarker.commitId!==marker.commitId))return false;
  var record=_readJournalSlot(marker.slot,2);if(!record||record.generation!==marker.generation||(marker.commitId!==undefined&&record.commitId!==marker.commitId))return false;
  if(_committedGeneration){if(record.generation<_committedGeneration.generation)return false;if(record.generation===_committedGeneration.generation&&record.commitId===_committedGeneration.commitId)return false}
  var prepared=prepareLifeHubCandidate(record.state,{importMode:false,savingsGoalsMigrationSource:'local'});if(!prepared.ok||Object.keys(prepared.repairs).some(function(domain){return !!record.conflicts[domain]})){_restoreLastKnownGoodState(recovery,false);_setCloudIssue({code:'data-validation',safeIssue:{stage:'journal',domain:null,field:'state',reason:'Stored data does not match the supported shape.'}},'cross-tab');return false}
  var before=_clone(STATE),transaction=recovery.memory;_applyJournalGeneration(record);STATE=prepared.state;_committedGeneration=_clone(record);_committedGenerationSlot=marker.slot;Object.keys(prepared.repairs).forEach(function(domain){var has=Object.prototype.hasOwnProperty.call(STATE,domain);_queueDomain(domain,STATE[domain],!has,false)});_localSnapshots=_clone(STATE);var repairSnapshot=_captureSyncTransactionState();
  if(Object.keys(prepared.repairs).length){try{_commitSyncRecordsOrRestore(transaction)}catch(error){_pendingCrossTabRepair={snapshot:repairSnapshot};return false}}else _mirrorLegacyGeneration(record);
  _pendingCrossTabRepair=null;var changed=_changedDomains(before,STATE,false);_clearCloudIssue('cross-tab');_updateSyncPresentation();_rerenderCurrentPage();if(changed.length)emitLifeHubChange({action:'cross-tab',domains:changed,source:'local',rendered:true});if(_syncReady)_scheduleCloudFlush();return true;
}
function _safeValidationLocation(errorText,stage){
  var text=String(errorText||''),split=text.indexOf(':'),path=split===-1?'state':text.slice(0,split),issue=_typedValidationIssue(path,stage||'validation','unknown-validation-rule');
  if(issue.domain==='none'&&issue.fieldTemplate==='state'){var match=/^state\.([A-Za-z_$][A-Za-z0-9_$-]{0,99})(?:\.|\[|$)/.exec(path),sourceDomain=match&&match[1],historical=_historicalDomainAdapterV1(sourceDomain),domain=historical?historical.diagnosticClass:_diagnosticDomain(sourceDomain),root='state.'+sourceDomain;if(domain!=='none'&&LIFEHUB_VALIDATION_FIELD_TEMPLATE_SET[root]===true){issue.domain=domain;issue.fieldTemplate=root}}
  return {stage:issue.stage,domain:issue.domain==='none'?null:issue.domain,field:issue.fieldTemplate,fieldTemplate:issue.fieldTemplate,reason:'Stored data does not match the supported shape.',ruleCode:issue.ruleCode,errorCount:1};
}
function _candidateRuleCode(code){var rules={'size-validation':'limit-exceeded','parse-validation':'invalid-shape','invalid-state':'invalid-shape','envelope-validation':'invalid-shape','current-validation':'invalid-shape','history-validation':'unsupported-value','compatibility-validation':'inconsistent-value','legacy-validation':'invalid-shape','migration-unavailable':'unsupported-value','migration-validation':'inconsistent-value'};return rules[code]||'unknown-validation-rule'}
function _candidateFailure(code,validation,stage){
  var list=Array.isArray(validation)?validation:validation&&Array.isArray(validation.errors)?validation.errors:['state: stored data does not match the supported shape'];if(!list.length)list=['state: stored data does not match the supported shape'];
  var source=validation&&!Array.isArray(validation)&&validation.issue?validation.issue:null,issue=source?Object.assign({},source,{stage:_fixedValue(stage,LIFEHUB_DIAGNOSTIC_STAGES,'validation')}):_typedValidationIssue(list[0].split(':')[0],stage,_candidateRuleCode(code));
  issue.errorCount=Math.min(999,Math.max(1,validation&&!Array.isArray(validation)&&Number.isSafeInteger(validation.errorCount)?validation.errorCount:list.length));return {ok:false,code:code,errors:list,issue:issue,errorCount:issue.errorCount};
}
function _validateLegacyMoneyCompatibility(state){
  var collector=_validationCollector('compatibility');function add(path,message,ruleCode){collector.add(path,message,ruleCode)}
  function pair(row,legacy,pence,path,required){var hasLegacy=Object.prototype.hasOwnProperty.call(row,legacy),hasPence=Object.prototype.hasOwnProperty.call(row,pence);if(!hasLegacy&&!hasPence){if(required)add(path+'.'+legacy,'is required','required-field');return}if(hasPence&&!hasLegacy){add(path+'.'+legacy,'cannot be missing when canonical pence is present','required-field');return}if(hasPence){var expected=typeof row[legacy]==='number'&&Number.isFinite(row[legacy])?Math.round(row[legacy]*100):null;if(!Number.isInteger(row[pence])||expected===null||row[pence]!==expected)add(path+'.'+pence,'must exactly match canonical pence','invalid-number')}}
  (Array.isArray(state.debts)?state.debts:[]).forEach(function(row,index){if(!_isPlainRecord(row))return;var path='state.debts.{index}';pair(row,'balance','balancePence',path,true);pair(row,'startingBalance','startingBalancePence',path,false);pair(row,'monthlyTarget','monthlyTargetPence',path,false)});
  (Array.isArray(state.savingsGoals)?state.savingsGoals:[]).forEach(function(row,index){if(!_isPlainRecord(row))return;var path='state.savingsGoals.{index}';pair(row,'target','targetPence',path,true);pair(row,'current','currentPence',path,true);pair(row,'monthlyContribution','monthlyContributionPence',path,false)});
  [['debtPayments','amount','amountPence'],['debtCharges','amount','amountPence'],['savingsDeposits','amount','amountPence'],['savingsWithdrawals','amount','amountPence']].forEach(function(rule){(Array.isArray(state[rule[0]])?state[rule[0]]:[]).forEach(function(row,index){if(_isPlainRecord(row))pair(row,rule[1],rule[2],'state.'+rule[0]+'['+index+']',true)})});
  return collector.result();
}
function _validateHistoricalFinanceCompatibilityV1(state){
  var collector=_validationCollector('compatibility'),financeState=Object.assign({},state,{__lifeHubV76:true});_validateV76Finance(financeState,collector.add,false);return collector.result();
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
  var envelope=validateLifeHubState(raw,{importMode:!!options.importMode,requireCore:false,envelopeOnly:true});if(!envelope.ok)return _candidateFailure('envelope-validation',envelope,'envelope');
  var candidate;try{candidate=_clone(raw)}catch(e){return _candidateFailure('parse-validation',['state: could not be cloned safely'],'parse')}
  var original=_clone(candidate),financeAdaptation=_adaptHistoricalFinanceV1(candidate,options.domainSchemas,options.domainSchemas!==undefined);var isCurrent=candidate.__lifeHubV76===true;
  if(isCurrent){
    // v94: restore savings goals the v93 payday seed created but never uploaded, before strict validation. Cloud-load
    // paths opt in; local saves, journal selection and import stay strict, so a delete that breaks a reference is rejected.
    if(options.repairPaydayPlanSeedV94===true&&typeof repairPaydayPlanSeedGoalsV94==='function')repairPaydayPlanSeedGoalsV94(candidate,options.localState);
    var strictSource=validateLifeHubState(candidate,{importMode:!!options.importMode,migrationInput:false,requireCore:true,strictCurrent:true});
    if(!strictSource.ok)return _candidateFailure('current-validation',strictSource,'current-validation');
    normalizeLifeHubHabits(candidate);
    var strictCurrent=validateLifeHubState(candidate,{importMode:!!options.importMode,migrationInput:false,requireCore:true,strictCurrent:true});
    if(!strictCurrent.ok)return _candidateFailure('current-validation',strictCurrent,'current-validation');
    var currentRepairs={};_changedDomains(original,candidate,false).forEach(function(domain){currentRepairs[domain]={before:Object.prototype.hasOwnProperty.call(original,domain)?_clone(original[domain]):undefined,after:Object.prototype.hasOwnProperty.call(candidate,domain)?_clone(candidate[domain]):undefined};if(financeAdaptation.codes[domain])currentRepairs[domain].code=financeAdaptation.codes[domain]});
    return {ok:true,state:candidate,repairs:currentRepairs,repairedDomains:Object.keys(currentRepairs),repairCodes:financeAdaptation.codes};
  }
  var historicalProfile=_recognizedHistoricalProfile(original);if(!historicalProfile)return _candidateFailure('history-validation',['state: does not match a recognized historical Life Hub shape'],'compatibility');
  Object.keys(DEFAULT_STATE||{}).forEach(function(domain){if(domain.indexOf('__')!==0&&candidate[domain]===undefined)candidate[domain]=_clone(DEFAULT_STATE[domain])});
  if(candidate.debtCharges===undefined)candidate.debtCharges=[];
  if(candidate.savingsWithdrawals===undefined)candidate.savingsWithdrawals=[];
  var financeCheck=_validateLegacyMoneyCompatibility(candidate);if(!financeCheck.ok)return _candidateFailure('compatibility-validation',financeCheck,'compatibility');
  var exactFinanceCheck=_validateHistoricalFinanceCompatibilityV1(candidate);if(!exactFinanceCheck.ok)return _candidateFailure('compatibility-validation',exactFinanceCheck,'compatibility');
  var migrationInput=_clone(candidate);migrationInput.__dailyBasicsV1=false;migrationInput.__lifeHubV76=false;
  var legacy=validateLifeHubState(migrationInput,{importMode:!!options.importMode,migrationInput:true,requireCore:true,skipV75Validation:true});if(!legacy.ok)return _candidateFailure('legacy-validation',legacy,'compatibility');
  normalizeLifeHubHabits(candidate);
  var reconciled=typeof reconcileDailyBasicsState==='function'?reconcileDailyBasicsState(candidate):{ok:false,code:'migration-unavailable',message:'state: Daily Basics migration is unavailable'};
  if(!reconciled.ok)return _candidateFailure(reconciled.code||'migration-validation',[reconciled.message||'state: migration could not complete'],'migration');
  if(typeof migrateLifeHubV75==='function')migrateLifeHubV75(candidate);
  if(typeof migrateLifeHubV76==='function')migrateLifeHubV76(candidate);
  var current=validateLifeHubState(candidate,{importMode:!!options.importMode,migrationInput:false,requireCore:true,strictCurrent:true});if(!current.ok)return _candidateFailure('current-validation',current,'current-validation');
  var repairs={};_changedDomains(original,candidate,false).forEach(function(domain){repairs[domain]={before:Object.prototype.hasOwnProperty.call(original,domain)?_clone(original[domain]):undefined,after:Object.prototype.hasOwnProperty.call(candidate,domain)?_clone(candidate[domain]):undefined};if(financeAdaptation.codes[domain])repairs[domain].code=financeAdaptation.codes[domain]});
  return {ok:true,state:candidate,repairs:repairs,repairedDomains:Object.keys(repairs),repairCodes:financeAdaptation.codes};
}
function prepareDailyBasicsCandidate(raw,options){return prepareLifeHubCandidate(raw,options)}
function _prepareOrError(raw,options){var prepared=prepareLifeHubCandidate(raw,options);if(!prepared.ok){var error=new Error('Life Hub candidate preparation failed');error.code='data-validation';error.safeIssue=prepared.issue;error.validationCode=prepared.code;throw error}return prepared}

function _rootMetadataError(disposition,diagnostic){
  var error=new Error('Root metadata state failed validation');error.code='data-validation';error._lifeHubRootMetadata=true;error._lifeHubRootDisposition=disposition||'unsupported-root-blocked-incomplete-split';error.safeIssue=_diagnosticMeta(Object.assign({stage:'root-metadata',field:'state',reason:'Root metadata does not match the supported shape.',authority:'blocked-before-authority'},diagnostic||{}));return error
}
function _rootWrapperKind(value){
  if(!_rootShapeRecord(value))return null;
  var keys=Object.keys(value),backupKeys=['version','schemaVersion','exportedAt','state','domainRevisions'];
  if(Object.prototype.hasOwnProperty.call(value,'exportedAt')||(Object.prototype.hasOwnProperty.call(value,'version')&&Object.prototype.hasOwnProperty.call(value,'state')&&keys.every(function(key){return backupKeys.indexOf(key)!==-1})))return 'backup';
  if(Object.prototype.hasOwnProperty.call(value,'generation')||Object.prototype.hasOwnProperty.call(value,'metadata')||Object.prototype.hasOwnProperty.call(value,'queue')||Object.prototype.hasOwnProperty.call(value,'conflicts')||Object.prototype.hasOwnProperty.call(value,'snapshots')||Object.prototype.hasOwnProperty.call(value,'recovery'))return 'journal';
  return null;
}
function _rootShapeRecord(value){return !!value&&typeof value==='object'&&!Array.isArray(value)&&Object.prototype.toString.call(value)==='[object Object]'}
function _inspectRootState(root){
  if(!root||!Object.prototype.hasOwnProperty.call(root,'state'))return {rootShape:'absent'};var value=root.state;
  if(value===null)return {rootShape:'null'};if(Array.isArray(value))return {rootShape:'array'};
  if(typeof value==='string'){
    try{if(_byteLength(value)>LIFEHUB_MAX_IMPORT_BYTES)return {rootShape:'scalar-string',oversized:true}}catch(e){return {rootShape:'scalar-string',parseFailed:true}}
    try{var parsed=JSON.parse(value);return {rootShape:_rootShapeRecord(parsed)?'json-string-state':'scalar-string',parsed:parsed,parsedString:true}}catch(e){return {rootShape:'scalar-string',parseFailed:true}}
  }
  if(typeof value==='number')return {rootShape:'scalar-number'};if(typeof value==='boolean')return {rootShape:'scalar-boolean'};if(value===undefined||typeof value==='bigint'||typeof value==='symbol'||typeof value==='function')return {rootShape:'scalar-other'};
  if(!_rootShapeRecord(value))return {rootShape:'unsupported-object'};
  var journalShape=Object.prototype.hasOwnProperty.call(value,'generation')||Object.prototype.hasOwnProperty.call(value,'metadata')||Object.prototype.hasOwnProperty.call(value,'queue')||Object.prototype.hasOwnProperty.call(value,'conflicts')||Object.prototype.hasOwnProperty.call(value,'snapshots')||Object.prototype.hasOwnProperty.call(value,'recovery');if(journalShape)return {rootShape:'journal-envelope'};
  var backupShape=Object.prototype.hasOwnProperty.call(value,'exportedAt')||((value.version===1||value.version===2)&&Object.prototype.hasOwnProperty.call(value,'state'));if(backupShape)return {rootShape:'backup-envelope'};
  if(Object.prototype.hasOwnProperty.call(value,'mapValue')&&_rootShapeRecord(value.mapValue)&&Object.prototype.hasOwnProperty.call(value.mapValue,'fields'))return {rootShape:'firestore-map-wrapper-known'};
  if(Object.prototype.hasOwnProperty.call(value,'state'))return {rootShape:'nested-state-wrapper'};return {rootShape:'plain-object-state'};
}
function _rootStateShape(root){return _inspectRootState(root).rootShape}
function _validBackupRootEnvelope(value){
  if(!_isPlainRecord(value)||!_validJournalTimestamp(value.exportedAt,false)||!_isPlainRecord(value.state))return false;
  if(value.version===1){if(!_journalHasOnly(value,['version','exportedAt','state']))return false}
  else if(value.version===2){if(!_journalHasOnly(value,['version','schemaVersion','exportedAt','state','domainRevisions'])||!Number.isSafeInteger(value.schemaVersion)||value.schemaVersion<2||value.schemaVersion>LIFEHUB_SCHEMA_VERSION||!_isPlainRecord(value.domainRevisions)||!Object.keys(value.domainRevisions).every(function(domain){return _validDomainName(domain)&&_validJournalRevision(value.domainRevisions[domain])}))return false}
  else return false;
  return prepareLifeHubCandidate(value.state,{importMode:false,savingsGoalsMigrationSource:'backup'}).ok;
}
function _classifyRootState(root){
  var inspected=_inspectRootState(root),rootShape=inspected.rootShape,jsonString=rootShape==='json-string-state',diagnostic={rootShape:rootShape,splitProof:'not-run',diagnosticDomain:'none',authority:'blocked-before-authority'};
  function splitFallback(adapterResult){var fallback=Object.assign({},diagnostic,{stage:'root-adapter',field:'state',reason:adapterResult});return {kind:'unsupported',disposition:'unsupported-root-blocked-incomplete-split',state:null,rootShape:rootShape,diagnostic:_diagnosticMeta(fallback)}}
  function rejectAdapter(){if(jsonString)return splitFallback('known-adapter-invalid');throw _rootMetadataError(null,diagnostic)}
  if(rootShape==='absent'||rootShape==='null')return {kind:'absent',disposition:'none',state:null,rootShape:rootShape,diagnostic:_diagnosticMeta(diagnostic)};
  var parsed;
  if(typeof root.state==='string'){
    if(inspected.oversized||inspected.parseFailed||!inspected.parsedString)throw _rootMetadataError(null,diagnostic);
    parsed=inspected.parsed;
  }else{
    try{if(_byteLength(root.state)>LIFEHUB_MAX_IMPORT_BYTES)throw _rootMetadataError(null,diagnostic);parsed=_clone(root.state)}catch(sizeError){if(sizeError&&sizeError._lifeHubRootMetadata)throw sizeError;throw _rootMetadataError(null,diagnostic)}
  }
  if(!_isPlainRecord(parsed))throw _rootMetadataError(null,diagnostic);
  var wrapperKind=_rootWrapperKind(parsed),unwrapped=parsed;
  if(wrapperKind==='backup'){
    if(!_validBackupRootEnvelope(parsed))return rejectAdapter();
    unwrapped=_clone(parsed.state);
  }else if(wrapperKind==='journal'){
    if(!_validV78JournalGeneration(parsed)&&!_validJournalGeneration(parsed))return rejectAdapter();
    unwrapped=_clone(parsed.state);
  }
  if(wrapperKind){var wrappedPrepared=prepareLifeHubCandidate(unwrapped,{importMode:false,savingsGoalsMigrationSource:wrapperKind==='backup'?'backup':undefined});if(!wrappedPrepared.ok)return rejectAdapter();return {kind:'known',disposition:'known-legacy-root-migrated',state:unwrapped,prepared:wrappedPrepared,rootShape:rootShape,diagnostic:_diagnosticMeta({rootShape:rootShape,splitProof:'not-applicable',authority:'known-root-adapter'})}}
  var prepared=prepareLifeHubCandidate(parsed,{importMode:false});
  if(prepared.ok)return {kind:'known',disposition:'known-legacy-root-migrated',state:parsed,prepared:prepared,rootShape:rootShape,diagnostic:_diagnosticMeta({rootShape:rootShape,splitProof:'not-applicable',authority:'known-root-adapter'})};
  var knownMarker=parsed.__lifeHubV76!==undefined||parsed.__lifeHubV75!==undefined||parsed.__dailyBasicsV1!==undefined;
  var knownDomain=Object.keys(parsed).some(function(domain){return _knownDataDomain(domain)});
  if(prepared.code!=='history-validation'||knownMarker||knownDomain)return rejectAdapter();
  if(jsonString)return splitFallback('unsupported-json-state');
  return {kind:'unsupported',disposition:'unsupported-root-blocked-incomplete-split',state:null,rootShape:rootShape,diagnostic:_diagnosticMeta(diagnostic)};
}
function _classifyFetchedRootState(root){
  try{return _classifyRootState(root)}catch(error){if(error&&error._lifeHubRootMetadata&&error.safeIssue&&error.safeIssue.splitProof==='not-run')_applyDiagnosticMeta(error.safeIssue,Object.assign({},error.safeIssue,{splitProof:'root-payload-rejected'}));throw error}
}
function _parseLegacyState(root){var classified=_classifyRootState(root);if(classified.kind==='unsupported')throw _rootMetadataError(classified.disposition,classified.diagnostic);return classified.state}
var LIFEHUB_SPLIT_CORE_DOMAINS=['goals','habits','workouts','prs','income','expenses','accounts','debts','savingsGoals','metrics','weeklyPlans','reviews','dailyPriorities','trainingEvents','challenges','trainingSessions','dailyCheckIns','reading','cycle','weeklyCheckIns','journal','mood','dailyHighlights','skincare','tasks','relationships','gratitude','wishlist','watchlist','roadmapChecklist','debtPayments','debtCharges','plannedPayments','savingsDeposits','savingsWithdrawals','reminders','water','waterSettings','commitments','netWorthSnapshots','sweep','companion','trainingPlan','weeklyIntention'];
var LIFEHUB_SPLIT_MARKERS={__lifeHubV75:true,__lifeHubV76:true,__dailyBasicsV1:true,__winterArcHabitIntegrationV2:true,__mondayWeeksV1:true,__habitIntegrationsV1:true,__bodyCompositionPlanV4:true,__rehabHabitV1:true,__injuryReentryV1:true,__challenge75V1:true,__challenge75NameV1:true,__winterArcV1:true,__runHabitRetiredV1:true,__tasksMigrated:true,__plannerMigrated:true};
function _knownSplitDomain(domain,data){return !!(domain&&(Object.prototype.hasOwnProperty.call(DEFAULT_STATE||{},domain)||LIFEHUB_SPLIT_CORE_DOMAINS.indexOf(domain)!==-1||LIFEHUB_SPLIT_MARKERS[domain]===true||_retiredBooleanMarkerV1(domain)||_historicalDomainAdapterV1(domain)))}
function _retiredBooleanMarkerEnvelopeV1(record){
  if(!_journalHasOnly(record,LIFEHUB_RETIRED_MARKER_FIELDS_V1))return {ok:false,splitProof:'extra-envelope-field'};
  var hasData=Object.prototype.hasOwnProperty.call(record,'data');
  if(!hasData||record.data!==true||record.deleted!==false||!Number.isSafeInteger(record.revision)||record.revision<1||!Number.isSafeInteger(record.schemaVersion)||record.schemaVersion<2||record.schemaVersion>8)return {ok:false,splitProof:'invalid-envelope-metadata'};
  if(record.updatedAt!==undefined&&!_timestampText(record.updatedAt))return {ok:false,splitProof:'invalid-envelope-metadata'};
  if(record.updatedBy!==undefined&&!_validJournalClientId(record.updatedBy))return {ok:false,splitProof:'invalid-envelope-metadata'};
  return {ok:true,kind:'retired-boolean-marker-v1',diagnosticDomain:'legacy-training-marker'};
}
function _historicalDomainEnvelopeV1(domain,record){
  var adapter=_historicalDomainAdapterV1(domain);if(!adapter)return {ok:false,splitProof:'invalid-envelope-metadata'};
  if(!_journalHasOnly(record,LIFEHUB_HISTORICAL_DOMAIN_FIELDS_V1))return {ok:false,splitProof:'extra-envelope-field'};
  var hasData=Object.prototype.hasOwnProperty.call(record,'data');
  if(!hasData||typeof record.deleted!=='boolean'||!Number.isSafeInteger(record.revision)||record.revision<1||!Number.isSafeInteger(record.schemaVersion)||record.schemaVersion<adapter.firstSchema||record.schemaVersion>adapter.lastSchema)return {ok:false,splitProof:'invalid-envelope-metadata'};
  if(record.deleted?record.data!==null:record.data===null||record.data===undefined)return {ok:false,splitProof:'invalid-envelope-metadata'};
  if(record.updatedAt!==undefined&&!_timestampText(record.updatedAt))return {ok:false,splitProof:'invalid-envelope-metadata'};
  if(record.updatedBy!==undefined&&!_validJournalClientId(record.updatedBy))return {ok:false,splitProof:'invalid-envelope-metadata'};
  return {ok:true,kind:'historical-domain-adapter-v1',diagnosticDomain:record.deleted?'historical-tombstone':adapter.diagnosticClass};
}
function _validateSplitDomainData(domain,data){
  var historical=_historicalDomainAdapterV1(domain);if(historical)return {ok:historical.validate(data)===true,issue:{stage:'domain-validation',domain:historical.diagnosticClass,fieldTemplate:'state',ruleCode:'invalid-shape',errorCount:1}};
  if(LIFEHUB_SPLIT_MARKERS[domain]===true||_retiredBooleanMarkerV1(domain))return {ok:data===true,issue:{stage:'domain-validation',domain:_retiredBooleanMarkerV1(domain)?'legacy-training-marker':domain,fieldTemplate:'state.'+domain,ruleCode:'inconsistent-value',errorCount:1}};
  var partial={};partial[domain]=_clone(data);var envelope=validateLifeHubState(partial,{importMode:false,requireCore:false,envelopeOnly:true,strictCurrent:true});
  if(!envelope.ok)return {ok:false,issue:Object.assign({},envelope.issue,{stage:'domain-validation'})};
  if(domain==='habits'){var strict=validateLifeHubState(partial,{importMode:false,requireCore:false,strictCurrent:true,skipCrossDomainReferences:true});if(!strict.ok)return {ok:false,issue:Object.assign({},strict.issue,{stage:'domain-validation'})}}
  return {ok:true,issue:null};
}
function _splitRecordMatches(record,data,deleted){return record.deleted===deleted&&(deleted||_same(record.data,data))}
function _splitProofError(splitProof,rootDiagnostic,domain,issue){
  issue=issue||{};var diagnostic=typeof rootDiagnostic==='string'?{rootShape:rootDiagnostic}:rootDiagnostic||{},adapter=diagnostic.stage==='root-adapter',composed=splitProof==='composed-state-invalid';return _rootMetadataError('unsupported-root-blocked-incomplete-split',{rootShape:diagnostic.rootShape,splitProof:splitProof,diagnosticDomain:composed?issue.domain:domain,authority:'blocked-before-authority',stage:composed?issue.stage:adapter?'root-adapter':issue.stage||'split-metadata',field:composed?undefined:adapter?'state':issue.field||'state',fieldTemplate:composed?issue.fieldTemplate:undefined,reason:composed?undefined:adapter?diagnostic.reason:'Root metadata does not match the supported shape.',ruleCode:composed?issue.ruleCode:undefined,validationIssue:composed,errorCount:composed?issue.errorCount:undefined});
}
function _validatedSplitDomainDocumentV1(doc,rootDiagnostic){
  var diagnostic=typeof rootDiagnostic==='string'?{rootShape:rootDiagnostic}:rootDiagnostic||{},domain=String(doc.id),retired=_retiredBooleanMarkerV1(domain),historical=_historicalDomainAdapterV1(domain),safeDomain=retired?'legacy-training-marker':historical?historical.diagnosticClass:_diagnosticDomain(domain);
  if(!_validDomainName(domain)||!_knownSplitDomain(domain))throw _splitProofError('unknown-domain-id',diagnostic,'none',{stage:'domain-envelope'});
  var raw;try{raw=doc.data()}catch(e){throw _splitProofError('document-clone-failed',diagnostic,safeDomain,{stage:'domain-envelope'})}
  if(!raw||Object.prototype.toString.call(raw)!=='[object Object]')throw _splitProofError('raw-document-not-object',diagnostic,safeDomain,{stage:'domain-envelope'});
  var record=Object.create(null);try{Object.keys(raw).forEach(function(key){var value=raw[key];record[key]=key==='updatedAt'&&value&&typeof value.toDate==='function'?value:_clone(value)})}catch(e){throw _splitProofError('document-clone-failed',diagnostic,safeDomain,{stage:'domain-envelope'})}
  var compatibility=null;
  if(retired){var retiredCompatibility=_retiredBooleanMarkerEnvelopeV1(record);if(!retiredCompatibility.ok)throw _splitProofError(retiredCompatibility.splitProof,diagnostic,'legacy-training-marker',{stage:'domain-envelope',field:'state'});compatibility=retiredCompatibility.kind}
  else if(historical){var historicalCompatibility=_historicalDomainEnvelopeV1(domain,record);if(!historicalCompatibility.ok)throw _splitProofError(historicalCompatibility.splitProof,diagnostic,historical.diagnosticClass,{stage:'domain-envelope',field:'state'});compatibility=historicalCompatibility.kind;safeDomain=historicalCompatibility.diagnosticDomain}
  else{
    if(!_isPlainRecord(record)||!_knownSplitDomain(domain,record.data))throw _splitProofError('domain-envelope-invalid',diagnostic,safeDomain,{stage:'domain-envelope',field:'state.'+safeDomain});
    if(!Object.prototype.hasOwnProperty.call(record,'revision'))throw _splitProofError('revision-metadata-missing',diagnostic,safeDomain,{stage:'domain-envelope',field:'state.'+domain});
    if(!_journalHasOnly(record,['data','deleted','revision','schemaVersion','updatedAt','updatedBy'])||typeof record.deleted!=='boolean'||!Number.isSafeInteger(record.revision)||record.revision<1||!Number.isSafeInteger(record.schemaVersion)||record.schemaVersion<2||record.schemaVersion>LIFEHUB_SCHEMA_VERSION)throw _splitProofError('domain-envelope-invalid',diagnostic,safeDomain,{stage:'domain-envelope',field:'state.'+domain});
    var hasData=Object.prototype.hasOwnProperty.call(record,'data');if(record.deleted?(!hasData||record.data!==null):(!hasData||record.data===undefined))throw _splitProofError('domain-envelope-invalid',diagnostic,safeDomain,{stage:'domain-envelope',field:'state.'+domain});
    if(record.updatedAt!==undefined&&!_timestampText(record.updatedAt))throw _splitProofError('domain-envelope-invalid',diagnostic,safeDomain,{stage:'domain-envelope',field:'state.'+domain});
    if(record.updatedBy!==undefined&&!_validJournalClientId(record.updatedBy))throw _splitProofError('domain-envelope-invalid',diagnostic,safeDomain,{stage:'domain-envelope',field:'state.'+domain});
  }
  if(!record.deleted){var valueCheck=_validateSplitDomainData(domain,record.data);if(!valueCheck.ok)throw _splitProofError('domain-value-invalid',diagnostic,safeDomain,valueCheck.issue)}
  return {domain:domain,record:record,compatibility:compatibility,safeDomain:safeDomain};
}
function _composeAuthoritativeSplit(root,query,rootDiagnostic){
  var diagnostic=typeof rootDiagnostic==='string'?{rootShape:rootDiagnostic}:rootDiagnostic||{},rootShape=_fixedValue(diagnostic.rootShape,LIFEHUB_DIAGNOSTIC_ROOT_SHAPES,'not-applicable');
  if(!root||Object.prototype.toString.call(root)!=='[object Object]'||root.domainStorage!==true)throw _splitProofError('split-metadata-missing',diagnostic,'none');
  if(root.schemaVersion!==LIFEHUB_SCHEMA_VERSION)throw _splitProofError('split-protocol-version-unsupported',diagnostic,'none');
  var split={},revisions={},exists={},domainSchemas={},seen=Object.create(null),records=[];
  try{query.forEach(function(doc){records.push(_validatedSplitDomainDocumentV1(doc,diagnostic))})}catch(e){if(e&&e._lifeHubRootMetadata)throw e;throw _splitProofError('document-clone-failed',diagnostic,'none',{stage:'domain-envelope'})}
  records.forEach(function(item){
    var domain=item.domain,record=item.record,safeDomain=item.safeDomain;
    if(seen[domain])throw _splitProofError('split-generation-incoherent',diagnostic,safeDomain);
    seen[domain]=true;
    var localRevision=_domainRevisions[domain];if(localRevision!==undefined&&(!_validJournalRevision(localRevision)||localRevision>record.revision))throw _splitProofError('split-generation-incoherent',diagnostic,safeDomain);
    if(_domainExists[domain]===false)throw _splitProofError('existence-metadata-mismatch',diagnostic,safeDomain);
    if(localRevision===record.revision){
      var pending=_pendingDomains[domain],conflict=_syncConflicts[domain],remembered=false;
      if(pending){if(pending.baseKnown!==true||pending.baseRevision!==record.revision||!_splitRecordMatches(record,pending.baseData,!!pending.baseDeleted))throw _splitProofError('split-generation-incoherent',diagnostic,safeDomain);remembered=true}
      if(conflict){var remoteDeleted=Object.prototype.hasOwnProperty.call(conflict,'remoteDeleted')?!!conflict.remoteDeleted:!!conflict.cloudDeleted,remoteData=Object.prototype.hasOwnProperty.call(conflict,'remoteData')?conflict.remoteData:conflict.cloudData;if(conflict.cloudRevision!==record.revision||!_splitRecordMatches(record,remoteData,remoteDeleted))throw _splitProofError('split-generation-incoherent',diagnostic,safeDomain);remembered=true}
      if(!remembered){var cloudRemembered=Object.prototype.hasOwnProperty.call(_cloudData,domain);if(record.deleted&&cloudRemembered)throw _splitProofError('existence-metadata-mismatch',diagnostic,safeDomain);if(!record.deleted&&cloudRemembered&&!_same(_cloudData[domain],record.data))throw _splitProofError('split-generation-incoherent',diagnostic,safeDomain);if(!record.deleted&&!cloudRemembered&&_domainExists[domain]===true)throw _splitProofError('existence-metadata-mismatch',diagnostic,safeDomain)}
    }
    exists[domain]=true;revisions[domain]=record.revision;domainSchemas[domain]=record.schemaVersion;_applyDomain(split,domain,record);
  });
  LIFEHUB_SPLIT_CORE_DOMAINS.forEach(function(domain){if(!seen[domain]||!Object.prototype.hasOwnProperty.call(split,domain))throw _splitProofError('core-domain-missing',diagnostic,domain)});
  Object.keys(LIFEHUB_SPLIT_MARKERS).forEach(function(domain){if(!seen[domain]||split[domain]!==LIFEHUB_SPLIT_MARKERS[domain])throw _splitProofError('core-domain-missing',diagnostic,domain)});
  Object.keys(_domainExists).forEach(function(domain){if(!_retiredBooleanMarkerV1(domain)&&_domainExists[domain]===true&&_knownSplitDomain(domain,STATE&&STATE[domain])&&!seen[domain])throw _splitProofError('existence-metadata-mismatch',diagnostic,_diagnosticDomain(domain))});
  var prepared=prepareLifeHubCandidate(split,{importMode:false,domainSchemas:domainSchemas,repairPaydayPlanSeedV94:true,localState:STATE});if(!prepared.ok)throw _splitProofError('composed-state-invalid',diagnostic,prepared.issue&&prepared.issue.domain||'none',prepared.issue);
  return {cloudBase:split,prepared:prepared,revisions:revisions,exists:exists,domainSchemas:domainSchemas,records:records,diagnostic:_diagnosticMeta({rootShape:rootShape,splitProof:'authority-proof-passed',diagnosticDomain:'none',authority:'validated-split-domains',stage:diagnostic.stage==='root-adapter'?'root-adapter':undefined,field:'state',reason:diagnostic.stage==='root-adapter'?diagnostic.reason:undefined})};
}
function _overlayLocalSyncState(candidate){Object.keys(_pendingDomains).forEach(function(domain){_applyDomain(candidate,domain,_pendingDomains[domain])});Object.keys(_syncConflicts).forEach(function(domain){var conflict=_syncConflicts[domain];_applyDomain(candidate,domain,{data:conflict.localData,deleted:conflict.localDeleted})});return candidate}
// Firebase compat get() uses its default server-first behavior here. Only this
// legacy users/kai document boundary may recover failed-precondition via one
// cache-only read; domain documents remain authoritative and no metadata write
// is used to force recovery.
function _readLegacyRootMetadata(){
  if(!syncDoc||typeof syncDoc.get!=='function')return Promise.resolve({snapshot:null,issue:null});
  return syncDoc.get().then(function(snapshot){return {snapshot:snapshot,issue:null}}).catch(function(error){
    if(_safeCloudCode(error)!=='failed-precondition')throw error;
    return syncDoc.get({source:'cache'}).then(function(snapshot){return {snapshot:snapshot,issue:error}}).catch(function(cacheError){if(_safeCloudCode(cacheError)!=='failed-precondition')throw cacheError;return {snapshot:null,issue:error}});
  });
}
function _readDomainCollection(){return syncDoc.collection('domains').get().catch(function(error){error._lifeHubDomainCollection=true;throw error})}
function _applyDomain(target,domain,record){if(record.deleted)delete target[domain];else target[domain]=_clone(record.data)}
function loadFromCloud(onDone){
  var called=false;function done(){if(called)return;called=true;if(onDone)onDone()}
  _selectPreparedJournalGeneration();
  var originalLocal=_clone(STATE),localPrepared;try{localPrepared=_prepareOrError(originalLocal,{importMode:false,savingsGoalsMigrationSource:'local'})}catch(error){console.warn(_safeSyncLog(error,'bootstrap'));_showTrustNotice('Local data could not be prepared. Existing data was left unchanged.');_setCloudIssue(error,'bootstrap');done();return}var localCandidate=localPrepared.state;
  if(!_firebaseReady||!syncDoc){_setCloudIssue({code:'firebase-unavailable'},'bootstrap');STATE=localCandidate;_localSnapshots=_clone(originalLocal);done();return}
  _ensureSignedIn(function(user){
    if(!user){_setCloudIssue({code:'unauthenticated'},'auth');STATE=localCandidate;_localSnapshots=_clone(originalLocal);done();return}
    var transaction=_captureSyncTransactionState(),splitRecovery=null;
    Promise.all([_readLegacyRootMetadata(),_readDomainCollection()]).then(function(results){
      var rootResult=results[0],rootSnap=rootResult.snapshot,query=results[1],root=rootSnap&&rootSnap.exists?rootSnap.data():null,cloudEpoch=_rootSyncEpoch(root);
      if(cloudEpoch&&cloudEpoch!==_localSyncEpoch()){
        if(_adoptCloudEpoch(cloudEpoch,query,localCandidate,root)==='pending'){_restoreSyncTransactionState(transaction);_bootstrapCloudReadFailed=true}
        _updateSyncPresentation();done();return;
      }
      var rootState=_classifyFetchedRootState(root),lastUpdated=root?_timestampText(root.updatedAt):null;
      var cloudBase,effective,revisions={},exists={},domainSchemas={};
      if(rootState.kind==='unsupported'){
        var authority=_composeAuthoritativeSplit(root,query,rootState.diagnostic);cloudBase=_clone(authority.cloudBase);effective=_overlayLocalSyncState(_clone(authority.cloudBase));revisions=authority.revisions;exists=authority.exists;domainSchemas=authority.domainSchemas;
      }else{
        var legacy=rootState.state;cloudBase=_clone(legacy||{});effective=_clone(legacy||localCandidate);query.forEach(function(doc){var item=_validatedSplitDomainDocumentV1(doc,rootState.diagnostic),domain=item.domain,record=item.record;exists[domain]=true;revisions[domain]=record.revision;domainSchemas[domain]=record.schemaVersion;_applyDomain(cloudBase,domain,record);_applyDomain(effective,domain,record)});_overlayLocalSyncState(effective);
      }
      var prepared=_prepareOrError(effective,{importMode:false,domainSchemas:domainSchemas,repairPaydayPlanSeedV94:true,localState:localCandidate});Object.keys(prepared.repairs).forEach(function(domain){if(_syncConflicts[domain]){var conflictError=new Error('A prepared repair crossed an unresolved conflict');conflictError.code='data-validation';throw conflictError}});
      STATE=prepared.state;_cloudData=_clone(cloudBase);_domainRevisions=revisions;_domainExists=exists;_domainSnapshotLoaded=true;_bootstrapCloudReadFailed=false;_lastCloudUpdatedAt=lastUpdated;
      Object.keys(prepared.repairs).forEach(function(domain){var has=Object.prototype.hasOwnProperty.call(STATE,domain);_queueDomain(domain,STATE[domain],!has,false)});
      _localSnapshots=_clone(STATE);if(rootState.kind==='unsupported')splitRecovery={snapshot:_captureSyncTransactionState(),rootReadFailedPrecondition:!!rootResult.issue,operation:'bootstrap',diagnostic:authority.diagnostic};_commitSyncRecordsOrRestore(transaction);_pendingSplitRecovery=null;_rootMetadataDisposition=rootState.kind==='unsupported'?'legacy-root-ignored-after-split-validation':rootState.disposition;if(rootResult.issue)_setCloudIssue(rootResult.issue,'bootstrap',Object.assign({rootMetadata:true,area:'Root metadata'},rootState.kind==='unsupported'?authority.diagnostic:rootState.diagnostic));else _clearRootMetadataIssue();_updateSyncPresentation();done();
    }).catch(function(e){if(e&&e.code==='concurrent-local-save'){_restoreSyncTransactionState(transaction);if(_retainSplitRecoveryAfterConcurrentSave(e,splitRecovery)){if(!e.adoptedConcurrentWinner)_bootstrapCloudReadFailed=true;_updateSyncPresentation()}done();return}var rootMetadata=!!(e&&e._lifeHubRootMetadata);console.warn(_safeSyncLog(e,'bootstrap',{area:e&&e._lifeHubDomainCollection?'Domain collection':rootMetadata?'Root metadata':null}));_restoreSyncTransactionState(transaction);_bootstrapCloudReadFailed=true;if(_safeCloudCode(e)==='local-storage-write'){if(splitRecovery){_pendingSplitRecovery=splitRecovery;if(_storageIssue)_applyDiagnosticMeta(_storageIssue,_splitRecoveryFailureDiagnostic(splitRecovery.diagnostic))}_rootMetadataDisposition='local-durable-save-failed'}else{if(rootMetadata)_rootMetadataDisposition=e._lifeHubRootDisposition||'unsupported-root-blocked-incomplete-split';_setCloudIssue(e,'bootstrap',{rootMetadata:rootMetadata,area:e&&e._lifeHubDomainCollection?'Domain collection':rootMetadata?'Root metadata':null,rootDisposition:rootMetadata?_rootMetadataDisposition:null})}done()});
  });
}
function finishDataBootstrap(){
  var transaction=_captureSyncTransactionState(),completingSplitRecovery=!!_pendingSplitRecovery,prepared;if(completingSplitRecovery)_restoreSyncTransactionState(_pendingSplitRecovery.snapshot);
  try{prepared=_prepareOrError(STATE,{importMode:false,savingsGoalsMigrationSource:'local'})}catch(error){if(completingSplitRecovery)_restoreSyncTransactionState(transaction);_setCloudIssue(error,'bootstrap');setSyncStatus('data');_showTrustNotice('Startup data could not be prepared. Existing data was left unchanged.','Details',openSyncDetails);return false}
  STATE=prepared.state;_changedDomains(_localSnapshots,STATE,false).forEach(function(domain){_bootstrapDirtyDomains[domain]=true});
  _syncReady=true;
  if(_firebaseReady&&syncDoc&&_authUser&&_domainSnapshotLoaded){
    var seen={};_domainKeys(_cloudData).concat(_domainKeys(STATE)).forEach(function(domain){if(seen[domain]||_syncConflicts[domain])return;seen[domain]=true;var has=Object.prototype.hasOwnProperty.call(STATE,domain);if(!_domainExists[domain]||!has||!_same(_cloudData[domain],STATE[domain]))_queueDomain(domain,STATE[domain],!has,false)});
  }else if(_firebaseReady&&syncDoc&&_authUser&&!_bootstrapCloudReadFailed){
    Object.keys(_bootstrapDirtyDomains).forEach(function(domain){var has=Object.prototype.hasOwnProperty.call(STATE,domain);_queueDomain(domain,STATE[domain],!has,false)});
  }
  _bootstrapDirtyDomains={};_localSnapshots=_clone(STATE);
  try{_commitSyncRecordsOrRestore(transaction)}catch(error){if(completingSplitRecovery&&error&&error.adoptedConcurrentWinner===true){_blockPendingSplitRecoveryAfterConcurrentWinner();_updateSyncPresentation();return false}if(completingSplitRecovery)_retainPendingSplitRecoveryDiagnostic();else setSyncStatus('storage');return false}
  if(completingSplitRecovery)_completePendingSplitRecovery();_updateSyncPresentation();_scheduleCloudFlush();document.dispatchEvent(new CustomEvent('lifehub:ready'));return true;
}
function applyLifeHubStorageCandidate(incoming){
  var recovery=_captureLastKnownGoodState(),prepared;
  try{prepared=_prepareOrError(incoming,{importMode:false,savingsGoalsMigrationSource:'local'})}catch(error){_restoreLastKnownGoodState(recovery,false);_setCloudIssue(error,'cross-tab');return false}
  var changed=_changedDomains(STATE,prepared.state,false);if(!changed.length)return false;STATE=prepared.state;
  if(_syncReady)changed.forEach(function(domain){var has=Object.prototype.hasOwnProperty.call(STATE,domain);_queueDomain(domain,STATE[domain],!has,false)});
  _localSnapshots=_clone(STATE);try{_commitSyncRecordsOrRestore(recovery.memory)}catch(error){return false}
  _clearCloudIssue('cross-tab');_updateSyncPresentation();_rerenderCurrentPage();if(_syncReady)_scheduleCloudFlush();return true;
}

function _rerenderCurrentPage(){
  try{var active=document.querySelector('.page.active');var page=active?active.id.replace(/^page-/,''):'planner';if(typeof renderPage==='function')renderPage(page);else if(typeof renderPlanner==='function')renderPlanner();if(typeof updateAppBadge==='function')updateAppBadge()}catch(e){console.warn('Current page could not be rendered.')}
}
function _refreshFromCloud(recoveryOperation){
  var operation=recoveryOperation||'read';
  var refreshRollback=null,splitRecovery=null;
  if(!_syncReady||!_firebaseReady||!syncDoc||!_authUser||_syncWriting)return Promise.resolve(false);
  return Promise.all([_readLegacyRootMetadata(),_readDomainCollection()]).then(function(results){
    var rootResult=results[0],query=results[1],rootSnap=rootResult.snapshot,root=rootSnap&&rootSnap.exists?rootSnap.data():null,cloudEpoch=_rootSyncEpoch(root);
    if(cloudEpoch&&cloudEpoch!==_localSyncEpoch()){
      refreshRollback=_captureSyncTransactionState();var beforeAdoption=_clone(STATE),outcome=_adoptCloudEpoch(cloudEpoch,query,_clone(STATE),root);
      if(outcome==='adopted'){var adoptedDomains=_changedDomains(beforeAdoption,STATE,false);_rerenderCurrentPage();if(adoptedDomains.length)emitLifeHubChange({action:'remote-apply',domains:adoptedDomains,source:'sync'})}
      _updateSyncPresentation();if(outcome==='adopted')_scheduleCloudFlush();return outcome==='adopted';
    }
    var rootState=_classifyFetchedRootState(root),splitAuthority=rootState.kind==='unsupported'?_composeAuthoritativeSplit(root,query,rootState.diagnostic):null,domainSchemas=splitAuthority?splitAuthority.domainSchemas:{};
    var incoming=[],refreshRecords=[];
    if(splitAuthority)splitAuthority.records.forEach(function(item){refreshRecords.push({domain:item.domain,record:item.record})});else query.forEach(function(doc){var item=_validatedSplitDomainDocumentV1(doc,rootState.diagnostic);domainSchemas[item.domain]=item.record.schemaVersion;refreshRecords.push({domain:item.domain,record:item.record})});
    // Validate and normalize every incoming Habit domain before applying any
    // remote changes, so one malformed record cannot partially mutate state.
    refreshRecords.forEach(function(item){
      var domain=item.domain;if(!_validDomainName(domain))return;
      var record=item.record,revision=Number(record.revision||0);
      if(revision<=Number(_domainRevisions[domain]||0))return;
      if(domain==='habits'&&!record.deleted){
        var habitCheck=validateHabitDomainData(record.data);
        if(!habitCheck.ok){var error=new Error('Synced habits failed validation.');error.code='data-validation';error.safeIssue=habitCheck.issue;throw error}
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
      var prepared=_prepareOrError(candidate,{importMode:false,domainSchemas:domainSchemas,repairPaydayPlanSeedV94:true,localState:STATE});STATE=prepared.state;Object.keys(prepared.repairs).forEach(function(domain){if(_syncConflicts[domain]){var conflictError=new Error('A prepared repair crossed an unresolved conflict');conflictError.code='data-validation';throw conflictError}var has=Object.prototype.hasOwnProperty.call(STATE,domain);_queueDomain(domain,STATE[domain],!has,false);if(changedDomains.indexOf(domain)===-1)changedDomains.push(domain)});
      _domainKeys(STATE).forEach(function(domain){if(!_domainExists[domain]&&!_pendingDomains[domain]&&!_syncConflicts[domain])_queueDomain(domain,STATE[domain],false,false)});_localSnapshots=_clone(STATE);
    }
    if(splitAuthority)splitRecovery={snapshot:_captureSyncTransactionState(),rootReadFailedPrecondition:!!rootResult.issue,operation:operation,diagnostic:splitAuthority.diagnostic};_commitSyncRecordsOrRestore(refreshRollback);_pendingSplitRecovery=null;_rootMetadataDisposition=rootState.kind==='unsupported'?'legacy-root-ignored-after-split-validation':rootState.disposition;
    if(changed){_rerenderCurrentPage();emitLifeHubChange({action:'remote-apply',domains:changedDomains,source:'sync'})}
    if(rootResult.issue)_setCloudIssue(rootResult.issue,operation,Object.assign({rootMetadata:true,area:'Root metadata'},splitAuthority?splitAuthority.diagnostic:rootState.diagnostic));else _clearRootMetadataIssue();_updateSyncPresentation();_scheduleCloudFlush();return true;
  }).catch(function(e){
    if(e&&e.code==='concurrent-local-save'){if(refreshRollback)_restoreSyncTransactionState(refreshRollback);_retainSplitRecoveryAfterConcurrentSave(e,splitRecovery);_updateSyncPresentation();return false}
    if(refreshRollback)_restoreSyncTransactionState(refreshRollback);
    var rootMetadata=!!(e&&e._lifeHubRootMetadata),area=e&&e._lifeHubDomainCollection?'Domain collection':rootMetadata?'Root metadata':null;console.warn(_safeSyncLog(e,operation,{area:area}));if(_safeCloudCode(e)==='local-storage-write'){if(splitRecovery){_pendingSplitRecovery=splitRecovery;if(_storageIssue)_applyDiagnosticMeta(_storageIssue,_splitRecoveryFailureDiagnostic(splitRecovery.diagnostic))}_rootMetadataDisposition='local-durable-save-failed'}else{if(rootMetadata)_rootMetadataDisposition=e._lifeHubRootDisposition||'unsupported-root-blocked-incomplete-split';_setCloudIssue(e,operation,{rootMetadata:rootMetadata,area:area,rootDisposition:rootMetadata?_rootMetadataDisposition:null})}return false;
  });
}
document.addEventListener('visibilitychange',function(){if(!document.hidden){if(typeof refreshThenCopyHealthDays==='function')refreshThenCopyHealthDays();else _refreshFromCloud()}});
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

function _syncDiagnosticSnapshot(issue){
  issue=issue&&typeof issue==='object'?issue:{};var meta=_diagnosticMeta(issue),categories=['storage','network','auth','auth-persistence','rules','data','unknown'];var category=_fixedValue(issue.category,categories,'unknown'),code=_fixedValue(issue.code,LIFEHUB_DIAGNOSTIC_CODES,'unknown'),operation=_fixedValue(issue.operation,LIFEHUB_DIAGNOSTIC_OPERATIONS,'sync'),area='Root metadata';
  if(issue.area==='Domain collection'||issue.area==='Local storage'||issue.area==='Root metadata')area=issue.area;else if(_diagnosticDomain(issue.domain)!=='none')area=_diagnosticDomain(issue.domain);
  var queued=Number.isSafeInteger(issue.queuedCount)?Math.min(999,Math.max(0,issue.queuedCount)):0,recorded='not-applicable';try{recorded=new Date(issue.occurredAt).toISOString()}catch(e){}
  return {category:category,code:code,operation:operation,area:area,stage:meta.stage,field:meta.field,reason:meta.reason,errorCount:String(meta.errorCount),release:LIFEHUB_RELEASE,rootShape:meta.rootShape,splitProof:meta.splitProof,domain:meta.diagnosticDomain,authority:meta.authority,queued:String(queued),recorded:recorded};
}
function _syncDiagnosticText(issue){var item=_syncDiagnosticSnapshot(issue);return ['LIFE HUB SYNC DIAGNOSTICS v1','CATEGORY: '+item.category,'CODE: '+item.code,'OPERATION: '+item.operation,'AREA: '+item.area,'STAGE: '+item.stage,'FIELD: '+item.field,'REASON: '+item.reason,'ERROR COUNT: '+item.errorCount,'RELEASE: '+item.release,'ROOT SHAPE: '+item.rootShape,'SPLIT PROOF: '+item.splitProof,'DOMAIN: '+item.domain,'AUTHORITY: '+item.authority,'QUEUED AREAS: '+item.queued,'RECORDED: '+item.recorded].join('\n')}
function openSyncDetails(){
  var issue=_storageIssue||_cloudIssue;if(!issue)return;
  var modal=document.getElementById('modal');var content=document.getElementById('modal-content');if(!modal||!content)return;content.textContent='';var diagnostic=_syncDiagnosticSnapshot(issue);
  var title=document.createElement('h2');title.textContent='Cloud sync details';content.appendChild(title);
  var sub=document.createElement('div');sub.className='modal-sub';sub.textContent=issue.guidance;content.appendChild(sub);
  var details=document.createElement('dl');details.className='sync-detail-list';
  var pairs=[['Category',diagnostic.category],['Code',diagnostic.code],['Operation',diagnostic.operation],['Area',diagnostic.area]];var rootStatus={
    'known-legacy-root-migrated':'Older saved data was updated safely.',
    'legacy-root-ignored-after-split-validation':'Validated synced data is in use.',
    'unsupported-root-blocked-incomplete-split':'Synced data was incomplete, so this device kept its saved copy.',
    'local-durable-save-failed':'This device could not save the recovered data.'
  };if(issue.rootDisposition&&rootStatus[issue.rootDisposition])pairs.push(['Status',rootStatus[issue.rootDisposition]]);pairs.push(['Stage',diagnostic.stage],['Field',diagnostic.field],['Reason',diagnostic.reason],['Error count',diagnostic.errorCount],['Release',diagnostic.release],['Root shape',diagnostic.rootShape],['Split proof',diagnostic.splitProof],['Domain',diagnostic.domain],['Authority',diagnostic.authority],['Queued areas',diagnostic.queued],['Recorded',diagnostic.recorded]);pairs.forEach(function(pair){var dt=document.createElement('dt');dt.textContent=pair[0];var dd=document.createElement('dd');dd.textContent=pair[1];details.appendChild(dt);details.appendChild(dd)});content.appendChild(details);
  var note=document.createElement('p');note.className='sync-detail-note';note.textContent='Local data and queued changes have not been deleted.';content.appendChild(note);
  var copyStatus=document.createElement('p');copyStatus.className='sync-copy-status';copyStatus.setAttribute('role','status');copyStatus.setAttribute('aria-live','polite');content.appendChild(copyStatus);
  var actions=document.createElement('div');actions.className='modal-btns';
  var copy=document.createElement('button');copy.type='button';copy.className='btn';copy.textContent='Copy diagnostics';copy.addEventListener('click',function(){var clipboard=typeof navigator!=='undefined'&&navigator.clipboard;try{if(!clipboard||typeof clipboard.writeText!=='function')throw new Error('clipboard-unavailable');Promise.resolve(clipboard.writeText(_syncDiagnosticText(issue))).then(function(){copyStatus.textContent='Diagnostics copied.'},function(){copyStatus.textContent='Copy unavailable. Please try again.'})}catch(e){copyStatus.textContent='Copy unavailable. Please try again.'}});actions.appendChild(copy);
  if(issue.category==='auth'){var signIn=document.createElement('button');signIn.type='button';signIn.className='btn btn-accent';signIn.textContent='Sign in';signIn.addEventListener('click',function(){closeModal();_showSignIn()});actions.appendChild(signIn)}
  else if(issue.category==='storage'){var retryLocal=document.createElement('button');retryLocal.type='button';retryLocal.className='btn btn-accent';retryLocal.textContent='Retry local save';retryLocal.addEventListener('click',function(){closeModal();retryLocalSave()});actions.appendChild(retryLocal)}
  else if(issue.retryable){var retry=document.createElement('button');retry.type='button';retry.className='btn btn-accent';retry.textContent='Retry now';retry.addEventListener('click',function(){closeModal();retryCloudSync()});actions.appendChild(retry)}
  var close=document.createElement('button');close.type='button';close.className='btn';close.textContent='Close';close.addEventListener('click',closeModal);actions.appendChild(close);content.appendChild(actions);if(typeof presentModal==='function')presentModal();else modal.style.display='flex';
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
  _applyDomain(candidate,domain,{data:chosenData,deleted:chosenDeleted});var prepared;try{prepared=_prepareOrError(candidate,{importMode:false,savingsGoalsMigrationSource:'local'});Object.keys(prepared.repairs||{}).forEach(function(repairDomain){if(repairDomain!==domain&&_syncConflicts[repairDomain]){var conflictError=new Error('A Daily Basics repair crossed an unresolved conflict');conflictError.code='data-validation';throw conflictError}})}catch(error){_setCloudIssue(error,'conflict',{domain:domain});return}
  STATE=prepared.state;_domainRevisions[domain]=item.cloudRevision;_domainExists[domain]=true;_applyDomain(_cloudData,domain,{data:remoteData,deleted:remoteDeleted});
  if(matchesRemote)delete _pendingDomains[domain];
  else _pendingDomains[domain]={domain:domain,data:chosenDeleted?null:_clone(chosenData),deleted:!!chosenDeleted,baseRevision:item.cloudRevision,baseKnown:true,baseData:remoteDeleted?null:_clone(remoteData),baseDeleted:!!remoteDeleted,queuedAt:new Date().toISOString(),clientId:_clientId};
  Object.keys(prepared.repairs||{}).forEach(function(repairDomain){var has=Object.prototype.hasOwnProperty.call(STATE,repairDomain);_queueDomain(repairDomain,STATE[repairDomain],!has,false)});
  delete _syncConflicts[domain];
  try{_localSnapshots=_clone(STATE);_commitSyncRecordsOrRestore(transaction)}catch(error){_updateSyncPresentation();return}
  _updateSyncPresentation();_rerenderCurrentPage();
  emitLifeHubChange({action:'conflict-resolved',domains:[domain].concat(Object.keys(prepared.repairs||{})),source:'local',choice:choice,rendered:true});openSyncReview();if(Object.keys(_pendingDomains).length)_flushPendingWrites();
}

// ============================================================
// ONE-TIME CLOUD REPLACEMENT AND EPOCH ADOPTION (v88)
// ============================================================
function _validSyncEpoch(value){return typeof value==='string'&&/^[A-Za-z0-9_-]{8,120}$/.test(value)}
function _localSyncEpoch(){try{var value=localStorage.getItem(LIFEHUB_SYNC_EPOCH_KEY);return _validSyncEpoch(value)?value:null}catch(e){return null}}
function _storeLocalSyncEpoch(epoch){try{localStorage.setItem(LIFEHUB_SYNC_EPOCH_KEY,epoch);return localStorage.getItem(LIFEHUB_SYNC_EPOCH_KEY)===epoch}catch(e){return false}}
function _rootSyncEpoch(root){
  if(!root||typeof root!=='object'||!Object.prototype.hasOwnProperty.call(root,'syncEpoch'))return null;
  if(!_validSyncEpoch(root.syncEpoch))throw _rootMetadataError('unsupported-root-blocked-incomplete-split',{stage:'root-metadata',field:'state',reason:'Root metadata does not match the supported shape.'});
  return root.syncEpoch;
}
function _newSyncEpoch(){
  var random='';try{var bytes=new Uint8Array(12);crypto.getRandomValues(bytes);random=Array.prototype.map.call(bytes,function(value){return ('0'+value.toString(16)).slice(-2)}).join('')}catch(e){random=Math.random().toString(36).slice(2,14)}
  return 'epoch-'+Date.now().toString(36)+'-'+random;
}
// Domain writes re-read the root inside their transaction. A device that has not
// adopted the current cloud epoch must never merge its stale queue into it.
function _assertWriteSyncEpoch(rootSnap){
  var root=rootSnap&&rootSnap.exists&&typeof rootSnap.data==='function'?rootSnap.data():null,cloudEpoch=_rootSyncEpoch(root);
  if(cloudEpoch&&cloudEpoch!==_localSyncEpoch()){var error=new Error('Cloud sync epoch changed');error.code='failed-precondition';error._lifeHubEpochChanged=true;throw error}
}
function _composeEpochCloud(root,query){
  var diagnostic={rootShape:'absent'},state={},revisions={},exists={},domainSchemas={},seen=Object.create(null),records=[];
  if(!root||root.domainStorage!==true||root.schemaVersion!==LIFEHUB_SCHEMA_VERSION)throw _splitProofError('split-protocol-version-unsupported',diagnostic,'none');
  try{query.forEach(function(doc){records.push(_validatedSplitDomainDocumentV1(doc,diagnostic))})}catch(e){if(e&&e._lifeHubRootMetadata)throw e;throw _splitProofError('document-clone-failed',diagnostic,'none',{stage:'domain-envelope'})}
  records.forEach(function(item){if(seen[item.domain])throw _splitProofError('split-generation-incoherent',diagnostic,item.safeDomain);seen[item.domain]=true;exists[item.domain]=true;revisions[item.domain]=item.record.revision;domainSchemas[item.domain]=item.record.schemaVersion;_applyDomain(state,item.domain,item.record)});
  var prepared=prepareLifeHubCandidate(state,{importMode:false,domainSchemas:domainSchemas});
  if(!prepared.ok)throw _splitProofError('composed-state-invalid',diagnostic,prepared.issue&&prepared.issue.domain||'none',prepared.issue);
  return {cloudBase:state,prepared:prepared,revisions:revisions,exists:exists};
}
function _saveEpochSafetyCopy(previousState){
  try{
    if(!_isPlainRecord(previousState)||!validateLifeHubState(previousState,{importMode:false}).ok)return false;
    var raw=JSON.stringify({version:2,schemaVersion:LIFEHUB_SCHEMA_VERSION,exportedAt:new Date().toISOString(),state:previousState,domainRevisions:_clone(_domainRevisions)});
    localStorage.setItem(LIFEHUB_EPOCH_SAFETY_KEY,raw);return localStorage.getItem(LIFEHUB_EPOCH_SAFETY_KEY)===raw;
  }catch(e){return false}
}
function hasCloudSafetyCopy(){try{return !!localStorage.getItem(LIFEHUB_EPOCH_SAFETY_KEY)}catch(e){return false}}
function exportCloudSafetyCopy(){
  try{var payload=JSON.parse(localStorage.getItem(LIFEHUB_EPOCH_SAFETY_KEY)||'null');if(!_isPlainRecord(payload)||payload.version!==2||!_isPlainRecord(payload.state))throw new Error('missing');var date=typeof localDateKey==='function'?localDateKey(new Date()):new Date().toISOString().slice(0,10);_downloadJson(payload,'life-hub-previous-device-copy-'+date+'.json');return true}
  catch(e){if(typeof showCelebrationToast==='function')showCelebrationToast('The previous copy could not be exported','⚠️');return false}
}
// Replace this device's copy and sync bookkeeping with the validated cloud copy
// of a newer epoch. The previous local state is kept as a safety copy first.
function _adoptCloudEpoch(epoch,query,previousState,root){
  var authority=_composeEpochCloud(root,query),exported=_epochAdoptionExported===epoch,savedSafety=!exported&&_saveEpochSafetyCopy(_clone(previousState));
  if(!exported&&!savedSafety){_epochAdoptionPending={epoch:epoch};return 'pending'}
  var transaction=_captureSyncTransactionState();
  STATE=authority.prepared.state;_cloudData=_clone(authority.cloudBase);_domainRevisions=_clone(authority.revisions);_domainExists=_clone(authority.exists);_pendingDomains={};_syncConflicts={};
  _domainSnapshotLoaded=true;_bootstrapCloudReadFailed=false;_bootstrapDirtyDomains={};_pendingSplitRecovery=null;_pendingCrossTabRepair=null;_lastCloudUpdatedAt=root?_timestampText(root.updatedAt):null;
  Object.keys(authority.prepared.repairs||{}).forEach(function(domain){var has=Object.prototype.hasOwnProperty.call(STATE,domain);_queueDomain(domain,STATE[domain],!has,false)});
  _localSnapshots=_clone(STATE);
  try{_commitSyncRecordsOrRestore(transaction)}catch(error){
    // The safety copy may have used the space the journal needed. Release it and
    // ask for an explicit export instead, which needs no extra local storage.
    if(savedSafety&&error&&error.code==='local-storage-write'){try{localStorage.removeItem(LIFEHUB_EPOCH_SAFETY_KEY)}catch(e){}_epochAdoptionPending={epoch:epoch};return 'pending'}
    throw error;
  }
  if(!_storeLocalSyncEpoch(epoch))_setLocalStorageIssue('local-storage-write');
  _epochAdoptionPending=null;_epochAdoptionExported=null;_rootMetadataDisposition='none';_cloudIssue=null;_cancelSyncRetry(true);
  if(typeof showCelebrationToast==='function')showCelebrationToast('This device now uses the replaced cloud copy. Its previous copy was saved.','☁️');
  return 'adopted';
}
function adoptPendingCloudCopy(){
  var pending=_epochAdoptionPending;if(!pending)return Promise.resolve(false);
  try{downloadLifeHubBackup('life-hub-before-cloud-switch')}catch(e){_showTrustNotice('The export could not start, so this device kept its data.','Try again',adoptPendingCloudCopy);return Promise.resolve(false)}
  _epochAdoptionExported=pending.epoch;_epochAdoptionPending=null;return _refreshFromCloud('read');
}
// Builds the exact domain documents the replacement will write and proves that
// a bootstrap composed from only those documents passes current validation.
function _cloudReplacePlan(){
  var fail={ok:false};var prepared=prepareLifeHubCandidate(_clone(STATE),{importMode:false,savingsGoalsMigrationSource:'local'});if(!prepared.ok)return fail;
  var state=prepared.state;if(!validateLifeHubState(state,{importMode:false,requireCore:true,strictCurrent:true}).ok)return fail;
  var keys=Object.keys(state).filter(function(domain){return !_retiredBooleanMarkerV1(domain)}),domains=keys.filter(function(domain){return _validDomainName(domain)&&_knownSplitDomain(domain,state[domain])});if(domains.length!==keys.length||!domains.length)return fail;
  var composed={},schemas={},stamp=new Date().toISOString();
  for(var i=0;i<domains.length;i++){
    var domain=domains[i],record={data:_clone(state[domain]),deleted:false,revision:1,schemaVersion:LIFEHUB_SCHEMA_VERSION,updatedAt:stamp,updatedBy:_clientId};
    try{if(_byteLength(record.data)>LIFEHUB_MAX_DOMAIN_BYTES)return fail;_validatedSplitDomainDocumentV1({id:domain,data:function(){return _clone(record)}},{rootShape:'absent'})}catch(e){return fail}
    composed[domain]=_clone(state[domain]);schemas[domain]=LIFEHUB_SCHEMA_VERSION;
  }
  var proof=prepareLifeHubCandidate(composed,{importMode:false,domainSchemas:schemas});if(!proof.ok)return fail;
  return {ok:true,state:state,domains:domains};
}
function _withCloudReplaceTimeout(promise){
  return new Promise(function(resolve,reject){var timer=setTimeout(function(){var error=new Error('Cloud replacement timed out');error.code='deadline-exceeded';reject(error)},LIFEHUB_CLOUD_REPLACE_TIMEOUT_MS);Promise.resolve(promise).then(function(value){clearTimeout(timer);resolve(value)},function(error){clearTimeout(timer);reject(error)})});
}
function _cloudReplaceFailure(code){
  var messages={
    busy:'Sync is busy. Wait a moment and try again. Nothing was changed.',
    'not-ready':'Life Hub is still starting. Try again in a moment. Nothing was changed.',
    'firebase-unavailable':'Cloud sync is unavailable right now. Nothing was changed.',
    unauthenticated:'Sign in before replacing the cloud copy. Nothing was changed.',
    offline:'Connect to the internet, then try again. Nothing was changed.',
    'local-storage':'This device could not save locally. Fix local storage first. Nothing was changed.',
    'local-validation':'This device\'s data did not pass a data check, so the cloud copy was not changed.',
    'backup-failed':'The backup download could not start, so the cloud copy was not changed.',
    'too-large':'There is too much data to replace in one step, so the cloud copy was not changed.',
    'permission-denied':'This account does not have permission to replace the cloud copy. Nothing was changed.',
    failed:'The cloud copy was not replaced. This device kept all of its data. You can try again.'
  };
  return {ok:false,code:code,message:messages[code]||messages.failed};
}
function replaceCloudWithThisDevice(){
  if(_cloudReplaceBusy||_syncWriting)return Promise.resolve(_cloudReplaceFailure('busy'));
  if(!_syncReady)return Promise.resolve(_cloudReplaceFailure('not-ready'));
  if(!_firebaseReady||!db||!syncDoc||typeof db.batch!=='function')return Promise.resolve(_cloudReplaceFailure('firebase-unavailable'));
  if(!_authUser)return Promise.resolve(_cloudReplaceFailure('unauthenticated'));
  if(typeof navigator!=='undefined'&&navigator.onLine===false)return Promise.resolve(_cloudReplaceFailure('offline'));
  if(_storageIssue)return Promise.resolve(_cloudReplaceFailure('local-storage'));
  var plan=_cloudReplacePlan();if(!plan.ok)return Promise.resolve(_cloudReplaceFailure('local-validation'));
  try{downloadLifeHubBackup('life-hub-before-cloud-replace')}catch(e){return Promise.resolve(_cloudReplaceFailure('backup-failed'))}
  _cloudReplaceBusy=true;_syncWriting=true;_cancelSyncRetry(false);if(typeof _syncTimeout!=='undefined'&&_syncTimeout){clearTimeout(_syncTimeout);_syncTimeout=null}setSyncStatus('saving');
  var epoch=_newSyncEpoch(),domainsRef=syncDoc.collection('domains'),revisions={},removed=[];
  // A server read lists every existing document id. Contents are not parsed or
  // validated: only a numeric revision is used so new revisions stay ahead.
  return _withCloudReplaceTimeout(domainsRef.get({source:'server'})).then(function(query){
    var existing=Object.create(null);query.forEach(function(doc){var revision=0;try{var raw=doc.data();if(raw&&Number.isSafeInteger(raw.revision)&&raw.revision>0)revision=raw.revision}catch(e){}existing[String(doc.id)]=revision});
    var stamp=firebase.firestore.FieldValue.serverTimestamp(),batch=db.batch();
    plan.domains.forEach(function(domain){var known=Number(_domainRevisions[domain]||0),next=Math.max(existing[domain]||0,Number.isSafeInteger(known)&&known>0?known:0)+1;revisions[domain]=next;batch.set(domainsRef.doc(domain),{data:_clone(plan.state[domain]),deleted:false,revision:next,schemaVersion:LIFEHUB_SCHEMA_VERSION,updatedAt:stamp,updatedBy:_clientId})});
    Object.keys(existing).forEach(function(id){if(!Object.prototype.hasOwnProperty.call(revisions,id)){removed.push(id);batch.delete(domainsRef.doc(id))}});
    if(plan.domains.length+removed.length+1>LIFEHUB_CLOUD_REPLACE_MAX_WRITES){var large=new Error('Cloud replacement exceeds one batch');large._lifeHubReplaceCode='too-large';throw large}
    // set() without merge replaces the whole root, so the legacy state blob and
    // every other legacy root field are removed in the same atomic commit.
    batch.set(syncDoc,{domainStorage:true,schemaVersion:LIFEHUB_SCHEMA_VERSION,syncEpoch:epoch,replacedAt:stamp,updatedAt:stamp,updatedBy:_clientId});
    return _withCloudReplaceTimeout(batch.commit());
  }).then(function(){
    var transaction=_captureSyncTransactionState(),localSaved=true;
    STATE=_clone(plan.state);_cloudData={};_domainExists={};plan.domains.forEach(function(domain){_cloudData[domain]=_clone(plan.state[domain]);_domainExists[domain]=true});_domainRevisions=_clone(revisions);_pendingDomains={};_syncConflicts={};_localSnapshots=_clone(STATE);
    _domainSnapshotLoaded=true;_bootstrapCloudReadFailed=false;_bootstrapDirtyDomains={};_pendingSplitRecovery=null;_pendingCrossTabRepair=null;_lastCloudUpdatedAt=new Date().toISOString();_rootMetadataDisposition='none';_epochAdoptionPending=null;_epochAdoptionExported=null;
    try{_commitSyncRecordsOrRestore(transaction)}catch(error){localSaved=false}
    if(localSaved)localSaved=_storeLocalSyncEpoch(epoch);
    _cloudIssue=null;_cancelSyncRetry(true);_cloudReplaceBusy=false;_syncWriting=false;_updateSyncPresentation();_rerenderCurrentPage();
    return {ok:true,localSaved:localSaved,epoch:epoch,written:plan.domains.slice(),removed:removed.slice(),message:localSaved?'The cloud copy now matches this device. Sync is back on.':'The cloud copy now matches this device. Reload Life Hub to finish setting up sync here.'};
  }).catch(function(error){
    _cloudReplaceBusy=false;_syncWriting=false;console.warn(_safeSyncLog(error,'write',{area:'Root metadata'}));_updateSyncPresentation();
    var code=error&&error._lifeHubReplaceCode?error._lifeHubReplaceCode:_cloudBehaviorCode(error);
    return _cloudReplaceFailure(code==='permission-denied'||code==='unauthenticated'||code==='too-large'?code:'failed');
  });
}
function openCloudReplace(){
  var modal=document.getElementById('modal'),content=document.getElementById('modal-content');if(!modal||!content)return false;content.textContent='';
  var title=document.createElement('h2');title.textContent='Replace cloud with this device';content.appendChild(title);
  var sub=document.createElement('div');sub.className='modal-sub';sub.textContent='The cloud copy will be overwritten with the data on this device. Anything that exists only in the cloud copy will be removed from sync.';content.appendChild(sub);
  var list=document.createElement('ul');list.className='cloud-replace-list';['A backup of this device downloads first.','Other devices switch to the new cloud copy the next time they open Life Hub, and keep a copy of their old data.','If anything goes wrong, this device keeps all of its data and you can try again.'].forEach(function(text){var item=document.createElement('li');item.textContent=text;list.appendChild(item)});content.appendChild(list);
  var field=document.createElement('div');field.className='field';var label=document.createElement('label');label.setAttribute('for','cloud-replace-confirm');label.textContent='Type REPLACE to confirm';field.appendChild(label);
  var input=document.createElement('input');input.id='cloud-replace-confirm';input.type='text';input.autocomplete='off';input.setAttribute('autocapitalize','characters');input.setAttribute('autocorrect','off');input.spellcheck=false;input.setAttribute('autofocus','');field.appendChild(input);content.appendChild(field);
  var status=document.createElement('p');status.className='sync-copy-status cloud-replace-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');content.appendChild(status);
  var actions=document.createElement('div');actions.className='modal-btns';
  var cancel=document.createElement('button');cancel.type='button';cancel.className='btn';cancel.textContent='Cancel';cancel.addEventListener('click',function(){closeModal()});actions.appendChild(cancel);
  var confirmButton=document.createElement('button');confirmButton.type='button';confirmButton.className='btn btn-accent';confirmButton.textContent='Replace cloud';confirmButton.disabled=true;actions.appendChild(confirmButton);content.appendChild(actions);
  input.addEventListener('input',function(){confirmButton.disabled=_cloudReplaceBusy||input.value.trim()!=='REPLACE'});
  confirmButton.addEventListener('click',function(){
    if(input.value.trim()!=='REPLACE'||_cloudReplaceBusy)return;confirmButton.disabled=true;cancel.disabled=true;input.disabled=true;status.textContent='Downloading a backup, then replacing the cloud copy…';
    replaceCloudWithThisDevice().then(function(result){
      status.textContent=result.message;cancel.disabled=false;
      if(result.ok){cancel.textContent='Close';confirmButton.style.display='none';if(typeof showCelebrationToast==='function')showCelebrationToast('Cloud copy replaced','☁️');if(typeof renderSettingsV75==='function')renderSettingsV75()}
      else{input.disabled=false;confirmButton.disabled=input.value.trim()!=='REPLACE'}
    });
  });
  if(typeof presentModal==='function')presentModal();else modal.style.display='flex';return true;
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
    downloadLifeHubBackup('life-hub-pre-import');captureUndoSnapshot('Imported backup');STATE=imported;if(!saveState({forceAll:true,undoLabel:'Imported backup'}))throw new Error('import-storage')
    if(typeof closeModal==='function')closeModal();_rerenderCurrentPage();if(typeof showCelebrationToast==='function')showCelebrationToast('Backup imported and queued for sync','📤');
  }catch(e){if(e&&e.safeIssue)_setCloudIssue(e,'import');alert('Import failed. Existing data was left unchanged.')}};reader.onerror=function(){alert('Import failed: the file could not be read.')};reader.readAsText(file);
}
