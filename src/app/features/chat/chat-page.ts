import { afterRenderEffect, Component, ElementRef, OnDestroy, ViewChild, inject, signal } from '@angular/core';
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
export class ChatPage implements OnDestroy {
  protected readonly store = inject(ChatStore);
  protected readonly prompt = new FormControl('', { nonNullable: true });
  protected readonly hasPrompt = signal(false);
  protected readonly followsOutput = signal(true);
  protected readonly suggestions = [
    { title: 'Summarize a report', detail: 'Pull out key takeaways', icon: 'report' },
    { title: 'Analyze a trend', detail: 'Make sense of your data', icon: 'chart' },
    { title: 'Draft an action plan', detail: 'Turn ideas into next steps', icon: 'list' },
  ];
  @ViewChild('messageViewport') private messageViewport?: ElementRef<HTMLElement>;
  private scrollFrame: number | null = null;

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

    afterRenderEffect(() => {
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
    const isAtBottom = element.scrollHeight - element.scrollTop - element.clientHeight < 120;
    const wasFollowing = this.followsOutput();
    this.followsOutput.set(isAtBottom);
    if (isAtBottom && !wasFollowing) this.scheduleScroll();
  }

  protected scrollToLatest(): void {
    this.followsOutput.set(true);
    this.scheduleScroll();
  }

  protected retry(messageId: string): void {
    this.store.retryMessage(messageId);
  }

  private scheduleScroll(): void {
    if (this.scrollFrame !== null) return;
    this.scrollFrame = requestAnimationFrame(() => {
      this.scrollFrame = null;
      const viewport = this.messageViewport?.nativeElement;
      if (!viewport || !this.followsOutput()) return;
      const distanceFromBottom = viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop;
      if (distanceFromBottom > 0) {
        viewport.scrollTop = viewport.scrollHeight;
      }
    });
  }

  ngOnDestroy(): void {
    if (this.scrollFrame !== null) cancelAnimationFrame(this.scrollFrame);
  }
}