import { Injectable } from '@angular/core';
import {
  WorkCenterDocument,
  WorkOrderDocument,
  WorkOrderStatus,
} from '../models/work-order.model';

@Injectable({
  providedIn: 'root',
})
export class WorkOrderService {
  private workCenters: WorkCenterDocument[] = [
    { docId: 'wc-1', docType: 'workCenter', data: { name: 'Genesis Hardware' } },
    { docId: 'wc-2', docType: 'workCenter', data: { name: 'Rodriques Electrics' } },
    { docId: 'wc-3', docType: 'workCenter', data: { name: 'Konsulting Inc' } },
    { docId: 'wc-4', docType: 'workCenter', data: { name: 'McMarrow Distribution' } },
    { docId: 'wc-5', docType: 'workCenter', data: { name: 'Spartan Manufacturing' } },
  ];

  private workOrders: WorkOrderDocument[] = [
    {
      docId: 'wo-1',
      docType: 'workOrder',
      data: {
        name: 'Concentrix Ltd',
        workCenterId: 'wc-1',
        status: 'complete',
        startDate: '2026-02-01',
        endDate: '2026-03-15',
      },
    },
    {
      docId: 'wo-2',
      docType: 'workOrder',
      data: {
        name: 'Rodriques Electrics',
        workCenterId: 'wc-2',
        status: 'in-progress',
        startDate: '2026-02-15',
        endDate: '2026-04-10',
      },
    },
    {
      docId: 'wo-3',
      docType: 'workOrder',
      data: {
        name: 'Konsulting Inc',
        workCenterId: 'wc-3',
        status: 'in-progress',
        startDate: '2026-02-01',
        endDate: '2026-04-01',
      },
    },
    {
      docId: 'wo-4',
      docType: 'workOrder',
      data: {
        name: 'Compleks Systems',
        workCenterId: 'wc-3',
        status: 'in-progress',
        startDate: '2026-04-05',
        endDate: '2026-06-01',
      },
    },
    {
      docId: 'wo-5',
      docType: 'workOrder',
      data: {
        name: 'McMarrow Distribution',
        workCenterId: 'wc-4',
        status: 'blocked',
        startDate: '2026-02-10',
        endDate: '2026-05-15',
      },
    },
    {
      docId: 'wo-6',
      docType: 'workOrder',
      data: {
        name: 'McMarrow Plastics',
        workCenterId: 'wc-4',
        status: 'complete',
        startDate: '2026-05-20',
        endDate: '2026-07-01',
      },
    },
    {
      docId: 'wo-7',
      docType: 'workOrder',
      data: {
        name: 'Spartan Distribution',
        workCenterId: 'wc-5',
        status: 'open',
        startDate: '2026-02-01',
        endDate: '2026-05-01',
      },
    },
    {
      docId: 'wo-8',
      docType: 'workOrder',
      data: {
        name: 'AI Training Model',
        workCenterId: 'wc-1',
        status: 'open',
        startDate: '2026-04-01',
        endDate: '2026-05-15',
      },
    },
  ];

  private storageKey = 'work-orders-data';
  private centersStorageKey = 'work-centers-data';

  constructor() {
    this.loadFromStorage();
  }

  /** Load data from localStorage if available */
  private loadFromStorage(): void {
    const savedOrders = localStorage.getItem(this.storageKey);
    if (savedOrders) {
      this.workOrders = JSON.parse(savedOrders);
    }
    const savedCenters = localStorage.getItem(this.centersStorageKey);
    if (savedCenters) {
      this.workCenters = JSON.parse(savedCenters);
    }
  }

  /** Save current state to localStorage */
  private saveToStorage(): void {
    localStorage.setItem(this.storageKey, JSON.stringify(this.workOrders));
    localStorage.setItem(this.centersStorageKey, JSON.stringify(this.workCenters));
  }

  /** Parse YYYY-MM-DD without timezone shift */
  private parseDate(dateStr: string): Date {
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  getWorkCenters(): WorkCenterDocument[] {
    return [...this.workCenters];
  }

  getWorkOrders(): WorkOrderDocument[] {
    return [...this.workOrders];
  }

  getWorkOrdersByCenter(centerId: string): WorkOrderDocument[] {
    return this.workOrders.filter((wo) => wo.data.workCenterId === centerId);
  }

  /** Check if a new/edited order overlaps with existing orders on the same work center */
  /** Normalize date string to midnight UTC to avoid timezone issues */
  private toDateNum(dateStr: string): number {
    const parts = dateStr.split('-');
    return new Date(+parts[0], +parts[1] - 1, +parts[2]).getTime();
  }

  hasOverlap(
    workCenterId: string,
    startDate: string,
    endDate: string,
    excludeDocId?: string
  ): boolean {
    const ordersInCenter = this.workOrders.filter(
      (wo) =>
        wo.data.workCenterId === workCenterId &&
        wo.docId !== excludeDocId
    );

    const newStart = this.toDateNum(startDate);
    const newEnd = this.toDateNum(endDate);

    return ordersInCenter.some((wo) => {
      const existingStart = this.toDateNum(wo.data.startDate);
      const existingEnd = this.toDateNum(wo.data.endDate);
      // Overlap: starts strictly before other ends AND ends strictly after other starts
      // Sharing a boundary (one ends on same day another starts) is allowed
      return newStart < existingEnd && newEnd > existingStart;
    });
  }

  addWorkOrder(data: WorkOrderDocument['data']): WorkOrderDocument {
    const newOrder: WorkOrderDocument = {
      docId: 'wo-' + Date.now(),
      docType: 'workOrder',
      data: { ...data },
    };
    this.workOrders.push(newOrder);
    this.saveToStorage();
    return newOrder;
  }

  updateWorkOrder(docId: string, data: WorkOrderDocument['data']): void {
    const index = this.workOrders.findIndex((wo) => wo.docId === docId);
    if (index !== -1) {
      this.workOrders[index].data = { ...data };
      this.saveToStorage();
    }
  }

  deleteWorkOrder(docId: string): void {
    this.workOrders = this.workOrders.filter((wo) => wo.docId !== docId);
    this.saveToStorage();
  }

  /** Reset to default sample data (useful for testing) */
  resetToDefaults(): void {
    localStorage.removeItem(this.storageKey);
    localStorage.removeItem(this.centersStorageKey);
    window.location.reload();
  }
}