import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

const ALLOWED_EMAILS = new Set([
  "kish@adversarix.io",
  "zach@adversarix.io",
]);

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google],
  callbacks: {
    signIn: ({ user }) => !!user.email && ALLOWED_EMAILS.has(user.email),
  },
  pages: {
    signIn: "/login",
  },
});
