import { useEffect } from 'react';
import { warnIfSet } from './proFeatureWarning';
export type { ResourceFilter } from '../hooks/resourceFilterType';

// MIT module of hooks/useResourcesFilters.tsx: the MIT core has no resource store.

export function useResourceFilters(
	_ganttRef: unknown,
	_prevResourceFilterRef: unknown,
	filter: unknown,
	_debounceRender: () => void
): void {
	useEffect(() => {
		warnIfSet("resourceFilter", filter);
	}, [filter]);
}
