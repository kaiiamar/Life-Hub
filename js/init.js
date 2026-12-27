// SIDEBAR QUOTE & INIT
var quotes=['Be intentional \u{1F928}','God\'s timing is perfect \u2728','Make happiness the priority \u{1F973}','Character energy only \u{1F451}','You are so much stronger than you think \u{1F4AA}','Debt free era loading\u2026 \u{1F4B8}','Future you says thanks \u{1F929}','She believed she could, so she did \u{1F4AA}\u{1F3FE}'];
var qEl=document.getElementById('sidebar-quote');if(qEl)qEl.textContent=quotes[Math.floor(Math.random()*quotes.length)];

// Auto night mode — applied immediately on load (respects user pref)
(function(){
  var pref=null;
  try{pref=localStorage.getItem('lh_theme')}catch(e){}
  if(pref==='dark')document.body.classList.add('night-mode');
  else if(pref==='light')document.body.classList.remove('night-mode');
  else{
    var h=new Date().getHours();
    if(h>=21||h<5)document.body.classList.add('night-mode');
  }
})();

function _lifeHubPageActive(page){var el=document.getElementById('page-'+page);return !!(el&&el.classList.contains('active'))}
document.addEventListener('lifehub:change',function(event){
  var detail=event.detail||{};if(detail.rendered||detail.source==='sync')return;
  var domains=detail.domains||[],habitsChanged=domains.indexOf('habits')!==-1;
  var trainingSessionsChanged=domains.indexOf('trainingSessions')!==-1;
  var movementChanged=domains.indexOf('workouts')!==-1||domains.indexOf('metrics')!==-1||trainingSessionsChanged||domains.indexOf('weeklyCheckIns')!==-1||domains.indexOf('movementOverrides')!==-1;
  var basicsChanged=habitsChanged||domains.indexOf('water')!==-1||domains.indexOf('waterSettings')!==-1||domains.indexOf('dailyCheckIns')!==-1||trainingSessionsChanged||domains.indexOf('movementOverrides')!==-1;
  if((habitsChanged||basicsChanged||domains.indexOf('metrics')!==-1)&&_lifeHubPageActive('tracker')&&typeof renderTracker==='function')renderTracker();
  if(habitsChanged&&_lifeHubPageActive('habits')&&typeof renderHabits==='function')renderHabits();
  if(_lifeHubPageActive('planner')&&typeof refreshPlannerCards==='function'){
    var cards=[];if(basicsChanged)cards.push('basics');if(habitsChanged)cards=cards.concat(['habits','welcome','sweep','short']);if(trainingSessionsChanged)cards.push('training');if(domains.indexOf('water')!==-1)cards=cards.concat(['waterweight','welcome','sweep','short']);if(domains.indexOf('workouts')!==-1||domains.indexOf('metrics')!==-1||domains.indexOf('weeklyCheckIns')!==-1)cards.push('training');
    if(cards.length)refreshPlannerCards(cards.filter(function(key,index){return cards.indexOf(key)===index}));
  }
  if((habitsChanged||movementChanged||basicsChanged)&&typeof refreshDashboardIfActive==='function')refreshDashboardIfActive();
  if(habitsChanged&&_lifeHubPageActive('skincare')&&typeof renderSkincareToday==='function')renderSkincareToday();
  if(movementChanged&&_lifeHubPageActive('workout')&&typeof renderWorkout==='function')renderWorkout();
});

// ---- MONDAY WEEK KEY REMAP (body of the __mondayWeeksV1 migration) --------
// weekKey() is Monday-anchored (Design Decision 2), so every weekly key an older
// client wrote points at the Sunday that started its week. A Sunday week S…S+6
// overlaps the Monday week S+1…S+7 in six of its seven days and the previous
// Monday week in one, so majority overlap gives S → S+1 — mondayKeyForWeekKey()
// in js/navigation.js.
//
// Called once from the loadFromCloud callback below, after the migrateKeys
// backfill and before the first render; a named function rather than an inline
// block so Property 15 can drive it directly instead of only as a side effect of
// load. Returns true when it changed something.
//
// Every key is checked with isMondayKey() and skipped when it already is one, so
// a second run is a no-op whatever the __mondayWeeksV1 flag says. A key that is
// not a valid date key is left exactly where it is.
//
// STATE.weeklyPlans is deliberately not remapped: it is pre-migration legacy read
// only by __tasksMigrated, which has already run (Data Models → "Migrations").
function migrateMondayWeekKeys(state){
  if(!state||typeof state!=='object')return false;
  if(typeof isMondayKey!=='function'||typeof mondayKeyForWeekKey!=='function')return false;
  var changed=false;
  function remappable(key){return typeof key==='string'&&(typeof _validDateKey==='function'?_validDateKey(key):/^\d{4}-\d{2}-\d{2}$/.test(key))}
  function isPlainMap(value){return !!value&&typeof value==='object'&&!Array.isArray(value)}
  // The losing record of a collision, parked verbatim where no UI reads it. Never
  // overwrites an entry already there — a taken slot gets a #n suffix — so this
  // store only ever accumulates.
  function legacyPut(label,key,record){
    if(!isPlainMap(state.weeklyIntentionsLegacy))state.weeklyIntentionsLegacy={};
    var base=label?label+':'+key:key,slot=base,n=2;
    while(Object.prototype.hasOwnProperty.call(state.weeklyIntentionsLegacy,slot)){slot=base+'#'+n;n++}
    state.weeklyIntentionsLegacy[slot]=record;
  }
  // Rebuild `map` with Sunday keys moved onto their Monday keys. A target that is
  // already occupied keeps its own value; the source record goes to the legacy
  // store rather than being dropped.
  function remapMap(map,label,stampWeekKey){
    var keys=Object.keys(map),moving=keys.filter(function(k){return remappable(k)&&!isMondayKey(k)});
    if(!moving.length)return map;
    var next={};
    keys.forEach(function(k){if(moving.indexOf(k)===-1)next[k]=map[k]});
    moving.sort().forEach(function(k){
      var target=mondayKeyForWeekKey(k),record=map[k];
      if(Object.prototype.hasOwnProperty.call(next,target)){legacyPut(label,k,record);return}
      if(stampWeekKey&&isPlainMap(record)&&typeof record.weekKey==='string')record.weekKey=target;
      next[target]=record;
    });
    changed=true;
    return next;
  }
  if(isPlainMap(state.weeklyIntentions))state.weeklyIntentions=remapMap(state.weeklyIntentions,'',true);
  var intention=state.weeklyIntention;
  if(isPlainMap(intention)&&remappable(intention.weekKey)&&!isMondayKey(intention.weekKey)){
    intention.weekKey=mondayKeyForWeekKey(intention.weekKey);changed=true;
  }
  (Array.isArray(state.tasks)?state.tasks:[]).forEach(function(t){
    if(!t||typeof t!=='object')return;
    if(!remappable(t.weekPriority)||isMondayKey(t.weekPriority))return;
    t.weekPriority=mondayKeyForWeekKey(t.weekPriority);changed=true;
  });
  var raceBlock=state.trainingPlan&&state.trainingPlan.raceBlock;
  if(isPlainMap(raceBlock)&&isPlainMap(raceBlock.weekOverrides))raceBlock.weekOverrides=remapMap(raceBlock.weekOverrides,'weekOverrides',false);
  return changed;
}

