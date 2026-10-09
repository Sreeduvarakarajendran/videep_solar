import React from 'react';
import { 
  PlusCircle, 
  UserCheck, 
  PhoneCall, 
  CalendarClock, 
  MessageSquare, 
  RefreshCw, 
  Trophy, 
  FileText,
  Clock
} from 'lucide-react';
import { ActivityTimelineItem } from '@/types';

interface ActivityTimelineProps {
  activities?: ActivityTimelineItem[];
  emptyMessage?: string;
}

export const ActivityTimeline: React.FC<ActivityTimelineProps> = ({ 
  activities = [], 
  emptyMessage = 'No activities recorded yet.' 
}) => {
  if (activities.length === 0) {
    return (
      <div className="py-8 text-center text-xs text-muted-foreground bg-secondary/20 rounded-xl border border-dashed border-border">
        <Clock className="h-6 w-6 mx-auto mb-2 text-muted-foreground/60" />
        <p>{emptyMessage}</p>
      </div>
    );
  }

  const getIcon = (type: ActivityTimelineItem['type']) => {
    switch (type) {
      case 'LEAD_CREATED':
        return <PlusCircle className="h-4 w-4 text-emerald-400" />;
      case 'LEAD_ASSIGNED':
        return <UserCheck className="h-4 w-4 text-blue-400" />;
      case 'CALL':
        return <PhoneCall className="h-4 w-4 text-amber-400" />;
      case 'FOLLOW_UP':
        return <CalendarClock className="h-4 w-4 text-purple-400" />;
      case 'REMARKS':
        return <MessageSquare className="h-4 w-4 text-sky-400" />;
      case 'STATUS_CHANGE':
        return <RefreshCw className="h-4 w-4 text-orange-400" />;
      case 'OPPORTUNITY_CREATED':
        return <Trophy className="h-4 w-4 text-solar-400" />;
      case 'QUOTATION_CREATED':
        return <FileText className="h-4 w-4 text-teal-400" />;
      default:
        return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getBadgeColor = (type: ActivityTimelineItem['type']) => {
    switch (type) {
      case 'LEAD_CREATED':
        return 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400';
      case 'LEAD_ASSIGNED':
        return 'bg-blue-500/10 border-blue-500/30 text-blue-400';
      case 'CALL':
        return 'bg-amber-500/10 border-amber-500/30 text-amber-400';
      case 'FOLLOW_UP':
        return 'bg-purple-500/10 border-purple-500/30 text-purple-400';
      case 'REMARKS':
        return 'bg-sky-500/10 border-sky-500/30 text-sky-400';
      case 'STATUS_CHANGE':
        return 'bg-orange-500/10 border-orange-500/30 text-orange-400';
      case 'OPPORTUNITY_CREATED':
        return 'bg-solar-500/15 border-solar-500/40 text-solar-400 font-semibold';
      case 'QUOTATION_CREATED':
        return 'bg-teal-500/10 border-teal-500/30 text-teal-400';
      default:
        return 'bg-secondary text-muted-foreground border-border';
    }
  };

  return (
    <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-border/60">
      {activities.map((item) => (
        <div key={item.id} className="relative group">
          {/* Node Icon */}
          <div className="absolute -left-6 top-0.5 w-5 h-5 rounded-full bg-background border border-border flex items-center justify-center shadow-sm">
            {getIcon(item.type)}
          </div>

          {/* Activity Content Box */}
          <div className="bg-card/70 border border-border/70 rounded-lg p-3 text-xs shadow-sm hover:border-solar-500/30 transition-all">
            <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${getBadgeColor(item.type)}`}>
                  {item.title}
                </span>
                <span className="font-semibold text-foreground">{item.performedByName || 'System'}</span>
              </div>
              <span className="text-[10px] text-muted-foreground">
                {new Date(item.createdAt).toLocaleString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>

            <p className="text-slate-300 leading-relaxed mt-1">
              {item.description}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
};
