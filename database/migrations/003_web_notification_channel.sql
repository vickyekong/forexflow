-- Add in-app web channel used by NotificationService
ALTER TYPE notification_channel ADD VALUE IF NOT EXISTS 'web';