if(typeof _restorePersistenceMetadata==='function')_restorePersistenceMetadata();
if(_firebaseReady)setSyncStatus('saving');
loadFromCloud(function(){
  // Shared candidate preparation has already backfilled, migrated, strictly
  // validated, and durably stored the complete state before rendering.

  // ---- MONDAY WEEK KEYS (one-shot) ----------------------------------------
  // Move Sunday-keyed weekly data onto Monday keys. Snapshot first and restore it
  // if the save is refused, so a rejected write leaves neither the remap nor the
  // flag behind (__habitIntegrationsV1 pattern). The remap is self-checking
  // through isMondayKey, so a restored-and-retried run is safe.
  if(!STATE.__mondayWeeksV1){
    migrateMondayWeekKeys(STATE);
    STATE.__mondayWeeksV1=true;
    saveState({suppressUndo:true});
  }

  // ---- HABIT INTEGRATIONS + RUN STORAGE MIGRATION (one-shot) ------------
  // Keep legacy boolean completions as manual provenance, infer a stable link
  // only when exactly one habit matches, and canonicalize metrics.run without
  // discarding duplicate-free history from the former metrics.runs key.
  if(!STATE.__habitIntegrationsV1){
    var integrationSnapshot=typeof _clone==='function'?_clone(STATE):JSON.parse(JSON.stringify(STATE));
    var integrationChanged=false;if(!STATE.metrics)STATE.metrics={};
    var sourceRuns=(Array.isArray(STATE.metrics.run)?STATE.metrics.run:[]).concat(Array.isArray(STATE.metrics.runs)?STATE.metrics.runs:[]);
    var legacyRuns=Array.isArray(STATE.metrics.runs)?STATE.metrics.runs:[];var runSeen={},canonicalRuns=[];
    sourceRuns.forEach(function(run){
      if(!run||typeof run!=='object')return;
      var signature=['run',run.id||'',run.date||'',run.distance,run.time||'',run.note||''].join('|');
      if(runSeen[signature])return;runSeen[signature]=true;canonicalRuns.push(run);
    });
    var canonicalRunIds={};canonicalRuns.forEach(function(run){
      if(typeof run.id!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(run.id)||canonicalRunIds[run.id]){run.id=g();integrationChanged=true}
      canonicalRunIds[run.id]=true;
    });
    if(!Array.isArray(STATE.metrics.run)||!_same(STATE.metrics.run,canonicalRuns)){STATE.metrics.run=canonicalRuns;integrationChanged=true}
    if(Object.prototype.hasOwnProperty.call(STATE.metrics,'runs')){delete STATE.metrics.runs;integrationChanged=true}
    if(typeof normalizeLifeHubHabits==='function'&&normalizeLifeHubHabits(STATE))integrationChanged=true;
    var rules=[
      {key:'lifehub.skincare.am',match:function(name){return /\bskincare\b.*\bam\b|\bmorning\s+skincare\b/i.test(name)}},
      {key:'lifehub.skincare.pm',match:function(name){return /\bskincare\b.*\bpm\b|\bevening\s+skincare\b/i.test(name)}},
      {key:'lifehub.workout.hyrox',match:function(name){return /\bhyrox\b/i.test(name)}},
      {key:'lifehub.workout.any',match:function(name){return /\b(gym|workout|strength)\b/i.test(name)&&!/\bhyrox\b/i.test(name)}},
      {key:'lifehub.run.any',match:function(name){return /\brun(?:ning)?\b/i.test(name)}}
    ];
    rules.forEach(function(rule){
      var already=(STATE.habits||[]).some(function(h){return Array.isArray(h.integrationKeys)&&h.integrationKeys.indexOf(rule.key)!==-1});if(already)return;
      var matches=(STATE.habits||[]).filter(function(h){return rule.match(h.name||'')});
      if(matches.length===1){ensureHabitProvenance(matches[0]);matches[0].integrationKeys.push(rule.key);integrationChanged=true}
    });
    var workoutIds={};(STATE.workouts||[]).forEach(function(workout){
      if(typeof workout.id!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(workout.id)||workoutIds[workout.id]){workout.id=g();integrationChanged=true}
      workoutIds[workout.id]=true;
      if((workout.type||'')==='Rest'||typeof _validDateKey==='function'&&!_validDateKey(workout.date))return;
      if(applyHabitSource('lifehub.workout.any',workout.date,'workout',workout.id).length)integrationChanged=true;
      var isHyrox=String(workout.type||workout.name||'').toLowerCase()==='hyrox'||(workout.muscleGroups||[]).some(function(group){return String(group).toLowerCase()==='hyrox'});
      if(isHyrox&&applyHabitSource('lifehub.workout.hyrox',workout.date,'workout',workout.id).length)integrationChanged=true;
    });
    canonicalRuns.forEach(function(run){if((typeof _validDateKey!=='function'||_validDateKey(run.date))&&applyHabitSource('lifehub.run.any',run.date,'run',run.id).length)integrationChanged=true});
    STATE.__habitIntegrationsV1=true;integrationChanged=true;
    if(integrationChanged&&!saveState({suppressUndo:true}))STATE=integrationSnapshot;
  }
  (STATE.debts||[]).forEach(function(d){if(!d.startingBalance){var dPaid=(STATE.debtPayments||[]).filter(function(p){return p.debtId===d.id}).reduce(function(s,p){return s+Number(p.amount)},0);d.startingBalance=Number(d.balance)+dPaid}});
  // Normalize legacy habit cadence and remove old false tombstones. Preserve
  // every true completion and derive missing start dates from those logs.
  var habitDataChanged=false;
  if(typeof normalizeLifeHubHabits==='function'&&normalizeLifeHubHabits(STATE))habitDataChanged=true;
  (STATE.habits||[]).forEach(function(h){
    if(h.freq==='bi-monthly'){h.freq='fortnightly';habitDataChanged=true}
    if(!h.logs||typeof h.logs!=='object'){h.logs={};habitDataChanged=true}
    Object.keys(h.logs).forEach(function(key){if(h.logs[key]===false){delete h.logs[key];habitDataChanged=true}});
    if(!h.startDate){
      var logKeys=Object.keys(h.logs).filter(function(key){return !!h.logs[key]}).sort();
      h.startDate=logKeys.length?logKeys[0]:localDateKey(new Date());
      habitDataChanged=true;
    }
    if(!h.anchor){
      if(typeof autoSuggestAnchor==='function')h.anchor=autoSuggestAnchor(h.name);
      else h.anchor='anytime';
      habitDataChanged=true;
    }
  });
  if(habitDataChanged)saveState({suppressUndo:true});

  // ---- BODY COMPOSITION PLAN V4 (one-shot) -------------------------------
  // Replace only the prescriptive plan and the untouched seeded race event.
  // Completed workouts, runs, weigh-ins and other metrics live in separate
  // domains and are deliberately left unchanged.
  if(!STATE.__bodyCompositionPlanV4){
    STATE.trainingPlan={
      template:JSON.parse(JSON.stringify(TRAINING_TEMPLATE)),
      program:JSON.parse(JSON.stringify(BODY_COMPOSITION_PROGRAM)),
      checks:(STATE.trainingPlan&&STATE.trainingPlan.checks)||{},
      planVersion:LIFEHUB_PLAN_VERSION
    };
    STATE.trainingEvents=(STATE.trainingEvents||[]).filter(function(e){
      return !(e&&e.name==='Half Marathon'&&e.date==='2026-09-20'&&e.note==='21.1km race day');
    });
    STATE.__bodyCompositionPlanV4=true;
    saveState({suppressUndo:true});
  }

  // ---- DAILY REHAB HABIT (one-shot) ---------------------------------------
  // Seed the physio's daily 5-minute rehab block as a tickable daily habit. It
  // carries its exercise list in `details` (a field the validator permits and
  // the habit sync-merge preserves) so the habit card can expand to show what it
  // entails. Guarded by a flag AND an id check so it seeds exactly once and
  // never duplicates a habit the user may already have. saveState owns
  // rollback and concurrent-winner adoption, matching the other one-shot migrations above.
  if(!STATE.__rehabHabitV1){
    if(!Array.isArray(STATE.habits))STATE.habits=[];
    if(!STATE.habits.some(function(h){return h&&h.id==='rehab-daily-5min'})){
      STATE.habits.push({
        id:'rehab-daily-5min',
        name:'Daily 5-min rehab',
        freq:'daily',badge:'fit',icon:'🦵',
        note:'Five minutes daily beats a perfect session you skip. Do it while the kettle boils.',
        anchor:'anytime',integrationKeys:[],provenanceVersion:1,
        logProvenance:{},logs:{},startDate:localDateKey(new Date()),
        lifecycle:{version:1,inactivePeriods:[]},
        detailsTitle:'The daily 5-minute block',
        details:[
          {name:'Heel raises, ball squeezed between heels',spec:'2 × 15 slow'},
          {name:'Banded inversion (foot turns inward)',spec:'2 × 15 each side'},
          {name:'Calf stretch (straight knee + bent knee)',spec:'30s each'},
          {name:'Hamstring stretch',spec:'30s each'}
        ]
      });
    }
    STATE.__rehabHabitV1=true;
    saveState({suppressUndo:true});
  }

  // ---- INJURY RE-ENTRY PLAN + HABITS (one-shot) --------------------------
  // Apply the current NHS hip programme after cloud data has loaded. The old
  // rehab rhythm is archived when it has history (rather than reinterpreting
  // its cadence), while workouts, runs, metrics and all habit completions remain
  // untouched. The challenge entry is only a date marker until rules are known.
  if(!STATE.__injuryReentryV1){
    var _reentryToday=localDateKey(new Date());
    if(!Array.isArray(STATE.habits))STATE.habits=[];
    if(!Array.isArray(STATE.trainingEvents))STATE.trainingEvents=[];

    STATE.trainingPlan={
      template:JSON.parse(JSON.stringify(TRAINING_TEMPLATE)),
      program:JSON.parse(JSON.stringify(BODY_COMPOSITION_PROGRAM)),
      checks:(STATE.trainingPlan&&STATE.trainingPlan.checks)||{},
      effectiveDate:_reentryToday,
      effectiveWeek:weekKey(new Date()),
      planVersion:LIFEHUB_PLAN_VERSION
    };

    var _oldRehab=STATE.habits.find(function(h){return h&&h.id==='rehab-daily-5min'});
    if(_oldRehab){
      if(typeof habitHasHistory==='function'&&habitHasHistory(_oldRehab)){
        if(typeof ensureHabitLifecycle==='function')ensureHabitLifecycle(_oldRehab);
        if(typeof habitLifecycleStatus!=='function'||habitLifecycleStatus(_oldRehab,new Date())!=='archived'){
          if(typeof _setHabitLifecycleKind==='function')_setHabitLifecycleKind(_oldRehab,'archived',_reentryToday);
        }
      }else{
        STATE.habits=STATE.habits.filter(function(h){return h!==_oldRehab});
      }
    }

    var _hipHabit=STATE.habits.find(function(h){return h&&h.id==='hip-physio-reentry-v1'});
    if(!_hipHabit){
      _hipHabit={id:'hip-physio-reentry-v1',integrationKeys:[],provenanceVersion:1,logProvenance:{},logs:{},startDate:_reentryToday,lifecycle:{version:1,inactivePeriods:[]}};
      STATE.habits.push(_hipHabit);
    }
    _hipHabit.name='Hip physio programme';
    _hipHabit.freq='3x/week';
    _hipHabit.optionalExtraPerPeriod=1;
    _hipHabit.badge='fit';_hipHabit.icon='🦵';_hipHabit.anchor='anytime';
    _hipHabit.note='Once daily on 3–4 days each week. Stop any exercise that causes pain, as directed on the physio form.';
    _hipHabit.detailsTitle='NHS hip programme · 21 September 2026';
    _hipHabit.details=[
      {name:'Supine Bridge Band Basic',spec:'2 × 10 · hold each rep for 10 sec',note:'Lie on your back with knees bent and a band around your thighs. Squeeze your bottom, lift without over-arching your lower back, and keep your knees open against the band.',video:'https://youtu.be/xrS2naqqB1E'},
      {name:'Hip Abduction with Band Supine',spec:'2 × 10 · hold for 10 (per form)',note:'Lie on your back with the band around your knees. Gently open your legs to create tension, keeping the movement controlled.',video:'https://youtu.be/x3M43tCUCUQ'},
      {name:'Hip Abduction with Band',spec:'2 × 10 · slow and controlled',note:'Secure the band around your ankle and to a fixed object. Move the leg out to the side with control, keeping your body steady.',video:'https://youtu.be/mH631V-5K6s'},
      {name:'1/2 Wall Squat',spec:'10 slow movements',note:'Stand with your back against the wall, feet slightly wider than shoulder width, and bend to a half squat while keeping your knees aligned over your feet.',video:'https://youtu.be/vSrxia0hZiY'}
    ];
    if(typeof ensureHabitProvenance==='function')ensureHabitProvenance(_hipHabit);
    if(typeof ensureHabitLifecycle==='function')ensureHabitLifecycle(_hipHabit);
    if(typeof habitLifecycleStatus==='function'&&habitLifecycleStatus(_hipHabit,new Date())!=='active'&&typeof _setHabitLifecycleKind==='function')_setHabitLifecycleKind(_hipHabit,null,_reentryToday);

    if(typeof reconcileDailyBasicsState!=='function'){
    var _stepsHabit=STATE.habits.find(function(h){return h&&h.id==='steps-towards-10k-v1'})
      ||STATE.habits.find(function(h){return h&&/^daily steps$/i.test((h.name||'').trim())})
      ||STATE.habits.find(function(h){return h&&/^build towards 10,?000 steps$/i.test((h.name||'').trim())});
    if(!_stepsHabit){
      _stepsHabit={id:'steps-towards-10k-v1',integrationKeys:[],provenanceVersion:1,logProvenance:{},logs:{},startDate:_reentryToday,lifecycle:{version:1,inactivePeriods:[]}};
      STATE.habits.push(_stepsHabit);
    }
    _stepsHabit.name='Build towards 10,000 steps';
    _stepsHabit.freq='daily';
    _stepsHabit.badge='fit';_stepsHabit.icon='👟';_stepsHabit.anchor='anytime';
    _stepsHabit.note='Build up gradually and split walking into comfortable bouts. A lower-step recovery day is not a failure; scale back if symptoms increase.';
    _stepsHabit.detailsTitle='The gradual target';
    _stepsHabit.details=[
      {name:'Build gradually',spec:'Increase only while the hip stays comfortable'},
      {name:'10,000 steps',spec:'The direction — not an immediate pass/fail test'},
      {name:'Symptoms increase',spec:'Scale back and follow your physio or GP advice'}
    ];
    if(typeof ensureHabitProvenance==='function')ensureHabitProvenance(_stepsHabit);
    if(typeof ensureHabitLifecycle==='function')ensureHabitLifecycle(_stepsHabit);
    if(typeof habitLifecycleStatus==='function'&&habitLifecycleStatus(_stepsHabit,new Date())!=='active'&&typeof _setHabitLifecycleKind==='function')_setHabitLifecycleKind(_stepsHabit,null,_reentryToday);
    }
    STATE.__rehabHabitV1=true;
    STATE.__injuryReentryV1=true;
    saveState({suppressUndo:true});
  }

  // ---- RETIRE RUNNING FROM HABITS (one-shot) ------------------------------
  // Running now lives in the training plan (logged per session with pace/detail),
  // so any running habit is retired from the active list. Archived, not deleted:
  // the lifecycle model keeps every completion and the habit can be restored
  // from the Archive view. Targets habits linked to runs (integration key) or
  // named for running. saveState owns rollback and winner adoption.
  if(!STATE.__runHabitRetiredV1){
    var _runToday=localDateKey(new Date());
    (STATE.habits||[]).forEach(function(h){
      if(!h)return;
      var linked=Array.isArray(h.integrationKeys)&&h.integrationKeys.indexOf('lifehub.run.any')!==-1;
      var named=/\brun(ning)?\b/i.test(h.name||'');
      if(!linked&&!named)return;
      if(typeof habitLifecycleStatus==='function'&&habitLifecycleStatus(h,new Date())==='archived')return;
      if(typeof ensureHabitLifecycle==='function')ensureHabitLifecycle(h);
      if(typeof _setHabitLifecycleKind==='function')_setHabitLifecycleKind(h,'archived',_runToday);
    });
    STATE.__runHabitRetiredV1=true;
    saveState({suppressUndo:true});
  }

  // ---- TASKS MIGRATION (one-shot) -----------------------------------------
  // Old data: STATE.dailyPriorities[date] = [{text,done}]
  //           STATE.weeklyPlans[wkKey].priorities = [3 strings]
  // New data: STATE.tasks = [{id,text,done,dueDate?,doneAt?,createdAt,weekPriority?}]
  // Migrate once, mark with __tasksMigrated so we don't run twice.
  if(!STATE.__tasksMigrated){
    if(!STATE.tasks)STATE.tasks=[];
    var existingTexts={};
    STATE.tasks.forEach(function(t){if(t.text)existingTexts[t.text.toLowerCase()+'|'+(t.dueDate||'')]=true});
    // Migrate daily priorities
    var dp=STATE.dailyPriorities||{};
    Object.keys(dp).forEach(function(d){
      (dp[d]||[]).forEach(function(p){
        if(!p||!p.text)return;
        var key=p.text.toLowerCase()+'|'+d;
        if(existingTexts[key])return;
        STATE.tasks.push({
          id:g(),
          text:p.text,
          done:!!p.done,
          dueDate:d,
          doneAt:p.done?d:null,
          createdAt:d
        });
        existingTexts[key]=true;
      });
    });
    // Migrate weekly priorities — set weekPriority + dueDate to end of that week
    var wp=STATE.weeklyPlans||{};
    Object.keys(wp).forEach(function(wkKey){
      var plan=wp[wkKey];
      if(!plan||!plan.priorities)return;
      var parts=wkKey.split('-');
      var wkStart=new Date(+parts[0],+parts[1]-1,+parts[2]);
      var wkEnd=new Date(wkStart);wkEnd.setDate(wkEnd.getDate()+6);
      var wkEndKey=localDateKey(wkEnd);
      plan.priorities.forEach(function(text,i){
        if(!text||!text.trim())return;
        var done=!!(plan.prioritiesDone&&plan.prioritiesDone[i]);
        var key=text.toLowerCase()+'|'+wkEndKey;
        if(existingTexts[key])return;
        STATE.tasks.push({
          id:g(),
          text:text,
          done:done,
          dueDate:wkEndKey,
          doneAt:done?wkEndKey:null,
          createdAt:wkKey,
          weekPriority:wkKey
        });
        existingTexts[key]=true;
      });
    });
    STATE.__tasksMigrated=true;
    saveState();
  }

  // ---- PLANNER MIGRATION (one-shot) ---------------------------------------
  // New planner fields: STATE.commitments (time-blocked blocks) and
  // STATE.weeklyIntention ({weekKey,text}). Also carry forward any unfinished
  // weekly task whose weekPriority points at a *past* week to the current week
  // key, so stale weekly tasks are never treated as overdue. Guarded so it
  // only runs once.
  if(!STATE.__plannerMigrated){
    if(!STATE.commitments)STATE.commitments=[];
    // migrateKeys may have coerced an absent weeklyIntention to {}; normalise
    // anything without a real intention back to null (per data model).
    if(!STATE.weeklyIntention||!STATE.weeklyIntention.text)STATE.weeklyIntention=null;
    var _curWk=(typeof weekKey==='function')?weekKey(new Date()):null;
    if(_curWk){
      (STATE.tasks||[]).forEach(function(t){
        if(t.weekPriority&&t.weekPriority<_curWk&&!t.done)t.weekPriority=_curWk;
      });
    }
    STATE.__plannerMigrated=true;
    saveState();
  }
  // `focusDate` is a PERMANENT record of the day a task was slated for, so there
  // is deliberately no daily sweep clearing past stamps (Design Decision 7).
  // Historical Focus_Slates are reconstructed from these stamps alone, and every
  // reader compares `focusDate` for exact equality with a specific day, so a
  // stale stamp changes nothing they render. `doneAt` stays the field that
  // decides which day a completion counts toward.
  // Initialise current retained data without deleting or seeding retired domains.
  if(!STATE.reviews.quarterly)STATE.reviews.quarterly={};
  if(!STATE.roadmapChecklist)STATE.roadmapChecklist={};
  // Current states never re-run migrateLifeHubV75, so new reminder ids and
  // relabels reach existing installs here.
  var _remSnap=JSON.parse(JSON.stringify(STATE));if(typeof normalizeLifeHubReminders==='function'&&normalizeLifeHubReminders(STATE)&&!saveStateOrRollback(_remSnap,{suppressUndo:true}))console.error('Reminder update could not be saved.');
  // One-time 1 January 2027 reset: archive open 2026 tasks, never delete or mark them.
  var _resetSnap=JSON.parse(JSON.stringify(STATE));if(typeof runReset2027V1==='function'&&runReset2027V1(STATE,localDateKey(new Date()))&&!saveStateOrRollback(_resetSnap,{suppressUndo:true}))console.error('2027 reset could not be saved.');
  // One-time v93 payday plan seed. Runs only once the cloud copy is known (not signed out, not a failed read), since the cloud plan may already exist.
  var _paydaySnap=JSON.parse(JSON.stringify(STATE));if(typeof runPaydayPlanSeed2027V1==='function'&&typeof _domainSnapshotLoaded!=='undefined'&&_domainSnapshotLoaded===true&&!(typeof _bootstrapCloudReadFailed!=='undefined'&&_bootstrapCloudReadFailed===true)&&runPaydayPlanSeed2027V1(STATE)&&!saveStateOrRollback(_paydaySnap,{suppressUndo:true}))console.error('Payday plan could not be saved.');
  // One-time v99 Upkeep seed. Same guard as the payday seed: only once the cloud copy is known. The flag lives inside the upkeep doc, so the seed is one document.
  var _upkeepSnap=JSON.parse(JSON.stringify(STATE));if(typeof runUpkeepSeedV99==='function'&&typeof _domainSnapshotLoaded!=='undefined'&&_domainSnapshotLoaded===true&&!(typeof _bootstrapCloudReadFailed!=='undefined'&&_bootstrapCloudReadFailed===true)&&runUpkeepSeedV99(STATE)&&!saveStateOrRollback(_upkeepSnap,{suppressUndo:true}))console.error('Upkeep could not be saved.');
  finishDataBootstrap();
  try{nav(typeof initialLifeHubRoute==='function'?initialLifeHubRoute():'dashboard')}catch(e){console.error('Render error:',e)}
  try{updateAppBadge()}catch(e){}
  setupReminders();
});
if(typeof startClock==='function')startClock();

