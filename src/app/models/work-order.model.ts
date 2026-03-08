/** Status options for a work order */
export type WorkOrderStatus = 'open' | 'in-progress' | 'complete' | 'blocked';

/** Document wrapper following Naologic's document structure */
export interface WorkCenterDocument {
  docId: string;
  docType: 'workCenter';
  data: {
    name: string;
  };
}

export interface WorkOrderDocument {
  docId: string;
  docType: 'workOrder';
  data: {
    name: string;
    workCenterId: string;       // References WorkCenterDocument.docId
    status: WorkOrderStatus;
    startDate: string;          // ISO format "YYYY-MM-DD"
    endDate: string;            // ISO format "YYYY-MM-DD"
  };
}

/** Timescale zoom levels for the timeline */
export type TimescaleOption = 'day' | 'week' | 'month';

/** Mode for the slide-out panel */
export type PanelMode = 'create' | 'edit';