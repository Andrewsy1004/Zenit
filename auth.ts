// MODO DEMO: Auth.js desactivado (acceso libre). Necesita base de datos para las sesiones.
// AUTH: al conectar Neon, descomentar todo el archivo y app/api/auth/[...nextauth]/route.ts.

// import { PrismaAdapter } from "@auth/prisma-adapter";
// import NextAuth from "next-auth";
// import Google from "next-auth/providers/google";
// import Resend from "next-auth/providers/resend";
//
// import { db } from "@/lib/db";
//
// // Auth.js v5 con sesiones en base de datos.
// // Variables: AUTH_SECRET, AUTH_GOOGLE_ID, AUTH_GOOGLE_SECRET, AUTH_RESEND_KEY, AUTH_EMAIL_FROM.
// export const { handlers, auth, signIn, signOut } = NextAuth({
//   adapter: PrismaAdapter(db),
//   session: { strategy: "database" },
//   providers: [
//     Google,
//     Resend({ from: process.env.AUTH_EMAIL_FROM ?? "Zenit <no-reply@example.com>" }),
//   ],
//   pages: {
//     signIn: "/login",
//     verifyRequest: "/login?verify=1",
//   },
//   callbacks: {
//     session({ session, user }) {
//       session.user.id = user.id;
//       return session;
//     },
//   },
// });

export {};
