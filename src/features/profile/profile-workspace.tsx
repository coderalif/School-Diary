"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  Pencil,
  Phone,
  RotateCw,
  ShieldCheck,
  Trash2,
  User,
} from "lucide-react";
import { formatDateBD } from "@/lib/config/bd";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";

interface ProfileData {
  userId: string;
  name: string;
  nameBn: string;
  email: string;
  phone: string;
  avatarUrl: string;
  bio: string;
  role: string;
  membershipStatus: string;
  schoolName: string;
  schoolCode: string | null;
  lastLoginAt: string | null;
  createdAt: string | null;
}

/**
 * Validates and reads an image file into a data URL for interactive cropping/editing.
 */
async function readAvatarFileAsDataUrl(file: File): Promise<string> {
  if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) {
    throw new Error("Please select a JPG, PNG, or WebP image.");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Image file must be 5 MB or smaller.");
  }

  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });
}

/**
 * Renders the edited profile photo (zoom, pan, rotation) into a crisp 256x256 JPEG data URL.
 */
async function renderEditedAvatar(
  sourceUrl: string,
  options: { zoom: number; offsetX: number; offsetY: number; rotationDeg: number }
): Promise<string> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Invalid image file."));
    image.src = sourceUrl;
  });

  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas image processing is unavailable in this browser.");
  }

  const baseScale = Math.max(size / img.width, size / img.height);
  const drawScale = baseScale * options.zoom;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size / 2 + options.offsetX, size / 2 + options.offsetY);
  ctx.rotate((options.rotationDeg * Math.PI) / 180);
  ctx.scale(drawScale, drawScale);
  ctx.drawImage(img, -img.width / 2, -img.height / 2);
  ctx.restore();

  return canvas.toDataURL("image/jpeg", 0.85);
}

