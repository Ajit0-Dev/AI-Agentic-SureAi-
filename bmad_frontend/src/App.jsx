import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/card';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Textarea } from './components/ui/textarea';
import { Label } from './components/ui/label';
import { Badge } from './components/ui/badge';
import { Alert, AlertDescription } from './components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './components/ui/select';
import { Separator } from './components/ui/separator';
import { ScrollArea } from './components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './components/ui/dialog';
import WorkflowManager from './components/WorkflowManager';
import WorkflowSelector from './components/WorkflowSelector';
import AgentManager from './components/AgentManager';
import TaskMonitor from './components/TaskMonitor';
import MonitorStats from './components/MonitorStats';
import MCPManager from './components/MCPManager';
import ChatInterface from './components/ChatInterface';
import ErrorBoundary from './components/ErrorBoundary';
import jobProService from './services/jobProService.js';
import ProviderManager from './components/Provider/ProviderManager';
import ConfigurationManager from './components/Configuration/ConfigurationManager';
import MCPEndpointsManager from './components/MCPEndpoints/MCPEndpointsManager';
import HistoryManager from './components/HistoryManager';
import providerService from './components/Provider/providerService';
import ProviderModelSelector from './components/Provider/ProviderModelSelector';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import {
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Play,
  Pause,
  Square,
  Upload,
  Settings,
  Users,
  Workflow,
  FileText,
  Activity,
  CheckCircle,
  XCircle,
  Clock,
  Save,
  RotateCcw,
  Plus,
  Trash2,
  GripVertical,
  Edit,
  Eye,
  Loader2,
  MessageSquare,
  Bot,
  Send,
  Menu,
  X,
  ChevronRight,
  RefreshCw,
  Minus,
  Maximize2,
  Server,
  ArrowLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Routes, Route, Navigate, useLocation, useNavigate, Link, NavLink } from 'react-router-dom';
import NavigationHeader from './components/NavigationHeader';
import './App.css';
import { API_BASE_URL, getApiUrl } from './config/environment';
import { useAuth } from './context/AuthContext';
import Login from './components/Auth/Login';

// Backend URL configuration - Use centralized environment config

