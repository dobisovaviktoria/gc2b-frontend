import { ChangeDetectionStrategy, Component, EventEmitter, Output, inject, signal, OnInit } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { ActivityService } from '../../../features/activity/activity.service';
import { TravelPlanService } from '../../../features/travel/travel-plan.service';
import { ChatService } from '../../../features/chat/chat.service';
import { UserService } from '../../../core/user.service';

type ReportCategory = 'activity' | 'travelplan' | 'chat';

const REASONS = [
    'Inappropriate content',
    'Suspicious behavior',
    'Payment issue',
    'Spam / Fake',
    'Other',
];

const ADMIN_EMAIL = 'cherry@gc2borg.onmicrosoft.com';

@Component({
    selector: 'app-report-modal',
    standalone: true,
    imports: [NgIcon],
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './report-modal.component.html',
})
export class ReportModalComponent implements OnInit {
    @Output() closed = new EventEmitter<void>();

    private readonly activityService = inject(ActivityService);
    private readonly travelPlanService = inject(TravelPlanService);
    private readonly chatService = inject(ChatService);
    private readonly userService = inject(UserService);

    readonly reasons = REASONS;
    readonly category = signal<ReportCategory | null>(null);
    readonly selectedItemId = signal<number | null>(null);
    readonly selectedReason = signal<string | null>(null);
    readonly notes = signal('');
    readonly loading = signal(false);

    readonly activities = signal<{ id: number; label: string }[]>([]);
    readonly travelPlans = signal<{ id: number; label: string }[]>([]);
    readonly chats = signal<{ id: number; label: string }[]>([]);

    ngOnInit(): void {
        this.activityService.load();
    }

    selectCategory(cat: ReportCategory): void {
        this.category.set(cat);
        this.selectedItemId.set(null);
        this.selectedReason.set(null);
        this.notes.set('');

        if (cat === 'activity') {
            const items = this.activityService.activities().map(a => ({
                id: a.id,
                label: a.title,
            }));
            this.activities.set(items);
        }

        if (cat === 'travelplan') {
            this.loading.set(true);
            this.travelPlanService.getMyJoined().subscribe({
                next: (plans) => {
                    this.travelPlans.set(plans.map(p => ({
                        id: p.id,
                        label: `${p.activityName ?? 'Activity'} · ${this.formatMode(p.transportMode)}`,
                    })));
                    this.loading.set(false);
                },
                error: () => this.loading.set(false),
            });
        }

        if (cat === 'chat') {
            this.loading.set(true);
            this.chatService.getMyChats().subscribe({
                next: (chats) => {
                    this.chats.set(chats.map(c => ({
                        id: c.id,
                        label: `${c.activityTitle ?? 'Chat'} · ${this.formatMode(c.transportMode)}`,
                    })));
                    this.loading.set(false);
                },
                error: () => this.loading.set(false),
            });
        }
    }

    private formatMode(mode: string | null): string {
        const map: Record<string, string> = {
            CAR: 'Car', BIKE: 'Cycling', WALK: 'Walking', TRAIN: 'Bus / Train',
        };
        return mode ? (map[mode] ?? mode) : '';
    }

    get currentItems(): { id: number; label: string }[] {
        const cat = this.category();
        if (cat === 'activity') return this.activities();
        if (cat === 'travelplan') return this.travelPlans();
        if (cat === 'chat') return this.chats();
        return [];
    }

    get canSend(): boolean {
        return (
            this.category() !== null &&
            this.selectedItemId() !== null &&
            this.selectedReason() !== null
        );
    }

    get currentUser() {
        return this.userService.currentUser();
    }

    sendReport(): void {
        if (!this.canSend) return;

        const cat = this.category();
        const itemId = this.selectedItemId();
        const reason = this.selectedReason();
        const note = this.notes();
        const user = this.currentUser;

        const categoryLabel = cat === 'activity' ? 'Activity' : cat === 'travelplan' ? 'Travel Plan' : 'Chat';
        const itemLabel = this.currentItems.find(i => i.id === itemId)?.label ?? String(itemId);

        const subject = encodeURIComponent(`GC²B Report: ${categoryLabel} — ${reason}`);
        const body = encodeURIComponent(
            `Reported by: ${user?.name ?? 'Unknown'} (${user?.email ?? ''})\n` +
            `Category: ${categoryLabel}\n` +
            `Item: ${itemLabel} (ID: ${itemId})\n` +
            `Reason: ${reason}\n` +
            `\nAdditional notes:\n${note || '(none)'}`
        );

        window.location.href = `mailto:${ADMIN_EMAIL}?subject=${subject}&body=${body}`;
        this.closed.emit();
    }

    close(): void {
        this.closed.emit();
    }
}
