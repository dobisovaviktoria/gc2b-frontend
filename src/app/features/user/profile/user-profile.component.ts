import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { HeaderComponent } from '../../../shared/components/header/header.component';
import { FooterComponent } from '../../../shared/components/footer/footer.component';

interface PersonProfile {
  name: string;
  birthdate: string;
  major: string;
  year: number;
  email: string;
  phone: string;
  avatar: string;
}

@Component({
  selector: 'app-user-profile',
  standalone: true,
  imports: [HeaderComponent, FooterComponent],
  templateUrl: './user-profile.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserProfileComponent {
  readonly person = signal<PersonProfile>({
    name: 'Sarah Johnson',
    birthdate: 'May 12, 2003',
    major: 'Business Management',
    year: 3,
    email: 'sarah.johnson@bcit.ca',
    phone: '(604) 123-4567',
    avatar: 'https://i.pravatar.cc/300?img=5',
  });
}
