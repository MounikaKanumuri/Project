import React, { useEffect, useState } from 'react';
import './MeetingsModal.css';
import * as api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function MeetingsModal({ open, onClose, batches }) {
  const { user } = useAuth();
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [savingMap, setSavingMap] = useState({});

  useEffect(() => {
    // do not auto-select a batch; require the user to pick one explicitly
    if (open) {
      setSelectedBatchId('');
      setMeetings([]);
    } else {
      setSelectedBatchId('');
      setMeetings([]);
    }
  }, [open, batches]);

  useEffect(() => {
    const fetch = async () => {
      if (!selectedBatchId) {
        setMeetings([]);
        return;
      }
      setLoading(true);
      try {
        const res = await api.getBatchMeetings(selectedBatchId);
        setMeetings(res.data.data || []);
      } catch (err) {
        console.error('Failed to load meetings', err);
        setMeetings([]);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [selectedBatchId]);

  const toggleMeeting = async (number, current) => {
    if (!selectedBatchId) return;
    setSavingMap(m => ({ ...m, [number]: true }));
    try {
      await api.updateMeetingStatus(selectedBatchId, number, { completed: !current });
      // Refresh meetings
      const res = await api.getBatchMeetings(selectedBatchId);
      setMeetings(res.data.data || []);
    } catch (err) {
      console.error('Failed to update meeting', err);
    } finally {
      setSavingMap(m => ({ ...m, [number]: false }));
    }
  };

  if (!open) return null;

  return (
    <div className="meetings-modal-backdrop">
      <div className="meetings-modal">
        <div className="meetings-header">
          <h3>Meetings</h3>
          <button className="close-btn" onClick={onClose}>✖</button>
        </div>

        <div className="meetings-body">
          <div className="form-row">
            <label>Batch</label>
            <select value={selectedBatchId} onChange={(e) => setSelectedBatchId(e.target.value)}>
              <option value="">Select a batch</option>
              {(batches || []).map(b => (
                <option key={b._id || b.id} value={b._id || b.id}>{b.teamName || b.teamName}</option>
              ))}
            </select>
          </div>

          {!selectedBatchId ? (
            <div className="meetings-prompt">Please select a batch to view and manage its meetings.</div>
          ) : loading ? (
            <div className="meetings-loading">Loading meetings...</div>
          ) : (
            <div className="meetings-list">
              {(function () {
                const display = (meetings && meetings.length > 0)
                  ? meetings
                  : Array.from({ length: 6 }, (_, i) => ({ number: i + 1, title: `Meeting ${i + 1}`, completed: false }));
                return display.map(m => (
                  <div key={m.number} className="meeting-row">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <input
                        type="checkbox"
                        checked={!!m.completed}
                        disabled={savingMap[m.number]}
                        onChange={() => toggleMeeting(m.number, m.completed)}
                      />
                      <div className="meeting-title">{m.title || `Meeting ${m.number}`}</div>
                    </div>
                    <div className="meeting-meta">
                      {m.completed && m.completedAt ? new Date(m.completedAt).toLocaleString() : ''}
                    </div>
                  </div>
                ));
              })()}
            </div>
          )}
        </div>

        <div className="meetings-footer">
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
