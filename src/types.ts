export interface Idea {
  id: number;
  title: string;
  platform: 'YouTube' | 'Blog' | 'TikTok' | 'Twitter' | 'Other';
  status: 'Idea' | 'Researching' | 'Creating' | 'Published';
  notes: string;
  tags: string;
  created_at: string;
}

export interface Stats {
  total: number;
  inProgress: number;
  published: number;
}
