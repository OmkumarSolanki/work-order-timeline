import {
  Component,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,
  FormGroup,
  FormControl,
  Validators,
} from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { NgbDatepickerModule, NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';
import {
  WorkOrderDocument,
  WorkOrderStatus,
  PanelMode,
} from '../../models/work-order.model';

@Component({
  selector: 'app-work-order-panel',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, NgSelectModule, NgbDatepickerModule],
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

  startDateModel: NgbDateStruct | null = null;
  endDateModel: NgbDateStruct | null = null;
  startPickerOpen = false;
  todayNgb: NgbDateStruct = (() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
  })();
  endPickerOpen = false;

  statusOptions: { value: WorkOrderStatus; label: string }[] = [
    { value: 'open', label: 'Open' },
    { value: 'in-progress', label: 'In progress' },
    { value: 'complete', label: 'Complete' },
    { value: 'blocked', label: 'Blocked' },
  ];

  constructor(private cdr: ChangeDetectorRef) {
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
      this.startPickerOpen = false;
      this.endPickerOpen = false;

      if (this.mode === 'edit' && this.workOrder) {
        this.form.patchValue({
          name: this.workOrder.data.name,
          status: this.workOrder.data.status,
          startDate: this.workOrder.data.startDate,
          endDate: this.workOrder.data.endDate,
        });
        this.startDateModel = this.isoToNgbDate(this.workOrder.data.startDate);
        this.endDateModel = this.isoToNgbDate(this.workOrder.data.endDate);
      } else {
        this.form.reset({ status: 'open' });
        if (this.prefilledStartDate) {
          const parts = this.prefilledStartDate.split('-').map(Number);
          const endDate = new Date(parts[0], parts[1] - 1, parts[2]);
          endDate.setDate(endDate.getDate() + 7);
          const endIso = endDate.toISOString().split('T')[0];
          this.form.patchValue({
            startDate: this.prefilledStartDate,
            endDate: endIso,
          });
          this.startDateModel = this.isoToNgbDate(this.prefilledStartDate);
          this.endDateModel = this.isoToNgbDate(endIso);
        } else {
          this.startDateModel = null;
          this.endDateModel = null;
        }
      }
    }

    if (changes['isOpen'] && !this.isOpen) {
      this.startPickerOpen = false;
      this.endPickerOpen = false;
    }
  }

  private isoToNgbDate(iso: string): NgbDateStruct {
    const parts = iso.split('-');
    return {
      year: parseInt(parts[0], 10),
      month: parseInt(parts[1], 10),
      day: parseInt(parts[2], 10),
    };
  }

  private ngbDateToIso(date: NgbDateStruct): string {
    const y = date.year;
    const m = String(date.month).padStart(2, '0');
    const d = String(date.day).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  formatDateDisplay(date: NgbDateStruct | null): string {
    if (!date) return '';
    const m = String(date.month).padStart(2, '0');
    const d = String(date.day).padStart(2, '0');
    return `${m}.${d}.${date.year}`;
  }

  toggleStartPicker(): void {
    this.endPickerOpen = false;
    this.startPickerOpen = !this.startPickerOpen;
  }

  toggleEndPicker(): void {
    this.startPickerOpen = false;
    this.endPickerOpen = !this.endPickerOpen;
  }

  onStartDateSelect(date: NgbDateStruct): void {
    this.startDateModel = date;
    this.form.patchValue({ startDate: this.ngbDateToIso(date) });
    this.startPickerOpen = false;
  }

  onEndDateSelect(date: NgbDateStruct): void {
    this.endDateModel = date;
    this.form.patchValue({ endDate: this.ngbDateToIso(date) });
    this.endPickerOpen = false;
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
      startDate: formValue.startDate,
      endDate: formValue.endDate,
    };

    this.startPickerOpen = false;
    this.endPickerOpen = false;
    this.save.emit(data);
  }

  onClose(): void {
    this.overlapError = '';
    this.startPickerOpen = false;
    this.endPickerOpen = false;
    this.close.emit();
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.startPickerOpen || this.endPickerOpen) {
      this.startPickerOpen = false;
      this.endPickerOpen = false;
    } else if (this.isOpen) {
      this.onClose();
    }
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
