import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'

export const connectWebSocket = (studentId, onMessageReceived) => {
  const socket = new SockJS('http://localhost:8082/ws')
  const client = new Client({
    webSocketFactory: () => socket,
    debug: (str) => {
      console.log(str)
    },
    reconnectDelay: 5000,
    heartbeatIncoming: 4000,
    heartbeatOutgoing: 4000,
  })

  client.onConnect = (frame) => {
    console.log('Connected to WebSocket: ' + frame)
    client.subscribe(`/topic/grades/${studentId}`, (message) => {
      if (message.body) {
        try {
          const payload = JSON.parse(message.body)
          onMessageReceived(payload)
        } catch (e) {
          console.error('Error parsing WebSocket message: ', e)
        }
      }
    })
    client.subscribe(`/topic/attendance/${studentId}`, (message) => {
      if (message.body) {
        try {
          const payload = JSON.parse(message.body)
          onMessageReceived(payload)
        } catch (e) {
          console.error('Error parsing WebSocket message: ', e)
        }
      }
    })
  }

  client.onStompError = (frame) => {
    console.error('Broker reported error: ' + frame.headers['message'])
    console.error('Additional details: ' + frame.body)
  }

  client.activate()

  return () => {
    if (client.active) {
      client.deactivate()
    }
  }
}
