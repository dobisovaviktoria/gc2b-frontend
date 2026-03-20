import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { HeaderComponent } from '../../../../shared/components/header/header.component';
import { FooterComponent } from '../../../../shared/components/footer/footer.component';
import { ChatService, ChatResponse } from '../../chat.service';
import { UserService } from '../../../../core/user.service';

type SortOrder = 'recent' | 'oldest';
type StatusFilter = 'ALL' | 'ACTIVE' | 'ARCHIVED';

@Component({
  selector: 'app-chat-list',
  imports: [RouterLink, NgIcon, HeaderComponent, FooterComponent],
  templateUrl: './chat-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChatListComponent implements OnInit {
  private readonly chatService = inject(ChatService);
  readonly userService = inject(UserService);

  readonly chats = signal<ChatResponse[]>([]);
  readonly error = signal<string | null>(null);
  readonly loading = signal(true);
  readonly sortOrder = signal<SortOrder>('recent');
  readonly statusFilter = signal<StatusFilter>('ALL');

  readonly displayedChats = computed(() => {
    let result = this.chats();

    if (!this.userService.isAdmin()) {
      result = result.filter((c) => c.status !== 'ARCHIVED');
    } else if (this.statusFilter() !== 'ALL') {
      result = result.filter((c) => c.status === this.statusFilter());
    }

    return [...result].sort((a, b) => {
      const aTime = a.lastMessageAt ?? a.createdAt;
      const bTime = b.lastMessageAt ?? b.createdAt;
      const diff = new Date(bTime).getTime() - new Date(aTime).getTime();
      return this.sortOrder() === 'recent' ? diff : -diff;
    });
  });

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
      return date.toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
    }
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return date.toLocaleDateString('en-GB', { month: 'short', day: 'numeric' });
  }

  formatDeletionDate(iso: string | null): string {
    if (!iso) return '';
    return new Date(iso).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  extendChat(chatId: number): void {
    this.chatService.extendChat(chatId).subscribe({
      next: (updated) =>
        this.chats.update((list) =>
          list.map((c) => (c.id === chatId ? { ...c, deletionDate: updated.deletionDate } : c)),
        ),
      error: () => console.error('Failed to extend chat'),
    });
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
