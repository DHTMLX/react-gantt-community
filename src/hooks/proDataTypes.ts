// The interface of hooks/proData.ts, which the MIT build replaces with src/mit/proData.ts.

export interface ProDataRefs {
	prevResourcesRef: { current: any };
	prevResourceAssignmentsRef: { current: any };
	prevBaselinesRef: { current: any };
}

export interface ProDataProps {
	resources: any[];
	resourceAssignments: any[];
	baselines: any[];
}

export interface ProDataUpdate {
	/** A PRO prop changed: useData runs, and renders when the tasks and links did not change. */
	changed: boolean;
	/** Records the props and writes the changed PRO stores. useData calls it before it parses tasks and links. */
	apply(gantt: any): void;
}
