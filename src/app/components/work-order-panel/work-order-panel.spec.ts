import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,
  FormGroup,
  FormControl,
  Validators,
} from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import {
  WorkOrderDocument,
  WorkOrderStatus,
  PanelMode,
} from '../../models/work-order.model';

@Component({
  selector: 'app-work-order-panel',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, NgSelectModule],
  templateUrl: './work-order-panel.html',
  styleUrl: './work-order-panel.scss',
})
export class WorkOrderPanel implements OnChanges {
  @Input() isOpen = false;
  @Input() mode: PanelMode = 'create';
  @Input() workOrder: WorkOrderDocument | null = null;
  @Input() prefilledStartDate: string = '';
  @Input() overlapError: string = '';

  @Output() save = new EventEmitter<WorkOrderDocument['data']>();
  @Output() close = new EventEmitter<void>();

  form!: FormGroup;

  statusOptions: { value: WorkOrderStatus; label: string }[] = [
    { value: 'open', label: 'Open' },
    { value: 'in-progress', label: 'In progress' },
    { value: 'complete', label: 'Complete' },
    { value: 'blocked', label: 'Blocked' },
  ];

  constructor() {
    this.initForm();
  }

  private initForm(): void {
    this.form = new FormGroup({
      name: new FormControl('', [Validators.required]),
      status: new FormControl<WorkOrderStatus>('open', [Validators.required]),
      startDate: new FormControl('', [Validators.required]),
      endDate: new FormControl('', [Validators.required]),
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen'] && this.isOpen) {
      if (this.mode === 'edit' && this.workOrder) {
        this.form.patchValue({
          name: this.workOrder.data.name,
          status: this.workOrder.data.status,
          startDate: this.formatDateForInput(this.workOrder.data.startDate),
          endDate: this.formatDateForInput(this.workOrder.data.endDate),
        });
      } else {
        this.form.reset({ status: 'open' });
        if (this.prefilledStartDate) {
          const start = this.prefilledStartDate;
          const endDate = new Date(start);
          endDate.setDate(endDate.getDate() + 7);
          this.form.patchValue({
            startDate: this.formatDateForInput(start),
            endDate: this.formatDateForInput(endDate.toISOString().split('T')[0]),
          });
        }
      }
    }
  }

  private formatDateForInput(isoDate: string): string {
    const parts = isoDate.split('-');
    if (parts.length === 3) {
      return `${parts[1]}.${parts[2]}.${parts[0]}`;
    }
    return isoDate;
  }

  private parseInputDate(displayDate: string): string {
    const parts = displayDate.split('.');
    if (parts.length === 3) {
      return `${parts[2]}-${parts[0]}-${parts[1]}`;
    }
    return displayDate;
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const formValue = this.form.value;
    const data: WorkOrderDocument['data'] = {
      name: formValue.name,
      status: formValue.status,
      workCenterId: this.workOrder?.data.workCenterId || '',
      startDate: this.parseInputDate(formValue.startDate),
      endDate: this.parseInputDate(formValue.endDate),
    };

    this.save.emit(data);
  }

  onClose(): void {
    this.overlapError = '';
    this.close.emit();
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('panel-backdrop')) {
      this.onClose();
    }
  }

  get selectedStatusClass(): string {
    return this.form.get('status')?.value || 'open';
  }
}