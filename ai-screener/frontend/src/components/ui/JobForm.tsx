"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { createJob, updateJob, fetchJob } from "@/store/slices/jobsSlice";
import { Plus, X, Save, ChevronRight, Info, Sliders } from "lucide-react";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";
import { PageLoader } from "@/components/ui/Skeleton";

// ── Validation ────────────────────────────────────────────────────────────────
const schema = z.object({
  title: z.string().min(2, "Title required"),
  company: z.string().min(1, "Company required"),
  department: z.string().min(1, "Department required"),
  location: z.string().min(1, "Location required"),
  employmentType: z.enum(["full-time", "part-time", "contract", "internship"]),
  description: z.string().min(20, "Description must be at least 20 characters"),
  requiredSkills: z.array(z.object({ value: z.string().min(1) })).min(1, "Add at least 1 required skill"),
  niceToHaveSkills: z.array(z.object({ value: z.string() })),
  certifications: z.array(z.object({ value: z.string() })),
  minExperienceYears: z.coerce.number().min(0),
  maxExperienceYears: z.coerce.number().optional(),
  educationRequirement: z.string().min(1, "Education requirement is required"),
  scoringWeights: z.object({
    skills: z.coerce.number().min(0).max(100),
    experience: z.coerce.number().min(0).max(100),
    education: z.coerce.number().min(0).max(100),
    certifications: z.coerce.number().min(0).max(100),
  }).refine((w) => w.skills + w.experience + w.education + w.certifications === 100, {
    message: "Weights must sum to 100",
  }),
  status: z.enum(["draft", "active", "closed"]).default("active"),
});

type FormValues = z.infer<typeof schema>;

interface JobFormProps {
  jobId?: string; // If provided, edit mode
}

