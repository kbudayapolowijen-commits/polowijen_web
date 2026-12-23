import { sql } from "@/infrastructure/db/client";
import type { AdminPost, PostCategory, PostItem } from "@/core/post/types";

export interface PostInput {
  id: number | null;
  category: PostCategory;
  title: string;
  slug: string;
  content: string;
  eventDate: string | null;
  imageWebp: string;
  isPublished?: boolean;
}

export async function listPublishedPosts(): Promise<PostItem[]> {
  const rows = await sql`
    SELECT id, category, title, slug, content, event_date::text AS event_date, image_webp, created_at::text AS created_at
    FROM posts
    WHERE is_published = TRUE
    ORDER BY created_at DESC, id DESC
    LIMIT 12
  `;
  return rows as unknown as PostItem[];
}

export async function listPosts(): Promise<AdminPost[]> {
  const rows = await sql`
    SELECT id, category, title, slug, content, event_date::text AS event_date, image_webp, is_published
    FROM posts
    ORDER BY created_at DESC, id DESC
    LIMIT 100
  `;
  return rows as unknown as AdminPost[];
}

export async function savePost(input: PostInput) {
  const published = input.isPublished ?? true;
  if (input.id) {
    const rows = await sql`
      UPDATE posts
      SET
        category = ${input.category},
        title = ${input.title},
        content = ${input.content},
        event_date = ${input.eventDate},
        image_webp = ${input.imageWebp},
        is_published = ${published}
      WHERE id = ${input.id}
      RETURNING *
    `;
    return rows[0];
  }

  const rows = await sql`
    INSERT INTO posts (category, title, slug, content, event_date, image_webp, is_published)
    VALUES (${input.category}, ${input.title}, ${input.slug}, ${input.content}, ${input.eventDate}, ${input.imageWebp}, ${published})
    RETURNING *
  `;
  return rows[0];
}

export async function setPostPublished(id: number, isPublished: boolean) {
  const rows = await sql`
    UPDATE posts SET is_published = ${isPublished} WHERE id = ${id} RETURNING id, is_published
  `;
  return rows[0];
}

export async function deletePost(id: number) {
  await sql`DELETE FROM posts WHERE id = ${id}`;
}
