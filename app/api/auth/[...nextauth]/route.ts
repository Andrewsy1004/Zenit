// Única API route propia del proyecto: la exige Auth.js.
// MODO DEMO: desactivada; responde 404. AUTH: descomentar y borrar el handler demo.

// import { handlers } from "@/auth";
//
// export const { GET, POST } = handlers;

export function GET() {
  return new Response(null, { status: 404 });
}

export const POST = GET;
