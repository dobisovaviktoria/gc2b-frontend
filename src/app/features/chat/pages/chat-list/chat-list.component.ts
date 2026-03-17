import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { HeaderComponent } from '../../../../shared/components/header/header.component';
import { FooterComponent } from '../../../../shared/components/footer/footer.component';
import { ChatService, ChatResponse } from '../../chat.service';

@Component({
  selector: 'app-chat-list',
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
    };
    return mode ? (labels[mode] ?? mode) : '';
  }

  formatLastMessageTime(iso: string | null): string {
    if (!iso) return '';
    const date = new Date(iso);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    if (date.toDateString() === today.toDateString()) {
      return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
    }
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return date.toLocaleDateString('en-GB', { month: 'short', day: 'numeric' });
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