// Sortable Workflow Item Component
function SortableWorkflowItem({ agentName, index, agents, onRemove }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: agentName });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-2 p-3 border rounded bg-background transition-colors sortable-item ${isDragging ? 'dragging' : ''}`}
      {...attributes}
      {...listeners}
    >
      <GripVertical className="w-4 h-4 text-gray-400 grip-handle" />
      <div className="flex-1">
        <div className="font-medium">
          {agents[agentName]?.display_name || agentName}
        </div>
        <div className="app-text-metadata opacity-60">
          Step {index + 1}
        </div>
      </div>
      <Button
        size="sm"
        variant="outline"
        onClick={(e) => {
          e.stopPropagation();
          onRemove(index);
        }}
      >
        <Trash2 className="w-4 h-4" />
      </Button>
    </div>
  );
}

function App() {
  const { isAuthenticated, user, loading, logout, getAuthHeader } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // State management
  const [activeSection, setActiveSection] = useState('chat');
  const [isSwitching, setIsSwitching] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [userPrompt, setUserPrompt] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [currentTask, setCurrentTask] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [config, setConfig] = useState({});
  const [usage, setUsage] = useState({});
  const [agents, setAgents] = useState({});
  const [defaultWorkflow, setDefaultWorkflow] = useState([]);
  const [customWorkflow, setCustomWorkflow] = useState([]);
  const [customAgentPrompts, setCustomAgentPrompts] = useState({});
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [moduleSubView, setModuleSubView] = useState(null); // { name: 'Editor', onBack: () => ... }
  const [notification, setNotification] = useState(null);
  const [apiKey, setApiKey] = useState('');
  const [otherKey1, setOtherKey1] = useState('');
  const [otherKey2, setOtherKey2] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const [llxprtApiKey, setLlxprtApiKey] = useState('');
  const [keyRotationEvents, setKeyRotationEvents] = useState([]);
  const [lastKeyStatus, setLastKeyStatus] = useState(null);
  const [llxprtModel, setLlxprtModel] = useState('qwen/qwen3-coder');
  const [llxprtBaseUrl, setLlxprtBaseUrl] = useState('https://openrouter.ai/api/v1');
  const [llxprtProvider, setLlxprtProvider] = useState('openai');
  const [editingAgent, setEditingAgent] = useState(null);
  const [editingPrompt, setEditingPrompt] = useState('');
  const [selectedWorkflow, setSelectedWorkflow] = useState(null);
  const [showWorkflowSelector, setShowWorkflowSelector] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [selectedChatId, setSelectedChatId] = useState(null);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [isPublic, setIsPublic] = useState(false);
  const [newTaskMode, setNewTaskMode] = useState(false);
  const [showRecentTasksMenu, setShowRecentTasksMenu] = useState(false);
  // FLF workflow state
  const [flfUrl, setFlfUrl] = useState('');
  const [flfFolderName, setFlfFolderName] = useState('');
  const [isWaitingForTask, setIsWaitingForTask] = useState(false);
  const [waitingTaskPrompt, setWaitingTaskPrompt] = useState('');
  const [waitingStartTime, setWaitingStartTime] = useState(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [fetchingTasks, setFetchingTasks] = useState(false);
  const [lastFetchTime, setLastFetchTime] = useState(0);
  const [initialLoading, setInitialLoading] = useState(true);
  const [debugPanelOpen, setDebugPanelOpen] = useState(true);
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('sureai-theme') || 'light';
    }
    return 'light';
  });
  const [providers, setProviders] = useState([]);
  const [selectedProviderId, setSelectedProviderId] = useState('auto');
  const [isLoadingProviders, setIsLoadingProviders] = useState(false);
  const [hasLiveTask, setHasLiveTask] = useState(false);
  const fileInputRef = useRef(null);
  const globalRefreshRef = useRef(null);

  // Navigation handlers
  const handleSectionChange = (sectionId) => {
    navigate(`/${sectionId}`);
  };

  // Keep activeSection in sync with URL
  useEffect(() => {
    const path = location.pathname.split('/')[1];
    if (path) {
      setActiveSection(path);
    } else {
      navigate('/chat', { replace: true });
    }
  }, [location.pathname, navigate]);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('sureai-theme', newTheme);
    showNotification(`Theme switched to ${newTheme} mode`, 'info');
  };

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const handleBack = () => {
    navigate(-1);
  };

  // Helper function to check if io8 Default workflow is selected
  const isIo8DefaultWorkflow = () => {
    return selectedWorkflow && selectedWorkflow.name === 'io8 Default';
  };

  const handleAddSelectedFiles = (fileList) => {
    const newFiles = Array.from(fileList || []);
    if (newFiles.length === 0) return;
    // Deduplicate by name+size (basic heuristic)
    setSelectedFiles((prev) => {
      const seen = new Set(prev.map(f => `${f.name}:${f.size}`));
      const appended = [...prev];
      for (const f of newFiles) {
        const key = `${f.name}:${f.size}`;
        if (!seen.has(key)) {
          appended.push(f);
          seen.add(key);
        }
      }
      return appended;
    });
  };

  const handleRemoveSelectedFile = (index) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  // Drag and drop sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Available models
  const availableModels = [
    'gemini-2.5-flash',
    'gemini-2.5-pro',
    'gemini-1.5-pro',
    'gemini-1.5-flash',
    'gemini-1.0-pro'
  ];

  // Navigation items
  // Navigation items grouped by category for Manus-style sidebar
  const navigationItems = [
    { id: 'chat', label: 'Chat', icon: MessageSquare, description: 'New task', category: 'Main' },
    { id: 'monitor', label: 'Monitor', icon: Activity, description: 'Live progress', category: 'Main' },
    { id: 'history', label: 'History', icon: Clock, description: 'Past tasks', category: 'Main' },

    { id: 'agents', label: 'Agents', icon: Users, description: 'Prompt studio', category: 'Tools' },
    { id: 'workflows', label: 'Workflows', icon: Workflow, description: 'Flow builder', category: 'Tools' },
    { id: 'mcp', label: 'MCP', icon: Settings, description: 'Server management', category: 'Tools' },

    { id: 'settings', label: 'Settings', icon: Settings, description: 'App config', category: 'System' },
    { id: 'provider', label: 'Provider', icon: Bot, description: 'AI Models', category: 'System' },
    { id: 'configuration', label: 'Configuration', icon: Settings, description: 'API Keys', category: 'System' },
    { id: 'mcp_endpoints', label: 'MCP Endpoints', icon: Server, description: 'Advanced MCP', category: 'System' }
  ];

  // Fetch data on component mount
  useEffect(() => {
    const initializeData = async () => {
      try {
        setInitialLoading(true);

        // JobPro configuration is handled automatically by the service
        // No need to force refresh on every app load

        await Promise.all([
          fetchTasks(),
          fetchConfig(),
          fetchUsage(),
          fetchAgents(),
          fetchDefaultWorkflow(),
          fetchProvider()
        ]);
      } catch (error) {
        console.error('❌ Error initializing data:', error);
      } finally {
        setInitialLoading(false);
      }
    };

    initializeData();

    // Cleanup function
    return () => {
      // No cleanup needed for global refresh
    };
  }, []);

  // Monitor API key rotation events
  useEffect(() => {
    if (config.gemini_api_keys_status && lastKeyStatus) {
      const currentStatus = config.gemini_api_keys_status;

      // Check if key rotation occurred
      if (currentStatus.current_key_index !== lastKeyStatus.current_key_index) {
        const oldKeyIndex = lastKeyStatus.current_key_index;
        const newKeyIndex = currentStatus.current_key_index;

        // Find the old and new keys
        const oldKey = lastKeyStatus.keys?.[oldKeyIndex];
        const newKey = currentStatus.keys?.[newKeyIndex];

        if (oldKey && newKey) {
          const rotationEvent = {
            id: Date.now(),
            timestamp: new Date().toISOString(),
            type: 'key_rotation',
            message: `🔄 API key rotated from Key ${oldKeyIndex + 1} to Key ${newKeyIndex + 1}`,
            details: {
              from: `Key ${oldKeyIndex + 1}`,
              to: `Key ${newKeyIndex + 1}`,
              reason: oldKey.is_exhausted ? 'Quota exhausted' : 'Manual rotation',
              oldKeyStatus: oldKey.is_exhausted ? 'Exhausted' : 'Active',
              newKeyStatus: 'Active'
            }
          };

          setKeyRotationEvents(prev => [rotationEvent, ...prev.slice(0, 9)]); // Keep last 10 events

          // Show enhanced notification
          showKeyRotationNotification(rotationEvent);
        }
      }

      // Check for new exhausted keys
      if (currentStatus.keys && lastKeyStatus.keys) {
        currentStatus.keys.forEach((key, index) => {
          const lastKey = lastKeyStatus.keys?.[index];
          if (lastKey && !lastKey.is_exhausted && key.is_exhausted) {
            const exhaustionEvent = {
              id: Date.now(),
              timestamp: new Date().toISOString(),
              type: 'key_exhausted',
              message: `⚠️ API Key ${index + 1} marked as exhausted`,
              details: {
                keyIndex: index + 1,
                reason: key.exhaustion_reason || 'Unknown',
                timestamp: key.exhausted_at
              }
            };

            setKeyRotationEvents(prev => [exhaustionEvent, ...prev.slice(0, 9)]);
            showKeyRotationNotification(exhaustionEvent);
          }
        });
      }

      // Update last status
      setLastKeyStatus(currentStatus);
    } else if (config.gemini_api_keys_status) {
      // First time loading
      setLastKeyStatus(config.gemini_api_keys_status);
    }
  }, [config.gemini_api_keys_status]);

  /* 
  // Periodic config refresh to detect key rotation events
  useEffect(() => {
    const interval = setInterval(() => {
      // Only refresh if we're on the settings page or if there are active tasks
      // Include cancelled tasks to ensure we stop polling for them
      const hasActiveTasks = tasks.some(task =>
        task.status === 'in_progress' || task.status === 'cancelled'
      );
      if (activeSection === 'settings' || hasActiveTasks) {
        fetchConfig();
      }
    }, 10000); // Refresh every 10 seconds

    return () => clearInterval(interval);
  }, [activeSection, tasks]);
  */

  /*
  // Immediate config refresh when key rotation is detected in TaskMonitor
  useEffect(() => {
    const handler = () => {
      try {
        fetchConfig();
      } catch (e) { }
    };
    const delayed = () => {
      try {
        // Some backends mark exhaustion slightly after rotation; re-fetch after short delay
        setTimeout(() => fetchConfig(), 1500);
        setTimeout(() => fetchConfig(), 4000);
      } catch (e) { }
    };
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('app:key-rotated', handler);
      window.addEventListener('app:key-rotated', delayed);
      window.addEventListener('app:key-exhausted', handler);
      window.addEventListener('app:key-exhausted', delayed);
    }
    return () => {
      if (typeof window !== 'undefined' && window.removeEventListener) {
        window.removeEventListener('app:key-rotated', handler);
        window.removeEventListener('app:key-rotated', delayed);
        window.removeEventListener('app:key-exhausted', handler);
        window.removeEventListener('app:key-exhausted', delayed);
      }
    };
  }, []);
  */

  // Debug section changes
  useEffect(() => {
    console.log('Active section changed to:', activeSection);
    console.log('Current state:', {
      tasks: tasks.length,
      chatHistory: chatHistory.length,
      agents: Object.keys(agents).length,
      isSubmitting
    });
  }, [activeSection, tasks, chatHistory, agents, isSubmitting]);

  // Global automatic refresh when waiting for task (works regardless of active section)
  useEffect(() => {
    if (isWaitingForTask) {
      console.log('🔄 Starting global automatic refresh for task creation...');
      if (!globalRefreshRef.current) {
        globalRefreshRef.current = setInterval(() => {
          console.log('🔄 Global auto-refreshing tasks...');
          fetchTasks().catch(error => {
            console.error('Error during global auto-refresh:', error);
          });
        }, 1000);
        // Immediate fetch
        fetchTasks().catch(error => {
          console.error('Error during global immediate fetch:', error);
        });
      }
    } else {
      if (globalRefreshRef.current) {
        clearInterval(globalRefreshRef.current);
        globalRefreshRef.current = null;
      }
    }
    return () => {
      if (globalRefreshRef.current) {
        clearInterval(globalRefreshRef.current);
        globalRefreshRef.current = null;
      }
    };
  }, [isWaitingForTask]);

  // Automatic refresh when waiting for task creation (monitor section specific)
  useEffect(() => {
    if (isWaitingForTask && activeSection === 'monitor') {
      console.log('🔄 Monitor section active, ensuring refresh is working...');

      // The global refresh should already be running, just ensure we're on monitor
      // and show the UI properly
    } else if (activeSection !== 'monitor' && isWaitingForTask) {
      console.log('🔄 Switched away from monitor, but global refresh continues...');
    }
  }, [isWaitingForTask, activeSection]);



  // Check if waiting task has been created
  useEffect(() => {
    if (isWaitingForTask && tasks.length > 0) {
      console.log('🔍 Checking for matching task...', {
        isWaitingForTask,
        waitingTaskPrompt,
        tasksCount: tasks.length,
        tasks: tasks.map(t => ({ id: t.task_id, prompt: t.prompt, status: t.status }))
      });

      // Check if any task matches the waiting prompt (more flexible matching)
      const matchingTask = tasks.find(task => {
        // Check if task was created recently (within last 2 minutes)
        const taskCreatedRecently = task.created_at &&
          (Date.now() - new Date(task.created_at).getTime()) < 2 * 60 * 1000;

        // Check if prompt matches (case-insensitive, partial match)
        const promptMatches = task.prompt && waitingTaskPrompt &&
          (task.prompt.toLowerCase().includes(waitingTaskPrompt.toLowerCase()) ||
            waitingTaskPrompt.toLowerCase().includes(task.prompt.toLowerCase()));

        // Check if status indicates the task is active
        const isActiveStatus = task.status === 'in_progress' || task.status === 'queued' || task.status === 'pending';

        console.log('🔍 Task check:', {
          taskId: task.task_id,
          taskPrompt: task.prompt,
          waitingPrompt: waitingTaskPrompt,
          promptMatches,
          isActiveStatus,
          taskCreatedRecently,
          created_at: task.created_at
        });

        return (promptMatches || taskCreatedRecently) && isActiveStatus;
      });

      if (matchingTask) {
        console.log('✅ Task created successfully:', matchingTask.task_id);
        setIsWaitingForTask(false);
        setWaitingTaskPrompt('');
        setWaitingStartTime(null);
        setElapsedTime(0);
        setSelectedTaskId(matchingTask.task_id);
        setCurrentTask(matchingTask); // Set current task for split-screen interface

        // Show success notification
        showNotification(`Task created successfully! Task ID: ${matchingTask.task_id.slice(0, 8)}`, 'success');
      } else {
        // Fallback: if we have tasks but none match, check if any were created recently
        const recentTasks = tasks.filter(task => {
          const taskCreatedRecently = task.created_at &&
            (Date.now() - new Date(task.created_at).getTime()) < 2 * 60 * 1000;
          const isActiveStatus = task.status === 'in_progress' || task.status === 'queued' || task.status === 'pending';
          return taskCreatedRecently && isActiveStatus;
        });

        if (recentTasks.length > 0) {
          console.log('🔄 Fallback: Found recent tasks, assuming one is ours:', recentTasks[0]);
          const fallbackTask = recentTasks[0];
          setIsWaitingForTask(false);
          setWaitingTaskPrompt('');
          setWaitingStartTime(null);
          setElapsedTime(0);
          setSelectedTaskId(fallbackTask.task_id);
          setCurrentTask(fallbackTask); // Set current task for split-screen interface

          // Show success notification
          showNotification(`Task detected! Task ID: ${fallbackTask.task_id.slice(0, 8)}`, 'success');
        }
      }
    }
  }, [tasks, isWaitingForTask, waitingTaskPrompt]);

  // Cleanup waiting state when switching sections
  useEffect(() => {
    if (activeSection !== 'monitor') {
      // Don't stop the waiting state when switching sections
      // Only stop if we're explicitly done waiting
      console.log('🔄 Switched away from monitor, keeping waiting state active');
    }
  }, [activeSection]);

  // Timeout for waiting state (5 minutes)
  useEffect(() => {
    if (isWaitingForTask) {
      const timeout = setTimeout(() => {
        console.log('⏰ Waiting timeout reached (5 minutes)');
        setIsWaitingForTask(false);
        setWaitingTaskPrompt('');
        setWaitingStartTime(null);
        setElapsedTime(0);
        showNotification('Task creation timeout reached. Please check JobPro status or try again.', 'warning');
      }, 5 * 60 * 1000); // 5 minutes

      return () => clearTimeout(timeout);
    }
  }, [isWaitingForTask]);

  // Additional timeout for when tasks exist but none match (2 minutes)
  useEffect(() => {
    if (isWaitingForTask && tasks.length > 0) {
      const timeout = setTimeout(() => {
        console.log('⏰ Task detection timeout reached (2 minutes)');
        // Check if we have any recent tasks that might be ours
        const recentTasks = tasks.filter(task => {
          const taskCreatedRecently = task.created_at &&
            (Date.now() - new Date(task.created_at).getTime()) < 5 * 60 * 1000; // 5 minutes
          const isActiveStatus = task.status === 'in_progress' || task.status === 'queued' || task.status === 'pending';
          return taskCreatedRecently && isActiveStatus;
        });

        if (recentTasks.length > 0) {
          console.log('🔄 Timeout fallback: Using most recent task:', recentTasks[0]);
          const fallbackTask = recentTasks[0];
          setIsWaitingForTask(false);
          setWaitingTaskPrompt('');
          setWaitingStartTime(null);
          setElapsedTime(0);
          setSelectedTaskId(fallbackTask.task_id);
          setCurrentTask(fallbackTask); // Set current task for split-screen interface

          showNotification(`Task detected via timeout fallback! Task ID: ${fallbackTask.task_id.slice(0, 8)}`, 'info');
        } else {
          console.log('⏰ No recent tasks found, stopping waiting state');
          setIsWaitingForTask(false);
          setWaitingTaskPrompt('');
          setWaitingStartTime(null);
          setElapsedTime(0);
          showNotification('No matching task found. Please check JobPro status or try again.', 'warning');
        }
      }, 2 * 60 * 1000); // 2 minutes

      return () => clearTimeout(timeout);
    }
  }, [isWaitingForTask, tasks]);

  // Update elapsed time every second when waiting
  useEffect(() => {
    if (isWaitingForTask && waitingStartTime) {
      const interval = setInterval(() => {
        setElapsedTime(Math.floor((Date.now() - waitingStartTime) / 1000));
      }, 1000);

      return () => clearInterval(interval);
    } else {
      setElapsedTime(0);
    }
  }, [isWaitingForTask, waitingStartTime]);

  // API functions
  const fetchTasks = async () => {
    try {
      // Debounce: prevent fetching if last fetch was less than 1 second ago
      const now = Date.now();
      if (now - lastFetchTime < 1000) {
        console.log('⏭️ Skipping fetchTasks - too soon since last fetch');
        return;
      }

      console.log('📡 fetchTasks called at:', new Date().toLocaleTimeString());
      setFetchingTasks(true);
      setLastFetchTime(now);
      console.log('Fetching tasks from:', `${API_BASE_URL}/tasks`);
      const response = await fetch(`${API_BASE_URL}/tasks`, {
        headers: {
          ...getAuthHeader()
        }
      });
      console.log('Tasks response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('Tasks data received:', {
          count: data.tasks?.length || 0,
          tasks: data.tasks?.map(t => ({ id: t.task_id, prompt: t.prompt, status: t.status, created_at: t.created_at }))
        });
        setTasks(data.tasks || []);

        // Check if there is any live task currently running in the backend
        const liveTask = data.tasks?.find(t => t.is_alive);
        setHasLiveTask(!!liveTask);

        // Removed auto-selection logic to prevent stale tasks from persistently showing on reload.
        // The user must now explicitly select a task or start a new one to see the monitor.
        // However, if we're in the middle of a session and currentTask is already set, we keep it.
      } else {
        console.error('Failed to fetch tasks:', response.status);
        setTasks([]);
      }
    } catch (error) {
      console.error('Error fetching tasks:', error);
      setTasks([]);
    } finally {
      setFetchingTasks(false);
    }
  };

  const fetchConfig = async () => {
    try {
      console.log('Fetching config from:', `${API_BASE_URL}/config`);
      const response = await fetch(`${API_BASE_URL}/config`, {
        headers: {
          ...getAuthHeader()
        }
      });
      console.log('Config response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('Config data:', data);
        setConfig(data);
        setSelectedModel(data.current_model || 'gemini-2.5-flash');

        // Handle Gemini API keys
        if (data.gemini_api_keys_status && data.gemini_api_keys_status.keys) {
          const keys = data.gemini_api_keys_status.keys;
          // Set primary key (first available key)
          if (keys.length > 0) {
            setApiKey(''); // Don't preload secrets
          }
          // Note: We don't preload the other keys for security
        }

        if (data.llxprt) {
          setLlxprtApiKey(''); // do not preload secrets into inputs
          setLlxprtModel(data.llxprt.model_name || 'qwen/qwen3-coder');
          setLlxprtBaseUrl(data.llxprt.base_url || 'https://openrouter.ai/api/v1');
          setLlxprtProvider(data.llxprt.provider || 'openai');
        }
      } else {
        console.error('Failed to fetch config:', response.status);
      }
    } catch (error) {
      console.error('Error fetching config:', error);
    }
  };

  const fetchUsage = async () => {
    try {
      console.log('Fetching usage from:', `${API_BASE_URL}/usage/summary`);
      const response = await fetch(`${API_BASE_URL}/usage/summary`, {
        headers: {
          ...getAuthHeader()
        }
      });
      console.log('Usage response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('Usage data:', data);
        setUsage(data);
      } else {
        console.error('Failed to fetch usage:', response.status);
      }
    } catch (error) {
      console.error('Error fetching usage:', error);
    }
  };

  const fetchAgents = async () => {
    try {
      console.log('Fetching agents from:', `${API_BASE_URL}/agents/prompts`);
      const response = await fetch(`${API_BASE_URL}/agents/prompts`, {
        headers: {
          ...getAuthHeader()
        }
      });
      console.log('Agents response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('Agents data:', data);
        setAgents(data.agents || {});
      } else {
        console.error('Failed to fetch agents:', response.status);
      }
    } catch (error) {
      console.error('Error fetching agents:', error);
    }
  };

  const fetchProvider = async () => {
    try {
      console.log('Fetching providers from:', `${API_BASE_URL}/llm/config`);
      setIsLoadingProviders(true);
      const data = await providerService.getProviders();
      console.log('Providers data:', data);

      const providerList = Array.isArray(data) ? data : (data.configs || []);
      setProviders(providerList);

      // Set default provider if not already selected
      if (providerList.length > 0 && !selectedProviderId) {
        const defaultProvider = providerList.find(p => p.is_default) || providerList[0];
        setSelectedProviderId(defaultProvider.id);
      }
    } catch (error) {
      console.error('Error fetching providers:', error);
    } finally {
      setIsLoadingProviders(false);
    }
  };

  const fetchDefaultWorkflow = async () => {
    try {
      console.log('Fetching workflow from:', `${API_BASE_URL}/workflows/default`);
      const response = await fetch(`${API_BASE_URL}/workflows/default`, {
        headers: {
          ...getAuthHeader()
        }
      });
      console.log('Workflow response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('Workflow data:', data);
        setDefaultWorkflow(data.workflow_sequence || []);
        setCustomWorkflow(data.workflow_sequence || []);
      } else {
        console.error('Failed to fetch workflow:', response.status);
      }
    } catch (error) {
      console.error('Error fetching default workflow:', error);
    }
  };

  // Notification helper
  const showNotification = (message, type = 'info', duration = 5000) => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), duration);
  };

  // Enhanced notification for key rotation events
  const showKeyRotationNotification = (event) => {
    const message = event.type === 'key_rotation'
      ? `🔄 API key rotated: ${event.details.from} → ${event.details.to}`
      : `⚠️ API key exhausted: ${event.details.keyIndex}`;

    const type = event.type === 'key_rotation' ? 'info' : 'warning';
    const duration = event.type === 'key_rotation' ? 8000 : 10000; // Longer duration for important events

    showNotification(message, type, duration);
  };

  // Task submission
  const handleSubmitTask = async () => {
    // Check if this is FLF workflow and validate inputs
    const isFlfWorkflow = selectedWorkflow && selectedWorkflow.name && selectedWorkflow.name.toLowerCase().includes('flf');
    if (isFlfWorkflow && (!flfUrl.trim() || !flfFolderName.trim())) {
      showNotification('Please enter both repository URL and folder name for the FLF workflow.', 'error');
      return;
    }

    // For FLF workflow, modify the user prompt to include both URL and folder name
    let finalUserPrompt = userPrompt.trim();
    if (isFlfWorkflow && flfUrl.trim() && flfFolderName.trim()) {
      finalUserPrompt = `First, clone the repository from ${flfUrl}. Then, analyze the field patterns in ${flfFolderName} using the Universal Field Analysis Context Guide`;
    }

    if (!finalUserPrompt) {
      showNotification('Please enter a prompt', 'error');
      return;
    }


    setIsSubmitting(true);
    try {
      const normalizedSelectedSequence = selectedWorkflow && selectedWorkflow.agent_sequence
        ? (Array.isArray(selectedWorkflow.agent_sequence)
          ? selectedWorkflow.agent_sequence
          : (typeof selectedWorkflow.agent_sequence === 'string'
            ? (() => { try { return JSON.parse(selectedWorkflow.agent_sequence); } catch { return []; } })()
            : []))
        : null;

      // Check if JobPro is enabled
      if (jobProService.isJobProEnabled()) {
        console.log('Submitting task through JobPro queue');

        // Submit task to JobPro

        const result = await jobProService.submitTask(
          finalUserPrompt,
          selectedWorkflow?.id || null,
          normalizedSelectedSequence || (customWorkflow.length > 0 ? customWorkflow : null),
          Object.keys(customAgentPrompts).length > 0 ? customAgentPrompts : null,
          {},
          selectedProviderId === 'auto' ? null : selectedProviderId
        );

        if (result.success) {
          showNotification(`Task queued successfully! JobPro will process it shortly.`, 'success');

          // Add to chat history
          const newChatItem = {
            id: `queued-${Date.now()}`,
            type: 'user',
            content: userPrompt,
            timestamp: new Date(),
            taskId: 'queued'
          };

          const botResponse = {
            id: `bot-queued-${Date.now()}`,
            type: 'bot',
            content: `Task queued successfully! JobPro will process your request using ${selectedWorkflow?.name || 'Default'} workflow. Check the JobPro status panel for queue information.`,
            timestamp: new Date(),
            taskId: 'queued'
          };

          setChatHistory(prev => [...prev, newChatItem, botResponse]);
          setUserPrompt('');
          setFlfUrl('');
          setFlfFolderName('');
          setCustomAgentPrompts({});
          setSelectedWorkflow(null);
          setSelectedFiles([]);

          // If files are selected, queue upload jobs
          if (selectedFiles && selectedFiles.length > 0) {
            // Note: File uploads will be uploaded when JobPro processes the main task
            console.log('Files will be uploaded when JobPro processes the main task');
          }

          // Set waiting state for automatic refresh
          setIsWaitingForTask(true);
          setWaitingTaskPrompt(userPrompt);
          setWaitingStartTime(Date.now());
          setNewTaskMode(false);

          // Stay in chat section but wait for task creation
          // The task will be automatically detected and currentTask will be set
        } else {
          throw new Error(result.error || 'Failed to queue task');
        }
      } else {
        // Fallback to direct API call if JobPro is disabled
        console.log('JobPro disabled, using direct API call');

        const payload = {
          prompt: finalUserPrompt,
          workflow_id: selectedWorkflow?.id || null,
          workflow_sequence: normalizedSelectedSequence || (customWorkflow.length > 0 ? customWorkflow : null),
          agent_specific_prompts: Object.keys(customAgentPrompts).length > 0 ? customAgentPrompts : null,
          llm_config_id: selectedProviderId === 'auto' ? null : selectedProviderId
        };


        console.log('Submitting task with payload:', payload);
        console.log('API URL:', `${API_BASE_URL}/tasks`);

        const response = await fetch(`${API_BASE_URL}/tasks`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeader()
          },
          body: JSON.stringify(payload),
        });

        console.log('Response status:', response.status);
        console.log('Response ok:', response.ok);

        if (response.ok) {
          const data = await response.json();
          console.log('Task created successfully:', data);

          // Upload any selected files to the task's uploads folder
          if (selectedFiles && selectedFiles.length > 0) {
            for (const file of selectedFiles) {
              const formData = new FormData();
              formData.append('file', file);
              try {
                await fetch(`${API_BASE_URL}/tasks/${data.task_id}/upload`, {
                  method: 'POST',
                  headers: {
                    ...getAuthHeader()
                  },
                  body: formData,
                });
              } catch (e) {
                console.warn('Upload failed for file', file?.name, e);
              }
            }
            // After uploads complete, trigger requirement_builder to extract from .sureai/uploads
            try {
              await fetch(`${API_BASE_URL}/tasks/${data.task_id}/reexecute`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  ...getAuthHeader()
                },
                body: JSON.stringify({
                  user_prompt: 'Analyze all files in .sureai/uploads and for each file create a strict per-file JSON next to it (<basename>.json). Also create an index at .sureai/requirements_extracted.json listing the per-file outputs.',
                  workflow_sequence: ['requirement_builder']
                })
              });
            } catch (e) {
              console.warn('Could not trigger requirement builder re-execution', e);
            }
          }

          showNotification(`Task created! Chat session linked: ${data.chat_id ? data.chat_id.slice(0, 8) : data.task_id.slice(0, 8)}`, 'success');

          // Add to chat history
          const newChatItem = {
            id: data.task_id,
            type: 'user',
            content: finalUserPrompt,
            timestamp: new Date(),
            taskId: data.task_id,
            chatId: data.chat_id
          };

          const botResponse = {
            id: `bot-${data.task_id}`,
            type: 'bot',
            content: `✅ Task created! SureAi is processing your request using ${selectedWorkflow?.name || 'Default'} workflow.

