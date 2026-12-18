import React, {ReactElement} from 'react';
import ReactDOM from "react-dom";
import * as ReactDOMClient from "react-dom/client";

import { applyTemplatePolicy, type HtmlTemplatePolicy } from "dhtmlx-gantt";

import { PortalRegistry } from './PortalRegistry';


function renderToString(element: ReactElement): string {
  if (ReactDOMClient.createRoot) {
    // React 18+
    const container = document.createElement("div");
    const root = ReactDOMClient.createRoot(container);
    if (ReactDOM.flushSync) {
      ReactDOM.flushSync(() => root.render(element));
    } else {
      root.render(element);
    }
    const html = container.innerHTML;
    queueMicrotask(() => root.unmount());

    return html;
  }

  // React 16/17
  const container = document.createElement("div");
  ReactDOM.render(element, container);
  const html = container.innerHTML;
  queueMicrotask(() => ReactDOM.unmountComponentAtNode(container));
  return html;
}

export default function createGanttTemplateInterceptor(portalRegistry: PortalRegistry){
  let reactComponentId = 0;
  const reactComponentIdSeed = Math.random();
  return function ganttTemplateInterceptor(ganttInstance, templateWrapper: (el: React.ReactElement) => React.ReactElement, handleAttachedRef: { current: boolean } | null, policyRef?: { current: HtmlTemplatePolicy }) {
    const mountedComponents = new Map();

    function createId(){
      return `${reactComponentIdSeed}-${reactComponentId++}`;
    }

    const pendingRegistrations: { id: string; element: React.ReactElement }[] = [];
    let rafScheduled = false;
    function schedulePortalRegistration(throttledCleanup: () => void) {
      if (!rafScheduled) {
        rafScheduled = true;
        requestAnimationFrame(() => {
          pendingRegistrations.forEach(({ id, element }) => {
            portalRegistry.registerPortal(id, element);
          });

          pendingRegistrations.length = 0;
          rafScheduled = false;
          throttledCleanup();
        });
      }
    }

    function renderWithoutLayoutEffectWarning(renderFunction: () => string): string {
      const originalConsoleError = console.error;
      console.error = (...args: any[]) => {
        if (
          typeof args[0] === 'string' &&
          args[0].includes('flushSync was called from inside a lifecycle method. React cannot flush ')
        ) {
          return;
        }
        originalConsoleError(...args);
      };
    
      let result: string;
      try {
        result = renderFunction();
      } finally {
        console.error = originalConsoleError;
      }
      return result;
    }
    


    const beforeGanttRender = ganttInstance.attachEvent('onBeforeGanttRender', () => {
      const originalTemplates = { ...ganttInstance.templates };

      Object.keys(originalTemplates).forEach((templateName) => {
        const originalTemplateFunction = originalTemplates[templateName];
        if (originalTemplateFunction) {
          ganttInstance.templates[templateName] = interceptTemplate(originalTemplateFunction);
        }
      });

      ganttInstance.config.scales.forEach(s => {
        if (typeof s.format === 'function') {
          s.format = interceptTemplate(s.format);
        }
      });
      ganttInstance.config.columns.forEach(c => {
        if (c.template) {
          c.template = interceptTemplate(c.template);
        }
      });

      if(ganttInstance.$layout){
        ganttInstance.$layout._eachChild((cell) => {
          if(cell.$config.templates) {
            Object.keys(cell.$config.templates).forEach((templateName) => {
              const originalTemplateFunction = cell.$config.templates[templateName];
              if (originalTemplateFunction) {
                cell.$config.templates[templateName] = interceptTemplate(originalTemplateFunction);
              }
            });
          }
          if(cell.$config.config) {
            // a cell config inherits scales and columns from gantt.config only after the cell's
            // $getConfig(), so a newly assigned one can have neither
            cell.$config.config.scales?.forEach(s => {
              if (typeof s.format === 'function') {
                s.format = interceptTemplate(s.format);
              }
            });
            cell.$config.config.columns?.forEach(c => {
              if (c.template) {
                c.template = interceptTemplate(c.template);
              }
            });
          }
        });
      }


    });

    ganttInstance.config.external_render = { 
      isElement: (element) => {
          return React.isValidElement(element);
      },
      renderElement: (element, container) => {
        container.dataset.isStatic = "true";
        if(!container.id){
          container.id = createId();
        }

        const html = renderWithoutLayoutEffectWarning(() =>
          renderToString(element)
        );
        container.innerHTML = html;
        portalRegistry.registerPortal(container.id, element);
        // Gantt replaces these containers on repaint and scroll. As on the template path, drop the
        // portals of detached containers after the frame, when the new containers are inserted.
        schedulePortalRegistration(throttledCleanup);
      }
  };


    function interceptTemplate(originalTemplateFunction) {
      if (originalTemplateFunction.isIntercepted) {
        return originalTemplateFunction;
      }

      function interceptedFunction(...args) {
        // A template can read the instance through the application's ref, so it does not run
        // while the handle is detached from that ref.
        if(handleAttachedRef && !handleAttachedRef.current){
          return "";
        }
        let result = originalTemplateFunction.apply(this, args);
        // String results are subject to the HTML template policy (sanitize by
        // default). React elements and other non-strings go through the portal
        // path untouched.
        if (typeof result === "string") {
          return applyTemplatePolicy(result, policyRef ? policyRef.current : undefined, originalTemplateFunction);
        }
        return renderReactTemplate(result, args);
      }
      interceptedFunction.isIntercepted = true;
      Object.keys(originalTemplateFunction).forEach((key) => {
        (interceptedFunction)[key] = (originalTemplateFunction)[key];
      });

      return interceptedFunction;
    }

    function throttle(func, delay) {
      let lastCall = 0;

      return function (...args) {
        const now = new Date().getTime();

        if (now - lastCall >= delay) {
          lastCall = now;
          func.apply(this, args);
        }
      };
    }

  // Gantt removes a hidden layout cell from the document and inserts the same node again when
  // the cell is shown, so the containers inside a hidden cell keep their portals.
  function getIdsInHiddenLayoutCells() {
    const ids = new Set<string>();
    ganttInstance.$layout?._eachChild((cell) => {
      const view = cell.$view;
      const parentView = cell.$parent?.$view;
      // the scan of a detached parent covers the cells inside its node; a cell hidden on its
      // own has left that node, so it is scanned even when its parent is hidden too
      if (view && !view.isConnected && !parentView?.contains(view)) {
        view.querySelectorAll("[id]").forEach((node) => ids.add(node.id));
      }
    });
    return ids;
  }

   // const throttledCleanup = throttle(cleanupReactComponents, 100);
   function throttledCleanupBase() {
    const allPortals = portalRegistry.getAllPortals();
    let hiddenCellIds: Set<string> | null = null;

    for (const [id] of allPortals) {
      const container = document.getElementById(id);
      if (!container || !container.isConnected) {
        hiddenCellIds = hiddenCellIds || getIdsInHiddenLayoutCells();
        if (!hiddenCellIds.has(id)) {
          portalRegistry.unregisterPortal(id);
        }
      }
    }
  }
  const throttledCleanup = throttle(throttledCleanupBase, 100);

    function renderReactTemplate(result, args) {
      if (React.isValidElement(result)) {
        const id = `react-component-${createId()}`;

        const elementForPlaceholder = templateWrapper  ? templateWrapper(result) : result;
        // suppress the useLayoutEffect warning during static rendering.
        // hopefully temporary fix won't be needed in future versions of react
        // currently needed to prevent console warning while rendering placeholders for MUI elements
        const html = renderWithoutLayoutEffectWarning(() =>
          renderToString(elementForPlaceholder)
        );

        const placeholder = `<div id="${id}" data-is-static="true">${html}</div>`;

        pendingRegistrations.push({ id, element: result });
        schedulePortalRegistration(throttledCleanup);

        return placeholder;
      } else {
        return result;
      }
    }

    function unmountReactComponents() {
      mountedComponents.forEach(({ root }, id) => {
        root.unmount();
        mountedComponents.delete(id);
      });
    }

    const beforeGanttRender2 = ganttInstance.attachEvent('onBeforeGanttRender', () => {
      unmountReactComponents();
    });

    ganttInstance.attachEvent("onDestroy", () => {
      ganttInstance.detachEvent(beforeGanttRender);
      ganttInstance.detachEvent(beforeGanttRender2);
      unmountReactComponents();
    });

    return {

      unmountReactComponents,
    };

  };
}
