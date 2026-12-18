import { cloneDeepWith, isDate, isPlainObject } from "lodash-es";

// Gantt and the wrapper write into config objects, so Gantt gets its own copy: frozen state must work, and
// the application's state must not change. Functions, class instances and React objects (plain objects
// with `$$typeof`: elements, component types, contexts) are not config data and keep their identity.
export function copyConfigValue<T>(value: T): T {
	return cloneDeepWith(value, (item) => {
		const isData = Array.isArray(item) || isDate(item) || (isPlainObject(item) && !("$$typeof" in item));
		return isData ? undefined : item;
	});
}
