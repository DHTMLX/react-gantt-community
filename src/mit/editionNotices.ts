import { useEffect } from 'react';
import { PRO_PLUGINS, warnProFeature } from './proFeatureWarning';

// MIT module of hooks/editionNotices.ts: props that the MIT edition keeps, with a warning.
// The core ignores a PRO key in `plugins`; calendars are applied, but the MIT core treats all
// time as working time.

export function useEditionNotices(plugins: unknown, calendars: unknown): void {
	useEffect(() => {
		const settings = plugins as Record<string, unknown>;
		for (const key in settings) {
			if (PRO_PLUGINS.includes(key) && settings[key]) {
				warnProFeature(key);
			}
		}
	}, [plugins]);

	useEffect(() => {
		if (Array.isArray(calendars) && calendars.length) {
			warnProFeature("calendars");
		}
	}, [calendars]);
}