🗂 Chat ID: ${data.chat_id ? data.chat_id.slice(0, 8) : 'N/A'}
📋 Task ID: ${data.task_id.slice(0, 8)}`,
            timestamp: new Date(),
            taskId: data.task_id,
            chatId: data.chat_id
          };

          setChatHistory(prev => [...prev, newChatItem, botResponse]);
          setUserPrompt('');
          setFlfUrl('');
          setFlfFolderName('');
          setCustomAgentPrompts({});
          setSelectedWorkflow(null);
          setSelectedFiles([]);

          // Store the linked chat_id so history tab can highlight it
          if (data.chat_id) {
            setSelectedChatId(data.chat_id);
          }

          // Set the current task to show the split-screen interface
          setCurrentTask(data);
          setNewTaskMode(false);

          // Refresh tasks list
          fetchTasks();
        } else {
          const errorData = await response.json().catch(() => ({ error: 'Unknown error occurred' }));
          console.error('Task creation failed:', errorData);
          showNotification(`Error: ${errorData.error || 'Failed to create task'}`, 'error');
        }
      }
    } catch (error) {
      console.error('Task submission error:', error);
      showNotification(`Error: ${error.message || 'Failed to submit task'}`, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Configuration update
  const handleUpdateConfig = async () => {
    try {
      const payload = {};

      // Handle Gemini API keys with position-based updates
      if (apiKey.trim()) {
        // Update primary key at position 0
        const addPrimaryResponse = await fetch(`${API_BASE_URL}/config/gemini/keys`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeader()
          },
          body: JSON.stringify({
            api_key: apiKey.trim(),
            position: 0  // Primary key position
          }),
        });

        if (!addPrimaryResponse.ok) {
          const error = await addPrimaryResponse.json();
          showNotification(`Error updating primary API key: ${error.error}`, 'error');
          return;
        }
      }

      // Update other keys if provided
      if (otherKey1.trim()) {
        const addOther1Response = await fetch(`${API_BASE_URL}/config/gemini/keys`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeader()
          },
          body: JSON.stringify({
            api_key: otherKey1.trim(),
            position: 1  // Other key 1 position
          }),
        });

        if (!addOther1Response.ok) {
          const error = await addOther1Response.json();
          showNotification(`Error updating other API key 1: ${error.error}`, 'error');
          return;
        }
      }

      if (otherKey2.trim()) {
        const addOther2Response = await fetch(`${API_BASE_URL}/config/gemini/keys`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeader()
          },
          body: JSON.stringify({
            api_key: otherKey2.trim(),
            position: 2  // Other key 2 position
          }),
        });

        if (!addOther2Response.ok) {
          const error = await addOther2Response.json();
          showNotification(`Error updating other API key 2: ${error.error}`, 'error');
          return;
        }
      }

      // Update other configuration
      if (selectedModel) payload.current_model = selectedModel;
      const llxprtPayload = {};
      if (llxprtApiKey.trim()) llxprtPayload.api_key = llxprtApiKey.trim();
      if (llxprtModel && llxprtModel.trim()) llxprtPayload.model = llxprtModel.trim();
      if (llxprtBaseUrl && llxprtBaseUrl.trim()) llxprtPayload.base_url = llxprtBaseUrl.trim();
      if (llxprtProvider && llxprtProvider.trim()) llxprtPayload.provider = llxprtProvider.trim();
      if (Object.keys(llxprtPayload).length > 0) payload.llxprt = llxprtPayload;

      // Update other config if there's anything to update
      if (Object.keys(payload).length > 0) {
        const response = await fetch(`${API_BASE_URL}/config`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const error = await response.json();
          showNotification(`Error updating configuration: ${error.error}`, 'error');
          return;
        }
      }

      showNotification('Configuration updated successfully', 'success');
      setApiKey('');
      setOtherKey1('');
      setOtherKey2('');
      setLlxprtApiKey('');
      fetchConfig();

    } catch (error) {
      showNotification('Network error occurred', 'error');
    }
  };

  // Agent prompt management
  const handleUpdateAgentPrompt = async (agentName, newPrompt) => {
    try {
      const response = await fetch(`${API_BASE_URL}/agents/prompts/${agentName}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt: newPrompt }),
      });

      if (response.ok) {
        showNotification(`Updated prompt for ${agentName}`, 'success');
        fetchAgents();
        setEditingAgent(null);
        setEditingPrompt('');
      } else {
        const error = await response.json();
        showNotification(`Error: ${error.error}`, 'error');
      }
    } catch (error) {
      showNotification('Network error occurred', 'error');
    }
  };

  const handleResetAgentPrompt = async (agentName) => {
    try {
      const response = await fetch(`${API_BASE_URL}/agents/prompts/${agentName}/reset`, {
        method: 'POST',
      });

      if (response.ok) {
        showNotification(`Reset prompt for ${agentName} to default`, 'success');
        fetchAgents();
      } else {
        const error = await response.json();
        showNotification(`Error: ${error.error}`, 'error');
      }
    } catch (error) {
      showNotification('Network error occurred', 'error');
    }
  };

  // Workflow management
  const addAgentToWorkflow = (agentName) => {
    setCustomWorkflow([...customWorkflow, agentName]);
  };

  const removeAgentFromWorkflow = (index) => {
    const newWorkflow = customWorkflow.filter((_, i) => i !== index);
    setCustomWorkflow(newWorkflow);
  };

  const resetWorkflow = () => {
    setCustomWorkflow([...defaultWorkflow]);
  };

  // Filter out unwanted agents
  const filteredAgents = Object.fromEntries(
    Object.entries(agents).filter(
      ([agentName]) => agentName !== 'beastmode' && agentName !== 'design_architect'
    )
  );

  const filteredWorkflow = customWorkflow.filter(
    (agentName) => agentName !== 'beastmode' && agentName !== 'design_architect'
  );

  // Drag and drop handlers
  const handleDragEnd = (event) => {
    const { active, over } = event;

    if (active.id !== over.id) {
      setCustomWorkflow((items) => {
        const oldIndex = items.indexOf(active.id);
        const newIndex = items.indexOf(over.id);

        return arrayMove(items, oldIndex, newIndex);
      });
      showNotification('Workflow order updated', 'success');
    }
  };

  const handleDragStart = (event) => {
    console.log('Drag started:', event.active.id);
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'in_progress':
      case 'received':
        return <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />;
      case 'paused':
        return <Pause className="w-4 h-4 text-yellow-500" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  // Render chat interface
  const renderChatInterface = () => {
    try {
      console.log('renderChatInterface called with:', { currentTask, selectedWorkflow, selectedChatId });

      // If we have a current task OR a selected history chat, show the split-screen chat interface
      if (currentTask || selectedChatId) {
        return (
          <ChatInterface
            task={currentTask}
            selectedChatId={selectedChatId}
            onBack={() => {
              setCurrentTask(null);
              setSelectedTaskId(null);
              setSelectedChatId(null);
              setNewTaskMode(true);
            }}
            onRefresh={fetchTasks}
            selectedWorkflow={selectedWorkflow}
            onWorkflowSelect={(workflow) => {
              console.log('App.jsx onWorkflowSelect called with:', workflow);
              setSelectedWorkflow(workflow);
            }}
            agents={filteredAgents}
            selectedFiles={selectedFiles}
            onFileSelect={handleAddSelectedFiles}
            onFileRemove={handleRemoveSelectedFile}
            recentTasks={tasks}
            selectedTaskId={selectedTaskId}
            onSelectTask={(task) => {
              setCurrentTask(task);
              setSelectedTaskId(task.task_id);
              setSelectedChatId(null);
              setActiveSection('chat');
              setNewTaskMode(false);
            }}
            providers={providers}
            selectedProviderId={selectedProviderId}
            onProviderChange={setSelectedProviderId}
            isLoadingProviders={isLoadingProviders}
          />
        );
      }

      // Unified Home Screen: Manus-Style Horizontal Layout
      if (!currentTask) {
        return (
          <div className="flex flex-col h-full bg-background overflow-hidden relative">
            <div className="flex-1 flex flex-col items-center justify-center max-w-5xl mx-auto w-full px-6 py-12 overflow-y-auto custom-scrollbar">

              {/* Optional Top Right: Recent Tasks Quick Access (if tasks exist) */}
              {tasks.length > 0 && (
                <div className="absolute top-6 right-6 fade-slide-in z-50">
                  <Dialog open={showRecentTasksMenu} onOpenChange={setShowRecentTasksMenu}>
                    <DialogTrigger asChild>
                      <button className="flex items-center gap-2 px-4 py-1.5 rounded-full border border-border bg-card/60 backdrop-blur-md app-text-metadata hover:bg-secondary cursor-pointer transition-all shadow-sm">
                        <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                        History ({tasks.length})
                      </button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl bg-card border border-border shadow-2xl overflow-hidden rounded-3xl">
                      <DialogHeader className="pt-2">
                        <DialogTitle className="serif-heading text-2xl font-medium tracking-tight">Recent Generations</DialogTitle>
                      </DialogHeader>
                      <div className="max-h-[60vh] overflow-y-auto mt-2 px-1 pb-4 custom-scrollbar space-y-2">
                        {tasks.map((task) => {
                          const statusColors = {
                            in_progress: "bg-blue-500/10 border-blue-500/20 text-blue-600 dark:text-blue-400",
                            queued: "bg-yellow-500/10 border-yellow-500/20 text-yellow-600 dark:text-yellow-400",
                            pending: "bg-purple-500/10 border-purple-500/20 text-purple-600 dark:text-purple-400",
                            completed: "bg-green-500/10 border-green-500/20 text-green-600 dark:text-green-400",
                            failed: "bg-red-500/10 border-red-500/20 text-red-600 dark:text-red-400",
                            cancelled: "bg-gray-500/10 border-gray-500/20 text-gray-500",
                          };
                          const statusClass = statusColors[task.status] || statusColors.pending;
                          return (
                            <button
                              key={task.task_id}
                              onClick={() => { setCurrentTask(task); setSelectedTaskId(task.task_id); setShowRecentTasksMenu(false); }}
                              className="w-full text-left p-4 rounded-2xl border border-border hover:border-foreground/20 hover:bg-secondary/30 transition-all flex items-start gap-4 cursor-pointer"
                            >
                              <div className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${task.status === 'completed' ? 'bg-green-500' : 'bg-blue-500 animate-pulse'}`} />
                              <div className="flex-1 overflow-hidden">
                                <div className="app-text-label truncate mb-1">
                                  {task.user_prompt || task.prompt || 'Untitled Orchestration'}
                                </div>
                                <div className="flex items-center gap-3 app-text-metadata uppercase mt-2">
                                  <span className={`px-2 py-0.5 rounded border ${statusClass}`}>
                                    {(task.status || 'pending')}
                                  </span>
                                  <span>ID: {task.task_id.slice(0, 8)}</span>
                                  <span>•</span>
                                  <span>{new Date(task.created_at).toLocaleDateString()}</span>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              )}

              {/* Hero Section */}
              <div className="text-center mb-10 fade-slide-in">
                <h1 className="hero-greeting">How can SureAi help you?</h1>
                <p className="hero-subtext">Architect your vision with an orchestrated multi-agent system.</p>
              </div>

              {/* Main Interactive Layout */}
              <div className="w-full max-w-4xl space-y-8 fade-slide-in" style={{ animationDelay: '0.1s' }}>

                {/* Horizontal Suggestion Chips */}
                <div className="flex flex-wrap justify-center gap-3 mb-4">
                  {[
                    { label: 'Build Fullstack App', prompt: 'Create a full-stack React application with Node.js backend for...' },
                    { label: 'Optimize API', prompt: 'Review and optimize this FastAPI endpoint for performance:' },
                    { label: 'Security Audit', prompt: 'Perform a security audit on this code snippet:' },
                    { label: 'Architecture Plan', prompt: 'Design a scalable cloud architecture for...' },
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      onClick={() => setUserPrompt(chip.prompt)}
                      className="suggestion-chip px-5 py-2.5 app-text-label"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>

                {/* FLF Context — Shown conditionally */}
                {selectedWorkflow && selectedWorkflow.name && selectedWorkflow.name.toLowerCase().includes('flf') && (
                  <div className="app-card border-green-500/20 bg-green-500/5 p-5 space-y-4 rounded-3xl">
                    <div className="app-text-metadata text-green-600 uppercase text-center">Active Context: FLF Repository Workflow</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="app-text-metadata opacity-40 ml-1">GitHub Repo URL</label>
                        <Input placeholder="https://github.com/..." value={flfUrl} onChange={(e) => setFlfUrl(e.target.value)} className="app-input h-11 app-text-metadata rounded-2xl border-none shadow-sm" />
                      </div>
                      <div className="space-y-1">
                        <label className="app-text-metadata opacity-40 ml-1">Project Folder</label>
                        <Input placeholder="my-awesome-project" value={flfFolderName} onChange={(e) => setFlfFolderName(e.target.value)} className="app-input h-11 app-text-metadata rounded-2xl border-none shadow-sm" />
                      </div>
                    </div>
                  </div>
                )}

                {/* Selected Files Pills */}
                {selectedFiles?.length > 0 && (
                  <div className="flex flex-wrap justify-center gap-2 mb-2 px-4">
                    {selectedFiles.map((f, idx) => (
                      <div key={`${f.name}:${f.size}:${idx}`} className="flex items-center gap-1.5 px-3 py-1.5 bg-card border border-border rounded-full app-text-metadata shadow-sm">
                        <span className="truncate max-w-[150px]">{f.name}</span>
                        <button className="text-muted-foreground hover:text-destructive transition-colors cursor-pointer" onClick={() => handleRemoveSelectedFile(idx)}><X className="w-3 h-3" /></button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Production-Ready Integrated Super Pill */}
                <div className="integrated-pill bg-card border border-border shadow-2xl rounded-[40px] p-3 sm:p-4 relative transition-all duration-300 focus-within:ring-1 focus-within:ring-primary/20 focus-within:border-primary/30">
                  <Textarea
                    placeholder="Describe your task in detail..."
                    value={userPrompt}
                    onChange={(e) => setUserPrompt(e.target.value)}
                    className="min-h-[100px] max-h-[400px] border-none shadow-none focus-visible:ring-0 p-4 bg-transparent resize-none text-lg sm:text-xl leading-relaxed placeholder:text-muted-foreground/40 w-full mb-3"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmitTask(); }
                    }}
                  />

                  <div className="flex flex-wrap items-center justify-between border-t border-border/40 pt-4 mt-2 gap-4 px-3">
                    {/* Left Side: Minimalist Selectors */}
                    <div className="flex items-center gap-3">
                      <ProviderModelSelector
                        providers={providers}
                        selectedProviderId={selectedProviderId}
                        onProviderChange={setSelectedProviderId}
                        isLoading={isLoadingProviders}
                        minimal={true}
                      />
                      <WorkflowSelector
                        onWorkflowSelect={(workflow) => { setSelectedWorkflow(workflow); }}
                        selectedWorkflow={selectedWorkflow}
                        agents={filteredAgents}
                        minimal={true}
                      />
                    </div>

                    {/* Right Side: Actions */}
                    <div className="flex items-center gap-1.5 pb-1">
                      <input
                        id="home-file-upload-manus"
                        type="file"
                        multiple
                        onChange={(e) => { handleAddSelectedFiles(e.target.files); e.target.value = null; }}
                        className="sr-only"
                        ref={fileInputRef}
                      />
                      <label htmlFor="home-file-upload-manus">
                        <Button variant="ghost" size="icon" className="rounded-full w-9 h-9 text-muted-foreground hover:bg-secondary/60 cursor-pointer" asChild>
                          <span className="inline-flex items-center justify-center" title="Attach Files"><Upload className="w-4.5 h-4.5" /></span>
                        </Button>
                      </label>
                      <Button
                        onClick={handleSubmitTask}
                        disabled={
                          (!userPrompt.trim() && !(selectedWorkflow && selectedWorkflow.name && selectedWorkflow.name.toLowerCase().includes('flf'))) ||
                          (selectedWorkflow && selectedWorkflow.name && selectedWorkflow.name.toLowerCase().includes('flf') && (!flfFolderName.trim() || !flfUrl.trim())) ||
                          isSubmitting
                        }
                        size="icon"
                        className="rounded-full w-10 h-10 bg-primary hover:opacity-90 text-primary-foreground transition-all active:scale-95 shadow-lg shadow-primary/10 cursor-pointer flex-shrink-0"
                      >
                        {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Send className="w-4 h-4 ml-0.5" /></>}
                      </Button>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </div>
        );
      }
    } catch (error) {
      console.error('Error rendering chat interface:', error);
      return (
        <div className="flex flex-col h-full items-center justify-center bg-background">
          <div className="text-center app-text-muted">
            <Bot className="w-12 h-12 mx-auto mb-4 app-text-muted" />
            <p>Error loading chat interface</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 app-button-primary"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
  };

  // Handle task resumption from history
  const handleResumeTask = async (taskId) => {
    try {
      showNotification('Initiating task restoration...', 'info');

      // 1. Cancel any existing hanging processes for this task
      await fetch(`${API_BASE_URL}/tasks/${taskId}/cancel`, {
        method: 'POST',
        headers: { ...getAuthHeader() }
      });

      // 2. Call resume API
      const response = await fetch(`${API_BASE_URL}/tasks/${taskId}/resume-workflow`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeader()
        },
        body: JSON.stringify({ user_prompt: undefined })
      });

      if (response.ok) {
        showNotification('Task successfully restored and resumed', 'success');

        // 3. Navigation and selection
        setSelectedTaskId(taskId);
        const existingTask = tasks.find(t => t.task_id === taskId);
        if (existingTask) {
          setCurrentTask({ ...existingTask, status: 'in_progress' });
        } else {
          setCurrentTask({ task_id: taskId, status: 'in_progress' });
        }

        // Switch to monitor section to see the progress
        setActiveSection('monitor');
      } else {
        const error = await response.json();
        showNotification(`Restoration failed: ${error.detail || 'Unknown error'}`, 'error');
      }
    } catch (error) {
      console.error('Error resuming task:', error);
      showNotification('Network error during restoration', 'error');
    }
  };

  // Render agents section
  const renderAgentsSection = () => (
    <div className="flex-1 w-full max-w-[1400px] mx-auto px-4 md:px-8 py-6">
      <AgentManager onSubViewChange={(view) => setModuleSubView(view)} />
    </div>
  );

  // Render workflows section
  const renderWorkflowsSection = () => (
    <div className="flex-1 w-full max-w-[1400px] mx-auto px-4 md:px-8 py-6">
      <WorkflowManager
        agents={filteredAgents}
        onSubViewChange={(view) => setModuleSubView(view)}
        onWorkflowSelect={(workflow) => {
          setSelectedWorkflow(workflow);
          const seq = Array.isArray(workflow.agent_sequence)
            ? workflow.agent_sequence
            : (typeof workflow.agent_sequence === 'string'
              ? (() => { try { return JSON.parse(workflow.agent_sequence); } catch { return []; } })()
              : []);
          setCustomWorkflow(seq);
        }}
      />
    </div>
  );

  // Render monitor section
  const renderMonitorSection = () => {
    try {
      const selectedTask = tasks.find(t => t.task_id === selectedTaskId);

      return (
        <div className="flex-1 flex flex-col animate-in fade-in duration-500 overflow-hidden">
          {/* Header & Mini Stats Unified Strip */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 mb-10 border-b border-border/10 pb-6">
            <div className="text-center md:text-left">
              <h2 className="text-2xl font-semibold tracking-tight text-foreground uppercase tracking-widest">
                Task Monitor
              </h2>
              <p className="text-muted-foreground/40 text-sm font-medium">
                Real-time oversight of automated development workflows
              </p>
            </div>

            <div className="flex items-center bg-secondary/10 px-1 rounded-2xl border border-border/20 shadow-sm backdrop-blur-md">
              <MonitorStats tasks={tasks} />
            </div>

            <div className="flex items-center gap-3">
              {isWaitingForTask && (
                <Badge variant="outline" className="bg-blue-500/10 text-blue-400 border-blue-500/20 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest animate-pulse">
                  Syncing...
                </Badge>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={fetchTasks}
                className="h-8 w-8 p-0 hover:bg-secondary/40 rounded-full"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${fetchingTasks ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </div>

          {/* Dashboard Control Surface */}
          <div className="flex flex-col lg:flex-row gap-0 border border-border/20 rounded-[32px] overflow-hidden bg-card/30 backdrop-blur-2xl shadow-2xl h-[calc(100vh-240px)] min-h-[500px]">

            {/* Minimalist Sidebar (Task Queue) */}
            <div className="w-full lg:w-[320px] border-r border-border/20 flex flex-col bg-card/20 h-full overflow-hidden shrink-0">
              <div className="px-6 py-5 border-b border-border/20 flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-[0.25em] text-muted-foreground/80">Queue</span>
                <span className="text-[11px] font-mono font-bold bg-secondary/80 px-2.5 py-0.5 rounded-full text-foreground/70">{tasks.length}</span>
              </div>

              <ScrollArea className="h-full custom-scrollbar">
                <div className="p-0 h-full">
                  {tasks.length === 0 ? (
                    <div className="py-20 text-center opacity-20">
                      <Clock className="w-8 h-8 mx-auto mb-2" />
                      <p className="text-[10px] uppercase font-bold tracking-widest leading-loose">No History</p>
                    </div>
                  ) : (
                    tasks.map((t) => {
                      const isActive = selectedTaskId === t.task_id;
                      const statusConfig = {
                        completed: { color: 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]' },
                        failed: { color: 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.4)]' },
                        in_progress: { color: 'bg-blue-500 animate-pulse shadow-[0_0_10px_rgba(59,130,246,0.6)]' },
                        queued: { color: 'bg-yellow-500 shadow-[0_0_8px_rgba(234,179,8,0.4)]' }
                      };
                      const config = statusConfig[t.status] || statusConfig.in_progress;

                      return (
                        <button
                          key={t.task_id}
                          onClick={() => setSelectedTaskId(isActive ? null : t.task_id)}
                          className={`w-full group px-4 py-3.5 rounded-2xl flex items-center gap-3.5 transition-all duration-300 relative overflow-hidden ${isActive ? 'bg-primary/10' : 'hover:bg-secondary/30'
                            }`}
                        >
                          <div className={`w-2 h-2 rounded-full flex-shrink-0 transition-transform duration-300 ${config.color} ${isActive ? 'scale-125' : 'group-hover:scale-110'}`} />
                          <div className="flex-1 text-left">
                            <div className={`text-sm font-bold truncate transition-all ${isActive ? 'app-text-primary scale-[1.01] origin-left' : 'app-text-primary opacity-70 group-hover:opacity-100'}`}>
                              {t.user_prompt || t.prompt || 'Orchestration'}
                            </div>
                            <div className="text-[11px] opacity-40 font-mono tracking-tighter mt-0.5">#{t.task_id.slice(0, 8)}</div>
                          </div>
                          {isActive && <div className="absolute right-0 top-3 bottom-3 w-1 bg-primary rounded-l-full shadow-[0_0_10px_rgba(var(--primary),0.5)]" />}
                        </button>
                      );
                    })
                  )}
                </div>
              </ScrollArea>
            </div>

            {/* Main Detail Content Area */}
            <div className="flex-1 bg-background/20 relative overflow-hidden flex flex-col h-full min-w-0">
              {selectedTask ? (
                <div className="flex-1 overflow-hidden animate-in fade-in slide-in-from-right-4 duration-500">
                  <TaskMonitor task={selectedTask} onRefresh={fetchTasks} />
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
                  <div className="relative mb-10 group">
                    <div className="absolute inset-0 bg-primary/20 blur-[100px] rounded-full scale-150 opacity-10 group-hover:opacity-20 transition-opacity"></div>
                    <div className="relative p-7 rounded-[40px] bg-card border border-border/30 shadow-2xl transition-transform duration-500 group-hover:scale-110">
                      <Activity className="w-10 h-10 text-primary opacity-40 group-hover:opacity-80 transition-opacity" />
                    </div>
                  </div>
                  <h3 className="text-lg font-bold app-text-primary mb-3 uppercase tracking-[0.2em] opacity-40">Ready for Execution</h3>
                  <p className="app-text-muted max-w-xs mx-auto text-sm leading-relaxed font-medium opacity-50">
                    Select a workflow from the queue to start monitoring live agent telemetry and orchestration progress.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      );
    } catch (error) {
      console.error('Error rendering monitor section:', error);
      return (
        <div className="p-12 text-center opacity-50 max-w-sm mx-auto">
          <Badge variant="destructive" className="mb-4 rounded-full uppercase tracking-widest text-[10px] font-bold px-4 py-1">Engine Warning</Badge>
          <p className="text-xs font-bold leading-loose">{error.message}</p>
          <Button onClick={fetchTasks} variant="outline" className="mt-6 rounded-full border-border/40 hover:bg-white/5 uppercase tracking-widest text-[9px] font-bold h-10 px-8">Re-sync Orchestrator</Button>
        </div>
      );
    }
  };

  // Render settings section
  const renderSettingsSection = () => (
    <div className="space-y-6">
      <div className="border-b pb-4">
        <h2 className="text-2xl font-bold app-text-primary">System Configuration</h2>
        <p className="app-text-muted">Configure API keys, models, and system settings</p>
      </div>

      <div className="grid gap-6">
        {/* API Configuration */}
        <Card>
          <CardHeader>
            <CardTitle className="app-text-primary">API Configuration</CardTitle>
            <CardDescription className="app-text-muted">Configure your Gemini API settings with multiple keys for automatic rotation</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="apiKey" className="app-text-primary">Primary Gemini API Key</Label>
              <Input
                id="apiKey"
                type="password"
                placeholder="Enter your primary Gemini API key"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="app-input"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="otherKey1" className="app-text-muted">Other API Key 1</Label>
              <Input
                id="otherKey1"
                type="password"
                placeholder="Enter another Gemini API key (optional)"
                value={otherKey1}
                onChange={(e) => setOtherKey1(e.target.value)}
                className="app-input"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="otherKey2" className="app-text-muted">Other API Key 2</Label>
              <Input
                id="otherKey2"
                type="password"
                placeholder="Enter another Gemini API key (optional)"
                value={otherKey2}
                onChange={(e) => setOtherKey2(e.target.value)}
                className="app-input"
              />
            </div>

            {/* API Key Status Display */}
            {config.gemini_api_keys_status && (
              <div className="space-y-3 p-4 bg-gray-100 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <Label className="app-text-primary font-semibold">Current API Key Status</Label>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        try {
                          const response = await fetch(`${API_BASE_URL}/config/gemini/keys/reset`, {
                            method: 'POST',
                            headers: { ...getAuthHeader() }
                          });
                          if (response.ok) {
                            showNotification('Exhausted keys reset successfully', 'success');
                            fetchConfig();
                          } else {
                            const error = await response.json();
                            showNotification(`Error: ${error.error}`, 'error');
                          }
                        } catch (error) {
                          showNotification('Network error occurred', 'error');
                        }
                      }}
                    >
                      Reset Exhausted
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        try {
                          const response = await fetch(`${API_BASE_URL}/config/gemini/keys/rotate`, { method: 'POST' });
                          if (response.ok) {
                            showNotification('API key rotated successfully', 'success');
                            fetchConfig();
                          } else {
                            const error = await response.json();
                            showNotification(`Error: ${error.error}`, 'error');
                          }
                        } catch (error) {
                          showNotification('Network error occurred', 'error');
                        }
                      }}
                    >
                      Rotate Key
                    </Button>
                  </div>
                </div>
                <div className="grid gap-2 text-sm">
                  <div className="flex justify-between">
                    <span className="app-text-muted">Total Keys:</span>
                    <span className="font-medium">{config.gemini_api_keys_status.total_keys || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="app-text-muted">Available Keys:</span>
                    <span className="font-medium">{config.gemini_api_keys_status.available_keys_count || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="app-text-muted">Current Key:</span>
                    <span className="font-medium">
                      {config.gemini_api_keys_status.current_key_index !== undefined
                        ? `Key ${(config.gemini_api_keys_status.current_key_index + 1)}`
                        : 'None'}
                    </span>
                  </div>

                  {/* Real-time rotation status */}
                  {keyRotationEvents.length > 0 && keyRotationEvents[0]?.type === 'key_rotation' && (
                    <div className="mt-2 p-2 bg-green-100 dark:bg-green-900/20 rounded border border-green-300 dark:border-green-600">
                      <div className="flex items-center gap-2 text-xs text-green-800 dark:text-green-200">
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                        <span className="font-medium">🔄 Key rotation in progress...</span>
                      </div>
                      <div className="text-xs text-green-700 dark:text-green-300 mt-1">
                        {keyRotationEvents[0]?.details?.from} → {keyRotationEvents[0]?.details?.to}
                      </div>
                    </div>
                  )}
                </div>
                {config.gemini_api_keys_status.keys && config.gemini_api_keys_status.keys.length > 0 && (
                  <div className="space-y-2">
                    <Label className="app-text-muted text-xs">Key Details:</Label>
                    {config.gemini_api_keys_status.keys.map((key, index) => (
                      <div key={index} className="flex items-center justify-between text-xs p-2 bg-gray-100 dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700">
                        <span className="app-text-muted">
                          Key {index + 1} {key.is_current ? '(Current)' : ''}
                        </span>
                        <div className="flex items-center gap-2">
                          {key.is_exhausted ? (
                            <Badge variant="destructive" className="text-xs">Exhausted</Badge>
                          ) : (
                            <Badge variant="default" className="text-xs">Active</Badge>
                          )}
                          {key.last_4_chars && (
                            <span className="text-gray-600 dark:text-gray-400 font-mono">...{key.last_4_chars}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Key Rotation Events Display */}
            {keyRotationEvents.length > 0 && (
              <div className="space-y-3 p-4 bg-blue-100 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-700">
                <div className="flex items-center justify-between">
                  <Label className="app-text-primary font-semibold">🔔 Recent Key Events</Label>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setKeyRotationEvents([])}
                  >
                    Clear Events
                  </Button>
                </div>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {keyRotationEvents.map((event) => (
                    <div key={event.id} className={`p-3 rounded-lg border text-sm ${event.type === 'key_rotation'
                      ? 'bg-green-100 dark:bg-green-900/20 border-green-200 dark:border-green-700'
                      : 'bg-yellow-100 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-700'
                      }`}>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="font-medium text-gray-900 dark:text-gray-100">
                            {event.message}
                          </div>
                          <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                            {new Date(event.timestamp).toLocaleString()}
                          </div>
                          {event.details && (
                            <div className="mt-2 text-xs text-gray-700 dark:text-gray-300">
                              {event.type === 'key_rotation' ? (
                                <div>
                                  <span className="font-medium">From:</span> {event.details.from} ({event.details.oldKeyStatus})<br />
                                  <span className="font-medium">To:</span> {event.details.to} ({event.details.newKeyStatus})<br />
                                  <span className="font-medium">Reason:</span> {event.details.reason}
                                </div>
                              ) : (
                                <div>
                                  <span className="font-medium">Key:</span> {event.details.keyIndex}<br />
                                  <span className="font-medium">Reason:</span> {event.details.reason}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="ml-2">
                          {event.type === 'key_rotation' ? (
                            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                          ) : (
                            <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="model" className="app-text-primary">Model Selection</Label>
              <Select value={selectedModel} onValueChange={setSelectedModel}>
                <SelectTrigger className="app-input">
                  <SelectValue placeholder="Select a model" />
                </SelectTrigger>
                <SelectContent>
                  {availableModels.map((model) => (
                    <SelectItem key={model} value={model}>
                      {model}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Separator className="my-2" />
            <div className="space-y-1">
              <CardTitle className="text-base app-text-primary">LLXPRT (OpenRouter) Configuration</CardTitle>
              <CardDescription className="app-text-muted">Use OpenRouter-compatible models with LLXPRT CLI</CardDescription>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="llxprtApiKey" className="app-text-primary">OpenRouter API Key</Label>
                <Input
                  id="llxprtApiKey"
                  type="password"
                  placeholder="Enter your OpenRouter API key"
                  value={llxprtApiKey}
                  onChange={(e) => setLlxprtApiKey(e.target.value)}
                  className="app-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="llxprtModel" className="app-text-primary">Model</Label>
                <Input
                  id="llxprtModel"
                  placeholder="qwen/qwen3-coder"
                  value={llxprtModel}
                  onChange={(e) => setLlxprtModel(e.target.value)}
                  className="app-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="llxprtBaseUrl" className="app-text-primary">Base URL</Label>
                <Input
                  id="llxprtBaseUrl"
                  placeholder="https://openrouter.ai/api/v1"
                  value={llxprtBaseUrl}
                  onChange={(e) => setLlxprtBaseUrl(e.target.value)}
                  className="app-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="llxprtProvider" className="app-text-primary">Provider</Label>
                <Input
                  id="llxprtProvider"
                  placeholder="openai"
                  value={llxprtProvider}
                  onChange={(e) => setLlxprtProvider(e.target.value)}
                  className="app-input"
                />
              </div>
            </div>
            <Button onClick={handleUpdateConfig}>
              <Save className="w-4 h-4 mr-2" />
              Update Configuration
            </Button>
          </CardContent>
        </Card>

        {/* System Status */}
        <Card>
          <CardHeader>
            <CardTitle className="app-text-primary">System Status</CardTitle>
            <CardDescription className="app-text-muted">Current system configuration and usage statistics</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="app-text-primary">Current Model</Label>
                <div className="p-2 app-card rounded">
                  <span className="app-text-primary">{config.current_model || 'Not configured'}</span>
                </div>
              </div>
              <div className="space-y-2">
                <Label className="app-text-primary">API Status</Label>
                <div className="p-2 app-card rounded">
                  <span className="app-text-primary">{config.api_key_configured ? 'Configured' : 'Not configured'}</span>
                </div>
              </div>
            </div>

            {/* Usage Statistics */}
            <div className="space-y-2">
              <Label className="app-text-primary">Usage Statistics</Label>
              <div className="grid grid-cols-3 gap-4">
                <div className="p-3 app-card rounded">
                  <div className="text-sm app-accent">Total Requests</div>
                  <div className="text-lg font-semibold app-text-primary">{usage.total_requests || 0}</div>
                </div>
                <div className="p-3 app-card rounded">
                  <div className="text-sm app-accent">Total Tokens</div>
                  <div className="text-lg font-semibold app-text-primary">{usage.total_tokens || 0}</div>
                </div>
                <div className="p-3 app-card rounded">
                  <div className="text-sm app-accent">Total Cost</div>
                  <div className="text-lg font-semibold app-text-primary">${(usage.total_cost || 0).toFixed(4)}</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#0a0a0b]">
        <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  return (
    <div className="app dark-theme">
      {/* Top Navigation per provided UI */}
      {/* Top brand bar removed per request */}
      {/* Notification */}
      {notification && (
        <div className="fixed top-6 right-6 z-50 animate-in fade-in slide-in-from-top-4 duration-500">
          <Alert className={`bg-card/95 backdrop-blur-xl border-l-4 shadow-2xl rounded-2xl py-4 px-6 min-w-[300px] ${notification.type === 'error' ? 'border-red-500' :
            notification.type === 'success' ? 'border-emerald-500' :
              'border-primary'}`}>
            <AlertDescription className="text-foreground font-bold tracking-tight text-sm">
              {notification.message}
            </AlertDescription>
          </Alert>
        </div>
      )}

      {/* Key Rotation Banner */}
      {keyRotationEvents.length > 0 && keyRotationEvents[0]?.type === 'key_rotation' && (
        <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-40">
          <Alert className="app-card border-green-500 bg-green-50">
            <AlertDescription className="app-text-primary">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                <span className="font-medium">
                  🔄 API Key Rotation: {keyRotationEvents[0]?.details?.from} → {keyRotationEvents[0]?.details?.to}
                </span>
              </div>
            </AlertDescription>
          </Alert>
        </div>
      )}

      {/* Debug Info - Theme Aware */}
      {process.env.NODE_ENV === 'development' && (
        <div className={`fixed bottom-4 left-4 z-50 transition-all duration-300 ease-in-out shadow-lg backdrop-blur-md border border-border/50 ${debugPanelOpen
          ? 'p-4 bg-card/90 rounded-2xl min-w-[220px] shadow-2xl'
          : 'p-2 bg-secondary/80 hover:bg-secondary rounded-full w-10 h-10 flex items-center justify-center cursor-pointer shadow-md'
          }`}>
          {debugPanelOpen ? (
            <>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Activity className="w-3.5 h-3.5 text-primary opacity-50" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-foreground/70">Engine Stats</span>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); setDebugPanelOpen(false); }}
                  className="text-foreground/30 hover:text-foreground transition-colors p-1"
                >
                  <Minus className="w-3 h-3" />
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="font-medium">Active Node:</span>
                  <span className="text-foreground font-black uppercase tracking-tighter">{activeSection}</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="font-medium">Thread Count:</span>
                  <span className="text-foreground font-black">{tasks.length}</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="font-medium">Local Cache:</span>
                  <span className="text-foreground font-black">{chatHistory.length} items</span>
                </div>
              </div>
            </>
          ) : (
            <div onClick={() => setDebugPanelOpen(true)} title="Show Debug Info" className="relative">
              <Activity className="w-5 h-5 text-foreground/60" />
              <div className="absolute -top-1 -right-1 w-2 h-2 bg-primary rounded-full animate-pulse" />
            </div>
          )}
        </div>
      )}

      <div className="flex h-full">
        {/* Sidebar */}
        <div className={`${sidebarOpen ? 'w-64' : 'w-16'} app-sidebar transition-all duration-300 flex flex-col overflow-hidden shrink-0 border-r border-border/5 z-40 shadow-xl`}>
          {/* Sidebar Header */}
          <div className="p-4 flex-shrink-0">
            <div className="flex items-center justify-between">
              {sidebarOpen && (
                <div className="flex items-center gap-2 pl-1">
                  <div className="w-6 h-6 bg-primary rounded-lg flex items-center justify-center">
                    <Bot className="w-4 h-4 text-primary-foreground" />
                  </div>
                  <h1 className="serif-heading text-xl font-semibold tracking-tight">SureAi</h1>
                </div>
              )}
              {!sidebarOpen && (
                <button onClick={() => setSidebarOpen(true)} className="w-full flex justify-center py-2">
                  <Bot className="w-6 h-6 text-primary" />
                </button>
              )}
              {sidebarOpen && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSidebarOpen(false)}
                  className="rounded-full hover:bg-secondary"
                >
                  <X className="w-4 h-4" />
                </Button>
              )}
            </div>
          </div>

          {!sidebarOpen && (
            <div className="flex-1 flex flex-col items-center gap-4 py-4">
              <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(true)} className="rounded-full hover:bg-secondary">
                <Menu className="w-4 h-4" />
              </Button>
            </div>
          )}

          {/* Navigation */}
          <nav className={`p-3 flex-1 overflow-y-auto custom-scrollbar ${sidebarOpen ? '' : 'hidden'}`}>
            {['Main', 'Tools', 'System'].map((cat) => (
              <div key={cat} className="mb-6">
                <div className="px-3 mb-2 text-[11px] uppercase tracking-[0.2em] font-black text-muted-foreground/80 serif-heading">
                  {cat}
                </div>
                <div className="space-y-0.5">
                  {navigationItems
                    .filter(i => i.category === cat)
                    .filter(i => {
                      // RBAC: Hide admin sections for non-superadmins
                      const adminSections = ['settings', 'configuration', 'provider', 'mcp_endpoints'];
                      if (user?.role !== 'SUPERADMIN' && adminSections.includes(i.id)) return false;
                      return true;
                    })
                    .map((item) => {
                      const Icon = item.icon;
                      return (
                        <NavLink
                          key={item.id}
                          to={`/${item.id}`}
                          className={({ isActive }) => `
                            w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-all duration-300 group
                            ${isActive 
                              ? 'bg-secondary/80 text-foreground font-bold shadow-sm backdrop-blur-md' 
                              : 'text-muted-foreground hover:bg-secondary/40 hover:text-foreground'
                            }
                          `}
                        >
                          {({ isActive }) => (
                            <>
                              <div className="relative">
                                <Icon className={`w-4 h-4 shrink-0 transition-colors duration-300 ${isActive ? 'text-primary' : 'group-hover:text-foreground'}`} />
                                {item.id === 'monitor' && hasLiveTask && (
                                  <span className="absolute -top-1 -right-1 flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-col text-left overflow-hidden">
                                <span className="whitespace-nowrap leading-tight tracking-tight font-semibold">{item.label}</span>
                                <span className={`text-[11px] truncate font-medium transition-opacity duration-300 ${isActive ? 'opacity-80' : 'opacity-40'}`}>
                                  {item.description}
                                </span>
                              </div>
                              {isActive && (
                                <motion.div 
                                  layoutId="sidebar-active"
                                  className="ml-auto w-1 h-4 bg-primary rounded-full shadow-[0_0_10px_rgba(var(--primary),0.5)]"
                                />
                              )}
                            </>
                          )}
                        </NavLink>
                      );
                    })}
                </div>
              </div>
            ))}
          </nav>

          {/* Sidebar Footer/Status Indicator - Minimal */}
          {sidebarOpen && (
            <div className="p-4 border-t border-border/10 mt-auto">
              <div className="flex items-center gap-3 px-3 py-2 bg-secondary/20 rounded-xl border border-border/5">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.4)]" />
                <span className="text-[11px] font-bold uppercase tracking-wider opacity-60">Engine Online</span>
              </div>
            </div>
          )}
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col bg-background overflow-hidden relative">
          {/* Initial Loading State */}
          {initialLoading && (
            <div className="flex-1 flex items-center justify-center bg-background">
              <div className="text-center space-y-6">
                <div className="relative mx-auto w-16 h-16">
                  <RefreshCw className="w-16 h-16 animate-spin text-primary opacity-20" />
                  <Bot className="w-8 h-8 absolute inset-0 m-auto text-primary animate-pulse" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-2xl font-semibold tracking-tight text-foreground">Initializing SureAi</h2>
                  <p className="text-muted-foreground text-sm font-medium tracking-wide text-center">Syncing workspace data...</p>
                </div>
              </div>
            </div>
          )}

          {/* Content Area */}
          {!initialLoading && (
            <div className="flex-1 flex flex-col min-h-0 bg-background overflow-hidden relative">
              <NavigationHeader
                navigationItems={navigationItems}
                theme={theme}
                toggleTheme={toggleTheme}
              />

              <div className="flex-1 overflow-hidden relative">
                <AnimatePresence mode="wait">
                  <Routes location={location} key={location.pathname}>
                  <Route path="/chat" element={
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="flex-1 flex flex-col min-h-0 bg-background/50 h-full"
                    >
                      <ErrorBoundary>{renderChatInterface()}</ErrorBoundary>
                    </motion.div>
                  } />

                  {['agents', 'workflows', 'mcp', 'monitor', 'settings', 'provider', 'configuration', 'mcp_endpoints', 'history'].map(path => (
                    <Route key={path} path={`/${path}`} element={
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="flex-1 overflow-y-auto custom-scrollbar bg-background/30 h-full"
                      >
                        <div className="flex-1 w-full max-w-[1400px] mx-auto py-8 px-4 md:px-6">
                          <ErrorBoundary>
                            {(() => {
                              if (path === 'agents') return renderAgentsSection();
                              if (path === 'workflows') return renderWorkflowsSection();
                              if (path === 'mcp') return <MCPManager />;
                              if (path === 'monitor') return renderMonitorSection();
                              if (path === 'settings') return renderSettingsSection();
                              if (path === 'provider') return <ProviderManager showNotification={showNotification} />;
                              if (path === 'configuration') return <ConfigurationManager showNotification={showNotification} />;
                              if (path === 'mcp_endpoints') return <MCPEndpointsManager showNotification={showNotification} />;
                              if (path === 'history') return (
                                <HistoryManager
                                  onSelectChat={(chatId, taskId) => {
                                    setSelectedChatId(chatId);
                                    if (taskId) {
                                      setSelectedTaskId(taskId);
                                      const existingTask = tasks.find(t => t.task_id === taskId);
                                      if (existingTask) setCurrentTask(existingTask);
                                      else setCurrentTask({ task_id: taskId, status: 'completed' });
                                    }
                                    navigate('/chat');
                                  }}
                                  currentChatId={selectedChatId}
                                  showNotification={showNotification}
                                  onResumeTask={handleResumeTask}
                                />
                              );
                              return null;
                            })()}
                          </ErrorBoundary>
                        </div>
                      </motion.div>
                    } />
                  ))}

                  <Route path="*" element={<Navigate to="/chat" replace />} />
                </Routes>
                </AnimatePresence>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;

