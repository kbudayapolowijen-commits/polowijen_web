export type PostCategory = "NEWS" | "EVENT" | "GALLERY";

/** Konten seperti yang tampil di situs publik. */
export interface PostItem {
  id: number;
  category: PostCategory;
  title: string;
  slug: string;
  content: string;
  event_date: string | null;
  image_webp: string;
  created_at: string;
}

/** Konten untuk formulir admin. */
export interface AdminPost {
  id: number;
  category: PostCategory;
  title: string;
  slug: string;
  content: string;
  event_date: string | null;
  image_webp: string;
  is_published: boolean;
}
