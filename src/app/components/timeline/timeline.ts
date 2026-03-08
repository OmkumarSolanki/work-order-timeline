import { Component, OnInit, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WorkOrderService } from '../../services/work-order.service';
import {
  WorkCenterDocument,
  WorkOrderDocument,
  TimescaleOption,
  PanelMode,
} from '../../models/work-order.model';
import { WorkOrderPanel } from '../work-order-panel/work-order-panel';

@Component({
  selector: 'app-timeline',
  standalone: true,
  imports: [CommonModule, WorkOrderPanel],
  templateUrl: './timeline.html',
  styleUrl: './timeline.scss',
})
export class Timeline implements OnInit, AfterViewInit {
  workCenters: WorkCenterDocument[] = [];
  workOrders: WorkOrderDocument[] = [];
  timescale: TimescaleOption = 'month';
  timescaleOptions: TimescaleOption[] = ['day', 'week', 'month'];
  timescaleDropdownOpen = false;

  timelineStartDate!: Date;
  timelineEndDate!: Date;
  timelineColumns: { label: string; date: Date }[] = [];
  columnWidth = 150;
  today = new Date();

  panelOpen = false;
  panelMode: PanelMode = 'create';
  panelWorkOrder: WorkOrderDocument | null = null;
  panelPrefilledStartDate = '';
  panelOverlapError = '';
  panelWorkCenterId = '';

  activeActionsOrderId: string | null = null;
  hoveredRowIndex = -1;
  hoverX = 0;
  actionsDropdownStyle: { top: string; left: string } = { top: '0px', left: '0px' };

  /** Column hover state */
  hoveredColIndex: number = -1;

  /** Tooltip state */
  tooltipVisible = false;
  tooltipOrder: WorkOrderDocument | null = null;
  tooltipStyle: { top: string; left: string } = { top: '0px', left: '0px' };

  @ViewChild('scrollContainer') scrollContainer!: ElementRef<HTMLElement>;

  constructor(private workOrderService: WorkOrderService) {}

