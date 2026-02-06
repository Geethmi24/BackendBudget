const Message = require('../models/Message');

exports.getUserMessages = async (req, res) => {
  try {
    const { userId } = req.params;
    if (!userId) return res.status(400).json({ success: false, message: 'Missing userId' });
    const msgs = await Message.find({ userId }).sort({ createdAt: -1 });
    const unreadCount = await Message.countDocuments({ userId, isRead: false });
    return res.status(200).json({ success: true, data: msgs, unreadCount });
  } catch (err) {
    console.error('getUserMessages error', err);
    return res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

exports.markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) return res.status(400).json({ success: false, message: 'Missing id' });
    const msg = await Message.findById(id);
    if (!msg) return res.status(404).json({ success: false, message: 'Message not found' });
    msg.isRead = true;
    await msg.save();
    return res.status(200).json({ success: true, data: msg });
  } catch (err) {
    console.error('markAsRead error', err);
    return res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};
