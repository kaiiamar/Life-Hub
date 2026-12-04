// Neutral shapes derived from release history. No production values are included.
export const HISTORY_COMMITS={v69:'02a31f3',v74:'dc427c9',v75:'7228439',v76:'096a0ab',v77:'9454d9f'};
export const SAVINGS_GOAL_HISTORY_COMMITS=Object.freeze({first:'eb6575ac',monthly:'14adf217',deposits:'363c9048',canonical:'096a0ab'});
export const SAVINGS_GOAL_HISTORY=Object.freeze({
  first:Object.freeze({id:'saving-history-one',name:'Neutral reserve',target:0.01,current:0,priority:'High',icon:'★',deadline:'2027-01-01',note:'Neutral note',color:'#34d399'}),
  monthly:Object.freeze({id:'saving-history-two',name:'Neutral purchase',target:999999.99,current:12.34,monthlyContribution:0,priority:'Medium',icon:'○',deadline:'',note:'',color:'#a0522d'})
});
export const SAVINGS_GOAL_SPLIT_SCHEMAS=Object.freeze([2,3,4,5,6,7,8]);
export const FINANCE_HISTORY_COMMITS=Object.freeze({first:'eb6575ac',planned:'f3cb858',snapshots:'14adf217',deposits:'363c9048',v75:'7228439',canonical:'096a0ab'});
export const FINANCE_COMPATIBILITY_TABLE=Object.freeze({
  income:Object.freeze(['unversioned-stable']),expenses:Object.freeze(['unversioned-stable']),accounts:Object.freeze(['unversioned-stable']),debts:Object.freeze(['unversioned-base','unversioned-starting','unversioned-monthly','canonical-v76']),debtPayments:Object.freeze(['unversioned-v69','version-2-v75','canonical-v76']),debtCharges:Object.freeze(['canonical-v76']),plannedPayments:Object.freeze(['unversioned-stable']),savingsGoals:Object.freeze(['unversioned-base','unversioned-monthly','canonical-v76']),savingsDeposits:Object.freeze(['unversioned-v74','version-2-v75','canonical-v76']),savingsWithdrawals:Object.freeze(['canonical-v76']),paydayCheckIns:Object.freeze(['v75-map']),netWorthSnapshots:Object.freeze(['unversioned-stable'])
});
const CURRENT_SPLIT_MARKERS=['__lifeHubV75','__lifeHubV76','__dailyBasicsV1','__winterArcHabitIntegrationV2','__mondayWeeksV1','__habitIntegrationsV1','__bodyCompositionPlanV4','__rehabHabitV1','__injuryReentryV1','__challenge75V1','__challenge75NameV1','__winterArcV1','__runHabitRetiredV1','__tasksMigrated','__plannerMigrated'];
export const RETIRED_BOOLEAN_MARKERS_V1=Object.freeze(['__trainingMigrated','__hmBlockSeeded','__hmBlockV2','__hmBlock5wkV3']);
export const HISTORICAL_DOMAIN_IDS_V1=Object.freeze(['gymTemplates','health','heightM','projects','roadmapAdded','roadmapDueDates','roadmapEdits','roadmapHidden','roadmapMoved','weeklyIntentionsLegacy','weeklyPlan','weightGoal']);
export const HISTORICAL_DOMAIN_ADAPTERS_V1=Object.freeze({
  gymTemplates:Object.freeze({firstSchema:2,valueClass:'retired-array',diagnosticClass:'historical-retired-array'}),health:Object.freeze({firstSchema:2,valueClass:'retired-map',diagnosticClass:'historical-retired-map'}),heightM:Object.freeze({firstSchema:2,valueClass:'profile-scalar',diagnosticClass:'historical-profile-scalar'}),projects:Object.freeze({firstSchema:2,valueClass:'retired-array',diagnosticClass:'historical-retired-array'}),roadmapAdded:Object.freeze({firstSchema:2,valueClass:'retired-array',diagnosticClass:'historical-retired-array'}),roadmapDueDates:Object.freeze({firstSchema:2,valueClass:'preservation-map',diagnosticClass:'historical-preservation-map'}),roadmapEdits:Object.freeze({firstSchema:2,valueClass:'preservation-map',diagnosticClass:'historical-preservation-map'}),roadmapHidden:Object.freeze({firstSchema:2,valueClass:'preservation-map',diagnosticClass:'historical-preservation-map'}),roadmapMoved:Object.freeze({firstSchema:2,valueClass:'preservation-map',diagnosticClass:'historical-preservation-map'}),weeklyIntentionsLegacy:Object.freeze({firstSchema:3,valueClass:'preservation-map',diagnosticClass:'historical-preservation-map'}),weeklyPlan:Object.freeze({firstSchema:2,valueClass:'retired-array',diagnosticClass:'historical-retired-array'}),weightGoal:Object.freeze({firstSchema:2,valueClass:'profile-scalar',diagnosticClass:'historical-profile-scalar'})
});
export const HISTORICAL_DOMAIN_VALUES_V1=Object.freeze({
  gymTemplates:Object.freeze([{id:'template-neutral',name:'Neutral strength',muscleGroups:['Upper'],exercises:[{name:'Neutral press',sets:3,targetReps:'8-10',unit:'kg'}]}]),
  health:Object.freeze({lastSync:'2026-11-26T12:00:00.000Z',steps:Object.freeze({'2026-11-26':8000})}),
  heightM:1.77,
  projects:Object.freeze([{id:'project-neutral',name:'Neutral project',status:'active',cat:'Personal',desc:'Neutral description',deadline:'2026-12-31',tasks:[{id:'task-neutral',text:'Neutral task',done:false}],color:'#6b9e7a'}]),
  roadmapAdded:Object.freeze([{id:'rma_neutral',mid:'dec26',si:0,text:'Neutral roadmap item',note:'Neutral note',dueDate:'2026-12-15'}]),
  roadmapDueDates:Object.freeze({dec26_0_0:'2026-12-15'}),
  roadmapEdits:Object.freeze({dec26_0_0:Object.freeze({text:'Neutral roadmap edit',note:'Neutral note'})}),
  roadmapHidden:Object.freeze({dec26_0_0:true}),
  roadmapMoved:Object.freeze({dec26_0_0:'jan27'}),
  weeklyIntentionsLegacy:Object.freeze({'2026-11-22':Object.freeze({weekKey:'2026-11-22',text:'Neutral intention'}),'weekOverrides:2026-11-22':Object.freeze({easy:1,quality:4,long:6})}),
  weeklyPlan:Object.freeze([{day:'Mon',type:'Upper',title:'Neutral training',sub:'Neutral session'}]),
  weightGoal:80
});
export function historicalDomainRecord(id,schemaVersion,options={}){const deleted=options.deleted===true,revision=options.revision===undefined?1:options.revision;return {id:id,value:{data:deleted?null:clone(HISTORICAL_DOMAIN_VALUES_V1[id]),deleted:deleted,revision:revision,schemaVersion:schemaVersion===undefined?HISTORICAL_DOMAIN_ADAPTERS_V1[id].firstSchema:schemaVersion,updatedAt:'2026-11-26T12:00:00.000Z',updatedBy:'synthetic-client'}}}
export function historicalDomainRecords(options={}){return HISTORICAL_DOMAIN_IDS_V1.map(function(id){return historicalDomainRecord(id,options.schemaVersion,{deleted:options.deleted===true,revision:options.revision})})}
export function retiredBooleanMarkerRecord(id,schemaVersion){return {id:id,value:{data:true,deleted:false,revision:1,schemaVersion:schemaVersion===undefined?(id==='__hmBlock5wkV3'?3:2):schemaVersion,updatedAt:'2026-11-26T12:00:00.000Z',updatedBy:'synthetic-client'}}}
export function retiredBooleanMarkerRecords(schemaVersion){return RETIRED_BOOLEAN_MARKERS_V1.map(function(id){return retiredBooleanMarkerRecord(id,schemaVersion)})}

