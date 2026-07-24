import { useContext, useState } from 'react'
import { useNavigate } from 'react-router'

function parseDescription(description) {
  if (!description) return {}
  const regNoMatch = description.match(/Student .*?\((.*?)\) requested/)
  const deptMatch = description.match(/Department:\s*(.*)/)
  const semMatch = description.match(/Semester:\s*(.*?), Section:/)
  const secMatch = description.match(/Section:\s*(.*)/)
  const emailMatch = description.match(/University Email:\s*(.*)/)
  const phoneMatch = description.match(/Contact Phone:\s*(.*)/)
  const addressMatch = description.match(/Local Address:\s*([\s\S]*)/)

  return {
    regNo: regNoMatch ? regNoMatch[1].trim() : '',
    department: deptMatch ? deptMatch[1].trim() : '',
    semester: semMatch ? semMatch[1].trim() : '',
    section: secMatch ? secMatch[1].trim() : '',
    email: emailMatch ? emailMatch[1].trim() : '',
    phone: phoneMatch ? phoneMatch[1].trim() : '',
    address: addressMatch ? addressMatch[1].trim() : '',
  }
}
import { useAuth } from '../../../../hooks/useAuth.js'
import {
  AlertTriangle,
  Bell,
  BookOpen,
  Calendar,
  CheckCheck,
  ClipboardList,
  CreditCard,
  DollarSign,
  FileText,
  MessageSquare,
  Star,
} from 'lucide-react'
import { Button } from '../../../../components/common/Button.jsx'
import { Card } from '../../../../components/common/Card.jsx'
import { PageHeader } from '../../../../components/common/PageHeader.jsx'
import { NotificationContext } from '../../../../contexts/notificationContext.js'
import { cn } from '../../../../lib/utils.js'

const ICON_MAP = {
  AlertTriangle,
  Bell,
  BookOpen,
  Calendar,
  ClipboardList,
  CreditCard,
  DollarSign,
  FileText,
  MessageSquare,
  Star,
}

const TYPE_STYLE = {
  announcement: 'bg-blue-50 border-blue-200 text-blue-700',
  assignment:   'bg-purple-50 border-purple-200 text-purple-700',
  grade:        'bg-green-50 border-green-200 text-green-700',
  attendance:   'bg-orange-50 border-orange-200 text-orange-700',
  fee:          'bg-red-50 border-red-200 text-red-700',
  broadcast:    'bg-[#fef9ee] border-accent/30 text-accent',
  message:      'bg-brand/5 border-brand/20 text-brand',
  access_request: 'bg-yellow-50 border-yellow-200 text-yellow-700',
}

const TABS = ['All', 'Unread', 'Announcements', 'Assignments', 'Grades', 'Attendance']

function formatTime(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const now = new Date()
  const diffMin = Math.floor((now - d) / 60000)
  if (diffMin < 1) return 'Just now'
  if (diffMin < 60) return `${diffMin}m ago`
  const diffH = Math.floor(diffMin / 60)
  if (diffH < 24) return `${diffH}h ago`
  
  if (d.getFullYear() === now.getFullYear()) {
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
  }
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function NotifIcon({ name, typeStyle }) {
  const Icon = ICON_MAP[name] ?? Bell
  return (
    <span
      className={cn(
        'flex h-10 w-10 shrink-0 items-center justify-center rounded-full border',
        typeStyle,
      )}
    >
      <Icon className="h-5 w-5" />
    </span>
  )
}

function NotifCard({ notif, onRead }) {
  const typeStyle = TYPE_STYLE[notif.type] ?? TYPE_STYLE.broadcast
  return (
    <button
      type="button"
      onClick={() => onRead(notif.id)}
      className={cn(
        'flex w-full items-start gap-4 rounded-xl border p-4 text-left transition-all duration-150 hover:shadow-md',
        notif.unread
          ? 'border-brand/20 bg-white shadow-sm'
          : 'border-border bg-surface opacity-80',
      )}
    >
      <NotifIcon name={notif.icon} typeStyle={typeStyle} />
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className={cn('text-sm font-semibold', notif.unread ? 'text-text-heading' : 'text-text-muted')}>
            {notif.title}
          </p>
          <span className="shrink-0 text-[11px] text-text-muted">{formatTime(notif.timestamp)}</span>
        </div>
        <p className="mt-1 text-sm leading-relaxed text-text-muted">{notif.description}</p>
        <div className="mt-2 flex items-center gap-2">
          <span
            className={cn(
              'inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide',
              typeStyle,
            )}
          >
            {notif.type}
          </span>
          {notif.unread && (
            <span className="h-2 w-2 rounded-full bg-accent" aria-label="Unread" />
          )}
        </div>
      </div>
    </button>
  )
}

export function NotificationsPage() {
  const navigate = useNavigate()
  const { role } = useAuth()
  const { notifications, unreadCount, markAsRead, markAllRead } =
    useContext(NotificationContext)

  const [activeTab, setActiveTab] = useState('All')

  const handleNotifClick = (id) => {
    markAsRead(id)
    const notif = notifications.find((n) => n.id === id)
    if (notif?.type === 'chat') {
      navigate(`/${role}/messages`, { state: { selectEmail: notif.senderEmail } })
    } else if (notif?.type === 'access_request') {
      const details = parseDescription(notif.description)
      navigate('/admin/users', {
        state: {
          autofillStudent: {
            name: notif.senderName,
            email: notif.senderEmail,
            regNo: details.regNo,
            department: details.department,
            semester: details.semester,
            section: details.section,
            phone: details.phone,
            address: details.address,
          }
        }
      })
    }
  }

  const filtered = notifications.filter((n) => {
    if (activeTab === 'All') return true
    if (activeTab === 'Unread') return n.unread
    if (activeTab === 'Announcements') return n.type === 'announcement' || n.type === 'broadcast'
    if (activeTab === 'Assignments') return n.type === 'assignment'
    if (activeTab === 'Grades') return n.type === 'grade'
    if (activeTab === 'Attendance') return n.type === 'attendance'
    return true
  })

  return (
    <>
      <PageHeader
        title="Notifications"
        description={
          unreadCount > 0
            ? `${unreadCount} unread notification${unreadCount !== 1 ? 's' : ''}`
            : 'All caught up!'
        }
        actions={
          unreadCount > 0 && (
            <Button onClick={markAllRead} type="button" variant="secondary">
              <CheckCheck className="mr-1.5 h-4 w-4" />
              Mark all read
            </Button>
          )
        }
      />

      {/* Tabs */}
      <div className="mt-5 flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={cn(
              'rounded-full px-4 py-1.5 text-sm font-semibold transition',
              activeTab === tab
                ? 'bg-brand !text-white shadow-md'
                : 'bg-white border border-border text-text-muted hover:bg-brand-light',
            )}
          >
            {tab}
            {tab === 'Unread' && unreadCount > 0 && (
              <span className="ml-1.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="mt-5 space-y-3">
        {filtered.length === 0 && (
          <Card className="flex flex-col items-center py-14 text-center">
            <Bell className="mb-3 h-10 w-10 text-text-muted/40" />
            <p className="font-semibold text-text-muted">No notifications here</p>
            <p className="mt-1 text-sm text-text-muted">
              {activeTab === 'Unread' ? "You're all caught up!" : 'Nothing in this category yet.'}
            </p>
          </Card>
        )}
        {filtered.map((notif) => (
          <NotifCard key={notif.id} notif={notif} onRead={handleNotifClick} />
        ))}
      </div>
    </>
  )
}
