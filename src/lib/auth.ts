import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { prisma } from "./db";
import bcrypt from "bcryptjs";
import { AuthOptions, User } from "next-auth";

export interface SessionUser {
  id?: string;
  name?: string | null;
  email?: string | null;
  role?: string;
  type?: string;
  department?: string;
}

export function getSessionUser(
  session: { user?: unknown } | null | undefined
): SessionUser | undefined {
  return session?.user as SessionUser | undefined;
}

export function getErrorMessage(error: unknown, fallback = "Internal server error"): string {
  return error instanceof Error ? error.message : fallback;
}

interface ExtendedAuthUser extends User {
  role?: string;
  type?: string;
  department?: string;
}

export const authOptions: AuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    }),
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "text" },
        password: { label: "Password", type: "password" },
        roleType: { label: "Role Type", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const cleanEmail = credentials.email.trim().toLowerCase();
        const { password, roleType } = credentials;

        if (roleType === "STAFF") {
          const staff = await prisma.staff.findFirst({
            where: { email: { equals: cleanEmail, mode: "insensitive" } },
            include: { department: true },
          });
          if (staff && bcrypt.compareSync(password, staff.password)) {
            const authUser: ExtendedAuthUser = {
              id: staff.id,
              name: staff.fullName,
              email: staff.email,
              role: staff.role,
              type: "staff",
              department: staff.department.name,
            };
            return authUser;
          }
        } else {
          const guest = await prisma.guest.findFirst({
            where: { email: { equals: cleanEmail, mode: "insensitive" } },
          });
          if (guest && guest.password && bcrypt.compareSync(password, guest.password)) {
            if (!guest.isVerified) return null;
            const authUser: ExtendedAuthUser = {
              id: guest.id,
              name: guest.fullName,
              email: guest.email,
              role: "GUEST",
              type: "guest",
            };
            return authUser;
          }
        }
        return null;
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google") {
        if (!user.email) return false;

        let guest = await prisma.guest.findUnique({
          where: { email: user.email },
        });

        if (!guest) {
          guest = await prisma.guest.create({
            data: {
              fullName: user.name || "Google Guest",
              email: user.email,
              password: "",
              phone: "",
              nationality: "",
              idProofNum: "",
              isVerified: true,
            },
          });
        }

        const extUser = user as ExtendedAuthUser;
        extUser.id = guest.id;
        extUser.role = "GUEST";
        extUser.type = "guest";
        delete extUser.department;
      }
      return true;
    },
    async jwt({ token, user, account }) {
      if (user) {
        const extUser = user as ExtendedAuthUser;
        token.id = extUser.id;
        if (account?.provider === "google") {
          token.role = "GUEST";
          token.type = "guest";
          delete token.department;
        } else {
          token.role = extUser.role || "GUEST";
          token.type = extUser.type || "guest";
          token.department = extUser.department;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        const sessionUser = session.user as ExtendedAuthUser;
        sessionUser.id = typeof token.id === "string" ? token.id : "";
        sessionUser.role = typeof token.role === "string" ? token.role : undefined;
        sessionUser.type = typeof token.type === "string" ? token.type : undefined;
        sessionUser.department =
          typeof token.department === "string" ? token.department : undefined;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  secret: process.env.NEXTAUTH_SECRET,
};
