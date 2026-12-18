import React, {
  useImperativeHandle,
  useEffect,
  useRef,
  useState,
  forwardRef
} from 'react';

import { Gantt, Task, GanttEventCallback, RouterFunction, GroupConfig, type HtmlTemplatePolicy } from './mit/GanttCore';
import interceptorCreator from './ganttTemplateInterceptor';
import { PortalManager } from './PortalManager';
import { PortalRegistry } from './PortalRegistry';

import { useCustomLightbox } from './hooks/useCustomLightbox';

import { useMarkers, applyMarkers } from './mit/useMarkers';
//import { useLayers } from './hooks/useLayers';
import { useSkin } from './hooks/useSkin';
import { useLocale } from './hooks/useLocale';
import { useData } from './hooks/useData';
import { applyTaskOrder, type TaskOrderState } from './hooks/dataHelpers/taskOrder';
import { useConfig } from './hooks/useConfig';
import { applyFullConfig } from './utils/configHelpers';
import { useTemplates } from './hooks/useTemplates';
import { useHandleAttached } from './hooks/useHandleAttached';
import { useFilters, TaskFilter } from './hooks/useFilters';
import { useResourceFilters, ResourceFilter } from './mit/useResourcesFilters';
import { useCalendars, applyCalendars } from './hooks/useCalendars';
import { useGroupTasks, applyGroupTasks, shouldGroupTasks, preventTaskDisplay } from './mit/useGroupTasks';
import { useEditionNotices } from './mit/editionNotices';

import { useInlineEditors } from './hooks/useInlineEditors';

import { InlineEditorsManager, ActiveInlineEditor } from './InlineEditorManager';

import { ReactGanttTemplates as GanttTemplates } from "./types/react-gantt-templates";

import type {
  ReactGanttRef,
  BatchChanges,
  Marker,
  Baseline,
  SerializedBaseline,
  ResourceItem,
  ResourceAssignment,
  SerializedResourceAssignment
} from "./types/types";
import type { ReactGanttBaseProps } from "./types/props";

import debounceCalls from './utils/debounceCalls';

