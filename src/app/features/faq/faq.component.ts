import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { HeaderComponent } from '../../shared/components/header/header.component';
import faqData from './faq.data.json';

interface FaqItem {
  question: string;
  answer: string;
  isList?: boolean;
  items?: string[];
}

interface FaqSection {
  title: string;
  questions: FaqItem[];
}

@Component({
  selector: 'app-faq',
  standalone: true,
  imports: [HeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './faq.component.html',
})
export class FaqComponent {
  readonly sections: FaqSection[] = faqData;
  readonly openIndex = signal<string | null>(null);

  toggle(key: string): void {
    this.openIndex.set(this.openIndex() === key ? null : key);
  }

  getKey(sectionTitle: string, index: number): string {
    return `${sectionTitle}-${index}`;
  }
}
