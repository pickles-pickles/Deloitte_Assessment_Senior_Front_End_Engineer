import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { EMPTY, catchError, last, tap } from 'rxjs';
import { ChatMessage, StreamScenario } from '../../core/agent.models';
import { MockChatService } from './mock-chat.service';

interface ChatState {
  readonly messages: readonly ChatMessage[];
  readonly isStreaming: boolean;
  readonly error: string | null;
}

const initialState: ChatState = { messages: [], isStreaming: false, error: null };

export const ChatStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed(({ messages }) => ({ messageCount: computed(() => messages().length) })),
  withMethods((store, chatApi = inject(MockChatService)) => {
    const streamPrompt = (rawPrompt: string, scenario: StreamScenario): void => {
      const prompt = rawPrompt.trim();
      if (!prompt || store.isStreaming()) return;

      const now = Date.now();
      const responseId = crypto.randomUUID();
      const userMessage: ChatMessage = {
        id: crypto.randomUUID(), role: 'user', text: prompt, status: 'complete', createdAt: now,
      };
      const responseMessage: ChatMessage = {
        id: responseId, role: 'assistant', text: '', status: 'streaming', createdAt: now,
      };
      patchState(store, { messages: [...store.messages(), userMessage, responseMessage], isStreaming: true, error: null });

      chatApi.streamResponse(prompt, scenario).pipe(
        tap((chunk) => patchState(store, (state) => ({
          messages: state.messages.map((message) => message.id === responseId
            ? { ...message, text: message.text + chunk.text }
            : message),
        }))),
        last(),
        tap(() => patchState(store, (state) => ({
          messages: state.messages.map((message) => message.id === responseId
            ? { ...message, status: 'complete' }
            : message),
          isStreaming: false,
        }))),
        catchError(() => {
          const error = 'The response could not be completed. Try again.';
          patchState(store, (state) => ({
            messages: state.messages.map((message) => message.id === responseId
              ? { ...message, text: error, status: 'error' }
              : message),
            isStreaming: false,
            error,
          }));
          return EMPTY;
        }),
      ).subscribe();
    };

    return {
      sendPrompt: (prompt: string, scenario: StreamScenario = 'success') => streamPrompt(prompt, scenario),
      retryMessage: (messageId: string) => {
        const messages = store.messages();
        const index = messages.findIndex((message) => message.id === messageId);
        const prompt = messages.slice(0, index).reverse().find((message) => message.role === 'user');
        if (prompt) streamPrompt(prompt.text, 'success');
      },
      reset: () => patchState(store, initialState),
    };
  }),
);