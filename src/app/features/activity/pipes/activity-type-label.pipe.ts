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
  transform(value: string): string {
    return LABELS[value] ?? value;
  }
}
