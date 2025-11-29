CREATE TABLE IF NOT EXISTS additional_user_info (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  preferred_interview_duration INTEGER DEFAULT 30,
  difficulty_preference VARCHAR(50) DEFAULT 'medium',
  topics_focus TEXT DEFAULT '[]',
  target_companies TEXT[] DEFAULT '{}',
  communication_style VARCHAR(50) DEFAULT 'formal',
  pace VARCHAR(50) DEFAULT 'moderate',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
