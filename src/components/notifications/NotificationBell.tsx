import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Bell, 
  Check, 
  CheckCheck, 
  ExternalLink, 
  AlertTriangle, 
  Zap, 
  ShieldAlert, 
  DollarSign, 
  Package, 
  Clock, 
  X,
  Sparkles,
  FileText
} from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { notificationService } from '@/services/notificationService';
import type { AppNotification, NotificationType } from '@/types/notification.types';

export const NotificationBell: React.FC = () => {
  const { profile, organization } = useAuthStore();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState<'ALL' | 'UNREAD'>('ALL');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Subscribe to real-time notification stream
  useEffect(() => {
    if (!organization?.id || !profile?.id) return;

    const unsubscribe = notificationService.subscribeToNotifications(
      organization.id,
      profile.id,
      (updatedList) => {
        setNotifications(updatedList);
      },
      profile.role
    );

    return () => unsubscribe();
  }, [organization?.id, profile?.id, profile?.role]);

  // Close popup on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const handleToggleRead = async (e: React.MouseEvent, notif: AppNotification) => {
    e.stopPropagation();
    const nextState = !notif.isRead;
    try {
      await notificationService.setReadStatus(notif.id, nextState);
      setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, isRead: nextState } : n));
    } catch (err) {
      console.error('Error toggling notification read state:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (!organization?.id || !profile?.id) return;
    try {
      await notificationService.markAllAsRead(organization.id, profile.id);
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (err) {
      console.error('Error marking all as read:', err);
    }
  };

  const handleNotificationClick = async (notif: AppNotification) => {
    if (!notif.isRead) {
      await notificationService.markAsRead(notif.id);
      setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, isRead: true } : n));
    }
    setIsOpen(false);
    if (notif.link) {
      navigate(notif.link);
    }
  };

  const getNotificationIcon = (type: NotificationType) => {
    switch (type) {
      case 'QUOTATION_APPROVAL_REQUIRED':
        return <FileText className="h-4 w-4 text-amber-500" />;
      case 'QUOTATION_APPROVED':
        return <Check className="h-4 w-4 text-emerald-500" />;
      case 'QUOTATION_CHANGES_REQUESTED':
        return <AlertTriangle className="h-4 w-4 text-orange-500" />;
      case 'QUOTATION_ACCEPTED':
      case 'SALES_ORDER_CREATED':
        return <Zap className="h-4 w-4 text-solar-500" />;
      case 'STOCK_SHORTAGE':
      case 'LOW_STOCK':
        return <AlertTriangle className="h-4 w-4 text-amber-500" />;
      case 'PAYMENT_RECEIVED':
        return <DollarSign className="h-4 w-4 text-emerald-500" />;
      case 'DISPATCH_COMPLETED':
        return <Package className="h-4 w-4 text-blue-500" />;
      case 'INVOICE_OVERDUE':
      case 'FOLLOWUP_OVERDUE':
        return <ShieldAlert className="h-4 w-4 text-rose-500" />;
      case 'LEAD_ASSIGNED':
      case 'FOLLOWUP_DUE':
      default:
        return <Clock className="h-4 w-4 text-indigo-500" />;
    }
  };

  const formatRelativeTime = (isoString: string) => {
    const diffMs = Date.now() - new Date(isoString).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  const displayedList = filter === 'UNREAD' 
    ? notifications.filter(n => !n.isRead) 
    : notifications;

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-lg text-slate-600 hover:text-navy-900 hover:bg-slate-100 transition-colors cursor-pointer border border-slate-200"
        title="Notifications"
        aria-label="Notifications"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow-xs animate-pulse">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Flyout Panel */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-slate-200 shadow-2xl z-50 overflow-hidden text-navy-900 animate-in fade-in slide-in-from-top-2 duration-150">
          {/* Header */}
          <div className="p-3.5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold tracking-tight text-navy-900">Notifications</span>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-solar-100 text-solar-800 text-[10px] font-bold">
                  {unreadCount} new
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  className="text-[11px] font-semibold text-solar-600 hover:text-solar-700 flex items-center gap-1 cursor-pointer transition-colors"
                  title="Mark all as read"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  <span>Mark all read</span>
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-0.5 rounded-md hover:bg-slate-200/50 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex border-b border-slate-100 px-3 pt-2 gap-3 text-xs font-semibold bg-white">
            <button
              onClick={() => setFilter('ALL')}
              className={`pb-2 border-b-2 cursor-pointer transition-colors ${
                filter === 'ALL'
                  ? 'border-solar-500 text-solar-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              onClick={() => setFilter('UNREAD')}
              className={`pb-2 border-b-2 cursor-pointer transition-colors ${
                filter === 'UNREAD'
                  ? 'border-solar-500 text-solar-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          {/* Notification List */}
          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
            {displayedList.length === 0 ? (
              <div className="p-8 text-center flex flex-col items-center justify-center text-slate-400">
                <Sparkles className="h-8 w-8 text-slate-300 mb-2 stroke-[1.5]" />
                <p className="text-xs font-semibold text-slate-600">All caught up!</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {filter === 'UNREAD' ? 'No unread notifications' : 'No notifications yet'}
                </p>
              </div>
            ) : (
              displayedList.map((notif) => (
                <div
                  key={notif.id}
                  onClick={() => handleNotificationClick(notif)}
                  className={`p-3.5 flex items-start gap-3 hover:bg-slate-50 transition-colors cursor-pointer group ${
                    !notif.isRead ? 'bg-solar-50/20' : ''
                  }`}
                >
                  <div className="p-2 rounded-xl bg-slate-100 border border-slate-200/80 shrink-0 mt-0.5">
                    {getNotificationIcon(notif.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <h4 className={`text-xs truncate ${!notif.isRead ? 'font-bold text-navy-900' : 'font-medium text-slate-700'}`}>
                        {notif.title}
                      </h4>
                      <span className="text-[10px] text-slate-400 whitespace-nowrap">
                        {formatRelativeTime(notif.createdAt)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                      {notif.message}
                    </p>
                    {notif.metadata?.actionText && (
                      <div className="mt-1">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          {notif.metadata.actionText} →
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0 pt-0.5">
                    <button
                      onClick={(e) => handleToggleRead(e, notif)}
                      className={`p-1 rounded cursor-pointer transition-colors ${
                        notif.isRead
                          ? 'text-emerald-600 hover:text-amber-600 hover:bg-amber-50'
                          : 'text-slate-400 hover:text-solar-600 hover:bg-solar-100/50'
                      }`}
                      title={notif.isRead ? 'Mark as unread' : 'Mark as read'}
                    >
                      <Check className="h-3 w-3" />
                    </button>
                    {notif.link && (
                      <span className="text-slate-300 group-hover:text-solar-600 transition-colors">
                        <ExternalLink className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
