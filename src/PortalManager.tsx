import React, { useEffect, useState, MutableRefObject } from 'react';
import ReactDOM from 'react-dom';
import { PortalRegistry } from './PortalRegistry';

export function PortalManager( { portalRegistryRef }: { portalRegistryRef: MutableRefObject<PortalRegistry>} ) {
  const [portals, setPortals] = useState<[string, React.ReactElement][]>([]);

  useEffect(() => {
    const listener = (entries: [string, React.ReactElement][]) => {
      setPortals(entries);
    };
    portalRegistryRef.current.addListener(listener);
    return () => {
      portalRegistryRef.current.removeListener(listener);
    };
  }, []);

  return (
    <>
      {portals.map(([id, element]) => {
        const container = document.getElementById(id);
        if (!container) {
          // the gantt placeholder for this portal doesn't exist (yet or anymore)
          return null;
        }
        if (container.dataset.isStatic === "true") {
          // remove static placeholder before rendering react element
          container.innerHTML = "";
          delete container.dataset.isStatic;
        }

        return (
          <React.Fragment key={id}>
            {ReactDOM.createPortal(element, container)}
          </React.Fragment>
        );
      })}
    </>
  );
}