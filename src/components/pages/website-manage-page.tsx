import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  Building2,
  ExternalLink,
  FileText,
  Globe,
  Images,
  Info,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge, DataTable, EmptyRow, PageHeading, Panel } from "@/components/dashboard-ui";
import { resolvePublicAssetUrl } from "@/lib/public-api";
import { resolveLogoUrl } from "@/components/public-site/site-chrome";
import {
  createInstitution,
  deleteGalleryPhoto,
  deleteHeroImage,
  deleteInstitution,
  deleteSiteDocument,
  fetchGalleryPhotos,
  fetchHeroImages,
  fetchInstitutions,
  fetchSchoolProfile,
  fetchSiteDocuments,
  reorderHeroImage,
  updateInstitution,
  updateSchoolProfile,
  uploadGalleryPhoto,
  uploadHeroImage,
  uploadSchoolLogo,
  uploadSiteDocument,
  type InstitutionDto,
} from "@/lib/website-api";
import { ApiError } from "@/lib/api";

type Tab = "profile" | "hero" | "institutions" | "gallery" | "documents";
const TABS: Array<{ id: Tab; label: string; icon: typeof Globe }> = [
  { id: "profile", label: "School profile", icon: Globe },
  { id: "hero", label: "Hero carousel", icon: Sparkles },
  { id: "institutions", label: "Institutions", icon: Building2 },
  { id: "gallery", label: "Photo gallery", icon: Images },
  { id: "documents", label: "Documents", icon: FileText },
];

const TONE_META: Record<string, { label: string; badge: string }> = {
  blue: { label: "Blue", badge: "teal" },
  green: { label: "Green", badge: "green" },
  pink: { label: "Pink", badge: "purple" },
  ice: { label: "Ice", badge: "amber" },
};

const DOC_CATEGORIES: Array<{ value: string; label: string; tone: string }> = [
  { value: "academic", label: "Academic", tone: "teal" },
  { value: "admission", label: "Admission", tone: "green" },
  { value: "routine", label: "Exam routine", tone: "amber" },
  { value: "general", label: "General", tone: "purple" },
];

function formatShortDate(iso: string | null | undefined) {
  if (!iso) return "—";
  try {
    return format(new Date(iso), "d MMM yyyy");
  } catch {
    return "—";
  }
}

