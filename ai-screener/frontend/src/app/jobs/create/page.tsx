import JobForm from "@/components/ui/JobForm";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Create Job — TalentAI" };

export default function CreateJobPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <Link href="/jobs" className="flex items-center gap-1.5 text-xs text-white/35 hover:text-white/60 font-mono mb-5 transition-colors w-fit">
          <ArrowLeft size={13} /> Back to Jobs
        </Link>
        <h1 className="text-3xl font-display font-bold text-white mb-1">Create Job Posting</h1>
        <p className="text-sm text-white/40 font-body">
          Fill in the job details and scoring weights — the AI will use these to rank candidates.
        </p>
      </div>
      <JobForm />
    </div>
  );
}
