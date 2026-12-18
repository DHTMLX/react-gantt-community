import { useEffect } from 'react';
import { warnIfSet } from './proFeatureWarning';

// MIT module of hooks/useMarkers.ts: the MIT core has no markers.

export function applyMarkers(_gantt: unknown, _markers: unknown, _prevMarkersRef: unknown): void {
	// the warning comes from useMarkers
}

export function useMarkers(
	_ganttRef: unknown,
	_prevMarkersRef: unknown,
	markers: unknown,
	_debounceRender: () => void
): void {
	useEffect(() => {
		warnIfSet("markers", markers);
	}, [markers]);
}
