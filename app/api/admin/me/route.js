import { isAuthed, unauthorized } from '@/lib/auth';

// Devolve o nome do usuario logado, para o "Bem-vindo" do painel.
export async function GET() {
  if (!(await isAuthed())) return unauthorized();
  return Response.json({ username: process.env.ADMIN_USER ?? '' });
}
