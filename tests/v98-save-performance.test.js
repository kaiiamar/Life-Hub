import {describe,expect,it,vi} from 'vitest';
import {createHarness,source} from './harness.js';
import {currentDefaults,historyFixture} from './fixtures/lifehub-history.js';
const HEAD='lifehub_journal_head_v2';
const SLOTS=['lifehub_journal_generation_0_v2','lifehub_journal_generation_1_v2'];
function setup(){
  const h=createHarness({today:'2026-11-27'}),{window}=h;
  window.STATE=historyFixture('v77');window.DEFAULT_STATE=currentDefaults();window.KEY='yp26_v3';window.setSyncStatus=function(){};window._showSignIn=function(){};window.eval(source('js/life-hub-v75.js'));h.loadPersistence();window._scheduleCloudFlush=function(){};
  window.STATE=window.prepareLifeHubCandidate(window.STATE,{importMode:false}).state;
  window.eval('_syncReady=true;_domainSnapshotLoaded=true;_localSnapshots=_clone(STATE);_cloudData=_clone(STATE);_pendingDomains={};_syncConflicts={};_domainRevisions={};_domainExists={};_firebaseReady=false;syncDoc=null;_authUser=null');
  return window;
}
function head(window){return JSON.parse(window.localStorage.getItem(HEAD)||'null')}
describe('v98 save performance',function(){
  it('counts UTF-8 bytes exactly like Blob, without creating Blobs',function(){
    const window=setup(),samples=['','plain ascii','£250 saved','Café · naïve','日本語のテキスト','emoji 🌸✨💪🏾','\uD83D','\uDE00','a\uD83Db','\uDE00\uD83D','x'.repeat(5000)+'é',JSON.stringify({note:'💸 debt-free',n:[1,2]})];
    const blob=vi.spyOn(window,'Blob');
    samples.forEach(function(text){expect(window._byteLength(text)).toBe(new Blob([text]).size)});
    const value={a:'£1',b:['🌸',null,3],c:{d:'\uD83D'}};
    expect(window._byteLength(value)).toBe(new Blob([JSON.stringify(value)]).size);
    expect(blob).not.toHaveBeenCalled();
  });
  it('validates each read-back journal record once per save and still writes the same journal',function(){
    const window=setup();
    window.STATE.water={'2026-11-26':3};expect(window.saveState()).toBe(true);
    const calls=vi.spyOn(window,'_validJournalGeneration');
    window.STATE.water['2026-11-27']=2;expect(window.saveState()).toBe(true);
    const marker=head(window),stored=JSON.parse(window.localStorage.getItem(SLOTS[marker.slot]));
    expect(stored.state.water).toEqual({'2026-11-26':3,'2026-11-27':2});
    expect(window.eval('_committedGeneration.commitId')).toBe(marker.commitId);
    // The head read at lock time and the new slot readback (v97 ran 7, v98 ran 4). v99:
    // the last-known-good capture and the committed base reuse the previous save's
    // readback of the committed generation; the selected-slot readback and head
    // pruning reuse results from the same save.
    expect(calls.mock.calls.length).toBe(2);
    expect(window.eval('_journalSlotMemo')).toBeNull();
  });
  it('never reuses a result outside a save or for different stored text',function(){
    const window=setup();
    window.STATE.water={'2026-11-26':3};expect(window.saveState()).toBe(true);
    const marker=head(window),raw=window.localStorage.getItem(SLOTS[marker.slot]);
    expect(window._readJournalSlot(marker.slot,2)).not.toBeNull();
    const broken=JSON.parse(raw);broken.state.water={'2026-11-26':-4};window.localStorage.setItem(SLOTS[marker.slot],JSON.stringify(broken));
    expect(window._readJournalSlot(marker.slot,2)).toBeNull();
    window.eval('_journalSlotMemo={day:_localDayKeyNow(),entries:[]}');
    window.localStorage.setItem(SLOTS[marker.slot],raw);expect(window._readJournalSlot(marker.slot,2)).not.toBeNull();
    window.localStorage.setItem(SLOTS[marker.slot],JSON.stringify(broken));expect(window._readJournalSlot(marker.slot,2)).toBeNull();
    window.localStorage.setItem(SLOTS[marker.slot],raw);
    window.eval('_journalSlotMemo.day="2026-11-26"');
    const calls=vi.spyOn(window,'_validJournalGeneration');
    expect(window._readJournalSlot(marker.slot,2)).not.toBeNull();expect(calls).toHaveBeenCalledTimes(1);
    window.eval('_journalSlotMemo=null');
  });
});
