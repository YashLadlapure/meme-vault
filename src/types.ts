export interface User {
  id: string;
  username: string;
  email: string;
}

export interface Folder {
  _id: string;
  name: string;
  description: string;
  color: string;
  memeCount: number;
  cover: string | null;
  createdAt: string;
}

export type FolderSummary = Pick<Folder, '_id' | 'name' | 'description' | 'color'>;

export interface Meme {
  _id: string;
  title: string;
  description: string;
  imageUrl: string;
  folderId: string;
  width?: number;
  height?: number;
  createdAt: string;
}

export interface MemePage {
  memes: Meme[];
  folder: FolderSummary;
  total: number;
  page: number;
  hasMore: boolean;
}

export interface AuthResponse {
  token: string;
  user: User;
}
