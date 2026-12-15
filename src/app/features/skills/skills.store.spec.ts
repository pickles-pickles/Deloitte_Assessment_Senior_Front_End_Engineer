import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { mergeMap, of, throwError, timer } from 'rxjs';
import { AgentSkill, INITIAL_SKILLS } from '../../core/agent.models';
import { SkillsApiService } from './skills-api.service';
import { SkillsStore } from './skills.store';

describe('SkillsStore', () => {
  let api: jasmine.SpyObj<SkillsApiService>;

  beforeEach(() => {
    api = jasmine.createSpyObj<SkillsApiService>('SkillsApiService', ['create', 'getServerSkills', 'setActive']);
    api.getServerSkills.and.returnValue(INITIAL_SKILLS.map((skill) => ({ ...skill })));
    TestBed.configureTestingModule({ providers: [SkillsStore, { provide: SkillsApiService, useValue: api }] });
  });

  it('computes active skills and updates the mock server when toggled', () => {
    const store = TestBed.inject(SkillsStore);
    expect(store.activeCount()).toBe(2);

    store.setActive('report-summary', false);

    expect(api.setActive).toHaveBeenCalledWith('report-summary', false);
    expect(store.activeCount()).toBe(1);
  });

  it('shows an optimistic skill immediately and rolls back to server state on failure', fakeAsync(() => {
    const customSkill: AgentSkill = {
      id: 'custom-briefing', name: 'Executive briefing', description: 'Lead with the decision.',
      instructions: 'Lead with the decision.', active: true, builtIn: false, createdAt: 1,
    };
    api.create.and.returnValue(timer(20).pipe(mergeMap(() => throwError(() => new Error('offline')))));
    const store = TestBed.inject(SkillsStore);
    let result: AgentSkill | null | undefined;

    store.saveSkill(customSkill, true).subscribe((saved) => result = saved);
    expect(store.skills().some((skill) => skill.id === customSkill.id)).toBeTrue();
    expect(store.isSaving()).toBeTrue();

    tick(20);

    expect(result).toBeNull();
    expect(store.skills().map((skill) => skill.id)).toEqual(INITIAL_SKILLS.map((skill) => skill.id));
    expect(store.activeCount()).toBe(2);
    expect(store.isSaving()).toBeFalse();
  }));

  it('keeps a successfully saved skill in state', fakeAsync(() => {
    const customSkill: AgentSkill = {
      id: 'custom-briefing', name: 'Executive briefing', description: 'Lead with the decision.',
      instructions: 'Lead with the decision.', active: true, builtIn: false, createdAt: 1,
    };
    api.create.and.returnValue(timer(20).pipe(mergeMap(() => of(customSkill))));
    const store = TestBed.inject(SkillsStore);

    store.saveSkill(customSkill).subscribe();
    tick(20);

    expect(store.skills().some((skill) => skill.id === customSkill.id)).toBeTrue();
    expect(store.activeCount()).toBe(3);
  }));
});