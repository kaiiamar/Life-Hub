import {describe,expect,it,vi} from 'vitest';
import {createHarness,source} from './harness.js';
import {authoritativeSplitFixture,currentDefaults,historicalDomainRecords,historyFixture,jsonStringRootFixture,retiredBooleanMarkerRecords} from './fixtures/lifehub-history.js';
function clone(value){return JSON.parse(JSON.stringify(value))}
const STAMP='2026-12-14T12:00:00.000Z';
const EPOCH_KEY='lifehub_sync_epoch_v1';
const SAFETY_KEY='lifehub_pre_epoch_copy_v1';
function query(entries){return {forEach:function(callback){entries.forEach(function(entry){callback({id:entry.id,data:function(){return clone(entry.value)}})})}}}
function resolveStamps(value){if(value&&typeof value==='object'){if(value.__serverTimestamp===true)return STAMP;if(Array.isArray(value))return value.map(resolveStamps);const out={};Object.keys(value).forEach(function(key){out[key]=resolveStamps(value[key])});return out}return value}
function storageSnapshot(window){const values={};for(let index=0;index<window.localStorage.length;index++){const key=window.localStorage.key(index);values[key]=window.localStorage.getItem(key)}return values}
function setup(options={}){
  const h=createHarness({today:'2026-12-14'}),{window}=h;window.STATE=options.state?clone(options.state):historyFixture('v77');window.DEFAULT_STATE=currentDefaults();window.DEFAULT_STATE.movementOverrides={};window.KEY='yp26_v3';window.setSyncStatus=function(){};window._showSignIn=function(){};window.eval(source('js/life-hub-v75.js'));
  Object.entries(options.storage||{}).forEach(function(entry){window.localStorage.setItem(entry[0],entry[1])});if(options.storage&&options.storage[window.KEY])window.STATE=JSON.parse(options.storage[window.KEY]);
  h.loadPersistence();window._scheduleCloudFlush=function(){};window._firebaseReady=true;window._authUser=options.signedOut?null:{uid:'synthetic-user'};window._ensureSignedIn=function(callback){callback(window._authUser)};window.downloadLifeHubBackup=vi.fn();window.showCelebrationToast=vi.fn();return window;
}
// The broken production shape: a JSON-string root state blob plus a domains
// collection holding an invalid habits record, historical ids, retired markers
// and an unknown legacy id.
function brokenCloud(){
  const value=authoritativeSplitFixture();value.root.state=jsonStringRootFixture('known-adapter-invalid');value.root.legacyNote='synthetic';
  const habits=value.records.find(function(item){return item.id==='habits'});habits.value.data=[{id:'invalid-known-state'}];habits.value.revision=7;
  value.records.push(...historicalDomainRecords({schemaVersion:8}),...retiredBooleanMarkerRecords(),{id:'mysteryLegacy',value:{data:'not-a-domain',revision:'x'}});
  const store={root:clone(value.root),domains:{}};value.records.forEach(function(item){store.domains[item.id]=clone(item.value)});return store;
}
function install(window,store,options={}){
  const calls={commits:0,listReads:[],txSets:[],rootSets:[]};
  function snap(value){return {exists:value!==undefined&&value!==null,data:function(){return value===undefined?undefined:clone(value)}}}
  const domainsRef={get:vi.fn(function(readOptions){calls.listReads.push(readOptions||null);if(options.listError)return Promise.reject(options.listError);return Promise.resolve(query(Object.keys(store.domains).map(function(id){return {id:id,value:store.domains[id]}})))}),doc:function(id){return {id:id}}};
  const syncDoc={id:'kai',get:vi.fn(function(){return Promise.resolve(snap(store.root))}),collection:function(){return domainsRef}};
  window.syncDoc=syncDoc;
  window.db={
    batch:function(){const ops=[];return {set:function(ref,data,setOptions){ops.push({kind:'set',ref:ref,data:clone(data),options:setOptions})},delete:function(ref){ops.push({kind:'delete',ref:ref})},commit:function(){calls.commits++;const error=options.commitErrors&&options.commitErrors.shift();if(error)return Promise.reject(error);ops.forEach(function(op){if(op.ref===syncDoc){calls.rootSets.push(op.options);store.root=resolveStamps(op.data)}else if(op.kind==='delete')delete store.domains[op.ref.id];else store.domains[op.ref.id]=resolveStamps(op.data)});return Promise.resolve()}}},
    runTransaction:function(callback){const writes=[];const tx={get:function(ref){return Promise.resolve(ref===syncDoc?snap(store.root):snap(store.domains[ref.id]))},set:function(ref,data){writes.push({ref:ref,data:clone(data)})}};return Promise.resolve(callback(tx)).then(function(result){writes.forEach(function(write){calls.txSets.push(write.ref.id);store.domains[write.ref.id]=resolveStamps(write.data)});return result})}
  };
  window.firebase={firestore:{FieldValue:{serverTimestamp:function(){return {__serverTimestamp:true}}}}};
  return calls;
}
function bootstrap(window){return new Promise(function(resolve){window.loadFromCloud(resolve)})}
function settle(){return new Promise(function(resolve){setTimeout(resolve,0)})}
async function brokenDevice(store,options={}){const window=setup(options),calls=install(window,store,options);vi.spyOn(window.console,'warn').mockImplementation(function(){});await bootstrap(window);window.finishDataBootstrap();calls.listReads.length=0;return {window,calls}}
function expectedDomains(state){return Object.keys(state).filter(function(id){return ['__trainingMigrated','__hmBlockSeeded','__hmBlockV2','__hmBlock5wkV3'].indexOf(id)===-1}).sort()}

