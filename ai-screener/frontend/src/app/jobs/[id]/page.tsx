"use client";
import JobForm from "@/components/ui/JobForm";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function EditJobPage({ params }: { params: { id: string } }) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <Link href="/jobs" className="flex items-center gap-1.5 text-xs text-white/35 hover:text-white/60 font-mono mb-5 transition-colors w-fit">
          <ArrowLeft size={13} /> Back to Jobs
        </Link>
        <h1 className="text-3xl font-display font-bold text-white mb-1">Edit Job Posting</h1>
        <p className="text-sm text-white/40 font-body">Update the job details and re-run screening if needed.</p>
      </div>
      <JobForm jobId={params.id} />
    </div>
  );
}
