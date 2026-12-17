'use client';

export const dynamic = 'force-dynamic';

import { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  ChevronDown,
  MessageSquare,
  Bot,
  User,
  Clock,
  MoreVertical,
  Eye,
  Download,
  RefreshCw,
  ArrowUpRight,
  Shield,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Loader2,
  Send,
  Activity,
} from 'lucide-react';
import { useWorkspace } from '@/lib/workspace-context';
import { getConversations } from '@/lib/api';

interface Conversation {
  id: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  channel: string;
  status: 'active' | 'resolved' | 'escalated';
  assigneeId: string;
  assigneeName: string;
  department: string;
  priority: string;
  tags: string[];
  messages: Array<{
    id: string;
    sender: 'customer' | 'employee' | 'owner';
    senderName: string;
    content: string;
    timestamp: string;
  }>;
  createdAt: string;
  updatedAt: string;
  relatedOrderId?: string;
  relatedApprovalId?: string;
}

const statusColors: Record<string, string> = {
  active: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  resolved: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  escalated: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
};

const priorityColors: Record<string, string> = {
  P0: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  P1: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  P2: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  P3: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

const channelIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  website_chat: MessageSquare,
  instagram_dm: MessageSquare,
  whatsapp: MessageSquare,
  email: MessageSquare,
  linkedin: MessageSquare,
};

