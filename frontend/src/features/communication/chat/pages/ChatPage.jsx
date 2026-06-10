import { useContext, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { MessageSquare, Send, Trash2 } from 'lucide-react'
import { PageHeader } from '../../../../components/common/PageHeader.jsx'
import { ChatContext } from '../../../../contexts/chatContext.js'
import { useAuth } from '../../../../hooks/useAuth.js'
import { cn } from '../../../../lib/utils.js'

function formatSidebarTime(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  const now = new Date()

  const dStart = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const nowStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const diffDays = Math.round((nowStart - dStart) / 86400000)

  if (diffDays === 0) {
    return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  }
  if (diffDays === 1) {
    return 'Yesterday'
  }
  if (diffDays < 7) {
    return date.toLocaleDateString('en-IN', { weekday: 'long' })
  }

  const day = date.getDate()
  const month = date.toLocaleString('en-IN', { month: 'long' }).toLowerCase()
  if (date.getFullYear() === now.getFullYear()) {
    return `${day} ${month}`
  }
  return `${day} ${month} ${date.getFullYear()}`
}

function formatBubbleTime(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
}

function formatDateHeader(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  const now = new Date()

  const dStart = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const nowStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const diffDays = Math.round((nowStart - dStart) / 86400000)

  if (diffDays === 0) {
    return 'Today'
  }
  if (diffDays === 1) {
    return 'Yesterday'
  }
  if (diffDays < 7) {
    return date.toLocaleDateString('en-IN', { weekday: 'long' })
  }

  const day = date.getDate()
  const month = date.toLocaleString('en-IN', { month: 'long' }).toLowerCase()
  if (date.getFullYear() === now.getFullYear()) {
    return `${day} ${month}`
  }
  return `${day} ${month} ${date.getFullYear()}`
}

function getDayKey(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

function avatarRole(thread) {
  if (thread.type === 'broadcast') return 'admin'
  if (thread.type === 'group') return 'faculty'
  return thread.role ?? 'student'
}

function roleClass(role) {
  if (role === 'faculty') return 'bg-[#dce8f3] text-brand'
  if (role === 'admin') return 'bg-[#efe3c6] text-brand'
  return 'bg-[#e0f0e8] text-brand'
}

function Avatar({ initials, role, size = 'md' }) {
  const sizeClass = size === 'sm' ? 'h-8 w-8 text-xs' : 'h-10 w-10 text-sm'

  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full font-semibold',
        sizeClass,
        roleClass(role),
      )}
    >
      {(initials || '?').slice(0, 2).toUpperCase()}
    </span>
  )
}

function ThreadItem({ thread, isActive, onClick }) {
  return (
    <button
      className={cn(
        'flex w-full gap-3 border-b border-border/70 px-4 py-3 text-left transition',
        isActive ? 'bg-white' : 'hover:bg-white/70',
      )}
      onClick={onClick}
      type="button"
    >
      <Avatar initials={thread.initials} role={avatarRole(thread)} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <p className="truncate text-sm font-semibold text-text-heading">{thread.name}</p>
          <span className="shrink-0 text-[11px] text-text-muted">{formatSidebarTime(thread.lastMessageAt)}</span>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <p className="min-w-0 flex-1 truncate text-xs text-text-muted">
            {thread.lastMessage || 'No messages yet'}
          </p>
          {thread.unreadCount > 0 && (
            <span className="h-2 w-2 shrink-0 rounded-full bg-accent" aria-label="Unread" />
          )}
        </div>
      </div>
    </button>
  )
}

function getBubbleColor(content, isSelf) {
  const text = String(content || '').toLowerCase().trim();
  if (text.startsWith('hi') || text.includes(' hi ') || text.includes('hii') || text.includes('hey')) {
    return isSelf ? 'bg-[#c89b3c] text-white' : 'bg-[#f4ebd0] text-[#c89b3c] border border-[#c89b3c]/30';
  }
  if (text.startsWith('hello') || text.includes(' hello ')) {
    return isSelf ? 'bg-[#2E6B4F] text-white' : 'bg-[#e2f0e9] text-[#2E6B4F] border border-[#2E6B4F]/30';
  }
  return isSelf ? 'bg-brand text-white' : 'border border-border bg-[#f9f5ec] text-text';
}

function MessageBubble({ message, isSelf, onDelete }) {
  return (
    <div className={cn('group flex gap-2 py-1.5', isSelf ? 'justify-end' : 'justify-start')}>
      {!isSelf && (
        <Avatar initials={message.senderName?.slice(0, 2)} role={message.senderRole} size="sm" />
      )}
      <div className={cn('max-w-[72%]', isSelf ? 'text-right' : 'text-left')}>
        {!isSelf && (
          <p className="mb-1 text-[11px] font-semibold text-text-muted">{message.senderName}</p>
        )}
        <div className="flex items-center justify-end gap-2">
          {isSelf && (
            <button
              onClick={() => {
                if (window.confirm("would you want to sure delete the message?")) {
                  onDelete(message.id)
                }
              }}
              className="opacity-0 group-hover:opacity-100 text-error hover:text-error transition duration-200 p-1 rounded hover:bg-error/10 cursor-pointer"
              title="Delete message"
              type="button"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
          <div
            className={cn(
              'rounded-lg px-3 py-2 text-sm leading-6 shadow-sm text-left',
              getBubbleColor(message.content, isSelf)
            )}
          >
            {message.content}
          </div>
        </div>
        <p className="mt-1 text-[10px] text-text-muted">{formatBubbleTime(message.timestamp)}</p>
      </div>
    </div>
  )
}

function threadDescription(thread) {
  if (!thread) return 'Select a conversation'
  if (thread.type === 'broadcast') return 'College notices'
  if (thread.type === 'group') return thread.course || 'Class group'
  return 'Direct message'
}

function EmptyChat() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
      <MessageSquare className="h-8 w-8 text-text-muted" />
      <p className="text-sm font-semibold text-text-heading">Select a chat</p>
      <p className="text-sm text-text-muted">Choose a conversation from the list.</p>
    </div>
  )
}