function ConfirmDeleteDialog({
  open,
  title,
  description,
  pending,
  onConfirm,
  onOpenChange,
}: {
  open: boolean;
  title: string;
  description: string;
  pending: boolean;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent style={{ maxWidth: 420 }}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <p className="muted-cell" style={{ fontSize: 13, margin: 0 }}>
          {description}
        </p>
        <div className="drawer-actions">
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </DialogClose>
          <Button type="button" variant="destructive" disabled={pending} onClick={onConfirm}>
            {pending ? "Deleting…" : "Delete"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ProfileTab() {
  const queryClient = useQueryClient();
  const profile = useQuery({ queryKey: ["website-profile"], queryFn: fetchSchoolProfile });
  const logoInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    schoolName: "",
    tagline: "",
    aboutText: "",
    address: "",
    phone: "",
    email: "",
    mapUrl: "",
    facebookUrl: "",
    youtubeUrl: "",
    linkedinUrl: "",
    xUrl: "",
  });

  useEffect(() => {
    if (profile.data) {
      setForm({
        schoolName: profile.data.schoolName ?? "",
        tagline: profile.data.tagline ?? "",
        aboutText: profile.data.aboutText ?? "",
        address: profile.data.address ?? "",
        phone: profile.data.phone ?? "",
        email: profile.data.email ?? "",
        mapUrl: profile.data.mapUrl ?? "",
        facebookUrl: profile.data.facebookUrl ?? "",
        youtubeUrl: profile.data.youtubeUrl ?? "",
        linkedinUrl: profile.data.linkedinUrl ?? "",
        xUrl: profile.data.xUrl ?? "",
      });
    }
  }, [profile.data]);

  const save = useMutation({
    mutationFn: () => updateSchoolProfile(form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["website-profile"] });
      queryClient.invalidateQueries({ queryKey: ["public-site"] });
      toast.success("School profile updated");
    },
    onError: (error) =>
      toast.error(error instanceof ApiError ? error.message : "Couldn't update profile"),
  });

  const logoUpload = useMutation({
    mutationFn: (file: File) => uploadSchoolLogo(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["website-profile"] });
      queryClient.invalidateQueries({ queryKey: ["public-site"] });
      toast.success("Logo updated");
    },
    onError: (error) => toast.error(error instanceof ApiError ? error.message : "Couldn't upload logo"),
  });

  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((prev) => ({ ...prev, [key]: e.target.value })),
  });

  return (
    <Panel>
      <div className="panel-title">
        <div>
          <h2>School profile & branding</h2>
        </div>
        {profile.data?.updatedAt && (
          <span className="muted-cell" style={{ fontSize: 12 }}>
            Last updated {formatShortDate(profile.data.updatedAt)}
          </span>
        )}
      </div>
      <form
        className="wm-profile-form"
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          save.mutate();
        }}
      >
        <div className="wm-brand-banner">
          <img
            src={resolveLogoUrl(profile.data?.logoUrl)}
            alt="School logo preview"
            className="wm-brand-logo"
          />
          <div className="wm-brand-copy">
            <strong>{form.schoolName || "Agradoot Preparatory and High School"}</strong>
            <span>{form.tagline || "Learn, Grow, Build a Better Tomorrow"}</span>
            <small>Shown in the public website masthead, footer, and printed PDFs (JPEG/PNG up to 2 MB)</small>
          </div>
          <input
            ref={logoInputRef}
            type="file"
            accept="image/jpeg,image/png"
            style={{ display: "none" }}
            onChange={(e) => e.target.files?.[0] && logoUpload.mutate(e.target.files[0])}
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={logoUpload.isPending}
            onClick={() => logoInputRef.current?.click()}
          >
            <Upload size={14} />
            {logoUpload.isPending ? "Uploading…" : "Change logo"}
          </Button>
        </div>

        <section className="wm-form-section">
          <div className="wm-section-head">
            <h3>Identity & about text</h3>
            <span>Displayed on the homepage hero, About Us page, and footer</span>
          </div>
          <div className="two-fields even">
            <label>
              School name
              <input required {...field("schoolName")} />
            </label>
            <label>
              Tagline
              <input {...field("tagline")} placeholder="Learn, Grow, Build a Better Tomorrow" />
            </label>
          </div>
          <label>
            About text
            <textarea
              rows={4}
              {...field("aboutText")}
              placeholder="Write a concise introduction to the school, its curriculum, and campus facilities…"
            />
          </label>
        </section>

        <section className="wm-form-section">
          <div className="wm-section-head">
            <h3>Contact & campus location</h3>
            <span>Displayed in the top bar, Contact Us page, Campus Location page, and receipts</span>
          </div>
          <div className="two-fields even">
            <label>
              Phone number
              <input {...field("phone")} placeholder="+880 1711-234567" />
            </label>
            <label>
              Public email
              <input type="email" {...field("email")} placeholder="info@aphsmsp.com" />
            </label>
          </div>
          <div className="two-fields even">
            <label>
              Campus address
              <input {...field("address")} placeholder="Plot 14, Road 5, Mirpur-12, Dhaka" />
            </label>
            <label>
              Google Maps URL
              <input {...field("mapUrl")} placeholder="https://maps.google.com/?q=…" />
            </label>
          </div>
        </section>

        <section className="wm-form-section">
          <div className="wm-section-head">
            <h3>Social media links</h3>
            <span>Leave any link blank to hide that social icon in the public footer</span>
          </div>
          <div className="two-fields even">
            <label>
              Facebook URL
              <input {...field("facebookUrl")} placeholder="https://facebook.com/…" />
            </label>
            <label>
              YouTube URL
              <input {...field("youtubeUrl")} placeholder="https://youtube.com/…" />
            </label>
          </div>
          <div className="two-fields even">
            <label>
              LinkedIn URL
              <input {...field("linkedinUrl")} placeholder="https://linkedin.com/…" />
            </label>
            <label>
              X (Twitter) URL
              <input {...field("xUrl")} placeholder="https://x.com/…" />
            </label>
          </div>
        </section>

        <div className="wm-form-footer">
          <span className="muted-cell">Changes go live on the public website immediately after saving.</span>
          <Button type="submit" disabled={save.isPending}>
            {save.isPending ? "Saving…" : "Save profile"}
          </Button>
        </div>
      </form>
    </Panel>
  );
}

