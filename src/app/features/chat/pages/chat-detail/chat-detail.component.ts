import {
  AfterViewChecked,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  OnDestroy,
  OnInit,
  signal,
  ViewChild,
} from '@angular/core';
import { NgClass } from '@angular/common';
import { NgIcon } from '@ng-icons/core';
import { HeaderComponent } from '../../../../shared/components/header/header.component';
import { ChatMessageResponse, ChatService } from '../../chat.service';
import { UserService } from '../../../../core/user.service';

@Component({
  selector: 'app-chat-detail',
  standalone: true,
  imports: [NgClass, NgIcon, HeaderComponent],
  templateUrl: './chat-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChatDetailComponent implements OnInit, OnDestroy, AfterViewChecked {
  private readonly chatService = inject(ChatService);
  private readonly userService = inject(UserService);
  private readonly cdr = inject(ChangeDetectorRef);

  @ViewChild('messageList') private messageList!: ElementRef<HTMLElement>;

  readonly id = input.required<string>();
  readonly messages = signal<ChatMessageResponse[]>([]);
  readonly inputText = signal('');
  readonly error = signal<string | null>(null);
  readonly isArchived = signal(false);
  readonly currentUserId = computed(() => this.userService.currentUser()?.id ?? null);

  private shouldScrollToBottom = false;

  ngOnInit(): void {
    const chatId = Number(this.id());

    this.chatService.getChatById(chatId).subscribe({
      next: (chat) => {
        if (chat.status === 'ARCHIVED') {
          this.isArchived.set(true);
          this.cdr.markForCheck();
        }
      },
      error: () => {},
    });

    this.chatService.getMessages(chatId).subscribe({
      next: (msgs) => {
        this.messages.set(msgs);
        this.shouldScrollToBottom = true;
        this.cdr.markForCheck();
      },
      error: () => this.error.set('Failed to load messages.'),
    });

    this.chatService.connect(chatId, (msg) => {
      this.messages.update((prev) => [...prev, msg]);
      this.shouldScrollToBottom = true;
      this.cdr.markForCheck();
    }, (err) => {
      if (err?.includes('archived')) {
        this.isArchived.set(true);
      }
      this.cdr.markForCheck();
    });
  }

  ngOnDestroy(): void {
    this.chatService.disconnect();
  }

  ngAfterViewChecked(): void {
    if (this.shouldScrollToBottom) {
      this.scrollToBottom();
      this.shouldScrollToBottom = false;
    }
  }

  onInput(event: Event): void {
    this.inputText.set((event.target as HTMLTextAreaElement).value);
  }

  send(): void {
    const text = this.inputText().trim();
    if (!text) return;
    this.chatService.sendMessage(Number(this.id()), text);
    this.inputText.set('');
  }

  onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.send();
    }
  }

  formatTime(sentAt: string): string {
    return sentAt.slice(11, 16);
  }

  private scrollToBottom(): void {
    try {
      const el = this.messageList?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    } catch (e) {
      console.error('Failed to scroll to bottom:', e);
    }
  }
}
