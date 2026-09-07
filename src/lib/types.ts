export type Course = {
  id: string;
  name: string;
  code: string;
  color: string;
  description: string;
  createdAt: string;
};

export type Note = {
  id: string;
  courseId: string | null;
  courseName?: string | null;
  title: string;
  content: string;
  tags: string[];
  source: "typed" | "voice" | "upload";
  isFavorite: boolean;
  isOwner: boolean;
  canEdit: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  attachments: Attachment[];
};

export type Attachment = {
  id: string;
  noteId: string;
  filename: string;
  mimeType: string;
  size: number;
};

export type Message = {
  id: string;
  senderName: string;
  senderEmail: string;
  recipientEmail: string;
  body: string;
  createdAt: string;
  mine: boolean;
};

export type Notification = {
  id: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
};

export type Workspace = {
  user: { id: string; name: string; email: string };
  courses: Course[];
  notes: Note[];
  messages: Message[];
  notifications: Notification[];
  collaborators: { name: string; email: string }[];
};
