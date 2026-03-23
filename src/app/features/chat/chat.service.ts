import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Client, IMessage } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { environment } from '../../../environments/environment';

export interface ChatResponse {
  id: number;
  travelPlanId: number;
  activityTitle: string | null;
  transportMode: string | null;
  status: 'ACTIVE' | 'ARCHIVED';
  createdAt: string;
  memberIds: number[];
  lastMessageContent: string | null;
  lastMessageAt: string | null;
  deletionDate: string | null;
}

export interface ChatMessageResponse {
  id: number;
  chatId: number;
  senderId: number;
  senderName: string;
  content: string;
  sentAt: string;
  deleted: boolean;
}

@Injectable({ providedIn: 'root' })
export class ChatService {
  private readonly http = inject(HttpClient);
  private stompClient: Client | null = null;

  getChatByTravelPlan(travelPlanId: number): Observable<ChatResponse> {
    return this.http.get<ChatResponse>(
      `${environment.apiUrl}/api/chats/by-travel-plan/${travelPlanId}`,
      { withCredentials: true },
    );
  }

  getMyChats(): Observable<ChatResponse[]> {
    return this.http.get<ChatResponse[]>(`${environment.apiUrl}/api/chats`, {
      withCredentials: true,
    });
  }

  getMessages(chatId: number): Observable<ChatMessageResponse[]> {
    return this.http.get<ChatMessageResponse[]>(
      `${environment.apiUrl}/api/chats/${chatId}/messages`,
      { withCredentials: true },
    );
  }

  getChatById(chatId: number): Observable<ChatResponse> {
    return this.http.get<ChatResponse>(`${environment.apiUrl}/api/chats/${chatId}`, {
      withCredentials: true,
    });
  }

  deleteMessage(chatId: number, messageId: number): Observable<void> {
    return this.http.delete<void>(
      `${environment.apiUrl}/api/chats/${chatId}/messages/${messageId}`,
      { withCredentials: true },
    );
  }

  connect(
    chatId: number,
    onMessage: (msg: ChatMessageResponse) => void,
    onError?: (err: string) => void,
  ): void {
    this.stompClient = new Client({
      webSocketFactory: () => new SockJS(`${environment.apiUrl}/ws`),
      onConnect: () => {
        this.stompClient!.subscribe(`/topic/chat/${chatId}`, (frame: IMessage) => {
          try {
            const msg: ChatMessageResponse = JSON.parse(frame.body);
            onMessage(msg);
          } catch {
            console.error('Failed to parse incoming message:', frame.body);
          }
        });
        if (onError) {
          this.stompClient!.subscribe('/user/queue/errors', (frame: IMessage) => {
            onError(frame.body);
          });
        }
      },
    });
    this.stompClient.activate();
  }

  sendMessage(chatId: number, content: string): void {
    if (this.stompClient?.connected) {
      this.stompClient.publish({
        destination: `/app/chat/${chatId}/send`,
        body: content,
      });
    }
  }

  extendChat(chatId: number): Observable<ChatResponse> {
    return this.http.patch<ChatResponse>(
      `${environment.apiUrl}/api/chats/${chatId}/extend`,
      {},
      { withCredentials: true },
    );
  }

  disconnect(): void {
    if (this.stompClient) {
      this.stompClient.deactivate();
      this.stompClient = null;
    }
  }
}
