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
import { NgIcon } from '@ng-icons/core';
import { HeaderComponent } from '../../../../shared/components/header/header.component';
import { ChatMessageResponse, ChatService } from '../../chat.service';
import { UserService } from '../../../../core/user.service';

interface DateSeparatorItem {
  type: 'separator';
  label: string;
}

interface MessageItem {
  type: 'message';
  msg: ChatMessageResponse;
  isFirstInGroup: boolean;
  isLastInGroup: boolean;
}

type ChatRenderItem = DateSeparatorItem | MessageItem;

@Component({
  selector: 'app-chat-detail',
  imports: [NgIcon, HeaderComponent],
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

  readonly showEmojiPicker = signal(false);
  readonly activeMessageId = signal<number | null>(null);

  readonly COMMON_EMOJIS = [
    '😀',
    '😂',
    '🥹',
    '😍',
    '🥰',
    '😊',
    '😎',
    '🤩',
    '😏',
    '😜',
    '😅',
    '😢',
    '😭',
    '😤',
    '😱',
    '🤔',
    '🤗',
    '🙄',
    '😶',
    '🤫',
    '👍',
    '👎',
    '👋',
    '🙌',
    '👏',
    '🤝',
    '🙏',
    '💪',
    '❤️',
    '🔥',
    '✨',
    '🎉',
    '💯',
    '💀',
    '🥳',
    '🤑',
    '😴',
    '🫡',
    '🫠',
    '🤣',
  ];

  private shouldScrollToBottom = false;
  private longPressTimer: ReturnType<typeof setTimeout> | null = null;

  private readonly senderNameColors = [
    '#0ea5e9', // sky
    '#8b5cf6', // violet
    '#ec4899', // pink
    '#f97316', // orange
    '#22c55e', // green
    '#ef4444', // red
    '#a855f7', // purple
  ];

  readonly renderItems = computed<ChatRenderItem[]>(() => {
    const msgs = this.messages();
    const items: ChatRenderItem[] = [];
    let lastDateLabel: string | null = null;
    let lastSenderId: number | null = null;

    for (let i = 0; i < msgs.length; i++) {
      const msg = msgs[i];
      const dateLabel = this.toDateLabel(msg.sentAt);

      if (dateLabel !== lastDateLabel) {
        items.push({ type: 'separator', label: dateLabel });
        lastDateLabel = dateLabel;
        lastSenderId = null;
      }

      const isFirstInGroup = msg.senderId !== lastSenderId;
      const nextMsg = msgs[i + 1];
      const nextDateLabel = nextMsg ? this.toDateLabel(nextMsg.sentAt) : null;
      const isLastInGroup =
        !nextMsg || nextMsg.senderId !== msg.senderId || nextDateLabel !== dateLabel;

      items.push({ type: 'message', msg, isFirstInGroup, isLastInGroup });
      lastSenderId = msg.senderId;
    }

    return items;
  });

  ngOnInit(): void {
    const chatId = Number(this.id());

    this.chatService.getChatById(chatId).subscribe({
      next: (chat) => {
        if (chat.status === 'ARCHIVED') {
          this.isArchived.set(true);
          this.cdr.markForCheck();
        }
      },
      error: () => this.error.set('Failed to load chat.'),
    });

    this.chatService.getMessages(chatId).subscribe({
      next: (msgs) => {
        this.messages.set(msgs);
        this.shouldScrollToBottom = true;
        this.cdr.markForCheck();
      },
      error: () => this.error.set('Failed to load messages.'),
    });

    this.chatService.connect(
      chatId,
      (msg) => {
        this.messages.update((prev) => {
          const idx = prev.findIndex((m) => m.id === msg.id);
          if (idx >= 0) {
            const updated = [...prev];
            updated[idx] = msg;
            return updated;
          }
          return [...prev, msg];
        });
        this.shouldScrollToBottom = true;
        this.cdr.markForCheck();
      },
      (err) => {
        if (err?.includes('archived')) {
          this.isArchived.set(true);
        }
        this.cdr.markForCheck();
      },
    );
  }

  ngOnDestroy(): void {
    this.chatService.disconnect();
    if (this.longPressTimer !== null) {
      clearTimeout(this.longPressTimer);
    }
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

  toggleEmojiPicker(event: Event): void {
    event.stopPropagation();
    this.showEmojiPicker.update((v) => !v);
  }

  insertEmoji(emoji: string): void {
    this.inputText.update((t) => t + emoji);
    this.showEmojiPicker.set(false);
  }

  onTouchStart(msgId: number): void {
    this.longPressTimer = setTimeout(() => {
      this.activeMessageId.set(msgId);
      this.cdr.markForCheck();
    }, 500);
  }

  onTouchEnd(): void {
    if (this.longPressTimer !== null) {
      clearTimeout(this.longPressTimer);
      this.longPressTimer = null;
    }
  }

  onContextMenu(msgId: number, event: MouseEvent): void {
    event.preventDefault();
    this.activeMessageId.set(msgId);
  }

  clearActiveMessage(): void {
    this.activeMessageId.set(null);
    this.showEmojiPicker.set(false);
  }

  deleteMessage(msgId: number): void {
    const chatId = Number(this.id());
    this.chatService.deleteMessage(chatId, msgId).subscribe({
      next: () => this.activeMessageId.set(null),
      error: () => this.activeMessageId.set(null),
    });
  }

  isOwnMessage(msg: ChatMessageResponse): boolean {
    return msg.senderId === this.currentUserId();
  }

  formatTime(sentAt: string): string {
    return new Date(sentAt).toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  }

  senderNameColor(senderId: number): string {
    return this.senderNameColors[senderId % this.senderNameColors.length];
  }

  private toDateLabel(isoStr: string): string {
    const date = new Date(isoStr);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return date.toLocaleDateString('en-GB', { weekday: 'short', month: 'short', day: 'numeric' });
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
