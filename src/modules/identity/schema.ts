import { z } from "zod";
import { normalizeBDPhone } from "../../lib/config/bd.ts";

export { normalizeBDPhone };

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, "Email or Bangladesh phone number is required")
    .max(160),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
});

export const switchSchoolSchema = z.object({
  schoolId: z.string().trim().min(1, "Target schoolId is required"),
});

const SAFE_AVATAR_DATA_URL_REGEX =
  /^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i;
const SAFE_CLOUDINARY_URL_REGEX = /^https:\/\/res\.cloudinary\.com\/[^\s]+$/i;

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  nameBn: z.string().trim().max(100).optional().or(z.literal("")),
  phone: z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .transform((value) => {
      if (!value) return undefined;
      const normalized = normalizeBDPhone(value);
      if (!normalized) {
        throw new z.ZodError([
          {
            code: "custom",
            path: ["phone"],
            message: "Phone must be a valid Bangladesh +880 or 01XXXXXXXXX number",
          },
        ]);
      }
      return normalized;
    }),
  bio: z.string().trim().max(240, "Bio must be 240 characters or fewer").optional().or(z.literal("")),
  avatarUrl: z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .refine(
      (val) => {
        if (!val) return true;
        if (SAFE_CLOUDINARY_URL_REGEX.test(val) && val.length <= 500) return true;
        // Cap inline avatar data URLs at ~260KB base64 so user documents stay lightweight.
        if (SAFE_AVATAR_DATA_URL_REGEX.test(val) && val.length <= 280_000) return true;
        return false;
      },
      { message: "Avatar must be a valid image under 200KB or a Cloudinary image URL." }
    ),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required").max(128),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters")
      .max(128),
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "New password must be different from your current password",
    path: ["newPassword"],
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type SwitchSchoolInput = z.infer<typeof switchSchoolSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
