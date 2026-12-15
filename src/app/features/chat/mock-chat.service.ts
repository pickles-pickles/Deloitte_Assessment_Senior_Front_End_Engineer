import { Injectable } from '@angular/core';
import { Observable, concatMap, from, map, switchMap, throwError, timer } from 'rxjs';
import { StreamScenario, TextChunk } from '../../core/agent.models';

@Injectable({ providedIn: 'root' })
export class MockChatService {
  streamResponse(prompt: string, scenario: StreamScenario = 'success'): Observable<TextChunk> {
    if (scenario === 'error') {
      return timer(320).pipe(switchMap(() => throwError(() => new Error('Mock response failed'))));
    }

    const response = `Here is a concise starting point for “${prompt}”. I’ll organize the key findings, explain the most relevant context, and suggest practical next steps. This response is simulated for the prototype; no data is sent or saved.`;
    const tokens = response.match(/\S+\s*/g) ?? [response];
    return from(tokens).pipe(
      concatMap((text, index) => timer(24).pipe(map(() => ({ index, text })))),
    );
  }
}