  /** Parse YYYY-MM-DD without timezone shift */
  private parseDate(dateStr: string): Date {
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  ngOnInit(): void {
    this.loadData();
    this.calculateTimeline();
  }

  ngAfterViewInit(): void {
    // Auto-scroll to today on load
    setTimeout(() => this.scrollToToday(), 100);
  }

  loadData(): void {
    this.workCenters = this.workOrderService.getWorkCenters();
    this.workOrders = this.workOrderService.getWorkOrders();
  }

  private getDataDateRange(): { min: Date; max: Date } {
    const today = new Date();
    if (this.workOrders.length === 0) {
      return { min: today, max: today };
    }

    let minMs = Infinity;
    let maxMs = -Infinity;

    for (const wo of this.workOrders) {
      const start = this.parseDate(wo.data.startDate).getTime();
      const end = this.parseDate(wo.data.endDate).getTime();
      if (start < minMs) minMs = start;
      if (end > maxMs) maxMs = end;
    }

    const todayMs = today.getTime();
    if (todayMs < minMs) minMs = todayMs;
    if (todayMs > maxMs) maxMs = todayMs;

    return { min: new Date(minMs), max: new Date(maxMs) };
  }

  calculateTimeline(): void {
    this.timelineColumns = [];
    const { min, max } = this.getDataDateRange();

    switch (this.timescale) {
      case 'day': {
        const padDays = 14;
        this.timelineStartDate = new Date(min);
        this.timelineStartDate.setDate(this.timelineStartDate.getDate() - padDays);
        this.timelineEndDate = new Date(max);
        this.timelineEndDate.setDate(this.timelineEndDate.getDate() + padDays);
        this.columnWidth = 60;
        const current = new Date(this.timelineStartDate);
        while (current <= this.timelineEndDate) {
          this.timelineColumns.push({
            label: current.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            date: new Date(current),
          });
          current.setDate(current.getDate() + 1);
        }
        break;
      }
      case 'week': {
        const padDays = 28;
        this.timelineStartDate = new Date(min);
        this.timelineStartDate.setDate(this.timelineStartDate.getDate() - padDays);
        this.timelineEndDate = new Date(max);
        this.timelineEndDate.setDate(this.timelineEndDate.getDate() + padDays);
        this.columnWidth = 120;
        const current = new Date(this.timelineStartDate);
        const dayOfWeek = current.getDay();
        current.setDate(current.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
        while (current <= this.timelineEndDate) {
          const weekEnd = new Date(current);
          weekEnd.setDate(current.getDate() + 6);
          this.timelineColumns.push({
            label:
              current.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) +
              ' - ' +
              weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            date: new Date(current),
          });
          current.setDate(current.getDate() + 7);
        }
        break;
      }
      case 'month': {
        const padMonths = 2;
        this.timelineStartDate = new Date(min.getFullYear(), min.getMonth() - padMonths, 1);
        this.timelineEndDate = new Date(max.getFullYear(), max.getMonth() + padMonths + 1, 0);
        this.columnWidth = 150;
        const current = new Date(this.timelineStartDate);
        while (current <= this.timelineEndDate) {
          this.timelineColumns.push({
            label: current.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
            date: new Date(current),
          });
          current.setMonth(current.getMonth() + 1);
        }
        break;
      }
    }
  }

  get totalTimelineWidth(): number {
    return this.timelineColumns.length * this.columnWidth;
  }

  dateToPixelX(dateStr: string): number {
    const date = this.parseDate(dateStr);
    const startMs = this.timelineStartDate.getTime();
    const endMs = this.timelineEndDate.getTime();
    return ((date.getTime() - startMs) / (endMs - startMs)) * this.totalTimelineWidth;
  }

  get todayLabel(): string {
    switch (this.timescale) {
      case 'day': return 'Today';
      case 'week': return 'Current week';
      case 'month': return 'Current month';
    }
  }

  get todayPosition(): number {
    const todayMs = this.today.getTime();
    const startMs = this.timelineStartDate.getTime();
    const endMs = this.timelineEndDate.getTime();
    if (todayMs < startMs || todayMs > endMs) return -1;
    return ((todayMs - startMs) / (endMs - startMs)) * this.totalTimelineWidth;
  }

  getBarStyle(workOrder: WorkOrderDocument): { left: string; width: string } {
    const left = this.dateToPixelX(workOrder.data.startDate);
    const right = this.dateToPixelX(workOrder.data.endDate);
    return { left: left + 'px', width: Math.max(right - left, 20) + 'px' };
  }

  getBarPixelWidth(workOrder: WorkOrderDocument): number {
    const left = this.dateToPixelX(workOrder.data.startDate);
    const right = this.dateToPixelX(workOrder.data.endDate);
    return Math.max(right - left, 20);
  }

  getOrdersForCenter(centerId: string): WorkOrderDocument[] {
    return this.workOrders.filter((wo) => wo.data.workCenterId === centerId);
  }

  getOrderById(docId: string): WorkOrderDocument | null {
    return this.workOrders.find((wo) => wo.docId === docId) || null;
  }

  /* ── Today button ── */
  scrollToToday(): void {
    if (!this.scrollContainer) return;
    const container = this.scrollContainer.nativeElement;
    const todayX = this.todayPosition;
    const containerWidth = container.clientWidth;
    // Center today in the visible area
    container.scrollTo({
      left: todayX - containerWidth / 2,
      behavior: 'smooth',
    });
  }

  /* ── Keyboard navigation ── */
  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      if (this.panelOpen) {
        this.onPanelClose();
      } else if (this.activeActionsOrderId) {
        this.closeActionsMenu();
      } else if (this.timescaleDropdownOpen) {
        this.closeTimescaleDropdown();
      }
    }
  }

  /* ── Tooltip date formatting ── */
  formatTooltipDate(dateStr: string): string {
    const date = this.parseDate(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  /* ── Timescale dropdown ── */
  onRowMouseMove(event: MouseEvent): void {
    const row = event.currentTarget as HTMLElement;
    const rect = row.getBoundingClientRect();
    this.hoverX = event.clientX - rect.left;
  }

  toggleTimescaleDropdown(): void {
    this.timescaleDropdownOpen = !this.timescaleDropdownOpen;
    this.activeActionsOrderId = null;
  }

  closeTimescaleDropdown(): void {
    this.timescaleDropdownOpen = false;
  }

  setTimescale(scale: TimescaleOption): void {
    this.timescale = scale;
    this.timescaleDropdownOpen = false;
    this.calculateTimeline();
    setTimeout(() => this.scrollToToday(), 100);
  }

  /* ── Actions dropdown ── */
  toggleActionsMenu(event: MouseEvent, orderId: string): void {
    event.stopPropagation();
    this.timescaleDropdownOpen = false;

    if (this.activeActionsOrderId === orderId) {
      this.activeActionsOrderId = null;
      return;
    }

    const btn = event.target as HTMLElement;
    const rect = btn.getBoundingClientRect();
    this.actionsDropdownStyle = {
      top: (rect.bottom + 4) + 'px',
      left: (rect.left - 80) + 'px',
    };
    this.activeActionsOrderId = orderId;
  }

  closeActionsMenu(): void {
    this.activeActionsOrderId = null;
  }

  /** Click on bar: if small, show actions dropdown */
  onBarClick(event: MouseEvent, order: WorkOrderDocument): void {
    event.stopPropagation();
    if (this.getBarPixelWidth(order) > 120) return;
    const bar = event.currentTarget as HTMLElement;
    const rect = bar.getBoundingClientRect();
    this.actionsDropdownStyle = {
      top: (rect.bottom + 4) + 'px',
      left: (rect.left) + 'px',
    };
    this.timescaleDropdownOpen = false;
    this.activeActionsOrderId = order.docId;
  }

  /** Column hover */
  onColumnEnter(index: number): void {
    this.hoveredColIndex = index;
  }

  onColumnLeave(): void {
    this.hoveredColIndex = -1;
  }

  getColumnLeft(index: number): number {
    return index * this.columnWidth;
  }

  /** Show tooltip near cursor */
  onBarMouseEnter(event: MouseEvent, order: WorkOrderDocument): void {
    this.tooltipOrder = order;
    this.tooltipVisible = true;
    this.updateTooltipPosition(event);
  }

  onBarMouseMove(event: MouseEvent): void {
    if (this.tooltipVisible) {
      this.updateTooltipPosition(event);
    }
  }

  onBarMouseLeave(): void {
    this.tooltipVisible = false;
    this.tooltipOrder = null;
  }

  private updateTooltipPosition(event: MouseEvent): void {
    this.tooltipStyle = {
      top: (event.clientY - 12) + 'px',
      left: (event.clientX) + 'px',
    };
  }

  getStatusClass(status: string): string {
    return status;
  }

  formatStatus(status: string): string {
    switch (status) {
      case 'open': return 'Open';
      case 'in-progress': return 'In progress';
      case 'complete': return 'Complete';
      case 'blocked': return 'Blocked';
      default: return status;
    }
  }

  formatTimescale(scale: TimescaleOption): string {
    return scale.charAt(0).toUpperCase() + scale.slice(1);
  }

  onTimelineRowClick(event: MouseEvent, center: WorkCenterDocument): void {
    const target = event.target as HTMLElement;
    if (target.closest('.work-order-bar') || target.closest('.actions-dropdown')) {
      return;
    }

    const row = event.currentTarget as HTMLElement;
    const rect = row.getBoundingClientRect();
    const clickX = event.clientX - rect.left;
    const startMs = this.timelineStartDate.getTime();
    const endMs = this.timelineEndDate.getTime();
    const ratio = clickX / this.totalTimelineWidth;
    const clickDate = new Date(startMs + ratio * (endMs - startMs));
    const y = clickDate.getFullYear();
    const m = String(clickDate.getMonth() + 1).padStart(2, '0');
    const d = String(clickDate.getDate()).padStart(2, '0');
    const isoDate = y + '-' + m + '-' + d;

    this.panelMode = 'create';
    this.panelWorkOrder = null;
    this.panelWorkCenterId = center.docId;
    this.panelPrefilledStartDate = isoDate;
    this.panelOverlapError = '';
    this.panelOpen = true;
  }

  onEditOrder(event: MouseEvent, order: WorkOrderDocument): void {
    event.stopPropagation();
    this.activeActionsOrderId = null;
    this.panelMode = 'edit';
    this.panelWorkOrder = order;
    this.panelWorkCenterId = order.data.workCenterId;
    this.panelOverlapError = '';
    this.panelOpen = true;
  }

  onDeleteOrder(event: MouseEvent, order: WorkOrderDocument): void {
    event.stopPropagation();
    this.activeActionsOrderId = null;
    this.workOrderService.deleteWorkOrder(order.docId);
    this.loadData();
  }

  onPanelSave(data: WorkOrderDocument['data']): void {
    data.workCenterId = this.panelWorkCenterId;

    if (this.parseDate(data.endDate) <= this.parseDate(data.startDate)) {
      this.panelOverlapError = 'End date must be after start date.';
      return;
    }

    const excludeId = this.panelMode === 'edit' ? this.panelWorkOrder?.docId : undefined;
    if (this.workOrderService.hasOverlap(data.workCenterId, data.startDate, data.endDate, excludeId)) {
      this.panelOverlapError = 'This work order overlaps with an existing order on the same work center.';
      return;
    }

    if (this.panelMode === 'create') {
      this.workOrderService.addWorkOrder(data);
    } else if (this.panelMode === 'edit' && this.panelWorkOrder) {
      this.workOrderService.updateWorkOrder(this.panelWorkOrder.docId, data);
    }

    this.panelOpen = false;
    this.panelOverlapError = '';
    this.loadData();
    this.calculateTimeline();
  }

  onPanelClose(): void {
    this.panelOpen = false;
    this.panelOverlapError = '';
  }
}
