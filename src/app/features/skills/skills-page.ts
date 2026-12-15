import { Component, effect, inject } from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AgentSkill } from '../../core/agent.models';
import { ToastHost } from '../../shared/toast/toast-host';
import { ToastService } from '../../shared/toast/toast.service';
import { SkillsStore } from './skills.store';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, ToastHost],
  templateUrl: './skills-page.html',
  styleUrl: './skills-page.scss',
})
export class SkillsPage {
  protected readonly store = inject(SkillsStore);
  private readonly toast = inject(ToastService);
  protected readonly activeControls = new FormArray<FormControl<boolean>>([]);
  protected readonly createForm = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(60)] }),
    instructions: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(1000)] }),
    simulateFailure: new FormControl(false, { nonNullable: true }),
  });

  constructor() {
    effect(() => {
      const skills = this.store.skills();
      this.activeControls.clear({ emitEvent: false });
      skills.forEach((skill: AgentSkill) => this.activeControls.push(new FormControl(skill.active, { nonNullable: true }), { emitEvent: false }));
    });
  }

  protected toggleSkill(skill: AgentSkill, index: number): void {
    this.store.setActive(skill.id, this.activeControls.at(index).value);
  }

  protected saveSkill(): void {
    const { name, instructions, simulateFailure } = this.createForm.controls;
    const trimmedName = name.value.trim();
    const trimmedInstructions = instructions.value.trim();
    if (!trimmedName || !trimmedInstructions) {
      this.createForm.markAllAsTouched();
      return;
    }

    const skill: AgentSkill = {
      id: crypto.randomUUID(),
      name: trimmedName,
      description: trimmedInstructions,
      instructions: trimmedInstructions,
      active: true,
      builtIn: false,
      createdAt: Date.now(),
    };
    this.store.saveSkill(skill, simulateFailure.value).subscribe((saved: AgentSkill | null) => {
      if (saved) {
        this.createForm.reset();
        this.toast.show('Skill saved for this session.', undefined, undefined, 'success');
      } else {
        this.toast.show('Skill wasn’t saved. Your changes are still in the form.', 'Retry save', () => {
          this.createForm.controls.simulateFailure.setValue(false);
          this.saveSkill();
        }, 'error');
      }
    });
  }
}