import { Component, ElementRef, ViewChild, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { ChatStore } from './chat.store';
import { StreamScenario } from '../../core/agent.models';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './chat-page.html',
  styleUrl: './chat-page.scss',
})
export class ChatPage {
  protected readonly store = inject(ChatStore);
  protected readonly prompt = new FormControl('', { nonNullable: true });
  protected readonly hasPrompt = signal(false);
  protected readonly followsOutput = signal(true);
  protected readonly suggestions = [
    { title: 'Summarize a report', detail: 'Pull out key takeaways', icon: '▤' },
    { title: 'Analyze a trend', detail: 'Make sense of your data', icon: '▥' },
    { title: 'Draft an action plan', detail: 'Turn ideas into next steps', icon: '☷' },
  ];
  @ViewChild('messageViewport') private messageViewport?: ElementRef<HTMLElement>;
  private scrollFrame = 0;

  constructor() {
    const route = inject(ActivatedRoute);
    route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const sample = params.get('sample');
      if (params.has('new') || sample === 'empty') this.store.reset();
      if (sample === 'typing') {
        this.store.reset();
        this.store.sendPrompt('Show me the streaming state');
      }
      if (sample === 'error') {
        this.store.reset();
        this.store.sendPrompt('Simulate a response error', 'error');
      }
    });

    effect(() => {
      this.store.messages();
      this.store.isStreaming();
      if (this.followsOutput()) this.scheduleScroll();
    });
  }

  protected submit(prompt = this.prompt.value, scenario: StreamScenario = 'success'): void {
    if (!prompt.trim() || this.store.isStreaming()) return;
    this.store.sendPrompt(prompt, scenario);
    this.prompt.setValue('');
    this.hasPrompt.set(false);
  }

  protected handleSubmit(event: SubmitEvent): void {
    event.preventDefault();
    this.submit();
  }

  protected onPromptInput(): void {
    this.hasPrompt.set(Boolean(this.prompt.value.trim()));
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.submit();
    }
  }

  protected updateScrollPosition(event: Event): void {
    const element = event.target as HTMLElement;
    this.followsOutput.set(element.scrollHeight - element.scrollTop - element.clientHeight < 120);
  }

  protected retry(messageId: string): void {
    this.store.retryMessage(messageId);
  }

  private scheduleScroll(): void {
    cancelAnimationFrame(this.scrollFrame);
    this.scrollFrame = requestAnimationFrame(() => {
      const viewport = this.messageViewport?.nativeElement;
      if (viewport && this.followsOutput()) viewport.scrollTop = viewport.scrollHeight;
    });
  }
}