// Close-the-day pop-up. On the first open of the evening (from CLOSE_DAY_HOUR),
// surface the sweep as a modal once — unless today's sweep is already complete
// or a modal is already up. The guard is written only once the modal actually
// opens, so a session where another modal was in the way retries on the next
// open rather than being silently spent. Without background scheduling (the
// Telegram bot is gone) the pop-up can only appear when the app is opened, which
// is the honest behaviour for a PWA.
var CLOSE_DAY_PROMPT_KEY='lh_closeday_prompted';
function maybePromptCloseDay(){
  var hour=(typeof CLOSE_DAY_HOUR==='number')?CLOSE_DAY_HOUR:21;
  if(new Date().getHours()<hour)return;
  var today=localDateKey(new Date());
  var st=(typeof sweepState==='function')?sweepState(today):null;
  if(st&&st.step==='summary')return;
  try{if(localStorage.getItem(CLOSE_DAY_PROMPT_KEY)===today)return}catch(e){return}
  setTimeout(function(){
    var modal=document.getElementById('modal');
    if(modal&&modal.style.display==='flex')return;   // busy — retry next open
    try{localStorage.setItem(CLOSE_DAY_PROMPT_KEY,today)}catch(e){}
    if(typeof openCloseDayModal==='function')openCloseDayModal();
  },900);
}

