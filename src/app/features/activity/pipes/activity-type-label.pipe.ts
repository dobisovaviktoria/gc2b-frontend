import { Pipe, PipeTransform } from '@angular/core';

const LABELS: Record<string, string> = {
  CLASS: 'Class',
  EVENT: 'Event',
  SPORT: 'Sport',
  STUDY_GROUP: 'Study Group',
  OTHER: 'Other',
};

@Pipe({ name: 'activityTypeLabel' })
export class ActivityTypeLabelPipe implements PipeTransform {
  transform(value: string, customType?: string | null): string {
    if (value === 'OTHER' && customType)
      return customType.charAt(0).toUpperCase() + customType.slice(1);
    return LABELS[value] ?? value;
  }
}
