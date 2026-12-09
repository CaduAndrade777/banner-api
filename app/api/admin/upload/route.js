import { handleUpload } from '@vercel/blob/client';
import { isAuthed } from '@/lib/auth';

// Upload direto do navegador para o Vercel Blob (evita o limite de 4,5 MB do body das functions).
export async function POST(request) {
  const body = await request.json();
  try {
    const json = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => {
        // a checagem fica aqui porque o callback de "upload concluido" vem do Blob, sem cookie
        if (!(await isAuthed())) throw new Error('Não autorizado');
        return {
          allowedContentTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
          maximumSizeInBytes: 8 * 1024 * 1024,
          addRandomSuffix: true,
          cacheControlMaxAge: 60 * 60 * 24 * 365,
        };
      },
      onUploadCompleted: async () => {},
    });
    return Response.json(json);
  } catch (e) {
    return Response.json({ error: e.message }, { status: 400 });
  }
}