describe('v88 replace cloud with this device',function(){
  it('replaces an invalid cloud from valid local state without validating the cloud candidate',async function(){
    const store=brokenCloud(),{window,calls}=await brokenDevice(store);
    expect(window._cloudIssue).toMatchObject({category:'data',operation:'bootstrap'});
    const local=clone(window.STATE),result=await window.replaceCloudWithThisDevice();
    expect(result).toMatchObject({ok:true,localSaved:true});
    expect(window.downloadLifeHubBackup).toHaveBeenCalledTimes(1);
    expect(calls.listReads).toEqual([{source:'server'}]);expect(calls.commits).toBe(1);
    // Legacy root blob and every other legacy root field are gone; a new epoch is written.
    expect(calls.rootSets).toEqual([undefined]);
    expect(store.root).toEqual({domainStorage:true,schemaVersion:8,syncEpoch:result.epoch,replacedAt:STAMP,updatedAt:STAMP,updatedBy:window._clientId});
    expect(result.epoch).toMatch(/^[A-Za-z0-9_-]{8,120}$/);
    // Only current local domains remain; historical ids, retired markers and unknown ids are deleted.
    expect(Object.keys(store.domains).sort()).toEqual(expectedDomains(local));
    expect(result.removed).toEqual(expect.arrayContaining(['gymTemplates','weightGoal','__trainingMigrated','mysteryLegacy']));
    Object.keys(store.domains).forEach(function(id){expect(store.domains[id]).toEqual({data:local[id],deleted:false,revision:id==='habits'?8:2,schemaVersion:8,updatedAt:STAMP,updatedBy:window._clientId})});
    // Local bookkeeping matches the new cloud and the warning is cleared.
    expect(window.STATE).toEqual(local);expect(window._cloudIssue).toBeNull();expect(window._pendingDomains).toEqual({});expect(window._syncConflicts).toEqual({});
    expect(window._domainRevisions.habits).toBe(8);expect(window.localStorage.getItem(EPOCH_KEY)).toBe(result.epoch);
    expect(window.document.getElementById('lifehub-data-notice').style.display).toBe('none');
  });
  it('lets a normal bootstrap pass against the rebuilt cloud with no warning or queued writes',async function(){
    const store=brokenCloud(),first=await brokenDevice(store);await first.window.replaceCloudWithThisDevice();
    const window=setup({storage:storageSnapshot(first.window)}),calls=install(window,store);await bootstrap(window);window.finishDataBootstrap();
    expect(window._cloudIssue).toBeNull();expect(window._rootMetadataDisposition).toBe('none');expect(window._pendingDomains).toEqual({});expect(window.STATE).toEqual(first.window.STATE);
    expect(calls.txSets).toEqual([]);expect(window.showCelebrationToast).not.toHaveBeenCalled();
  });
  it('makes a second device adopt the new epoch, keep a safety copy, and not push stale data',async function(){
    const store=brokenCloud(),laptop=await brokenDevice(store),phone=await brokenDevice(store);
    phone.window.STATE.journal['2026-12-01']={text:'Stale phone note'};expect(phone.window.saveState({suppressUndo:true})).toBe(true);expect(Object.keys(phone.window._pendingDomains)).toContain('journal');
    const replaced=await laptop.window.replaceCloudWithThisDevice();expect(replaced.ok).toBe(true);const cloudAfterReplace=clone(store.domains);
    const window=setup({storage:storageSnapshot(phone.window)}),calls=install(window,store);await bootstrap(window);window.finishDataBootstrap();
    expect(window.STATE).toEqual(laptop.window.STATE);expect(window.STATE.journal['2026-12-01']).toBeUndefined();
    expect(window._pendingDomains).toEqual({});expect(window._cloudIssue).toBeNull();expect(window.localStorage.getItem(EPOCH_KEY)).toBe(replaced.epoch);
    expect(JSON.parse(window.localStorage.getItem(SAFETY_KEY)).state.journal['2026-12-01']).toEqual({text:'Stale phone note'});
    expect(window.hasCloudSafetyCopy()).toBe(true);expect(window.showCelebrationToast).toHaveBeenCalledTimes(1);
    expect(calls.txSets).toEqual([]);expect(store.domains).toEqual(cloudAfterReplace);
    // Ordinary sync resumes after adoption.
    window.STATE.journal['2026-12-14']={text:'New note'};expect(window.saveState({suppressUndo:true})).toBe(true);await window._flushPendingWrites();
    expect(calls.txSets).toEqual(['journal']);expect(store.domains.journal.revision).toBe(cloudAfterReplace.journal.revision+1);expect(store.domains.journal.data['2026-12-14']).toEqual({text:'New note'});
  });
  it('refuses a stale queued write after the epoch changes and adopts the cloud instead',async function(){
    const store=brokenCloud(),laptop=await brokenDevice(store),phone=await brokenDevice(store);
    phone.window.STATE.journal['2026-12-01']={text:'Stale phone note'};phone.window.saveState({suppressUndo:true});
    const replaced=await laptop.window.replaceCloudWithThisDevice(),cloudAfterReplace=clone(store.domains);
    await phone.window._flushPendingWrites();await settle();await settle();
    expect(phone.calls.txSets).toEqual([]);expect(store.domains).toEqual(cloudAfterReplace);
    expect(phone.window.STATE).toEqual(laptop.window.STATE);expect(phone.window._pendingDomains).toEqual({});expect(phone.window.localStorage.getItem(EPOCH_KEY)).toBe(replaced.epoch);
  });
  it('waits for an explicit export when the local safety copy cannot be stored',async function(){
    const store=brokenCloud(),laptop=await brokenDevice(store),phone=await brokenDevice(store);
    phone.window.STATE.journal['2026-12-01']={text:'Stale phone note'};phone.window.saveState({suppressUndo:true});
    const replaced=await laptop.window.replaceCloudWithThisDevice(),cloudAfterReplace=clone(store.domains);
    const window=setup({storage:storageSnapshot(phone.window)}),calls=install(window,store),nativeSet=window.Storage.prototype.setItem;
    vi.spyOn(window.Storage.prototype,'setItem').mockImplementation(function(key,value){if(key===SAFETY_KEY){const error=new Error('quota');error.name='QuotaExceededError';throw error}return nativeSet.call(this,key,value)});
    await bootstrap(window);window.finishDataBootstrap();
    expect(window._epochAdoptionPending).toEqual({epoch:replaced.epoch});expect(window.STATE.journal['2026-12-01']).toEqual({text:'Stale phone note'});expect(window.localStorage.getItem(EPOCH_KEY)).toBeNull();
    expect(await window._flushPendingWrites()).toBe(false);expect(calls.txSets).toEqual([]);expect(store.domains).toEqual(cloudAfterReplace);
    const notice=window.document.getElementById('lifehub-data-notice');expect(notice.querySelector('.data-trust-message').textContent).toContain('Export this device');
    notice.querySelector('.data-trust-primary').click();await settle();await settle();
    expect(window.downloadLifeHubBackup).toHaveBeenCalledWith('life-hub-before-cloud-switch');expect(window._epochAdoptionPending).toBeNull();
    expect(window.STATE).toEqual(laptop.window.STATE);expect(window.localStorage.getItem(EPOCH_KEY)).toBe(replaced.epoch);expect(calls.txSets).toEqual([]);
  });
  it('keeps local data and retries idempotently when the atomic commit fails',async function(){
    const store=brokenCloud(),before=clone(store),failure=Object.assign(new Error('synthetic outage'),{code:'unavailable'}),{window,calls}=await brokenDevice(store,{commitErrors:[failure]});
    const local=clone(window.STATE),revisions=clone(window._domainRevisions),first=await window.replaceCloudWithThisDevice();
    expect(first).toEqual({ok:false,code:'failed',message:'The cloud copy was not replaced. This device kept all of its data. You can try again.'});
    expect(store).toEqual(before);expect(window.STATE).toEqual(local);expect(window._domainRevisions).toEqual(revisions);expect(window.localStorage.getItem(EPOCH_KEY)).toBeNull();expect(window._syncWriting).toBe(false);
    const second=await window.replaceCloudWithThisDevice();expect(second.ok).toBe(true);expect(calls.commits).toBe(2);
    const third=await window.replaceCloudWithThisDevice();expect(third.ok).toBe(true);expect(third.epoch).not.toBe(second.epoch);
    expect(Object.keys(store.domains).sort()).toEqual(expectedDomains(local));expect(store.root.syncEpoch).toBe(third.epoch);expect(window.STATE).toEqual(local);
  });
  it('writes nothing when the server listing fails',async function(){
    const store=brokenCloud(),before=clone(store),{window,calls}=await brokenDevice(store,{listError:Object.assign(new Error('offline'),{code:'unavailable'})});
    const result=await window.replaceCloudWithThisDevice();expect(result.ok).toBe(false);expect(calls.commits).toBe(0);expect(store).toEqual(before);
  });
  it('fails closed when signed out, when rules reject the write, or when the backup cannot start',async function(){
    const signedOutStore=brokenCloud(),signedOut=await brokenDevice(signedOutStore,{signedOut:true});
    expect(await signedOut.window.replaceCloudWithThisDevice()).toMatchObject({ok:false,code:'unauthenticated'});expect(signedOut.calls.listReads).toEqual([]);expect(signedOut.window.downloadLifeHubBackup).not.toHaveBeenCalled();
    const deniedStore=brokenCloud(),deniedBefore=clone(deniedStore),denied=await brokenDevice(deniedStore,{commitErrors:[Object.assign(new Error('denied'),{code:'permission-denied'})]});
    expect(await denied.window.replaceCloudWithThisDevice()).toMatchObject({ok:false,code:'permission-denied'});expect(deniedStore).toEqual(deniedBefore);expect(denied.window.localStorage.getItem(EPOCH_KEY)).toBeNull();
    const backupStore=brokenCloud(),backup=await brokenDevice(backupStore);backup.window.downloadLifeHubBackup=vi.fn(function(){throw new Error('blocked')});
    expect(await backup.window.replaceCloudWithThisDevice()).toMatchObject({ok:false,code:'backup-failed'});expect(backup.calls.listReads).toEqual([]);expect(backup.calls.commits).toBe(0);
  });
  it('rejects invalid local state before any backup or cloud call',async function(){
    const store=brokenCloud(),{window,calls}=await brokenDevice(store);window.STATE.habits=[{id:'broken-local'}];
    expect(await window.replaceCloudWithThisDevice()).toMatchObject({ok:false,code:'local-validation'});expect(window.downloadLifeHubBackup).not.toHaveBeenCalled();expect(calls.listReads).toEqual([]);
  });
  it('requires typing REPLACE and renders the copy as text',async function(){
    const store=brokenCloud(),{window,calls}=await brokenDevice(store),doc=window.document;
    const settings=doc.createElement('div');settings.id='v75-settings';doc.body.appendChild(settings);window.renderSettingsV75();
    const trigger=settings.querySelector('.cloud-replace-card [data-lifehub-click]');expect(trigger.getAttribute('data-lifehub-click')).toBe('openCloudReplace()');expect(settings.querySelector('.cloud-replace-card').textContent).toContain('Replace cloud with this device');
    expect(window.openCloudReplace()).toBe(true);
    const input=doc.getElementById('cloud-replace-confirm'),button=doc.querySelector('#modal-content .btn-accent');expect(doc.querySelector('#modal-content h2').textContent).toBe('Replace cloud with this device');expect(doc.querySelector('#modal-content .modal-sub').textContent).toContain('overwritten with the data on this device');
    expect(button.disabled).toBe(true);input.value='replace';input.dispatchEvent(new window.Event('input'));expect(button.disabled).toBe(true);button.click();expect(calls.commits).toBe(0);
    input.value='REPLACE';input.dispatchEvent(new window.Event('input'));expect(button.disabled).toBe(false);button.click();
    await settle();await settle();await settle();
    expect(calls.commits).toBe(1);expect(doc.querySelector('.cloud-replace-status').textContent).toBe('The cloud copy now matches this device. Sync is back on.');expect(doc.querySelectorAll('#modal-content script').length).toBe(0);
  });
});
