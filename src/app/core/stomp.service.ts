import { Injectable } from '@angular/core';
import { RxStomp } from '@stomp/rx-stomp';
import SockJS from 'sockjs-client';
import { environment } from '../../environments/environment';
import { Observable } from 'rxjs';
import { IMessage } from '@stomp/stompjs';

@Injectable({ providedIn: 'root' })
export class StompService extends RxStomp {
  constructor() {
    super();
    this.configure({
      webSocketFactory: () => new SockJS(`${environment.apiUrl}/ws`),
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
    });
    this.activate();
  }

  watchUser(destination: string): Observable<IMessage> {
    return this.watch(`/user${destination}`);
  }
}
