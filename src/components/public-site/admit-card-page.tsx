import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Download, IdCard, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BackToTop, SiteFooter, SiteHeader, SubpageHero } from "@/components/public-site/site-chrome";
import { Recaptcha, type RecaptchaHandle } from "@/components/public-site/recaptcha";
import { fetchPublicSite } from "@/lib/public-site-api";
import { PublicApiError } from "@/lib/public-api";
import {
  fetchPublicAdmitCardClasses,
  fetchPublicAdmitCardExams,
  requestPublicAdmitCardDownload,
  type PublicAdmitCardExamDto,
} from "@/lib/public-admit-card-api";
import type { AdmitCardData } from "@/lib/admit-card-pdf";

type Status = { kind: "error" | "info"; message: string } | null;

export function AdmitCardPage() {
  const site = useQuery({ queryKey: ["public-site"], queryFn: fetchPublicSite });
  const classes = useQuery({ queryKey: ["public-admit-card-classes"], queryFn: fetchPublicAdmitCardClasses });

  const [classId, setClassId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [roll, setRoll] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [exams, setExams] = useState<PublicAdmitCardExamDto[] | null>(null);
  const [examId, setExamId] = useState("");
  const [recaptchaToken, setRecaptchaToken] = useState<string | null>(null);
  const [finding, setFinding] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const recaptchaRef = useRef<RecaptchaHandle>(null);

  const selectedClass = classes.data?.find((c) => String(c.id) === classId);
  const sections = selectedClass?.sections ?? [];

  const resetBelow = () => {
    setExams(null);
    setExamId("");
    setStatus(null);
  };

  const findExams = async () => {
    setStatus(null);
    const missing = [
      ["admit-class", classId, "class"],
      ["admit-section", sectionId, "section"],
      ["admit-roll", roll, "roll number"],
      ["admit-dob", dateOfBirth, "date of birth"],
    ].filter(([, value]) => !value);
    if (missing.length > 0) {
      setStatus({
        kind: "error",
        message: `Enter your ${new Intl.ListFormat("en", { style: "long", type: "conjunction" }).format(
          missing.map(([, , label]) => label as string),
        )} first.`,
      });
      document.getElementById(missing[0]![0]!)?.focus();
      return;
    }
    setFinding(true);
    try {
      const { exams: found } = await fetchPublicAdmitCardExams({
        classId: parseInt(classId, 10),
        sectionId: parseInt(sectionId, 10),
        roll: parseInt(roll, 10),
      });
      setExams(found);
      setExamId("");
      if (found.length === 0) {
        setStatus({
          kind: "info",
          message:
            "No admit-card-eligible exams were found for these details. Double-check the class, section, and roll number, or contact the school office.",
        });
      }
    } catch (error) {
      setStatus({
        kind: "error",
        message:
          error instanceof PublicApiError && error.status === 429
            ? error.message
            : "Couldn't look up exams right now. Please try again shortly.",
      });
    } finally {
      setFinding(false);
    }
  };

  const handleDownload = async () => {
    setStatus(null);
    if (!examId) {
      setStatus({ kind: "error", message: "Select an exam first." });
      return;
    }
    if (!dateOfBirth) {
      setStatus({ kind: "error", message: "Enter the date of birth first." });
      return;
    }
    if (!recaptchaToken) {
      setStatus({ kind: "error", message: "Please complete the reCAPTCHA check first." });
      return;
    }
    setDownloading(true);
    try {
      const result = await requestPublicAdmitCardDownload({
        classId: parseInt(classId, 10),
        sectionId: parseInt(sectionId, 10),
        roll: parseInt(roll, 10),
        examId: parseInt(examId, 10),
        recaptchaToken,
        dateOfBirth,
      });
      if (!result.eligible || !result.admitCard) {
        setStatus({ kind: "error", message: result.message ?? "This admit card isn't available yet." });
        return;
      }
      // No student code in the public response by design (F-28) — it's
      // never printed on the card, only used for the downloaded filename,
      // so the roll number is a safe stand-in here.
      const data: AdmitCardData = {
        studentName: result.admitCard.studentName,
        studentCode: `roll-${result.admitCard.roll}`,
        roll: result.admitCard.roll,
        className: result.admitCard.className,
        sectionName: result.admitCard.sectionName,
        examName: result.admitCard.examName,
      };
      // jsPDF + QR code are ~140 KB and only needed at this click, so they load on demand.
      const { downloadAdmitCardPdf } = await import("@/lib/admit-card-pdf");
      await downloadAdmitCardPdf(data, site.data?.profile.phone, result.admitCard.photoDataUrl);
      setStatus({ kind: "info", message: "Admit card downloaded." });
    } catch (error) {
      setStatus({
        kind: "error",
        message:
          error instanceof PublicApiError && error.status === 429
            ? error.message
            : error instanceof PublicApiError
            ? "Please complete the reCAPTCHA check correctly and try again."
            : "Couldn't generate the admit card right now. Please try again shortly.",
      });
    } finally {
      recaptchaRef.current?.reset();
      setRecaptchaToken(null);
      setDownloading(false);
    }
  };

  return (
    <div className="school-site">
      <SiteHeader />
      <SubpageHero
        title="Download Admit Card"
        tagline="Find your exam admit card by class, section, and roll number — no login needed."
      />

      <main id="main-content" tabIndex={-1} className="school-container subpage-main">
        <section className="subpage-section">
          <h2><IdCard size={19} />Find your admit card</h2>
          <form
            className="subpage-card admit-card-form"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              if (examId) void handleDownload();
              else void findExams();
            }}
          >
            <div className="admit-form-row">
              <label>
                Class
                <select
                  id="admit-class"
                  required
                  value={classId}
                  onChange={(e) => {
                    setClassId(e.target.value);
                    setSectionId("");
                    resetBelow();
                  }}
                  disabled={classes.isLoading}
                >
                  <option value="" disabled>
                    {classes.isLoading ? "Loading…" : "Select class"}
                  </option>
                  {classes.data?.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Section
                <select
                  id="admit-section"
                  required
                  value={sectionId}
                  onChange={(e) => {
                    setSectionId(e.target.value);
                    resetBelow();
                  }}
                  disabled={!classId}
                >
                  <option value="" disabled>
                    Select section
                  </option>
                  {sections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Roll number
                <input
                  id="admit-roll"
                  required
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={roll}
                  onChange={(e) => {
                    setRoll(e.target.value);
                    resetBelow();
                  }}
                  placeholder="e.g. 12"
                />
              </label>
              <label>
                Date of birth
                <input
                  id="admit-dob"
                  type="date"
                  required
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                />
              </label>
            </div>

            <Button type="submit" variant="outline" disabled={finding || examId !== ""}>
              <Search size={14} />
              {finding ? "Searching…" : "Find exams"}
            </Button>

            {exams && exams.length > 0 && (
              <>
                <label className="admit-exam-label">
                  Exam
                  <select value={examId} onChange={(e) => { setExamId(e.target.value); setStatus(null); }}>
                    <option value="" disabled>
                      Select exam
                    </option>
                    {exams.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name}
                        {e.academicYear ? ` (${e.academicYear})` : ""}
                      </option>
                    ))}
                  </select>
                </label>

                {examId && (
                  <div className="admit-recaptcha">
                    <Recaptcha ref={recaptchaRef} onChange={setRecaptchaToken} />
                  </div>
                )}

                {examId && (
                  <Button type="submit" disabled={downloading || !recaptchaToken}>
                    <Download size={14} />
                    {downloading ? "Checking…" : "Download Admit Card"}
                  </Button>
                )}
              </>
            )}

            {status && (
              <p
                role={status.kind === "error" ? "alert" : "status"}
                className={status.kind === "error" ? "admit-status admit-status-error" : "admit-status admit-status-info"}
              >
                {status.kind === "error" ? <AlertTriangle size={15} /> : <CheckCircle2 size={15} />}
                {status.message}
              </p>
            )}
          </form>
        </section>
      </main>

      <SiteFooter />
      <BackToTop />
    </div>
  );
}
