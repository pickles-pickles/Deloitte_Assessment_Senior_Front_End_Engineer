import { Routes } from '@angular/router';

export const routes: Routes = [
	{ path: '', pathMatch: 'full', redirectTo: 'chat' },
	{ path: 'chat', loadComponent: () => import('./features/chat/chat-page').then((module) => module.ChatPage) },
	{ path: 'skills', loadComponent: () => import('./features/skills/skills-page').then((module) => module.SkillsPage) },
	{ path: 'design', loadComponent: () => import('./features/design-system/design-system-page').then((module) => module.DesignSystemPage) },
	{ path: '**', redirectTo: 'chat' },
];
