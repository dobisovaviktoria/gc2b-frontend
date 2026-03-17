import {Injectable} from '@angular/core';
import {RxStomp} from '@stomp/rx-stomp';
import SockJS from 'sockjs-client';
import {environment} from '../../environments/environment';

@Injectable({providedIn: 'root'})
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
}
