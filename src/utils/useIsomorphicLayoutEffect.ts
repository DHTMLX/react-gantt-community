import { useEffect, useLayoutEffect } from 'react';

// React 18 warns about useLayoutEffect during server rendering, where no effect runs anyway.
export const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
