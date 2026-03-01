import React, { useState, useMemo } from 'react';

const AdminMeetings = ({ batches }) => {
    const [selectedGuideId, setSelectedGuideId] = useState(null);
    const [selectedMeeting, setSelectedMeeting] = useState(1);

    // Group batches by guide universally
    const guideStats = useMemo(() => {
        const statsMap = {};

        batches.forEach(batch => {
            const { guideId } = batch;
            // Skip batches that don't have a guide assigned yet
            if (!guideId || !guideId._id) return;

            const gId = guideId._id;
            const guideName = guideId.name || 'Unknown Guide';

            if (!statsMap[gId]) {
                statsMap[gId] = {
                    guideId: gId,
                    guideName,
                    totalBatches: 0,
                    batches: []
                };
            }

            statsMap[gId].totalBatches += 1;
            statsMap[gId].batches.push(batch);
        });

        return Object.values(statsMap).sort((a, b) => a.guideName.localeCompare(b.guideName));
    }, [batches]);

    const handleGuideSelect = (guideId) => {
        setSelectedGuideId(guideId);
        setSelectedMeeting(1); // Default to meeting 1 when a guide is selected
    };

    const selectedGuide = selectedGuideId ? guideStats.find(g => g.guideId === selectedGuideId) : null;

    // Calculate completion stats for the selected guide and meeting
    const currentMeetingStats = useMemo(() => {
        if (!selectedGuide || !selectedMeeting) return { approved: 0, total: 0, batches: [] };

        let approved = 0;
        const mappedBatches = selectedGuide.batches.map(batch => {
            const isCompleted = batch.meetings && batch.meetings[`meeting${selectedMeeting}`]?.completed;
            if (isCompleted) approved++;
            return { ...batch, isCompleted };
        });

        return {
            approved,
            total: selectedGuide.batches.length,
            batches: mappedBatches
        };
    }, [selectedGuide, selectedMeeting]);

    return (
        <div className="admin-meetings-tab">
            <h2>📅 Meetings Overview</h2>

            {!selectedGuideId ? (
                <>
                    <p style={{ color: '#666', marginBottom: '20px' }}>Select a Guide to view their teams' meeting completion statuses.</p>

                    <div className="guide-stats-grid" style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                        gap: '20px'
                    }}>
                        {guideStats.length === 0 ? (
                            <div className="card empty-state" style={{ gridColumn: '1 / -1' }}>
                                <p>No guides found with assigned batches.</p>
                            </div>
                        ) : (
                            guideStats.map(stat => (
                                <div
                                    key={stat.guideId}
                                    className="card"
                                    onClick={() => handleGuideSelect(stat.guideId)}
                                    style={{
                                        cursor: 'pointer',
                                        transition: 'transform 0.2s',
                                        borderLeft: '4px solid #4299e1',
                                        ':hover': { transform: 'translateY(-2px)' }
                                    }}
                                >
                                    <h3 style={{ margin: '0 0 10px 0', color: '#2d3748' }}>{stat.guideName}</h3>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <span style={{ color: '#4a5568' }}>Total Assigned Teams:</span>
                                        <span style={{
                                            fontSize: '24px',
                                            fontWeight: 'bold',
                                            color: '#2b6cb0'
                                        }}>
                                            {stat.totalBatches}
                                        </span>
                                    </div>
                                    <div style={{ marginTop: '10px', fontSize: '14px', color: '#718096' }}>
                                        Click to view detailed meeting status ➡
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </>
            ) : (
                <div className="guide-drilldown">
                    <button
                        className="btn btn-secondary"
                        onClick={() => setSelectedGuideId(null)}
                        style={{ marginBottom: '20px' }}
                    >
                        ← Back to Guides
                    </button>

                    <div className="card" style={{ marginBottom: '20px' }}>
                        <h3 style={{ margin: '0 0 10px 0' }}>{selectedGuide.guideName}'s Teams</h3>
                        <p style={{ margin: 0, color: '#4a5568' }}>
                            View meeting statuses for the <strong>{selectedGuide.totalBatches}</strong> teams assigned to this guide.
                        </p>
                    </div>

                    {/* Meeting Selection Buttons */}
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '30px' }}>
                        {[1, 2, 3, 4, 5, 6].map(num => (
                            <button
                                key={num}
                                className={`btn ${selectedMeeting === num ? 'btn-primary' : 'btn-secondary'}`}
                                onClick={() => setSelectedMeeting(num)}
                                style={{ padding: '10px 20px', fontSize: '16px' }}
                            >
                                Meeting {num}
                            </button>
                        ))}
                    </div>

                    <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f7fafc', padding: '15px', borderRadius: '8px', borderLeft: '4px solid #4fd1c5' }}>
                        <h4 style={{ margin: 0 }}>Meeting {selectedMeeting} Status</h4>
                        <span style={{
                            fontSize: '18px',
                            fontWeight: 'bold',
                            color: currentMeetingStats.approved === currentMeetingStats.total ? '#48bb78' : '#2b6cb0'
                        }}>
                            {currentMeetingStats.approved} / {currentMeetingStats.total} Approved
                        </span>
                    </div>

                    <div className="table-container">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Team Name</th>
                                    <th>Class</th>
                                    <th>Leader</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {currentMeetingStats.batches.map(batch => (
                                    <tr key={batch._id}>
                                        <td><strong>{batch.teamName}</strong></td>
                                        <td>{batch.year} {batch.branch}-{batch.section}</td>
                                        <td>{batch.leaderStudentId?.name || 'N/A'}<br /><small style={{ color: '#718096' }}>{batch.leaderStudentId?.rollNumber}</small></td>
                                        <td>
                                            <span
                                                className={`timeline-badge ${batch.isCompleted ? 'badge-success' : 'badge-warning'}`}
                                                style={{ display: 'inline-block', minWidth: '80px', textAlign: 'center' }}
                                            >
                                                {batch.isCompleted ? 'Approved' : 'Pending'}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminMeetings;