function InstitutionFormDialog({
  institution,
  nextSortOrder,
  onOpenChange,
}: {
  institution: InstitutionDto | "new" | null;
  nextSortOrder: number;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const isEdit = institution !== null && institution !== "new";
  const [name, setName] = useState("");
  const [caption, setCaption] = useState("");
  const [tone, setTone] = useState("blue");
  const [sortOrder, setSortOrder] = useState("1");
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (isEdit && institution) {
      setName(institution.name);
      setCaption(institution.caption ?? "");
      setTone(institution.tone);
      setSortOrder(String(institution.sortOrder ?? 1));
      setIsActive(institution.isActive ?? true);
    } else if (institution === "new") {
      setName("");
      setCaption("");
      setTone("blue");
      setSortOrder(String(nextSortOrder));
      setIsActive(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEdit ? institution?.id : institution, nextSortOrder]);

  const mutation = useMutation({
    mutationFn: () => {
      const parsedOrder = parseInt(sortOrder, 10);
      const payload = {
        name: name.trim(),
        caption: caption.trim(),
        tone,
        sortOrder: Number.isNaN(parsedOrder) ? 1 : parsedOrder,
        isActive,
      };
      return isEdit && institution
        ? updateInstitution(institution.id, payload)
        : createInstitution(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["website-institutions"] });
      queryClient.invalidateQueries({ queryKey: ["public-site"] });
      toast.success(isEdit ? "Institution updated" : "Institution added");
      onOpenChange(false);
    },
    onError: (error) =>
      toast.error(error instanceof ApiError ? error.message : "Couldn't save institution"),
  });

  return (
    <Dialog open={institution !== null} onOpenChange={onOpenChange}>
      <DialogContent style={{ maxWidth: 460 }}>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit institution" : "Add institution"}</DialogTitle>
        </DialogHeader>
        <form
          className="student-form"
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            mutation.mutate();
          }}
        >
          <label>
            Name
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Agradoot Primary Wing" />
          </label>
          <label>
            Caption
            <input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Class Three to Class Five — Core NCTB primary education" />
          </label>
          <div className="two-fields even">
            <label>
              Card color
              <select value={tone} onChange={(e) => setTone(e.target.value)}>
                <option value="blue">Blue</option>
                <option value="green">Green</option>
                <option value="pink">Pink</option>
                <option value="ice">Ice</option>
              </select>
            </label>
            <label>
              Display order
              <input
                type="number"
                min={0}
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              />
            </label>
          </div>
          <label>
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            Visible on the public website
          </label>
          <div className="drawer-actions">
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving…" : "Save"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function InstitutionsTab() {
  const queryClient = useQueryClient();
  const institutions = useQuery({ queryKey: ["website-institutions"], queryFn: fetchInstitutions });
  const [editing, setEditing] = useState<InstitutionDto | "new" | null>(null);
  const [deleting, setDeleting] = useState<InstitutionDto | null>(null);

  const remove = useMutation({
    mutationFn: (id: number) => deleteInstitution(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["website-institutions"] });
      queryClient.invalidateQueries({ queryKey: ["public-site"] });
      toast.success("Institution deleted");
      setDeleting(null);
    },
    onError: (error) =>
      toast.error(error instanceof ApiError ? error.message : "Couldn't delete institution"),
  });

  const rows = institutions.data ?? [];
  const nextOrder = rows.length > 0 ? Math.max(...rows.map((r) => r.sortOrder ?? 0)) + 1 : 1;

  return (
    <Panel>
      <div className="panel-title">
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <h2>Institutions & campus wings</h2>
          <Badge tone="teal">{rows.length}</Badge>
        </div>
        <Button size="sm" onClick={() => setEditing("new")}>
          <Plus size={14} />
          Add institution
        </Button>
      </div>
      <DataTable
        headers={["ORDER", "NAME", "CAPTION", "THEME", "STATUS", "ACTIONS"]}
        widths=".55fr 1.3fr 1.7fr .7fr .7fr .7fr"
      >
        {institutions.isLoading && <EmptyRow colSpan={6}>Loading…</EmptyRow>}
        {rows.length === 0 && (
          <EmptyRow colSpan={6}>
            No institutions added yet — the public site shows the school itself by default.
          </EmptyRow>
        )}
        {rows.map((inst) => {
          const meta = TONE_META[inst.tone] ?? { label: inst.tone, badge: "neutral" };
          return (
            <tr key={inst.id}>
              <td className="mono">#{inst.sortOrder}</td>
              <td>
                <strong>{inst.name}</strong>
              </td>
              <td className="muted-cell">{inst.caption || "—"}</td>
              <td>
                <Badge tone={meta.badge}>{meta.label}</Badge>
              </td>
              <td>
                <Badge tone={inst.isActive ? "green" : "neutral"}>
                  {inst.isActive ? "Active" : "Hidden"}
                </Badge>
              </td>
              <td className="row-actions">
                <Button
                  size="icon"
                  variant="ghost"
                  title={`Edit ${inst.name}`}
                  aria-label={`Edit ${inst.name}`}
                  onClick={() => setEditing(inst)}
                >
                  <Pencil size={16} />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  title={`Delete ${inst.name}`}
                  aria-label={`Delete ${inst.name}`}
                  onClick={() => setDeleting(inst)}
                >
                  <Trash2 size={16} />
                </Button>
              </td>
            </tr>
          );
        })}
      </DataTable>
      <InstitutionFormDialog
        institution={editing}
        nextSortOrder={nextOrder}
        onOpenChange={(open) => !open && setEditing(null)}
      />
      <ConfirmDeleteDialog
        open={!!deleting}
        title={`Delete "${deleting?.name}"?`}
        description="This removes the institution card from the public homepage and location page. This cannot be undone."
        pending={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id)}
        onOpenChange={(open) => !open && setDeleting(null)}
      />
    </Panel>
  );
}