// ============================================================
// PWA APP-ICON BADGE (3.5)
// ============================================================
// Reflect today's incomplete focus tasks (focusDate===today && !done) on the
// installed app icon. Guarded for browsers without the Badging API. Called on
// load and after every planner render (see renderPlanner) so it stays in sync
// with focus/task toggles for free.
function updateAppBadge(){
  try{if('clearAppBadge' in navigator)navigator.clearAppBadge().catch(function(){});else if('setAppBadge' in navigator)navigator.setAppBadge(0).catch(function(){})}catch(e){}
}

// Bloom checkmark micro-interaction (Part 4.3.4). Tick handlers re-render their
// list synchronously, which replaces the tapped node — so we replay the pop on
// the freshly rendered element, identified by a data-tick key, on the next
// frame. No-op when the user prefers reduced motion. Only call this when an
// item newly BECOMES done (never on un-tick).
function bloomTick(key){
  try{
    if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    requestAnimationFrame(function(){
      var el=document.querySelector('[data-tick="'+key+'"]');
      if(!el)return;
      el.classList.add('just-ticked');
      setTimeout(function(){el.classList.remove('just-ticked')},260);
    });
  }catch(e){}
}

// ============================================================
// SERVICE WORKER & PUSH NOTIFICATIONS
// ============================================================
var NOTIF_API='https://lifehub-notifications.vercel.app';// Set to your Vercel URL after deploy, e.g. 'https://lifehub-notifications.vercel.app'

