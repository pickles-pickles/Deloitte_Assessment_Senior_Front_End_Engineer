import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { Observable, catchError, finalize, of, tap } from 'rxjs';
import { AgentSkill, INITIAL_SKILLS } from '../../core/agent.models';
import { SkillsApiService } from './skills-api.service';

interface SkillsState {
  readonly skills: readonly AgentSkill[];
  readonly isSaving: boolean;
}

const initialState: SkillsState = { skills: INITIAL_SKILLS, isSaving: false };

export const SkillsStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed(({ skills }) => ({ activeCount: computed(() => skills().filter((skill) => skill.active).length) })),
  withMethods((store, api = inject(SkillsApiService)) => ({
    setActive(id: string, active: boolean): void {
      api.setActive(id, active);
      patchState(store, (state) => ({
        skills: state.skills.map((skill) => skill.id === id ? { ...skill, active } : skill),
      }));
    },
    saveSkill(skill: AgentSkill, shouldFail = false): Observable<AgentSkill | null> {
      if (store.isSaving()) return of(null);
      patchState(store, (state) => ({ skills: [...state.skills, skill], isSaving: true }));
      return api.create(skill, shouldFail).pipe(
        tap((saved) => patchState(store, (state) => ({
          skills: state.skills.map((item) => item.id === saved.id ? saved : item),
        }))),
        catchError(() => {
          patchState(store, { skills: api.getServerSkills() });
          return of(null);
        }),
        finalize(() => patchState(store, { isSaving: false })),
      );
    },
  })),
);