export interface ReactGanttProps extends ReactGanttBaseProps {
  resources?: Array<Partial<ResourceItem>>;
  baselines?: Array<Baseline | SerializedBaseline>;
  resourceAssignments?: Array<ResourceAssignment | SerializedResourceAssignment>;
  markers?: Marker[];
  data?: { load?: any; save?: string|RouterFunction, batchSave?: (changes: BatchChanges) => void } | null;
  templates?: GanttTemplates;
  resourceFilter?: ResourceFilter;
  groupTasks?: GroupConfig | boolean | null;
}
const ReactWrapper = forwardRef<any, ReactGanttProps>(function ReactGantt({
  tasks = [],
  links = [],
  calendars = null,
  resources = null,
  baselines = null,
  resourceAssignments = null,
  markers = null,
 // taskLayers = null,
  plugins = {},
  data = null,
 // dataProcessor = null,
  locale = "en",
  theme = "terrace",
  templates = {},
  config = {},
  customLightbox = null,
  inlineEditors = {},
  templateWrapper = null,
  htmlTemplatePolicy = "basic-sanitize",
  filter = null,
  resourceFilter = null,
  modals = null,
  groupTasks = false,
  syncTaskOrder = "changes",
  className = "",
  onTaskEdit,
  ...eventHandlers
}, ref) {
  const ganttContainer = useRef<HTMLDivElement>(null);
  const internalInstance = useRef<any>(null);
  // const debounceTimeout = useRef<number | undefined>(undefined);
  const templatesProxifier = useRef<any>(null);
  const htmlTemplatePolicyRef = useRef<HtmlTemplatePolicy>(htmlTemplatePolicy);
  htmlTemplatePolicyRef.current = htmlTemplatePolicy;


  const previousConfig = useRef<any>(null);
  const previousTemplates = useRef<any>(null);
  const prevTasks = useRef<any>(null);
  const prevLinks = useRef<any>(null);
  const prevResources = useRef<any>(null);
  const prevResourceAssignments = useRef<any>(null);
  const prevBaselines = useRef<any>(null);
  const prevMarkers = useRef<any>(null);
  const prevFilter = useRef<TaskFilter>(null);
  const prevResourceFilter = useRef<ResourceFilter>(null);
  const prevGroupTasks = useRef<any>(null);
  const prevTaskOrder = useRef<TaskOrderState | null>(null);

  const portalRegistryRef = useRef(new PortalRegistry());

  const [activeEditors, setActiveEditors] = useState<ActiveInlineEditor[]>([]);

  // must stay before useImperativeHandle, see useHandleAttached
  const handleAttachedRef = useHandleAttached(ref);
  // React re-attaches the handle on every new ref, which an inline callback ref is on each render.
  // A new handle object each time would loop a callback ref that keeps the handle in state.
  const [handle] = useState<ReactGanttRef>(() => ({
    get instance() {
      return internalInstance.current;
    }
  }));
  useImperativeHandle(ref, () => handle, [handle]);

  const {debounceRender, debounceInit, cancelPendingOperation} = debounceCalls(
    () => {
      const gantt = internalInstance.current;
      if (!gantt || gantt.$destroyed) return;
      gantt.init(gantt.$container.parentNode);
      
    },
    () => {
      const gantt = internalInstance.current;
      if (!gantt || gantt.$destroyed) return;
      gantt.render();
  });

  useEffect(() => {
    const gantt = Gantt.getGanttInstance();
    gantt.config.deepcopy_on_parse = true;

    internalInstance.current = gantt;
    gantt.attachEvent("onBeforeGanttRender", () => {
      cancelPendingOperation();
      return true;
    });

    templatesProxifier.current = interceptorCreator(portalRegistryRef.current)(gantt, templateWrapper, ref ? handleAttachedRef : null, htmlTemplatePolicyRef);

    gantt.plugins(plugins);

    if (templates) {
      previousTemplates.current = templates;
      Object.keys(templates).forEach((templateName) => {
        gantt.templates[templateName] = templates[templateName];
      });
    }

    Object.entries(eventHandlers).forEach(([eventName, handler]) => {
      if (typeof handler === "function") {
        gantt.attachEvent(eventName as keyof GanttEventCallback, handler);
      }
    });


    applyFullConfig(gantt, config, previousConfig);

    applyCalendars(gantt, calendars);
    applyMarkers(gantt, markers, prevMarkers);


    const willGroupTasks = () => shouldGroupTasks(groupTasks, prevGroupTasks);
    const suppressTaskDisplay = (callback) => preventTaskDisplay(gantt, callback);

    if(modals){
      if(modals.onBeforeTaskDelete){

        gantt._delete_task_confirm = function ({task, message, title, callback}){
          modals.onBeforeTaskDelete({task, callback, message, title, ganttInstance: gantt, ganttRef: ref});
        };
      }
      if(modals.onBeforeLinkDelete){
        gantt._delete_link_confirm = function({link, message, title, callback}){
          modals.onBeforeLinkDelete({link, callback, message, title, ganttInstance: gantt, ganttRef: ref});
        };
      }
    }

    if (ganttContainer.current) {
      gantt.init(ganttContainer.current);
    }

    if (data) {
      
      if(data.load){
        if(typeof data.load === "function"){
          const result = data.load(gantt);
          if(result && result.then){
            result.then((data) => {
              if(willGroupTasks()){
                suppressTaskDisplay(() => {
                  gantt.parse(data);
                });
              }else{
                gantt.parse(data);
              }
              applyGroupTasks(internalInstance, prevGroupTasks, groupTasks);
            });
          } else if (result) {
            if(willGroupTasks()){
              suppressTaskDisplay(() => {
                gantt.parse(result);
              });
            }else{
              gantt.parse(data);
            }
            applyGroupTasks(internalInstance, prevGroupTasks, groupTasks);
          }
        }else if (data.load){
          gantt.load(data.load);
        }
      }
      
      if(typeof data.batchSave === "function"){
        let changesQueue = {};
        const changesCallback = (changes) => data.batchSave(changes);
        let timeoutId = null;
        gantt.createDataProcessor(function(entity, action, data, id){
    
          const collection = entity + 's';
          if(!changesQueue[collection]){
            changesQueue[collection] = {};
          }
          if(data["!nativeeditor_status"]){
            delete data["!nativeeditor_status"];
          }

          if (changesQueue[collection][id]) {
            const existing = changesQueue[collection][id];
            if (existing.action === "create") {
              if(action === "update"){
                existing.data = data;
              } else if (action === "delete"){
                delete changesQueue[collection][id];
              }
              
            } else if (existing.action === "update") {
              existing.data = data;
            } else {
              changesQueue[collection][id] = { entity, action, data, id };
            }
          } else {
            changesQueue[collection][id] = { entity, action, data, id };
          }
          clearTimeout(timeoutId);
          timeoutId = setTimeout(function(){
        
            const finalChanges = {};
            for (const entity in changesQueue) {
              finalChanges[entity] = Object.values(changesQueue[entity]);
            }
            changesCallback(finalChanges);
            changesQueue = {};
          }, 20);
        } as RouterFunction);
      }else if(data.save){
        gantt.createDataProcessor(data.save);
      }
    }

    return () => {
      cancelPendingOperation();
      internalInstance.current?.destructor();
      internalInstance.current = null;
      templatesProxifier.current.unmountReactComponents();

      previousConfig.current = null;
      previousTemplates.current = null;
      prevTasks.current = null;
      prevLinks.current = null;
      prevMarkers.current = null;
      prevResources.current = null;
      prevResourceAssignments.current = null;
      prevBaselines.current = null;
      prevFilter.current = null;
      prevResourceFilter.current = null;
      prevGroupTasks.current = null;
      prevTaskOrder.current = null;
      setActiveEditors([]);

    };
  }, []);

  const {
    lightboxData,
    handleSave,
    handleCancel,
    handleDelete
  } = useCustomLightbox(internalInstance, customLightbox);

  useConfig(internalInstance, previousConfig, config, debounceRender, debounceInit);
  useTemplates(internalInstance, previousTemplates, templates, debounceRender);

  useLocale(internalInstance, locale, debounceRender);
  useSkin(internalInstance, theme, debounceRender);
  useData(
    internalInstance, 
    prevTasks, 
    prevLinks,
    prevResources,
    prevResourceAssignments,
    prevBaselines,
    prevGroupTasks,
    prevTaskOrder,
    tasks,
    links, 
    resources, 
    resourceAssignments, 
    baselines,
    groupTasks,
    syncTaskOrder,
    debounceRender);

  useGroupTasks(internalInstance, prevGroupTasks, groupTasks, (gantt) => {
    // Grouping restores its prior row order; apply the deferred array order when it ends.
    if (prevTaskOrder.current && applyTaskOrder(gantt, syncTaskOrder, prevTaskOrder.current, prevTasks.current || [])) {
      gantt.render();
    }
  });
  useMarkers(internalInstance, prevMarkers, markers, debounceRender);
  //useLayers(internalInstance, taskLayers);
  useCalendars(internalInstance, calendars);
  useEditionNotices(plugins, calendars);

  useFilters(internalInstance, prevFilter, filter, debounceRender);
  useResourceFilters(internalInstance, prevResourceFilter, resourceFilter, debounceRender);

  // must stay after useConfig, see useInlineEditors
  useInlineEditors(internalInstance, openEditor, closeEditor, inlineEditors, config);
  function openEditor(placeholder: HTMLElement, editorType: string, initialValue: any, task: Task) {
    return new Promise<void>((resolve) => {
      const id = `inline-editor-${Date.now()}-${Math.random()}`;
      setActiveEditors(editors => [
        ...editors,
        { id, placeholder, editorType, initialValue, task, onMount: resolve }
      ]);
    });
  }
  
  function closeEditor(placeholder: HTMLElement) {
    setActiveEditors(editors =>
      editors.filter(e => e.placeholder !== placeholder)
    );
  }

  return (
    <div style={{ height: '100%', minHeight: '200px' }} className={["react-gantt-container", className || ""].filter(Boolean).join(" ")}>
      <div ref={ganttContainer} style={{ width: '100%', height: '100%' }} />
      <PortalManager portalRegistryRef={portalRegistryRef}/>
      {customLightbox && lightboxData && (
        React.cloneElement(customLightbox, {
          data: lightboxData.task,
          gantt: internalInstance.current,
          ganttRef: ref,
          onSave: handleSave,
          onCancel: handleCancel,
          onDelete: handleDelete
        })
      )}

      <InlineEditorsManager
        activeEditors={activeEditors}
        inlineEditors={inlineEditors}

        closeEditor={closeEditor}
        ganttInstance={internalInstance.current}
        ganttRef={ref}
      />
    </div>
  );
});

export default ReactWrapper;