export function ProfileWorkspace({ dashboardHref }: { dashboardHref: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const [profile, setProfile] = React.useState<ProfileData | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [name, setName] = React.useState("");
  const [nameBn, setNameBn] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [bio, setBio] = React.useState("");
  const [avatarUrl, setAvatarUrl] = React.useState("");
  const [editorSourceUrl, setEditorSourceUrl] = React.useState<string | null>(null);
  const [zoom, setZoom] = React.useState(1);
  const [offsetX, setOffsetX] = React.useState(0);
  const [offsetY, setOffsetY] = React.useState(0);
  const [rotationDeg, setRotationDeg] = React.useState(0);
  const [isApplyingPhoto, setIsApplyingPhoto] = React.useState(false);
  const [isSavingProfile, setIsSavingProfile] = React.useState(false);

  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showPasswords, setShowPasswords] = React.useState(false);
  const [isSavingPassword, setIsSavingPassword] = React.useState(false);

  const loadProfile = React.useCallback(async (): Promise<ProfileData> => {
    const res = await fetch("/api/v1/auth/profile");
    const json = (await res.json()) as {
      success: boolean;
      data?: ProfileData;
      error?: { message: string };
    };
    if (!res.ok || !json.success || !json.data) {
      throw new Error(json.error?.message ?? "Failed to load profile.");
    }
    return json.data;
  }, []);

  const applyProfileState = React.useCallback((data: ProfileData) => {
    setProfile(data);
    setName(data.name);
    setNameBn(data.nameBn);
    setPhone(data.phone);
    setBio(data.bio);
    setAvatarUrl(data.avatarUrl);
  }, []);

  const reloadProfile = React.useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      applyProfileState(await loadProfile());
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load profile.");
    } finally {
      setIsLoading(false);
    }
  }, [applyProfileState, loadProfile]);

  React.useEffect(() => {
    let active = true;
    loadProfile()
      .then((data) => {
        if (active) applyProfileState(data);
      })
      .catch((err) => {
        if (active) {
          setLoadError(err instanceof Error ? err.message : "Failed to load profile.");
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyProfileState, loadProfile]);

  const openPhotoEditor = React.useCallback((source: string) => {
    setEditorSourceUrl(source);
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    setRotationDeg(0);
  }, []);

  const handlePhotoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const rawUrl = await readAvatarFileAsDataUrl(file);
      openPhotoEditor(rawUrl);
    } catch (err) {
      toast({
        type: "error",
        title: "Photo upload failed",
        description: err instanceof Error ? err.message : "Unable to process image.",
      });
    }
  };

  const handleApplyEditedPhoto = async () => {
    if (!editorSourceUrl) return;
    setIsApplyingPhoto(true);
    try {
      const editedAvatar = await renderEditedAvatar(editorSourceUrl, {
        zoom,
        offsetX,
        offsetY,
        rotationDeg,
      });
      setAvatarUrl(editedAvatar);

      const res = await fetch("/api/v1/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name || profile?.name || "",
          nameBn,
          phone,
          bio,
          avatarUrl: editedAvatar,
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: Partial<ProfileData>;
        error?: { message: string };
      };
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error?.message ?? "Unable to save edited photo.");
      }

      setProfile((prev) => (prev ? { ...prev, ...json.data } : prev));
      setEditorSourceUrl(null);
      toast({
        type: "success",
        title: "Profile photo saved",
        description: "Your edited profile picture is now live.",
      });
      router.refresh();
    } catch (err) {
      toast({
        type: "error",
        title: "Photo save failed",
        description: err instanceof Error ? err.message : "Unable to save photo.",
      });
    } finally {
      setIsApplyingPhoto(false);
    }
  };

  const handleSaveProfile = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSavingProfile(true);
    try {
      const res = await fetch("/api/v1/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, nameBn, phone, bio, avatarUrl }),
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: Partial<ProfileData>;
        error?: { message: string };
      };
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error?.message ?? "Unable to update profile.");
      }

      setProfile((prev) => (prev ? { ...prev, ...json.data } : prev));
      toast({
        type: "success",
        title: "Profile updated",
        description: "Your profile details and photo have been saved.",
      });
      router.refresh();
    } catch (err) {
      toast({
        type: "error",
        title: "Save failed",
        description: err instanceof Error ? err.message : "Unable to update profile.",
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      toast({
        type: "error",
        title: "Password mismatch",
        description: "New password and confirmation do not match.",
      });
      return;
    }

    setIsSavingPassword(true);
    try {
      const res = await fetch("/api/v1/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: { message: string };
      };
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message ?? "Unable to change password.");
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast({
        type: "success",
        title: "Password changed",
        description: "Your account password has been updated securely.",
      });
    } catch (err) {
      toast({
        type: "error",
        title: "Update failed",
        description: err instanceof Error ? err.message : "Unable to change password.",
      });
    } finally {
      setIsSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile & Settings"
        description="Manage your personal information, profile photo, and account password."
        breadcrumbs={[
          { label: "Dashboard", href: dashboardHref },
          { label: "Profile" },
        ]}
      />

      {isLoading ? (
        <LoadingState message="Loading your profile..." />
      ) : loadError || !profile ? (
        <ErrorState message={loadError ?? "Profile unavailable."} onRetry={reloadProfile} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Summary & Avatar Card */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle>Profile Photo &amp; Account</CardTitle>
              <CardDescription>Visible inside your school workspace header.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex flex-col items-center text-center">
                {editorSourceUrl ? (
                  <div className="w-full space-y-3 rounded-lg border border-border bg-secondary/30 p-3 text-left">
                    <div className="flex justify-center">
                      <div className="relative h-28 w-28 overflow-hidden rounded-full border-2 border-primary/40 bg-card shadow-xs">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={editorSourceUrl}
                          alt="Photo preview"
                          className="h-full w-full object-cover"
                          style={{
                            transform: `translate(${offsetX * 0.44}px, ${offsetY * 0.44}px) rotate(${rotationDeg}deg) scale(${zoom})`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="space-y-2 text-xs">
                      <label className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">Zoom</span>
                        <input
                          type="range"
                          min={1}
                          max={2.5}
                          step={0.05}
                          value={zoom}
                          onChange={(e) => setZoom(Number(e.target.value))}
                          className="w-36 accent-primary"
                        />
                      </label>
                      <label className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">Horizontal</span>
                        <input
                          type="range"
                          min={-80}
                          max={80}
                          step={2}
                          value={offsetX}
                          onChange={(e) => setOffsetX(Number(e.target.value))}
                          className="w-36 accent-primary"
                        />
                      </label>
                      <label className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">Vertical</span>
                        <input
                          type="range"
                          min={-80}
                          max={80}
                          step={2}
                          value={offsetY}
                          onChange={(e) => setOffsetY(Number(e.target.value))}
                          className="w-36 accent-primary"
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap justify-between gap-2 pt-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setRotationDeg((deg) => (deg + 90) % 360)}
                      >
                        <RotateCw className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                        Rotate
                      </Button>
                      <div className="flex gap-1.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditorSourceUrl(null)}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          isLoading={isApplyingPhoto}
                          onClick={handleApplyEditedPhoto}
                        >
                          Apply &amp; Save
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        avatarUrl
                          ? openPhotoEditor(avatarUrl)
                          : fileInputRef.current?.click()
                      }
                      className="group relative rounded-full focus-visible:outline-2 focus-visible:outline-ring"
                      title={avatarUrl ? "Edit profile photo" : "Upload profile photo"}
                    >
                      {avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={avatarUrl}
                          alt={name || profile.name}
                          className="h-24 w-24 rounded-full border-2 border-primary/20 object-cover shadow-xs"
                        />
                      ) : (
                        <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-dashed border-border bg-primary/10 text-primary">
                          <User className="h-10 w-10" aria-hidden="true" />
                        </div>
                      )}
                      <span className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-xs transition-colors group-hover:border-primary group-hover:text-primary">
                        {avatarUrl ? (
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </span>
                    </button>

                    <div className="mt-4 flex flex-wrap justify-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <Camera className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                        {avatarUrl ? "Change Photo" : "Upload Photo"}
                      </Button>
                      {avatarUrl && (
                        <>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => openPhotoEditor(avatarUrl)}
                          >
                            <Pencil className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setAvatarUrl("")}
                          >
                            <Trash2 className="mr-1.5 h-3.5 w-3.5 text-destructive" aria-hidden="true" />
                            Remove
                          </Button>
                        </>
                      )}
                    </div>
                  </>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handlePhotoChange}
                />

                <p className="mt-2 text-[11px] text-muted-foreground">
                  JPG, PNG, or WebP • Zoom, pan &amp; rotate supported
                </p>
              </div>

              <div className="space-y-2.5 border-t border-border pt-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Role</span>
                  <Badge variant="default">{profile.role}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <Badge variant="success">{profile.membershipStatus}</Badge>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">School</span>
                  <span className="truncate font-medium text-foreground">
                    {profile.schoolName}
                    {profile.schoolCode ? ` (${profile.schoolCode})` : ""}
                  </span>
                </div>
                {profile.lastLoginAt && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Last Sign In</span>
                    <span className="font-mono text-foreground">
                      {formatDateBD(profile.lastLoginAt)}
                    </span>
                  </div>
                )}
                {profile.createdAt && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Member Since</span>
                    <span className="font-mono text-foreground">
                      {formatDateBD(profile.createdAt)}
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Personal Info & Password Column */}
          <div className="space-y-6 lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
                <CardDescription>
                  Update your English and Bangla display names, contact phone, and short bio.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="profile-name" required>
                        Full Name (English)
                      </Label>
                      <Input
                        id="profile-name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your full name"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="profile-name-bn">নাম (বাংলা)</Label>
                      <Input
                        id="profile-name-bn"
                        value={nameBn}
                        onChange={(e) => setNameBn(e.target.value)}
                        placeholder="বাংলায় পূর্ণ নাম"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="profile-email">School Email</Label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="profile-email"
                          value={profile.email || "Not assigned"}
                          disabled
                          className="pl-9 opacity-80"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="profile-phone">Bangladesh Phone (+880)</Label>
                      <div className="relative">
                        <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="profile-phone"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+88017XXXXXXXX"
                          className="pl-9"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="profile-bio">Short Bio / Designation Note</Label>
                    <textarea
                      id="profile-bio"
                      rows={3}
                      maxLength={240}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Subject specialty, class responsibility, or short bio (max 240 chars)"
                      className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
                    />
                  </div>

                  <div className="flex justify-end">
                    <Button type="submit" isLoading={isSavingProfile}>
                      Save Profile
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                      Change Password
                    </CardTitle>
                    <CardDescription>
                      Use a strong password of at least 8 characters.
                    </CardDescription>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPasswords((prev) => !prev)}
                    className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground"
                  >
                    {showPasswords ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        Hide
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        Show
                      </>
                    )}
                  </button>
                </div>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleChangePassword} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="current-password" required>
                      Current Password
                    </Label>
                    <div className="relative">
                      <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="current-password"
                        type={showPasswords ? "text" : "password"}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="pl-9"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="new-password" required>
                        New Password
                      </Label>
                      <Input
                        id="new-password"
                        type={showPasswords ? "text" : "password"}
                        minLength={8}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="confirm-password" required>
                        Confirm New Password
                      </Label>
                      <Input
                        id="confirm-password"
                        type={showPasswords ? "text" : "password"}
                        minLength={8}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <Button type="submit" variant="outline" isLoading={isSavingPassword}>
                      Update Password
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
