import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'shortAddress', standalone: true, pure: true })
export class ShortAddressPipe implements PipeTransform {
  transform(address: string | null | undefined, fallback = 'Unknown'): string {
    if (!address) return fallback;
    return address.split(',')[0].trim();
  }
}
