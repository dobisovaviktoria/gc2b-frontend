import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgOptimizedImage } from '@angular/common';
import {FooterComponent} from '../../shared/components/footer/footer.component';

@Component({
  selector: 'app-admin-page',
  standalone: true,
  imports: [RouterLink, NgOptimizedImage, FooterComponent],
  templateUrl: './admin-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminPageComponent {}