var _lifeHubVisibleDay=localDateKey(new Date()),_lifeHubDayTimer=null;
function refreshLifeHubDayBoundary(){var next=localDateKey(new Date());if(next!==_lifeHubVisibleDay){_lifeHubVisibleDay=next;if(typeof _rerenderCurrentPage==='function')_rerenderCurrentPage();if(typeof updateAppBadge==='function')updateAppBadge()}clearTimeout(_lifeHubDayTimer);var now=new Date(),tomorrow=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1,0,0,1);_lifeHubDayTimer=setTimeout(refreshLifeHubDayBoundary,Math.max(1000,tomorrow-now))}
refreshLifeHubDayBoundary();
window.addEventListener('pageshow',function(){refreshLifeHubDayBoundary();if(typeof _refreshFromCloud==='function')_refreshFromCloud()});
window.addEventListener('storage',function(event){
  if(event.key===LIFEHUB_JOURNAL_HEAD_KEY){if(typeof applyLifeHubStorageGeneration==='function')applyLifeHubStorageGeneration(event.newValue);return}
  if(event.key!==KEY||!event.newValue)return;try{var incoming=JSON.parse(event.newValue);if(typeof applyLifeHubStorageCandidate==='function')applyLifeHubStorageCandidate(incoming)}catch(error){if(typeof _setCloudIssue==='function')_setCloudIssue({code:'data-validation',safeIssue:{stage:'parse',domain:null,field:'state',reason:'Stored data does not match the supported shape.'}},'cross-tab')}
});

