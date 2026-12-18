import { useRef, type ForwardedRef } from 'react';
import { useIsomorphicLayoutEffect } from '../utils/useIsomorphicLayoutEffect';

/**
 * Tracks whether React has the component's imperative handle attached to its current ref.
 * Works for object and callback refs alike - a callback ref has no `current` to read.
 * Call it before useImperativeHandle: React re-runs both effects when the ref changes, in
 * declaration order, so the flag is set before an attach and cleared before a detach.
 */
export function useHandleAttached(ref: ForwardedRef<unknown>) {
	const handleAttached = useRef(false);
	useIsomorphicLayoutEffect(() => {
		handleAttached.current = ref != null;
		return () => {
			handleAttached.current = false;
		};
	}, [ref]);
	return handleAttached;
}
