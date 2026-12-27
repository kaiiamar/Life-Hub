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
    if(item.startFrom&&item.startFrom>todayKey&&item.lastDone===null)return out('starts','Starts '+MONTHS_LONG[toDate(next.date).getMonth()],false,next.date);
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
