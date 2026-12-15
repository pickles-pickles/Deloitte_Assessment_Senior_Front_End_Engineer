import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ChatStore } from './chat.store';
import { MockChatService } from './mock-chat.service';

describe('ChatStore', () => {
  let chatApi: jasmine.SpyObj<MockChatService>;

  beforeEach(() => {
    chatApi = jasmine.createSpyObj<MockChatService>('MockChatService', ['streamResponse']);
    TestBed.configureTestingModule({ providers: [ChatStore, { provide: MockChatService, useValue: chatApi }] });
  });

  it('appends a user message and accumulates streamed text on a stable response item', () => {
    chatApi.streamResponse.and.returnValue(of({ index: 0, text: 'First ' }, { index: 1, text: 'answer.' }));
    const store = TestBed.inject(ChatStore);

    store.sendPrompt('  Show summary  ');

    expect(chatApi.streamResponse).toHaveBeenCalledWith('Show summary', 'success');
    expect(store.messages().length).toBe(2);
    expect(store.messages()[0].text).toBe('Show summary');
    expect(store.messages()[1].text).toBe('First answer.');
    expect(store.messages()[1].status).toBe('complete');
    expect(store.isStreaming()).toBeFalse();
    expect(store.messageCount()).toBe(2);
  });

  it('marks a failed response retryable and clears the streaming state', () => {
    chatApi.streamResponse.and.returnValue(throwError(() => new Error('offline')));
    const store = TestBed.inject(ChatStore);

    store.sendPrompt('Try a report', 'error');

    expect(store.messages()[1].status).toBe('error');
    expect(store.messages()[1].text).toBe("Couldn't generate a response");
    expect(store.error()).not.toBeNull();
    expect(store.isStreaming()).toBeFalse();
  });
});