function HeroTab() {
  const queryClient = useQueryClient();
  const heroImages = useQuery({ queryKey: ["website-hero-images"], queryFn: fetchHeroImages });
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const upload = useMutation({
    mutationFn: (file: File) => uploadHeroImage(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["website-hero-images"] });
      queryClient.invalidateQueries({ queryKey: ["public-site"] });
      toast.success("Slide added to the hero carousel");
    },
    onError: (error) => toast.error(error instanceof ApiError ? error.message : "Couldn't upload image"),
  });

  const reorder = useMutation({
    mutationFn: ({ id, sortOrder }: { id: number; sortOrder: number }) => reorderHeroImage(id, sortOrder),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["website-hero-images"] });
      queryClient.invalidateQueries({ queryKey: ["public-site"] });
      toast.success("Slide order updated");
    },
    onError: (error) => toast.error(error instanceof ApiError ? error.message : "Couldn't reorder slide"),
  });

  const remove = useMutation({
    mutationFn: (id: number) => deleteHeroImage(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["website-hero-images"] });
      queryClient.invalidateQueries({ queryKey: ["public-site"] });
      toast.success("Slide removed");
      setDeletingId(null);
    },
    onError: (error) => toast.error(error instanceof ApiError ? error.message : "Couldn't delete slide"),
  });

  const slides = heroImages.data ?? [];

  return (
    <Panel>
      <div className="panel-title">
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <h2>Hero carousel slides</h2>
          <Badge tone="teal">{slides.length} {slides.length === 1 ? "slide" : "slides"}</Badge>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png"
          style={{ display: "none" }}
          onChange={(e) => e.target.files?.[0] && upload.mutate(e.target.files[0])}
        />
        <Button size="sm" onClick={() => fileInputRef.current?.click()} disabled={upload.isPending}>
          <Upload size={14} />
          {upload.isPending ? "Uploading…" : "Add slide"}
        </Button>
      </div>
      <div style={{ padding: 16 }}>
        <p className="muted-cell" style={{ fontSize: 12, margin: "0 0 14px" }}>
          Wide landscape images (16:9 recommended, JPEG/PNG up to 2 MB) rotate automatically on the homepage hero banner. Lower order numbers appear first.
        </p>
        {heroImages.isLoading && <p className="muted-cell">Loading…</p>}
        {!heroImages.isLoading && slides.length === 0 && (
          <div className="wm-empty-state">
            <Images size={20} />
            <p>No slides uploaded yet — the homepage uses the default campus photo until you add one.</p>
          </div>
        )}
        <div className="wm-media-grid">
          {slides.map((image, idx) => (
            <div key={image.id} className="wm-media-card">
              <div className="wm-media-thumb">
                <img src={resolvePublicAssetUrl(image.imageUrl)} alt={`Hero slide ${idx + 1}`} />
                <span className="wm-media-pill">Slide {idx + 1}</span>
              </div>
              <div className="wm-media-meta">
                <label className="wm-order-field">
                  <span>Order</span>
                  <input
                    type="number"
                    defaultValue={image.sortOrder}
                    onBlur={(e) => {
                      const value = parseInt(e.target.value, 10);
                      if (!Number.isNaN(value) && value !== image.sortOrder) {
                        reorder.mutate({ id: image.id, sortOrder: value });
                      }
                    }}
                  />
                </label>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <a
                    href={resolvePublicAssetUrl(image.imageUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="wm-icon-link"
                    title="Open full image"
                    aria-label={`Open hero slide ${idx + 1}`}
                  >
                    <ExternalLink size={14} />
                  </a>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="wm-delete-icon"
                    onClick={() => setDeletingId(image.id)}
                    aria-label={`Delete hero slide ${idx + 1}`}
                    title="Delete slide"
                  >
                    <Trash2 size={15} />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <ConfirmDeleteDialog
        open={deletingId !== null}
        title="Delete this slide?"
        description="This removes the image from the homepage's hero carousel. This cannot be undone."
        pending={remove.isPending}
        onConfirm={() => deletingId !== null && remove.mutate(deletingId)}
        onOpenChange={(open) => !open && setDeletingId(null)}
      />
    </Panel>
  );
}

function GalleryTab() {
  const queryClient = useQueryClient();
  const gallery = useQuery({ queryKey: ["website-gallery"], queryFn: fetchGalleryPhotos });
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [caption, setCaption] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const upload = useMutation({
    mutationFn: ({ file, caption }: { file: File; caption?: string | undefined }) =>
      uploadGalleryPhoto(file, caption),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["website-gallery"] });
      queryClient.invalidateQueries({ queryKey: ["public-site"] });
      toast.success("Photo added to gallery");
      setCaption("");
      if (fileInputRef.current) fileInputRef.current.value = "";
    },
    onError: (error) => toast.error(error instanceof ApiError ? error.message : "Couldn't upload photo"),
  });

  const remove = useMutation({
    mutationFn: (id: number) => deleteGalleryPhoto(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["website-gallery"] });
      queryClient.invalidateQueries({ queryKey: ["public-site"] });
      toast.success("Photo removed");
      setDeletingId(null);
    },
    onError: (error) => toast.error(error instanceof ApiError ? error.message : "Couldn't delete photo"),
  });

  const photos = gallery.data ?? [];

  return (
    <Panel>
      <div className="panel-title">
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <h2>Photo gallery</h2>
          <Badge tone="teal">{photos.length} {photos.length === 1 ? "photo" : "photos"}</Badge>
        </div>
      </div>
      <form
        className="wm-upload-bar"
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          const file = fileInputRef.current?.files?.[0];
          if (!file) {
            toast.error("Choose a photo (JPEG or PNG) to upload");
            return;
          }
          upload.mutate({ file, caption: caption.trim() || undefined });
        }}
      >
        <label className="wm-upload-grow">
          Caption <span className="muted-cell">(optional, shown below the photo & in the lightbox)</span>
          <input
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Annual Prize Giving & Cultural Ceremony 2026"
          />
        </label>
        <label className="wm-upload-file">
          Photo file (JPEG/PNG)
          <input ref={fileInputRef} type="file" accept="image/jpeg,image/png" />
        </label>
        <Button type="submit" disabled={upload.isPending}>
          <Upload size={14} />
          {upload.isPending ? "Uploading…" : "Upload photo"}
        </Button>
      </form>
      <div style={{ padding: 16 }}>
        {gallery.isLoading && <p className="muted-cell">Loading…</p>}
        {!gallery.isLoading && photos.length === 0 && (
          <div className="wm-empty-state">
            <Images size={20} />
            <p>No gallery photos uploaded yet — use the bar above to add campus moments.</p>
          </div>
        )}
        <div className="wm-media-grid">
          {photos.map((photo) => (
            <div key={photo.id} className="wm-media-card">
              <div className="wm-media-thumb">
                <img src={resolvePublicAssetUrl(photo.imageUrl)} alt={photo.caption || "Gallery photo"} />
              </div>
              <div className="wm-media-body">
                <p className="wm-media-caption">{photo.caption || "Untitled campus photo"}</p>
                <div className="wm-media-meta">
                  <span className="muted-cell" style={{ fontSize: 11.5 }}>
                    {formatShortDate(photo.createdAt)}
                  </span>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <a
                      href={resolvePublicAssetUrl(photo.imageUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="wm-icon-link"
                      title="Open full photo"
                      aria-label={`Open ${photo.caption || "gallery photo"}`}
                    >
                      <ExternalLink size={14} />
                    </a>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="wm-delete-icon"
                      onClick={() => setDeletingId(photo.id)}
                      aria-label={`Delete ${photo.caption || "gallery photo"}`}
                      title="Delete photo"
                    >
                      <Trash2 size={15} />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <ConfirmDeleteDialog
        open={deletingId !== null}
        title="Delete this photo?"
        description="This removes the photo from the public homepage and photo gallery page. This cannot be undone."
        pending={remove.isPending}
        onConfirm={() => deletingId !== null && remove.mutate(deletingId)}
        onOpenChange={(open) => !open && setDeletingId(null)}
      />
    </Panel>
  );
}

function DocumentsTab() {
  const queryClient = useQueryClient();
  const documents = useQuery({ queryKey: ["website-documents"], queryFn: fetchSiteDocuments });
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("academic");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const upload = useMutation({
    mutationFn: ({ file, title, category }: { file: File; title: string; category?: string }) =>
      uploadSiteDocument(file, title, category),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["website-documents"] });
      queryClient.invalidateQueries({ queryKey: ["public-site"] });
      toast.success("Document uploaded");
      setTitle("");
      if (fileInputRef.current) fileInputRef.current.value = "";
    },
    onError: (error) =>
      toast.error(error instanceof ApiError ? error.message : "Couldn't upload document"),
  });

  const remove = useMutation({
    mutationFn: (id: number) => deleteSiteDocument(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["website-documents"] });
      queryClient.invalidateQueries({ queryKey: ["public-site"] });
      toast.success("Document deleted");
      setDeletingId(null);
    },
    onError: (error) =>
      toast.error(error instanceof ApiError ? error.message : "Couldn't delete document"),
  });

  const docs = documents.data ?? [];

  return (
    <Panel>
      <div className="panel-title">
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <h2>Document downloads</h2>
          <Badge tone="teal">{docs.length} {docs.length === 1 ? "PDF" : "PDFs"}</Badge>
        </div>
      </div>
      <form
        className="wm-upload-bar"
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          const file = fileInputRef.current?.files?.[0];
          if (!file || !title.trim()) {
            toast.error("Pick a PDF and give it a title first");
            return;
          }
          upload.mutate({ file, title: title.trim(), category });
        }}
      >
        <label className="wm-upload-grow">
          Document title
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Admission Prospectus & Fee Structure 2027" />
        </label>
        <label className="wm-upload-cat">
          Category
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {DOC_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label className="wm-upload-file">
          PDF file (up to 10 MB)
          <input ref={fileInputRef} type="file" accept="application/pdf" />
        </label>
        <Button type="submit" disabled={upload.isPending}>
          <Upload size={14} />
          {upload.isPending ? "Uploading…" : "Upload PDF"}
        </Button>
      </form>
      <DataTable headers={["DOCUMENT TITLE", "CATEGORY", "UPLOADED", "ACTIONS"]} widths="2.2fr .9fr .9fr .8fr">
        {documents.isLoading && <EmptyRow colSpan={4}>Loading…</EmptyRow>}
        {docs.length === 0 && <EmptyRow colSpan={4}>No documents uploaded yet</EmptyRow>}
        {docs.map((doc) => {
          const catMeta = DOC_CATEGORIES.find((c) => c.value === doc.category) ?? {
            label: doc.category || "General",
            tone: "neutral",
          };
          return (
            <tr key={doc.id}>
              <td>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className="wm-doc-icon">
                    <FileText size={15} />
                  </span>
                  <strong>{doc.title}</strong>
                </div>
              </td>
              <td>
                <Badge tone={catMeta.tone}>{catMeta.label}</Badge>
              </td>
              <td className="muted-cell mono">{formatShortDate(doc.createdAt)}</td>
              <td className="row-actions">
                <a
                  href={resolvePublicAssetUrl(doc.fileUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="wm-icon-link"
                  title={`Open ${doc.title}`}
                  aria-label={`Open ${doc.title}`}
                >
                  <ExternalLink size={15} />
                </a>
                <Button
                  size="icon"
                  variant="ghost"
                  title={`Delete ${doc.title}`}
                  aria-label={`Delete ${doc.title}`}
                  onClick={() => setDeletingId(doc.id)}
                >
                  <Trash2 size={16} />
                </Button>
              </td>
            </tr>
          );
        })}
      </DataTable>
      <ConfirmDeleteDialog
        open={deletingId !== null}
        title="Delete this document?"
        description="This removes the document from the public homepage's Document Download list. This cannot be undone."
        pending={remove.isPending}
        onConfirm={() => deletingId !== null && remove.mutate(deletingId)}
        onOpenChange={(open) => !open && setDeletingId(null)}
      />
    </Panel>
  );
}

export function WebsiteManagePage() {
  const [tab, setTab] = useState<Tab>("profile");
  const heroImages = useQuery({ queryKey: ["website-hero-images"], queryFn: fetchHeroImages });
  const institutions = useQuery({ queryKey: ["website-institutions"], queryFn: fetchInstitutions });
  const gallery = useQuery({ queryKey: ["website-gallery"], queryFn: fetchGalleryPhotos });
  const documents = useQuery({ queryKey: ["website-documents"], queryFn: fetchSiteDocuments });

  const tabCounts: Partial<Record<Tab, number | undefined>> = {
    hero: heroImages.data?.length,
    institutions: institutions.data?.length,
    gallery: gallery.data?.length,
    documents: documents.data?.length,
  };

  return (
    <>
      <PageHeading
        title="Website manage"
        subtitle="Content shown on the public website — branding, hero slides, institutions, photo gallery, and PDF downloads"
        action={
          <Button asChild variant="outline" size="sm">
            <a href="/" target="_blank" rel="noreferrer">
              <ExternalLink size={14} />
              View live website
            </a>
          </Button>
        }
      />
      <div className="wm-callout">
        <Info size={15} />
        <span>
          Notices and exam results are published to the website from their own pages (look for the{" "}
          <Globe size={13} style={{ display: "inline", verticalAlign: "-2px" }} /> button on{" "}
          <strong>Notices</strong> and <strong>Exams &amp; results</strong>).
        </span>
      </div>
      <div className="finance-tabs">
        {TABS.map((t) => {
          const Icon = t.icon;
          const count = tabCounts[t.id];
          return (
            <button
              key={t.id}
              type="button"
              className={tab === t.id ? "finance-tab active" : "finance-tab"}
              onClick={() => setTab(t.id)}
            >
              <Icon size={15} />
              <span>{t.label}</span>
              {count !== undefined && <span className="wm-tab-count">{count}</span>}
            </button>
          );
        })}
      </div>
      {tab === "profile" && <ProfileTab />}
      {tab === "hero" && <HeroTab />}
      {tab === "institutions" && <InstitutionsTab />}
      {tab === "gallery" && <GalleryTab />}
      {tab === "documents" && <DocumentsTab />}
    </>
  );
}
