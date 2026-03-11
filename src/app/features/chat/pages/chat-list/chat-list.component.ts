import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { HeaderComponent } from '../../../../shared/components/header/header.component';
import { FooterComponent } from '../../../../shared/components/footer/footer.component';
import { ChatService, ChatResponse } from '../../chat.service';

@Component({
  selector: 'app-chat-list',
  standalone: true,
  imports: [RouterLink, NgIcon, HeaderComponent, FooterComponent],
  templateUrl: './chat-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChatListComponent implements OnInit {
  private readonly chatService = inject(ChatService);

  readonly chats = signal<ChatResponse[]>([]);
  readonly error = signal<string | null>(null);
  readonly loading = signal(true);

  transportLabel(mode: string | null): string {
    const labels: Record<string, string> = {
      CAR: 'Car',
      BIKE: 'Cycling',
      WALK: 'Walking',
      TRAIN: 'Bus / Train',
      SCOOTER: 'Scooter',
    };
    return mode ? (labels[mode] ?? mode) : '';
  }

  ngOnInit(): void {
    this.chatService.getMyChats().subscribe({
      next: (chats) => {
        this.chats.set(chats);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Failed to load chats.');
        this.loading.set(false);
      },
    });
  }
}
