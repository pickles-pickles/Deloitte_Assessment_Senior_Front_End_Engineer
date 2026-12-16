import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ChatMessage } from '../../core/agent.models';
import { ChatStore } from './chat.store';
import { ChatPage } from './chat-page';

describe('ChatPage auto-scroll', () => {
  let fixture: ComponentFixture<ChatPage>;
  let messages: ReturnType<typeof signal<readonly ChatMessage[]>>;
  let isStreaming: ReturnType<typeof signal<boolean>>;
  let viewport: HTMLElement;
  let scrollHeight: number;
  let scrollTop: number;
  let scrollTopWrites: number;
  let animationFrames: FrameRequestCallback[];
  let retryMessage: jasmine.Spy;

  const runAnimationFrames = (): void => {
    animationFrames.splice(0).forEach((callback) => callback(0));
  };

  const userMessage: ChatMessage = {
    id: 'user-1', role: 'user', text: 'Summarize this report', status: 'complete', createdAt: 1,
  };
  const assistantMessage: ChatMessage = {
    id: 'assistant-1', role: 'assistant', text: 'A streamed summary', status: 'streaming', createdAt: 1,
  };

  beforeEach(async () => {
    messages = signal<readonly ChatMessage[]>([]);
    isStreaming = signal(false);
    retryMessage = jasmine.createSpy('retryMessage');
    const store = {
      messages,
      isStreaming,
      sendPrompt: jasmine.createSpy('sendPrompt'),
      retryMessage,
      reset: jasmine.createSpy('reset'),
    };

    await TestBed.configureTestingModule({
      imports: [ChatPage],
      providers: [provideRouter([]), { provide: ChatStore, useValue: store }],
    }).compileComponents();

    animationFrames = [];
    spyOn(window, 'requestAnimationFrame').and.callFake((callback: FrameRequestCallback) => {
      animationFrames.push(callback);
      return animationFrames.length;
    });
    spyOn(window, 'cancelAnimationFrame');

    fixture = TestBed.createComponent(ChatPage);
    fixture.detectChanges();
    messages.set([userMessage, assistantMessage]);
    isStreaming.set(true);
    fixture.detectChanges();
    viewport = fixture.nativeElement.querySelector('.conversation') as HTMLElement;
    scrollHeight = 600;
    scrollTop = 0;
    scrollTopWrites = 0;
    Object.defineProperty(viewport, 'scrollHeight', { configurable: true, get: () => scrollHeight });
    Object.defineProperty(viewport, 'clientHeight', { configurable: true, value: 240 });
    Object.defineProperty(viewport, 'scrollTop', {
      configurable: true,
      get: () => scrollTop,
      set: (value: number) => {
        scrollTop = Math.min(value, scrollHeight - 240);
        scrollTopWrites += 1;
      },
    });
    runAnimationFrames();
  });

  afterEach(() => fixture.destroy());

  it('pins to the bottom as streamed content grows', () => {
    scrollHeight = 820;
    messages.set([userMessage, { ...assistantMessage, text: 'A longer streamed summary' }]);
    fixture.detectChanges();
    runAnimationFrames();

    expect(scrollHeight - viewport.scrollTop - viewport.clientHeight).toBe(0);
    expect(fixture.nativeElement.querySelector('.jump-to-latest')).toBeNull();
  });

  it('pauses scrolling when the user reads older messages', () => {
    viewport.scrollTop = 100;
    viewport.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.jump-to-latest')).not.toBeNull();

    const scrollTopBeforeChunk = viewport.scrollTop;
    scrollHeight = 940;
    messages.set([userMessage, { ...assistantMessage, text: 'More streamed content' }]);
    fixture.detectChanges();
    runAnimationFrames();

    expect(viewport.scrollTop).toBe(scrollTopBeforeChunk);
  });

  it('does not jump to a newly appended message while the user is browsing older content', () => {
    viewport.scrollTop = 100;
    viewport.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    const scrollTopBeforeMessage = viewport.scrollTop;
    scrollHeight = 920;
    messages.set([
      userMessage,
      assistantMessage,
      { id: 'user-2', role: 'user', text: 'A new prompt', status: 'complete', createdAt: 2 },
    ]);
    fixture.detectChanges();
    runAnimationFrames();

    expect(viewport.scrollTop).toBe(scrollTopBeforeMessage);
    expect(fixture.nativeElement.querySelector('.jump-to-latest')).not.toBeNull();
  });

  it('avoids redundant scroll writes during multiple streamed updates', () => {
    viewport.scrollTop = 100;
    const writesBeforeChunks = scrollTopWrites;

    messages.set([userMessage, { ...assistantMessage, text: 'First chunk' }]);
    fixture.detectChanges();
    messages.set([userMessage, { ...assistantMessage, text: 'First chunk and another' }]);
    fixture.detectChanges();

    runAnimationFrames();
    expect(scrollHeight - viewport.scrollTop - viewport.clientHeight).toBe(0);
    expect(scrollTopWrites - writesBeforeChunks).toBe(1);
  });

  it('resumes scrolling when manual scrolling returns within the bottom threshold', () => {
    viewport.scrollTop = 100;
    viewport.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    viewport.scrollTop = 320;
    viewport.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    runAnimationFrames();

    expect(fixture.nativeElement.querySelector('.jump-to-latest')).toBeNull();
    expect(scrollHeight - viewport.scrollTop - viewport.clientHeight).toBe(0);
  });

  it('scrolls immediately and resumes following when Scroll to latest is clicked', () => {
    viewport.scrollTop = 100;
    viewport.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('.jump-to-latest') as HTMLButtonElement;
    expect(button.textContent).toContain('Scroll to latest');
    button.click();
    runAnimationFrames();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.jump-to-latest')).toBeNull();
    expect(scrollHeight - viewport.scrollTop - viewport.clientHeight).toBe(0);
    expect(fixture.nativeElement.querySelector('.jump-to-latest')).toBeNull();
  });

  it('renders the response error panel and retains retry behavior', () => {
    messages.set([
      userMessage,
      { ...assistantMessage, text: "Couldn't generate a response", status: 'error' },
    ]);
    fixture.detectChanges();

    const panel = fixture.nativeElement.querySelector('.error-panel') as HTMLElement;
    expect(panel.textContent).toContain("Couldn't generate a response");
    expect(panel.textContent).toContain('Your message is still in the conversation. Try again to get a response.');
    const userBubble = fixture.nativeElement.querySelector('.from-user .message-bubble') as HTMLElement;
    expect(userBubble.querySelector('.message-author')?.textContent).toBe('You');
    expect(getComputedStyle(userBubble).borderRadius).toBe('13px');
    const retryButton = panel.querySelector('.retry-button') as HTMLButtonElement;
    expect(getComputedStyle(retryButton).width).not.toBe('0px');
    retryButton.click();
    expect(retryMessage).toHaveBeenCalledWith('assistant-1');
  });

  it('shows the AI typing indicator only while the assistant response is streaming', () => {
    const indicator = fixture.nativeElement.querySelector('.typing-indicator') as HTMLElement;
    expect(indicator).not.toBeNull();
    expect(indicator.getAttribute('role')).toBe('status');
    expect(indicator.textContent).toContain('AI is typing...');
    expect(indicator.querySelectorAll('.typing-dots span').length).toBe(3);
    expect(fixture.nativeElement.querySelector('.from-assistant .message-author')?.textContent).toBe('AI assistant');

    messages.set([userMessage, { ...assistantMessage, status: 'complete' }]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.typing-indicator')).toBeNull();
  });
});