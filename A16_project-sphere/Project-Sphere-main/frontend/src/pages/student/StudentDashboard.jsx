import { useState, useEffect } from 'react';
import axios from 'axios';
import * as api from '../../services/api';
import ChatPanel from '../../components/ChatPanel';
import { generateChatReport, generateSummaryReport } from '../../utils/reportGenerator';
import CreateBatch from './CreateBatch';
import TeamMembers from './TeamMembers';
import COEList from './COEList';
import ProblemList from './ProblemList';
import ProjectDetails from './ProjectDetails';
import TimelineProgress from './TimelineProgress';
import './StudentDashboard.css';
import { useAuth } from '../../context/AuthContext';
const API_URL = import.meta.env.VITE_API_URL || '/api';

function StudentDashboard() {
  const [batch, setBatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedCOE, setSelectedCOE] = useState(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatData, setChatData] = useState(null);
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [summarizing, setSummarizing] = useState(false);

  const fetchBatch = async () => {
    try {
      const res = await api.getMyBatch();
      setBatch(res.data.data);
    } catch (error) {
      setBatch(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBatch();
  }, []);

  // helper to determine last read time for logged-in user
  const getLastReadForUser = (chat) => {
    if (!chat.readBy || chat.readBy.length === 0) return null;
    const specific = chat.readBy.find(r => {
      if (!r.userId) return false;
      const rid = typeof r.userId === 'object' ? r.userId._id || r.userId : r.userId;
      return rid === user._id;
    });
    if (specific) return new Date(specific.lastReadAt);
    // fallback (legacy) to any student entry
    const roleEntry = chat.readBy.find(r => r.role === 'student');
    return roleEntry ? new Date(roleEntry.lastReadAt) : null;
  };

  // Poll for unread messages for this batch (student perspective)
  useEffect(() => {
    let interval;
    const startPolling = () => {
      interval = setInterval(async () => {
        try {
          const leaderId = typeof batch.leaderStudentId === 'object' ? batch.leaderStudentId._id : batch.leaderStudentId;
          if (!batch || !leaderId) return;
          const res = await axios.get(`${API_URL || ''}/chat/student/${batch._id}/${leaderId}`);
          const chat = res.data.data;
          if (!chat) {
            setUnreadCount(0);
            return;
          }
          // compute unread using helper
          const lastReadAt = getLastReadForUser(chat);
          const unread = (chat.messages || []).filter(
            m => m.senderType === 'guide' && (!lastReadAt || new Date(m.timestamp) > lastReadAt)
          ).length;
          setUnreadCount(unread);
        } catch (err) {
          // ignore errors
        }
      }, 3000);
    };

    if (batch && batch._id) startPolling();
    return () => clearInterval(interval);
  }, [batch, user]);

  // Helper to fetch unread count once (used after marking read)
  const fetchUnreadForBatch = async () => {
    try {
      if (!batch) {
        setUnreadCount(0);
        return;
      }
      const leaderId =
        typeof batch.leaderStudentId === 'object'
          ? batch.leaderStudentId?._id
          : batch.leaderStudentId;
      if (!leaderId) return setUnreadCount(0);
      const res = await axios.get(`${API_URL}/chat/student/${batch._id}/${leaderId}`);
      const chat = res.data.data;
      if (!chat) return setUnreadCount(0);
      const lastReadAt = getLastReadForUser(chat);
      const unread = (chat.messages || []).filter(
        m => m.senderType === 'guide' && (!lastReadAt || new Date(m.timestamp) > lastReadAt)
      ).length;
      setUnreadCount(unread);
    } catch (err) {
      setUnreadCount(0);
    }
  };

  // whenever we receive fresh chat data (new messages or read updates), refresh badge
  // Must be declared before any conditional returns to keep hooks order stable.
  useEffect(() => {
    if (!chatData || !batch) return;
    setTimeout(fetchUnreadForBatch, 100);
  }, [chatData, batch]);

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  // No batch created yet
  if (!batch) {
    return <CreateBatch onBatchCreated={fetchBatch} />;
  }

  // Check various states
  const hasOptedProblem = batch.optedProblemId;
  const isAllotted = batch.allotmentStatus === 'allotted';
  const isPending = batch.allotmentStatus === 'pending';

  // Count pending opted problems
  const pendingOptedCount = batch.optedProblems?.filter(o => o.status === 'pending')?.length || 0;

  // Can select if not allotted and has less than 3 pending selections
  const canSelectProblem = !isAllotted && pendingOptedCount < 3;

  const getStatusText = () => {
    if (isAllotted) return batch.status;
    if (pendingOptedCount > 0) return `Waiting for Guide Approval (${pendingOptedCount} pending)`;
    return 'Select a Problem Statement';
  };

  const getStatusClass = () => {
    if (isAllotted) return batch.status.toLowerCase().replace(' ', '-');
    if (pendingOptedCount > 0) return 'pending';
    return 'not-started';
  };

  const handleOpenChat = async () => {
    try {
      const leaderId = typeof batch.leaderStudentId === 'object' 
        ? batch.leaderStudentId._id 
        : batch.leaderStudentId;
      
      if (leaderId) {
        try {
          const response = await axios.get(`/api/chat/student/${batch._id}/${leaderId}`);
          setChatData(response.data.data);
        } catch (err) {
          // If chat doesn't exist yet, create a new one
          setChatData({ 
            _id: batch._id,
            batchId: batch, 
            teamMemberId: { _id: leaderId, teamName: batch.teamName },
            guideId: batch.guideId,
            messages: []
          });
        }
      }
      setChatOpen(true);
      // Immediately mark chat as read for this batch user and refresh unread count
      try {
        await axios.post(`${API_URL}/chat/mark-read`, { batchId: batch._id, teamMemberId: leaderId });
      } catch (e) {
        // ignore
      }
      // Refresh unread count from server so badge updates correctly
      setTimeout(fetchUnreadForBatch, 200);
    } catch (error) {
      console.error('Error opening chat:', error);
    }
  };

  const handleDownloadSummaryReport = async () => {
    if (!batch) return;
    setSummarizing(true);
    try {
      // Use the batch-specific summarize endpoint which handles missing ProjectEntry mapping
      await api.summarizeBatch(batch._id);

      // Fetch summaries for this specific batch
      const summaryRes = await api.getBatchSummaries(batch._id);
      const summaries = summaryRes.data.data;

      if (!summaries || summaries.length === 0) {
        alert('No chat history found to summarize. Please ensure you have exchanged messages with your guide (both student and guide must participate on the same day).');
        return;
      }

      // Export to PDF
      generateSummaryReport(summaries, batch.teamName);
    } catch (error) {
      console.error('Error generating summary report:', error);
      alert('Failed to generate summary report. Please check your internet connection or try again later.');
    } finally {
      setSummarizing(false);
    }
  };

  const handleChatLoaded = (data) => {
    setChatData(data);
  };

  const handleChatClose = () => {
    setChatOpen(false);
    // refresh unread after closing
    setTimeout(fetchUnreadForBatch, 200);
  };

  return (
    <div className="student-dashboard">
      <div className="dashboard-header">
        <div className="header-left">
          <h1>👋 Welcome, Team {batch.teamName}</h1>
          <div className="status-info">
            <span className="status-label">Status:</span>
            <span className={`status-badge status-${getStatusClass()}`}>{getStatusText()}</span>
          </div>
        </div>
        <div className="header-right">
          {isAllotted && (
            <div className="header-actions">
              <button className="chat-btn" onClick={handleOpenChat} title="Chat with Guide">
                💬 Chat
                {unreadCount > 0 && (
                  <span className="messages-badge">{unreadCount}</span>
                )}
              </button>
              <button 
                className="report-btn" 
                onClick={handleDownloadSummaryReport} 
                disabled={summarizing}
                title="Download Summarized Report"
                style={{ marginLeft: '10px' }}
              >
                {summarizing ? '⌛...' : '📋 Report'}
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="tabs">
        <button className={`tab ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>
          📊 Overview
        </button>
        <button className={`tab ${activeTab === 'team' ? 'active' : ''}`} onClick={() => setActiveTab('team')}>
          👥 Team Members
        </button>
        {canSelectProblem && (
          <button className={`tab ${activeTab === 'select' ? 'active' : ''}`} onClick={() => setActiveTab('select')}>
            🔍 Select Problem
          </button>
        )}
        {isAllotted && (
          <>
            <button className={`tab ${activeTab === 'timeline' ? 'active' : ''}`} onClick={() => setActiveTab('timeline')}>
              📅 Timeline & Submissions
            </button>
          </>
        )}
      </div>

      <div className="tab-content">
        {activeTab === 'overview' && (
          <ProjectDetails batch={batch} isPending={isPending} isAllotted={isAllotted} />
        )}

        {activeTab === 'team' && (
          <TeamMembers batchId={batch._id} leader={batch.leaderStudentId} batchYear={batch.year} />
        )}

        {activeTab === 'select' && canSelectProblem && (
          selectedCOE ? (
            <ProblemList
              coeId={selectedCOE._id}
              coeName={selectedCOE.name}
              onBack={() => setSelectedCOE(null)}
              onProblemSelected={fetchBatch}
              batch={batch}
            />
          ) : (
            <COEList onCOESelect={setSelectedCOE} />
          )
        )}

        {activeTab === 'timeline' && isAllotted && (
          <TimelineProgress batchId={batch._id} />
        )}
      </div>

      <ChatPanel 
        batchId={batch._id} 
        teamMemberId={typeof batch.leaderStudentId === 'object' ? batch.leaderStudentId._id : batch.leaderStudentId}
        isOpen={chatOpen}
        onClose={handleChatClose}
        onChatLoaded={handleChatLoaded}
      />
    </div>
  );
}

export default StudentDashboard;

