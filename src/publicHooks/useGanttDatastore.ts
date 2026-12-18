import { useMemo } from 'react';
import { ReactGanttRef } from '../types/types';

export function useGanttDatastore<T>(ganttRef: React.RefObject<ReactGanttRef | null>, storeName: string) {
	return useMemo(() => {

		function getStore() {
			const gantt = ganttRef.current?.instance;
			return gantt ? gantt.getDatastore(storeName) : null;
		}

		return {
			getItem: (id: string | number): T => {
				return (getStore()?.getItem(id)) as T;
			},
			getItems: (): T[] => {
				return (getStore()?.getItems() || []) as T[];
			},
			hasChild: (id: string | number): boolean => {
				return !!getStore()?.hasChild(id);
			},
			getChildren: (id: string | number): (string | number)[] => {
				return (getStore()?.getChildren(id) || []) as (string | number)[];
			},
			eachItem: (callback: (item: T) => void): void => {
				const store = getStore();
				if (store?.eachItem) {
					store.eachItem(callback);
				}
			},
			find: (filter: (item: T) => boolean): T[] => {
				const store = getStore();
				if (store?.find) {
					return store.find(filter) as T[];
				}
				return [];
			},
			count: (): number => {
				const store = getStore();
				return store?.count() || 0;
			},
			exists: (id: string | number): boolean => {
				const store = getStore();
				return !!store?.exists(id);
			}
		};
	}, [ganttRef, storeName]);
}
