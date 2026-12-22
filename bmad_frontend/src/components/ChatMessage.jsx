import React from 'react';
import TaskCompleteCard from './TaskCompleteCard';

const ChatMessage = ({ message, index, onOpenWorkspace }) => {
  if (message.type === 'project_artifact') {
    return (
      <div className="w-full max-w-3xl mx-auto flex justify-start my-2 transform scale-95 origin-left px-4">
        <TaskCompleteCard 
          taskId={message.taskId}
          monitorData={message.monitorData}
          onOpenWorkspace={onOpenWorkspace}
        />
      </div>
    );
  }
  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getMessageType = (type) => {
    switch (type) {
      case 'user':
        return {
          avatar: 'U',
          avatarBg: 'bg-primary/10 border border-border/10 dark:border-primary/20',
          bubbleClass: 'bg-primary text-primary-foreground rounded-2xl self-end shadow-sm',
          align: 'flex-row-reverse space-x-reverse'
        };
      case 'assistant':
      case 'bot':
        return {
          avatar: 'AI',
          avatarBg: 'bg-background-soft border border-border/40 dark:bg-secondary/40 dark:border-border/60',
          bubbleClass: 'bg-card text-foreground rounded-2xl border border-border/60 dark:border-border self-start shadow-sm',
          avatarIconClass: 'text-primary'
        };
      case 'system':
        return {
          avatar: 'S',
          avatarBg: 'bg-secondary/40 border border-border/20 dark:bg-secondary/60 dark:border-border/40',
          bubbleClass: 'bg-background-soft text-muted-foreground/80 border border-border/40 rounded-xl self-start app-text-metadata',
          align: 'flex-row'
        };
      case 'error':
        return {
          avatar: '!',
          avatarBg: 'bg-red-500/10 border border-red-500/20 text-red-500',
          bubbleClass: 'bg-red-500/5 text-red-500 border border-red-500/20 rounded-xl self-start font-medium',
          align: 'flex-row'
        };
      default:
        return {
          avatar: '?',
          avatarBg: 'bg-background-soft border border-border/20 dark:border-border/40',
          bubbleClass: 'bg-card text-foreground rounded-xl border border-border/40 self-start',
          align: 'flex-row'
        };
    }
  };

  const messageType = getMessageType(message.type);

  return (
    <div className={`message-enter flex ${messageType.align || 'flex-row'} gap-4 mb-8 w-full max-w-3xl mx-auto px-4`}>
      {/* Avatar */}
      <div className={`w-9 h-9 ${messageType.avatarBg} rounded-xl flex items-center justify-center flex-shrink-0 mt-1 transition-all hover:scale-105 group/avatar`}>
        <span className={`app-text-metadata ${message.type === 'assistant' || message.type === 'bot' ? 'text-primary' : 'text-foreground/60'}`}>
          {messageType.avatar}
        </span>
      </div>

      {/* Bubble Content */}
      <div className="flex flex-col max-w-[85%]">
        <div className={`${messageType.bubbleClass} px-5 py-3 relative overflow-hidden group`}>
          <div className={`text-[14px] leading-relaxed whitespace-pre-wrap font-normal ${message.type === 'user' ? 'text-primary-foreground' : 'text-foreground/90'}`}>
            {message.content}
          </div>
        </div>

        {/* Metadata */}
        <div className={`flex items-center gap-2 mt-2 px-1 app-text-metadata opacity-40 ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}>
          <span>{message.type === 'user' ? 'You' : 'SureAi'}</span>
          <span className="opacity-30">•</span>
          <span>{formatTime(message.timestamp)}</span>
        </div>
      </div>
    </div>
  );
};

export default ChatMessage; 