export default function ConversationsPage() {
  const { workspaceId } = useWorkspace();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'resolved' | 'escalated'>('all');
  const [filterChannel, setFilterChannel] = useState<'all' | 'website_chat' | 'instagram_dm' | 'whatsapp' | 'email' | 'linkedin'>('all');
  const [filterDepartment, setFilterDepartment] = useState<'all' | 'sales' | 'customer_support' | 'social_growth' | 'marketing' | 'orders'>('all');
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (workspaceId) {
      loadConversations();
    }
  }, [workspaceId]);

  const loadConversations = async () => {
    if (!workspaceId) return;
    try {
      setLoading(true);
      const { conversations: data } = await getConversations(workspaceId);
      setConversations(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load conversations');
    } finally {
      setLoading(false);
    }
  };

  const filteredConversations = conversations.filter((c) => {
    if (searchQuery && !c.customerName.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !c.customerEmail.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !c.assigneeName.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !c.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()))) return false;
    if (filterStatus !== 'all' && c.status !== filterStatus) return false;
    if (filterChannel !== 'all' && c.channel !== filterChannel) return false;
    if (filterDepartment !== 'all' && c.department !== filterDepartment) return false;
    return true;
  });

  const stats = {
    total: conversations.length,
    active: conversations.filter(c => c.status === 'active').length,
    resolved: conversations.filter(c => c.status === 'resolved').length,
    escalated: conversations.filter(c => c.status === 'escalated').length,
  };

  const handleSendMessage = async (convId: string) => {
    if (!newMessage.trim()) return;
    const message = newMessage;
    setNewMessage('');

    setConversations(prev => prev.map(c => {
      if (c.id !== convId) return c;
      return {
        ...c,
        messages: [...c.messages, {
          id: `msg-${Date.now()}`,
          sender: 'owner',
          senderName: 'You (Owner)',
          content: message,
          timestamp: new Date().toISOString(),
        }],
        updatedAt: new Date().toISOString(),
      };
    }));
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 lg:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Conversations</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">Customer interactions across all channels — managed by your AI workforce</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={loadConversations}
            disabled={loading}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
          <button className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2">
            <Download className="w-4 h-4" />
            Export
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Total" value={stats.total} icon={MessageSquare} color="brand" />
        <StatCard title="Active" value={stats.active} icon={Activity} color="green" />
        <StatCard title="Resolved" value={stats.resolved} icon={CheckCircle} color="blue" />
        <StatCard title="Escalated" value={stats.escalated} icon={AlertTriangle} color="red" />
      </div>

      {/* Layout: List + Detail */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Conversation List */}
        <div className="lg:w-96 flex-shrink-0 flex flex-col">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden flex-1 flex flex-col">
            {/* Filters */}
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search conversations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent text-sm"
                />
              </div>
              <div className="flex flex-col gap-2">
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value as typeof filterStatus)}
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent text-sm"
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="resolved">Resolved</option>
                  <option value="escalated">Escalated</option>
                </select>
                <select
                  value={filterChannel}
                  onChange={(e) => setFilterChannel(e.target.value as typeof filterChannel)}
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent text-sm"
                >
                  <option value="all">All Channels</option>
                  <option value="website_chat">Website Chat</option>
                  <option value="instagram_dm">Instagram DM</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="email">Email</option>
                  <option value="linkedin">LinkedIn</option>
                </select>
                <select
                  value={filterDepartment}
                  onChange={(e) => setFilterDepartment(e.target.value as typeof filterDepartment)}
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent text-sm"
                >
                  <option value="all">All Departments</option>
                  <option value="sales">Sales</option>
                  <option value="customer_support">Support</option>
                  <option value="social_growth">Social & Growth</option>
                  <option value="marketing">Marketing</option>
                  <option value="orders">Orders</option>
                </select>
              </div>
            </div>

            {/* Conversation List */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-sm">
                  No conversations match your filters
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const ChannelIcon = channelIcons[conv.channel] || MessageSquare;
                  return (
                    <button
                      key={conv.id}
                      onClick={() => setSelectedConversation(conv)}
                      className={`w-full p-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors ${
                        selectedConversation?.id === conv.id
                          ? 'bg-brand-50 dark:bg-brand-900/20 border-r-2 border-brand-500'
                          : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[conv.status]}`}>
                            {conv.status.charAt(0).toUpperCase() + conv.status.slice(1)}
                          </span>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${priorityColors[conv.priority]}`}>
                            {conv.priority}
                          </span>
                        </div>
                        <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {new Date(conv.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <h3 className="font-medium text-slate-900 dark:text-white text-sm truncate">{conv.customerName}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{conv.customerEmail}</p>
                      <div className="flex items-center gap-2 mt-2 text-xs">
                        <ChannelIcon className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-slate-500 dark:text-slate-400 capitalize">{conv.channel.replace('_', ' ')}</span>
                        <span className="text-slate-300 dark:text-slate-600">·</span>
                        <Bot className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-slate-500 dark:text-slate-400 truncate max-w-[80px]">{conv.assigneeName}</span>
                      </div>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {conv.tags.slice(0, 3).map(tag => (
                          <span key={tag} className="px-2 py-0.5 rounded text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">{tag}</span>
                        ))}
                        {conv.tags.length > 3 && (
                          <span className="px-2 py-0.5 rounded text-xs bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-500">+{conv.tags.length - 3}</span>
                        )}
                      </div>
                      {conv.relatedOrderId && (
                        <div className="mt-2 px-2 py-1 rounded bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 text-xs">
                          Order: {conv.relatedOrderId}
                        </div>
                      )}
                      {conv.relatedApprovalId && (
                        <div className="mt-2 px-2 py-1 rounded bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400 text-xs">
                          Approval: {conv.relatedApprovalId}
                        </div>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Conversation Detail */}
        <div className="flex-1 min-w-0">
          {selectedConversation ? (
            <ConversationDetail
              conversation={selectedConversation}
              newMessage={newMessage}
              setNewMessage={setNewMessage}
              onSendMessage={handleSendMessage}
            />
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 h-[600px] flex items-center justify-center">
              <div className="text-center">
                <MessageSquare className="w-16 h-16 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
                <p className="text-slate-600 dark:text-slate-400 text-lg">Select a conversation to view details</p>
                <p className="text-sm text-slate-500 dark:text-slate-500 mt-1">Click on any conversation from the list</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ConversationDetail({
  conversation,
  newMessage,
  setNewMessage,
  onSendMessage,
}: {
  conversation: Conversation;
  newMessage: string;
  setNewMessage: (v: string) => void;
  onSendMessage: (id: string) => void;
}) {
  const formatTime = (ts: string) => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const formatDate = (ts: string) => new Date(ts).toLocaleDateString();
  const ChannelIcon = channelIcons[conversation.channel] || MessageSquare;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col h-[700px] overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{conversation.customerName}</h2>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[conversation.status]}`}>
              {conversation.status.charAt(0).toUpperCase() + conversation.status.slice(1)}
            </span>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${priorityColors[conversation.priority]}`}>
              {conversation.priority}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
            <span className="flex items-center gap-1">
              <ChannelIcon className="w-4 h-4" />
              {conversation.channel.replace('_', ' ')}
            </span>
            <span>·</span>
            <span className="flex items-center gap-1">
              <Bot className="w-4 h-4" />
              {conversation.assigneeName}
            </span>
            <span>·</span>
            <span className="flex items-center gap-1">
              <Clock className="w-4 h-4" />
              Started {formatDate(conversation.createdAt)}
            </span>
            {conversation.relatedOrderId && (
              <>
                <span>·</span>
                <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                  <Shield className="w-4 h-4" />
                  Order: {conversation.relatedOrderId}
                </span>
              </>
            )}
            {conversation.relatedApprovalId && (
              <>
                <span>·</span>
                <span className="flex items-center gap-1 text-purple-600 dark:text-purple-400">
                  <Shield className="w-4 h-4" />
                  Approval: {conversation.relatedApprovalId}
                </span>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800" title="Open in new tab">
            <ArrowUpRight className="w-5 h-5" />
          </button>
          <button className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800" title="More options">
            <MoreVertical className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {conversation.messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.sender === 'customer' ? 'justify-start' : 'justify-end'}`}
          >
            <div
              className={`max-w-[70%] rounded-2xl px-4 py-2.5 ${
                msg.sender === 'customer'
                  ? 'bg-brand-100 dark:bg-brand-900/30 text-slate-900 dark:text-white rounded-bl-md'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white rounded-br-md'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  {msg.sender === 'customer' ? '👤' : msg.sender === 'employee' ? '🤖' : '👑'} {msg.senderName}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-500">{formatTime(msg.timestamp)}</span>
              </div>
              <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
            </div>
          </div>
        ))}
        <div id="messages-end" />
      </div>

      {/* Composer */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
        <div className="flex items-end gap-3">
          <div className="flex-1">
            <textarea
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); onSendMessage(conversation.id); } }}
              placeholder="Type a message as owner... (Enter to send, Shift+Enter for new line)"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent resize-none min-h-[48px] max-h-32"
              rows={1}
            />
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Sent as <strong>Owner</strong> — visible to customer and assigned employee
            </p>
          </div>
          <button
            onClick={() => onSendMessage(conversation.id)}
            disabled={!newMessage.trim()}
            className="px-6 py-2.5 rounded-xl bg-brand-600 text-white font-semibold hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed h-12 flex items-center gap-2"
          >
            <Send className="w-5 h-5" />
            Send
          </button>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color }: { title: string; value: number; icon: React.ComponentType<{ className?: string }>; color: string }) {
  const colors: Record<string, string> = {
    brand: 'bg-brand-100 text-brand-600 dark:bg-brand-900/30 dark:text-brand-400',
    green: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400',
    blue: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
    red: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',
    purple: 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400',
  };

  return (
    <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-600 dark:text-slate-400">{title}</p>
          <p className="text-3xl font-bold text-slate-900 dark:text-white mt-1">{value}</p>
        </div>
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${colors[color]}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
}

function handleSendMessage(convId: string) {
  // This is called from the detail component
  // The actual implementation is in the parent component
}