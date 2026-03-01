const Batch = require('../models/Batch');

// Update meeting status using JSON body: { batchId, meetingNumber, completed }
exports.updateMeetingByBody = async (req, res) => {
  try {
    const { batchId, meetingNumber, completed } = req.body;

    if (!batchId || !meetingNumber) {
      return res.status(400).json({ success: false, message: 'batchId and meetingNumber are required' });
    }

    const batch = await Batch.findById(batchId).select('guideId meetings');
    if (!batch) return res.status(404).json({ success: false, message: 'Batch not found' });

    // Authorization: only guide of batch or admin can update
    if (req.user && req.user.role === 'guide') {
      if (!batch.guideId || batch.guideId.toString() !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Not authorized for this batch' });
      }
    }

    const num = parseInt(meetingNumber, 10);
    if (isNaN(num) || num < 1 || num > 6) {
      return res.status(400).json({ success: false, message: 'Invalid meetingNumber' });
    }

    const keyCompleted = `meetings.meeting${num}.completed`;
    const keyCompletedAt = `meetings.meeting${num}.completedAt`;
    const updateObj = { [keyCompleted]: !!completed, [keyCompletedAt]: !!completed ? new Date() : null };

    await Batch.updateOne({ _id: batchId }, { $set: updateObj });

    const updated = await Batch.findById(batchId).select('meetings');
    return res.status(200).json({ success: true, data: updated.meetings });
  } catch (error) {
    console.error('meetings.updateMeetingByBody error', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};
