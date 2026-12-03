import {describe,expect,it} from 'vitest';
import {createHarness,source} from './harness.js';
import {currentDefaults,historyFixture} from './fixtures/lifehub-history.js';

function setup(){const h=createHarness({today:'2026-11-27'});h.window.document.body.innerHTML='<button id="sync-status"></button><div id="modal" style="display:none"><div id="modal-content"></div></div>';h.window.STATE=historyFixture('v77');h.window.DEFAULT_STATE=currentDefaults();h.window.setSyncStatus=function(){};h.window.eval(source('js/life-hub-v75.js'));h.loadPersistence();return h.window}

describe('v78 value-free sync diagnostics',function(){
  it('attributes the former bootstrap failure to Finance and its structural field',function(){const window=setup(),candidate=historyFixture('v75');candidate.debts[0].balancePence=4;let error;try{window._prepareOrError(candidate,{importMode:false})}catch(caught){error=caught}expect(error).toBeTruthy();const issue=window._setCloudIssue(error,'bootstrap');expect(issue).toMatchObject({category:'data',code:'data-validation',operation:'bootstrap',domain:'debts',stage:'compatibility',field:'state.debts.{index}.balancePence'});expect(issue.retryable).toBe(false);window.openSyncDetails();const text=window.document.getElementById('modal-content').textContent;expect(text).toContain('Area');expect(text).toContain('debts');expect(text).toContain('state.debts.{index}.balancePence');expect(text).not.toContain('Not specified');expect(Array.from(window.document.querySelectorAll('#modal-content button')).map(function(button){return button.textContent})).toEqual(['Copy diagnostics','Close'])});

  it('labels non-domain failures as root metadata',function(){const window=setup(),issue=window._setCloudIssue({code:'data-validation',safeIssue:{stage:'parse',field:'state',reason:'Stored data is not valid JSON.'}},'bootstrap');expect(issue.domain).toBeNull();window.openSyncDetails();expect(window.document.getElementById('modal-content').textContent).toContain('Root metadata')});

  it('does not render hostile paths, reasons, handlers, links, or markup',function(){const window=setup();window._setCloudIssue({code:'data-validation',safeIssue:{stage:'current-validation',domain:'debts',field:'state.debts[0].<img src=x onerror=alert(1)>',reason:'<button onclick=alert(1)>javascript:https://bad.test</button>'}},'refresh');window.openSyncDetails();const content=window.document.getElementById('modal-content'),text=content.textContent;expect(content.querySelector('img,a,style,script')).toBeNull();expect(content.querySelector('[onclick]')).toBeNull();expect(text).not.toContain('javascript:');expect(text).not.toContain('bad.test');expect(text).not.toContain('onerror');expect(text).toContain('debts')});

  it('redacts every schema map key from diagnostic fields',function(){const window=setup(),cases=[
    ['state.reading.sessions.read-private-42.status','state.reading.sessions.{key}.status'],
    ['state.study.sessions.study-private-42.minutes','state.study.sessions.{key}.minutes'],
    ['state.reviews.monthly.2026-11.month','state.reviews.monthly.{key}.month'],
    ['state.dailyCheckIns.2026-11-27.steps','state.dailyCheckIns.{key}.steps'],
    ['state.habits[0].logProvenance.2026-11-27.sources.workout:private','state.habits.{index}.logProvenance.{key}.sources.{key}']
  ];cases.forEach(function(item){const issue=window._safeValidationLocation(item[0]+': is invalid','current-validation');expect(issue.field).toBe(item[1]);expect(issue.field).not.toContain('private');expect(issue.field).not.toContain('2026-11')})});

  it('maps unknown root and nested identifiers to fixed schema templates',function(){const window=setup(),root=window._safeValidationLocation('state.private-user-42.token: leaked value','current-validation'),nested=window._safeValidationLocation('state.debts[0].account-private-42.secret: leaked value','current-validation');expect(root).toMatchObject({domain:null,field:'state',reason:'Stored data does not match the supported shape.'});expect(nested).toMatchObject({domain:'debts',field:'state.debts',reason:'Stored data does not match the supported shape.'});expect(JSON.stringify([root,nested])).not.toContain('private-42');expect(JSON.stringify([root,nested])).not.toContain('leaked value')});

  it('shows honest online and offline pending status copy',function(){const window=setup();window.document.getElementById('sync-status').textContent='';window.setSyncStatus=undefined;window.eval(source('js/state.js').split('function configureLifeHubAuthPersistence')[0]);window.setSyncStatus('saving');expect(window.document.getElementById('sync-status').textContent).toBe('Syncing changes');window.setSyncStatus('queued');expect(window.document.getElementById('sync-status').textContent).toBe('Queued offline')});
});
