import { useState, useEffect } from 'react';
import { ReactGanttRef } from '../types/types';

export interface SelectionState {
	selectedId: string | number | null;
}

/**
 * Track the currently selected task in the gantt chart.
 * Subscribes to selection change events automatically.
 */
export function useSelection(ganttRef: React.RefObject<ReactGanttRef | null>): SelectionState {
	const [selectedId, setSelectedId] = useState<string | number | null>(null);

	useEffect(() => {
		const gantt = ganttRef.current?.instance;
		if (!gantt) return;

		const current = gantt.getSelectedId();
		setSelectedId(current || null);

		const eventIds: string[] = [];
		try {
			eventIds.push(gantt.attachEvent('onTaskSelected', (id: string | number) => {
				setSelectedId(id);
				return true;
			}));
		} catch {}
		try {
			eventIds.push(gantt.attachEvent('onTaskUnselected', () => {
				setSelectedId(null);
				return true;
			}));
		} catch {}

		return () => {
			for (const id of eventIds) {
				try { gantt.detachEvent(id); } catch {}
			}
		};
	}, [ganttRef]);

	return { selectedId };
}
