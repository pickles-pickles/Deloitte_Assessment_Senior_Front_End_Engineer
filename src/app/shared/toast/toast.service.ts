import { Injectable, signal } from '@angular/core';

export type ToastTone = 'default' | 'success' | 'error';

export interface ToastMessage {
  readonly text: string;
  readonly actionLabel?: string;
  readonly action?: () => void;
  readonly tone: ToastTone;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly message = signal<ToastMessage | null>(null);
  private timeoutId: ReturnType<typeof setTimeout> | undefined;

  show(text: string, actionLabel?: string, action?: () => void, tone: ToastTone = 'default'): void {
    if (this.timeoutId) clearTimeout(this.timeoutId);
    this.message.set({ text, actionLabel, action, tone });
    this.timeoutId = setTimeout(() => this.dismiss(), 6000);
  }

  dismiss(): void {
    if (this.timeoutId) clearTimeout(this.timeoutId);
    this.message.set(null);
  }
}