export function ChatPage() {
  const { role, user } = useAuth()
  const { threads, activeThread, activeMessages, totalUnread, selectThread, sendMessage, deleteMessage } =
    useContext(ChatContext)
  const [input, setInput] = useState('')
  const messagesEndRef = useRef(null)
  const location = useLocation()

  useEffect(() => {
    if (location.state?.selectEmail && threads.length > 0) {
      const thread = threads.find((t) => t.email === location.state.selectEmail)
      if (thread) {
        selectThread(thread.id)
      }
    }
  }, [location.state?.selectEmail, threads, selectThread])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeMessages])

  function handleSend(event) {
    event.preventDefault()
    const message = input.trim()
    if (!message) return
    sendMessage(message)
    setInput('')
  }

  return (
    <>
      <PageHeader
        title="Messages"
        description={`${totalUnread} unread message${totalUnread === 1 ? '' : 's'}`}
      />

      <div
        className="mt-4 overflow-hidden rounded-lg border border-border bg-surface shadow-sm"
        style={{ height: 'calc(100vh - 220px)', minHeight: '500px' }}
      >
        <div className="flex h-full">
          <aside className="flex w-[300px] min-w-[260px] flex-col border-r border-border bg-[#f9f5ec]">
            <div className="border-b border-border px-4 py-3">
              <p className="text-sm font-semibold text-text-heading">Chats</p>
            </div>
            <div className="flex-1 overflow-y-auto">
              {threads.map((thread) => (
                <ThreadItem
                  isActive={activeThread?.id === thread.id}
                  key={thread.id}
                  onClick={() => selectThread(thread.id)}
                  thread={thread}
                />
              ))}
            </div>
            <div className="flex items-center gap-2 border-t border-border px-4 py-3">
              <Avatar initials={user?.name?.slice(0, 2)} role={role} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-text-heading">{user?.name}</p>
                <p className="text-[10px] capitalize text-text-muted">{role}</p>
              </div>
            </div>
          </aside>

          <section className="flex min-w-0 flex-1 flex-col">
            <div className="flex items-center gap-3 border-b border-border bg-white px-5 py-3">
              {activeThread ? (
                <>
                  <Avatar initials={activeThread.initials} role={avatarRole(activeThread)} />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-brand">{activeThread.name}</p>
                    <p className="truncate text-xs text-text-muted">{threadDescription(activeThread)}</p>
                  </div>
                </>
              ) : (
                <div>
                  <p className="font-semibold text-brand">Messages</p>
                  <p className="text-xs text-text-muted">Select a chat to view messages</p>
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto bg-[#fdfaf4] px-5 py-4">
              {!activeThread && <EmptyChat />}
              {activeThread && activeMessages.length === 0 && (
                <div className="flex h-full items-center justify-center">
                  <p className="text-sm text-text-muted">No messages yet.</p>
                </div>
              )}
              {activeThread &&
                activeMessages.map((message, index) => {
                  const prevMessage = activeMessages[index - 1]
                  const showDateSeparator = !prevMessage || getDayKey(message.timestamp) !== getDayKey(prevMessage.timestamp)
                  return (
                    <div key={message.id}>
                      {showDateSeparator && (
                        <div className="my-4 flex justify-center">
                          <span className="rounded-md border border-border/40 bg-[#efebe1] px-3 py-1 text-[11px] font-semibold text-brand/80 shadow-sm">
                            {formatDateHeader(message.timestamp)}
                          </span>
                        </div>
                      )}
                      <MessageBubble
                        isSelf={message.senderId === 'self'}
                        message={message}
                        onDelete={deleteMessage}
                      />
                    </div>
                  )
                })}
              <div ref={messagesEndRef} />
            </div>

            {activeThread && (
              <div className="border-t border-border bg-white px-5 py-3">
                {activeThread.canSend ? (
                  <form className="flex items-center gap-3" onSubmit={handleSend}>
                    <input
                      className="flex-1 rounded-lg border border-border bg-[#f9f5ec] px-3 py-2 text-sm outline-none transition focus:border-brand"
                      id="chat-input"
                      onChange={(event) => setInput(event.target.value)}
                      placeholder={`Message ${activeThread.name}`}
                      type="text"
                      value={input}
                    />
                    <button
                      aria-label="Send message"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand text-white transition hover:bg-brand-hover disabled:opacity-40"
                      disabled={!input.trim()}
                      type="submit"
                    >
                      <Send className="h-4 w-4 text-white" color="#ffffff" />
                    </button>
                  </form>
                ) : (
                  <p className="text-center text-xs text-text-muted">Replies are disabled for this chat.</p>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  )
}
