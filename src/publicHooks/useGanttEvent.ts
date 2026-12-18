import { useEffect, useRef } from 'react';
import { ReactGanttRef } from '../types/types';

interface Eventable {
	attachEvent(event: string, handler: (...args: any[]) => any): string;
	detachEvent(id: string): void;
}

export interface UseGanttEventOptions {
	/** Accessor that resolves the event target from the gantt instance.
	 *  Use for extension, datastore, or UI module events:
	 *    target: (gantt) => gantt.ext.zoom
	 *    target: (gantt) => gantt.getDatastore('resource')
	 *  When omitted, events attach to the gantt instance itself.
	 */
	target?: (gantt: any) => Eventable | undefined;
}

/**
 * Subscribe to a gantt event with automatic lifecycle management.
 * Attaches on mount, detaches on unmount.
 *
 * Works with the main gantt instance, extensions, datastores,
 * and any object implementing attachEvent/detachEvent.
 *
 * If the event or target is not available (e.g. plugin not enabled),
 * the hook silently does nothing.
 */
export function useGanttEvent(
	ganttRef: React.RefObject<ReactGanttRef | null>,
	eventName: string,
	handler: (...args: any[]) => any,
	options?: UseGanttEventOptions
) {
	const handlerRef = useRef(handler);
	handlerRef.current = handler;

	const targetRef = useRef(options?.target);
	targetRef.current = options?.target;

	useEffect(() => {
		const gantt = ganttRef.current?.instance;
		if (!gantt) return;

		let eventId: string | undefined;
		let detachTarget: Eventable | undefined;
		try {
			const target: Eventable | undefined = targetRef.current
				? targetRef.current(gantt)
				: gantt;
			if (!target?.attachEvent) return;

			eventId = target.attachEvent(eventName, (...args: any[]) =>
				handlerRef.current(...args)
			);
			detachTarget = target;
		} catch {
			return;
		}

		return () => {
			if (!eventId || !detachTarget) return;
			try {
				detachTarget.detachEvent(eventId);
			} catch {
				// gantt may already be destroyed
			}
		};
	}, [ganttRef, eventName]);
}
