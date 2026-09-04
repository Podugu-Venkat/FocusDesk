import { z } from "zod";

export const signUpSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(50),
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const boardSchema = z.object({
  title: z.string().min(1, "Board title is required").max(60),
});

export const columnSchema = z.object({
  title: z.string().min(1, "Column title is required").max(40),
  boardId: z.string().min(1),
});

export const cardSchema = z.object({
  title: z.string().min(1, "Title is required").max(120),
  description: z.string().max(2000).optional().or(z.literal("")),
  dueDate: z.string().optional().or(z.literal("")),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]),
  columnId: z.string().min(1),
  assigneeId: z.string().nullable().optional(),
});