function clone(value){return JSON.parse(JSON.stringify(value))}
export function historicalSavingsGoals(count=8,generation='mixed'){return Array.from({length:count},function(_,index){const source=generation==='first'?SAVINGS_GOAL_HISTORY.first:generation==='monthly'?SAVINGS_GOAL_HISTORY.monthly:index%2===0?SAVINGS_GOAL_HISTORY.first:SAVINGS_GOAL_HISTORY.monthly,row=clone(source);row.id='saving-history-'+String(index+1);row.name='Neutral goal '+String(index+1);if(index===2){row.target=1234.56;row.current=78.9}if(index===3&&Object.prototype.hasOwnProperty.call(row,'monthlyContribution'))row.monthlyContribution=25.5;return row})}
export function mixedSavingsSplitFixture(schemaVersion=8,count=8,generation='first'){const value=authoritativeSplitFixture(),record=value.records.find(function(item){return item.id==='savingsGoals'});record.value.data=historicalSavingsGoals(count,generation);record.value.schemaVersion=schemaVersion;value.records.find(function(item){return item.id==='savingsDeposits'}).value.data=[];value.root.state=jsonStringRootFixture('known-adapter-invalid');return value}
export function mixedFinanceSplitFixture(schemaVersion=8,paymentCount=12){
  const value=authoritativeSplitFixture(),find=function(domain){return value.records.find(function(item){return item.id===domain}).value};
  find('debts').data=[{id:'debt-finance-one',name:'Neutral card',balance:87.65,balancePence:8765,startingBalance:100,startingBalancePence:10000,monthlyTarget:12.34,monthlyTargetPence:1234,priority:'High',color:'#fb7185',due:'2027-01-15',note:'Neutral debt note'}];
  find('debtPayments').data=Array.from({length:paymentCount},function(_,index){return {id:'payment-finance-'+String(index+1),debtId:'debt-finance-one',date:'2026-11-'+String(index+1).padStart(2,'0'),amount:1,note:'Neutral payment '+String(index+1)}});
  find('savingsGoals').data=[{id:'saving-finance-one',name:'Neutral reserve',target:1000,targetPence:100000,current:250,currentPence:25000,monthlyContribution:25,monthlyContributionPence:2500,priority:'Medium',icon:'★',deadline:'2027-06-01',note:'Neutral savings note',color:'#34d399'}];
  find('savingsDeposits').data=[{id:'deposit-finance-one',goalId:'saving-finance-one',amount:12.34,date:'2026-11-20'}];
  ['debts','debtPayments','savingsGoals','savingsDeposits'].forEach(function(domain){find(domain).schemaVersion=schemaVersion});
  find('plannedPayments').data=[{id:'planned-finance-one',debtId:'debt-finance-one',amount:10,date:'2026-12-15',note:'Neutral plan',month:'2026-12',paid:false}];
  find('netWorthSnapshots').data=[{date:'2026-11-01',value:1234.56}];
  find('paydayCheckIns').data={'2026-11-27':{date:'2026-11-27',completedAt:'2026-11-27T12:00:00.000Z'}};
  value.root.state=jsonStringRootFixture('known-adapter-invalid');return value;
}
function base(){return {
  goals:[{id:'legacy-goal',name:'Neutral goal',cat:'Personal',progress:10}],habits:[],workouts:[{id:'workout-one',date:'2026-10-20',type:'Walking',name:'Neutral walk'}],prs:{},income:[],expenses:[],accounts:[],
  debts:[{id:'debt-one',name:'Neutral card',balance:0,startingBalance:0,monthlyTarget:0,priority:'High',color:'#fb7185',note:'',due:''}],savingsGoals:[{id:'saving-one',name:'Neutral fund',target:100,current:0,monthlyContribution:0,priority:'Medium',icon:'★',deadline:'',note:'',color:'#34d399'}],
  metrics:{weight:[],bodyFat:[],steps:[],run:[],moneySaved:[],projectsDone:[]},weeklyPlans:{},reviews:{monthly:{'2026-10':{note:'Legacy review'}},quarterly:{}},dailyPriorities:{},trainingEvents:[],trainingPlan:null,
  trainingSessions:{},dailyCheckIns:{'2026-10-20':{date:'2026-10-20',hipPain:1,sleepHours:8,proteinG:80,calories:1800}},reading:{sessions:{'read-one':{id:'read-one',date:'2026-10-20',status:'completed',elapsedSec:60}},activeSessionId:null},
  cycle:{settings:{defaultLengthDays:30},observedStarts:[],estimates:[]},weeklyCheckIns:{},challenges:{},journal:{},mood:{},dailyHighlights:{},skincare:{},tasks:[],relationships:[],gratitude:[],wishlist:[],watchlist:[],roadmapChecklist:{},
  debtPayments:[],plannedPayments:[],netWorthSnapshots:[],reminders:[],water:{},waterSettings:{glassMl:250},commitments:[],weeklyIntentions:{},weeklyIntention:null,sweep:{},companion:{acks:{},badge:{},push:{}},routine:{version:1,stays:{},sundayPlans:{}},study:{course:{label:'',sectionsTotal:0,sectionsDone:0},practiceScores:[],sessions:{}}
}}
function addV75(state){state.savingsDeposits=[{id:'deposit-one',version:2,goalId:'saving-one',amount:1,date:'2026-11-20',note:''}];state.debtPayments=[{id:'payment-one',version:2,debtId:'debt-one',amount:1,date:'2026-11-20',note:''}];state.paydayCheckIns={};state.__lifeHubV75=true;return state}
function addV76(state){state.debtCharges=[];state.savingsWithdrawals=[];state.debts[0].balancePence=0;state.debts[0].startingBalancePence=0;state.debts[0].monthlyTargetPence=0;state.savingsGoals[0].targetPence=10000;state.savingsGoals[0].currentPence=0;state.savingsGoals[0].monthlyContributionPence=0;(state.debtPayments||[]).forEach(function(row){row.amountPence=100;row.type='payment';row.note=''});(state.savingsDeposits||[]).forEach(function(row){row.amountPence=100;row.type='deposit';row.note=''});state.__lifeHubV76=true;return state}
export function historyFixture(version){let state=base();if(version==='v74')state.__dailyBasicsV1=false;if(version==='v75'||version==='v76'||version==='v77')state=addV75(state);if(version==='v76'||version==='v77')state=addV76(state);if(version==='v77'){state.habits=[{id:'steps-towards-10k-v1',name:'8,000 steps',freq:'daily',badge:'fit',icon:'',note:'',anchor:'anytime',startDate:'2026-11-02',lifecycle:{version:1,inactivePeriods:[]},integrationKeys:['lifehub.steps.8000'],managedBy:'lifehub',managedHabitKey:'daily-basics.steps',managedHabitVersion:1,provenanceVersion:1,logProvenance:{},logs:{}}];state.__dailyBasicsV1=true}return clone(state)}
export function currentDefaults(){const state=historyFixture('v77');state.goals=[];state.workouts=[];state.debts=[];state.savingsGoals=[];state.debtPayments=[];state.debtCharges=[];state.savingsDeposits=[];state.savingsWithdrawals=[];state.reviews={monthly:{},quarterly:{}};state.dailyCheckIns={};state.reading={sessions:{},activeSessionId:null};state.__tasksMigrated=true;state.__plannerMigrated=true;return state}
export function monolithicFixture(version){return {state:JSON.stringify(historyFixture(version)),schemaVersion:version==='v77'?8:7}}
export function splitFixture(version){const state=historyFixture(version);return Object.keys(state).map(function(id){return {id:id,value:{data:clone(state[id]),deleted:false,revision:1,schemaVersion:8,updatedAt:'2026-11-26T12:00:00.000Z',updatedBy:'synthetic-client'}}})}
export function rootPayloadFixtures(){
  const state=historyFixture('v77'),exportedAt='2026-11-26T12:00:00.000Z',metadata={schemaVersion:8,savedAt:exportedAt,clientId:'synthetic-client',domainRevisions:{},domainExists:{}},queue={},conflicts={};
  return {
    plain:clone(state),
    string:JSON.stringify(state),
    backupV1:{version:1,exportedAt:exportedAt,state:clone(state)},
    backupV2:{version:2,schemaVersion:8,exportedAt:exportedAt,state:clone(state),domainRevisions:{}},
    journalV78:{version:1,generation:1,state:clone(state),metadata:clone(metadata),queue:queue,conflicts:conflicts,snapshots:{local:clone(state),cloud:{},domainSnapshotLoaded:true,bootstrapCloudReadFailed:false,bootstrapDirtyDomains:{},lastCloudUpdatedAt:null}},
    journalV79:{version:2,generation:1,commitId:'synthetic-commit-1234',state:clone(state),metadata:clone(metadata),queue:queue,conflicts:conflicts,recovery:{domainSnapshotLoaded:true,bootstrapCloudReadFailed:false,bootstrapDirtyDomains:{},lastCloudUpdatedAt:null}}
  }
}
export function jsonStringRootFixture(kind){
  if(kind==='known-adapter-invalid'){const state=historyFixture('v77');state.habits=[{id:'invalid-known-state'}];return JSON.stringify(state)}
  return JSON.stringify({version:3,data:{synthetic:'never-consume'},state:{synthetic:'never-consume'}})
}
export function rootShapeDiagnosticFixtures(){
  const payloads=rootPayloadFixtures();return [
    {name:'not-applicable',diagnosticOnly:true,expected:'not-applicable'},
    {name:'absent',root:{},expected:'absent'},
    {name:'null',root:{state:null},expected:'null'},
    {name:'plain object state',root:{state:clone(payloads.plain)},expected:'plain-object-state'},
    {name:'JSON string state',root:{state:payloads.string},expected:'json-string-state'},
    {name:'backup envelope',root:{state:clone(payloads.backupV1)},expected:'backup-envelope'},
    {name:'journal envelope',root:{state:clone(payloads.journalV79)},expected:'journal-envelope'},
    {name:'nested state wrapper',root:{state:{version:3,state:{privateFixture:'never-emit'}}},expected:'nested-state-wrapper'},
    {name:'array',root:{state:[]},expected:'array'},
    {name:'scalar string',root:{state:'private-fixture-string'},expected:'scalar-string'},
    {name:'scalar number',root:{state:42},expected:'scalar-number'},
    {name:'scalar boolean',root:{state:true},expected:'scalar-boolean'},
    {name:'scalar other',root:{state:undefined},expected:'scalar-other'},
    {name:'Firestore map wrapper',root:{state:{mapValue:{fields:{privateFixture:{stringValue:'never-emit'}}}}},expected:'firestore-map-wrapper-known'},
    {name:'unsupported object',root:{state:new Date('2026-11-26T12:00:00.000Z')},expected:'unsupported-object'}
  ]
}
export function splitProofFixtureCases(){return [
  {expected:'split-metadata-missing',mutate:function(value){delete value.root.domainStorage}},
  {expected:'split-protocol-version-unsupported',mutate:function(value){value.root.schemaVersion=7}},
  {expected:'split-generation-incoherent',domain:'goals',mutate:function(value){value.records.push(clone(value.records[0]))}},
  {expected:'core-domain-missing',domain:'goals',mutate:function(value){value.records=value.records.filter(function(record){return record.id!=='goals'})}},
  {expected:'revision-metadata-missing',domain:'goals',mutate:function(value){delete value.records.find(function(record){return record.id==='goals'}).value.revision}},
  {expected:'existence-metadata-mismatch',domain:'goals',setup:'exists-false'},
  {expected:'domain-envelope-invalid',domain:'goals',mutate:function(value){value.records.find(function(record){return record.id==='goals'}).value.schemaVersion=9}},
  {expected:'domain-value-invalid',domain:'habits',mutate:function(value){value.records.find(function(record){return record.id==='habits'}).value.data=[{privateFixture:'never-emit'}]}},
  {expected:'composed-state-invalid',domain:'debtPayments',stage:'current-validation',fieldTemplate:'state.debtPayments.{index}.debtId',ruleCode:'invalid-reference',errorCount:2,mutate:function(value){value.records.find(function(record){return record.id==='debtPayments'}).value.data=[{id:'payment-synthetic',version:2,type:'payment',debtId:'missing-synthetic',amount:1,amountPence:100,date:'2026-11-20',note:''}]}},
  {expected:'local-durable-save-failed',setup:'durable-save-failure'},
  {expected:'authority-proof-passed'}
]}
export function authoritativeSplitFixture(){const records=splitFixture('v77'),present=new Set(records.map(function(record){return record.id}));CURRENT_SPLIT_MARKERS.forEach(function(id){if(!present.has(id))records.push({id:id,value:{data:true,deleted:false,revision:1,schemaVersion:8,updatedAt:'2026-11-26T12:00:00.000Z',updatedBy:'synthetic-client'}})});return {root:{domainStorage:true,schemaVersion:8,updatedAt:'2026-11-26T12:00:00.000Z',updatedBy:'synthetic-client'},records:records}}
export function storageEvidenceFixture(){const state=historyFixture('v77');state.goals=[{id:'goal-neutral',version:2,type:'annual',title:'Neutral goal',year:2026,status:'On track',success:'Complete',primary:true}];state.reminders=[{id:'reminder-neutral',label:'Neutral reminder',emoji:'',message:'Neutral reminder',enabled:true,schedule:{type:'daily',time:'09:00'}}];for(let i=0;i<120;i++){const date=new Date(Date.UTC(2026,10,2+i)).toISOString().slice(0,10);state.journal[date]={text:'Neutral journal entry '+String(i+1)};state.water[date]=6+(i%4);state.dailyCheckIns[date]={date:date,hipPain:i%5,sleepHours:8};if(date>='2026-11-23'&&i%7===0)state.dailyCheckIns[date].plannedWorkoutCompleted=true;state.gratitude.push({id:'gratitude-'+String(i+1),date:date,gratitude:'Neutral gratitude entry '+String(i+1)})}return clone(state)}
export function completeStorageEvidenceFixture(window){const state=storageEvidenceFixture();window.STATE=state;const r1=window.buildTrainingSession('2026-11-03');if(r1)state.trainingSessions[r1.id]=clone(r1);const FixedDate=window.Date,fixtureNow=new FixedDate('2026-11-16T12:00:00');window.Date=class extends FixedDate{constructor(...args){super(...(args.length?args:[fixtureNow.getTime()]))}static now(){return fixtureNow.getTime()}};try{const r2=window.buildTrainingSession('2026-11-16');if(r2)state.trainingSessions[r2.id]=clone(r2)}finally{window.Date=FixedDate}return clone(state)}
export function storageEvidenceSyncBookkeeping(state,clientId){const queuedBase=[{id:'goal-neutral',version:2,type:'annual',title:'Neutral goal before local edit',year:2026,status:'On track',success:'Complete',primary:true}],remoteReminders=[{id:'reminder-neutral',label:'Neutral reminder before local edit',emoji:'',message:'Neutral reminder',enabled:true,schedule:{type:'daily',time:'09:00'}}],queuedAt='2026-11-24T12:00:00.000Z';return {revisions:{goals:4,reminders:3},exists:{goals:true,reminders:true},queue:{goals:{domain:'goals',data:clone(state.goals),deleted:false,baseRevision:4,baseKnown:true,baseData:queuedBase,baseDeleted:false,queuedAt:queuedAt,clientId:clientId}},conflicts:{reminders:{domain:'reminders',localData:clone(state.reminders),localDeleted:false,localQueuedAt:queuedAt,baseRevision:2,cloudData:remoteReminders,cloudDeleted:false,remoteData:remoteReminders,remoteDeleted:false,cloudRevision:3,cloudUpdatedAt:queuedAt,mergeReason:null,conflictCount:1}},cloud:{goals:queuedBase,reminders:remoteReminders}}}
