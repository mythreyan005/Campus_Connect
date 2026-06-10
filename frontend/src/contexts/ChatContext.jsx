import { useCallback, useEffect, useMemo, useState, useRef } from 'react'
import { useAuth } from '../hooks/useAuth.js'
import { ChatContext } from './chatContext.js'

const OPERATIONS_API = 'http://localhost:8082/api/operations'

function getInitials(name) {
  return String(name || '?')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

export function ChatProvider({ children }) {
  const { role, user, token } = useAuth()
  const [threads, setThreads] = useState([])
  const [messages, setMessages] = useState({})
  const [activeThreadId, setActiveThreadId] = useState(null)
  const lastFetchedKey = useRef(null)
  const lastFetchedHistoryKey = useRef(null)

  const api = useCallback(async (path, options = {}) => {
    if (!token || !role) throw new Error('Not signed in.')
    const response = await fetch(`${OPERATIONS_API}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        Authorization: `Bearer ${token}`,
        ...(options.headers || {}),
      },
    })
    if (!response.ok) {
      const message = await response.json().then((data) => data.message).catch(() => 'Chat API request failed.')
      throw new Error(message)
    }
    return response.json()
  }, [role, token])

  const syncChat = useCallback(async () => {
    if (!role || !user?.email || !token || !['student', 'faculty'].includes(role)) {
      setThreads([])
      setMessages({})
      return
    }

    const contacts = await api(`/${role}/chat/contacts`)
    const mappedThreads = contacts.map((contact) => ({
      id: `th-direct-${contact.email}`,
      type: 'direct',
      name: contact.name,
      initials: getInitials(contact.name),
      role: role === 'student' ? 'faculty' : 'student',
      email: contact.email,
      lastMessage: '',
      lastMessageAt: '',
      unreadCount: 0,
      canSend: true,
    }))

    const initialMessages = {}
    const threadsWithHistory = await Promise.all(
      mappedThreads.map(async (thread) => {
        try {
          const paramName = role === 'student' ? 'facultyEmail' : 'studentEmail'
          const history = await api(`/${role}/chat/history?${paramName}=${encodeURIComponent(thread.email)}`)
          if (history && history.length > 0) {
            const mapped = history.map((message) => ({
              id: String(message.id),
              senderId: sameEmail(message.senderEmail, user?.email) ? 'self' : message.senderEmail,
              senderName: message.senderName,
              senderRole: message.senderRole,
              content: message.content,
              timestamp: message.timestamp,
              type: 'text',
            }))
            initialMessages[thread.id] = mapped
            const last = mapped[mapped.length - 1]
            return {
              ...thread,
              lastMessage: last.content,
              lastMessageAt: last.timestamp,
            }
          }
        } catch (err) {
          console.error(`Failed to fetch history for ${thread.email}:`, err)
        }
        return thread
      })
    )

    setMessages(initialMessages)

    const sorted = [...threadsWithHistory].sort((a, b) => {
      if (!a.lastMessageAt && !b.lastMessageAt) return 0
      if (!a.lastMessageAt) return 1
      if (!b.lastMessageAt) return -1
      return new Date(b.lastMessageAt) - new Date(a.lastMessageAt)
    })
    setThreads(sorted)
  }, [api, role, token, user?.email])

  // Fetch contacts list once on chat initialization
  useEffect(() => {
    if (!token || !role || !user?.email) {
      setThreads([])
      setMessages({})
      lastFetchedKey.current = null
      return
    }
    const fetchKey = `${token}-${role}-${user.email}`
    if (lastFetchedKey.current !== fetchKey) {
      lastFetchedKey.current = fetchKey
      syncChat().catch(() => {
        setThreads([])
        setMessages({})
      })
    }
  }, [syncChat, role, token, user?.email])

  const activeThread = useMemo(
    () => threads.find((thread) => thread.id === activeThreadId) || null,
    [activeThreadId, threads]
  )

  // Lazy-load history only when a user selects a thread
  const activeThreadEmail = activeThread?.email

  useEffect(() => {
    if (!activeThreadId || !activeThreadEmail || !role) {
      lastFetchedHistoryKey.current = null
      return
    }
    const fetchKey = `${activeThreadId}-${activeThreadEmail}`
    if (lastFetchedHistoryKey.current === fetchKey) return
    lastFetchedHistoryKey.current = fetchKey

    let active = true
    const fetchHistory = async () => {
      const paramName = role === 'student' ? 'facultyEmail' : 'studentEmail'
      const history = await api(`/${role}/chat/history?${paramName}=${encodeURIComponent(activeThreadEmail)}`)
      if (!active) return

      const mapped = history.map((message) => ({
        id: String(message.id),
        senderId: sameEmail(message.senderEmail, user?.email) ? 'self' : message.senderEmail,
        senderName: message.senderName,
        senderRole: message.senderRole,
        content: message.content,
        timestamp: message.timestamp,
        type: 'text',
      }))

      setMessages((prev) => ({
        ...prev,
        [activeThreadId]: mapped,
      }))

      if (mapped.length > 0) {
        const last = mapped[mapped.length - 1]
        setThreads((prev) => {
          const updated = prev.map((t) =>
            t.id === activeThreadId
              ? { ...t, lastMessage: last.content, lastMessageAt: last.timestamp }
              : t
          )
          return [...updated].sort((a, b) => {
            if (!a.lastMessageAt && !b.lastMessageAt) return 0
            if (!a.lastMessageAt) return 1
            if (!b.lastMessageAt) return -1
            return new Date(b.lastMessageAt) - new Date(a.lastMessageAt)
          })
        })
      }
    }

    fetchHistory().catch((err) => {
      console.error('Failed to fetch thread history:', err)
      if (lastFetchedHistoryKey.current === fetchKey) {
        lastFetchedHistoryKey.current = null
      }
    })

    return () => {
      active = false
    }
  }, [activeThreadId, activeThreadEmail, api, role, user?.email])

  const selectThread = useCallback((id) => {
    setActiveThreadId(id)
    setThreads((prev) =>
      prev.map((thread) => (thread.id === id ? { ...thread, unreadCount: 0 } : thread))
    )
  }, [])

  const sendMessage = useCallback(async (content) => {
    const trimmed = content.trim()
    if (!activeThreadId || !trimmed || !role) return

    const recipientEmail = activeThreadId.replace('th-direct-', '')

    const sent = await api(`/${role}/chat/send`, {
      method: 'POST',
      body: JSON.stringify({ recipientEmail, content: trimmed }),
    })

    const message = {
      id: String(sent.id),
      senderId: 'self',
      senderName: sent.senderName,
      senderRole: sent.senderRole,
      content: sent.content,
      timestamp: sent.timestamp,
      type: 'text',
    }

    setMessages((prev) => ({
      ...prev,
      [activeThreadId]: [...(prev[activeThreadId] || []), message],
    }))
    setThreads((prev) => {
      const updated = prev.map((thread) =>
        thread.id === activeThreadId
          ? { ...thread, lastMessage: trimmed, lastMessageAt: sent.timestamp }
          : thread
      )
      return [...updated].sort((a, b) => {
        if (!a.lastMessageAt && !b.lastMessageAt) return 0
        if (!a.lastMessageAt) return 1
        if (!b.lastMessageAt) return -1
        return new Date(b.lastMessageAt) - new Date(a.lastMessageAt)
      })
    })
  }, [activeThreadId, api, role])

  const deleteMessage = useCallback(async (messageId) => {
    if (!messageId) return
    await api(`/chat/message/${messageId}`, { method: 'DELETE' })
    setMessages((prev) => ({
      ...prev,
      [activeThreadId]: (prev[activeThreadId] || []).filter((message) => message.id !== String(messageId)),
    }))
  }, [activeThreadId, api])

  const totalUnread = useMemo(
    () => threads.reduce((acc, thread) => acc + (thread.unreadCount || 0), 0),
    [threads]
  )

  const activeMessages = useMemo(
    () => messages[activeThreadId] || [],
    [activeThreadId, messages]
  )

  const value = useMemo(
    () => ({
      threads,
      activeThread,
      activeMessages,
      totalUnread,
      selectThread,
      sendMessage,
      deleteMessage,
    }),
    [activeMessages, activeThread, deleteMessage, selectThread, sendMessage, threads, totalUnread]
  )

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>
}

function sameEmail(a, b) {
  return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase()
}
