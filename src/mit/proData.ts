import { warnIfSet } from './proFeatureWarning';
import type { ProDataRefs, ProDataProps, ProDataUpdate } from '../hooks/proDataTypes';

// MIT module of hooks/proData.ts: the MIT core has no resource, assignment or baseline store.
// useData calls it from its effect, so the warnings come from an effect.

const NOTHING_CHANGED: ProDataUpdate = {
	changed: false,
	apply() {}
};

export function prepareProData(_refs: ProDataRefs, data: ProDataProps): ProDataUpdate {
	warnIfSet("resources", data.resources);
	warnIfSet("resourceAssignments", data.resourceAssignments);
	warnIfSet("baselines", data.baselines);
	return NOTHING_CHANGED;
}