export default function JobForm({ jobId }: JobFormProps) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { currentJob, loading } = useAppSelector((s) => s.jobs);
  const [saving, setSaving] = useState(false);
  const [activeSection, setActiveSection] = useState(0);

  const {
    register, control, handleSubmit, watch, setValue, reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "", company: "", department: "", location: "",
      employmentType: "full-time",
      description: "",
      requiredSkills: [{ value: "" }],
      niceToHaveSkills: [],
      certifications: [],
      minExperienceYears: 0,
      educationRequirement: "Bachelor's degree or equivalent experience",
      scoringWeights: { skills: 40, experience: 35, education: 15, certifications: 10 },
      status: "active",
    },
  });

  const reqSkills = useFieldArray({ control, name: "requiredSkills" });
  const niceSkills = useFieldArray({ control, name: "niceToHaveSkills" });
  const certs = useFieldArray({ control, name: "certifications" });

  // Load existing job in edit mode
  useEffect(() => {
    if (jobId) dispatch(fetchJob(jobId));
  }, [jobId, dispatch]);

  useEffect(() => {
    if (jobId && currentJob) {
      reset({
        title: currentJob.title,
        company: currentJob.company,
        department: currentJob.department,
        location: currentJob.location,
        employmentType: currentJob.employmentType as any,
        description: currentJob.description,
        requiredSkills: currentJob.requiredSkills.map((v) => ({ value: v })),
        niceToHaveSkills: currentJob.niceToHaveSkills.map((v) => ({ value: v })),
        certifications: (currentJob.certifications || []).map((v) => ({ value: v })),
        minExperienceYears: currentJob.minExperienceYears,
        maxExperienceYears: currentJob.maxExperienceYears,
        educationRequirement: currentJob.educationRequirement,
        scoringWeights: currentJob.scoringWeights,
        status: currentJob.status,
      });
    }
  }, [currentJob, jobId, reset]);

  // Live weights sum indicator
  const weights = watch("scoringWeights");
  const weightSum = (weights.skills || 0) + (weights.experience || 0) + (weights.education || 0) + (weights.certifications || 0);

  const onSubmit = async (values: FormValues) => {
    setSaving(true);
    try {
      const payload = {
        ...values,
        requiredSkills: values.requiredSkills.map((s) => s.value).filter(Boolean),
        niceToHaveSkills: values.niceToHaveSkills.map((s) => s.value).filter(Boolean),
        certifications: values.certifications.map((s) => s.value).filter(Boolean),
      };

      if (jobId) {
        await dispatch(updateJob({ id: jobId, payload })).unwrap();
        toast.success("Job updated successfully!");
      } else {
        const job = await dispatch(createJob(payload)).unwrap();
        toast.success("Job created! Now upload candidates.");
        router.push(`/candidates/${job._id}`);
        return;
      }
      router.push("/jobs");
    } catch (err: any) {
      toast.error(err.message || "Failed to save job");
    } finally {
      setSaving(false);
    }
  };

  if (jobId && loading) return <PageLoader message="Loading job…" />;

  const sections = ["Basic Info", "Requirements", "Scoring Weights"];

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="max-w-3xl mx-auto">
      {/* Section tabs */}
      <div className="flex gap-1 mb-8 p-1 rounded-xl bg-white/[0.03] border border-white/[0.06] w-fit">
        {sections.map((s, i) => (
          <button
            key={s}
            type="button"
            onClick={() => setActiveSection(i)}
            className={cn(
              "px-4 py-2 rounded-lg text-xs font-mono font-medium transition-all",
              activeSection === i
                ? "bg-brand-600/30 text-brand-300 border border-brand-500/30"
                : "text-white/35 hover:text-white/60"
            )}
          >
            {s}
          </button>
        ))}
      </div>

      {/* ── Section 0: Basic Info ──────────────────────────────────── */}
      {activeSection === 0 && (
        <div className="space-y-5 animate-fade-in">
          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label className="input-label">Job Title *</label>
              <input {...register("title")} className="input" placeholder="Senior Software Engineer" />
              {errors.title && <p className="text-xs text-danger-400 mt-1">{errors.title.message}</p>}
            </div>
            <div>
              <label className="input-label">Company *</label>
              <input {...register("company")} className="input" placeholder="Acme Corp" />
              {errors.company && <p className="text-xs text-danger-400 mt-1">{errors.company.message}</p>}
            </div>
            <div>
              <label className="input-label">Department *</label>
              <input {...register("department")} className="input" placeholder="Engineering" />
              {errors.department && <p className="text-xs text-danger-400 mt-1">{errors.department.message}</p>}
            </div>
            <div>
              <label className="input-label">Location *</label>
              <input {...register("location")} className="input" placeholder="Kigali, Rwanda / Remote" />
              {errors.location && <p className="text-xs text-danger-400 mt-1">{errors.location.message}</p>}
            </div>
          </div>

          <div>
            <label className="input-label">Employment Type</label>
            <select {...register("employmentType")} className="input">
              <option value="full-time">Full-time</option>
              <option value="part-time">Part-time</option>
              <option value="contract">Contract</option>
              <option value="internship">Internship</option>
            </select>
          </div>

          <div>
            <label className="input-label">Job Description * (min 20 chars)</label>
            <textarea
              {...register("description")}
              className="input min-h-[160px] resize-y"
              placeholder="Describe the role, responsibilities, team culture, and what success looks like in this position…"
            />
            {errors.description && <p className="text-xs text-danger-400 mt-1">{errors.description.message}</p>}
          </div>

          <div>
            <label className="input-label">Status</label>
            <select {...register("status")} className="input">
              <option value="active">Active</option>
              <option value="draft">Draft</option>
              <option value="closed">Closed</option>
            </select>
          </div>
        </div>
      )}

      {/* ── Section 1: Requirements ─────────────────────────────────── */}
      {activeSection === 1 && (
        <div className="space-y-6 animate-fade-in">
          {/* Required Skills */}
          <div>
            <label className="input-label">Required Skills *</label>
            <div className="space-y-2">
              {reqSkills.fields.map((field, i) => (
                <div key={field.id} className="flex gap-2">
                  <input
                    {...register(`requiredSkills.${i}.value`)}
                    className="input flex-1"
                    placeholder={`Skill ${i + 1} (e.g. React.js, Python, AWS)`}
                  />
                  {reqSkills.fields.length > 1 && (
                    <button type="button" onClick={() => reqSkills.remove(i)} className="text-white/20 hover:text-danger-400 transition-colors px-2">
                      <X size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button type="button" onClick={() => reqSkills.append({ value: "" })} className="mt-2 text-xs text-brand-400 hover:text-brand-300 font-mono flex items-center gap-1">
              <Plus size={13} /> Add skill
            </button>
            {errors.requiredSkills && <p className="text-xs text-danger-400 mt-1">Add at least 1 required skill</p>}
          </div>

          {/* Nice-to-have Skills */}
          <div>
            <label className="input-label">Nice-to-have Skills</label>
            <div className="space-y-2">
              {niceSkills.fields.map((field, i) => (
                <div key={field.id} className="flex gap-2">
                  <input {...register(`niceToHaveSkills.${i}.value`)} className="input flex-1" placeholder={`Optional skill ${i + 1}`} />
                  <button type="button" onClick={() => niceSkills.remove(i)} className="text-white/20 hover:text-danger-400 transition-colors px-2">
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
            <button type="button" onClick={() => niceSkills.append({ value: "" })} className="mt-2 text-xs text-brand-400 hover:text-brand-300 font-mono flex items-center gap-1">
              <Plus size={13} /> Add optional skill
            </button>
          </div>

          {/* Experience */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="input-label">Min Experience (years) *</label>
              <input {...register("minExperienceYears")} type="number" min="0" className="input" />
            </div>
            <div>
              <label className="input-label">Max Experience (years)</label>
              <input {...register("maxExperienceYears")} type="number" min="0" className="input" placeholder="Optional" />
            </div>
          </div>

          {/* Education */}
          <div>
            <label className="input-label">Education Requirement *</label>
            <input {...register("educationRequirement")} className="input" placeholder="Bachelor's in Computer Science or equivalent" />
            {errors.educationRequirement && <p className="text-xs text-danger-400 mt-1">{errors.educationRequirement.message}</p>}
          </div>

          {/* Certifications */}
          <div>
            <label className="input-label">Required Certifications</label>
            <div className="space-y-2">
              {certs.fields.map((field, i) => (
                <div key={field.id} className="flex gap-2">
                  <input {...register(`certifications.${i}.value`)} className="input flex-1" placeholder="e.g. AWS Solutions Architect" />
                  <button type="button" onClick={() => certs.remove(i)} className="text-white/20 hover:text-danger-400 transition-colors px-2">
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
            <button type="button" onClick={() => certs.append({ value: "" })} className="mt-2 text-xs text-brand-400 hover:text-brand-300 font-mono flex items-center gap-1">
              <Plus size={13} /> Add certification
            </button>
          </div>
        </div>
      )}

      {/* ── Section 2: Scoring Weights ──────────────────────────────── */}
      {activeSection === 2 && (
        <div className="space-y-5 animate-fade-in">
          <div className="flex items-start gap-2 p-4 rounded-xl bg-brand-600/10 border border-brand-500/20">
            <Info size={14} className="text-brand-400 mt-0.5 shrink-0" />
            <p className="text-xs text-white/50 font-body leading-relaxed">
              Scoring weights tell the AI how to prioritize different candidate attributes. 
              <strong className="text-white/70"> Weights must sum to exactly 100.</strong> Adjust based on what matters most for this role.
            </p>
          </div>

          {/* Weight sum indicator */}
          <div className={cn(
            "flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-mono font-semibold",
            weightSum === 100
              ? "bg-accent-500/10 border-accent-500/20 text-accent-400"
              : "bg-danger-500/10 border-danger-500/20 text-danger-400"
          )}>
            <Sliders size={14} />
            Total: {weightSum}/100
            {weightSum === 100 ? " ✓ Perfect" : ` — need ${100 - weightSum} more`}
          </div>

          <div className="grid grid-cols-2 gap-5">
            {[
              { field: "scoringWeights.skills" as const, label: "Skills Match", desc: "How well candidate's skills match required skills", default: 40 },
              { field: "scoringWeights.experience" as const, label: "Work Experience", desc: "Quality and relevance of prior experience", default: 35 },
              { field: "scoringWeights.education" as const, label: "Education", desc: "Academic background alignment", default: 15 },
              { field: "scoringWeights.certifications" as const, label: "Certifications", desc: "Professional certifications held", default: 10 },
            ].map(({ field, label, desc, default: def }) => (
              <div key={field}>
                <label className="input-label">{label}</label>
                <div className="relative">
                  <input
                    {...register(field)}
                    type="number"
                    min="0"
                    max="100"
                    className="input pr-8"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-white/30 font-mono">%</span>
                </div>
                <p className="text-xs text-white/25 font-body mt-1">{desc}</p>
              </div>
            ))}
          </div>

          {errors.scoringWeights && (
            <p className="text-xs text-danger-400">{(errors.scoringWeights as any).message}</p>
          )}

          {/* Preset buttons */}
          <div>
            <p className="text-xs text-white/30 font-mono mb-2">Quick presets:</p>
            <div className="flex flex-wrap gap-2">
              {[
                { label: "Tech Role", w: { skills: 45, experience: 35, education: 10, certifications: 10 } },
                { label: "Management", w: { skills: 25, experience: 50, education: 15, certifications: 10 } },
                { label: "Research", w: { skills: 30, experience: 25, education: 35, certifications: 10 } },
                { label: "Certified Pro", w: { skills: 35, experience: 30, education: 10, certifications: 25 } },
              ].map(({ label, w }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setValue("scoringWeights", w)}
                  className="text-xs px-3 py-1.5 rounded-lg border border-white/10 hover:border-brand-500/40 text-white/40 hover:text-brand-300 font-mono transition-all"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Navigation + Submit */}
      <div className="flex items-center justify-between mt-8 pt-6 border-t border-white/[0.06]">
        <button
          type="button"
          onClick={() => setActiveSection(Math.max(0, activeSection - 1))}
          disabled={activeSection === 0}
          className="btn-secondary disabled:opacity-30"
        >
          Back
        </button>

        <div className="flex gap-3">
          {activeSection < sections.length - 1 ? (
            <button
              type="button"
              onClick={() => setActiveSection(activeSection + 1)}
              className="btn-primary"
            >
              Next <ChevronRight size={15} />
            </button>
          ) : (
            <button type="submit" disabled={saving} className="btn-accent">
              <Save size={15} />
              {saving ? "Saving…" : jobId ? "Update Job" : "Create & Continue"}
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
