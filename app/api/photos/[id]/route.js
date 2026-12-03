import { getPhoto } from '@/lib/repository';

export async function GET(_request, { params }) {
  const { id } = await params;
  const photo = await getPhoto(id);
  if (!photo) return new Response(null, { status: 404 });

  return new Response(photo.bytes, {
    headers: {
      'Content-Type': photo.mime_type,
      'Content-Length': String(photo.bytes.byteLength),
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
