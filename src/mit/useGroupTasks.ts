import { useEffect } from 'react';
import { warnIfSet } from './proFeatureWarning';

// MIT module of hooks/useGroupTasks.ts: the MIT core has no grouping.

export function useGroupTasks(
	_ganttRef: unknown,
	_prevGroupConfigRef: unknown,
	groupConfig: unknown,
	_onUngroup?: (gantt: any) => void
): void {
	useEffect(() => {
		warnIfSet("groupTasks", groupConfig);
	}, [groupConfig]);
}

export function shouldGroupTasks(_groupConfig: unknown, _prevGroupConfigRef: unknown): boolean {
	return false;
}

export function preventTaskDisplay(_gantt: unknown, callback: () => void): void {
	callback();
}

export function applyGroupTasks(_gantt: unknown, _groupConfig: unknown, _prevGroupConfigRef: unknown, _onUngroup?: (gantt: any) => void): void {
	// the warning comes from useGroupTasks
}