if('serviceWorker' in navigator){
  var _lifeHubReloading=false;
  function offerLifeHubUpdate(worker){if(!worker||typeof _showTrustNotice!=='function')return;_showTrustNotice('A fresh Life Hub version is ready.','Update now',function(){worker.postMessage({type:'SKIP_WAITING'})},'Later',function(){_hideTrustNotice()})}
  navigator.serviceWorker.addEventListener('controllerchange',function(){if(_lifeHubReloading)return;_lifeHubReloading=true;window.location.reload()});
  navigator.serviceWorker.register('sw.js').then(function(registration){
    if(registration.waiting)offerLifeHubUpdate(registration.waiting);
    registration.addEventListener('updatefound',function(){var worker=registration.installing;if(!worker)return;worker.addEventListener('statechange',function(){if(worker.state==='installed'&&navigator.serviceWorker.controller)offerLifeHubUpdate(worker)})});
  }).catch(function(error){console.warn('Service worker registration failed:',error)});
}

function setupReminders(){
  if(!('Notification' in window)){return}
  if(Notification.permission==='granted'){
    subscribeToPush();
    setupInAppReminders();
    syncRemindersToBackend();
  }
}
function requestNotifPermission(){
  Notification.requestPermission().then(function(p){
    if(p==='granted'){setupReminders()}
  })
}
function subscribeToPush(){
  if(!NOTIF_API||!navigator.serviceWorker)return;
  return navigator.serviceWorker.ready.then(function(reg){
    return fetch(NOTIF_API+'/api/vapid-key').then(function(r){if(!r.ok)throw new Error('VAPID key HTTP '+r.status);return r.json()}).then(function(data){
      if(!data||!data.publicKey)throw new Error('VAPID key missing');
      var key=urlBase64ToUint8Array(data.publicKey);
      return reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key})
    }).then(function(sub){
      if(!sub)throw new Error('No push subscription');
      return lifeHubApiFetch(NOTIF_API+'/api/subscribe',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({subscription:sub.toJSON()})
      })
    }).then(function(res){
      if(!res||!res.ok)throw new Error('Subscribe HTTP '+(res&&res.status));
      return res.json()
    }).then(function(body){
      // v95: push counts as subscribed only once the backend has stored it.
      if(!body||body.ok!==true)throw new Error('Subscribe not confirmed');
      _pushSubscribed=true;
      if(typeof refreshReminderSyncStatusV95==='function')refreshReminderSyncStatusV95();
      return true
    }).catch(function(e){_pushSubscribed=false;console.log('Push subscribe failed:',e&&e.message||e);if(typeof refreshReminderSyncStatusV95==='function')refreshReminderSyncStatusV95();return false})
  })
}
function reminderEligibleOnLocalDate(reminder,key){
  if(!reminder||!reminder.enabled||reminder.endDate&&key>reminder.endDate)return false;
  var schedule=reminder.schedule||{},day=new Date(key+'T12:00:00').getDay();
  if(schedule.type==='daily')return true;
  if(schedule.type==='weekly')return Array.isArray(schedule.days)&&schedule.days.indexOf(day)!==-1;
  if(schedule.type==='monthly-last-weekday'){var date=new Date(key+'T12:00:00'),last=new Date(date.getFullYear(),date.getMonth()+1,0);last.setDate(last.getDate()-((last.getDay()-Number(schedule.weekday||0)+7)%7));return localDateKey(last)===key}
  return false;
}
function syncRemindersToBackend(){
  if(!NOTIF_API)return Promise.resolve(false);
  var today=localDateKey(new Date()),timeZone='';
  try{timeZone=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(e){}
  // v95: reminder sync has its own status in Settings; it never sets the data
  // "Sync needs attention" header, which is only for Life Hub data.
  function recordReminderSync(ok,scheduled){if(typeof recordReminderSyncV95==='function')recordReminderSyncV95(ok,scheduled)}
  if(!timeZone){console.error('Reminder sync failed: local timezone is unavailable');recordReminderSync(false);return Promise.resolve(false)}
  var reminders=getReminders().filter(function(r){return (!r.startDate||today>=r.startDate)&&(!r.endDate||today<=r.endDate)});
  return lifeHubApiFetch(NOTIF_API+'/api/reminders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({timeZone:timeZone,reminders:reminders})}).then(function(r){if(!r.ok)throw new Error('Reminder sync failed');return r.json()}).then(function(body){if(!body||body.ok!==true)throw new Error('Reminder sync not confirmed');recordReminderSync(true,body.scheduled);return true}).catch(function(e){console.error('Reminder sync failed:',e&&e.message||e);recordReminderSync(false);return false})
}
function urlBase64ToUint8Array(base64String){
  var padding='='.repeat((4-base64String.length%4)%4);
  var base64=(base64String+padding).replace(/-/g,'+').replace(/_/g,'/');
  var raw=atob(base64);var arr=new Uint8Array(raw.length);
  for(var i=0;i<raw.length;i++)arr[i]=raw.charCodeAt(i);
  return arr
}
function getReminders(){
  if(!Array.isArray(STATE.reminders)&&typeof LIFE_HUB_V75_REMINDER_DEFAULTS!=='undefined')STATE.reminders=JSON.parse(JSON.stringify(LIFE_HUB_V75_REMINDER_DEFAULTS));
  var allowed={'today-v2':true,'skincare-am':true,'skincare-pm':true,'week-reset':true,'monthly-reset':true};
  return (STATE.reminders||[]).filter(function(item){return item&&allowed[item.id]})
}
var _notifFired={};
var _inAppRemindersStarted=false,_pushSubscribed=false;
function setupInAppReminders(){
  if(_inAppRemindersStarted)return;
  _inAppRemindersStarted=true;
  setInterval(function(){
    if(_pushSubscribed)return;
    var now=new Date(),today=localDateKey(now),clock=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
    getReminders().forEach(function(r){
      if(!reminderEligibleOnLocalDate(r,today)||(r.schedule&&r.schedule.time)!==clock)return;
      var key='lifehub-reminder:'+r.id+':'+today;
      try{if(localStorage.getItem(key)==='1')return}catch(e){}
      if(Notification.permission==='granted')new Notification(r.emoji+' '+r.label,{body:r.id==='today-v2'&&typeof todayReminderMessageV92==='function'?todayReminderMessageV92(today):r.message,tag:r.id+':'+today});
      try{localStorage.setItem(key,'1')}catch(e){}
      _notifFired[key]=true;
    })
  },60000)
}
// Reminder setup starts after persistence bootstrap above, so it never seeds
// or syncs reminders against stale/default state.

// ============================================================
// CONFETTI CELEBRATION
// ============================================================
var confettiCanvas=null;
function fireConfetti(opts){
opts=opts||{};
// Celebrations scaled down for a calmer, less over-stimulating hit: cap the
// piece count and duration regardless of what a caller requests, so even the
// big milestone bursts stay gentle.
var duration=Math.min(opts.duration||1600,1800);var count=Math.min(opts.count||40,55);var colors=opts.colors||['#3F5A44','#C98A2D','#6E93AE','#B0563C','#EFEAE0'];
if(!confettiCanvas){confettiCanvas=document.createElement('canvas');confettiCanvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999';document.body.appendChild(confettiCanvas)}
var cv=confettiCanvas;var ctx=cv.getContext('2d');cv.width=window.innerWidth;cv.height=window.innerHeight;
var pieces=[];for(var i=0;i<count;i++){pieces.push({x:cv.width*(.2+Math.random()*.6),y:cv.height*-.1-Math.random()*cv.height*.3,w:6+Math.random()*6,h:4+Math.random()*4,color:colors[Math.floor(Math.random()*colors.length)],vx:(Math.random()-.5)*6,vy:2+Math.random()*4,rot:Math.random()*360,vr:(Math.random()-.5)*8,opacity:1})}
var start=Date.now();
function frame(){var elapsed=Date.now()-start;var progress=elapsed/duration;ctx.clearRect(0,0,cv.width,cv.height);
if(progress>=1){ctx.clearRect(0,0,cv.width,cv.height);return}
pieces.forEach(function(p){p.x+=p.vx;p.y+=p.vy;p.vy+=.12;p.rot+=p.vr;p.opacity=Math.max(0,1-progress*1.2);
ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot*Math.PI/180);ctx.globalAlpha=p.opacity;ctx.fillStyle=p.color;ctx.fillRect(-p.w/2,-p.h/2,p.w,p.h);ctx.restore()});
requestAnimationFrame(frame)}
frame()}

function showCelebrationToast(msg,emoji){
var toast=document.createElement('div');
toast.style.cssText='position:fixed;top:20px;left:50%;transform:translateX(-50%);background:#314836;color:#fff;padding:12px 24px;border-radius:14px;font-family:var(--sans);font-size:14px;font-weight:600;z-index:10000;box-shadow:0 8px 32px rgba(63,90,68,0.28);animation:floatIn .3s ease;display:flex;align-items:center;gap:8px';
var icon=document.createElement('span');icon.style.fontSize='20px';icon.textContent=emoji||'🎉';toast.appendChild(icon);
var text=document.createElement('span');text.textContent=String(msg||'');toast.appendChild(text);
document.body.appendChild(toast);
setTimeout(function(){toast.style.transition='opacity .4s,transform .4s';toast.style.opacity='0';toast.style.transform='translateX(-50%) translateY(-10px)';setTimeout(function(){toast.remove()},400)},2800)}

// ── CELEBRATION GUARDS — prevent re-firing the same event ──
// Stores event keys that have fired today, so we can hook celebrations into
// re-renders without spamming confetti. Keys are prefixed with the ISO date.
function celebrateOnce(key,fn){
  try{
    var today=new Date().toISOString().slice(0,10);
    var fullKey='lh_celebrated:'+today+':'+key;
    if(sessionStorage.getItem(fullKey))return false;
    sessionStorage.setItem(fullKey,'1');
    fn();
    return true;
  }catch(e){fn();return true}
}
