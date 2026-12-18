import { useState, useCallback, useEffect, useRef } from 'react';
import { isEqual } from 'lodash-es';
import { GanttStatic, ZoomLevel } from 'dhtmlx-gantt';
import { ReactGanttRef } from '../types/types';

export interface ZoomState {
	currentLevel: string;
	levels: ZoomLevel[];
	zoomIn(): void;
	zoomOut(): void;
	setLevel(name: string): void;
}

const DEFAULT_ZOOM_LEVELS: ZoomLevel[] = [
	{
		name: 'day',
		label: 'Day',
		scale_height: 60,
		min_column_width: 70,
		scales: [
			{ unit: 'day', step: 1, format: '%d %M' },
			{ unit: 'hour', step: 1, format: '%H:%i' },
		],
	},
	{
		name: 'week',
		label: 'Week',
		scale_height: 60,
		min_column_width: 70,
		scales: [
			{ unit: 'month', step: 1, format: '%F %Y' },
			{ unit: 'week', step: 1, format: 'Week %W' },
		],
	},
	{
		name: 'month',
		label: 'Month',
		scale_height: 60,
		min_column_width: 70,
		scales: [
			{ unit: 'year', step: 1, format: '%Y' },
			{ unit: 'month', step: 1, format: '%M' },
		],
	},
	{
		name: 'quarter',
		label: 'Quarter',
		scale_height: 60,
		min_column_width: 90,
		scales: [
			{ unit: 'year', step: 1, format: '%Y' },
			{ unit: 'quarter', step: 1, format: 'Q%q' },
		],
	},
	{
		name: 'year',
		label: 'Year',
		scale_height: 60,
		min_column_width: 90,
		scales: [
			{ unit: 'year', step: 5, format: '%Y' },
			{ unit: 'year', step: 1, format: '%Y' },
		],
	},
];

function getGantt(ganttRef: React.RefObject<ReactGanttRef | null>): GanttStatic | null {
	const gantt = ganttRef.current?.instance;
	return gantt?.ext?.zoom ? gantt : null;
}

/** the levels the chart currently works with, or null while the extension is not initialized yet */
function getAppliedLevels(gantt: GanttStatic): ZoomLevel[] | null {
	try {
		const applied = gantt.ext.zoom.getLevels();
		return Array.isArray(applied) ? applied : null;
	} catch {
		return null;
	}
}

function getCurrentLevelName(gantt: GanttStatic): string {
	const applied = getAppliedLevels(gantt);
	if (!applied) {
		return '';
	}
	return applied[gantt.ext.zoom.getCurrentLevel()]?.name ?? '';
}

/**
 * Picks the level that should stay active after the set of levels has been replaced:
 * the level with the same name when it still exists, otherwise the closest zoom depth.
 * Returns undefined for the very first initialization so that `zoom.activeLevelIndex`
 * from the gantt config keeps working.
 */
function resolveActiveLevelIndex(
	gantt: GanttStatic,
	appliedLevels: ZoomLevel[] | null,
	nextLevels: ZoomLevel[]
): number | undefined {
	if (!appliedLevels) {
		return undefined;
	}
	const currentIndex = gantt.ext.zoom.getCurrentLevel();
	const currentName = appliedLevels[currentIndex]?.name;
	const sameLevel = currentName
		? nextLevels.findIndex((level) => level.name === currentName)
		: -1;
	if (sameLevel !== -1) {
		return sameLevel;
	}
	return Math.min(Math.max(currentIndex, 0), nextLevels.length - 1);
}

/**
 * Pushes the level definitions into the zoom extension and returns the levels that are
 * in effect afterwards. Re-initializing the extension is the supported way of replacing
 * its levels, so the init settings coming from `config.zoom` (wheel trigger, column
 * limits, zoom-to-fit) are carried over.
 */
function applyZoomLevels(gantt: GanttStatic, requestedLevels?: ZoomLevel[]): ZoomLevel[] {
	const appliedLevels = getAppliedLevels(gantt);
	const zoomConfig = gantt.config.zoom;
	// the hook owns the levels only when it was given some - otherwise whatever the chart
	// is already configured with (config.zoom, a manual zoom.init call) is left alone
	const nextLevels: ZoomLevel[] =
		requestedLevels || zoomConfig?.levels || appliedLevels || DEFAULT_ZOOM_LEVELS;

	if (!nextLevels.length || (appliedLevels && isEqual(appliedLevels, nextLevels))) {
		return appliedLevels || nextLevels;
	}

	const initConfig = { ...zoomConfig, levels: nextLevels };
	const activeLevelIndex = resolveActiveLevelIndex(gantt, appliedLevels, nextLevels);
	if (activeLevelIndex !== undefined) {
		initConfig.activeLevelIndex = activeLevelIndex;
	}
	gantt.ext.zoom.init(initConfig);

	return nextLevels;
}

/**
 * Keeps one array reference while the level definitions stay deep equal, so that a parent
 * re-render which rebuilds the array inline does not reset the zoom extension.
 */
function useStableLevels(levels?: ZoomLevel[]): ZoomLevel[] | undefined {
	const stableLevels = useRef<ZoomLevel[] | undefined>(levels);
	if (levels !== stableLevels.current && !isEqual(levels, stableLevels.current)) {
		stableLevels.current = levels;
	}
	return stableLevels.current;
}

/**
 * Manage zoom levels and track the current zoom state.
 * Initializes the zoom extension if not already initialized and re-applies the levels
 * when their definition changes.
 * Subscribes to zoom change events automatically.
 */
export function useZoom(
	ganttRef: React.RefObject<ReactGanttRef | null>,
	levels?: ZoomLevel[]
): ZoomState {
	const requestedLevels = useStableLevels(levels);

	const [currentLevel, setCurrentLevel] = useState('');
	const [resolvedLevels, setResolvedLevels] = useState<ZoomLevel[]>(DEFAULT_ZOOM_LEVELS);

	useEffect(() => {
		const gantt = getGantt(ganttRef);
		if (!gantt) return;

		setResolvedLevels(applyZoomLevels(gantt, requestedLevels));
		setCurrentLevel(getCurrentLevelName(gantt));

		// the extension becomes eventable on its first init, so it is subscribed to after
		// the levels have been applied
		let zoomEventId: string | undefined;
		try {
			zoomEventId = gantt.ext.zoom.attachEvent('onAfterZoom', () => {
				setCurrentLevel(getCurrentLevelName(gantt));
				return true;
			});
		} catch {}

		return () => {
			if (zoomEventId) {
				try { gantt.ext.zoom.detachEvent(zoomEventId); } catch {}
			}
		};
	}, [ganttRef, requestedLevels]);

	const zoomIn = useCallback(() => {
		const gantt = getGantt(ganttRef);
		if (!gantt) return;
		gantt.ext.zoom.zoomIn();
		setCurrentLevel(getCurrentLevelName(gantt));
	}, [ganttRef]);

	const zoomOut = useCallback(() => {
		const gantt = getGantt(ganttRef);
		if (!gantt) return;
		gantt.ext.zoom.zoomOut();
		setCurrentLevel(getCurrentLevelName(gantt));
	}, [ganttRef]);

	const setLevel = useCallback((name: string) => {
		const gantt = getGantt(ganttRef);
		if (!gantt) return;
		gantt.ext.zoom.setLevel(name);
		setCurrentLevel(getCurrentLevelName(gantt));
	}, [ganttRef]);

	return {
		currentLevel,
		levels: requestedLevels || resolvedLevels,
		zoomIn,
		zoomOut,
		setLevel,
	};
}
