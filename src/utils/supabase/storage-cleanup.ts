// src/utils/supabase/storage-cleanup.ts
import { createClient } from '@/utils/supabase/client';

export type PublicStorageBucket = 'artworks-media' | 'avatars' | 'awards';

/**
 * Extrae la ruta interna del archivo a partir de una URL pública de Supabase Storage.
 * Ejemplo: https://.../storage/v1/object/public/artworks-media/user123/obra.webp -> "user123/obra.webp"
 */
export function getFilePathFromUrl(
  publicUrl: string | null | undefined,
  bucketName: PublicStorageBucket
): string | null {
  if (!publicUrl) return null;
  const marker = `/storage/v1/object/public/${bucketName}/`;
  const index = publicUrl.indexOf(marker);
  if (index === -1) return null;

  const extractedPath = publicUrl.substring(index + marker.length).split('?')[0];
  return extractedPath ? decodeURIComponent(extractedPath) : null;
}

/**
 * Elimina un archivo antiguo en Supabase Storage antes de subir su reemplazo.
 */
export async function removeOldFileFromStorage(
  oldPublicUrl: string | null | undefined,
  bucketName: PublicStorageBucket
): Promise<boolean> {
  const filePath = getFilePathFromUrl(oldPublicUrl, bucketName);
  if (!filePath) return false;

  const supabase = createClient();
  const { error } = await supabase.storage.from(bucketName).remove([filePath]);
  return !error;
}