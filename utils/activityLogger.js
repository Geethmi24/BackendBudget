const Activity = require('../models/Activity');

const logActivity = async (activityData) => {
  try {
    const activity = new Activity({
      userId: activityData.userId,
      userType: activityData.userType,
      userName: activityData.userName,
      userEmail: activityData.userEmail,
      activityType: activityData.activityType,
      description: activityData.description,
      relatedId: activityData.relatedId || null,
      relatedType: activityData.relatedType || null,
      ipAddress: activityData.ipAddress || null,
      status: activityData.status || 'success',
      metadata: activityData.metadata || null
    });
    
    await activity.save();
    return activity;
  } catch (error) {
    console.error('Error logging activity:', error);
    // Don't throw - activity logging shouldn't break the main operation
    return null;
  }
};

module.exports = { logActivity };
