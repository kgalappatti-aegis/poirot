"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export async function login(formData: FormData) {
  const password = formData.get("password");
  if (password !== process.env.APP_PASSWORD) {
    redirect("/login?error=1");
  }
  const jar = await cookies();
  jar.set("poirot_session", process.env.SESSION_SECRET!, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect("/");
}
