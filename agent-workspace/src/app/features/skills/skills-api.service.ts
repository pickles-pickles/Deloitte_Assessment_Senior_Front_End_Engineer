import { Injectable } from '@angular/core';
import { Observable, mergeMap, of, throwError, timer } from 'rxjs';
import { AgentSkill, INITIAL_SKILLS } from '../../core/agent.models';

@Injectable({ providedIn: 'root' })
export class SkillsApiService {
  private serverSkills: AgentSkill[] = INITIAL_SKILLS.map((skill) => ({ ...skill }));

  getServerSkills(): AgentSkill[] {
    return this.serverSkills.map((skill) => ({ ...skill }));
  }

  create(skill: AgentSkill, shouldFail: boolean): Observable<AgentSkill> {
    return timer(360).pipe(mergeMap(() => {
      if (shouldFail) return throwError(() => new Error('Mock skill save failed'));
      this.serverSkills = [...this.serverSkills, { ...skill }];
      return of(skill);
    }));
  }

  setActive(id: string, active: boolean): void {
    this.serverSkills = this.serverSkills.map((skill) => skill.id === id ? { ...skill, active } : skill);
  }
}